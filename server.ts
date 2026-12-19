import express from 'express';
import mysql from 'mysql2/promise';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REQUIRED_TABLES = [
  'household',
  'residents',
  'addresses',
  'jobs',
  'educationhistory',
  'basicmedrecs',
  'vaccinationhistory',
  'hospitalizationhistory',
  'maintenance',
];

interface CredentialsBody {
  host?: unknown;
  port?: unknown;
  username?: unknown;
  password?: unknown;
  database_name?: unknown;
}

function validateCredentials(body: CredentialsBody) {
  const host = typeof body.host === 'string' ? body.host.trim() : '';
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const database = typeof body.database_name === 'string' ? body.database_name.trim() : '';
  const portRaw = Number(body.port);
  const port = Number.isInteger(portRaw) && portRaw >= 1 && portRaw <= 65535 ? portRaw : 3306;

  if (!host || host.length > 255 || /\s/.test(host)) {
    throw new Error('Please enter a valid MySQL server host or IP address.');
  }
  if (!username || username.length > 128) {
    throw new Error('Please enter a valid MySQL username.');
  }
  if (!database || !/^[a-zA-Z0-9_$-]{1,64}$/.test(database)) {
    throw new Error('Database name may only contain letters, numbers, underscores, and hyphens.');
  }
  if (password.length > 512) {
    throw new Error('Password length exceeds limit.');
  }
  return { host, port, user: username, password, database };
}

function formatMySQLError(err: unknown): string {
  const e = err as { code?: string; message?: string };
  switch (e?.code) {
    case 'ECONNREFUSED':
      return 'Connection refused. Confirm MySQL is running and accessible on the specified IP and port.';
    case 'ETIMEDOUT':
    case 'PROTOCOL_CONNECTION_LOST':
      return 'Connection timed out. Ensure this device can reach the Barangay Hall MySQL server.';
    case 'ENOTFOUND':
      return 'Server host could not be resolved. Check the IP address or hostname.';
    case 'ER_ACCESS_DENIED_ERROR':
      return 'Access denied. Verify the MySQL username and password.';
    case 'ER_BAD_DB_ERROR':
      return 'Database not found on the MySQL server. Check the database name (e.g. bis_db).';
    default:
      return e?.message || 'Unable to connect to MySQL server.';
  }
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'bis-field-survey' });
  });

  app.post('/api/mysql/test', async (req, res) => {
    let conn: mysql.Connection | null = null;
    const started = Date.now();
    try {
      const creds = validateCredentials(req.body?.credentials ?? req.body ?? {});
      conn = await mysql.createConnection({
        host: creds.host,
        port: creds.port,
        user: creds.user,
        password: creds.password,
        database: creds.database,
        connectTimeout: 6000,
      });

      const [verRows] = await conn.query('SELECT VERSION() AS version');
      const version = Array.isArray(verRows) && verRows[0]
        ? String((verRows[0] as Record<string, unknown>).version ?? '')
        : '';

      const [tableRows] = await conn.query(
        'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?',
        [creds.database]
      );
      const existingTables = new Set(
        Array.isArray(tableRows)
          ? tableRows.map((row) => String((row as Record<string, unknown>).TABLE_NAME ?? '').toLowerCase())
          : []
      );

      const tablesFound = REQUIRED_TABLES.filter((t) => existingTables.has(t.toLowerCase()));
      const missingTables = REQUIRED_TABLES.filter((t) => !existingTables.has(t.toLowerCase()));

      res.json({
        ok: true,
        message:
          missingTables.length === 0
            ? `Connected to ${creds.database}. All ${REQUIRED_TABLES.length} survey tables verified.`
            : `Connected to ${creds.database}, but ${missingTables.length} table(s) were not found.`,
        version,
        database: creds.database,
        tablesFound,
        missingTables,
        latencyMs: Date.now() - started,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        message: formatMySQLError(err),
      });
    } finally {
      if (conn) {
        await conn.end().catch(() => {});
      }
    }
  });

  app.post('/api/mysql/sync', async (req, res) => {
    let conn: mysql.Connection | null = null;
    try {
      const creds = validateCredentials(req.body?.credentials ?? {});
      const payload = req.body?.payload;
      if (!payload || typeof payload !== 'object') {
        res.status(400).json({ ok: false, message: 'Missing survey payload.' });
        return;
      }

      const households = Array.isArray(payload.households) ? payload.households : [];
      const residents = Array.isArray(payload.residents) ? payload.residents : [];
      const addresses = Array.isArray(payload.addresses) ? payload.addresses : [];
      const jobs = Array.isArray(payload.jobs) ? payload.jobs : [];
      const educations = Array.isArray(payload.educations) ? payload.educations : [];
      const basicMeds = Array.isArray(payload.basicMeds) ? payload.basicMeds : [];
      const vaccinations = Array.isArray(payload.vaccinations) ? payload.vaccinations : [];
      const hospitalizations = Array.isArray(payload.hospitalizations) ? payload.hospitalizations : [];
      const maintenances = Array.isArray(payload.maintenances) ? payload.maintenances : [];

      if (households.length === 0 && residents.length === 0) {
        res.status(400).json({ ok: false, message: 'No records selected to sync.' });
        return;
      }

      conn = await mysql.createConnection({
        host: creds.host,
        port: creds.port,
        user: creds.user,
        password: creds.password,
        database: creds.database,
        connectTimeout: 8000,
      });

      await conn.beginTransaction();

      const syncedHouseholdCodes: string[] = [];
      for (const h of households) {
        const code = String(h.code ?? '').trim().slice(0, 32);
        if (!code) continue;
        await conn.execute(
          `INSERT INTO \`household\` (\`code\`, \`status\`, \`address\`, \`long\`, \`latt\`, \`lastName\`)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             \`status\` = VALUES(\`status\`),
             \`address\` = VALUES(\`address\`),
             \`long\` = VALUES(\`long\`),
             \`latt\` = VALUES(\`latt\`),
             \`lastName\` = VALUES(\`lastName\`)`,
          [
            code,
            String(h.status ?? 'Active').slice(0, 32),
            String(h.address ?? '').slice(0, 255),
            Number.isFinite(Number(h.long)) ? Number(h.long) : 0,
            Number.isFinite(Number(h.latt)) ? Number(h.latt) : 0,
            String(h.lastName ?? '').slice(0, 100),
          ]
        );
        syncedHouseholdCodes.push(code);
      }

      const syncedResidentCodes: string[] = [];
      for (const r of residents) {
        const code = String(r.code ?? '').trim().slice(0, 32);
        if (!code) continue;
        const hhCode = r.houseHoldCode ? String(r.houseHoldCode).trim().slice(0, 32) : null;
        await conn.execute(
          `INSERT INTO \`residents\` (
             \`firstName\`, \`middleName\`, \`lastName\`, \`sex\`, \`bday\`, \`birthPlace\`,
             \`bloodType\`, \`civilStatus\`, \`citizenship\`, \`religion\`, \`height\`, \`weight\`,
             \`fatherName\`, \`motherMaidenName\`, \`educationalAttainment\`, \`code\`,
             \`houseHoldCode\`, \`status\`, \`isPWD\`, \`isIPMember\`, \`resType\`, \`photoFile\`
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             \`firstName\` = VALUES(\`firstName\`),
             \`middleName\` = VALUES(\`middleName\`),
             \`lastName\` = VALUES(\`lastName\`),
             \`sex\` = VALUES(\`sex\`),
             \`bday\` = VALUES(\`bday\`),
             \`birthPlace\` = VALUES(\`birthPlace\`),
             \`bloodType\` = VALUES(\`bloodType\`),
             \`civilStatus\` = VALUES(\`civilStatus\`),
             \`citizenship\` = VALUES(\`citizenship\`),
             \`religion\` = VALUES(\`religion\`),
             \`height\` = VALUES(\`height\`),
             \`weight\` = VALUES(\`weight\`),
             \`fatherName\` = VALUES(\`fatherName\`),
             \`motherMaidenName\` = VALUES(\`motherMaidenName\`),
             \`educationalAttainment\` = VALUES(\`educationalAttainment\`),
             \`houseHoldCode\` = VALUES(\`houseHoldCode\`),
             \`status\` = VALUES(\`status\`),
             \`isPWD\` = VALUES(\`isPWD\`),
             \`isIPMember\` = VALUES(\`isIPMember\`),
             \`resType\` = VALUES(\`resType\`)`,
          [
            String(r.firstName ?? '').slice(0, 100),
            String(r.middleName ?? '').slice(0, 100),
            String(r.lastName ?? '').slice(0, 100),
            String(r.sex ?? '').slice(0, 16),
            String(r.bday ?? '').slice(0, 20),
            String(r.birthPlace ?? '').slice(0, 140),
            String(r.bloodType ?? 'Unknown').slice(0, 16),
            String(r.civilStatus ?? 'Single').slice(0, 40),
            String(r.citizenship ?? 'Filipino').slice(0, 60),
            String(r.religion ?? '').slice(0, 80),
            String(r.height ?? '').slice(0, 32),
            String(r.weight ?? '').slice(0, 32),
            String(r.fatherName ?? '').slice(0, 140),
            String(r.motherMaidenName ?? '').slice(0, 140),
            String(r.educationalAttainment ?? '').slice(0, 100),
            code,
            hhCode,
            String(r.status ?? 'Active').slice(0, 32),
            r.isPWD ? 1 : 0,
            r.isIPMember ? 1 : 0,
            String(r.resType ?? 'Resident').slice(0, 24),
            r.photoFile ? String(r.photoFile).slice(0, 255) : null,
          ]
        );
        syncedResidentCodes.push(code);
      }

      // Sync child records cleanly per resident code
      for (const rc of syncedResidentCodes) {
        const resAddresses = addresses.filter((a: { residentCode?: string }) => a.residentCode === rc);
        if (resAddresses.length > 0) {
          await conn.execute('DELETE FROM `addresses` WHERE `residentCode` = ?', [rc]);
          for (const a of resAddresses) {
            await conn.execute(
              `INSERT INTO \`addresses\` (\`bldg_no\`, \`street_purok\`, \`barangay\`, \`cityMunicipal\`, \`Province\`, \`residentCode\`, \`status\`, \`recordedAt\`)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                String(a.bldg_no ?? '').slice(0, 60),
                String(a.street_purok ?? '').slice(0, 160),
                String(a.barangay ?? 'Barangay San Isidro').slice(0, 100),
                String(a.cityMunicipal ?? 'Calauan').slice(0, 100),
                String(a.Province ?? 'Laguna').slice(0, 100),
                rc,
                String(a.status ?? 'Current').slice(0, 20),
                String(a.recordedAt ?? '').slice(0, 32),
              ]
            );
          }
        }

        const resJobs = jobs.filter((j: { residentCode?: string }) => j.residentCode === rc);
        if (resJobs.length > 0) {
          await conn.execute('DELETE FROM `jobs` WHERE `residentCode` = ?', [rc]);
          for (const j of resJobs) {
            await conn.execute(
              `INSERT INTO \`jobs\` (\`jobDescription\`, \`residentCode\`, \`companyAgency\`, \`status\`, \`startedAt\`)
               VALUES (?, ?, ?, ?, ?)`,
              [
                String(j.jobDescription ?? '').slice(0, 160),
                rc,
                String(j.companyAgency ?? '').slice(0, 160),
                String(j.status ?? 'Current').slice(0, 20),
                String(j.startedAt ?? '').slice(0, 32),
              ]
            );
          }
        }

        const resEdu = educations.filter((e: { residentCode?: string }) => e.residentCode === rc);
        if (resEdu.length > 0) {
          await conn.execute('DELETE FROM `educationhistory` WHERE `residentCode` = ?', [rc]);
          for (const e of resEdu) {
            await conn.execute(
              `INSERT INTO \`educationhistory\` (\`level\`, \`schoolName\`, \`schoolAddress\`, \`yearGraduated\`, \`residentCode\`)
               VALUES (?, ?, ?, ?, ?)`,
              [
                String(e.level ?? '').slice(0, 80),
                String(e.schoolName ?? '').slice(0, 160),
                String(e.schoolAddress ?? '').slice(0, 160),
                String(e.yearGraduated ?? '').slice(0, 20),
                rc,
              ]
            );
          }
        }

        const resMed = basicMeds.find((m: { resCode?: string }) => m.resCode === rc);
        if (resMed) {
          await conn.execute(
            `INSERT INTO \`basicmedrecs\` (\`resCode\`, \`allergies\`, \`chronicCondition\`, \`famMedHistory\`, \`currentMedication\`, \`updatedAt\`)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               \`allergies\` = VALUES(\`allergies\`),
               \`chronicCondition\` = VALUES(\`chronicCondition\`),
               \`famMedHistory\` = VALUES(\`famMedHistory\`),
               \`currentMedication\` = VALUES(\`currentMedication\`),
               \`updatedAt\` = VALUES(\`updatedAt\`)`,
            [
              rc,
              String(resMed.allergies ?? 'None reported').slice(0, 500),
              String(resMed.chronicCondition ?? 'None reported').slice(0, 500),
              String(resMed.famMedHistory ?? 'None reported').slice(0, 500),
              String(resMed.currentMedication ?? 'None').slice(0, 500),
              String(resMed.updatedAt ?? '').slice(0, 32),
            ]
          );
        }

        const resVax = vaccinations.filter((v: { resCode?: string }) => v.resCode === rc);
        if (resVax.length > 0) {
          await conn.execute('DELETE FROM `vaccinationhistory` WHERE `resCode` = ?', [rc]);
          for (const v of resVax) {
            await conn.execute(
              `INSERT INTO \`vaccinationhistory\` (\`resCode\`, \`dateVaccinated\`, \`vaccine\`, \`dose\`, \`administeredBy\`)
               VALUES (?, ?, ?, ?, ?)`,
              [
                rc,
                String(v.dateVaccinated ?? '').slice(0, 32),
                String(v.vaccine ?? '').slice(0, 160),
                String(v.dose ?? '1st Dose').slice(0, 80),
                String(v.administeredBy ?? 'Barangay Health Center').slice(0, 160),
              ]
            );
          }
        }

        const resHosp = hospitalizations.filter((h: { resCode?: string }) => h.resCode === rc);
        if (resHosp.length > 0) {
          await conn.execute('DELETE FROM `hospitalizationhistory` WHERE `resCode` = ?', [rc]);
          for (const h of resHosp) {
            await conn.execute(
              `INSERT INTO \`hospitalizationhistory\` (\`resCode\`, \`dateAdmit\`, \`dateRelease\`, \`hospitalName\`, \`diagnosis\`)
               VALUES (?, ?, ?, ?, ?)`,
              [
                rc,
                String(h.dateAdmit ?? '').slice(0, 32),
                String(h.dateRelease ?? '').slice(0, 32),
                String(h.hospitalName ?? '').slice(0, 200),
                String(h.diagnosis ?? '').slice(0, 320),
              ]
            );
          }
        }

        const resMaint = maintenances.filter((m: { resCode?: string }) => m.resCode === rc);
        if (resMaint.length > 0) {
          await conn.execute('DELETE FROM `maintenance` WHERE `resCode` = ?', [rc]);
          for (const m of resMaint) {
            await conn.execute(
              `INSERT INTO \`maintenance\` (\`resCode\`, \`medicine\`, \`medicationFor\`, \`dosage\`, \`status\`)
               VALUES (?, ?, ?, ?, ?)`,
              [
                rc,
                String(m.medicine ?? '').slice(0, 160),
                String(m.medicationFor ?? '').slice(0, 160),
                String(m.dosage ?? '').slice(0, 160),
                String(m.status ?? 'Active').slice(0, 32),
              ]
            );
          }
        }
      }

      await conn.commit();

      res.json({
        ok: true,
        message: `Transferred ${syncedHouseholdCodes.length} household(s) and ${syncedResidentCodes.length} resident(s) to ${creds.database}.`,
        counts: {
          households: syncedHouseholdCodes.length,
          residents: syncedResidentCodes.length,
          addresses: addresses.length,
          jobs: jobs.length,
          educations: educations.length,
          basicMeds: basicMeds.length,
          vaccinations: vaccinations.length,
          hospitalizations: hospitalizations.length,
          maintenances: maintenances.length,
        },
        syncedHouseholdCodes,
        syncedResidentCodes,
      });
    } catch (err) {
      if (conn) {
        await conn.rollback().catch(() => {});
      }
      res.status(400).json({
        ok: false,
        message: formatMySQLError(err),
      });
    } finally {
      if (conn) {
        await conn.end().catch(() => {});
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd && fs.existsSync(path.resolve(__dirname, 'index.html'))) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`BIS Field Survey server listening on port ${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

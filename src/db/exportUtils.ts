import type { SyncPayload } from '../types/survey';

function sqlValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }
  const escaped = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${escaped}'`;
}

export function buildMySQLDump(
  payload: SyncPayload,
  enumeratorName: string,
  databaseName: string
): string {
  const safeDb = databaseName.replace(/[^a-zA-Z0-9_$-]/g, '') || 'bis_db';
  const now = new Date().toISOString();
  const lines: string[] = [
    `-- BIS Field Survey — Offline Batch Export`,
    `-- Target MySQL Database: ${safeDb}`,
    `-- Enumerator: ${enumeratorName.replace(/[\r\n]/g, ' ')}`,
    `-- Generated At: ${now}`,
    `-- Counts: ${payload.households.length} households, ${payload.residents.length} residents`,
    ``,
    `SET NAMES utf8mb4;`,
    `SET FOREIGN_KEY_CHECKS = 0;`,
    `USE \`${safeDb}\`;`,
    ``,
  ];

  if (payload.households.length > 0) {
    lines.push(`-- Households (${payload.households.length})`);
    for (const h of payload.households) {
      lines.push(
        `INSERT INTO \`household\` (\`code\`, \`status\`, \`address\`, \`long\`, \`latt\`, \`lastName\`) VALUES (${[
          sqlValue(h.code),
          sqlValue(h.status || 'Active'),
          sqlValue(h.address),
          sqlValue(Number(h.long) || 0),
          sqlValue(Number(h.latt) || 0),
          sqlValue(h.lastName),
        ].join(', ')}) ON DUPLICATE KEY UPDATE \`status\`=VALUES(\`status\`), \`address\`=VALUES(\`address\`), \`long\`=VALUES(\`long\`), \`latt\`=VALUES(\`latt\`), \`lastName\`=VALUES(\`lastName\`);`
      );
    }
    lines.push('');
  }

  if (payload.residents.length > 0) {
    lines.push(`-- Residents (${payload.residents.length})`);
    for (const r of payload.residents) {
      lines.push(
        `INSERT INTO \`residents\` (\`firstName\`, \`middleName\`, \`lastName\`, \`sex\`, \`bday\`, \`birthPlace\`, \`bloodType\`, \`civilStatus\`, \`citizenship\`, \`religion\`, \`height\`, \`weight\`, \`fatherName\`, \`motherMaidenName\`, \`educationalAttainment\`, \`code\`, \`houseHoldCode\`, \`status\`, \`isPWD\`, \`isIPMember\`, \`resType\`, \`photoFile\`) VALUES (${[
          sqlValue(r.firstName),
          sqlValue(r.middleName),
          sqlValue(r.lastName),
          sqlValue(r.sex),
          sqlValue(r.bday),
          sqlValue(r.birthPlace),
          sqlValue(r.bloodType || 'Unknown'),
          sqlValue(r.civilStatus || 'Single'),
          sqlValue(r.citizenship || 'Filipino'),
          sqlValue(r.religion),
          sqlValue(r.height),
          sqlValue(r.weight),
          sqlValue(r.fatherName),
          sqlValue(r.motherMaidenName),
          sqlValue(r.educationalAttainment),
          sqlValue(r.code),
          sqlValue(r.houseHoldCode || null),
          sqlValue(r.status || 'Active'),
          sqlValue(r.isPWD ? 1 : 0),
          sqlValue(r.isIPMember ? 1 : 0),
          sqlValue(r.resType || 'Resident'),
          sqlValue(r.photoFile || null),
        ].join(', ')}) ON DUPLICATE KEY UPDATE \`firstName\`=VALUES(\`firstName\`), \`middleName\`=VALUES(\`middleName\`), \`lastName\`=VALUES(\`lastName\`), \`sex\`=VALUES(\`sex\`), \`bday\`=VALUES(\`bday\`), \`birthPlace\`=VALUES(\`birthPlace\`), \`bloodType\`=VALUES(\`bloodType\`), \`civilStatus\`=VALUES(\`civilStatus\`), \`citizenship\`=VALUES(\`citizenship\`), \`religion\`=VALUES(\`religion\`), \`height\`=VALUES(\`height\`), \`weight\`=VALUES(\`weight\`), \`fatherName\`=VALUES(\`fatherName\`), \`motherMaidenName\`=VALUES(\`motherMaidenName\`), \`educationalAttainment\`=VALUES(\`educationalAttainment\`), \`houseHoldCode\`=VALUES(\`houseHoldCode\`), \`status\`=VALUES(\`status\`), \`isPWD\`=VALUES(\`isPWD\`), \`isIPMember\`=VALUES(\`isIPMember\`), \`resType\`=VALUES(\`resType\`);`
      );
    }
    lines.push('');
  }

  if (payload.addresses.length > 0) {
    lines.push(`-- Addresses (${payload.addresses.length})`);
    const resCodes = [...new Set(payload.addresses.map((a) => a.residentCode))];
    for (const rc of resCodes) {
      lines.push(`DELETE FROM \`addresses\` WHERE \`residentCode\` = ${sqlValue(rc)};`);
    }
    for (const a of payload.addresses) {
      lines.push(
        `INSERT INTO \`addresses\` (\`bldg_no\`, \`street_purok\`, \`barangay\`, \`cityMunicipal\`, \`Province\`, \`residentCode\`, \`status\`, \`recordedAt\`) VALUES (${[
          sqlValue(a.bldg_no),
          sqlValue(a.street_purok),
          sqlValue(a.barangay),
          sqlValue(a.cityMunicipal),
          sqlValue(a.Province),
          sqlValue(a.residentCode),
          sqlValue(a.status || 'Current'),
          sqlValue(a.recordedAt),
        ].join(', ')});`
      );
    }
    lines.push('');
  }

  if (payload.jobs.length > 0) {
    lines.push(`-- Jobs (${payload.jobs.length})`);
    const resCodes = [...new Set(payload.jobs.map((j) => j.residentCode))];
    for (const rc of resCodes) {
      lines.push(`DELETE FROM \`jobs\` WHERE \`residentCode\` = ${sqlValue(rc)};`);
    }
    for (const j of payload.jobs) {
      lines.push(
        `INSERT INTO \`jobs\` (\`jobDescription\`, \`residentCode\`, \`companyAgency\`, \`status\`, \`startedAt\`) VALUES (${[
          sqlValue(j.jobDescription),
          sqlValue(j.residentCode),
          sqlValue(j.companyAgency),
          sqlValue(j.status || 'Current'),
          sqlValue(j.startedAt),
        ].join(', ')});`
      );
    }
    lines.push('');
  }

  if (payload.educations.length > 0) {
    lines.push(`-- Education History (${payload.educations.length})`);
    const resCodes = [...new Set(payload.educations.map((e) => e.residentCode))];
    for (const rc of resCodes) {
      lines.push(`DELETE FROM \`educationhistory\` WHERE \`residentCode\` = ${sqlValue(rc)};`);
    }
    for (const e of payload.educations) {
      lines.push(
        `INSERT INTO \`educationhistory\` (\`level\`, \`schoolName\`, \`schoolAddress\`, \`yearGraduated\`, \`residentCode\`) VALUES (${[
          sqlValue(e.level),
          sqlValue(e.schoolName),
          sqlValue(e.schoolAddress),
          sqlValue(e.yearGraduated),
          sqlValue(e.residentCode),
        ].join(', ')});`
      );
    }
    lines.push('');
  }

  if (payload.basicMeds.length > 0) {
    lines.push(`-- Basic Medical Records (${payload.basicMeds.length})`);
    for (const m of payload.basicMeds) {
      lines.push(
        `INSERT INTO \`basicmedrecs\` (\`resCode\`, \`allergies\`, \`chronicCondition\`, \`famMedHistory\`, \`currentMedication\`, \`updatedAt\`) VALUES (${[
          sqlValue(m.resCode),
          sqlValue(m.allergies || 'None reported'),
          sqlValue(m.chronicCondition || 'None reported'),
          sqlValue(m.famMedHistory || 'None reported'),
          sqlValue(m.currentMedication || 'None'),
          sqlValue(m.updatedAt),
        ].join(', ')}) ON DUPLICATE KEY UPDATE \`allergies\`=VALUES(\`allergies\`), \`chronicCondition\`=VALUES(\`chronicCondition\`), \`famMedHistory\`=VALUES(\`famMedHistory\`), \`currentMedication\`=VALUES(\`currentMedication\`), \`updatedAt\`=VALUES(\`updatedAt\`);`
      );
    }
    lines.push('');
  }

  if (payload.vaccinations.length > 0) {
    lines.push(`-- Vaccination History (${payload.vaccinations.length})`);
    const resCodes = [...new Set(payload.vaccinations.map((v) => v.resCode))];
    for (const rc of resCodes) {
      lines.push(`DELETE FROM \`vaccinationhistory\` WHERE \`resCode\` = ${sqlValue(rc)};`);
    }
    for (const v of payload.vaccinations) {
      lines.push(
        `INSERT INTO \`vaccinationhistory\` (\`resCode\`, \`dateVaccinated\`, \`vaccine\`, \`dose\`, \`administeredBy\`) VALUES (${[
          sqlValue(v.resCode),
          sqlValue(v.dateVaccinated),
          sqlValue(v.vaccine),
          sqlValue(v.dose || '1st Dose'),
          sqlValue(v.administeredBy || 'Barangay Health Center'),
        ].join(', ')});`
      );
    }
    lines.push('');
  }

  if (payload.hospitalizations.length > 0) {
    lines.push(`-- Hospitalization History (${payload.hospitalizations.length})`);
    const resCodes = [...new Set(payload.hospitalizations.map((h) => h.resCode))];
    for (const rc of resCodes) {
      lines.push(`DELETE FROM \`hospitalizationhistory\` WHERE \`resCode\` = ${sqlValue(rc)};`);
    }
    for (const h of payload.hospitalizations) {
      lines.push(
        `INSERT INTO \`hospitalizationhistory\` (\`resCode\`, \`dateAdmit\`, \`dateRelease\`, \`hospitalName\`, \`diagnosis\`) VALUES (${[
          sqlValue(h.resCode),
          sqlValue(h.dateAdmit),
          sqlValue(h.dateRelease),
          sqlValue(h.hospitalName),
          sqlValue(h.diagnosis),
        ].join(', ')});`
      );
    }
    lines.push('');
  }

  if (payload.maintenances.length > 0) {
    lines.push(`-- Maintenance Medications (${payload.maintenances.length})`);
    const resCodes = [...new Set(payload.maintenances.map((m) => m.resCode))];
    for (const rc of resCodes) {
      lines.push(`DELETE FROM \`maintenance\` WHERE \`resCode\` = ${sqlValue(rc)};`);
    }
    for (const m of payload.maintenances) {
      lines.push(
        `INSERT INTO \`maintenance\` (\`resCode\`, \`medicine\`, \`medicationFor\`, \`dosage\`, \`status\`) VALUES (${[
          sqlValue(m.resCode),
          sqlValue(m.medicine),
          sqlValue(m.medicationFor),
          sqlValue(m.dosage),
          sqlValue(m.status || 'Active'),
        ].join(', ')});`
      );
    }
    lines.push('');
  }

  lines.push(`SET FOREIGN_KEY_CHECKS = 1;`);
  return lines.join('\n');
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildResidentsCSV(payload: SyncPayload): string {
  const hhMap = new Map(payload.households.map((h) => [h.code, h]));
  const addrMap = new Map(payload.addresses.map((a) => [a.residentCode, a]));
  const header = [
    'code',
    'houseHoldCode',
    'householdLastName',
    'householdLat',
    'householdLong',
    'firstName',
    'middleName',
    'lastName',
    'sex',
    'bday',
    'birthPlace',
    'bloodType',
    'civilStatus',
    'citizenship',
    'religion',
    'height',
    'weight',
    'educationalAttainment',
    'isPWD',
    'isIPMember',
    'resType',
    'street_purok',
    'barangay',
    'cityMunicipal',
    'Province',
    'syncStatus',
    'surveyedAt',
  ];

  const rows = payload.residents.map((r) => {
    const hh = r.houseHoldCode ? hhMap.get(r.houseHoldCode) : undefined;
    const addr = addrMap.get(r.code);
    return [
      r.code,
      r.houseHoldCode ?? '',
      hh?.lastName ?? '',
      hh?.latt ?? '',
      hh?.long ?? '',
      r.firstName,
      r.middleName,
      r.lastName,
      r.sex,
      r.bday,
      r.birthPlace,
      r.bloodType,
      r.civilStatus,
      r.citizenship,
      r.religion,
      r.height,
      r.weight,
      r.educationalAttainment,
      r.isPWD,
      r.isIPMember,
      r.resType,
      addr?.street_purok ?? '',
      addr?.barangay ?? '',
      addr?.cityMunicipal ?? '',
      addr?.Province ?? '',
      r.syncStatus,
      r.surveyedAt,
    ]
      .map(csvCell)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}

export function triggerDownload(
  content: BlobPart,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

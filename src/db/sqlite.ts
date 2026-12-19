import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import type {
  AddressRecord,
  BasicMedRecord,
  EducationRecord,
  HospitalizationRecord,
  HouseholdRecord,
  JobRecord,
  MaintenanceRecord,
  MySQLCredentials,
  ProfileRecord,
  ResidentDetailBundle,
  ResidentRecord,
  SyncLogRecord,
  SyncPayload,
  TableCountSummary,
  VaccinationRecord,
} from '../types/survey';

const IDB_NAME = 'bis_field_survey_sqlite_v1';
const IDB_STORE = 'database_snapshots';
const IDB_KEY = 'primary_sqlite_db';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let dbInstance: Database | null = null;

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readSnapshot(): Promise<Uint8Array | null> {
  try {
    const idb = await openIndexedDB();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        idb.close();
        resolve(req.result instanceof Uint8Array ? req.result : null);
      };
      req.onerror = () => {
        idb.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

async function writeSnapshot(data: Uint8Array): Promise<void> {
  const idb = await openIndexedDB();
  await new Promise<void>((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(data, IDB_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => idb.close();
    tx.onerror = () => {
      idb.close();
      reject(tx.error);
    };
  });
}

async function getSqlModule(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    sqlModulePromise = initSqlJs({
      locateFile: () => '/sql-wasm.wasm',
    });
  }
  return sqlModulePromise;
}

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mysql_credentials (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  host TEXT NOT NULL,
  port INTEGER NOT NULL DEFAULT 3306,
  username TEXT NOT NULL,
  password TEXT NOT NULL DEFAULT '',
  database_name TEXT NOT NULL DEFAULT 'bis_db',
  updatedAt TEXT NOT NULL,
  lastTestedAt TEXT,
  lastTestStatus TEXT
);

CREATE TABLE IF NOT EXISTS household (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'Active',
  address TEXT NOT NULL,
  "long" REAL NOT NULL DEFAULT 0,
  latt REAL NOT NULL DEFAULT 0,
  lastName TEXT NOT NULL,
  gpsAccuracy REAL,
  syncStatus TEXT NOT NULL DEFAULT 'pending',
  surveyedAt TEXT NOT NULL,
  syncedAt TEXT
);

CREATE TABLE IF NOT EXISTS residents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  firstName TEXT NOT NULL,
  middleName TEXT NOT NULL DEFAULT '',
  lastName TEXT NOT NULL,
  sex TEXT NOT NULL,
  bday TEXT NOT NULL,
  birthPlace TEXT NOT NULL DEFAULT '',
  bloodType TEXT NOT NULL DEFAULT 'Unknown',
  civilStatus TEXT NOT NULL DEFAULT 'Single',
  citizenship TEXT NOT NULL DEFAULT 'Filipino',
  religion TEXT NOT NULL DEFAULT '',
  height TEXT NOT NULL DEFAULT '',
  weight TEXT NOT NULL DEFAULT '',
  fatherName TEXT NOT NULL DEFAULT '',
  motherMaidenName TEXT NOT NULL DEFAULT '',
  educationalAttainment TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL UNIQUE,
  houseHoldCode TEXT,
  status TEXT NOT NULL DEFAULT 'Active',
  isPWD INTEGER NOT NULL DEFAULT 0,
  isIPMember INTEGER NOT NULL DEFAULT 0,
  resType TEXT NOT NULL DEFAULT 'Resident',
  photoFile TEXT,
  syncStatus TEXT NOT NULL DEFAULT 'pending',
  surveyedAt TEXT NOT NULL,
  syncedAt TEXT,
  FOREIGN KEY (houseHoldCode) REFERENCES household(code) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bldg_no TEXT NOT NULL DEFAULT '',
  street_purok TEXT NOT NULL,
  barangay TEXT NOT NULL DEFAULT 'Barangay San Isidro',
  cityMunicipal TEXT NOT NULL DEFAULT 'Calauan',
  Province TEXT NOT NULL DEFAULT 'Laguna',
  residentCode TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Current',
  recordedAt TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (residentCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jobDescription TEXT NOT NULL,
  residentCode TEXT NOT NULL,
  companyAgency TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Current',
  startedAt TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (residentCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS educationhistory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT NOT NULL,
  schoolName TEXT NOT NULL,
  schoolAddress TEXT NOT NULL DEFAULT '',
  yearGraduated TEXT NOT NULL DEFAULT '',
  residentCode TEXT NOT NULL,
  FOREIGN KEY (residentCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS basicmedrecs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resCode TEXT NOT NULL UNIQUE,
  allergies TEXT NOT NULL DEFAULT 'None reported',
  chronicCondition TEXT NOT NULL DEFAULT 'None reported',
  famMedHistory TEXT NOT NULL DEFAULT 'None reported',
  currentMedication TEXT NOT NULL DEFAULT 'None',
  updatedAt TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (resCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS vaccinationhistory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resCode TEXT NOT NULL,
  dateVaccinated TEXT NOT NULL,
  vaccine TEXT NOT NULL,
  dose TEXT NOT NULL DEFAULT '1st Dose',
  administeredBy TEXT NOT NULL DEFAULT 'Barangay Health Center',
  FOREIGN KEY (resCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS hospitalizationhistory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resCode TEXT NOT NULL,
  dateAdmit TEXT NOT NULL,
  dateRelease TEXT NOT NULL DEFAULT '',
  hospitalName TEXT NOT NULL,
  diagnosis TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (resCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS maintenance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resCode TEXT NOT NULL,
  medicine TEXT NOT NULL,
  medicationFor TEXT NOT NULL,
  dosage TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  FOREIGN KEY (resCode) REFERENCES residents(code) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  syncedAt TEXT NOT NULL,
  method TEXT NOT NULL,
  householdsCount INTEGER NOT NULL DEFAULT 0,
  residentsCount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  message TEXT NOT NULL
);
`;

function queryAll<T>(db: Database, sql: string, params: Array<string | number | null> = []): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return rows;
}

function queryOne<T>(db: Database, sql: string, params: Array<string | number | null> = []): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

async function persist(db: Database): Promise<void> {
  const exported = db.export();
  await writeSnapshot(exported);
}

export async function initSQLite(): Promise<Database> {
  if (dbInstance) return dbInstance;
  const SQL = await getSqlModule();
  const saved = await readSnapshot();
  const db = saved ? new SQL.Database(saved) : new SQL.Database();
  db.run(SCHEMA_SQL);
  dbInstance = db;
  if (!saved) {
    await persist(db);
  }
  return db;
}

function getDb(): Database {
  if (!dbInstance) {
    throw new Error('SQLite database has not been initialized yet.');
  }
  return dbInstance;
}

export function getProfile(): ProfileRecord | null {
  return queryOne<ProfileRecord>(getDb(), 'SELECT * FROM profile WHERE id = 1');
}

export async function saveProfile(name: string): Promise<ProfileRecord> {
  const db = getDb();
  const existing = getProfile();
  const now = new Date().toISOString();
  const cleanName = name.trim();
  if (existing) {
    db.run('UPDATE profile SET name = ?, updatedAt = ? WHERE id = 1', [cleanName, now]);
  } else {
    db.run('INSERT INTO profile (id, name, createdAt, updatedAt) VALUES (1, ?, ?, ?)', [
      cleanName,
      now,
      now,
    ]);
  }
  await persist(db);
  return getProfile()!;
}

export function getCredentials(): MySQLCredentials | null {
  return queryOne<MySQLCredentials>(getDb(), 'SELECT * FROM mysql_credentials WHERE id = 1');
}

export async function saveCredentials(input: {
  host: string;
  port: number;
  username: string;
  password: string;
  database_name: string;
}): Promise<MySQLCredentials> {
  const db = getDb();
  const existing = getCredentials();
  const now = new Date().toISOString();
  const cleanHost = input.host.trim();
  const cleanPort = Math.min(65535, Math.max(1, Number(input.port) || 3306));
  const cleanUser = input.username.trim();
  const cleanDb = input.database_name.trim() || 'bis_db';

  if (existing) {
    db.run(
      `UPDATE mysql_credentials
       SET host = ?, port = ?, username = ?, password = ?, database_name = ?, updatedAt = ?
       WHERE id = 1`,
      [cleanHost, cleanPort, cleanUser, input.password, cleanDb, now]
    );
  } else {
    db.run(
      `INSERT INTO mysql_credentials (id, host, port, username, password, database_name, updatedAt)
       VALUES (1, ?, ?, ?, ?, ?, ?)`,
      [cleanHost, cleanPort, cleanUser, input.password, cleanDb, now]
    );
  }
  await persist(db);
  return getCredentials()!;
}

export async function updateCredentialTestResult(status: string): Promise<void> {
  const db = getDb();
  if (!getCredentials()) return;
  db.run('UPDATE mysql_credentials SET lastTestedAt = ?, lastTestStatus = ? WHERE id = 1', [
    new Date().toISOString(),
    status,
  ]);
  await persist(db);
}

export function listHouseholds(): HouseholdRecord[] {
  return queryAll<HouseholdRecord>(
    getDb(),
    'SELECT * FROM household ORDER BY surveyedAt DESC, id DESC'
  );
}

export async function saveHousehold(record: Omit<HouseholdRecord, 'id' | 'syncStatus' | 'surveyedAt' | 'syncedAt'> & {
  surveyedAt?: string;
}): Promise<HouseholdRecord> {
  const db = getDb();
  const now = new Date().toISOString();
  const existing = queryOne<HouseholdRecord>(getDb(), 'SELECT * FROM household WHERE code = ?', [
    record.code,
  ]);

  if (existing) {
    db.run(
      `UPDATE household
       SET status = ?, address = ?, "long" = ?, latt = ?, lastName = ?, gpsAccuracy = ?, syncStatus = 'pending', surveyedAt = ?
       WHERE code = ?`,
      [
        record.status || 'Active',
        record.address.trim(),
        Number(record.long) || 0,
        Number(record.latt) || 0,
        record.lastName.trim(),
        record.gpsAccuracy ?? null,
        now,
        record.code,
      ]
    );
  } else {
    db.run(
      `INSERT INTO household (code, status, address, "long", latt, lastName, gpsAccuracy, syncStatus, surveyedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [
        record.code.trim(),
        record.status || 'Active',
        record.address.trim(),
        Number(record.long) || 0,
        Number(record.latt) || 0,
        record.lastName.trim(),
        record.gpsAccuracy ?? null,
        record.surveyedAt || now,
      ]
    );
  }
  await persist(db);
  return queryOne<HouseholdRecord>(db, 'SELECT * FROM household WHERE code = ?', [record.code])!;
}

export async function deleteHousehold(code: string): Promise<void> {
  const db = getDb();
  db.run('DELETE FROM household WHERE code = ?', [code]);
  await persist(db);
}

export function listResidents(): ResidentRecord[] {
  return queryAll<ResidentRecord>(
    getDb(),
    'SELECT * FROM residents ORDER BY surveyedAt DESC, id DESC'
  );
}

export function listAllAddresses(): AddressRecord[] {
  return queryAll<AddressRecord>(getDb(), 'SELECT * FROM addresses');
}

export function getResidentDetail(code: string): ResidentDetailBundle | null {
  const db = getDb();
  const resident = queryOne<ResidentRecord>(db, 'SELECT * FROM residents WHERE code = ?', [code]);
  if (!resident) return null;
  return {
    resident,
    address: queryOne<AddressRecord>(db, 'SELECT * FROM addresses WHERE residentCode = ? LIMIT 1', [
      code,
    ]),
    jobs: queryAll<JobRecord>(db, 'SELECT * FROM jobs WHERE residentCode = ? ORDER BY id DESC', [
      code,
    ]),
    educations: queryAll<EducationRecord>(
      db,
      'SELECT * FROM educationhistory WHERE residentCode = ? ORDER BY id DESC',
      [code]
    ),
    basicMed: queryOne<BasicMedRecord>(db, 'SELECT * FROM basicmedrecs WHERE resCode = ? LIMIT 1', [
      code,
    ]),
    vaccinations: queryAll<VaccinationRecord>(
      db,
      'SELECT * FROM vaccinationhistory WHERE resCode = ? ORDER BY id DESC',
      [code]
    ),
    hospitalizations: queryAll<HospitalizationRecord>(
      db,
      'SELECT * FROM hospitalizationhistory WHERE resCode = ? ORDER BY id DESC',
      [code]
    ),
    maintenances: queryAll<MaintenanceRecord>(
      db,
      'SELECT * FROM maintenance WHERE resCode = ? ORDER BY id DESC',
      [code]
    ),
  };
}

export async function saveResidentWithDetails(bundle: {
  resident: Omit<ResidentRecord, 'id' | 'syncStatus' | 'surveyedAt' | 'syncedAt'>;
  address: Omit<AddressRecord, 'id' | 'residentCode'>;
  jobs: Array<Omit<JobRecord, 'id' | 'residentCode'>>;
  educations: Array<Omit<EducationRecord, 'id' | 'residentCode'>>;
  basicMed: Omit<BasicMedRecord, 'id' | 'resCode' | 'updatedAt'>;
  vaccinations: Array<Omit<VaccinationRecord, 'id' | 'resCode'>>;
  hospitalizations: Array<Omit<HospitalizationRecord, 'id' | 'resCode'>>;
  maintenances: Array<Omit<MaintenanceRecord, 'id' | 'resCode'>>;
}): Promise<ResidentRecord> {
  const db = getDb();
  const r = bundle.resident;
  const now = new Date().toISOString();
  const existing = queryOne<ResidentRecord>(db, 'SELECT * FROM residents WHERE code = ?', [r.code]);

  db.run('BEGIN TRANSACTION');
  try {
    if (existing) {
      db.run(
        `UPDATE residents
         SET firstName = ?, middleName = ?, lastName = ?, sex = ?, bday = ?, birthPlace = ?,
             bloodType = ?, civilStatus = ?, citizenship = ?, religion = ?, height = ?, weight = ?,
             fatherName = ?, motherMaidenName = ?, educationalAttainment = ?, houseHoldCode = ?,
             status = ?, isPWD = ?, isIPMember = ?, resType = ?, photoFile = ?,
             syncStatus = 'pending', surveyedAt = ?
         WHERE code = ?`,
        [
          r.firstName.trim(),
          r.middleName.trim(),
          r.lastName.trim(),
          r.sex,
          r.bday,
          r.birthPlace.trim(),
          r.bloodType || 'Unknown',
          r.civilStatus || 'Single',
          r.citizenship.trim() || 'Filipino',
          r.religion.trim(),
          r.height.trim(),
          r.weight.trim(),
          r.fatherName.trim(),
          r.motherMaidenName.trim(),
          r.educationalAttainment.trim(),
          r.houseHoldCode || null,
          r.status || 'Active',
          r.isPWD ? 1 : 0,
          r.isIPMember ? 1 : 0,
          r.resType || 'Resident',
          r.photoFile || null,
          now,
          r.code,
        ]
      );
    } else {
      db.run(
        `INSERT INTO residents (
           firstName, middleName, lastName, sex, bday, birthPlace, bloodType, civilStatus,
           citizenship, religion, height, weight, fatherName, motherMaidenName,
           educationalAttainment, code, houseHoldCode, status, isPWD, isIPMember, resType,
           photoFile, syncStatus, surveyedAt
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [
          r.firstName.trim(),
          r.middleName.trim(),
          r.lastName.trim(),
          r.sex,
          r.bday,
          r.birthPlace.trim(),
          r.bloodType || 'Unknown',
          r.civilStatus || 'Single',
          r.citizenship.trim() || 'Filipino',
          r.religion.trim(),
          r.height.trim(),
          r.weight.trim(),
          r.fatherName.trim(),
          r.motherMaidenName.trim(),
          r.educationalAttainment.trim(),
          r.code,
          r.houseHoldCode || null,
          r.status || 'Active',
          r.isPWD ? 1 : 0,
          r.isIPMember ? 1 : 0,
          r.resType || 'Resident',
          r.photoFile || null,
          now,
        ]
      );
    }

    // Replace address
    db.run('DELETE FROM addresses WHERE residentCode = ?', [r.code]);
    if (bundle.address.street_purok.trim() || bundle.address.bldg_no.trim()) {
      db.run(
        `INSERT INTO addresses (bldg_no, street_purok, barangay, cityMunicipal, Province, residentCode, status, recordedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bundle.address.bldg_no.trim(),
          bundle.address.street_purok.trim() || 'Purok 1',
          bundle.address.barangay.trim() || 'Barangay San Isidro',
          bundle.address.cityMunicipal.trim() || 'Calauan',
          bundle.address.Province.trim() || 'Laguna',
          r.code,
          bundle.address.status || 'Current',
          bundle.address.recordedAt || now.slice(0, 10),
        ]
      );
    }

    // Replace jobs
    db.run('DELETE FROM jobs WHERE residentCode = ?', [r.code]);
    for (const j of bundle.jobs) {
      if (!j.jobDescription.trim()) continue;
      db.run(
        `INSERT INTO jobs (jobDescription, residentCode, companyAgency, status, startedAt)
         VALUES (?, ?, ?, ?, ?)`,
        [j.jobDescription.trim(), r.code, j.companyAgency.trim(), j.status || 'Current', j.startedAt]
      );
    }

    // Replace educationhistory
    db.run('DELETE FROM educationhistory WHERE residentCode = ?', [r.code]);
    for (const e of bundle.educations) {
      if (!e.schoolName.trim() && !e.level.trim()) continue;
      db.run(
        `INSERT INTO educationhistory (level, schoolName, schoolAddress, yearGraduated, residentCode)
         VALUES (?, ?, ?, ?, ?)`,
        [e.level.trim(), e.schoolName.trim(), e.schoolAddress.trim(), e.yearGraduated.trim(), r.code]
      );
    }

    // Upsert basicmedrecs if any meaningful value provided
    const bm = bundle.basicMed;
    const hasMedData =
      (bm.allergies && bm.allergies !== 'None reported') ||
      (bm.chronicCondition && bm.chronicCondition !== 'None reported') ||
      (bm.famMedHistory && bm.famMedHistory !== 'None reported') ||
      (bm.currentMedication && bm.currentMedication !== 'None');
    if (hasMedData || queryOne(db, 'SELECT id FROM basicmedrecs WHERE resCode = ?', [r.code])) {
      db.run(
        `INSERT INTO basicmedrecs (resCode, allergies, chronicCondition, famMedHistory, currentMedication, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(resCode) DO UPDATE SET
           allergies = excluded.allergies,
           chronicCondition = excluded.chronicCondition,
           famMedHistory = excluded.famMedHistory,
           currentMedication = excluded.currentMedication,
           updatedAt = excluded.updatedAt`,
        [
          r.code,
          bm.allergies.trim() || 'None reported',
          bm.chronicCondition.trim() || 'None reported',
          bm.famMedHistory.trim() || 'None reported',
          bm.currentMedication.trim() || 'None',
          now.slice(0, 10),
        ]
      );
    }

    // Replace vaccinationhistory
    db.run('DELETE FROM vaccinationhistory WHERE resCode = ?', [r.code]);
    for (const v of bundle.vaccinations) {
      if (!v.vaccine.trim()) continue;
      db.run(
        `INSERT INTO vaccinationhistory (resCode, dateVaccinated, vaccine, dose, administeredBy)
         VALUES (?, ?, ?, ?, ?)`,
        [
          r.code,
          v.dateVaccinated,
          v.vaccine.trim(),
          v.dose.trim() || '1st Dose',
          v.administeredBy.trim() || 'Barangay Health Center',
        ]
      );
    }

    // Replace hospitalizationhistory
    db.run('DELETE FROM hospitalizationhistory WHERE resCode = ?', [r.code]);
    for (const h of bundle.hospitalizations) {
      if (!h.hospitalName.trim()) continue;
      db.run(
        `INSERT INTO hospitalizationhistory (resCode, dateAdmit, dateRelease, hospitalName, diagnosis)
         VALUES (?, ?, ?, ?, ?)`,
        [r.code, h.dateAdmit, h.dateRelease, h.hospitalName.trim(), h.diagnosis.trim()]
      );
    }

    // Replace maintenance
    db.run('DELETE FROM maintenance WHERE resCode = ?', [r.code]);
    for (const m of bundle.maintenances) {
      if (!m.medicine.trim()) continue;
      db.run(
        `INSERT INTO maintenance (resCode, medicine, medicationFor, dosage, status)
         VALUES (?, ?, ?, ?, ?)`,
        [r.code, m.medicine.trim(), m.medicationFor.trim(), m.dosage.trim(), m.status || 'Active']
      );
    }

    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  await persist(db);
  return queryOne<ResidentRecord>(db, 'SELECT * FROM residents WHERE code = ?', [r.code])!;
}

export async function deleteResident(code: string): Promise<void> {
  const db = getDb();
  db.run('DELETE FROM residents WHERE code = ?', [code]);
  await persist(db);
}

export function buildSyncPayload(scope: 'pending' | 'all' = 'pending'): SyncPayload {
  const db = getDb();
  const households =
    scope === 'pending'
      ? queryAll<HouseholdRecord>(db, "SELECT * FROM household WHERE syncStatus = 'pending'")
      : queryAll<HouseholdRecord>(db, 'SELECT * FROM household');

  const residents =
    scope === 'pending'
      ? queryAll<ResidentRecord>(db, "SELECT * FROM residents WHERE syncStatus = 'pending'")
      : queryAll<ResidentRecord>(db, 'SELECT * FROM residents');

  // Ensure any household referenced by a pending resident is also included for FK safety
  const includedHhCodes = new Set(households.map((h) => h.code));
  const extraHhCodes = residents
    .map((r) => r.houseHoldCode)
    .filter((c): c is string => Boolean(c) && !includedHhCodes.has(c!));

  if (extraHhCodes.length > 0) {
    const placeholders = extraHhCodes.map(() => '?').join(',');
    const extraHhs = queryAll<HouseholdRecord>(
      db,
      `SELECT * FROM household WHERE code IN (${placeholders})`,
      extraHhCodes
    );
    households.push(...extraHhs);
  }

  const resCodes = residents.map((r) => r.code);
  if (resCodes.length === 0) {
    return {
      households,
      residents: [],
      addresses: [],
      jobs: [],
      educations: [],
      basicMeds: [],
      vaccinations: [],
      hospitalizations: [],
      maintenances: [],
    };
  }

  const ph = resCodes.map(() => '?').join(',');
  return {
    households,
    residents,
    addresses: queryAll<AddressRecord>(
      db,
      `SELECT * FROM addresses WHERE residentCode IN (${ph})`,
      resCodes
    ),
    jobs: queryAll<JobRecord>(db, `SELECT * FROM jobs WHERE residentCode IN (${ph})`, resCodes),
    educations: queryAll<EducationRecord>(
      db,
      `SELECT * FROM educationhistory WHERE residentCode IN (${ph})`,
      resCodes
    ),
    basicMeds: queryAll<BasicMedRecord>(
      db,
      `SELECT * FROM basicmedrecs WHERE resCode IN (${ph})`,
      resCodes
    ),
    vaccinations: queryAll<VaccinationRecord>(
      db,
      `SELECT * FROM vaccinationhistory WHERE resCode IN (${ph})`,
      resCodes
    ),
    hospitalizations: queryAll<HospitalizationRecord>(
      db,
      `SELECT * FROM hospitalizationhistory WHERE resCode IN (${ph})`,
      resCodes
    ),
    maintenances: queryAll<MaintenanceRecord>(
      db,
      `SELECT * FROM maintenance WHERE resCode IN (${ph})`,
      resCodes
    ),
  };
}

export async function markRecordsSynced(
  householdCodes: string[],
  residentCodes: string[]
): Promise<void> {
  const db = getDb();
  const now = new Date().toISOString();
  db.run('BEGIN TRANSACTION');
  try {
    for (const code of householdCodes) {
      db.run("UPDATE household SET syncStatus = 'synced', syncedAt = ? WHERE code = ?", [
        now,
        code,
      ]);
    }
    for (const code of residentCodes) {
      db.run("UPDATE residents SET syncStatus = 'synced', syncedAt = ? WHERE code = ?", [
        now,
        code,
      ]);
    }
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
  await persist(db);
}

export function listSyncLogs(): SyncLogRecord[] {
  return queryAll<SyncLogRecord>(getDb(), 'SELECT * FROM sync_logs ORDER BY id DESC LIMIT 40');
}

export async function addSyncLog(log: Omit<SyncLogRecord, 'id' | 'syncedAt'>): Promise<void> {
  const db = getDb();
  db.run(
    `INSERT INTO sync_logs (syncedAt, method, householdsCount, residentsCount, status, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      new Date().toISOString(),
      log.method,
      log.householdsCount,
      log.residentsCount,
      log.status,
      log.message,
    ]
  );
  await persist(db);
}

export function getTableCounts(): TableCountSummary[] {
  const db = getDb();
  const count = (sql: string) => queryOne<{ c: number }>(db, sql)?.c ?? 0;

  const pendingRes = count("SELECT COUNT(*) AS c FROM residents WHERE syncStatus = 'pending'");
  const pendingHh = count("SELECT COUNT(*) AS c FROM household WHERE syncStatus = 'pending'");

  const pendingChild = (table: string, fk: string) =>
    count(
      `SELECT COUNT(*) AS c FROM ${table} t INNER JOIN residents r ON r.code = t.${fk} WHERE r.syncStatus = 'pending'`
    );

  return [
    {
      table: 'household',
      label: 'Households',
      total: count('SELECT COUNT(*) AS c FROM household'),
      pending: pendingHh,
    },
    {
      table: 'residents',
      label: 'Residents',
      total: count('SELECT COUNT(*) AS c FROM residents'),
      pending: pendingRes,
    },
    {
      table: 'addresses',
      label: 'Addresses',
      total: count('SELECT COUNT(*) AS c FROM addresses'),
      pending: pendingChild('addresses', 'residentCode'),
    },
    {
      table: 'jobs',
      label: 'Employment',
      total: count('SELECT COUNT(*) AS c FROM jobs'),
      pending: pendingChild('jobs', 'residentCode'),
    },
    {
      table: 'educationhistory',
      label: 'Education History',
      total: count('SELECT COUNT(*) AS c FROM educationhistory'),
      pending: pendingChild('educationhistory', 'residentCode'),
    },
    {
      table: 'basicmedrecs',
      label: 'Basic Medical',
      total: count('SELECT COUNT(*) AS c FROM basicmedrecs'),
      pending: pendingChild('basicmedrecs', 'resCode'),
    },
    {
      table: 'vaccinationhistory',
      label: 'Vaccinations',
      total: count('SELECT COUNT(*) AS c FROM vaccinationhistory'),
      pending: pendingChild('vaccinationhistory', 'resCode'),
    },
    {
      table: 'hospitalizationhistory',
      label: 'Hospitalizations',
      total: count('SELECT COUNT(*) AS c FROM hospitalizationhistory'),
      pending: pendingChild('hospitalizationhistory', 'resCode'),
    },
    {
      table: 'maintenance',
      label: 'Maintenance Meds',
      total: count('SELECT COUNT(*) AS c FROM maintenance'),
      pending: pendingChild('maintenance', 'resCode'),
    },
    {
      table: 'profile',
      label: 'Enumerator Profile',
      total: count('SELECT COUNT(*) AS c FROM profile'),
      pending: 0,
      isLocalOnly: true,
    },
    {
      table: 'mysql_credentials',
      label: 'MySQL Credentials',
      total: count('SELECT COUNT(*) AS c FROM mysql_credentials'),
      pending: 0,
      isLocalOnly: true,
    },
  ];
}

export function exportSQLiteBytes(): Uint8Array {
  return getDb().export();
}

export async function importSQLiteBytes(bytes: Uint8Array): Promise<void> {
  const SQL = await getSqlModule();
  const nextDb = new SQL.Database(bytes);
  nextDb.run(SCHEMA_SQL);
  if (dbInstance) {
    dbInstance.close();
  }
  dbInstance = nextDb;
  await persist(nextDb);
}

export async function clearSyncedRecords(): Promise<{ residents: number; households: number }> {
  const db = getDb();
  const resCount = queryOne<{ c: number }>(
    db,
    "SELECT COUNT(*) AS c FROM residents WHERE syncStatus = 'synced'"
  )?.c ?? 0;
  const hhCount = queryOne<{ c: number }>(
    db,
    "SELECT COUNT(*) AS c FROM household WHERE syncStatus = 'synced' AND code NOT IN (SELECT houseHoldCode FROM residents WHERE houseHoldCode IS NOT NULL AND syncStatus = 'pending')"
  )?.c ?? 0;

  db.run('BEGIN TRANSACTION');
  try {
    db.run("DELETE FROM residents WHERE syncStatus = 'synced'");
    db.run(
      "DELETE FROM household WHERE syncStatus = 'synced' AND code NOT IN (SELECT houseHoldCode FROM residents WHERE houseHoldCode IS NOT NULL)"
    );
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
  await persist(db);
  return { residents: resCount, households: hhCount };
}

export async function resetAllData(): Promise<void> {
  const SQL = await getSqlModule();
  if (dbInstance) {
    dbInstance.close();
  }
  const fresh = new SQL.Database();
  fresh.run(SCHEMA_SQL);
  dbInstance = fresh;
  await persist(fresh);
}

export type NavPage =
  | 'dashboard'
  | 'residents'
  | 'households'
  | 'reports'
  | 'locations'
  | 'server'
  | 'profile';

export type SyncState = 'pending' | 'synced';

export interface ProfileRecord {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface MySQLCredentials {
  id: number;
  host: string;
  port: number;
  username: string;
  password: string;
  database_name: string;
  updatedAt: string;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
}

export interface HouseholdRecord {
  id?: number;
  code: string;
  status: string;
  address: string;
  long: number;
  latt: number;
  lastName: string;
  gpsAccuracy?: number | null;
  syncStatus: SyncState;
  surveyedAt: string;
  syncedAt?: string | null;
}

export interface ResidentRecord {
  id?: number;
  firstName: string;
  middleName: string;
  lastName: string;
  sex: 'Male' | 'Female' | string;
  bday: string;
  birthPlace: string;
  bloodType: string;
  civilStatus: string;
  citizenship: string;
  religion: string;
  height: string;
  weight: string;
  fatherName: string;
  motherMaidenName: string;
  educationalAttainment: string;
  code: string;
  houseHoldCode: string | null;
  status: string;
  isPWD: number;
  isIPMember: number;
  resType: string;
  photoFile: string | null;
  syncStatus: SyncState;
  surveyedAt: string;
  syncedAt?: string | null;
}

export interface AddressRecord {
  id?: number;
  bldg_no: string;
  street_purok: string;
  barangay: string;
  cityMunicipal: string;
  Province: string;
  residentCode: string;
  status: string;
  recordedAt: string;
}

export interface JobRecord {
  id?: number;
  jobDescription: string;
  residentCode: string;
  companyAgency: string;
  status: string;
  startedAt: string;
}

export interface EducationRecord {
  id?: number;
  level: string;
  schoolName: string;
  schoolAddress: string;
  yearGraduated: string;
  residentCode: string;
}

export interface BasicMedRecord {
  id?: number;
  resCode: string;
  allergies: string;
  chronicCondition: string;
  famMedHistory: string;
  currentMedication: string;
  updatedAt: string;
}

export interface VaccinationRecord {
  id?: number;
  resCode: string;
  dateVaccinated: string;
  vaccine: string;
  dose: string;
  administeredBy: string;
}

export interface HospitalizationRecord {
  id?: number;
  resCode: string;
  dateAdmit: string;
  dateRelease: string;
  hospitalName: string;
  diagnosis: string;
}

export interface MaintenanceRecord {
  id?: number;
  resCode: string;
  medicine: string;
  medicationFor: string;
  dosage: string;
  status: string;
}

export interface ResidentDetailBundle {
  resident: ResidentRecord;
  address: AddressRecord | null;
  jobs: JobRecord[];
  educations: EducationRecord[];
  basicMed: BasicMedRecord | null;
  vaccinations: VaccinationRecord[];
  hospitalizations: HospitalizationRecord[];
  maintenances: MaintenanceRecord[];
}

export interface SyncLogRecord {
  id?: number;
  syncedAt: string;
  method: 'MySQL Direct' | 'SQL Export' | 'CSV Export' | 'SQLite Backup';
  householdsCount: number;
  residentsCount: number;
  status: 'Success' | 'Failed';
  message: string;
}

export interface TableCountSummary {
  table: string;
  label: string;
  total: number;
  pending: number;
  isLocalOnly?: boolean;
}

export interface SyncPayload {
  households: HouseholdRecord[];
  residents: ResidentRecord[];
  addresses: AddressRecord[];
  jobs: JobRecord[];
  educations: EducationRecord[];
  basicMeds: BasicMedRecord[];
  vaccinations: VaccinationRecord[];
  hospitalizations: HospitalizationRecord[];
  maintenances: MaintenanceRecord[];
}

export interface MySQLTestResponse {
  ok: boolean;
  message: string;
  version?: string;
  database?: string;
  tablesFound?: string[];
  missingTables?: string[];
  latencyMs?: number;
}

export interface MySQLSyncResponse {
  ok: boolean;
  message: string;
  counts?: {
    households: number;
    residents: number;
    addresses: number;
    jobs: number;
    educations: number;
    basicMeds: number;
    vaccinations: number;
    hospitalizations: number;
    maintenances: number;
  };
  syncedHouseholdCodes?: string[];
  syncedResidentCodes?: string[];
}

export function calculateAge(bday: string): number | null {
  if (!bday) return null;
  const parsed = new Date(bday);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const m = today.getMonth() - parsed.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < parsed.getDate())) {
    age--;
  }
  return age >= 0 && age < 140 ? age : null;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function generateCode(prefix: 'HH' | 'RES'): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${yy}${mm}${dd}-${rand}`;
}

export const PUROK_OPTIONS = [
  'Purok 1',
  'Purok 2',
  'Purok 3',
  'Purok 4',
  'Purok 5',
  'Purok 6',
  'Purok 7',
];

export const DEFAULT_LOCATION = {
  barangay: 'Barangay San Isidro',
  cityMunicipal: 'Calauan',
  Province: 'Laguna',
  latt: 14.1489,
  long: 121.3144,
};

import { useCallback, useEffect, useState } from 'react';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  addSyncLog,
  buildSyncPayload,
  clearSyncedRecords,
  deleteHousehold,
  deleteResident,
  exportSQLiteBytes,
  getCredentials,
  getProfile,
  getResidentDetail,
  getTableCounts,
  importSQLiteBytes,
  initSQLite,
  listAllAddresses,
  listHouseholds,
  listResidents,
  listSyncLogs,
  markRecordsSynced,
  resetAllData,
  saveCredentials,
  saveHousehold,
  saveProfile,
  saveResidentWithDetails,
  updateCredentialTestResult,
} from './db/sqlite';
import { buildMySQLDump, buildResidentsCSV, triggerDownload } from './db/exportUtils';
import { syncPayloadToMySQL } from './services/mysqlApi';
import type {
  AddressRecord,
  BasicMedRecord,
  EducationRecord,
  HospitalizationRecord,
  HouseholdRecord,
  JobRecord,
  MaintenanceRecord,
  MySQLCredentials,
  NavPage,
  ProfileRecord,
  ResidentDetailBundle,
  ResidentRecord,
  SyncLogRecord,
  TableCountSummary,
  VaccinationRecord,
} from './types/survey';
import { AppShell } from './components/AppShell';
import { WelcomeSetup } from './components/WelcomeSetup';
import { HouseholdModal } from './components/HouseholdModal';
import { ResidentSurveyModal } from './components/ResidentSurveyModal';
import { DashboardPage } from './pages/DashboardPage';
import { HouseholdsPage } from './pages/HouseholdsPage';
import { ResidentsPage } from './pages/ResidentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { LocationsPage } from './pages/LocationsPage';
import { ServerPage } from './pages/ServerPage';
import { ProfilePage } from './pages/ProfilePage';

export default function App() {
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [forceWelcome, setForceWelcome] = useState(false);

  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [credentials, setCredentials] = useState<MySQLCredentials | null>(null);
  const [households, setHouseholds] = useState<HouseholdRecord[]>([]);
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [tableCounts, setTableCounts] = useState<TableCountSummary[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogRecord[]>([]);

  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [focusedHouseholdCode, setFocusedHouseholdCode] = useState<string | null>(null);

  const [householdModalOpen, setHouseholdModalOpen] = useState(false);
  const [editingHousehold, setEditingHousehold] = useState<HouseholdRecord | null>(null);

  const [residentModalOpen, setResidentModalOpen] = useState(false);
  const [editingResidentBundle, setEditingResidentBundle] = useState<ResidentDetailBundle | null>(
    null
  );
  const [defaultHhForResident, setDefaultHhForResident] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3200);
  }, []);

  const refreshState = useCallback(() => {
    setProfile(getProfile());
    setCredentials(getCredentials());
    setHouseholds(listHouseholds());
    setResidents(listResidents());
    setAddresses(listAllAddresses());
    setTableCounts(getTableCounts());
    setSyncLogs(listSyncLogs());
  }, []);

  useEffect(() => {
    let mounted = true;
    initSQLite()
      .then(() => {
        if (!mounted) return;
        refreshState();
        setReady(true);
      })
      .catch((err) => {
        if (!mounted) return;
        setBootError(err instanceof Error ? err.message : 'Unable to start local SQLite storage.');
      });
    return () => {
      mounted = false;
    };
  }, [refreshState]);

  const handleCompleteSetup = async (
    profileName: string,
    creds: {
      host: string;
      port: number;
      username: string;
      password: string;
      database_name: string;
    }
  ) => {
    await saveProfile(profileName);
    await saveCredentials(creds);
    refreshState();
    setForceWelcome(false);
    setActivePage('dashboard');
    showToast('Setup saved to local SQLite.');
  };

  const handleSaveHousehold = async (
    record: Omit<HouseholdRecord, 'id' | 'syncStatus' | 'surveyedAt' | 'syncedAt'>
  ) => {
    await saveHousehold(record);
    refreshState();
    showToast(`${record.lastName} household saved offline.`);
  };

  const handleDeleteHousehold = async (code: string) => {
    await deleteHousehold(code);
    refreshState();
    showToast('Household removed from local SQLite.');
  };

  const handleSaveResident = async (bundle: {
    resident: Omit<ResidentRecord, 'id' | 'syncStatus' | 'surveyedAt' | 'syncedAt'>;
    address: Omit<AddressRecord, 'id' | 'residentCode'>;
    jobs: Array<Omit<JobRecord, 'id' | 'residentCode'>>;
    educations: Array<Omit<EducationRecord, 'id' | 'residentCode'>>;
    basicMed: Omit<BasicMedRecord, 'id' | 'resCode' | 'updatedAt'>;
    vaccinations: Array<Omit<VaccinationRecord, 'id' | 'resCode'>>;
    hospitalizations: Array<Omit<HospitalizationRecord, 'id' | 'resCode'>>;
    maintenances: Array<Omit<MaintenanceRecord, 'id' | 'resCode'>>;
  }) => {
    await saveResidentWithDetails(bundle);
    refreshState();
    showToast(`Saved ${bundle.resident.firstName} ${bundle.resident.lastName} to SQLite.`);
  };

  const handleDeleteResident = async (code: string) => {
    await deleteResident(code);
    refreshState();
    showToast('Resident removed from local SQLite.');
  };

  const handleSyncMySQL = async (scope: 'pending' | 'all') => {
    if (!credentials) {
      return { ok: false, message: 'Configure MySQL credentials in Server settings first.' };
    }
    const payload = buildSyncPayload(scope);
    if (payload.households.length === 0 && payload.residents.length === 0) {
      return { ok: false, message: 'No survey records available to sync.' };
    }

    const res = await syncPayloadToMySQL(credentials, payload);
    if (res.ok) {
      await markRecordsSynced(
        res.syncedHouseholdCodes ?? payload.households.map((h) => h.code),
        res.syncedResidentCodes ?? payload.residents.map((r) => r.code)
      );
      await addSyncLog({
        method: 'MySQL Direct',
        householdsCount: payload.households.length,
        residentsCount: payload.residents.length,
        status: 'Success',
        message: res.message,
      });
      await updateCredentialTestResult('Connected');
      refreshState();
      showToast('Surveys transferred to MySQL.');
    } else {
      await addSyncLog({
        method: 'MySQL Direct',
        householdsCount: payload.households.length,
        residentsCount: payload.residents.length,
        status: 'Failed',
        message: res.message,
      });
      refreshState();
    }
    return { ok: res.ok, message: res.message };
  };

  const handleExportSQL = (scope: 'pending' | 'all') => {
    const payload = buildSyncPayload(scope);
    const sql = buildMySQLDump(
      payload,
      profile?.name || 'Enumerator',
      credentials?.database_name || 'bis_db'
    );
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(sql, `bis_survey_${scope}_${stamp}.sql`, 'application/sql;charset=utf-8');
    void addSyncLog({
      method: 'SQL Export',
      householdsCount: payload.households.length,
      residentsCount: payload.residents.length,
      status: 'Success',
      message: `Exported MySQL batch file (${scope}) for ${credentials?.database_name || 'bis_db'}.`,
    }).then(() => refreshState());
    showToast('MySQL .sql batch downloaded.');
  };

  const handleExportCSV = (scope: 'pending' | 'all') => {
    const payload = buildSyncPayload(scope);
    const csv = buildResidentsCSV(payload);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(csv, `bis_residents_${scope}_${stamp}.csv`, 'text/csv;charset=utf-8');
    void addSyncLog({
      method: 'CSV Export',
      householdsCount: payload.households.length,
      residentsCount: payload.residents.length,
      status: 'Success',
      message: `Exported ${payload.residents.length} resident(s) to CSV.`,
    }).then(() => refreshState());
    showToast('CSV report downloaded.');
  };

  const handleExportSQLite = () => {
    const bytes = exportSQLiteBytes();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(copy.buffer, `bis_survey_backup_${stamp}.sqlite`, 'application/octet-stream');
    void addSyncLog({
      method: 'SQLite Backup',
      householdsCount: households.length,
      residentsCount: residents.length,
      status: 'Success',
      message: 'Downloaded local SQLite database backup.',
    }).then(() => refreshState());
    showToast('SQLite backup downloaded.');
  };

  const handleImportSQLite = async (file: File) => {
    const buf = await file.arrayBuffer();
    await importSQLiteBytes(new Uint8Array(buf));
    refreshState();
    showToast('SQLite database restored.');
  };

  const handleClearSynced = async () => {
    const removed = await clearSyncedRecords();
    refreshState();
    return removed;
  };

  const handleResetAll = async () => {
    await resetAllData();
    refreshState();
    setForceWelcome(true);
    setActivePage('dashboard');
  };

  if (bootError) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="max-w-sm bg-white border border-[#E2E6EC] rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" />
          <h1 className="font-display font-bold text-lg text-[#111827]">
            Local SQLite Unavailable
          </h1>
          <p className="text-sm text-[#4B5563]">{bootError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 animate-spin text-[#0F5C5E]" />
        <p className="text-sm font-medium text-[#4B5563]">Opening local SQLite database…</p>
      </div>
    );
  }

  // Requirement #5: Check profile and mysql_credentials in SQLite first.
  // If missing (or user reopened setup), show Welcome & Setup page.
  const isConfigured = Boolean(profile && profile.name && credentials && credentials.host);
  if (!isConfigured || forceWelcome) {
    return (
      <WelcomeSetup
        existingProfile={profile}
        existingCredentials={credentials}
        onComplete={handleCompleteSetup}
      />
    );
  }

  const pendingCount =
    households.filter((h) => h.syncStatus === 'pending').length +
    residents.filter((r) => r.syncStatus === 'pending').length;

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          if (page !== 'locations') setFocusedHouseholdCode(null);
        }}
        profile={profile}
        pendingCount={pendingCount}
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            profile={profile}
            credentials={credentials}
            households={households}
            residents={residents}
            onNavigate={setActivePage}
            onNewResident={() => {
              setEditingResidentBundle(null);
              setDefaultHhForResident(null);
              setResidentModalOpen(true);
            }}
            onNewHousehold={() => {
              setEditingHousehold(null);
              setHouseholdModalOpen(true);
            }}
          />
        )}

        {activePage === 'residents' && (
          <ResidentsPage
            residents={residents}
            households={households}
            addresses={addresses}
            getDetail={getResidentDetail}
            onNew={() => {
              setEditingResidentBundle(null);
              setDefaultHhForResident(null);
              setResidentModalOpen(true);
            }}
            onEdit={(bundle) => {
              setEditingResidentBundle(bundle);
              setDefaultHhForResident(null);
              setResidentModalOpen(true);
            }}
            onDelete={(code) => void handleDeleteResident(code)}
          />
        )}

        {activePage === 'households' && (
          <HouseholdsPage
            households={households}
            residents={residents}
            onAdd={() => {
              setEditingHousehold(null);
              setHouseholdModalOpen(true);
            }}
            onEdit={(hh) => {
              setEditingHousehold(hh);
              setHouseholdModalOpen(true);
            }}
            onDelete={(code) => void handleDeleteHousehold(code)}
            onAddMember={(hhCode) => {
              setEditingResidentBundle(null);
              setDefaultHhForResident(hhCode);
              setResidentModalOpen(true);
            }}
            onOpenLocation={(hhCode) => {
              setFocusedHouseholdCode(hhCode);
              setActivePage('locations');
            }}
          />
        )}

        {activePage === 'reports' && (
          <ReportsPage
            profile={profile}
            credentials={credentials}
            tableCounts={tableCounts}
            syncLogs={syncLogs}
            onSyncMySQL={handleSyncMySQL}
            onExportSQL={handleExportSQL}
            onExportCSV={handleExportCSV}
            onExportSQLite={handleExportSQLite}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'locations' && (
          <LocationsPage
            households={households}
            residents={residents}
            focusedCode={focusedHouseholdCode}
            onEditHousehold={(hh) => {
              setEditingHousehold(hh);
              setHouseholdModalOpen(true);
            }}
            onAddHousehold={() => {
              setEditingHousehold(null);
              setHouseholdModalOpen(true);
            }}
            onAddMember={(hhCode) => {
              setEditingResidentBundle(null);
              setDefaultHhForResident(hhCode);
              setResidentModalOpen(true);
            }}
          />
        )}

        {activePage === 'server' && (
          <ServerPage
            credentials={credentials}
            tableCounts={tableCounts}
            onSaveCredentials={async (input) => {
              await saveCredentials(input);
              refreshState();
            }}
            onTestLogged={async (statusText) => {
              await updateCredentialTestResult(statusText);
              refreshState();
            }}
            onExportSQLite={handleExportSQLite}
            onImportSQLite={handleImportSQLite}
            onClearSynced={handleClearSynced}
            onResetAll={handleResetAll}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage
            profile={profile}
            householdsCount={households.length}
            residentsCount={residents.length}
            onSaveName={async (newName) => {
              await saveProfile(newName);
              refreshState();
            }}
            onOpenWelcome={() => setForceWelcome(true)}
          />
        )}
      </AppShell>

      <HouseholdModal
        open={householdModalOpen}
        initial={editingHousehold}
        onClose={() => setHouseholdModalOpen(false)}
        onSave={handleSaveHousehold}
      />

      <ResidentSurveyModal
        open={residentModalOpen}
        households={households}
        initialBundle={editingResidentBundle}
        defaultHouseholdCode={defaultHhForResident}
        onClose={() => setResidentModalOpen(false)}
        onSave={handleSaveResident}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111827] text-white text-xs font-medium shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4 text-[#86EFAC]" />
          {toast}
        </div>
      )}
    </>
  );
}

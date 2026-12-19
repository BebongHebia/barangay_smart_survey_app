import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileCode2,
  FileSpreadsheet,
  Loader2,
  Server,
  Upload,
} from 'lucide-react';
import {
  formatDateTime,
  type MySQLCredentials,
  type NavPage,
  type ProfileRecord,
  type SyncLogRecord,
  type TableCountSummary,
} from '../types/survey';

interface ReportsPageProps {
  profile: ProfileRecord | null;
  credentials: MySQLCredentials | null;
  tableCounts: TableCountSummary[];
  syncLogs: SyncLogRecord[];
  onSyncMySQL: (scope: 'pending' | 'all') => Promise<{ ok: boolean; message: string }>;
  onExportSQL: (scope: 'pending' | 'all') => void;
  onExportCSV: (scope: 'pending' | 'all') => void;
  onExportSQLite: () => void;
  onNavigate: (page: NavPage) => void;
}

export function ReportsPage({
  credentials,
  tableCounts,
  syncLogs,
  onSyncMySQL,
  onExportSQL,
  onExportCSV,
  onExportSQLite,
  onNavigate,
}: ReportsPageProps) {
  const [scope, setScope] = useState<'pending' | 'all'>('pending');
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const syncTables = tableCounts.filter((t) => !t.isLocalOnly);
  const hhStats = syncTables.find((t) => t.table === 'household');
  const resStats = syncTables.find((t) => t.table === 'residents');
  const totalSelectedHh = scope === 'pending' ? (hhStats?.pending ?? 0) : (hhStats?.total ?? 0);
  const totalSelectedRes = scope === 'pending' ? (resStats?.pending ?? 0) : (resStats?.total ?? 0);
  const hasRecords = totalSelectedHh > 0 || totalSelectedRes > 0;

  const handleSync = async () => {
    setFeedback(null);
    setSyncing(true);
    try {
      const result = await onSyncMySQL(scope);
      setFeedback(result);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Primary Bulk Sync Card */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Submit Surveys to MySQL
            </h2>
            <p className="mt-1 text-sm text-[#4B5563] max-w-xl">
              Transfer local SQLite survey records directly to your Barangay Information System database without re-encoding residents one by one.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
              <span>Destination:</span>
              <span className="font-mono-data font-medium text-[#111827]">
                {credentials
                  ? `${credentials.username}@${credentials.host}:${credentials.port}/${credentials.database_name}`
                  : 'No server configured'}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('server')}
                className="text-[#0F5C5E] font-semibold hover:underline cursor-pointer"
              >
                Edit credentials
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E7EBF0] rounded-xl shrink-0 self-start">
            <button
              type="button"
              onClick={() => setScope('pending')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'pending' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4B5563]'
              }`}
            >
              Pending Only
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                scope === 'all' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4B5563]'
              }`}
            >
              All Local
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#EEF0F3]">
          <div>
            <div className="text-xs text-[#6B7280]">Households</div>
            <div className="mt-0.5 font-mono-data text-xl font-bold text-[#111827]">
              {totalSelectedHh}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6B7280]">Residents</div>
            <div className="mt-0.5 font-mono-data text-xl font-bold text-[#111827]">
              {totalSelectedRes}
            </div>
          </div>
          <div className="col-span-2 flex items-center sm:justify-end">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing || !hasRecords || !credentials}
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {syncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {syncing ? 'Transferring to MySQL…' : 'Sync to MySQL Now'}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-sm flex items-start gap-2.5 ${
              feedback.ok
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                : 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-medium">{feedback.message}</p>
              {!feedback.ok && (
                <p className="text-xs opacity-90">
                  If you are away from the Barangay Hall network, use Export MySQL (.sql) below to transfer via Navicat or phpMyAdmin.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Offline Export Alternatives */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onExportSQL(scope)}
          disabled={!hasRecords}
          className="p-4 bg-white border border-[#E2E6EC] rounded-2xl text-left hover:border-[#0F5C5E]/50 disabled:opacity-50 transition-colors cursor-pointer flex items-start gap-3"
        >
          <FileCode2 className="w-5 h-5 text-[#0F5C5E] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[#111827]">Export MySQL (.sql)</div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Navicat / phpMyAdmin batch dump for bis_db
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onExportCSV(scope)}
          disabled={totalSelectedRes === 0}
          className="p-4 bg-white border border-[#E2E6EC] rounded-2xl text-left hover:border-[#0F5C5E]/50 disabled:opacity-50 transition-colors cursor-pointer flex items-start gap-3"
        >
          <FileSpreadsheet className="w-5 h-5 text-[#0F5C5E] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[#111827]">Export CSV Report</div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Spreadsheet summary of residents &amp; GPS
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onExportSQLite}
          className="p-4 bg-white border border-[#E2E6EC] rounded-2xl text-left hover:border-[#0F5C5E]/50 transition-colors cursor-pointer flex items-start gap-3"
        >
          <Database className="w-5 h-5 text-[#0F5C5E] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[#111827]">Backup SQLite (.sqlite)</div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Download raw local database file
            </p>
          </div>
        </button>
      </section>

      {/* Split: Queue by Table + Recent Transfer Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              SQLite Survey Tables
            </h3>
            <span className="text-xs text-[#6B7280]">Mirror of bis_db</span>
          </div>
          <div className="divide-y divide-[#EEF0F3]">
            {syncTables.map((t) => (
              <div key={t.table} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium text-[#111827]">{t.label}</div>
                  <div className="font-mono-data text-xs text-[#6B7280]">{t.table}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono-data font-semibold text-[#111827]">{t.total}</div>
                  <div className={`text-xs ${t.pending > 0 ? 'text-[#B45309] font-medium' : 'text-[#6B7280]'}`}>
                    {t.pending} pending
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              Transfer History
            </h3>
            <Server className="w-4 h-4 text-[#6B7280]" />
          </div>
          {syncLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B7280] flex-1 flex flex-col items-center justify-center gap-2">
              <Download className="w-5 h-5 text-[#9CA3AF]" />
              <p>No MySQL transfers or batch exports recorded yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF0F3] max-h-[380px] overflow-y-auto">
              {syncLogs.map((log, i) => (
                <div key={log.id ?? i} className="px-5 py-3.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#111827]">{log.method}</span>
                    <span
                      className={`text-xs font-semibold ${
                        log.status === 'Success' ? 'text-[#166534]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#4B5563]">{log.message}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#6B7280]">
                    <span>{formatDateTime(log.syncedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-data">
                      {log.householdsCount} HH / {log.residentsCount} Res
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

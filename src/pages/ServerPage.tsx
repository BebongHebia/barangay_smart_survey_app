import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatDateTime,
  type MySQLCredentials,
  type MySQLTestResponse,
  type TableCountSummary,
} from '../types/survey';
import { testMySQLConnection } from '../services/mysqlApi';

interface ServerPageProps {
  credentials: MySQLCredentials | null;
  tableCounts: TableCountSummary[];
  onSaveCredentials: (input: {
    host: string;
    port: number;
    username: string;
    password: string;
    database_name: string;
  }) => Promise<void>;
  onTestLogged: (statusText: string) => Promise<void>;
  onExportSQLite: () => void;
  onImportSQLite: (file: File) => Promise<void>;
  onClearSynced: () => Promise<{ residents: number; households: number }>;
  onResetAll: () => Promise<void>;
}

export function ServerPage({
  credentials,
  tableCounts,
  onSaveCredentials,
  onTestLogged,
  onExportSQLite,
  onImportSQLite,
  onClearSynced,
  onResetAll,
}: ServerPageProps) {
  const [host, setHost] = useState(credentials?.host || '192.168.1.100');
  const [port, setPort] = useState(String(credentials?.port || 3306));
  const [username, setUsername] = useState(credentials?.username || 'root');
  const [password, setPassword] = useState(credentials?.password || '');
  const [databaseName, setDatabaseName] = useState(credentials?.database_name || 'bis_db');
  const [showPassword, setShowPassword] = useState(false);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<MySQLTestResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!credentials) return;
    setHost(credentials.host);
    setPort(String(credentials.port));
    setUsername(credentials.username);
    setPassword(credentials.password);
    setDatabaseName(credentials.database_name);
  }, [credentials]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    try {
      await onSaveCredentials({
        host: host.trim(),
        port: Math.min(65535, Math.max(1, Number(port) || 3306)),
        username: username.trim(),
        password,
        database_name: databaseName.trim() || 'bis_db',
      });
      setNotice('MySQL credentials saved to local SQLite.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setNotice(null);
    setTesting(true);
    setTestResult(null);
    const result = await testMySQLConnection({
      host: host.trim(),
      port: Math.min(65535, Math.max(1, Number(port) || 3306)),
      username: username.trim(),
      password,
      database_name: databaseName.trim() || 'bis_db',
    });
    setTestResult(result);
    await onTestLogged(result.ok ? 'Connected' : 'Unreachable');
    setTesting(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice(null);
    try {
      await onImportSQLite(file);
      setNotice(`Restored SQLite database from ${file.name}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to import SQLite file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleClearSynced = async () => {
    const removed = await onClearSynced();
    setNotice(`Cleared ${removed.households} synced household(s) and ${removed.residents} resident(s) from device.`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* MySQL Credentials Form */}
        <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              MySQL Credentials
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Stored in local SQLite table <span className="font-mono-data">mysql_credentials</span> and used when submitting surveys.
            </p>
            {credentials?.lastTestedAt && (
              <p className="mt-1 text-xs text-[#6B7280]">
                Last test: {credentials.lastTestStatus} · {formatDateTime(credentials.lastTestedAt)}
              </p>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="srv-host" className="block text-xs font-semibold text-[#374151] mb-1">
                  IP / Host
                </label>
                <input
                  id="srv-host"
                  type="text"
                  required
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
              </div>
              <div>
                <label htmlFor="srv-port" className="block text-xs font-semibold text-[#374151] mb-1">
                  Port
                </label>
                <input
                  id="srv-port"
                  type="number"
                  min={1}
                  max={65535}
                  required
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="srv-db" className="block text-xs font-semibold text-[#374151] mb-1">
                Database Name
              </label>
              <input
                id="srv-db"
                type="text"
                required
                value={databaseName}
                onChange={(e) => setDatabaseName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              />
            </div>

            <div>
              <label htmlFor="srv-user" className="block text-xs font-semibold text-[#374151] mb-1">
                Username
              </label>
              <input
                id="srv-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              />
            </div>

            <div>
              <label htmlFor="srv-pass" className="block text-xs font-semibold text-[#374151] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="srv-pass"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] pl-3.5 pr-12 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6B7280] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {notice && (
              <div className="text-xs font-medium text-[#166534] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {testResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                  testResult.ok
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold">{testResult.message}</p>
                  {testResult.version && (
                    <p className="mt-0.5 font-mono-data opacity-85">
                      MySQL {testResult.version} · {testResult.latencyMs}ms
                    </p>
                  )}
                  {testResult.missingTables && testResult.missingTables.length > 0 && (
                    <p className="mt-1 font-mono-data">
                      Missing: {testResult.missingTables.join(', ')}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="flex-1 min-h-[46px] px-4 rounded-xl border border-[#CBD2DC] bg-white text-sm font-semibold text-[#111827] flex items-center justify-center gap-2 hover:bg-[#F3F4F6] disabled:opacity-60 cursor-pointer"
              >
                {testing && <Loader2 className="w-4 h-4 animate-spin" />}
                Test Connection
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[46px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Credentials
              </button>
            </div>
          </form>

          <p className="text-xs text-[#6B7280] leading-relaxed pt-2 border-t border-[#EEF0F3]">
            Local LAN addresses (such as <span className="font-mono-data">localhost</span> or{' '}
            <span className="font-mono-data">192.168.x.x</span>) require the app server to be running on the same Barangay Hall network. Away from the LAN, export a <span className="font-mono-data">.sql</span> dump from Reports.
          </p>
        </section>

        {/* Local SQLite Inspector & Backup */}
        <div className="space-y-5">
          <section className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-[15px] text-[#111827]">
                  Local SQLite Storage
                </h2>
                <p className="text-xs text-[#6B7280]">Persisted offline via IndexedDB</p>
              </div>
              <Database className="w-4 h-4 text-[#0F5C5E]" />
            </div>
            <div className="divide-y divide-[#EEF0F3] max-h-[340px] overflow-y-auto">
              {tableCounts.map((t) => (
                <div key={t.table} className="px-5 py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-data font-medium text-[#111827] truncate">
                      {t.table}
                    </span>
                    {t.isLocalOnly && (
                      <span className="text-[#6B7280] whitespace-nowrap">· local</span>
                    )}
                  </div>
                  <span className="font-mono-data font-semibold text-[#374151]">
                    {t.total} {t.total === 1 ? 'row' : 'rows'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              Backup &amp; Maintenance
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExportSQLite}
                className="min-h-[44px] px-3 rounded-xl border border-[#CBD2DC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 hover:bg-[#F3F4F6] cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#0F5C5E]" />
                Export .sqlite
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-3 rounded-xl border border-[#CBD2DC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 hover:bg-[#F3F4F6] cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#0F5C5E]" />
                Import .sqlite
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".sqlite,.db,application/octet-stream"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={handleClearSynced}
              className="w-full min-h-[44px] px-4 rounded-xl border border-[#E2E6EC] text-xs font-semibold text-[#374151] flex items-center justify-center gap-2 hover:bg-[#F6F7F9] cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-[#6B7280]" />
              Clear Synced Records from Device
            </button>

            {confirmReset ? (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#991B1B]">
                  Wipe SQLite and return to Welcome?
                </span>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-[#FCA5A5] text-xs font-semibold text-[#991B1B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void onResetAll()}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-[#FECACA] text-xs font-semibold text-[#B91C1C] flex items-center justify-center gap-2 hover:bg-[#FEF2F2] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Local Database &amp; Setup
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

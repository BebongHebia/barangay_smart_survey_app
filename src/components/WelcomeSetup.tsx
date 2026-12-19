import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Smartphone,
  User,
  AlertCircle,
} from 'lucide-react';
import type { MySQLCredentials, MySQLTestResponse, ProfileRecord } from '../types/survey';
import { testMySQLConnection } from '../services/mysqlApi';

interface WelcomeSetupProps {
  existingProfile: ProfileRecord | null;
  existingCredentials: MySQLCredentials | null;
  onComplete: (profileName: string, credentials: {
    host: string;
    port: number;
    username: string;
    password: string;
    database_name: string;
  }) => Promise<void>;
}

type Step = 'welcome' | 'profile' | 'mysql';

export function WelcomeSetup({
  existingProfile,
  existingCredentials,
  onComplete,
}: WelcomeSetupProps) {
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState(existingProfile?.name || '');
  const [host, setHost] = useState(existingCredentials?.host || '192.168.1.100');
  const [port, setPort] = useState(String(existingCredentials?.port || 3306));
  const [username, setUsername] = useState(existingCredentials?.username || 'root');
  const [password, setPassword] = useState(existingCredentials?.password || '');
  const [databaseName, setDatabaseName] = useState(existingCredentials?.database_name || 'bis_db');
  const [showPassword, setShowPassword] = useState(false);

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<MySQLTestResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleTest = async () => {
    setFormError(null);
    if (!host.trim() || !username.trim() || !databaseName.trim()) {
      setFormError('Fill in host, database name, and username before testing.');
      return;
    }
    setTesting(true);
    setTestResult(null);
    const result = await testMySQLConnection({
      host: host.trim(),
      port: Number(port) || 3306,
      username: username.trim(),
      password,
      database_name: databaseName.trim(),
    });
    setTestResult(result);
    setTesting(false);
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setStep('profile');
      setFormError('Please enter your name.');
      return;
    }
    if (!host.trim() || !username.trim() || !databaseName.trim()) {
      setFormError('Please enter host, database name, and username.');
      return;
    }
    setSaving(true);
    try {
      await onComplete(name.trim(), {
        host: host.trim(),
        port: Math.min(65535, Math.max(1, Number(port) || 3306)),
        username: username.trim(),
        password,
        database_name: databaseName.trim(),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save setup to SQLite.');
      setSaving(false);
    }
  };

  if (step === 'welcome') {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col lg:grid lg:grid-cols-2">
        {/* Visual Hero Column */}
        <div className="relative h-64 sm:h-80 lg:h-full lg:min-h-screen overflow-hidden bg-[#0B3F41]">
          <img
            src="/src/assets/images/welcome_barangay_survey_1797699197439.jpg"
            alt="Philippine barangay residential neighborhood street in morning daylight"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B3F41]/90 via-[#0B3F41]/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 lg:p-12 text-white">
            <img
              src="/src/assets/images/barangay_seal_emblem_1797699197507.jpg"
              alt="BIS Field Survey emblem"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover mb-4 bg-[#0F5C5E] ring-1 ring-white/25"
            />
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-balance">
              Barangay Resident Survey
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/85 max-w-md leading-relaxed">
              Paperless offline field enumeration with GPS household mapping and direct MySQL sync.
            </p>
          </div>
        </div>

        {/* Welcome Action Column */}
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-md space-y-8">
            <div>
              <p className="text-xs font-semibold text-[#0F5C5E] tracking-wide">
                First-time setup required
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-[28px] font-bold text-[#111827] tracking-tight text-balance">
                Set up your surveyor device
              </h2>
              <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">
                No surveyor profile or MySQL credentials were found in local SQLite storage. Complete two quick steps before heading into the field.
              </p>
            </div>

            <div className="divide-y divide-[#E2E6EC] border-y border-[#E2E6EC]">
              <div className="py-4 flex items-start gap-3.5">
                <User className="w-5 h-5 text-[#0F5C5E] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">01. Enumerator Profile</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Enter your name to tag surveyed records stored locally on this Android device.
                  </p>
                </div>
              </div>
              <div className="py-4 flex items-start gap-3.5">
                <Database className="w-5 h-5 text-[#0F5C5E] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">02. MySQL Credentials</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Save the Barangay Information System server host, port, username, password, and database.
                  </p>
                </div>
              </div>
              <div className="py-4 flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#0F5C5E] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-[#111827]">Offline SQLite + Phone GPS</div>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Capture residents and household coordinates offline, then transfer in bulk to MySQL.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setStep('profile')}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] active:scale-[0.99] transition-all cursor-pointer"
              >
                Set Up Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="flex items-center justify-center gap-2 text-xs text-[#6B7280]">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile · SQLite · Credentials · MySQL</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-lg bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        {/* Progress Header */}
        <div className="px-6 pt-6 pb-5 border-b border-[#E2E6EC]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setStep(step === 'mysql' ? 'profile' : 'welcome');
              }}
              className="min-w-[40px] min-h-[40px] -ml-2 rounded-xl flex items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="font-mono-data text-xs font-medium text-[#6B7280]">
              Step {step === 'profile' ? '1' : '2'} of 2
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="h-1.5 rounded-full bg-[#0F5C5E]" />
            <div className={`h-1.5 rounded-full transition-colors ${step === 'mysql' ? 'bg-[#0F5C5E]' : 'bg-[#E2E6EC]'}`} />
          </div>
          <h1 className="mt-5 font-display text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            {step === 'profile' ? 'Enumerator Profile' : 'MySQL Credentials'}
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            {step === 'profile'
              ? 'Enter your name only. It will be saved to the local SQLite profile table.'
              : 'Configure the connection used when transferring surveyed records to bis_db.'}
          </p>
        </div>

        {step === 'profile' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) {
                setFormError('Please enter your name to continue.');
                return;
              }
              setFormError(null);
              setStep('mysql');
            }}
            className="p-6 space-y-5"
          >
            <div>
              <label htmlFor="setup-name" className="block text-sm font-semibold text-[#111827] mb-1.5">
                Full Name
              </label>
              <input
                id="setup-name"
                type="text"
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maria Santos"
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white text-[15px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2.5 text-sm text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] transition-colors cursor-pointer"
            >
              Continue to MySQL Setup
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleFinish} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="mysql-host" className="block text-sm font-semibold text-[#111827] mb-1.5">
                  Server IP / Host
                </label>
                <input
                  id="mysql-host"
                  type="text"
                  required
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="192.168.1.100"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
              </div>
              <div>
                <label htmlFor="mysql-port" className="block text-sm font-semibold text-[#111827] mb-1.5">
                  Port
                </label>
                <input
                  id="mysql-port"
                  type="number"
                  min={1}
                  max={65535}
                  required
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  placeholder="3306"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mysql-db" className="block text-sm font-semibold text-[#111827] mb-1.5">
                Database Name
              </label>
              <input
                id="mysql-db"
                type="text"
                required
                value={databaseName}
                onChange={(e) => setDatabaseName(e.target.value)}
                placeholder="bis_db"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              />
            </div>

            <div>
              <label htmlFor="mysql-user" className="block text-sm font-semibold text-[#111827] mb-1.5">
                Username
              </label>
              <input
                id="mysql-user"
                type="text"
                required
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="root"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              />
            </div>

            <div>
              <label htmlFor="mysql-pass" className="block text-sm font-semibold text-[#111827] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="mysql-pass"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Optional for local MySQL"
                  className="w-full min-h-[46px] pl-3.5 pr-12 rounded-xl border border-[#CBD2DC] bg-white font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {formError && (
              <div className="flex items-start gap-2 text-sm text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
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
                  <div className="font-semibold">{testResult.message}</div>
                  {testResult.ok && testResult.version && (
                    <div className="mt-0.5 font-mono-data opacity-85">
                      MySQL {testResult.version} · {testResult.latencyMs}ms
                    </div>
                  )}
                  {!testResult.ok && (
                    <div className="mt-1 opacity-90">
                      You can still save these credentials now and sync once connected to the Barangay Hall network.
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleTest}
                disabled={testing || saving}
                className="min-h-[48px] px-4 rounded-xl border border-[#CBD2DC] bg-white text-sm font-semibold text-[#111827] flex items-center justify-center gap-2 hover:bg-[#F3F4F6] disabled:opacity-60 transition-colors cursor-pointer sm:flex-1"
              >
                {testing && <Loader2 className="w-4 h-4 animate-spin" />}
                Test Connection
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[48px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] disabled:opacity-60 transition-colors cursor-pointer sm:flex-[1.35]"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save & Continue
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import {
  ArrowRight,
  ChevronRight,
  Home,
  MapPin,
  Plus,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  calculateAge,
  formatDateTime,
  type HouseholdRecord,
  type MySQLCredentials,
  type NavPage,
  type ProfileRecord,
  type ResidentRecord,
} from '../types/survey';

interface DashboardPageProps {
  profile: ProfileRecord | null;
  credentials: MySQLCredentials | null;
  households: HouseholdRecord[];
  residents: ResidentRecord[];
  onNavigate: (page: NavPage) => void;
  onNewResident: () => void;
  onNewHousehold: () => void;
}

export function DashboardPage({
  profile,
  credentials,
  households,
  residents,
  onNavigate,
  onNewResident,
  onNewHousehold,
}: DashboardPageProps) {
  const pendingHh = households.filter((h) => h.syncStatus === 'pending').length;
  const pendingRes = residents.filter((r) => r.syncStatus === 'pending').length;
  const syncedRes = residents.filter((r) => r.syncStatus === 'synced').length;
  const pendingTotal = pendingHh + pendingRes;
  const pwdCount = residents.filter((r) => Boolean(r.isPWD)).length;
  const ipCount = residents.filter((r) => Boolean(r.isIPMember)).length;
  const seniorCount = residents.filter((r) => {
    const age = calculateAge(r.bday);
    return age !== null && age >= 60;
  }).length;

  const recentResidents = residents.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Greeting & Primary Field Actions */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#6B7280]">
            Field Enumerator · {credentials?.database_name || 'bis_db'}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#111827] text-balance">
            Welcome back, {profile?.name || 'Surveyor'}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onNewHousehold}
            className="min-h-[46px] px-4 rounded-xl border border-[#CBD2DC] bg-white text-sm font-semibold text-[#111827] flex items-center gap-2 hover:bg-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-[#0F5C5E]" />
            Add Household
          </button>
          <button
            type="button"
            onClick={onNewResident}
            className="min-h-[46px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#0B4648] transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            New Resident Survey
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('households')}
          className="text-left p-4 sm:p-5 bg-white border border-[#E2E6EC] rounded-2xl hover:border-[#CBD2DC] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#6B7280]">
            <span className="text-xs font-semibold">Households</span>
            <Home className="w-4 h-4" />
          </div>
          <div className="mt-3 font-mono-data text-2xl sm:text-3xl font-bold text-[#111827]">
            {households.length}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">{pendingHh} awaiting sync</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('residents')}
          className="text-left p-4 sm:p-5 bg-white border border-[#E2E6EC] rounded-2xl hover:border-[#CBD2DC] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#6B7280]">
            <span className="text-xs font-semibold">Residents</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="mt-3 font-mono-data text-2xl sm:text-3xl font-bold text-[#111827]">
            {residents.length}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">Saved in SQLite</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left p-4 sm:p-5 bg-white border border-[#E2E6EC] rounded-2xl hover:border-[#CBD2DC] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#6B7280]">
            <span className="text-xs font-semibold">Pending Sync</span>
            <Upload className="w-4 h-4 text-[#B45309]" />
          </div>
          <div className={`mt-3 font-mono-data text-2xl sm:text-3xl font-bold ${pendingTotal > 0 ? 'text-[#B45309]' : 'text-[#111827]'}`}>
            {pendingTotal}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">Ready for MySQL</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left p-4 sm:p-5 bg-white border border-[#E2E6EC] rounded-2xl hover:border-[#CBD2DC] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[#6B7280]">
            <span className="text-xs font-semibold">Synced</span>
            <ArrowRight className="w-4 h-4 text-[#166534]" />
          </div>
          <div className="mt-3 font-mono-data text-2xl sm:text-3xl font-bold text-[#166534]">
            {syncedRes}
          </div>
          <p className="mt-1 text-xs text-[#6B7280]">Submitted residents</p>
        </button>
      </section>

      {/* Main Split: Recent Field Surveys + Transfer & Demographics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              Recent Resident Surveys
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('residents')}
              className="text-xs font-semibold text-[#0F5C5E] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>

          {recentResidents.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#111827]">No residents surveyed yet</p>
              <p className="mt-1 text-xs text-[#6B7280] max-w-sm mx-auto">
                Start paperless field surveys offline. Every household and resident is stored directly in local SQLite.
              </p>
              <button
                type="button"
                onClick={onNewResident}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#0B4648] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Survey First Resident
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF0F3]">
              {recentResidents.map((r) => {
                const age = calculateAge(r.bday);
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => onNavigate('residents')}
                    className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111827] truncate">
                        {r.lastName}, {r.firstName} {r.middleName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                        <span className="font-mono-data">{r.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{age !== null ? `${age} yrs` : r.bday}</span>
                        <span aria-hidden="true">·</span>
                        <span>{r.sex}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(r.surveyedAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          r.syncStatus === 'synced' ? 'text-[#166534]' : 'text-[#B45309]'
                        }`}
                      >
                        {r.syncStatus === 'synced' ? 'Synced' : 'Pending'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-5">
          {/* Transfer Action Card */}
          <section className="p-5 bg-white border border-[#E2E6EC] rounded-2xl space-y-4">
            <div>
              <h3 className="font-display font-bold text-[15px] text-[#111827]">
                MySQL Transfer Queue
              </h3>
              <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
                Target server:{' '}
                <span className="font-mono-data text-[#374151]">
                  {credentials ? `${credentials.host}:${credentials.port}/${credentials.database_name}` : 'Not configured'}
                </span>
              </p>
            </div>
            <div className="flex items-baseline justify-between border-y border-[#EEF0F3] py-3">
              <span className="text-xs text-[#4B5563]">Pending records</span>
              <span className="font-mono-data text-lg font-bold text-[#111827]">
                {pendingHh} HH · {pendingRes} Res
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] transition-colors cursor-pointer"
            >
              Open Reports & Sync
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>

          {/* Demographic Snapshot */}
          <section className="p-5 bg-white border border-[#E2E6EC] rounded-2xl space-y-3">
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              Priority Sectors
            </h3>
            <dl className="divide-y divide-[#EEF0F3] text-sm">
              <div className="py-2 flex items-center justify-between">
                <dt className="text-[#4B5563]">Senior Citizens (60+)</dt>
                <dd className="font-mono-data font-semibold text-[#111827]">{seniorCount}</dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-[#4B5563]">PWD Members</dt>
                <dd className="font-mono-data font-semibold text-[#111827]">{pwdCount}</dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-[#4B5563]">IP Members</dt>
                <dd className="font-mono-data font-semibold text-[#111827]">{ipCount}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onNavigate('locations')}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E2E6EC] text-xs font-semibold text-[#374151] flex items-center justify-center gap-1.5 hover:bg-[#F6F7F9] cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#0F5C5E]" />
              View Household GPS Map
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

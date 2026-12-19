import { useMemo, useState } from 'react';
import { ChevronRight, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  calculateAge,
  formatShortDate,
  type AddressRecord,
  type HouseholdRecord,
  type ResidentDetailBundle,
  type ResidentRecord,
} from '../types/survey';

interface ResidentsPageProps {
  residents: ResidentRecord[];
  households: HouseholdRecord[];
  addresses: AddressRecord[];
  getDetail: (code: string) => ResidentDetailBundle | null;
  onNew: () => void;
  onEdit: (bundle: ResidentDetailBundle) => void;
  onDelete: (code: string) => void;
}

type ResidentFilter = 'all' | 'pending' | 'synced' | 'pwd' | 'ip' | 'senior';

export function ResidentsPage({
  residents,
  households,
  addresses,
  getDetail,
  onNew,
  onEdit,
  onDelete,
}: ResidentsPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ResidentFilter>('all');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const hhMap = useMemo(() => new Map(households.map((h) => [h.code, h])), [households]);
  const addrMap = useMemo(() => new Map(addresses.map((a) => [a.residentCode, a])), [addresses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return residents.filter((r) => {
      if (filter === 'pending' && r.syncStatus !== 'pending') return false;
      if (filter === 'synced' && r.syncStatus !== 'synced') return false;
      if (filter === 'pwd' && !r.isPWD) return false;
      if (filter === 'ip' && !r.isIPMember) return false;
      if (filter === 'senior') {
        const age = calculateAge(r.bday);
        if (age === null || age < 60) return false;
      }
      if (!q) return true;
      const addr = addrMap.get(r.code);
      return (
        r.firstName.toLowerCase().includes(q) ||
        r.lastName.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        (r.houseHoldCode ?? '').toLowerCase().includes(q) ||
        (addr?.street_purok ?? '').toLowerCase().includes(q)
      );
    });
  }, [residents, query, filter, addrMap]);

  const detail = selectedCode ? getDetail(selectedCode) : null;

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, code, household, or purok…"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#CBD2DC] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
          />
        </div>

        <button
          type="button"
          onClick={onNew}
          className="min-h-[46px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Survey
        </button>
      </div>

      {/* Horizontal Scrollable Filter Bar (touch friendly) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['all', 'All'],
            ['pending', 'Pending Sync'],
            ['synced', 'Synced'],
            ['senior', 'Seniors'],
            ['pwd', 'PWD'],
            ['ip', 'IP Members'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              filter === key
                ? 'bg-[#0F5C5E] text-white border-[#0F5C5E]'
                : 'bg-white text-[#4B5563] border-[#E2E6EC] hover:bg-[#F3F4F6]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Resident List */}
      <section className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#111827]">
              {residents.length === 0 ? 'No residents surveyed yet' : 'No residents match your filter'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] max-w-sm mx-auto">
              {residents.length === 0
                ? 'Tap New Survey to encode resident details, address, employment, and health profile offline.'
                : 'Clear search or switch to All residents.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF0F3]">
            {filtered.map((r) => {
              const age = calculateAge(r.bday);
              const addr = addrMap.get(r.code);
              const hh = r.houseHoldCode ? hhMap.get(r.houseHoldCode) : undefined;
              return (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    setSelectedCode(r.code);
                  }}
                  className="w-full px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F9FAFB] active:bg-[#F3F4F6] transition-colors cursor-pointer"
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
                      {(addr?.street_purok || hh) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{addr?.street_purok || `${hh?.lastName} HH`}</span>
                        </>
                      )}
                      {r.isPWD === 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#374151] font-medium">PWD</span>
                        </>
                      )}
                      {r.isIPMember === 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#374151] font-medium">IP</span>
                        </>
                      )}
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

      {/* Resident Detail Sheet */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSelectedCode(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full sm:max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-xl"
          >
            <div className="sm:hidden pt-2.5 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-[#CBD2DC]" />
            </div>

            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#111827]">
                  {detail.resident.lastName}, {detail.resident.firstName} {detail.resident.middleName}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#6B7280]">
                  <span className="font-mono-data">{detail.resident.code}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      detail.resident.syncStatus === 'synced' ? 'text-[#166534]' : 'text-[#B45309]'
                    }`}
                  >
                    {detail.resident.syncStatus === 'synced' ? 'Synced to MySQL' : 'Pending sync'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-xl flex items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
                aria-label="Close resident profile"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <div>
                  <dt className="text-xs text-[#6B7280]">Birthdate</dt>
                  <dd className="font-medium text-[#111827]">{formatShortDate(detail.resident.bday)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B7280]">Sex / Civil Status</dt>
                  <dd className="font-medium text-[#111827]">
                    {detail.resident.sex} · {detail.resident.civilStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B7280]">Household</dt>
                  <dd className="font-mono-data font-medium text-[#111827]">
                    {detail.resident.houseHoldCode || 'Unlinked'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B7280]">Blood Type</dt>
                  <dd className="font-medium text-[#111827]">{detail.resident.bloodType || 'Unknown'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B7280]">Citizenship</dt>
                  <dd className="font-medium text-[#111827]">{detail.resident.citizenship}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B7280]">Education</dt>
                  <dd className="font-medium text-[#111827]">
                    {detail.resident.educationalAttainment || '—'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#6B7280]">Address</dt>
                  <dd className="font-medium text-[#111827]">
                    {detail.address
                      ? [
                          detail.address.bldg_no,
                          detail.address.street_purok,
                          detail.address.barangay,
                          detail.address.cityMunicipal,
                          detail.address.Province,
                        ]
                          .filter(Boolean)
                          .join(', ')
                      : 'No address recorded'}
                  </dd>
                </div>
              </dl>

              {detail.jobs.length > 0 && (
                <div className="pt-4 border-t border-[#EEF0F3]">
                  <h3 className="text-xs font-semibold text-[#6B7280] mb-2">Employment</h3>
                  <ul className="space-y-1.5">
                    {detail.jobs.map((j, i) => (
                      <li key={i} className="text-[#111827]">
                        <span className="font-medium">{j.jobDescription}</span>
                        {j.companyAgency && <span className="text-[#6B7280]"> · {j.companyAgency}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.basicMed && (
                <div className="pt-4 border-t border-[#EEF0F3]">
                  <h3 className="text-xs font-semibold text-[#6B7280] mb-2">Medical Summary</h3>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-[#6B7280]">Allergies</dt>
                      <dd className="font-medium text-[#111827] mt-0.5">{detail.basicMed.allergies}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6B7280]">Chronic</dt>
                      <dd className="font-medium text-[#111827] mt-0.5">{detail.basicMed.chronicCondition}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 pb-safe border-t border-[#E2E6EC] flex items-center gap-2.5">
              {confirmDelete ? (
                <>
                  <span className="text-xs font-semibold text-[#B91C1C] flex-1">
                    Remove from SQLite?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[42px] px-3.5 rounded-xl border border-[#CBD2DC] text-xs font-semibold text-[#374151] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(detail.resident.code);
                      setSelectedCode(null);
                      setConfirmDelete(false);
                    }}
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-w-[46px] min-h-[46px] rounded-xl border border-[#E2E6EC] text-[#6B7280] flex items-center justify-center hover:text-[#B91C1C] cursor-pointer"
                    aria-label="Delete resident"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const current = detail;
                      setSelectedCode(null);
                      onEdit(current);
                    }}
                    className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    Edit Survey
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

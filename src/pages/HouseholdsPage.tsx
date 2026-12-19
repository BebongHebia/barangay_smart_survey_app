import { useMemo, useState } from 'react';
import { Crosshair, MapPin, Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import type { HouseholdRecord, ResidentRecord } from '../types/survey';

interface HouseholdsPageProps {
  households: HouseholdRecord[];
  residents: ResidentRecord[];
  onAdd: () => void;
  onEdit: (household: HouseholdRecord) => void;
  onDelete: (code: string) => void;
  onAddMember: (householdCode: string) => void;
  onOpenLocation: (householdCode: string) => void;
}

export function HouseholdsPage({
  households,
  residents,
  onAdd,
  onEdit,
  onDelete,
  onAddMember,
  onOpenLocation,
}: HouseholdsPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'synced'>('all');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const memberCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of residents) {
      if (!r.houseHoldCode) continue;
      map.set(r.houseHoldCode, (map.get(r.houseHoldCode) ?? 0) + 1);
    }
    return map;
  }, [residents]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return households.filter((h) => {
      if (filter !== 'all' && h.syncStatus !== filter) return false;
      if (!q) return true;
      return (
        h.lastName.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q) ||
        h.code.toLowerCase().includes(q)
      );
    });
  }, [households, query, filter]);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search surname, address, or code…"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#CBD2DC] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#E7EBF0] rounded-xl">
            {(
              [
                ['all', 'All'],
                ['pending', 'Pending'],
                ['synced', 'Synced'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === key ? 'bg-white text-[#111827] shadow-xs' : 'text-[#4B5563]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onAdd}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center gap-1.5 hover:bg-[#0B4648] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </div>

      {/* Household Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-[#111827]">
            {households.length === 0 ? 'No households recorded yet' : 'No matching households'}
          </p>
          <p className="mt-1 text-xs text-[#6B7280] max-w-sm mx-auto">
            {households.length === 0
              ? 'Register a household and capture its GPS coordinates using your phone location.'
              : 'Try a different search term or sync filter.'}
          </p>
          {households.length === 0 && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-4 min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#0B4648] cursor-pointer"
            >
              <Crosshair className="w-4 h-4" />
              Add First Household
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((hh) => {
            const members = memberCounts.get(hh.code) ?? 0;
            const isConfirming = confirmDelete === hh.code;
            return (
              <article
                key={hh.code}
                className="bg-white border border-[#E2E6EC] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-[#111827] truncate">
                        {hh.lastName} Household
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#6B7280]">
                        <span className="font-mono-data">{hh.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{members} {members === 1 ? 'member' : 'members'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{hh.status}</span>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        hh.syncStatus === 'synced' ? 'text-[#166534]' : 'text-[#B45309]'
                      }`}
                    >
                      {hh.syncStatus === 'synced' ? 'Synced' : 'Pending'}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-[#374151] leading-snug">{hh.address}</p>

                  <div className="mt-3 pt-3 border-t border-[#EEF0F3] flex items-center justify-between text-xs text-[#6B7280]">
                    <span className="font-mono-data text-[#374151]">
                      {Number(hh.latt).toFixed(5)}, {Number(hh.long).toFixed(5)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenLocation(hh.code)}
                      className="text-[#0F5C5E] font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Show on map
                    </button>
                  </div>
                </div>

                {isConfirming ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EEF0F3]">
                    <span className="text-xs font-medium text-[#B91C1C]">Delete local record?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(null)}
                        className="min-h-[36px] px-3 rounded-lg border border-[#CBD2DC] text-xs font-semibold text-[#374151] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(hh.code);
                          setConfirmDelete(null);
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-2 border-t border-[#EEF0F3]">
                    <button
                      type="button"
                      onClick={() => onAddMember(hh.code)}
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#DCECEC] transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Add Resident
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(hh)}
                      className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E2E6EC] text-[#374151] flex items-center justify-center hover:bg-[#F3F4F6] cursor-pointer"
                      aria-label={`Edit ${hh.lastName} household`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(hh.code)}
                      className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E2E6EC] text-[#6B7280] flex items-center justify-center hover:text-[#B91C1C] hover:border-[#FECACA] cursor-pointer"
                      aria-label={`Delete ${hh.lastName} household`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

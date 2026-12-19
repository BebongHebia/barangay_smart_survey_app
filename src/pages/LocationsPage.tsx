import { useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  ExternalLink,
  Loader2,
  Maximize2,
  Minus,
  Pencil,
  Plus,
  UserPlus,
  AlertCircle,
} from 'lucide-react';
import {
  DEFAULT_LOCATION,
  type HouseholdRecord,
  type ResidentRecord,
} from '../types/survey';
import { useDeviceLocation } from '../hooks/useDeviceLocation';

interface LocationsPageProps {
  households: HouseholdRecord[];
  residents: ResidentRecord[];
  focusedCode?: string | null;
  onEditHousehold: (hh: HouseholdRecord) => void;
  onAddHousehold: () => void;
  onAddMember: (householdCode: string) => void;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function LocationsPage({
  households,
  residents,
  focusedCode,
  onEditHousehold,
  onAddHousehold,
  onAddMember,
}: LocationsPageProps) {
  const [selectedCode, setSelectedCode] = useState<string | null>(focusedCode || null);
  const [zoom, setZoom] = useState(1);
  const { locating, error: gpsError, lastReading, capture } = useDeviceLocation();

  useEffect(() => {
    if (focusedCode) {
      setSelectedCode(focusedCode);
    } else if (!selectedCode && households.length > 0) {
      setSelectedCode(households[0].code);
    }
  }, [focusedCode, households, selectedCode]);

  const memberCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of residents) {
      if (!r.houseHoldCode) continue;
      map.set(r.houseHoldCode, (map.get(r.houseHoldCode) ?? 0) + 1);
    }
    return map;
  }, [residents]);

  // Compute offline coordinate projection bounding box (no external tiles required)
  const bounds = useMemo(() => {
    const points: Array<{ latt: number; long: number }> = households.map((h) => ({
      latt: Number(h.latt),
      long: Number(h.long),
    }));
    if (lastReading) {
      points.push({ latt: lastReading.latt, long: lastReading.long });
    }
    if (points.length === 0) {
      return {
        minLat: DEFAULT_LOCATION.latt - 0.005,
        maxLat: DEFAULT_LOCATION.latt + 0.005,
        minLon: DEFAULT_LOCATION.long - 0.006,
        maxLon: DEFAULT_LOCATION.long + 0.006,
      };
    }

    let minLat = Math.min(...points.map((p) => p.latt));
    let maxLat = Math.max(...points.map((p) => p.latt));
    let minLon = Math.min(...points.map((p) => p.long));
    let maxLon = Math.max(...points.map((p) => p.long));

    const latSpan = Math.max(0.004, (maxLat - minLat) * 1.45) / zoom;
    const lonSpan = Math.max(0.005, (maxLon - minLon) * 1.45) / zoom;
    const midLat = (minLat + maxLat) / 2;
    const midLon = (minLon + maxLon) / 2;

    return {
      minLat: midLat - latSpan / 2,
      maxLat: midLat + latSpan / 2,
      minLon: midLon - lonSpan / 2,
      maxLon: midLon + lonSpan / 2,
    };
  }, [households, lastReading, zoom]);

  const project = (latt: number, long: number) => {
    const x = ((long - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * 100;
    const y = (1 - (latt - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 100;
    return {
      x: Math.max(6, Math.min(94, x)),
      y: Math.max(8, Math.min(92, y)),
    };
  };

  const selectedHousehold = households.find((h) => h.code === selectedCode) ?? null;

  const sortedHouseholds = useMemo(() => {
    if (!lastReading) return households;
    return [...households].sort(
      (a, b) =>
        haversineMeters(lastReading.latt, lastReading.long, a.latt, a.long) -
        haversineMeters(lastReading.latt, lastReading.long, b.latt, b.long)
    );
  }, [households, lastReading]);

  return (
    <div className="space-y-5">
      {/* Offline GPS Map Canvas */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#E2E6EC] flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-sm text-[#111827]">
                Offline Household Coordinate Map
              </h2>
              <p className="text-xs text-[#6B7280]">
                {households.length} plotted · {lastReading ? `Device ±${lastReading.accuracy}m` : 'Tap Locate Me for phone GPS'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void capture()}
              disabled={locating}
              className="min-h-[40px] px-3 rounded-xl bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#DCECEC] cursor-pointer whitespace-nowrap"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
              Locate Me
            </button>
          </div>

          <div className="relative h-[360px] sm:h-[420px] bg-[#EEF2F3] overflow-hidden select-none">
            {/* Subtle offline coordinate grid */}
            <svg className="absolute inset-0 w-full h-full" aria-hidden="true">
              <defs>
                <pattern id="offline-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                  <path
                    d="M 48 0 L 0 0 0 48"
                    fill="none"
                    stroke="#D6DEE1"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#offline-grid)" />
              {/* Axis guide crosshair */}
              <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#C4CFD4" strokeDasharray="4 4" strokeWidth="1" />
              <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#C4CFD4" strokeDasharray="4 4" strokeWidth="1" />
            </svg>

            {/* Coordinate Corner Labels */}
            <span className="absolute top-2.5 left-3 font-mono-data text-[10px] text-[#5B6B73]">
              N {bounds.maxLat.toFixed(4)}
            </span>
            <span className="absolute bottom-2.5 left-3 font-mono-data text-[10px] text-[#5B6B73]">
              S {bounds.minLat.toFixed(4)}
            </span>
            <span className="absolute bottom-2.5 right-3 font-mono-data text-[10px] text-[#5B6B73]">
              E {bounds.maxLon.toFixed(4)}
            </span>

            {/* Phone Live GPS Marker */}
            {lastReading && (() => {
              const p = project(lastReading.latt, lastReading.long);
              return (
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                >
                  <div className="w-9 h-9 rounded-full bg-[#2563EB]/20 flex items-center justify-center">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#2563EB] ring-2 ring-white shadow-sm" />
                  </div>
                </div>
              );
            })()}

            {/* Household Pins */}
            {households.map((hh) => {
              const p = project(Number(hh.latt), Number(hh.long));
              const isSelected = hh.code === selectedCode;
              const isPending = hh.syncStatus === 'pending';
              return (
                <button
                  key={hh.code}
                  type="button"
                  onClick={() => setSelectedCode(hh.code)}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform ${
                    isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                  }`}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  aria-label={`${hh.lastName} Household pin`}
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-md ring-2 ring-white ${
                      isSelected
                        ? 'bg-[#0B3F41]'
                        : isPending
                          ? 'bg-[#B45309]'
                          : 'bg-[#0F5C5E]'
                    }`}
                  >
                    {memberCounts.get(hh.code) ?? 0}
                  </span>
                  <span className="mt-1 px-1.5 py-0.5 rounded bg-white/95 text-[10px] font-semibold text-[#111827] shadow-xs whitespace-nowrap max-w-[110px] truncate">
                    {hh.lastName}
                  </span>
                </button>
              );
            })}

            {households.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                <div className="bg-white/95 border border-[#E2E6EC] rounded-2xl p-5 max-w-xs">
                  <p className="text-sm font-semibold text-[#111827]">No household pins yet</p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Add a household and capture phone GPS coordinates to plot it on this offline map.
                  </p>
                  <button
                    type="button"
                    onClick={onAddHousehold}
                    className="mt-3 min-h-[40px] px-4 rounded-xl bg-[#0F5C5E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add Household
                  </button>
                </div>
              </div>
            )}

            {/* Zoom Controls */}
            <div className="absolute right-3 top-3 flex flex-col gap-1.5 z-20">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(8, z * 1.4))}
                className="w-10 h-10 rounded-xl bg-white border border-[#E2E6EC] flex items-center justify-center text-[#111827] shadow-xs cursor-pointer"
                aria-label="Zoom in"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, z / 1.4))}
                className="w-10 h-10 rounded-xl bg-white border border-[#E2E6EC] flex items-center justify-center text-[#111827] shadow-xs cursor-pointer"
                aria-label="Zoom out"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="w-10 h-10 rounded-xl bg-white border border-[#E2E6EC] flex items-center justify-center text-[#111827] shadow-xs cursor-pointer"
                aria-label="Fit all pins"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {gpsError && (
            <div className="px-4 py-2.5 bg-[#FEF3C7] border-t border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{gpsError}</span>
            </div>
          )}

          {/* Legend */}
          <div className="px-4 py-2.5 border-t border-[#E2E6EC] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F5C5E]" />
              Synced pin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" />
              Pending pin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
              Phone GPS
            </span>
            <span className="ml-auto">Pin number = member count</span>
          </div>
        </div>

        {/* Selected Household Inspector */}
        <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 flex flex-col justify-between gap-4">
          {selectedHousehold ? (
            <>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-base text-[#111827]">
                      {selectedHousehold.lastName} Household
                    </h3>
                    <p className="font-mono-data text-xs text-[#6B7280] mt-0.5">
                      {selectedHousehold.code}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      selectedHousehold.syncStatus === 'synced' ? 'text-[#166534]' : 'text-[#B45309]'
                    }`}
                  >
                    {selectedHousehold.syncStatus === 'synced' ? 'Synced' : 'Pending'}
                  </span>
                </div>

                <p className="text-sm text-[#374151] leading-snug">{selectedHousehold.address}</p>

                <dl className="grid grid-cols-2 gap-3 py-3 border-y border-[#EEF0F3] text-xs">
                  <div>
                    <dt className="text-[#6B7280]">Latitude (latt)</dt>
                    <dd className="font-mono-data font-semibold text-[#111827] mt-0.5">
                      {Number(selectedHousehold.latt).toFixed(6)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Longitude (long)</dt>
                    <dd className="font-mono-data font-semibold text-[#111827] mt-0.5">
                      {Number(selectedHousehold.long).toFixed(6)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Members</dt>
                    <dd className="font-mono-data font-semibold text-[#111827] mt-0.5">
                      {memberCounts.get(selectedHousehold.code) ?? 0}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Distance</dt>
                    <dd className="font-mono-data font-semibold text-[#111827] mt-0.5">
                      {lastReading
                        ? formatDistance(
                            haversineMeters(
                              lastReading.latt,
                              lastReading.long,
                              selectedHousehold.latt,
                              selectedHousehold.long
                            )
                          )
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onEditHousehold(selectedHousehold)}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  Update GPS / Details
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onAddMember(selectedHousehold.code)}
                    className="min-h-[42px] px-3 rounded-xl border border-[#CBD2DC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Add Member
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedHousehold.latt},${selectedHousehold.long}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[42px] px-3 rounded-xl border border-[#CBD2DC] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 hover:bg-[#F3F4F6]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Directions
                  </a>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-center text-xs text-[#6B7280] py-8">
              Select a household pin on the map to inspect its GPS coordinates.
            </div>
          )}
        </section>
      </section>

      {/* Coordinate Directory List */}
      {sortedHouseholds.length > 0 && (
        <section className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              Household Coordinates ({sortedHouseholds.length})
            </h3>
            {lastReading && (
              <span className="text-xs text-[#6B7280]">Sorted by distance from phone</span>
            )}
          </div>
          <div className="divide-y divide-[#EEF0F3]">
            {sortedHouseholds.map((hh) => {
              const isSelected = hh.code === selectedCode;
              const dist = lastReading
                ? formatDistance(haversineMeters(lastReading.latt, lastReading.long, hh.latt, hh.long))
                : null;
              return (
                <button
                  key={hh.code}
                  type="button"
                  onClick={() => setSelectedCode(hh.code)}
                  className={`w-full px-5 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#EEF5F5]' : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">
                      {hh.lastName} Household
                    </div>
                    <div className="text-xs text-[#6B7280] truncate">{hh.address}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-data text-xs font-medium text-[#111827]">
                      {Number(hh.latt).toFixed(5)}, {Number(hh.long).toFixed(5)}
                    </div>
                    <div className="text-xs text-[#6B7280]">
                      {dist ? `${dist} away` : hh.syncStatus === 'synced' ? 'Synced' : 'Pending'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

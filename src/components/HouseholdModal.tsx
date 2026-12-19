import { useState, useEffect } from 'react';
import { Crosshair, Loader2, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  DEFAULT_LOCATION,
  generateCode,
  type HouseholdRecord,
} from '../types/survey';
import { useDeviceLocation } from '../hooks/useDeviceLocation';

interface HouseholdModalProps {
  open: boolean;
  initial?: HouseholdRecord | null;
  onClose: () => void;
  onSave: (record: Omit<HouseholdRecord, 'id' | 'syncStatus' | 'surveyedAt' | 'syncedAt'>) => Promise<void>;
}

export function HouseholdModal({ open, initial, onClose, onSave }: HouseholdModalProps) {
  const [code, setCode] = useState('');
  const [lastName, setLastName] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState('Active');
  const [latt, setLatt] = useState('');
  const [long, setLong] = useState('');
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { locating, error: gpsError, capture, clearError } = useDeviceLocation();

  useEffect(() => {
    if (!open) return;
    clearError();
    setFormError(null);
    if (initial) {
      setCode(initial.code);
      setLastName(initial.lastName);
      setAddress(initial.address);
      setStatus(initial.status || 'Active');
      setLatt(initial.latt ? String(initial.latt) : '');
      setLong(initial.long ? String(initial.long) : '');
      setGpsAccuracy(initial.gpsAccuracy ?? null);
    } else {
      setCode(generateCode('HH'));
      setLastName('');
      setAddress('');
      setStatus('Active');
      setLatt('');
      setLong('');
      setGpsAccuracy(null);
    }
  }, [open, initial, clearError]);

  if (!open) return null;

  const handleCaptureGPS = async () => {
    setFormError(null);
    const reading = await capture();
    if (reading) {
      setLatt(String(reading.latt));
      setLong(String(reading.long));
      setGpsAccuracy(reading.accuracy);
    }
  };

  const handleUseDefaultCenter = () => {
    clearError();
    setLatt(String(DEFAULT_LOCATION.latt));
    setLong(String(DEFAULT_LOCATION.long));
    setGpsAccuracy(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!lastName.trim() || !address.trim()) {
      setFormError('Household surname and street/purok address are required.');
      return;
    }
    const latNum = Number(latt);
    const longNum = Number(long);
    if (!latt.trim() || !long.trim() || Number.isNaN(latNum) || Number.isNaN(longNum)) {
      setFormError('Capture GPS coordinates or enter valid latitude and longitude values.');
      return;
    }
    if (latNum < -90 || latNum > 90 || longNum < -180 || longNum > 180) {
      setFormError('Latitude must be between -90 and 90, and longitude between -180 and 180.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        code: code.trim(),
        lastName: lastName.trim(),
        address: address.trim(),
        status,
        latt: latNum,
        long: longNum,
        gpsAccuracy,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save household to SQLite.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="household-modal-title"
        className="relative z-10 w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-xl"
      >
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#CBD2DC]" />
        </div>

        <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
          <div>
            <h2 id="household-modal-title" className="font-display font-bold text-lg text-[#111827]">
              {initial ? 'Edit Household' : 'New Household'}
            </h2>
            <p className="font-mono-data text-xs text-[#6B7280] mt-0.5">{code}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hh-lastname" className="block text-sm font-semibold text-[#111827] mb-1.5">
                Family Surname
              </label>
              <input
                id="hh-lastname"
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Dela Cruz"
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              />
            </div>

            <div>
              <label htmlFor="hh-status" className="block text-sm font-semibold text-[#111827] mb-1.5">
                Status
              </label>
              <select
                id="hh-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
              >
                <option value="Active">Active</option>
                <option value="Relocated">Relocated</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="hh-address" className="block text-sm font-semibold text-[#111827] mb-1.5">
              Complete Address (House No., Street / Purok)
            </label>
            <input
              id="hh-address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Blk 4 Lot 12, Purok 2, Barangay San Isidro"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#CBD2DC] text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
            />
          </div>

          {/* GPS Capture Section */}
          <div className="pt-2 border-t border-[#E2E6EC] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">Phone GPS Coordinates</h3>
                <p className="text-xs text-[#6B7280]">Stored as latt and long in SQLite</p>
              </div>
              <button
                type="button"
                onClick={handleCaptureGPS}
                disabled={locating}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#EEF5F5] text-[#0F5C5E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#DCECEC] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Crosshair className="w-4 h-4" />
                )}
                {locating ? 'Locating…' : 'Get Phone GPS'}
              </button>
            </div>

            {gpsAccuracy !== null && latt && long && !gpsError && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#166534]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>GPS locked · accuracy ±{gpsAccuracy} meters</span>
              </div>
            )}

            {gpsError && (
              <div className="text-xs text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] rounded-xl p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{gpsError}</span>
                </div>
                <button
                  type="button"
                  onClick={handleUseDefaultCenter}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Use barangay center reference ({DEFAULT_LOCATION.latt}, {DEFAULT_LOCATION.long})
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="hh-latt" className="block text-xs font-medium text-[#4B5563] mb-1">
                  Latitude (latt)
                </label>
                <input
                  id="hh-latt"
                  type="number"
                  step="any"
                  required
                  value={latt}
                  onChange={(e) => setLatt(e.target.value)}
                  placeholder="14.148900"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
              </div>
              <div>
                <label htmlFor="hh-long" className="block text-xs font-medium text-[#4B5563] mb-1">
                  Longitude (long)
                </label>
                <input
                  id="hh-long"
                  type="number"
                  step="any"
                  required
                  value={long}
                  onChange={(e) => setLong(e.target.value)}
                  placeholder="121.314400"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#CBD2DC] font-mono-data text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
                />
              </div>
            </div>
          </div>

          {formError && (
            <div className="flex items-start gap-2 text-sm text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="pt-3 pb-safe flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#CBD2DC] bg-white text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.4] min-h-[48px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold hover:bg-[#0B4648] disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {initial ? 'Update Household' : 'Save Household'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

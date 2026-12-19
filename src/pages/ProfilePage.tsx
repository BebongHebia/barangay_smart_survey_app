import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Loader2, Smartphone, UserCircle2 } from 'lucide-react';
import { formatDateTime, type ProfileRecord } from '../types/survey';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface ProfilePageProps {
  profile: ProfileRecord | null;
  householdsCount: number;
  residentsCount: number;
  onSaveName: (name: string) => Promise<void>;
  onOpenWelcome: () => void;
}

export function ProfilePage({
  profile,
  householdsCount,
  residentsCount,
  onSaveName,
  onOpenWelcome,
}: ProfilePageProps) {
  const [name, setName] = useState(profile?.name || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  useEffect(() => {
    setName(profile?.name || '');
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setSavedMsg(false);
    try {
      await onSaveName(name.trim());
      setSavedMsg(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF5F5] text-[#0F5C5E] flex items-center justify-center shrink-0">
            <UserCircle2 className="w-8 h-8" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              {profile?.name || 'Enumerator'}
            </h2>
            <p className="text-xs text-[#6B7280]">
              Stored in SQLite table <span className="font-mono-data">profile</span> · Updated {formatDateTime(profile?.updatedAt)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-[#EEF0F3]">
          <div>
            <label htmlFor="profile-name" className="block text-sm font-semibold text-[#111827] mb-1.5">
              Enumerator Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSavedMsg(false);
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#CBD2DC] bg-white text-[15px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0F5C5E]/25 focus:border-[#0F5C5E]"
            />
          </div>

          {savedMsg && (
            <div className="text-xs font-medium text-[#166534] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>Profile name updated in SQLite.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="min-h-[46px] px-5 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#0B4648] disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Profile Name
          </button>
        </form>
      </section>

      <section className="bg-white border border-[#E2E6EC] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-[15px] text-[#111827]">
              Android Field Device
            </h3>
            <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">
              Install this application to your Android home screen for full-screen offline field surveys with GPS access.
            </p>
          </div>
          <Smartphone className="w-5 h-5 text-[#0F5C5E] shrink-0" />
        </div>

        <dl className="grid grid-cols-2 gap-4 py-3 border-y border-[#EEF0F3] text-sm">
          <div>
            <dt className="text-xs text-[#6B7280]">Households saved</dt>
            <dd className="font-mono-data font-bold text-[#111827] mt-0.5">{householdsCount}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#6B7280]">Residents saved</dt>
            <dd className="font-mono-data font-bold text-[#111827] mt-0.5">{residentsCount}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3">
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={install}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F5C5E] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#0B4648] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Install on Android
            </button>
          )}
          {isInstalled && (
            <span className="text-xs font-semibold text-[#166534] self-center">
              Running as installed Android app
            </span>
          )}
          <button
            type="button"
            onClick={onOpenWelcome}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD2DC] text-xs font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
          >
            Re-run First-Time Setup Wizard
          </button>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Globe,
  HardDrive,
  Mic,
  RotateCcw,
  Store,
  Trash2,
} from 'lucide-react';
import { LANGUAGES } from '../i18n/translations.js';

export function SettingsScreen({
  copy,
  settings,
  storageMode,
  transactions,
  onUpdateShopProfile,
  onLanguageChange,
  onUpdateVoicePreferences,
  onSwitchStorageMode,
  onLoadSampleData,
  onClearAllData,
}) {
  const [profile, setProfile] = useState(settings.shopProfile);
  const [notice, setNotice] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setProfile(settings.shopProfile);
  }, [settings.shopProfile]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleProfileSave = (e) => {
    e.preventDefault();
    onUpdateShopProfile(profile);
    setNotice(copy.settingsScreen.profileSaved);
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Type', 'Amount', 'Customer', 'Notes', 'Status', 'Date'];
    const rows = transactions.map((tx) => [
      tx.id,
      tx.type,
      tx.amount,
      `"${(tx.customerName || '').replace(/"/g, '""')}"`,
      `"${(tx.notes || '').replace(/"/g, '""')}"`,
      tx.status || 'completed',
      tx.createdAt,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'bolobuddy-transactions.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {copy.settingsScreen.title}
          </h2>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {copy.settingsScreen.subtitle}
          </p>
        </div>

        {notice && (
          <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
            <Check className="h-3.5 w-3.5" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Shop Profile */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <Store className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {copy.settingsScreen.shopProfile}
            </h3>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-3.5">
            <div>
              <label
                htmlFor="shop-name"
                className="block text-xs font-bold text-slate-500"
              >
                {copy.settingsScreen.shopName}
              </label>
              <input
                id="shop-name"
                type="text"
                value={profile.shopName}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, shopName: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="owner-name"
                  className="block text-xs font-bold text-slate-500"
                >
                  {copy.settingsScreen.ownerName}
                </label>
                <input
                  id="owner-name"
                  type="text"
                  value={profile.ownerName}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, ownerName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="shop-phone"
                  className="block text-xs font-bold text-slate-500"
                >
                  {copy.settingsScreen.phone}
                </label>
                <input
                  id="shop-phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="shop-city"
                  className="block text-xs font-bold text-slate-500"
                >
                  {copy.settingsScreen.city}
                </label>
                <input
                  id="shop-city"
                  type="text"
                  value={profile.city}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, city: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
              <div>
                <label
                  htmlFor="shop-gstin"
                  className="block text-xs font-bold text-slate-500"
                >
                  {copy.settingsScreen.gstin}
                </label>
                <input
                  id="shop-gstin"
                  type="text"
                  value={profile.gstin}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, gstin: e.target.value }))
                  }
                  placeholder="22AAAAA0000A1Z5"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAF9] px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-800 sm:text-sm"
            >
              {copy.settingsScreen.saveProfile}
            </button>
          </form>
        </section>

        {/* Language & Voice Preferences */}
        <div className="space-y-5">
          {/* Language */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {copy.settingsScreen.languagePrefs}
                </h3>
                <p className="text-xs text-slate-500">
                  {copy.settingsScreen.languageHint}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onLanguageChange(lang.code)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-sm">{lang.nativeLabel}</span>
                    <span className="block text-[10px] font-medium opacity-75">
                      {lang.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Voice Preferences */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                <Mic className="h-4 w-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {copy.settingsScreen.voicePrefs}
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#F8FAF9] px-3.5 py-2.5">
                <span className="text-xs font-semibold text-slate-700 sm:text-sm">
                  {copy.settingsScreen.speakConfirmation}
                </span>
                <input
                  type="checkbox"
                  checked={settings.voicePreferences.speakConfirmation}
                  onChange={(e) =>
                    onUpdateVoicePreferences({
                      speakConfirmation: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-700"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#F8FAF9] px-3.5 py-2.5">
                <span className="text-xs font-semibold text-slate-700 sm:text-sm">
                  {copy.settingsScreen.autoListenConfirm}
                </span>
                <input
                  type="checkbox"
                  checked={settings.voicePreferences.autoListenConfirm}
                  onChange={(e) =>
                    onUpdateVoicePreferences({
                      autoListenConfirm: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-700"
                />
              </label>

              <div className="pt-1">
                <span className="block text-xs font-bold text-slate-500">
                  {copy.settingsScreen.speechRate}
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { label: copy.settingsScreen.rateSlow, value: 0.85 },
                    { label: copy.settingsScreen.rateNormal, value: 0.98 },
                    { label: copy.settingsScreen.rateFast, value: 1.15 },
                  ].map((opt) => {
                    const active =
                      Math.abs(settings.voicePreferences.speechRate - opt.value) < 0.05;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          onUpdateVoicePreferences({ speechRate: opt.value })
                        }
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Data Management */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h3 className="text-base font-bold text-slate-900">
              {copy.settingsScreen.dataManagement}
            </h3>

            <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onSwitchStorageMode('localstorage')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  storageMode === 'localstorage'
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                <HardDrive className="h-3.5 w-3.5" />
                {copy.storage.local}
              </button>
              <button
                type="button"
                onClick={() => onSwitchStorageMode('api')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  storageMode === 'api'
                    ? 'bg-white text-emerald-800 shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                {copy.storage.api}
              </button>
            </div>
          </div>

          <p
            className={`mb-4 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
              storageMode === 'localstorage'
                ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
            }`}
          >
            {storageMode === 'localstorage'
              ? copy.storage.localNotice
              : copy.storage.apiNotice}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await onLoadSampleData();
                setNotice(copy.settingsScreen.dataUpdated);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4 text-emerald-700" />
              <span>{copy.settingsScreen.loadSamples}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-emerald-700" />
              <span>{copy.settingsScreen.exportCsv}</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                <span>{copy.settingsScreen.clearAll}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                <span className="font-semibold">{copy.settingsScreen.clearConfirm}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await onClearAllData();
                    setConfirmClear(false);
                    setNotice(copy.settingsScreen.dataUpdated);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-700"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-700"
                >
                  {copy.buttons.cancel}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

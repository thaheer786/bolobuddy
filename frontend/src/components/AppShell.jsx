import {
  BarChart3,
  History,
  Home,
  Mic,
  Settings,
  Store,
  Users,
  Volume2,
} from 'lucide-react';
import { LANGUAGES } from '../i18n/translations.js';

const NAV_ITEMS = [
  { id: 'dashboard', icon: Home, key: 'dashboard' },
  { id: 'voice', icon: Mic, key: 'voice' },
  { id: 'transactions', icon: History, key: 'transactions' },
  { id: 'customers', icon: Users, key: 'customers' },
  { id: 'reports', icon: BarChart3, key: 'reports' },
  { id: 'settings', icon: Settings, key: 'settings' },
];

export function AppShell({
  activeScreen,
  onNavigate,
  language,
  onLanguageChange,
  shopName,
  copy,
  isListening,
  children,
}) {
  return (
    <div className="flex min-h-screen bg-[#F8FAF9] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Volume2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              {copy.appName}
            </h1>
            <p className="truncate text-xs font-medium text-slate-500">
              {shopName || copy.tagline}
            </p>
          </div>
        </div>

        {/* Prominent Sidebar Mic Action */}
        <div className="px-4 pt-4 pb-2">
          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            <Mic className="h-4 w-4" />
            <span>{copy.nav.talkCta}</span>
          </button>
        </div>

        {/* Sidebar Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-3" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                />
                <span>{copy.nav[item.key]}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Language Switcher */}
        <div className="border-t border-slate-100 p-4">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Store className="h-3.5 w-3.5" />
            <span className="truncate">{shopName}</span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
            {LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onLanguageChange(lang.code)}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-emerald-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top Bar (Mobile + Tablet + Desktop header) */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-2xs">
                <Volume2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {copy.appName}
                </p>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {shopName}
                </p>
              </div>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <span className="text-sm font-semibold text-slate-700">
                {copy.nav[activeScreen]}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex rounded-xl bg-slate-100 p-1 lg:hidden"
                role="group"
                aria-label="Language selector"
              >
                {LANGUAGES.map((lang) => {
                  const active = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onLanguageChange(lang.code)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-white text-emerald-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang.short}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('voice')}
                className="hidden items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 sm:inline-flex lg:hidden"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>{copy.nav.talkCta}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Screen */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-28 sm:px-6 lg:py-7 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Persistent Mobile Floating Mic Button when not on Voice screen */}
      {activeScreen !== 'voice' && (
        <button
          type="button"
          onClick={() => onNavigate('voice')}
          aria-label={copy.nav.talkCta}
          className="fixed right-4 bottom-20 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg shadow-emerald-900/25 transition hover:bg-emerald-800 active:scale-95 lg:hidden"
        >
          <Mic className="h-6 w-6" />
        </button>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div
                className={`rounded-xl px-2.5 py-1 transition ${
                  active ? 'bg-emerald-50' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="max-w-full truncate px-0.5">
                {copy.nav[item.key]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

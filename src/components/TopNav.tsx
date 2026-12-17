import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Cloud,
  CloudOff,
  Compass,
  Download,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { APP_POLE_GROUPS, getPoleForRoute, type AppPoleId } from '../data/appDomains';
import { APP_BUILD_DATE, APP_VERSION } from '../utils/appUpdate';
import {
  searchGlobalCatalog,
  type DeepSearchEntry,
  type DeepSearchTarget,
} from '../utils/globalSearchIndex';
import type { BuiltinRouteId, LauncherAppItem } from '../types/app';
import { AppIcon } from './AppIcon';
import { HotRunnerLogo } from './HotRunnerLogo';

export type CloudSyncStatus = 'signed_out' | 'idle' | 'syncing' | 'synced' | 'error';

interface TopNavProps {
  activeRoute: BuiltinRouteId;
  apps: LauncherAppItem[];
  onNavigate: (route: BuiltinRouteId) => void;
  onLaunchApp: (app: LauncherAppItem) => void;
  onDeepNavigate: (target: DeepSearchTarget) => void;
  onOpenAddApp: () => void;
  onCheckUpdate: () => void;
  isCheckingUpdate: boolean;
  hasUpdateReady: boolean;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: CloudSyncStatus;
  onCloudSignIn?: () => void;
  onCloudSignOut?: () => void;
  onCloudPush?: () => void;
  onCloudPull?: () => void;
}

export function TopNav({
  activeRoute,
  apps,
  onNavigate,
  onLaunchApp,
  onDeepNavigate,
  onOpenAddApp,
  onCheckUpdate,
  isCheckingUpdate,
  hasUpdateReady,
  cloudUserEmail = null,
  cloudSyncStatus = 'signed_out',
  onCloudSignIn,
  onCloudSignOut,
  onCloudPush,
  onCloudPull,
}: TopNavProps) {
  const [openPole, setOpenPole] = useState<AppPoleId | null>(null);
  const [cloudMenuOpen, setCloudMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activePole = getPoleForRoute(activeRoute);
  const isSearching = quickQuery.trim().length > 0;

  const { matchedApps, matchedDeepEntries } = useMemo(
    () => searchGlobalCatalog(apps, quickQuery),
    [apps, quickQuery]
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenPole(null);
        setCloudMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPole(null);
        setCloudMenuOpen(false);
        setSearchOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpenPole(null);
        setCloudMenuOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 30);
    } else {
      setQuickQuery('');
    }
  }, [searchOpen]);

  const handleSelectRoute = (route: BuiltinRouteId) => {
    setOpenPole(null);
    setSearchOpen(false);
    onNavigate(route);
  };

  const handleSelectQuickApp = (app: LauncherAppItem) => {
    setSearchOpen(false);
    setQuickQuery('');
    onLaunchApp(app);
  };

  const handleSelectDeepEntry = (entry: DeepSearchEntry) => {
    setSearchOpen(false);
    setQuickQuery('');
    onDeepNavigate(entry.target);
  };

  return (
    <>
      <header
        ref={navRef}
        className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-slate-800 shadow-sm"
      >
        <div className="w-full px-3 sm:px-4 lg:px-5 min-h-14 py-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {/* Zone 1: Brand Wordmark + Version + Date + MàJ */}
          <div className="flex items-center gap-2 shrink-0 order-1">
            <button
              type="button"
              onClick={() => handleSelectRoute('launcher')}
              className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded cursor-pointer"
            >
              <span className="bg-white rounded-md px-2 py-1 shadow-xs flex items-center">
                <HotRunnerLogo size="sm" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-bold text-xs sm:text-sm tracking-tight text-slate-100 flex items-center gap-1">
                  <span className="hidden sm:inline">Suite Modules</span>
                  <span className="text-[11px] font-mono font-extrabold text-sky-400">
                    {APP_VERSION}
                  </span>
                </span>
                <span className="text-[10px] font-mono tabular-nums text-slate-400">
                  {APP_BUILD_DATE}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={onCheckUpdate}
              disabled={isCheckingUpdate}
              title={`Vérifier / appliquer une mise à jour (${APP_VERSION} · ${APP_BUILD_DATE})`}
              aria-label="Vérifier la mise à jour de l’application"
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                hasUpdateReady
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60 hover:bg-emerald-500/30'
                  : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
              <span>{hasUpdateReady ? 'MàJ dispo' : 'MàJ'}</span>
            </button>
          </div>

          {/* Zone 2: Clean Pole-based navigation aligned left, wraps cleanly if narrow */}
          <nav
            aria-label="Navigation par pôles"
            className="hidden md:flex flex-wrap items-center gap-x-1 gap-y-0.5 mr-auto order-3 xl:order-2 w-full xl:w-auto border-t border-slate-800/80 xl:border-t-0 pt-1 xl:pt-0"
          >
            <button
              type="button"
              onClick={() => handleSelectRoute('launcher')}
              className={`relative px-2 xl:px-2.5 py-2 xl:py-3.5 text-[13px] xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeRoute === 'launcher' ? 'text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Lanceur
              {activeRoute === 'launcher' && (
                <span aria-hidden="true" className="absolute inset-x-1 bottom-0 h-0.5 bg-sky-400" />
              )}
            </button>

            {APP_POLE_GROUPS.map((pole) => {
              const isPoleActive = activePole === pole.id;
              const isOpen = openPole === pole.id;
              return (
                <div key={pole.id} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenPole((prev) => (prev === pole.id ? null : pole.id))}
                    aria-expanded={isOpen}
                    className={`relative inline-flex items-center gap-1 px-2 xl:px-2.5 py-2 xl:py-3.5 text-[13px] xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPoleActive || isOpen ? 'text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{pole.shortNavLabel}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isOpen ? 'rotate-180 text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    {isPoleActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-1 bottom-0 h-0.5 bg-sky-400"
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full mt-1 w-72 bg-white text-slate-900 border border-slate-300 rounded-xl shadow-xl overflow-hidden z-50">
                      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                        <p className="text-[11px] font-extrabold text-slate-900">{pole.title}</p>
                        <p className="text-[11px] text-slate-600">{pole.description}</p>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {pole.routes.map((item) => {
                          const isItemActive = activeRoute === item.route;
                          return (
                            <button
                              key={item.route}
                              type="button"
                              onClick={() => handleSelectRoute(item.route)}
                              className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                isItemActive
                                  ? 'bg-sky-50 text-sky-900'
                                  : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold truncate">{item.navLabel}</p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {item.subtitle}
                                </p>
                              </div>
                              {isItemActive && (
                                <span className="text-[10px] font-mono font-bold text-sky-700 shrink-0">
                                  Actif
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Zone 3: Automatic Cloud Sync + Quick Search + Primary Action */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0 order-2 2xl:order-3">
            {cloudUserEmail ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setOpenPole(null);
                    setCloudMenuOpen((prev) => !prev);
                  }}
                  aria-expanded={cloudMenuOpen}
                  title={`Connecté : ${cloudUserEmail} · Synchronisation Cloud automatique active`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cloudSyncStatus === 'error'
                      ? 'bg-red-900/50 text-red-200 border-red-700 hover:bg-red-800/60'
                      : cloudSyncStatus === 'syncing'
                      ? 'bg-sky-900/60 text-sky-200 border-sky-700'
                      : cloudSyncStatus === 'synced'
                      ? 'bg-emerald-900/50 text-emerald-200 border-emerald-700/80 hover:bg-emerald-800/60'
                      : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <Cloud
                    className={`w-3.5 h-3.5 ${
                      cloudSyncStatus === 'syncing' ? 'animate-pulse text-sky-300' : ''
                    }`}
                  />
                  <span className="hidden lg:inline">
                    {cloudSyncStatus === 'syncing'
                      ? 'Synchro…'
                      : cloudSyncStatus === 'error'
                      ? 'Erreur Sync'
                      : cloudSyncStatus === 'synced'
                      ? 'Cloud auto ✓'
                      : 'Connecté'}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${
                      cloudMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {cloudMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-72 bg-white text-slate-900 border border-slate-300 rounded-xl shadow-xl overflow-hidden z-50">
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                      <p className="text-[11px] font-extrabold text-slate-900 truncate">
                        {cloudUserEmail}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        Sauvegarde automatique active sur Firebase Cloud
                      </p>
                    </div>
                    <div className="divide-y divide-slate-100">
                      <button
                        type="button"
                        disabled={cloudSyncStatus === 'syncing'}
                        onClick={() => {
                          setCloudMenuOpen(false);
                          onCloudPush?.();
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-sky-50 transition-colors cursor-pointer flex items-start gap-2.5 disabled:opacity-50"
                      >
                        <Upload className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900">
                            Forcer l’envoi vers le Cloud
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Synchroniser toutes vos données locales immédiatement
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={cloudSyncStatus === 'syncing'}
                        onClick={() => {
                          setCloudMenuOpen(false);
                          onCloudPull?.();
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-sky-50 transition-colors cursor-pointer flex items-start gap-2.5 disabled:opacity-50"
                      >
                        <Download className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900">
                            Recharger depuis le Cloud
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Récupérer la dernière sauvegarde Firebase sur cet appareil
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCloudMenuOpen(false);
                          onCloudSignOut?.();
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer flex items-center gap-2.5 text-slate-700"
                      >
                        <LogOut className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className="text-xs font-bold">
                          Déconnecter (rester 100 % local)
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              onCloudSignIn && (
                <button
                  type="button"
                  onClick={onCloudSignIn}
                  title="Connecter votre compte Google pour activer la sauvegarde Cloud automatique"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-amber-200 bg-slate-800/90 hover:bg-slate-700 border border-amber-500/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CloudOff className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Sync Cloud</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Rechercher un module"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden md:inline">Rechercher…</span>
              <kbd className="hidden 2xl:inline text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenAddApp}
              title="Ajouter un module"
              className="inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden 2xl:inline">Ajouter un module</span>
              <span className="hidden sm:inline 2xl:hidden">Module</span>
              <span className="sm:hidden">Ajouter</span>
            </button>
          </div>
        </div>

        {/* Mobile secondary nav strip (clean single-line scrollable across key modules) */}
        <div className="md:hidden bg-[#0F223D] border-t border-slate-800 px-4 flex items-center gap-4 overflow-x-auto">
          <button
            type="button"
            onClick={() => handleSelectRoute('launcher')}
            className={`py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeRoute === 'launcher'
                ? 'border-sky-400 text-white'
                : 'border-transparent text-slate-300'
            }`}
          >
            Lanceur
          </button>
          {APP_POLE_GROUPS.flatMap((p) => p.routes).map((item) => {
            const isActive = activeRoute === item.route;
            return (
              <button
                key={`mob-${item.route}`}
                type="button"
                onClick={() => handleSelectRoute(item.route)}
                className={`py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive ? 'border-sky-400 text-white' : 'border-transparent text-slate-300'
                }`}
              >
                {item.navLabel}
              </button>
            );
          })}
        </div>
      </header>

      {/* Global Quick-Search Modal (Ctrl+K or Search button) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-start justify-center p-4 pt-16 sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Recherche rapide de modules"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-slate-300 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-slate-200 flex items-center gap-3">
              <Search className="w-5 h-5 text-sky-700 shrink-0" />
              <input
                ref={searchInputRef}
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (isSearching && matchedDeepEntries.length > 0) {
                      handleSelectDeepEntry(matchedDeepEntries[0]);
                    } else if (matchedApps.length > 0) {
                      handleSelectQuickApp(matchedApps[0].app);
                    }
                  }
                }}
                placeholder="Rechercher partout (Taguchi, Bête à cornes, Cpk, W/kg, frettage, 1.2344, Super NTJ...)"
                className="flex-1 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums shrink-0">
                {isSearching
                  ? `${matchedDeepEntries.length} accès · ${matchedApps.length} mod.`
                  : `${apps.length} modules`}
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Fermer la recherche"
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
              {isSearching && matchedDeepEntries.length === 0 && matchedApps.length === 0 ? (
                <div className="p-8 text-center text-xs font-medium text-slate-600">
                  Aucun résultat trouvé dans les modules, méthodes, matériaux ou onglets pour « {quickQuery} ».
                </div>
              ) : (
                <>
                  {isSearching && matchedDeepEntries.length > 0 && (
                    <div className="bg-slate-50/70">
                      <div className="px-4 py-2 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-sky-700" />
                          Accès directs (concepts, scénarios, onglets, matériaux)
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-500 tabular-nums">
                          {matchedDeepEntries.length > 12
                            ? `Top 12 / ${matchedDeepEntries.length}`
                            : matchedDeepEntries.length}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-200/70">
                        {matchedDeepEntries.slice(0, 12).map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => handleSelectDeepEntry(entry)}
                            className="w-full px-4 py-2.5 text-left hover:bg-sky-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="px-1.5 py-0.5 text-[10px] font-extrabold text-white rounded-md shrink-0"
                                  style={{ backgroundColor: entry.accentColor }}
                                >
                                  {entry.badge}
                                </span>
                                <p className="text-xs font-extrabold text-slate-950 truncate">
                                  {entry.title}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-600 truncate">
                                {entry.subtitle}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 shrink-0">
                              Aller <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchedApps.length > 0 && (
                    <div>
                      {isSearching && (
                        <div className="px-4 py-2 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between">
                          <span className="text-[11px] font-extrabold text-slate-700">
                            Modules correspondants
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-500 tabular-nums">
                            {matchedApps.length}
                          </span>
                        </div>
                      )}
                      <div className="divide-y divide-slate-100">
                        {matchedApps.map(({ app, matchedHints }) => (
                          <button
                            key={`qs-${app.id}`}
                            type="button"
                            onClick={() => handleSelectQuickApp(app)}
                            className="w-full px-4 py-3 text-left hover:bg-sky-50/70 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                                style={{ backgroundColor: app.accentColor }}
                              >
                                <AppIcon name={app.icon} className="w-4.5 h-4.5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-950 truncate">
                                  {app.title}
                                </p>
                                <p className="text-[11px] text-slate-600 truncate">
                                  {app.subtitle}
                                </p>
                                {isSearching && matchedHints.length > 0 && (
                                  <p className="text-[10px] font-semibold text-sky-700 truncate mt-0.5">
                                    Inclut : {matchedHints.join(' · ')}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 shrink-0">
                              Ouvrir <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Download,
  Pencil,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  getCompactSummaryForApp,
  getLauncherGroupForApp,
} from '../data/appDomains';
import { PRODUCT_FAMILIES, type ProductFamilySpec } from '../data/interactiveProductData';
import type {
  LauncherAppItem,
  PlannerTask,
  SavedDilatationRecord,
  SavedProductStudy,
} from '../types/app';
import logoProAppsImg from '../assets/logo-pro-apps.png?inline';
import logoProInjectionImg from '../assets/logo-pro-injection.png?inline';
import { searchGlobalCatalog, type DeepSearchTarget } from '../utils/globalSearchIndex';
import type { CompanyTabId } from './CompanyAndEnergyView';
import { GammeDetailModal } from './GammeDetailModal';
import { ModuleThumbnail } from './ModuleCardPreview';
import { PWAInstallButton } from './PWAInstallButton';

interface LauncherViewProps {
  apps: LauncherAppItem[];
  recentUsedAppIds?: string[];
  studies: SavedProductStudy[];
  dilatationRecords: SavedDilatationRecord[];
  tasks: PlannerTask[];
  onLaunchApp: (app: LauncherAppItem) => void;
  onDeepNavigate?: (target: DeepSearchTarget) => void;
  onOpenMethodology: () => void;
  onOpenCompany: (tab?: CompanyTabId) => void;
  onOpenNozzleBench: () => void;
  onOpenAddApp: () => void;
  onEditApp: (app: LauncherAppItem) => void;
  onDeleteApp: (id: string) => void;
  onTogglePin: (id: string) => void;
  onCopyStandaloneLink: (app: LauncherAppItem) => void;
  onOpenStudy: (study: SavedProductStudy) => void;
  onSendPlateToDilatation: (lengthMm: number, label: string) => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
  onShareWorkspaceUrl: () => void;
}

function formatShortDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export function LauncherView({
  apps,
  recentUsedAppIds = [],
  studies,
  dilatationRecords,
  tasks,
  onLaunchApp,
  onDeepNavigate,
  onOpenAddApp,
  onEditApp,
  onDeleteApp,
  onOpenStudy,
  onSendPlateToDilatation,
  onExportWorkspace,
  onImportWorkspace,
  onShareWorkspaceUrl,
}: LauncherViewProps) {
  const [search, setSearch] = useState('');
  const [showSecondaryDetails, setShowSecondaryDetails] = useState(false);
  const [selectedGamme, setSelectedGamme] = useState<ProductFamilySpec | null>(null);
  const [injectionLogoError, setInjectionLogoError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isSearching = search.trim().length > 0;

  const globalSearchResult = useMemo(
    () => searchGlobalCatalog(apps, search),
    [apps, search]
  );

  const filteredApps = useMemo(
    () => globalSearchResult.matchedApps.map((m) => m.app),
    [globalSearchResult.matchedApps]
  );

  const matchedDeepEntries = useMemo(() => {
    if (!isSearching) return [];
    return globalSearchResult.matchedDeepEntries;
  }, [globalSearchResult.matchedDeepEntries, isSearching]);

  // 4 recently used apps
  const recentlyUsedApps = useMemo(() => {
    const byId = new Map(apps.map((a) => [a.id, a]));
    const picked: LauncherAppItem[] = [];
    for (const id of recentUsedAppIds) {
      const app = byId.get(id);
      if (app && !picked.some((p) => p.id === app.id)) {
        picked.push(app);
      }
      if (picked.length === 4) break;
    }
    if (picked.length < 4) {
      for (const app of apps) {
        if (!picked.some((p) => p.id === app.id)) {
          picked.push(app);
        }
        if (picked.length === 4) break;
      }
    }
    return picked;
  }, [apps, recentUsedAppIds]);

  // 2 most recently installed apps (newest createdAt)
  const recentlyInstalledApps = useMemo(() => {
    return [...apps]
      .sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''))
      .slice(0, 2);
  }, [apps]);

  // Two domain blocks: Pro Perso & Pro Injection
  const proPersoApps = useMemo(
    () => filteredApps.filter((app) => getLauncherGroupForApp(app) === 'pro_perso'),
    [filteredApps]
  );

  const proInjectionApps = useMemo(
    () => filteredApps.filter((app) => getLauncherGroupForApp(app) === 'pro_injection'),
    [filteredApps]
  );

  const activeTasksCount = tasks.filter((t) => t.status !== 'done').length;

  const renderCompactModuleTile = (app: LauncherAppItem) => {
    const summary = getCompactSummaryForApp(app);
    return (
      <div
        key={app.id}
        className="group relative flex items-center gap-2.5 p-2 bg-white/76 backdrop-blur-[1.5px] border border-white/85 hover:border-sky-700 hover:bg-white/95 rounded-xl transition-colors shadow-2xs"
      >
        <button
          type="button"
          onClick={() => onLaunchApp(app)}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
        >
          <ModuleThumbnail
            app={app}
            className="w-16 h-11 rounded-lg shrink-0 border border-slate-200"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-xs font-extrabold text-slate-950 truncate leading-tight">
              {app.title}
            </h3>
            <p className="text-[11px] font-medium text-slate-600 truncate mt-0.5 leading-tight">
              {summary}
            </p>
          </div>
        </button>

        {!app.isBuiltin && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditApp(app)}
              title="Modifier ce module"
              aria-label={`Modifier ${app.title}`}
              className="p-1 text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 rounded cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteApp(app.id)}
              title="Supprimer ce module"
              aria-label={`Supprimer ${app.title}`}
              className="p-1 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-[1640px] mx-auto px-3 sm:px-5 py-4 space-y-3.5">
      {/* Compact Search + Utility Bar */}
      <section className="bg-white border border-slate-300 rounded-xl p-2.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-sky-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un module, calcul, méthode, matériau ou outil (ex: Taguchi, ΔL, CV, ALPEE...)"
            aria-label="Rechercher dans toute l'application"
            className="w-full h-9.5 pl-9 pr-28 text-xs sm:text-sm font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-700"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums hidden sm:inline">
              {isSearching
                ? `${matchedDeepEntries.length} accès · ${filteredApps.length} mod.`
                : `${apps.length} modules`}
            </span>
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:text-slate-950 bg-slate-200/80 hover:bg-slate-300 rounded cursor-pointer"
              >
                Effacer
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onShareWorkspaceUrl}
            title="Partager le lien mobile à un collègue"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-sky-700" />
            <span>Partager</span>
          </button>
          <button
            type="button"
            onClick={onExportWorkspace}
            title="Exporter mes modules et études (JSON)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exporter</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Importer un fichier workspace JSON"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Importer</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportWorkspace(file);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={onOpenAddApp}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Module perso</span>
          </button>
        </div>
      </section>

      {/* Top Shortcuts Strip: Récemment utilisés (4) + Récemment installés (2) */}
      {!isSearching && (
        <section
          aria-label="Raccourcis récents"
          className="bg-[#102642] border border-[#1E3A5F] rounded-xl p-3 sm:p-3.5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-3.5"
        >
          {/* 4 Recently Used */}
          <div className="lg:col-span-8 space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[11px] font-extrabold text-sky-300 flex items-center gap-1.5 tracking-wide">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                <span>Récemment utilisés</span>
                <span className="font-mono text-sky-200/80 font-semibold">(4)</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {recentlyUsedApps.map((app) => (
                <button
                  key={`recent-used-${app.id}`}
                  type="button"
                  onClick={() => onLaunchApp(app)}
                  className="group flex items-center gap-2 p-1.5 bg-white hover:bg-sky-50 border border-white/90 hover:border-sky-400 rounded-lg transition-colors text-left cursor-pointer min-w-0 shadow-xs"
                >
                  <ModuleThumbnail
                    app={app}
                    className="w-11 h-8.5 rounded-md shrink-0 border border-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold text-slate-950 truncate leading-tight">
                      {app.title}
                    </p>
                    <p className="text-[10px] font-medium text-slate-600 truncate leading-tight">
                      {getCompactSummaryForApp(app)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 2 Recently Installed */}
          <div className="lg:col-span-4 space-y-2 lg:border-l lg:border-white/15 lg:pl-3.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[11px] font-extrabold text-emerald-300 flex items-center gap-1.5 tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Récemment installés</span>
                <span className="font-mono text-emerald-200/80 font-semibold">(2)</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {recentlyInstalledApps.map((app) => (
                <button
                  key={`recent-inst-${app.id}`}
                  type="button"
                  onClick={() => onLaunchApp(app)}
                  className="group flex items-center gap-2 p-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-400 hover:border-emerald-300 rounded-lg transition-colors text-left cursor-pointer min-w-0 shadow-xs"
                >
                  <ModuleThumbnail
                    app={app}
                    className="w-11 h-8.5 rounded-md shrink-0 border border-emerald-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold text-slate-950 truncate leading-tight">
                      {app.title}
                    </p>
                    <p className="text-[10px] font-mono font-bold text-emerald-800 truncate leading-tight">
                      Ajout · {formatShortDate(app.createdAt) || 'Récent'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Deep Search Direct Entries (only shown when typing a query) */}
      {isSearching && matchedDeepEntries.length > 0 && (
        <section className="bg-white border border-sky-300 rounded-xl p-3 space-y-2 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold text-slate-950 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-sky-700" />
              <span>Accès directs dans les modules ({matchedDeepEntries.length})</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              {matchedDeepEntries.length > 6 ? 'Top 6 affichés' : 'Résultats directs'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            {matchedDeepEntries.slice(0, 6).map((entry) => (
              <button
                key={`launcher-deep-${entry.id}`}
                type="button"
                onClick={() => {
                  if (onDeepNavigate) {
                    onDeepNavigate(entry.target);
                  } else {
                    const targetApp = apps.find((a) => a.builtinRoute === entry.target.route);
                    if (targetApp) onLaunchApp(targetApp);
                  }
                }}
                className="text-left p-2.5 bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-500 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-950 truncate">{entry.title}</p>
                  <p className="text-[11px] text-slate-600 truncate">
                    {entry.badge} · {entry.subtitle}
                  </p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-sky-700 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Two Main Blocks: Pro Perso + Pro Injection */}
      {filteredApps.length === 0 && matchedDeepEntries.length === 0 ? (
        <div className="bg-white border border-slate-300 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            Aucun module ne correspond à « {search} ».
          </p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="px-4 py-2 text-xs font-bold text-sky-800 bg-sky-100 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
          >
            Réinitialiser la recherche
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Block 1: Pro Perso */}
          <div className="relative overflow-hidden lg:col-span-5 bg-[#D8EAE4] border border-[#268977]/45 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col gap-3">
            <img
              src={logoProAppsImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none select-none absolute inset-0 m-auto w-[78%] max-w-[380px] max-h-[88%] object-contain opacity-[0.34]"
            />

            <div className="relative z-10 flex flex-col gap-3 flex-1">
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#268977]/30">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white/90 border border-[#268977]/30 p-0.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                    <img
                      src={logoProAppsImg}
                      alt="Logo PRO Apps Pro Perso"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-[10px]"
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-slate-950 tracking-tight flex items-center gap-2">
                      <span>Pro Perso</span>
                      <span className="text-xs font-mono font-bold text-[#1B5E52]">
                        ({proPersoApps.length})
                      </span>
                    </h2>
                    <p className="text-xs font-medium text-slate-800 truncate">
                      CV, compétences, candidatures, planning &amp; méthodes
                    </p>
                  </div>
                </div>
              </div>

              {proPersoApps.length === 0 ? (
                <p className="text-xs text-slate-700 py-4 text-center">
                  Aucun module Pro Perso ne correspond à votre recherche.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                  {proPersoApps.map(renderCompactModuleTile)}
                </div>
              )}
            </div>
          </div>

          {/* Block 2: Pro Injection (Runipsys / HotRunner) */}
          <div className="relative overflow-hidden lg:col-span-7 bg-[#D6E4F2] border border-[#0284C7]/45 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col gap-3">
            {!injectionLogoError && (
              <img
                src={logoProInjectionImg}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setInjectionLogoError(true)}
                className="pointer-events-none select-none absolute inset-0 m-auto w-[90%] max-w-[680px] max-h-[92%] object-contain opacity-[0.38] mix-blend-multiply"
              />
            )}

            <div className="relative z-10 flex flex-col gap-3 flex-1">
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pb-2.5 border-b border-[#0284C7]/30">
                <div className="flex items-center gap-3 min-w-0">
                  {!injectionLogoError ? (
                    <div className="bg-white/85 border border-[#0284C7]/25 rounded-xl px-2 py-1 shrink-0 shadow-2xs">
                      <img
                        src={logoProInjectionImg}
                        alt="Logo expertise industrielle Pro Injection"
                        referrerPolicy="no-referrer"
                        onError={() => setInjectionLogoError(true)}
                        className="h-11 sm:h-12 w-auto object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-sky-900 text-white flex items-center justify-center shrink-0 font-extrabold text-xs">
                      INJ
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-slate-950 tracking-tight flex items-center gap-2">
                      <span>Pro Injection</span>
                      <span className="text-xs font-mono font-bold text-[#075985]">
                        ({proInjectionApps.length})
                      </span>
                    </h2>
                    <p className="text-xs font-medium text-slate-800 truncate">
                      Runipsys · HotRunner : buses, RDM, 3D, chauffe &amp; usine
                    </p>
                  </div>
                </div>
              </div>

              {proInjectionApps.length === 0 ? (
                <p className="text-xs text-slate-700 py-4 text-center">
                  Aucun module Pro Injection ne correspond à votre recherche.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                  {proInjectionApps.map(renderCompactModuleTile)}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Expandable Secondary Details: HotRunner Gammes, Saved Studies & Planner Milestones */}
      <section className="bg-white/90 border border-slate-300 rounded-xl overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setShowSecondaryDetails((prev) => !prev)}
          className="w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-800">
            <span>Gammes HotRunner ({PRODUCT_FAMILIES.length})</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Études sauvées ({studies.length})</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Calculs ΔL ({dilatationRecords.length})</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Jalons actifs ({activeTasksCount})</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-800">
            <span>{showSecondaryDetails ? 'Masquer les fiches' : 'Afficher fiches & activité'}</span>
            {showSecondaryDetails ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>
        </button>

        {showSecondaryDetails && (
          <div className="p-4 border-t border-slate-200 space-y-5 bg-white">
            {/* HotRunner Product Families */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-slate-950">
                  Fiches techniques Gammes HotRunner · Plaques, épaisseurs &amp; options
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedGamme(PRODUCT_FAMILIES[0])}
                  className="text-xs font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
                >
                  Comparer les encombrements →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
                {PRODUCT_FAMILIES.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => setSelectedGamme(prod)}
                    className="group bg-white border border-slate-300 hover:border-sky-600 rounded-xl overflow-hidden text-left transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-1 w-full" style={{ backgroundColor: prod.accentColor }} />
                      <div className="h-20 bg-[#07111F] overflow-hidden border-b border-slate-200">
                        <img
                          src={prod.realisticImageUrl}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                    </div>
                    <div className="px-2.5 py-2 space-y-0.5">
                      <p className="text-xs font-extrabold text-slate-950 truncate">{prod.name}</p>
                      <p className="text-[11px] font-bold text-sky-800 truncate font-mono tabular-nums">
                        {prod.plateSummary}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Studies & Tasks */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-200">
              <div className="lg:col-span-7 space-y-2">
                <h3 className="text-xs font-extrabold text-slate-950">
                  Dernières études Interactive Product ({studies.length})
                </h3>
                {studies.length === 0 ? (
                  <p className="text-xs text-slate-600">Aucune étude enregistrée.</p>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                          <th className="py-2 px-3">Projet</th>
                          <th className="py-2 px-2">Résine</th>
                          <th className="py-2 px-2 text-right">Vol/pt</th>
                          <th className="py-2 px-2 text-center">Buse</th>
                          <th className="py-2 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {studies.slice(0, 4).map((st) => (
                          <tr key={st.id} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-bold text-slate-950 truncate max-w-[200px]">
                              {st.projectName}
                            </td>
                            <td className="py-2 px-2 text-slate-700">
                              {st.material} · {st.tipFamily}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">
                              {st.unitVolume.toFixed(1)} cm³
                            </td>
                            <td className="py-2 px-2 text-center font-mono font-bold text-sky-800">
                              {st.nozzleLetter} (Cl.{st.nozzleClass})
                            </td>
                            <td className="py-2 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => onOpenStudy(st)}
                                className="font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
                              >
                                Charger
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-2">
                <h3 className="text-xs font-extrabold text-slate-950">
                  Jalons Planificateur à venir ({activeTasksCount})
                </h3>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {tasks
                    .filter((t) => t.status !== 'done')
                    .slice(0, 3)
                    .map((task) => (
                      <div key={task.id} className="p-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 truncate">
                            {task.phase} · {task.clientOrProject}
                          </p>
                          <p className="text-xs font-bold text-slate-950 truncate">{task.title}</p>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-slate-700 shrink-0 tabular-nums">
                          {task.dueDate}
                        </span>
                      </div>
                    ))}
                  {activeTasksCount === 0 && (
                    <p className="p-3 text-xs text-slate-600">
                      Toutes les tâches planifiées sont terminées.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <GammeDetailModal
        family={selectedGamme}
        onClose={() => setSelectedGamme(null)}
        onOpenInteractiveProduct={() => {
          const ip = apps.find((a) => a.builtinRoute === 'interactive-product');
          if (ip) onLaunchApp(ip);
        }}
        onSendPlateToDilatation={onSendPlateToDilatation}
      />
    </div>
  );
}

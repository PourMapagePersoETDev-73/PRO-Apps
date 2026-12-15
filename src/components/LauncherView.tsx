import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  Link2,
  Pencil,
  Pin,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { buildAppUrl } from '../App';
import { APP_POLE_GROUPS, getPoleForRoute, type AppPoleId } from '../data/appDomains';
import { PRODUCT_FAMILIES, type ProductFamilySpec } from '../data/interactiveProductData';
import type {
  LauncherAppItem,
  PlannerTask,
  SavedDilatationRecord,
  SavedProductStudy,
} from '../types/app';
import { searchGlobalCatalog, type DeepSearchTarget } from '../utils/globalSearchIndex';
import { AppIcon } from './AppIcon';
import type { CompanyTabId } from './CompanyAndEnergyView';
import { GammeDetailModal } from './GammeDetailModal';
import { HotRunnerLogo } from './HotRunnerLogo';
import { ModuleCardPreview } from './ModuleCardPreview';
import { PWAInstallButton } from './PWAInstallButton';

interface LauncherViewProps {
  apps: LauncherAppItem[];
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

type PoleFilter = 'all' | AppPoleId | 'custom';

export function LauncherView({
  apps,
  studies,
  dilatationRecords,
  tasks,
  onLaunchApp,
  onDeepNavigate,
  onOpenMethodology,
  onOpenCompany,
  onOpenNozzleBench,
  onOpenAddApp,
  onEditApp,
  onDeleteApp,
  onTogglePin,
  onCopyStandaloneLink,
  onOpenStudy,
  onSendPlateToDilatation,
  onExportWorkspace,
  onImportWorkspace,
  onShareWorkspaceUrl,
}: LauncherViewProps) {
  const [search, setSearch] = useState('');
  const [poleFilter, setPoleFilter] = useState<PoleFilter>('all');
  const [collapsedPoles, setCollapsedPoles] = useState<Record<string, boolean>>({});
  const [heroProdIdx, setHeroProdIdx] = useState(0);
  const [selectedGamme, setSelectedGamme] = useState<ProductFamilySpec | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const catalogRef = useRef<HTMLElement>(null);
  const activeHeroProduct = PRODUCT_FAMILIES[heroProdIdx] ?? PRODUCT_FAMILIES[0];
  const isSearching = search.trim().length > 0;

  const globalSearchResult = useMemo(
    () => searchGlobalCatalog(apps, search),
    [apps, search]
  );

  const filteredMatches = useMemo(() => {
    const byPole = globalSearchResult.matchedApps.filter(({ app }) => {
      const appPole = app.isBuiltin ? getPoleForRoute(app.builtinRoute) : 'custom';
      return poleFilter === 'all' || appPole === poleFilter;
    });
    if (!isSearching) {
      return [...byPole].sort(
        (a, b) => Number(Boolean(b.app.pinned)) - Number(Boolean(a.app.pinned))
      );
    }
    return byPole;
  }, [globalSearchResult.matchedApps, poleFilter, isSearching]);

  const filteredApps = useMemo(
    () => filteredMatches.map((m) => m.app),
    [filteredMatches]
  );

  const hintsByAppId = useMemo(
    () => new Map(filteredMatches.map((m) => [m.app.id, m.matchedHints])),
    [filteredMatches]
  );

  const matchedDeepEntries = useMemo(() => {
    if (!isSearching) return [];
    if (poleFilter === 'all') return globalSearchResult.matchedDeepEntries;
    if (poleFilter === 'custom') return [];
    return globalSearchResult.matchedDeepEntries.filter(
      (e) => getPoleForRoute(e.target.route) === poleFilter
    );
  }, [globalSearchResult.matchedDeepEntries, isSearching, poleFilter]);

  const customApps = useMemo(
    () => filteredApps.filter((a) => !a.isBuiltin),
    [filteredApps]
  );

  const activeTasksCount = tasks.filter((t) => t.status !== 'done').length;

  const jumpToPole = (pole: PoleFilter) => {
    setPoleFilter(pole);
    setCollapsedPoles((prev) => ({ ...prev, [pole]: false }));
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const togglePoleCollapse = (poleId: string) => {
    setCollapsedPoles((prev) => ({ ...prev, [poleId]: !prev[poleId] }));
  };

  const renderAppCard = (app: LauncherAppItem) => (
    <article
      key={app.id}
      className="group bg-white border border-slate-300 hover:border-sky-600 rounded-xl overflow-hidden flex flex-col justify-between transition-colors shadow-xs"
    >
      <div>
        <div className="h-1 w-full" style={{ backgroundColor: app.accentColor }} />
        <ModuleCardPreview app={app} />
        <div className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                style={{ backgroundColor: app.accentColor }}
              >
                <AppIcon name={app.icon} className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-950 leading-snug truncate">
                  {app.title}
                </h3>
                <p
                  className="text-[11px] font-bold truncate"
                  style={{ color: app.accentColor }}
                >
                  {app.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onTogglePin(app.id)}
                title={app.pinned ? 'Désépingler' : 'Épingler en haut'}
                aria-label={app.pinned ? 'Désépingler' : 'Épingler'}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  app.pinned
                    ? 'text-sky-700 bg-sky-100'
                    : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>

              {!app.isBuiltin && (
                <>
                  <button
                    type="button"
                    onClick={() => onEditApp(app)}
                    title="Modifier l’app"
                    aria-label="Modifier"
                    className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteApp(app.id)}
                    title="Supprimer l’app"
                    aria-label="Supprimer"
                    className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
            {app.description}
          </p>
          {isSearching && (hintsByAppId.get(app.id)?.length ?? 0) > 0 && (
            <p className="text-[11px] font-semibold text-sky-800 bg-sky-50 border border-sky-200/80 rounded-md px-2 py-1 truncate">
              Inclut : {hintsByAppId.get(app.id)!.join(' · ')}
            </p>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-5 py-3 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onLaunchApp(app)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Ouvrir</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onCopyStandaloneLink(app)}
            title="Copier le lien autonome"
            aria-label="Copier le lien autonome"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>
          <a
            href={buildAppUrl(app, true)}
            target="_blank"
            rel="noopener noreferrer"
            title="Ouvrir en autonome dans un nouvel onglet"
            aria-label="Ouvrir en autonome"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-200/70 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <span>Autonome</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </article>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-8">
      {/* High-Contrast Hero Banner */}
      <section className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-sky-400">
              Suite d’ingénierie plasturgie V1.4 · 4 Pôles Métiers structurés
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
              Poste de pilotage PRO Apps
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              Accédez en un clic à vos 4 pôles : Conception &amp; Bancs, Calculs RDM, Méthodologie &amp;
              Flux, et Usine 4.0 / Rentabilité.
            </p>

            {/* Primary Flagship Shortcuts + Clean Pole Jumps */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onOpenMethodology}
                className="px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Méthodologie &amp; Flux (Nouveau) →
              </button>
              <button
                type="button"
                onClick={onOpenNozzleBench}
                className="px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Banc Chauffe Buse →
              </button>
              <button
                type="button"
                onClick={() => onOpenCompany('energy')}
                className="px-3.5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Élec vs Hydraulique (−79 %) →
              </button>
            </div>

            {/* 4 Clean Domain Pole Jumps */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {APP_POLE_GROUPS.map((pole) => (
                <button
                  key={`hero-pole-${pole.id}`}
                  type="button"
                  onClick={() => jumpToPole(pole.id)}
                  className="px-3 py-2 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-sky-500 rounded-lg text-left transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-extrabold text-white truncate">
                    {pole.shortNavLabel}
                  </p>
                  <p className="text-[10px] font-mono text-sky-300 tabular-nums">
                    {pole.routes.length} modules ↓
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-700/80">
            <div>
              <p className="text-xs font-medium text-slate-300">Modules</p>
              <p className="text-2xl font-extrabold text-white font-mono tabular-nums mt-0.5">
                {apps.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300">Études sauvées</p>
              <p className="text-2xl font-extrabold text-sky-400 font-mono tabular-nums mt-0.5">
                {studies.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300">Calculs ΔL / Ø</p>
              <p className="text-2xl font-extrabold text-amber-400 font-mono tabular-nums mt-0.5">
                {dilatationRecords.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300">Jalons actifs</p>
              <p className="text-2xl font-extrabold text-emerald-400 font-mono tabular-nums mt-0.5">
                {activeTasksCount}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#07111F] text-white border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col justify-between">
          <div className="relative flex-1 min-h-[215px] overflow-hidden bg-[#07111F]">
            <img
              src={activeHeroProduct.realisticImageUrl}
              alt={`Système chaud HotRunner ${activeHeroProduct.name}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-[#07111F]/20 to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B192C]/65 via-transparent to-transparent pointer-events-none" />

            <div className="absolute top-3 right-3 bg-white/95 rounded-lg px-2.5 py-1 border border-slate-300 shadow-xs">
              <HotRunnerLogo size="md" />
            </div>

            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-sky-400">
                  Système HotRunner · {activeHeroProduct.plateSummary}
                </p>
                <p className="text-sm font-extrabold text-white truncate">
                  {activeHeroProduct.name} ·{' '}
                  <span className="font-semibold text-slate-200">{activeHeroProduct.tagline}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGamme(activeHeroProduct)}
                className="px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 bg-white hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Plaques &amp; options →
              </button>
            </div>
          </div>

          <div className="px-3 py-2.5 bg-[#0B192C] border-t border-slate-800 flex items-center gap-1 overflow-x-auto">
            {PRODUCT_FAMILIES.map((prod, idx) => {
              const isSelected = idx === heroProdIdx;
              const shortLabel =
                prod.name === 'LATERAL NOZZLE'
                  ? 'LATERAL'
                  : prod.name === 'BI-MATERIAL'
                  ? 'BI-MAT'
                  : prod.name;
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => setHeroProdIdx(idx)}
                  className={`flex-1 px-2 py-1.5 text-[11px] font-extrabold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Organized Module Catalog by Domain Poles */}
      <section ref={catalogRef} className="space-y-4 scroll-mt-20">
        {/* Prominent Search Bar + Quick Actions */}
        <div className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 text-sky-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher partout (Taguchi, AMDEC, Bête à cornes, Cpk, W/kg, frettage, 1.2344, Super NTJ...)"
              aria-label="Rechercher dans toute l'application"
              className="w-full h-11 pl-10 pr-36 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-700"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums hidden sm:inline">
                {isSearching
                  ? `${matchedDeepEntries.length} accès · ${filteredApps.length} mod.`
                  : `${filteredApps.length} / ${apps.length} modules`}
              </span>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-slate-950 bg-slate-200/80 hover:bg-slate-300 rounded-md cursor-pointer"
                >
                  Effacer
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={onShareWorkspaceUrl}
              title="Partager le lien mobile à un collègue"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-sky-700" />
              <span>Partager</span>
            </button>

            <button
              type="button"
              onClick={onExportWorkspace}
              title="Exporter mes modules et études (JSON)"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exporter</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Importer un fichier workspace JSON"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          </div>
        </div>

        {/* Pole Filter Tabs */}
        <div className="flex items-center gap-1 p-1.5 bg-slate-300/75 border border-slate-300 rounded-xl overflow-x-auto">
          {(
            [
              { id: 'all', label: `Tous les pôles (${apps.length})` },
              ...APP_POLE_GROUPS.map((p) => ({ id: p.id, label: p.shortNavLabel })),
              { id: 'custom', label: 'Mes ajouts' },
            ] as { id: PoleFilter; label: string }[]
          ).map((tab) => {
            const active = poleFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPoleFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B192C] text-white shadow-xs'
                    : 'text-slate-800 hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Direct Deep-Search Matches inside Modules (Concepts, Tabs, Scenarios, Materials, Machines) */}
        {isSearching && matchedDeepEntries.length > 0 && (
          <div className="bg-white border border-sky-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-700" />
                <span>Accès directs dans les modules ({matchedDeepEntries.length})</span>
              </h2>
              <span className="text-[11px] font-mono font-semibold text-slate-500">
                {matchedDeepEntries.length > 9
                  ? `Top 9 affichés sur ${matchedDeepEntries.length}`
                  : 'Concepts, scénarios, onglets & matériaux'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {matchedDeepEntries.slice(0, 9).map((entry) => (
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
                  className="text-left p-3.5 bg-slate-50/80 hover:bg-sky-50 border border-slate-200 hover:border-sky-500 rounded-xl transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-1.5 py-0.5 text-[10px] font-extrabold text-white rounded-md shrink-0"
                        style={{ backgroundColor: entry.accentColor }}
                      >
                        {entry.badge}
                      </span>
                      <span className="text-[11px] font-bold text-sky-700 inline-flex items-center gap-0.5 shrink-0">
                        Accéder <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                    <p className="text-xs font-extrabold text-slate-950 line-clamp-1">
                      {entry.title}
                    </p>
                    <p className="text-[11px] text-slate-600 line-clamp-2">{entry.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Grouped Domain Sections */}
        {filteredApps.length === 0 && matchedDeepEntries.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-xl p-12 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              Aucun module, concept, matériau ou onglet ne correspond à « {search} ».
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPoleFilter('all');
              }}
              className="px-4 py-2 text-xs font-bold text-sky-800 bg-sky-100 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {APP_POLE_GROUPS.map((pole) => {
              const poleApps = filteredApps.filter(
                (a) => a.isBuiltin && getPoleForRoute(a.builtinRoute) === pole.id
              );
              if (poleApps.length === 0) return null;
              const isCollapsed = Boolean(collapsedPoles[pole.id]) && poleFilter === 'all' && !search;

              return (
                <div
                  key={`sec-${pole.id}`}
                  className="bg-white/75 border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => togglePoleCollapse(pole.id)}
                      className="flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: pole.accentColor }}
                      />
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
                          <span>{pole.title}</span>
                          <span className="text-xs font-mono font-bold text-slate-500">
                            ({poleApps.length})
                          </span>
                        </h2>
                        <p className="text-xs text-slate-600">{pole.description}</p>
                      </div>
                    </button>

                    {poleFilter === 'all' && !search && (
                      <button
                        type="button"
                        onClick={() => togglePoleCollapse(pole.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 rounded-md cursor-pointer"
                      >
                        <span>{isCollapsed ? 'Déplier' : 'Réduire'}</span>
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {!isCollapsed && (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {poleApps.map(renderAppCard)}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Custom Apps & Create New App Section */}
            {(poleFilter === 'all' || poleFilter === 'custom') && (
              <div className="bg-white/75 border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-950">
                      Mes ajouts &amp; Calculateurs sur mesure ({customApps.length})
                    </h2>
                    <p className="text-xs text-slate-600">
                      Vos propres formules paramétriques ou raccourcis web enregistrés localement
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {customApps.map(renderAppCard)}

                  <button
                    type="button"
                    onClick={onOpenAddApp}
                    className="border-2 border-dashed border-slate-400 hover:border-sky-600 bg-white/80 hover:bg-sky-50/60 rounded-xl p-5 flex flex-col items-center justify-center text-center gap-2.5 min-h-[168px] transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#0B192C] text-white flex items-center justify-center">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5 max-w-[240px]">
                      <p className="text-xs font-extrabold text-slate-950">
                        Ajouter un nouveau module
                      </p>
                      <p className="text-[11px] font-medium text-slate-600">
                        Calculateur paramétrique ou outil web
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Fiches Techniques Gammes : Plaques, Épaisseurs & Options d'intégration */}
      <section className="space-y-3 pt-2 border-t border-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950">
              Fiches techniques Gammes HotRunner · Plaques, épaisseurs &amp; options
            </h2>
            <p className="text-xs font-medium text-slate-600">
              Cliquez sur une gamme pour consulter les hauteurs de plaques, bloc chaud, vérins, entraxes et options.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedGamme(PRODUCT_FAMILIES[0])}
            className="text-xs font-bold text-sky-800 hover:text-sky-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Comparer les encombrements →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {PRODUCT_FAMILIES.map((prod) => (
            <button
              key={prod.id}
              type="button"
              onClick={() => setSelectedGamme(prod)}
              className="group bg-white border border-slate-300 hover:border-sky-600 rounded-xl overflow-hidden text-left transition-all cursor-pointer shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="h-1 w-full" style={{ backgroundColor: prod.accentColor }} />
                <div className="h-28 bg-[#07111F] overflow-hidden relative border-b border-slate-200">
                  <img
                    src={prod.realisticImageUrl}
                    alt={prod.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
              </div>
              <div className="px-3 py-2.5 space-y-1">
                <p className="text-xs font-extrabold text-slate-950">{prod.name}</p>
                <p className="text-[11px] font-bold text-sky-800 truncate font-mono tabular-nums">
                  {prod.plateSummary}
                </p>
                <p className="text-[11px] font-medium text-slate-600 truncate">
                  Voir plaques &amp; options →
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Studies & Engineering Activity */}
      <section className="pt-4 border-t border-slate-300 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-950">
              Dernières études Interactive Product
            </h2>
            <span className="text-xs font-semibold text-slate-700">
              {studies.length} enregistrée{studies.length > 1 ? 's' : ''}
            </span>
          </div>

          {studies.length === 0 ? (
            <div className="bg-white border border-slate-300 rounded-xl p-6 text-xs text-slate-700">
              Aucune étude sauvegardée pour l’instant. Lancez Interactive Product pour en créer une.
            </div>
          ) : (
            <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-300 text-[11px] font-bold text-slate-700 bg-slate-100">
                      <th className="py-2.5 px-4">Projet</th>
                      <th className="py-2.5 px-3">Résine</th>
                      <th className="py-2.5 px-3 text-right">Vol/pt</th>
                      <th className="py-2.5 px-3 text-center">Buse</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {studies.slice(0, 5).map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-950 max-w-[220px] truncate">
                          {st.projectName}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {st.material} · {st.tipFamily}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {st.unitVolume.toFixed(1)} cm³
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-extrabold text-sky-800">
                          {st.nozzleLetter} (Cl.{st.nozzleClass})
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenStudy(st)}
                            className="text-xs font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
                          >
                            Charger
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-950">
              Jalons Planificateur à venir
            </h2>
            <span className="text-xs font-semibold text-slate-700">
              {activeTasksCount} active{activeTasksCount > 1 ? 's' : ''}
            </span>
          </div>

          <div className="bg-white border border-slate-300 rounded-xl divide-y divide-slate-200 shadow-xs">
            {tasks
              .filter((t) => t.status !== 'done')
              .slice(0, 4)
              .map((task) => (
                <div key={task.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-600">
                      {task.phase} · {task.clientOrProject}
                    </p>
                    <p className="text-sm font-bold text-slate-950 truncate">{task.title}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-semibold tabular-nums text-slate-800">
                      {task.dueDate}
                    </p>
                    <p
                      className={`text-[11px] font-bold mt-0.5 ${
                        task.priority === 'high'
                          ? 'text-red-700'
                          : task.priority === 'normal'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {task.priority === 'high'
                        ? 'Priorité haute'
                        : task.priority === 'normal'
                        ? 'Normale'
                        : 'Basse'}
                    </p>
                  </div>
                </div>
              ))}
            {activeTasksCount === 0 && (
              <div className="p-6 text-xs text-slate-700">
                Toutes les tâches planifiées sont terminées.
              </div>
            )}
          </div>
        </div>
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

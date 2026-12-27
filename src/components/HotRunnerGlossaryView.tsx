import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Crosshair,
  Eye,
  EyeOff,
  Layers,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import {
  EXPLODED_VIEWS,
  GLOSSARY_CATEGORIES,
  HOTRUNNER_GLOSSARY_TERMS,
  MACHINE_FILTER_OPTIONS,
  MODULFLOW_ZONE_META,
  WORKSHOP_MACHINE_MAP,
  type ExplodedViewId,
  type GlossaryCategory,
  type GlossaryTerm,
  type ModulflowZone,
} from '../data/hotrunnerGlossaryData';

type GlossaryTab = 'visual' | 'lexique' | 'machines';

interface HotRunnerGlossaryViewProps {
  onOpenRanges?: () => void;
  onOpenInteractiveProduct?: () => void;
  onOpenCompanyMachines?: () => void;
}

const HOTSPOT_COLOR_CLASS: Record<
  'amber' | 'sky' | 'emerald' | 'slate',
  { idle: string; active: string; ring: string }
> = {
  amber: {
    idle: 'bg-[#0B192C]/90 text-amber-300 border-amber-400/90 hover:bg-amber-500 hover:text-slate-950',
    active: 'bg-amber-500 text-slate-950 border-white',
    ring: 'ring-4 ring-amber-400/40',
  },
  sky: {
    idle: 'bg-[#0B192C]/90 text-sky-300 border-sky-400/90 hover:bg-sky-500 hover:text-white',
    active: 'bg-sky-500 text-white border-white',
    ring: 'ring-4 ring-sky-400/40',
  },
  emerald: {
    idle: 'bg-[#0B192C]/90 text-emerald-300 border-emerald-400/90 hover:bg-emerald-500 hover:text-slate-950',
    active: 'bg-emerald-500 text-slate-950 border-white',
    ring: 'ring-4 ring-emerald-400/40',
  },
  slate: {
    idle: 'bg-[#0B192C]/90 text-slate-100 border-slate-300/90 hover:bg-white hover:text-slate-950',
    active: 'bg-white text-slate-950 border-slate-900',
    ring: 'ring-4 ring-white/35',
  },
};

export function HotRunnerGlossaryView({
  onOpenRanges,
  onOpenInteractiveProduct,
  onOpenCompanyMachines,
}: HotRunnerGlossaryViewProps) {
  const [tab, setTab] = useState<GlossaryTab>('visual');
  const [viewId, setViewId] = useState<ExplodedViewId>('modulflow');
  const [selectedTermId, setSelectedTermId] = useState<string>('di');
  const [showPins, setShowPins] = useState<boolean>(true);
  const [query, setQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<GlossaryCategory | 'Toutes'>('Toutes');
  const [zoneFilter, setZoneFilter] = useState<ModulflowZone | 'Toutes'>('Toutes');
  const [machineFilter, setMachineFilter] = useState<string>('Toutes');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const termById = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    for (const term of HOTRUNNER_GLOSSARY_TERMS) {
      map.set(term.id, term);
    }
    return map;
  }, []);

  const currentView = EXPLODED_VIEWS[viewId];

  const selectedTerm: GlossaryTerm =
    termById.get(selectedTermId) ?? HOTRUNNER_GLOSSARY_TERMS[0];

  const termViewsMap = useMemo(() => {
    const map = new Map<string, ExplodedViewId[]>();
    (Object.keys(EXPLODED_VIEWS) as ExplodedViewId[]).forEach((vid) => {
      for (const spot of EXPLODED_VIEWS[vid].hotspots) {
        const list = map.get(spot.termId) ?? [];
        if (!list.includes(vid)) list.push(vid);
        map.set(spot.termId, list);
      }
    });
    return map;
  }, []);

  const filteredTerms = useMemo(() => {
    const norm = query
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return HOTRUNNER_GLOSSARY_TERMS.filter((t) => {
      if (categoryFilter !== 'Toutes' && t.category !== categoryFilter) return false;
      if (zoneFilter !== 'Toutes' && t.modulflowZone !== zoneFilter) return false;
      if (machineFilter !== 'Toutes' && !t.machineGroup.includes(machineFilter)) return false;
      if (!norm) return true;
      const hay = [
        t.code,
        t.name,
        t.englishName,
        t.category,
        t.role,
        t.materials,
        t.workshopNote,
        ...t.machines,
      ]
        .join(' ')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(norm);
    });
  }, [query, categoryFilter, zoneFilter, machineFilter]);

  const handleSelectView = (nextView: ExplodedViewId) => {
    setViewId(nextView);
    const hasCurrent = EXPLODED_VIEWS[nextView].hotspots.some((s) => s.termId === selectedTermId);
    if (!hasCurrent) {
      const firstSpot = EXPLODED_VIEWS[nextView].hotspots[0];
      if (firstSpot) setSelectedTermId(firstSpot.termId);
    }
  };

  const handleLocateTermOnView = (termId: string, preferredView?: ExplodedViewId) => {
    const views = termViewsMap.get(termId) ?? [];
    const targetView =
      (preferredView && views.includes(preferredView) ? preferredView : views[0]) ?? 'standard';
    setViewId(targetView);
    setSelectedTermId(termId);
    setShowPins(true);
    setTab('visual');
  };

  const selectedTermZone = MODULFLOW_ZONE_META[selectedTerm.modulflowZone];
  const selectedTermViews = termViewsMap.get(selectedTerm.id) ?? [];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Band */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-300/80">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-semibold text-sky-800 tracking-wide">
            Pro Injection · Référentiel technique bloc chaud
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B192C] tracking-tight text-balance">
            Lexique bloc chaud, machines d’usinage et vues éclatées
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Retrouvez tous les codes métier (DI, CB, RB, EM, PT, VR, RH, GC…), le rôle de chaque pièce, la machine utilisée à Méry et la localisation exacte sur les vrais modèles <strong>Modulflow</strong> et <strong>Optimax (goulotte)</strong> issus de Gammes HotRunner.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenRanges && (
            <button
              type="button"
              onClick={onOpenRanges}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Gammes HotRunner
            </button>
          )}
          {onOpenInteractiveProduct && (
            <button
              type="button"
              onClick={onOpenInteractiveProduct}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B192C] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sélecteur de buses
            </button>
          )}
        </div>
      </header>

      {/* Primary View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Modes du module Lexique Bloc Chaud"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/80 rounded-xl"
        >
          {(
            [
              { id: 'visual', label: 'Éclatés & Coupes réalistes', icon: Layers },
              {
                id: 'lexique',
                label: `Lexique complet (${HOTRUNNER_GLOSSARY_TERMS.length})`,
                icon: BookOpen,
              },
              { id: 'machines', label: 'Machines Méry → Pièces', icon: Wrench },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0B192C] shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-600 tabular-nums">
          {HOTRUNNER_GLOSSARY_TERMS.length} composants et concepts · 4 vues réalistes · 6 cellules CNC
        </p>
      </div>

      {/* TAB 1: ÉCLATÉS & COUPES RÉALISTES */}
      {tab === 'visual' && (
        <div className="space-y-4">
          {/* Sub-view selector bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['modulflow', 'optimax', 'cutaway', 'standard'] as ExplodedViewId[]).map((vid) => {
                const spec = EXPLODED_VIEWS[vid];
                const active = viewId === vid;
                return (
                  <button
                    key={vid}
                    type="button"
                    onClick={() => handleSelectView(vid)}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B192C] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {spec.shortTitle}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowPins((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPins ? 'Masquer les repères' : 'Afficher les repères'}</span>
            </button>
          </div>

          {/* 2-Zone Interactive Stage */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left: Realistic Exploded Stage (8 cols) */}
            <div className="xl:col-span-8 flex flex-col bg-[#0B1522] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 border-b border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                    {currentView.title}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                    {currentView.subtitle}
                  </p>
                </div>
              </div>

              {/* Explicit Zone Architectural Strip (Modulflow dual-face / Optimax goulotte) */}
              {currentView.zoneHeaders && (
                <div
                  className={`grid ${
                    currentView.zoneHeaders.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  } border-b border-slate-800 text-[11px] bg-[#0F1E31]`}
                >
                  {currentView.zoneHeaders.map((zh) => {
                    const textTone =
                      zh.tone === 'amber'
                        ? 'text-amber-300'
                        : zh.tone === 'sky'
                        ? 'text-sky-300'
                        : 'text-slate-200';
                    return (
                      <div
                        key={zh.title}
                        className="px-3 py-2 text-center border-r last:border-r-0 border-slate-800"
                      >
                        <p className={`font-bold leading-tight ${textTone}`}>{zh.title}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                          {zh.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Image Viewport with Interactive Hotspots */}
              <div className={`relative w-full ${currentView.aspectClass} bg-[#0B1522] overflow-hidden`}>
                {!failedImages[currentView.id] ? (
                  <img
                    src={currentView.imageUrl}
                    alt={currentView.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [currentView.id]: true }))
                    }
                    className="w-full h-full object-contain select-none"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-slate-300 gap-2">
                    <Layers className="w-8 h-8 text-slate-500" />
                    <p className="text-sm font-semibold">{currentView.title}</p>
                  </div>
                )}

                {/* Subtle center dividing guide line between Modulflow's two faces */}
                {viewId === 'modulflow' && showPins && (
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute inset-y-0 left-1/2 border-l border-dashed border-sky-400/45 pointer-events-none"
                  />
                )}

                {/* Clickable Hotspot Markers */}
                {showPins &&
                  currentView.hotspots.map((spot) => {
                    const isActive = selectedTermId === spot.termId;
                    const palette = HOTSPOT_COLOR_CLASS[spot.accent];
                    const term = termById.get(spot.termId);
                    return (
                      <button
                        key={`${viewId}-${spot.termId}`}
                        type="button"
                        onClick={() => setSelectedTermId(spot.termId)}
                        title={term ? `${term.code} · ${term.name}` : spot.label}
                        aria-label={term ? `Sélectionner ${term.code} — ${term.name}` : spot.label}
                        style={{
                          left: `${spot.xPct}%`,
                          top: `${spot.yPct}%`,
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 min-w-[30px] rounded-md border text-[11px] font-mono font-extrabold shadow-lg transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                          isActive
                            ? `${palette.active} ${palette.ring} scale-115 z-20`
                            : `${palette.idle} hover:scale-110 z-10`
                        }`}
                      >
                        {spot.label}
                      </button>
                    );
                  })}
              </div>

              {/* Quick clickable hotspot bar + engineering note */}
              <div className="px-4 py-3 bg-[#0E1A2B] border-t border-slate-800 space-y-2.5 mt-auto">
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentView.hotspots.map((spot) => {
                    const term = termById.get(spot.termId);
                    const isActive = selectedTermId === spot.termId;
                    return (
                      <button
                        key={`leg-${viewId}-${spot.termId}`}
                        type="button"
                        onClick={() => setSelectedTermId(spot.termId)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {spot.label}
                        {term && (
                          <span className="font-sans font-normal opacity-85 ml-1 hidden sm:inline">
                            {term.name.split('(')[0].trim()}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {currentView.legendNote}
                </p>
              </div>
            </div>

            {/* Right: Synchronized Component Detail Inspector (4 cols) */}
            <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xs">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      {selectedTerm.category} · {selectedTermZone.shortLabel}
                    </p>
                    <h3 className="text-xl font-extrabold text-[#0B192C] leading-tight">
                      {selectedTerm.name}
                    </h3>
                    <p className="text-xs text-slate-500 italic">
                      EN : {selectedTerm.englishName}
                    </p>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#0B192C] text-amber-300 font-mono text-lg font-extrabold shrink-0 tabular-nums">
                    {selectedTerm.code}
                  </div>
                </div>

                {/* Modulflow Side indicator */}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900">Positionnement Modulflow</p>
                  <p className={`text-sm font-semibold ${selectedTermZone.colorClass}`}>
                    {selectedTermZone.label}
                  </p>
                </div>

                {/* Role */}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900">Rôle &amp; fonction</p>
                  <p className="text-sm text-slate-700 leading-relaxed">{selectedTerm.role}</p>
                </div>

                {/* Machining */}
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-900">
                    Machine(s) d’usinage / provenance (Méry)
                  </p>
                  <ul className="space-y-1 text-sm text-slate-700">
                    {selectedTerm.machines.map((m) => (
                      <li key={m} className="leading-snug">
                        • {m}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Materials */}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900">Matières typiques</p>
                  <p className="text-xs text-slate-700 font-mono leading-relaxed">
                    {selectedTerm.materials}
                  </p>
                </div>

                {/* Workshop Note */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p className="text-xs font-bold text-[#0B192C]">Repère atelier &amp; conception</p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {selectedTerm.workshopNote}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                {selectedTermViews
                  .filter((v) => v !== viewId)
                  .map((otherVid) => (
                    <button
                      key={`jump-${otherVid}`}
                      type="button"
                      onClick={() => handleSelectView(otherVid)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Voir sur {EXPLODED_VIEWS[otherVid].shortTitle}</span>
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => {
                    setQuery(selectedTerm.code);
                    setCategoryFilter('Toutes');
                    setZoneFilter('Toutes');
                    setMachineFilter('Toutes');
                    setTab('lexique');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Fiche lexique</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: LEXIQUE COMPLET */}
      {tab === 'lexique' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un code (DI, CB, RB, EM, PT, VR, RH…), un rôle, une matière ou une machine (SUPER NTJ, Eumach…)"
                  className="w-full pl-9 pr-9 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Effacer la recherche"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="zone-filter">
                  Côté Modulflow
                </label>
                <select
                  id="zone-filter"
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value as ModulflowZone | 'Toutes')}
                  className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                >
                  <option value="Toutes">Tous côtés Modulflow</option>
                  <option value="elec_matiere">Élec &amp; Matière (gauche)</option>
                  <option value="plaque_client">Plaque Client (centre)</option>
                  <option value="hydraulique">Hydraulique (droite)</option>
                  <option value="transverse">Transverse / Régulation</option>
                </select>

                <label className="sr-only" htmlFor="machine-filter">
                  Machine d’usinage
                </label>
                <select
                  id="machine-filter"
                  value={machineFilter}
                  onChange={(e) => setMachineFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                >
                  {MACHINE_FILTER_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m === 'Toutes' ? 'Toutes machines' : m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1">
                {(['Toutes', ...GLOSSARY_CATEGORIES] as const).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0B192C] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-slate-500 tabular-nums">
                {filteredTerms.length} / {HOTRUNNER_GLOSSARY_TERMS.length} entrées
              </span>
            </div>
          </div>

          {/* Glossary Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[920px]">
                <thead>
                  <tr className="bg-[#0B192C] text-white text-xs">
                    <th className="py-3 px-4 w-24">Code</th>
                    <th className="py-3 px-4 w-56">Composant (FR / EN)</th>
                    <th className="py-3 px-4">Rôle &amp; repère atelier</th>
                    <th className="py-3 px-4 w-60">Machine(s) / provenance</th>
                    <th className="py-3 px-4 w-36">Côté Modulflow</th>
                    <th className="py-3 px-4 w-28 text-right">Vue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredTerms.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-4 text-center text-sm text-slate-500">
                        Aucun terme ne correspond à votre filtre. Essayez de réinitialiser la recherche.
                      </td>
                    </tr>
                  ) : (
                    filteredTerms.map((term) => {
                      const zMeta = MODULFLOW_ZONE_META[term.modulflowZone];
                      const views = termViewsMap.get(term.id) ?? [];
                      return (
                        <tr
                          key={term.id}
                          className="hover:bg-slate-50/90 align-top transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-extrabold text-sm text-[#0B192C] tabular-nums">
                              {term.code}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 space-y-0.5">
                            <p className="font-bold text-slate-900 leading-snug">{term.name}</p>
                            <p className="text-xs text-slate-500 italic">{term.englishName}</p>
                            <p className="text-[11px] text-slate-500 pt-0.5">{term.category}</p>
                          </td>
                          <td className="py-3.5 px-4 space-y-1.5">
                            <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                              {term.role}
                            </p>
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                              Matières : <span className="font-mono">{term.materials}</span> ·{' '}
                              {term.workshopNote}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <ul className="space-y-1 text-xs text-slate-700 leading-snug">
                              {term.machines.map((m) => (
                                <li key={m}>{m}</li>
                              ))}
                            </ul>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`text-xs font-semibold ${zMeta.colorClass}`}>
                              {zMeta.shortLabel}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {views.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleLocateTermOnView(term.id, term.defaultView)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>Localiser</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">Hors vue</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PARC MACHINES -> PIÈCES */}
      {tab === 'machines' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-[#0B192C]">
                Quelle machine usine quelle pièce à Méry ?
              </h2>
              <p className="text-xs text-slate-600">
                Cliquez sur un code pièce (DI, CB, RB, PT…) pour le localiser immédiatement sur la vue éclatée réaliste correspondante.
              </p>
            </div>
            {onOpenCompanyMachines && (
              <button
                type="button"
                onClick={onOpenCompanyMachines}
                className="px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ouvrir le parc usine complet
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WORKSHOP_MACHINE_MAP.map((machine) => (
              <article
                key={machine.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs"
              >
                <div className="aspect-[16/10] bg-slate-900 overflow-hidden">
                  {!failedImages[machine.id] ? (
                    <img
                      src={machine.image}
                      alt={machine.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [machine.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2 p-4">
                      <Wrench className="w-6 h-6" />
                      <span className="text-xs font-semibold">{machine.name}</span>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs text-sky-800 font-medium">{machine.process}</p>
                    <h3 className="text-base font-extrabold text-[#0B192C]">{machine.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{machine.summary}</p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Pièces associées (cliquer pour localiser)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {machine.termIds.map((tid) => {
                        const term = termById.get(tid);
                        if (!term) return null;
                        return (
                          <button
                            key={`${machine.id}-${tid}`}
                            type="button"
                            onClick={() => handleLocateTermOnView(term.id, term.defaultView)}
                            className="px-2.5 py-1 text-xs font-mono font-bold bg-slate-100 hover:bg-[#0B192C] text-[#0B192C] hover:text-amber-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {term.code}{' '}
                            <span className="font-sans font-normal opacity-80">
                              {term.name.split('(')[0].split('/')[0].trim()}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

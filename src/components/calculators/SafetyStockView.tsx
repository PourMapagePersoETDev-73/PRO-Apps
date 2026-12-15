import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  Layers,
  PackageCheck,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  buildWeeklyStockPlan,
  evaluateSafetyStock,
  SHIFT_REGIMES,
  type SafetyStockResult,
  type ShiftRegimeId,
  type WeekPlanOverride,
  type WeekPlanStatus,
} from '../../utils/safetyStockCalc';

interface SafetyStockViewProps {
  onOpenOperations?: () => void;
  onOpenInteractiveProduct?: () => void;
}

type PilotingMode = 'planning' | 'press';

interface PersistedSafetyStockState {
  pilotingMode: PilotingMode;
  normalWeeklyProd: number;
  overWeeklyProd: number;
  targetStockQty: number;
  startWeek: number;
  startYear: number;
  deadlineWeek: number;
  deadlineYear: number;
  includeDeadlineWeekInProd: boolean;
  extraWeeksAfter: number;
  overrides: Record<string, WeekPlanOverride>;
  cycleTimeSec: number;
  cavities: number;
  oeePct: number;
  regimeId: ShiftRegimeId;
  hoursPerDay: number;
  daysPerWeek: number;
}

const STORAGE_KEY = 'hotrunner_safety_stock_v2';

const DEFAULT_OVERRIDES: Record<string, WeekPlanOverride> = {
  '2025-W28': {
    status: 'stop',
    note: 'Tampon préparation / contrôle avant S29',
  },
};

const INITIAL_STATE: PersistedSafetyStockState = {
  pilotingMode: 'planning',
  normalWeeklyProd: 10000,
  overWeeklyProd: 1000,
  targetStockQty: 12000,
  startWeek: 20,
  startYear: 2025,
  deadlineWeek: 29,
  deadlineYear: 2025,
  includeDeadlineWeekInProd: false,
  extraWeeksAfter: 4,
  overrides: DEFAULT_OVERRIDES,
  cycleTimeSec: 25,
  cavities: 2,
  oeePct: 90,
  regimeId: '2x8',
  hoursPerDay: 16,
  daysPerWeek: 5,
};

function loadInitialState(): PersistedSafetyStockState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedSafetyStockState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      overrides: parsed.overrides ?? INITIAL_STATE.overrides,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function fmtInt(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  return Math.round(n).toLocaleString('fr-FR');
}

export function SafetyStockView({
  onOpenOperations,
  onOpenInteractiveProduct,
}: SafetyStockViewProps) {
  const [state, setState] = useState<PersistedSafetyStockState>(loadInitialState);
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number>(8);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const {
    pilotingMode,
    normalWeeklyProd,
    overWeeklyProd,
    targetStockQty,
    startWeek,
    startYear,
    deadlineWeek,
    deadlineYear,
    includeDeadlineWeekInProd,
    extraWeeksAfter,
    overrides,
    cycleTimeSec,
    cavities,
    oeePct,
    regimeId,
    hoursPerDay,
    daysPerWeek,
  } = state;

  const updateState = (patch: Partial<PersistedSafetyStockState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const selectRegime = (id: Exclude<ShiftRegimeId, 'custom'>) => {
    const spec = SHIFT_REGIMES.find((r) => r.id === id);
    updateState({
      regimeId: id,
      hoursPerDay: spec ? spec.hoursPerDay : hoursPerDay,
    });
  };

  // Press capacity evaluation (used in 'press' mode and bottom 1x8 / 2x8 / 3x8 matrix)
  const pressResult: SafetyStockResult = useMemo(
    () =>
      evaluateSafetyStock({
        cycleTimeSec,
        cavities,
        oeePct,
        hoursPerDay,
        daysPerWeek,
        targetStockQty,
        weeklyClientDemandQty: normalWeeklyProd,
      }),
    [cycleTimeSec, cavities, oeePct, hoursPerDay, daysPerWeek, targetStockQty, normalWeeklyProd]
  );

  // Effective weekly normal + overproduction feeding the planning & reservoir
  const effectiveOverProd =
    pilotingMode === 'planning'
      ? overWeeklyProd
      : Math.max(0, Math.round(pressResult.netPartsPerWeek));

  const effectiveTotalWeeklyProd = normalWeeklyProd + effectiveOverProd;

  // Build week-by-week plan
  const plan = useMemo(
    () =>
      buildWeeklyStockPlan({
        startWeek,
        startYear,
        deadlineWeek,
        deadlineYear,
        includeDeadlineWeekInProd,
        baseNormalProd: normalWeeklyProd,
        baseOverProd: effectiveOverProd,
        targetStockQty,
        extraWeeksAfter,
        overrides,
      }),
    [
      startWeek,
      startYear,
      deadlineWeek,
      deadlineYear,
      includeDeadlineWeekInProd,
      normalWeeklyProd,
      effectiveOverProd,
      targetStockQty,
      extraWeeksAfter,
      overrides,
    ]
  );

  // Keep selectedWeekIndex valid when rows shrink/grow
  const clampedWeekIdx = Math.max(0, Math.min(plan.rows.length - 1, selectedWeekIndex));
  const inspectedRow = plan.rows[clampedWeekIdx] ?? plan.rows[0];

  // Auto-play animation filling the reservoir week by week
  useEffect(() => {
    if (!isPlaying || plan.rows.length === 0) return;
    const timer = window.setInterval(() => {
      setSelectedWeekIndex((prev) => {
        if (prev >= plan.rows.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying, plan.rows.length]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (clampedWeekIdx >= plan.rows.length - 1) {
      setSelectedWeekIndex(0);
    }
    setIsPlaying(true);
  };

  const setWeekOverride = (weekKey: string, patch: Partial<WeekPlanOverride>) => {
    setState((prev) => {
      const current = prev.overrides[weekKey] ?? { status: 'active' as WeekPlanStatus };
      const next: WeekPlanOverride = { ...current, ...patch };
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [weekKey]: next,
        },
      };
    });
  };

  const clearWeekOverrides = () => {
    updateState({ overrides: {} });
  };

  const applyPreset = (presetId: 's20_1000' | 's20_1500' | 'press_10k' | 'press_dedicated') => {
    setIsPlaying(false);
    if (presetId === 's20_1000') {
      setState({
        ...INITIAL_STATE,
        pilotingMode: 'planning',
        normalWeeklyProd: 10000,
        overWeeklyProd: 1000,
        targetStockQty: 12000,
        startWeek: 20,
        startYear: 2025,
        deadlineWeek: 29,
        deadlineYear: 2025,
        includeDeadlineWeekInProd: false,
        overrides: DEFAULT_OVERRIDES,
      });
      setSelectedWeekIndex(9);
    } else if (presetId === 's20_1500') {
      setState({
        ...INITIAL_STATE,
        pilotingMode: 'planning',
        normalWeeklyProd: 10000,
        overWeeklyProd: 1500,
        targetStockQty: 12000,
        startWeek: 20,
        startYear: 2025,
        deadlineWeek: 29,
        deadlineYear: 2025,
        includeDeadlineWeekInProd: false,
        overrides: DEFAULT_OVERRIDES,
      });
      setSelectedWeekIndex(8);
    } else if (presetId === 'press_10k') {
      setState({
        ...INITIAL_STATE,
        pilotingMode: 'press',
        cycleTimeSec: 25,
        cavities: 2,
        oeePct: 90,
        regimeId: '2x8',
        hoursPerDay: 16,
        daysPerWeek: 5,
        normalWeeklyProd: 10000,
        targetStockQty: 12000,
        startWeek: 20,
        startYear: 2025,
        deadlineWeek: 29,
        deadlineYear: 2025,
        includeDeadlineWeekInProd: false,
        overrides: DEFAULT_OVERRIDES,
      });
      setSelectedWeekIndex(8);
    } else {
      setState({
        ...INITIAL_STATE,
        pilotingMode: 'press',
        cycleTimeSec: 55,
        cavities: 1,
        oeePct: 100,
        regimeId: '2x8',
        hoursPerDay: 16,
        daysPerWeek: 5,
        normalWeeklyProd: 0,
        targetStockQty: 12000,
        startWeek: 20,
        startYear: 2025,
        deadlineWeek: 29,
        deadlineYear: 2025,
        includeDeadlineWeekInProd: false,
        overrides: {},
      });
      setSelectedWeekIndex(3);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Semaine',
      'Dates',
      'Statut',
      'Prod_normale_pcs',
      'Surproduction_stock_pcs',
      'Prod_totale_pcs',
      'Stock_cumule_pcs',
      'Objectif_pcs',
      'Remplissage_pct',
      'Ecart_cible_pcs',
      'Note',
    ].join(';');

    const rows = plan.rows.map((r) =>
      [
        r.label,
        r.dateRange,
        r.status,
        r.normalProd,
        r.overProd,
        r.totalProd,
        r.cumulativeStock,
        targetStockQty,
        r.fillPct.toFixed(1),
        r.remainingToTarget,
        r.note,
      ].join(';')
    );

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner_planning_stock_S${startWeek}_${startYear}_S${deadlineWeek}_${deadlineYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // SVG Reservoir dimensions & geometry
  const tankX = 110;
  const tankY = 92;
  const tankW = 196;
  const tankH = 196;
  const targetRatio = 0.85; // Red target line sits at 85% of physical tank height (leaving 15% headroom for surplus)
  const targetLineY = tankY + tankH * (1 - targetRatio);
  const maxVisualCap = targetStockQty / targetRatio;
  const rawFillRatio = Math.min(
    1,
    Math.max(0, (inspectedRow?.cumulativeStock ?? 0) / maxVisualCap)
  );
  const liquidHeight = tankH * rawFillRatio;
  const liquidTopY = tankY + tankH - liquidHeight;

  const isInspectingComplete = (inspectedRow?.cumulativeStock ?? 0) >= targetStockQty;
  const isInspectingBehindAtDeadline =
    inspectedRow?.isDeadlineWeek && !plan.isOnTime;

  const liquidMainColor = isInspectingComplete
    ? '#059669'
    : isInspectingBehindAtDeadline
      ? '#D97706'
      : '#0284C7';
  const liquidTopColor = isInspectingComplete
    ? '#34D399'
    : isInspectingBehindAtDeadline
      ? '#FBBF24'
      : '#38BDF8';

  const deadlineRowIndex = plan.rows.findIndex((r) => r.isDeadlineWeek);

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* Sub-Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <PackageCheck className="w-5 h-5 text-emerald-600" />
              <span className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
                Stock de Sécurité &amp; Planning
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
              <a href="#stock-reservoir" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Réservoir de Stock
              </a>
              <a href="#stock-planning" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Planning Hebdo
              </a>
              <a href="#stock-matrice" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Capacité 1×8 / 2×8 / 3×8
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenInteractiveProduct && (
              <button
                type="button"
                onClick={onOpenInteractiveProduct}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-sky-700" />
                <span>Product Possibility</span>
              </button>
            )}
            {onOpenOperations && (
              <button
                type="button"
                onClick={onOpenOperations}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5 text-violet-700" />
                <span>Ordonnancement</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Telemetry & Quick Case Presets Strip */}
      <div className="bg-slate-100/90 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
            <span className="font-bold text-slate-950">
              Normale {fmtInt(normalWeeklyProd)} pcs/sem
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-semibold text-sky-700">
              Surprod. +{fmtInt(effectiveOverProd)} pcs/sem
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Total {fmtInt(effectiveTotalWeeklyProd)} pcs/sem
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              S{startWeek.toString().padStart(2, '0')}/{startYear} → S
              {deadlineWeek.toString().padStart(2, '0')}/{deadlineYear}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span
              className={`font-bold ${
                plan.isOnTime ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              Cible {fmtInt(targetStockQty)} pcs ({plan.activeWeeksInWindow} sem actives)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Scénarios :</span>
            <button
              type="button"
              onClick={() => applyPreset('s20_1000')}
              className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pilotingMode === 'planning' &&
                normalWeeklyProd === 10000 &&
                overWeeklyProd === 1000 &&
                targetStockQty === 12000
                  ? 'bg-white border-emerald-600 text-emerald-700 font-semibold'
                  : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              S20→S29 · 10k + 1k/sem → 12k
            </button>
            <button
              type="button"
              onClick={() => applyPreset('s20_1500')}
              className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pilotingMode === 'planning' &&
                normalWeeklyProd === 10000 &&
                overWeeklyProd === 1500 &&
                targetStockQty === 12000
                  ? 'bg-white border-emerald-600 text-emerald-700 font-semibold'
                  : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              8 sem · 10k + 1,5k/sem → 12k
            </button>
            <button
              type="button"
              onClick={() => applyPreset('press_10k')}
              className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pilotingMode === 'press' && normalWeeklyProd === 10000
                  ? 'bg-white border-emerald-600 text-emerald-700 font-semibold'
                  : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Presse 25s · 2 emp · 2×8
            </button>
            <button
              type="button"
              onClick={() => applyPreset('press_dedicated')}
              className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pilotingMode === 'press' && normalWeeklyProd === 0
                  ? 'bg-white border-emerald-600 text-emerald-700 font-semibold'
                  : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              55s · 2×8 · Dédié 12k
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        <section id="stock-calc" className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Panel (360px) */}
          <aside className="w-full lg:w-[360px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Mode Switch */}
            <div className="p-5 space-y-3">
              <span className="block text-xs font-semibold tracking-wider text-slate-500">
                Mode de dimensionnement
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => updateState({ pilotingMode: 'planning' })}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    pilotingMode === 'planning'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Planning (pcs/sem)
                </button>
                <button
                  type="button"
                  onClick={() => updateState({ pilotingMode: 'press' })}
                  className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    pilotingMode === 'press'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Cadence Presse (s)
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                {pilotingMode === 'planning'
                  ? 'Définissez directement votre production normale et la surproduction hebdomadaire pour remplir le réservoir.'
                  : 'Calcule la capacité machine depuis le temps de cycle, les empreintes et le régime 1×8 / 2×8 / 3×8.'}
              </p>
            </div>

            {/* Group 1: Normal Production & Overproduction OR Press Cycle */}
            {pilotingMode === 'planning' ? (
              <div className="p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="stock-normal-prod"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Production normale / sem
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stock-normal-prod"
                        type="number"
                        min={0}
                        max={500000}
                        step={500}
                        value={normalWeeklyProd}
                        onChange={(e) =>
                          updateState({
                            normalWeeklyProd: Math.max(0, Math.round(Number(e.target.value) || 0)),
                          })
                        }
                        className="w-24 px-2 py-1 text-right text-sm font-mono tabular-nums font-bold border border-slate-300 rounded bg-white"
                      />
                      <span className="text-[11px] font-mono text-slate-500">pcs</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0, 5000, 10000, 15000].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => updateState({ normalWeeklyProd: q })}
                        className={`py-1 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                          normalWeeklyProd === q
                            ? 'bg-slate-900 text-white border-slate-900 font-medium'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {q === 0 ? '0' : `${(q / 1000).toFixed(0)}k`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="stock-over-prod"
                      className="text-xs font-semibold text-sky-800"
                    >
                      Surproduction stock / sem
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stock-over-prod"
                        type="number"
                        min={0}
                        max={200000}
                        step={100}
                        value={overWeeklyProd}
                        onChange={(e) =>
                          updateState({
                            overWeeklyProd: Math.max(0, Math.round(Number(e.target.value) || 0)),
                          })
                        }
                        className="w-24 px-2 py-1 text-right text-sm font-mono tabular-nums font-bold border border-sky-300 rounded bg-sky-50/40 text-sky-900"
                      />
                      <span className="text-[11px] font-mono text-slate-500">pcs</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label="Surproduction hebdomadaire pour stock"
                    min={0}
                    max={5000}
                    step={100}
                    value={Math.min(5000, overWeeklyProd)}
                    onChange={(e) =>
                      updateState({ overWeeklyProd: Math.round(Number(e.target.value)) })
                    }
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1000, 1500, 2000, 3000].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => updateState({ overWeeklyProd: q })}
                        className={`py-1 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                          overWeeklyProd === q
                            ? 'bg-sky-600 text-white border-sky-600 font-medium'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        +{q.toLocaleString('fr-FR')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="stock-cycle-input"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Temps de cycle
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stock-cycle-input"
                        type="number"
                        min={1}
                        max={600}
                        step={1}
                        value={cycleTimeSec}
                        onChange={(e) =>
                          updateState({
                            cycleTimeSec: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-20 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                      />
                      <span className="text-xs font-mono text-slate-500">s</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[20, 25, 40, 55].map((tc) => (
                      <button
                        key={tc}
                        type="button"
                        onClick={() => updateState({ cycleTimeSec: tc })}
                        className={`py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                          cycleTimeSec === tc
                            ? 'bg-emerald-600 text-white border-emerald-600 font-medium'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {tc} s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label
                      htmlFor="stock-cavities-input"
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      Empreintes
                    </label>
                    <input
                      id="stock-cavities-input"
                      type="number"
                      min={1}
                      max={128}
                      value={cavities}
                      onChange={(e) =>
                        updateState({
                          cavities: Math.max(1, Math.round(Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="stock-oee-input"
                      className="block text-[11px] font-semibold text-slate-600 mb-1"
                    >
                      TRS (%)
                    </label>
                    <input
                      id="stock-oee-input"
                      type="number"
                      min={10}
                      max={100}
                      value={oeePct}
                      onChange={(e) =>
                        updateState({
                          oeePct: Math.max(10, Math.min(100, Number(e.target.value) || 85)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="block text-[11px] font-semibold text-slate-600">
                    Régime &amp; jours / semaine
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SHIFT_REGIMES.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => selectRegime(r.id)}
                        className={`py-1.5 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer ${
                          regimeId === r.id
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {r.id.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[5, 6, 7].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateState({ daysPerWeek: d })}
                        className={`py-1.5 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer ${
                          daysPerWeek === d
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {d} j/sem
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="stock-press-demand"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Besoin client normal / sem
                    </label>
                    <input
                      id="stock-press-demand"
                      type="number"
                      min={0}
                      max={500000}
                      step={500}
                      value={normalWeeklyProd}
                      onChange={(e) =>
                        updateState({
                          normalWeeklyProd: Math.max(0, Math.round(Number(e.target.value) || 0)),
                        })
                      }
                      className="w-24 px-2 py-1 text-right text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-slate-600">
                    Capacité presse : <strong className="text-slate-950">{fmtInt(pressResult.partsPerWeek)}</strong> pcs/sem
                    {' · '}Surprod. : <strong className="text-sky-700">+{fmtInt(effectiveOverProd)}</strong> pcs/sem
                  </p>
                </div>
              </div>
            )}

            {/* Group 2: Target Stock & Calendar Planning Window */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="stock-target-qty"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Objectif stock à constituer
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="stock-target-qty"
                      type="number"
                      min={100}
                      max={2000000}
                      step={500}
                      value={targetStockQty}
                      onChange={(e) =>
                        updateState({
                          targetStockQty: Math.max(100, Math.round(Number(e.target.value) || 1000)),
                        })
                      }
                      className="w-24 px-2 py-1 text-right text-sm font-mono tabular-nums font-bold border border-emerald-400 rounded bg-emerald-50/40 text-emerald-950"
                    />
                    <span className="text-[11px] font-mono text-slate-500">pcs</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[6000, 12000, 20000, 30000].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateState({ targetStockQty: q })}
                      className={`py-1 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        targetStockQty === q
                          ? 'bg-emerald-600 text-white border-emerald-600 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {(q / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <span className="block text-xs font-semibold text-slate-700">
                  Fenêtre de planification (ISO)
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="stock-start-week"
                      className="block text-[11px] text-slate-500 mb-1"
                    >
                      Début (Sem. / Année)
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id="stock-start-week"
                        type="number"
                        min={1}
                        max={53}
                        value={startWeek}
                        onChange={(e) =>
                          updateState({
                            startWeek: Math.max(1, Math.min(53, Math.round(Number(e.target.value) || 1))),
                          })
                        }
                        className="w-14 px-2 py-1.5 text-center text-xs font-mono tabular-nums font-bold border border-slate-300 rounded bg-white"
                      />
                      <span className="text-slate-400 text-xs">/</span>
                      <input
                        aria-label="Année de début"
                        type="number"
                        min={2024}
                        max={2035}
                        value={startYear}
                        onChange={(e) =>
                          updateState({
                            startYear: Math.max(2024, Math.min(2035, Math.round(Number(e.target.value) || 2025))),
                          })
                        }
                        className="w-16 px-1.5 py-1.5 text-center text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="stock-end-week"
                      className="block text-[11px] text-slate-500 mb-1"
                    >
                      Stock prêt pour (Sem.)
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id="stock-end-week"
                        type="number"
                        min={1}
                        max={53}
                        value={deadlineWeek}
                        onChange={(e) =>
                          updateState({
                            deadlineWeek: Math.max(1, Math.min(53, Math.round(Number(e.target.value) || 1))),
                          })
                        }
                        className="w-14 px-2 py-1.5 text-center text-xs font-mono tabular-nums font-bold border border-amber-400 rounded bg-amber-50/40 text-amber-950"
                      />
                      <span className="text-slate-400 text-xs">/</span>
                      <input
                        aria-label="Année cible"
                        type="number"
                        min={2024}
                        max={2035}
                        value={deadlineYear}
                        onChange={(e) =>
                          updateState({
                            deadlineYear: Math.max(2024, Math.min(2035, Math.round(Number(e.target.value) || 2025))),
                          })
                        }
                        className="w-16 px-1.5 py-1.5 text-center text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => updateState({ includeDeadlineWeekInProd: false })}
                    className={`py-1.5 px-2 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                      !includeDeadlineWeekInProd
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Prêt début S{deadlineWeek.toString().padStart(2, '0')}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateState({ includeDeadlineWeekInProd: true })}
                    className={`py-1.5 px-2 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                      includeDeadlineWeekInProd
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Fin S{deadlineWeek.toString().padStart(2, '0')} incluse
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setState(INITIAL_STATE);
                      setSelectedWeekIndex(8);
                      setIsPlaying(false);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Réinitialiser exemple</span>
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {plan.activeWeeksInWindow} sem prod.
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Panel: KPIs + Animated Filling Reservoir */}
          <div className="flex-1 min-w-0 space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Réservoir de stock {fmtInt(targetStockQty)} pcs — Début S
                {startWeek.toString().padStart(2, '0')}/{startYear}, prêt pour S
                {deadlineWeek.toString().padStart(2, '0')}/{deadlineYear}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Production normale client : {fmtInt(normalWeeklyProd)} pcs/sem · Surproduction mise
                en stock : +{fmtInt(effectiveOverProd)} pcs/sem · Total ligne :{' '}
                {fmtInt(effectiveTotalWeeklyProd)} pcs/sem.
              </p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-medium text-slate-500">
                  Production normale / sem
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {fmtInt(normalWeeklyProd)}
                  </span>
                  <span className="text-xs font-mono text-slate-400 ml-1.5">pcs/sem</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Flux client livré en continu
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-medium text-slate-500">
                  Surproduction stock / sem
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-sky-700">
                    +{fmtInt(effectiveOverProd)}
                  </span>
                  <span className="text-xs font-mono text-slate-400 ml-1.5">pcs/sem</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  Total ligne : {fmtInt(effectiveTotalWeeklyProd)} pcs/sem
                </div>
              </div>

              <div
                className={`border rounded-lg p-4 ${
                  plan.isOnTime
                    ? 'bg-emerald-50/40 border-emerald-300'
                    : 'bg-amber-50/50 border-amber-300'
                }`}
              >
                <div
                  className={`text-xs font-semibold ${
                    plan.isOnTime ? 'text-emerald-800' : 'text-amber-900'
                  }`}
                >
                  Stock à S{deadlineWeek.toString().padStart(2, '0')}/{deadlineYear} (
                  {plan.activeWeeksInWindow} sem)
                </div>
                <div className="mt-2 flex items-baseline">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      plan.isOnTime ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {fmtInt(plan.stockAtDeadline)}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-1.5">
                    / {fmtInt(targetStockQty)} pcs
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-700">
                  {plan.fillPctAtDeadline.toFixed(1)} % ·{' '}
                  {plan.gapAtDeadline > 0
                    ? `Manque ${fmtInt(plan.gapAtDeadline)} pcs`
                    : `Surplus +${fmtInt(Math.abs(plan.gapAtDeadline))} pcs`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs font-medium text-slate-500">
                  Surprod. requise pour délai
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    +{fmtInt(Math.ceil(plan.requiredOverProdPerActiveWeek))}
                  </span>
                  <span className="text-xs font-mono text-slate-400 ml-1.5">pcs/sem</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {plan.completionWeekLabel
                    ? `Cible atteinte en ${plan.completionWeekLabel}`
                    : `Il faut ${Number.isFinite(plan.weeksNeededAtBaseRate) ? Math.ceil(plan.weeksNeededAtBaseRate) : '∞'} sem à ce rythme`}
                </div>
              </div>
            </div>

            {/* Visual Filling Reservoir Tank (Replacing the old line graph) */}
            <div
              id="stock-reservoir"
              className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Réservoir de Stock Sécurité — Remplissage hebdomadaire
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Visualisation du niveau cumulé selon la semaine sélectionnée (cliquez sur
                    Simuler ou sur une semaine du planning).
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Simuler S{startWeek.toString().padStart(2, '0')} → S{deadlineWeek.toString().padStart(2, '0')}</span>
                      </>
                    )}
                  </button>
                  {deadlineRowIndex >= 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setSelectedWeekIndex(deadlineRowIndex);
                      }}
                      className="inline-flex items-center px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Voir à S{deadlineWeek.toString().padStart(2, '0')}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 pt-5 items-center">
                {/* SVG Industrial Reservoir */}
                <div className="xl:col-span-6 flex flex-col items-center">
                  <svg
                    viewBox="0 0 430 330"
                    className="w-full max-w-[430px] h-auto select-none"
                    role="img"
                    aria-label={`Réservoir rempli à ${inspectedRow?.fillPct.toFixed(0) ?? 0} pour cent (${fmtInt(inspectedRow?.cumulativeStock ?? 0)} pièces)`}
                  >
                    <defs>
                      <linearGradient id="tankShellGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#E2E8F0" />
                        <stop offset="18%" stopColor="#F8FAFC" />
                        <stop offset="82%" stopColor="#F8FAFC" />
                        <stop offset="100%" stopColor="#CBD5E1" />
                      </linearGradient>
                      <linearGradient id="liquidFillGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={liquidTopColor} stopOpacity="0.92" />
                        <stop offset="100%" stopColor={liquidMainColor} stopOpacity="0.98" />
                      </linearGradient>
                      <clipPath id="tankInnerClip">
                        <rect
                          x={tankX + 4}
                          y={tankY + 4}
                          width={tankW - 8}
                          height={tankH - 8}
                          rx="10"
                        />
                      </clipPath>
                    </defs>

                    {/* Incoming production pipe from left -> T-junction */}
                    <rect x="20" y="34" width="188" height="14" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
                    <text x="20" y="25" fontSize="10.5" fontWeight="700" fill="#0F172A" fontFamily="monospace">
                      Prod. totale : {fmtInt(inspectedRow?.totalProd ?? 0)} pcs/sem
                    </text>

                    {/* Outgoing normal client flux pipe to right */}
                    <rect x="208" y="34" width="194" height="14" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
                    <polygon points="402,31 416,41 402,51" fill="#475569" />
                    <text x="242" y="25" fontSize="10.5" fontWeight="600" fill="#334155" fontFamily="monospace">
                      Flux client : {fmtInt(inspectedRow?.normalProd ?? 0)} pcs/sem
                    </text>

                    {/* Vertical drop pipe into reservoir (overproduction) */}
                    <rect x="199" y="46" width="18" height="46" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.2" />
                    {(inspectedRow?.overProd ?? 0) > 0 && (
                      <line
                        x1="208"
                        y1="52"
                        x2="208"
                        y2={Math.max(92, liquidTopY)}
                        stroke={liquidTopColor}
                        strokeWidth="6"
                        strokeDasharray="6 5"
                        opacity="0.75"
                      />
                    )}
                    <rect x="128" y="59" width="66" height="20" rx="4" fill="#F0F9FF" stroke="#0284C7" strokeWidth="1" />
                    <text x="161" y="72" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0369A1" fontFamily="monospace">
                      +{fmtInt(inspectedRow?.overProd ?? 0)}/sem
                    </text>

                    {/* Tank Support Legs */}
                    <rect x={tankX + 22} y={tankY + tankH} width="14" height="22" rx="2" fill="#475569" />
                    <rect x={tankX + tankW - 36} y={tankY + tankH} width="14" height="22" rx="2" fill="#475569" />
                    <line x1={tankX - 12} y1={tankY + tankH + 22} x2={tankX + tankW + 12} y2={tankY + tankH + 22} stroke="#94A3B8" strokeWidth="2" />

                    {/* Tank Outer Casing */}
                    <rect
                      x={tankX}
                      y={tankY}
                      width={tankW}
                      height={tankH}
                      rx="14"
                      fill="url(#tankShellGrad)"
                      stroke="#334155"
                      strokeWidth="2.5"
                    />

                    {/* Liquid Fill inside clipped area */}
                    <g clipPath="url(#tankInnerClip)">
                      {liquidHeight > 0 && (
                        <>
                          <rect
                            x={tankX + 4}
                            y={liquidTopY}
                            width={tankW - 8}
                            height={liquidHeight + 6}
                            fill="url(#liquidFillGrad)"
                            style={{ transition: 'y 320ms ease, height 320ms ease' }}
                          />
                          <line
                            x1={tankX + 4}
                            y1={liquidTopY}
                            x2={tankX + tankW - 4}
                            y2={liquidTopY}
                            stroke="#FFFFFF"
                            strokeOpacity="0.65"
                            strokeWidth="2"
                            style={{ transition: 'y1 320ms ease, y2 320ms ease' }}
                          />
                        </>
                      )}
                    </g>

                    {/* Graduation Scale on Left of Tank */}
                    {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                      const q = targetStockQty * frac;
                      const y = tankY + tankH - tankH * targetRatio * frac;
                      return (
                        <g key={frac}>
                          <line
                            x1={tankX - 10}
                            y1={y}
                            x2={tankX}
                            y2={y}
                            stroke="#475569"
                            strokeWidth="1.5"
                          />
                          <text
                            x={tankX - 15}
                            y={y + 3.5}
                            textAnchor="end"
                            fontSize="9.5"
                            fontFamily="monospace"
                            fill="#475569"
                          >
                            {fmtInt(q)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Red Target Line */}
                    <line
                      x1={tankX - 4}
                      y1={targetLineY}
                      x2={tankX + tankW + 12}
                      y2={targetLineY}
                      stroke="#DC2626"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <text
                      x={tankX + tankW + 16}
                      y={targetLineY + 3.5}
                      fontSize="10"
                      fontWeight="700"
                      fill="#DC2626"
                      fontFamily="monospace"
                    >
                      Cible {fmtInt(targetStockQty)}
                    </text>

                    {/* Centered High-Contrast Readout Card inside Tank */}
                    <rect
                      x={tankX + 26}
                      y={tankY + tankH / 2 - 28}
                      width={tankW - 52}
                      height="64"
                      rx="8"
                      fill="#FFFFFF"
                      fillOpacity="0.92"
                      stroke="#CBD5E1"
                      strokeWidth="1.2"
                    />
                    <text
                      x={tankX + tankW / 2}
                      y={tankY + tankH / 2 - 7}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#475569"
                      fontFamily="monospace"
                    >
                      {inspectedRow?.label} ({inspectedRow?.dateRange})
                    </text>
                    <text
                      x={tankX + tankW / 2}
                      y={tankY + tankH / 2 + 12}
                      textAnchor="middle"
                      fontSize="15.5"
                      fontWeight="800"
                      fill="#0F172A"
                      fontFamily="monospace"
                    >
                      {fmtInt(inspectedRow?.cumulativeStock ?? 0)} pcs
                    </text>
                    <text
                      x={tankX + tankW / 2}
                      y={tankY + tankH / 2 + 27}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill={liquidMainColor}
                      fontFamily="monospace"
                    >
                      {(
                        ((inspectedRow?.cumulativeStock ?? 0) / Math.max(1, targetStockQty)) *
                        100
                      ).toFixed(1)}{' '}
                      % rempli
                    </text>
                  </svg>

                  {/* Timeline Week Scrubber */}
                  <div className="w-full max-w-[430px] mt-1 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600">
                      <span>Semaine inspectée : <strong className="text-slate-950">{inspectedRow?.label}</strong></span>
                      <span>
                        {clampedWeekIdx + 1} / {plan.rows.length} sem
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Sélectionner la semaine dans le réservoir"
                      min={0}
                      max={Math.max(0, plan.rows.length - 1)}
                      step={1}
                      value={clampedWeekIdx}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setSelectedWeekIndex(Number(e.target.value));
                      }}
                      className="w-full accent-sky-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Right Column inside Reservoir Panel: Breakdown + Diagnostic */}
                <div className="xl:col-span-6 space-y-5">
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/70">
                    <div className="px-4 py-3 flex items-center justify-between text-xs">
                      <span className="text-slate-600">Production normale (client)</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {fmtInt(normalWeeklyProd)} pcs / sem
                      </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between text-xs">
                      <span className="text-slate-600">Surproduction mise en réservoir</span>
                      <span className="font-mono tabular-nums font-bold text-sky-700">
                        +{fmtInt(effectiveOverProd)} pcs / sem
                      </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Fenêtre disponible S{startWeek.toString().padStart(2, '0')} → S
                        {deadlineWeek.toString().padStart(2, '0')}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {plan.activeWeeksInWindow} sem actives
                        {plan.stopWeeksInWindow > 0 ? ` (${plan.stopWeeksInWindow} arrêt)` : ''}
                      </span>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Niveau réservoir prévu à S{deadlineWeek.toString().padStart(2, '0')}/
                        {deadlineYear}
                      </span>
                      <span
                        className={`font-mono tabular-nums font-bold ${
                          plan.isOnTime ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {fmtInt(plan.stockAtDeadline)} / {fmtInt(targetStockQty)} pcs (
                        {plan.fillPctAtDeadline.toFixed(1)} %)
                      </span>
                    </div>
                  </div>

                  {/* Actionable Planning Verdict */}
                  {plan.isOnTime ? (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Stock de {fmtInt(targetStockQty)} pcs prêt pour S
                          {deadlineWeek.toString().padStart(2, '0')}/{deadlineYear}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-800 leading-relaxed">
                        {plan.completionWeekLabel
                          ? `L’objectif est atteint dès ${plan.completionWeekLabel}.`
                          : 'La cadence de surproduction actuelle couvre intégralement le besoin.'}{' '}
                        {plan.gapAtDeadline < 0
                          ? `Marge de sécurité supplémentaire constituée : +${fmtInt(
                              Math.abs(plan.gapAtDeadline)
                            )} pcs.`
                          : ''}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          Écart à l’échéance S{deadlineWeek.toString().padStart(2, '0')}/
                          {deadlineYear} : manque {fmtInt(plan.gapAtDeadline)} pcs
                        </span>
                      </div>
                      <p className="text-xs text-amber-900 leading-relaxed">
                        Avec <strong>+{fmtInt(effectiveOverProd)} pcs/sem</strong> sur{' '}
                        <strong>{plan.activeWeeksInWindow} semaines actives</strong>, le réservoir
                        atteint <strong>{fmtInt(plan.stockAtDeadline)} pcs</strong>.{' '}
                        {plan.completionWeekLabel
                          ? `Les ${fmtInt(targetStockQty)} pcs seront atteints en ${plan.completionWeekLabel}. `
                          : ''}
                        Pour tenir S{deadlineWeek.toString().padStart(2, '0')}/{deadlineYear}, il
                        faut{' '}
                        <strong className="font-mono">
                          +{fmtInt(Math.ceil(plan.requiredOverProdPerActiveWeek))} pcs/sem
                        </strong>{' '}
                        de surproduction.
                      </p>
                      {pilotingMode === 'planning' && plan.activeWeeksInWindow > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateState({
                              overWeeklyProd: Math.ceil(plan.requiredOverProdPerActiveWeek),
                            })
                          }
                          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-md transition-colors cursor-pointer"
                        >
                          <span>
                            Appliquer +{fmtInt(Math.ceil(plan.requiredOverProdPerActiveWeek))} pcs/sem
                            pour finir en {plan.activeWeeksInWindow} sem
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Weekly Planning Management Table */}
        <section
          id="stock-planning"
          className="bg-white border border-slate-200 rounded-lg overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Gestion du Planning Hebdomadaire — S{startWeek.toString().padStart(2, '0')}/
                {startYear} à l’objectif
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cliquez sur une ligne pour inspecter le réservoir à cette semaine. Ajustez le statut
                (Prod / Renfort / Arrêt) ou modifiez les quantités par semaine.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={clearWeekOverrides}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Tout activer (sans arrêt)
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState({ extraWeeksAfter: Math.min(20, extraWeeksAfter + 2) })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+2 semaines</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Semaine</th>
                  <th className="py-3 px-3">Période</th>
                  <th className="py-3 px-3">Statut semaine</th>
                  <th className="py-3 px-3 text-right">Prod. normale</th>
                  <th className="py-3 px-3 text-right">Surprod. stock</th>
                  <th className="py-3 px-3 text-right">Total sem.</th>
                  <th className="py-3 px-3 text-right">Stock cumulé</th>
                  <th className="py-3 px-4 w-48">Remplissage réservoir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {plan.rows.map((row) => {
                  const isSelected = row.index === clampedWeekIdx;
                  return (
                    <tr
                      key={row.key}
                      onClick={() => {
                        setIsPlaying(false);
                        setSelectedWeekIndex(row.index);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-sky-50/90'
                          : row.isDeadlineWeek
                            ? 'bg-amber-50/60 hover:bg-amber-50'
                            : row.status === 'stop'
                              ? 'bg-slate-50/80 text-slate-500 hover:bg-slate-100/70'
                              : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <span>{row.label}</span>
                        {row.isDeadlineWeek && (
                          <span className="ml-2 text-[11px] font-sans font-bold text-amber-800">
                            · Échéance S{deadlineWeek.toString().padStart(2, '0')}
                          </span>
                        )}
                        {row.isCompletionWeek && (
                          <span className="ml-2 text-[11px] font-sans font-bold text-emerald-700">
                            · Stock OK
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {row.dateRange}
                      </td>
                      <td
                        className="py-2 px-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded border border-slate-200">
                          {(
                            [
                              { id: 'active', label: 'Prod' },
                              { id: 'boost', label: 'Renfort' },
                              { id: 'stop', label: 'Arrêt' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setWeekOverride(row.key, { status: opt.id })}
                              className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                                row.status === opt.id
                                  ? opt.id === 'stop'
                                    ? 'bg-slate-800 text-white'
                                    : opt.id === 'boost'
                                      ? 'bg-sky-600 text-white'
                                      : 'bg-white text-slate-950 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td
                        className="py-2 px-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="number"
                          aria-label={`Production normale ${row.label}`}
                          min={0}
                          step={500}
                          value={row.normalProd}
                          onChange={(e) =>
                            setWeekOverride(row.key, {
                              status: row.status === 'stop' ? 'active' : row.status,
                              normalProd: Math.max(0, Math.round(Number(e.target.value) || 0)),
                            })
                          }
                          className="w-24 px-2 py-1 text-right font-mono tabular-nums border border-slate-200 rounded bg-white text-slate-800"
                        />
                      </td>
                      <td
                        className="py-2 px-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="number"
                          aria-label={`Surproduction stock ${row.label}`}
                          min={0}
                          step={100}
                          value={row.overProd}
                          onChange={(e) =>
                            setWeekOverride(row.key, {
                              status: 'active',
                              overProd: Math.max(0, Math.round(Number(e.target.value) || 0)),
                            })
                          }
                          className="w-20 px-2 py-1 text-right font-mono tabular-nums font-bold border border-sky-200 rounded bg-white text-sky-800"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-700 whitespace-nowrap">
                        {fmtInt(row.totalProd)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                          row.cumulativeStock >= targetStockQty
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {fmtInt(row.cumulativeStock)} pcs
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2.5 bg-slate-200 rounded-sm overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                row.cumulativeStock >= targetStockQty
                                  ? 'bg-emerald-600'
                                  : row.isDeadlineWeek && !plan.isOnTime
                                    ? 'bg-amber-500'
                                    : 'bg-sky-600'
                              }`}
                              style={{
                                width: `${Math.min(100, (row.cumulativeStock / targetStockQty) * 100)}%`,
                              }}
                            />
                          </div>
                          <span className="w-11 text-right font-mono tabular-nums text-[11px] text-slate-600">
                            {Math.min(999, (row.cumulativeStock / targetStockQty) * 100).toFixed(0)}
                            %
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Complete Matrix 1x8 / 2x8 / 3x8 x 5 / 6 / 7 days */}
        <section
          id="stock-matrice"
          className="bg-white border border-slate-200 rounded-lg overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Comparatif Capacité Presse : 1×8 / 2×8 / 3×8 × 5 / 6 / 7 jours
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cycle {cycleTimeSec} s · {cavities} empreinte{cavities > 1 ? 's' : ''} · TRS {oeePct}{' '}
                % · Besoin client normal {fmtInt(normalWeeklyProd)} pcs/sem. Cliquez sur une ligne
                pour simuler ce régime machine.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Régime &amp; Jours/sem</th>
                  <th className="py-3 px-3 text-right">Pcs / heure</th>
                  <th className="py-3 px-3 text-right">Pcs / jour</th>
                  <th className="py-3 px-3 text-right">Capacité / sem</th>
                  <th className="py-3 px-3 text-right">Surprod. nette / sem</th>
                  <th className="py-3 px-3 text-right">Jours ouvrés ({fmtInt(targetStockQty)})</th>
                  <th className="py-3 px-4 text-right">Semaines requises</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {SHIFT_REGIMES.flatMap((reg) =>
                  [5, 6, 7].map((d) => {
                    const r = evaluateSafetyStock({
                      cycleTimeSec,
                      cavities,
                      oeePct,
                      hoursPerDay: reg.hoursPerDay,
                      daysPerWeek: d,
                      targetStockQty,
                      weeklyClientDemandQty: normalWeeklyProd,
                    });
                    const isActive =
                      pilotingMode === 'press' && regimeId === reg.id && daysPerWeek === d;
                    return (
                      <tr
                        key={`${reg.id}-${d}`}
                        onClick={() => {
                          updateState({
                            pilotingMode: 'press',
                            regimeId: reg.id,
                            hoursPerDay: reg.hoursPerDay,
                            daysPerWeek: d,
                          });
                        }}
                        className={`cursor-pointer transition-colors ${
                          isActive ? 'bg-emerald-50/90' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {reg.label} · {d} j/sem
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {r.partsPerHour.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {fmtInt(r.partsPerDay)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {fmtInt(r.partsPerWeek)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${
                            r.isNetBuildPositive ? 'text-sky-700' : 'text-rose-600'
                          }`}
                        >
                          {r.netPartsPerWeek >= 0 ? `+${fmtInt(r.netPartsPerWeek)}` : fmtInt(r.netPartsPerWeek)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-700">
                          {Number.isFinite(r.workingDaysNeeded)
                            ? `${r.workingDaysNeeded.toFixed(1)} j`
                            : 'Insuffisant'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                          {Number.isFinite(r.weeksNeeded)
                            ? `${r.weeksNeeded.toFixed(1)} sem (~${r.calendarDaysEstimate.toFixed(
                                0
                              )} j)`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ALL_RAW_TRIALS,
  BENCH_NOZZLE_STANDARDS,
  BENCHMARK_TRIALS,
  DEPLOYMENT_MATRIX_P38,
  OFFICIAL_2019_SUMMARY,
  PROTOCOL_CBMOX_DRILLINGS,
  RESIN_FLOW_PROFILES,
  ZOPPAS_B37_BANDS,
  type BandConfigInput,
  type BenchmarkTrialPreset,
  type ResinFlowSpec,
} from '../../data/nozzleHeatingBenchData';
import {
  computeMaxSpacingSweep,
  computeNozzleCpkMetrics,
  DEFAULT_MONOZONES_CONFIG,
  getBandSpec,
  getToleranceDeltaC,
  optimizeNozzleBandLayout,
  simulateNozzleThermalBench,
  type MonozoneSpiralConfig,
  type RulePolicyMode,
  type SupplierType,
  type TipBridgeLevel,
  type ToleranceProfileId,
} from '../../utils/nozzleHeatingSolver';
import { NozzlePhenomenaSchematics } from './NozzlePhenomenaSchematics';
import { NozzleCpkStatsPanel } from './NozzleCpkStatsPanel';
import { NozzleStartProtocolTab } from './NozzleStartProtocolTab';
import { NozzleOptimizedProtocolTab } from './NozzleOptimizedProtocolTab';

interface NozzleHeatingBenchViewProps {
  onSendToDilatation?: (tempFinalC: number, lengthMm: number, label: string) => void;
  onOpenLzBending?: () => void;
  onOpenInteractiveProduct?: () => void;
  initialTab?: BenchTabId;
  tabNonce?: number;
}

export type BenchTabId =
  | 'bench'
  | 'protocol'
  | 'optimized'
  | 'cpk'
  | 'abaque'
  | 'gains'
  | 'trials'
  | 'analysis';

/** Map temperature relative to setpoint to IR camera color (Blue -> Cyan -> Green -> Yellow -> Red) */
function irTempColor(tempC: number, setpointC: number): string {
  const norm = Math.max(0, Math.min(1, (tempC - (setpointC - 40)) / 95));
  if (norm < 0.25) {
    const u = norm / 0.25;
    return `rgb(${Math.round(29 + u * (6 - 29))},${Math.round(78 + u * (182 - 78))},${Math.round(216 + u * (212 - 216))})`;
  }
  if (norm < 0.5) {
    const u = (norm - 0.25) / 0.25;
    return `rgb(${Math.round(6 + u * (34 - 6))},${Math.round(182 + u * (197 - 182))},${Math.round(212 + u * (94 - 212))})`;
  }
  if (norm < 0.75) {
    const u = (norm - 0.5) / 0.25;
    return `rgb(${Math.round(34 + u * (245 - 34))},${Math.round(197 + u * (158 - 197))},${Math.round(94 + u * (11 - 94))})`;
  }
  const u = (norm - 0.75) / 0.25;
  return `rgb(${Math.round(245 + u * (220 - 245))},${Math.round(158 + u * (38 - 158))},${Math.round(11 + u * (38 - 11))})`;
}

export function NozzleHeatingBenchView({
  onSendToDilatation,
  onOpenLzBending,
  onOpenInteractiveProduct,
  initialTab = 'bench',
  tabNonce,
}: NozzleHeatingBenchViewProps) {
  const [activeTab, setActiveTab] = useState<BenchTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabNonce]);

  // Bench core configuration (Default: Déploiement 520 Opt 2 zones)
  const [bodyLengthMm, setBodyLengthMm] = useState<number>(468.22);
  const [setpointC, setSetpointC] = useState<number>(250);
  const [moldTempC, setMoldTempC] = useState<number>(20);
  const [heatingMode, setHeatingMode] = useState<'multizone' | 'monozone'>('multizone');
  const [supplier, setSupplier] = useState<SupplierType>('zoppas');
  const [toleranceProfile, setToleranceProfile] = useState<ToleranceProfileId>('hotrunner_20');
  const [rulePolicy, setRulePolicy] = useState<RulePolicyMode>('direction_final');
  const [tipFamily, setTipFamily] = useState<'EASYTIP' | 'TECHTIP'>('EASYTIP');

  const [bands, setBands] = useState<BandConfigInput[]>([
    { heightMm: 50, thcPosPct: 20 },
    { heightMm: 290, thcPosPct: 50 },
  ]);
  const [tipOffsetMm, setTipOffsetMm] = useState<number>(2);
  const [gapsBetweenMm, setGapsBetweenMm] = useState<number[]>([73]);
  const [monoConfig, setMonoConfig] = useState<MonozoneSpiralConfig>(DEFAULT_MONOZONES_CONFIG);

  // Contact embout <-> moule & plastique dans le canal
  const [tipBridgeLevel, setTipBridgeLevel] = useState<TipBridgeLevel>('nominal');
  const [plasticFlowEnabled, setPlasticFlowEnabled] = useState<boolean>(false);
  const [resinId, setResinId] = useState<ResinFlowSpec['id']>('pp_pe');
  const [flowRateGPerSec, setFlowRateGPerSec] = useState<number>(12);
  const [showFlowOverlay, setShowFlowOverlay] = useState<boolean>(true);
  const [showProtocolHoles, setShowProtocolHoles] = useState<boolean>(false);

  // Environmental & mounting perturbations from CR pages 6–8
  const [bagueThermalBridge, setBagueThermalBridge] = useState<boolean>(false);
  const [gripacimGrease, setGripacimGrease] = useState<boolean>(true);
  const [protectiveTube, setProtectiveTube] = useState<boolean>(true);
  const [horizontalMount, setHorizontalMount] = useState<boolean>(true);
  const [excessTape3M, setExcessTape3M] = useState<boolean>(false);
  const [includeDisparityWorstCase, setIncludeDisparityWorstCase] = useState<boolean>(true);
  const [showMonoOverlay, setShowMonoOverlay] = useState<boolean>(true);

  // Interactive chart hover index
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Abaque sweep controls
  const [sweepFollowerMm, setSweepFollowerMm] = useState<number>(290);
  const [sweepThcPct, setSweepThcPct] = useState<number>(50);

  // Deployment ROI simulator parameters
  const [volumeMultiplier, setVolumeMultiplier] = useState<number>(1.0);
  const [extraZoneSavingEur, setExtraZoneSavingEur] = useState<number>(35); // câble + voie régulateur + montage

  // Acte 1 & 2 & Techtip filters
  const [trialFilter, setTrialFilter] = useState<'ALL' | 'Acte 1' | 'Acte 2' | 'Techtip' | 'Déploiement'>('ALL');
  const [rawZFilter, setRawZFilter] = useState<'ALL' | 156 | 260 | 520 | 832>('ALL');
  const [rawSearch, setRawSearch] = useState<string>('');

  const selectedResin = useMemo(
    () => RESIN_FLOW_PROFILES.find((r) => r.id === resinId) ?? RESIN_FLOW_PROFILES[0],
    [resinId]
  );

  const simResult = useMemo(
    () =>
      simulateNozzleThermalBench({
        bodyLengthMm,
        setpointC,
        moldTempC,
        heatingMode,
        supplier,
        toleranceProfile,
        rulePolicy,
        tipFamily,
        bands,
        tipOffsetMm,
        gapsBetweenMm,
        gapToDiMm: 0,
        monoConfig,
        tipBridgeLevel,
        plasticFlowEnabled,
        resinId,
        flowRateGPerSec,
        bagueThermalBridge,
        gripacimGrease,
        protectiveTube,
        horizontalMount,
        excessTape3M,
        includeDisparityWorstCase,
      }),
    [
      bodyLengthMm,
      setpointC,
      moldTempC,
      heatingMode,
      supplier,
      toleranceProfile,
      rulePolicy,
      tipFamily,
      bands,
      tipOffsetMm,
      gapsBetweenMm,
      monoConfig,
      tipBridgeLevel,
      plasticFlowEnabled,
      resinId,
      flowRateGPerSec,
      bagueThermalBridge,
      gripacimGrease,
      protectiveTube,
      horizontalMount,
      excessTape3M,
      includeDisparityWorstCase,
    ]
  );

  const liveCpk = useMemo(
    () =>
      computeNozzleCpkMetrics(
        simResult,
        setpointC,
        getToleranceDeltaC(toleranceProfile),
        supplier,
        { excessTape3M, bagueThermalBridge, protectiveTube }
      ),
    [simResult, setpointC, toleranceProfile, supplier, excessTape3M, bagueThermalBridge, protectiveTube]
  );

  // Auto-optimized comparison for current nozzle length
  const optimizedRef = useMemo(
    () =>
      optimizeNozzleBandLayout(
        bodyLengthMm,
        rulePolicy,
        setpointC,
        toleranceProfile,
        supplier,
        bagueThermalBridge,
        gripacimGrease
      ),
    [
      bodyLengthMm,
      rulePolicy,
      setpointC,
      toleranceProfile,
      supplier,
      bagueThermalBridge,
      gripacimGrease,
    ]
  );

  // Abaque spacing sweep
  const spacingSweep = useMemo(
    () =>
      computeMaxSpacingSweep(
        sweepFollowerMm,
        sweepThcPct,
        setpointC,
        supplier,
        gripacimGrease
      ),
    [sweepFollowerMm, sweepThcPct, setpointC, supplier, gripacimGrease]
  );

  // ROI dynamic computation
  const roiStats = useMemo(() => {
    let oldZonesTotal = 0;
    let newZonesTotal = 0;
    const rows = DEPLOYMENT_MATRIX_P38.map((r) => {
      const oldUnits = (r.oldNbEasy + r.oldNbTech) * volumeMultiplier;
      const newUnits = (r.newNbEasy + r.newNbTech) * volumeMultiplier;
      oldZonesTotal += oldUnits * r.oldZones;
      newZonesTotal += newUnits * r.newZones;
      const oldCost = r.oldCostEur * volumeMultiplier;
      const newCost = r.newCostEur * volumeMultiplier;
      return {
        ...r,
        scaledOldCost: oldCost,
        scaledNewCost: newCost,
      };
    });

    const hardwareOldEur = OFFICIAL_2019_SUMMARY.oldTotalCostEur * volumeMultiplier;
    const hardwareNewEur = OFFICIAL_2019_SUMMARY.newTotalCostEur * volumeMultiplier;
    const hardwareSavingEur = hardwareOldEur - hardwareNewEur;
    const zonesSaved = Math.max(0, Math.round(oldZonesTotal - newZonesTotal));
    const cablingSavingEur = zonesSaved * extraZoneSavingEur;
    const totalAnnualSavingEur = hardwareSavingEur + cablingSavingEur;

    return {
      rows,
      hardwareOldEur,
      hardwareNewEur,
      hardwareSavingEur,
      zonesSaved,
      cablingSavingEur,
      totalAnnualSavingEur,
      totalNozzles: Math.round(OFFICIAL_2019_SUMMARY.totalNozzles * volumeMultiplier),
    };
  }, [volumeMultiplier, extraZoneSavingEur]);

  const handleApplyOptimizer = (policyOverride?: RulePolicyMode) => {
    const targetPolicy = policyOverride ?? rulePolicy;
    if (policyOverride) setRulePolicy(policyOverride);
    const opt = optimizeNozzleBandLayout(
      bodyLengthMm,
      targetPolicy,
      setpointC,
      toleranceProfile,
      supplier,
      bagueThermalBridge,
      gripacimGrease
    );
    setHeatingMode('multizone');
    setBands(opt.bands);
    setTipOffsetMm(opt.tipOffsetMm);
    setGapsBetweenMm(opt.gapsBetweenMm);
  };

  const handleLoadTrial = (trial: BenchmarkTrialPreset) => {
    setBodyLengthMm(trial.bodyLengthMm);
    setHeatingMode(trial.heatingMode);
    setSupplier(trial.supplier);
    setBands(trial.bands.map((b) => ({ ...b })));
    setTipOffsetMm(trial.tipOffsetMm);
    setGapsBetweenMm([...trial.gapsBetweenMm]);
    setBagueThermalBridge(trial.bagueThermalBridge);
    setGripacimGrease(trial.gripacimGrease);
    setProtectiveTube(trial.protectiveTube);
    setHorizontalMount(trial.horizontalMount);
    setExcessTape3M(trial.excessTape3M);
    setActiveTab('bench');
  };

  const handleUpdateBand = (idx: number, patch: Partial<BandConfigInput>) => {
    setBands((prev) => prev.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
  };

  const handleSetZoneCount = (count: 1 | 2 | 3) => {
    setHeatingMode('multizone');
    const avail = Math.max(60, bodyLengthMm - tipOffsetMm);
    const heights = ZOPPAS_B37_BANDS.map((b) => b.heightMm);
    const pickFittingHeight = (targetMm: number) =>
      [...heights].reverse().find((h) => h <= targetMm) ?? 50;

    if (count === 1) {
      const h1 = bands[0]?.heightMm ?? 50;
      setBands([{ heightMm: h1 <= avail ? h1 : 50, thcPosPct: bands[0]?.thcPosPct ?? 20 }]);
      setGapsBetweenMm([]);
      return;
    }

    if (count === 2) {
      const h1 = bands[0]?.heightMm ?? 50;
      const targetH2 = Math.max(50, avail - h1 - 110);
      const h2 =
        bands[1] && h1 + bands[1].heightMm <= avail
          ? bands[1].heightMm
          : pickFittingHeight(targetH2);
      const rem = Math.max(0, avail - h1 - h2);
      const gap1 = Math.min(80, Math.max(0, Math.round(rem * 0.5)));
      setBands([
        { heightMm: h1, thcPosPct: bands[0]?.thcPosPct ?? 20 },
        { heightMm: h2, thcPosPct: bands[1]?.thcPosPct ?? 50 },
      ]);
      setGapsBetweenMm([gap1]);
      return;
    }

    // 3 colliers
    const h1 = 50;
    const targetCoreEach = Math.max(50, (avail - h1 - 180) / 2);
    const coreH = pickFittingHeight(targetCoreEach);
    const totalBands = h1 + coreH * 2;
    const rem = Math.max(0, avail - totalBands);
    const g1 = Math.min(80, Math.max(0, Math.round(rem * 0.34)));
    const g2 = Math.min(100, Math.max(0, Math.round(rem * 0.36)));
    setBands([
      { heightMm: h1, thcPosPct: bands[0]?.thcPosPct ?? 20 },
      { heightMm: bands[1]?.heightMm && totalBands <= avail ? bands[1].heightMm : coreH, thcPosPct: bands[1]?.thcPosPct ?? 50 },
      { heightMm: bands[2]?.heightMm ?? coreH, thcPosPct: bands[2]?.thcPosPct ?? 50 },
    ]);
    setGapsBetweenMm([g1, g2]);
  };

  const handleAddBand = () => {
    if (bands.length >= 3) return;
    handleSetZoneCount((bands.length + 1) as 2 | 3);
  };

  const handleRemoveBand = (idx: number) => {
    if (bands.length <= 1) return;
    const nextBands = bands.filter((_, i) => i !== idx);
    const nextGaps = gapsBetweenMm.filter((_, i) => i !== Math.min(idx - 1, gapsBetweenMm.length - 1));
    setBands(nextBands);
    setGapsBetweenMm(nextGaps.slice(0, Math.max(0, nextBands.length - 1)));
  };

  const handleExportCsv = () => {
    const header = 'Position_x_mm;Temp_Active_C;Temp_BancSec_C;Temp_PlastiqueFlux_C;Temp_Monozone_C;Zone\n';
    const body = simResult.profile
      .map(
        (p) =>
          `${p.xMm};${p.tempC};${p.dryBenchTempC};${p.flowingTempC};${p.monoTempC};${p.zoneLabel}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `banc-chauffe-buse-L${Math.round(bodyLengthMm)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart geometry constants
  const chartW = 860;
  const chartH = 260;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const yMin = Math.min(
    180,
    Math.floor((Math.min(simResult.tMinChannelC, simResult.dryBenchMinC, simResult.flowingMinC) - 12) / 10) * 10
  );
  const yMax = Math.max(300, Math.ceil((simResult.tMaxChannelC + 14) / 10) * 10);
  const xToPx = (x: number) => padL + (x / Math.max(1, simResult.bodyLengthMm)) * plotW;
  const yToPx = (t: number) => padT + (1 - (t - yMin) / Math.max(1, yMax - yMin)) * plotH;

  const multiPath = useMemo(() => {
    if (simResult.profile.length === 0) return '';
    return simResult.profile
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xToPx(p.xMm).toFixed(1)} ${yToPx(p.tempC).toFixed(1)}`)
      .join(' ');
  }, [simResult.profile, yMin, yMax, simResult.bodyLengthMm]);

  const flowComparePath = useMemo(() => {
    if (simResult.profile.length === 0) return '';
    return simResult.profile
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${xToPx(p.xMm).toFixed(1)} ${yToPx(
            plasticFlowEnabled ? p.dryBenchTempC : p.flowingTempC
          ).toFixed(1)}`
      )
      .join(' ');
  }, [simResult.profile, yMin, yMax, simResult.bodyLengthMm, plasticFlowEnabled]);

  const monoPath = useMemo(() => {
    if (simResult.profile.length === 0) return '';
    return simResult.profile
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${xToPx(p.xMm).toFixed(1)} ${yToPx(p.monoTempC).toFixed(1)}`
      )
      .join(' ');
  }, [simResult.profile, yMin, yMax, simResult.bodyLengthMm]);

  const hoveredPoint =
    hoverIdx !== null && simResult.profile[hoverIdx] ? simResult.profile[hoverIdx] : null;

  const filteredTrials = useMemo(
    () =>
      trialFilter === 'ALL'
        ? BENCHMARK_TRIALS
        : BENCHMARK_TRIALS.filter((t) => t.acte === trialFilter),
    [trialFilter]
  );

  const filteredRawTrials = useMemo(() => {
    const q = rawSearch.trim().toLowerCase();
    return ALL_RAW_TRIALS.filter((row) => {
      if (trialFilter !== 'ALL' && trialFilter !== 'Déploiement' && row.acte !== trialFilter) {
        return false;
      }
      if (rawZFilter !== 'ALL' && row.zMm !== rawZFilter) return false;
      if (!q) return true;
      return (
        row.code.toLowerCase().includes(q) ||
        row.config.toLowerCase().includes(q) ||
        `z${row.zMm}`.includes(q)
      );
    });
  }, [trialFilter, rawZFilter, rawSearch]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Strip */}
      <header className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Methods Office · CR Chauffe Buses B Ø37 Multizone</span>
            <span aria-hidden="true">·</span>
            <span>135 essais Acte 1 &amp; 2</span>
            <span aria-hidden="true">·</span>
            <span>Zoppas &amp; Acim Jouanin</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 text-balance">
            Banc d’Essai Virtuel · Chauffe Buse Multizone
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Modélisation 1D calibrée sur les 135 essais HotRunner pour anticiper l’espacement max entre
            colliers, les pics de température selon la position du thermocouple (THC) et les gains
            annuels par tranche de longueur.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenInteractiveProduct && (
            <button
              type="button"
              onClick={onOpenInteractiveProduct}
              className="px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Interactive Product →
            </button>
          )}
          {onOpenLzBending && (
            <button
              type="button"
              onClick={onOpenLzBending}
              className="px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ouvrir L/Z &amp; Flexion →
            </button>
          )}
          {onSendToDilatation && (
            <button
              type="button"
              onClick={() =>
                onSendToDilatation(
                  setpointC,
                  Math.round(bodyLengthMm),
                  `Buse B L=${Math.round(bodyLengthMm)} mm`
                )
              }
              className="px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Envoyer vers Dilatation ΔL →
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter Profil CSV</span>
          </button>
        </div>
      </header>

      {/* Segmented Navigation Tabs */}
      <nav
        aria-label="Modules du banc d'essai"
        className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-300 rounded-xl overflow-x-auto shadow-xs"
      >
        {(
          [
            { id: 'bench', label: '1. Banc Virtuel' },
            { id: 'protocol', label: '2. Protocole de départ' },
            { id: 'optimized', label: '3. Protocole optimisé' },
            { id: 'cpk', label: '4. Statistiques & Cpk' },
            { id: 'abaque', label: '5. Abaque Espacement' },
            { id: 'gains', label: '6. Matrice Gains (1 799)' },
            { id: 'trials', label: `7. Journal Essais (${ALL_RAW_TRIALS.length})` },
            { id: 'analysis', label: '8. Analyse THC & Flux' },
          ] as { id: BenchTabId; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0B192C] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: VIRTUAL TEST BENCH */}
      {activeTab === 'bench' && (
        <div className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Parameter Console */}
          <aside className="xl:col-span-4 bg-white border border-slate-300 rounded-2xl p-5 space-y-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-700" />
                <h2 className="text-sm font-extrabold text-slate-950">
                  Paramètres du Banc Buse B Ø37
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleApplyOptimizer()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-white bg-sky-700 hover:bg-sky-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto-Optimiser</span>
              </button>
            </div>

            {/* Nozzle length & standards */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="bench-lcb" className="font-bold text-slate-800">
                  Longueur corps de buse L_CB (à froid)
                </label>
                <span className="font-mono font-extrabold text-sky-800 tabular-nums">
                  {bodyLengthMm.toFixed(1)} mm
                </span>
              </div>
              <input
                id="bench-lcb"
                type="range"
                min={46}
                max={1200}
                step={0.5}
                value={bodyLengthMm}
                onChange={(e) => setBodyLengthMm(Number(e.target.value))}
                className="w-full accent-sky-700 cursor-pointer"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {BENCH_NOZZLE_STANDARDS.map((std) => {
                  const active = Math.abs(bodyLengthMm - std.bodyLengthColdMm) < 2;
                  return (
                    <button
                      key={std.id}
                      type="button"
                      onClick={() => {
                        setBodyLengthMm(std.bodyLengthColdMm);
                        const opt = optimizeNozzleBandLayout(
                          std.bodyLengthColdMm,
                          rulePolicy,
                          setpointC,
                          toleranceProfile,
                          supplier,
                          bagueThermalBridge,
                          gripacimGrease
                        );
                        setBands(opt.bands);
                        setTipOffsetMm(opt.tipOffsetMm);
                        setGapsBetweenMm(opt.gapsBetweenMm);
                      }}
                      className={`px-2 py-1.5 text-[11px] font-mono font-bold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      Z{std.zMm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Policy & Tolerance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  Règle d’espacement
                </label>
                <select
                  value={rulePolicy}
                  onChange={(e) => handleApplyOptimizer(e.target.value as RulePolicyMode)}
                  className="w-full px-2.5 py-2 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
                >
                  <option value="direction_final">Direction 26/11/2020 (80/100/100)</option>
                  <option value="strict_40_60_80">Stricte Photos (40–60 / 60–80)</option>
                  <option value="technical_max">Technique Max Essais (124/100/120)</option>
                  <option value="legacy_std">Standard Historique (~55 mm)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700">
                  Tolérance matière
                </label>
                <select
                  value={toleranceProfile}
                  onChange={(e) => setToleranceProfile(e.target.value as ToleranceProfileId)}
                  className="w-full px-2.5 py-2 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
                >
                  <option value="hotrunner_20">±20 °C (Postulat HotRunner p.12)</option>
                  <option value="standard_25">±25 °C (Matière peu exigeante)</option>
                  <option value="strict_15">±15 °C (Matière technique PA66/POM)</option>
                </select>
              </div>
            </div>

            {/* Setpoint + Mode + Supplier */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-700">Consigne</span>
                  <span className="font-mono font-extrabold text-slate-950 tabular-nums">
                    {setpointC} °C
                  </span>
                </div>
                <input
                  type="range"
                  min={190}
                  max={330}
                  step={5}
                  value={setpointC}
                  onChange={(e) => setSetpointC(Number(e.target.value))}
                  className="w-full accent-orange-600 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] font-bold text-slate-700">
                  Fournisseur colliers
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 border border-slate-300 rounded-lg">
                  {(['zoppas', 'acim'] as SupplierType[]).map((sup) => (
                    <button
                      key={sup}
                      type="button"
                      onClick={() => setSupplier(sup)}
                      className={`py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        supplier === sup
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {sup === 'zoppas' ? 'Zoppas' : 'Acim J.'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Heating Mode + Tip Family */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="block text-[11px] font-bold text-slate-700">Technologie</span>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 border border-slate-300 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setHeatingMode('multizone')}
                    className={`py-1.5 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                      heatingMode === 'multizone'
                        ? 'bg-sky-700 text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    Multizone
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeatingMode('monozone')}
                    className={`py-1.5 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                      heatingMode === 'monozone'
                        ? 'bg-amber-700 text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    Spirale Mono
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] font-bold text-slate-700">Embout Ø22</span>
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 border border-slate-300 rounded-lg">
                  {(['EASYTIP', 'TECHTIP'] as const).map((fam) => (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => setTipFamily(fam)}
                      className={`py-1.5 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                        tipFamily === fam
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {fam}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Pont Thermique Embout <-> Moule */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900">Pont Thermique Embout ↔ Moule</span>
                <span className="font-mono font-bold text-sky-800 tabular-nums">
                  −{simResult.tipBridgeLossW.toFixed(0)} W
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-0.5 bg-white border border-slate-300 rounded-lg">
                {(
                  [
                    { id: 'insulated', label: 'Isolé' },
                    { id: 'nominal', label: 'Nominal' },
                    { id: 'strong', label: 'Contact fort' },
                  ] as { id: TipBridgeLevel; label: string }[]
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setTipBridgeLevel(lvl.id)}
                    className={`py-1 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                      tipBridgeLevel === lvl.id
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">Température Moule (bague)</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{moldTempC} °C</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={moldTempC}
                  onChange={(e) => setMoldTempC(Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>
            </div>

            {/* Plastique dans la buse (Banc sec vs Flux matière) */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  Plastique dans le canal Ø21
                </span>
                <span className="text-[11px] font-mono font-bold text-emerald-700 tabular-nums">
                  {simResult.advectionGapGainC >= 0 ? '+' : ''}
                  {simResult.advectionGapGainC.toFixed(1)} °C min
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1 p-0.5 bg-white border border-slate-300 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPlasticFlowEnabled(false)}
                  className={`py-1.5 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                    !plasticFlowEnabled
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Banc sec (Air 0 g/s)
                </button>
                <button
                  type="button"
                  onClick={() => setPlasticFlowEnabled(true)}
                  className={`py-1.5 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                    plasticFlowEnabled
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Flux Plastique
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                    Matière injectée
                  </label>
                  <select
                    value={resinId}
                    onChange={(e) => setResinId(e.target.value as ResinFlowSpec['id'])}
                    className="w-full px-2 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 rounded-md"
                  >
                    {RESIN_FLOW_PROFILES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 mb-0.5">
                    <span>Débit moyen</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {flowRateGPerSec} g/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    step={1}
                    value={flowRateGPerSec}
                    onChange={(e) => setFlowRateGPerSec(Number(e.target.value))}
                    className="w-full accent-emerald-700 cursor-pointer mt-1.5"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{selectedResin.description}</p>
            </div>

            {/* Band Builder (1 to 3 zones) */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-slate-900">
                  {heatingMode === 'monozone'
                    ? 'Spirale Monozone (817019_BANC_CBMOx)'
                    : `Configuration Colliers (${bands.length} zone${bands.length > 1 ? 's' : ''})`}
                </h3>
                {bands.length < 3 && (
                  <button
                    type="button"
                    onClick={handleAddBand}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Ajouter zone</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 border border-slate-300 rounded-lg">
                {([1, 2, 3] as const).map((cnt) => {
                  const active = heatingMode === 'multizone' && bands.length === cnt;
                  return (
                    <button
                      key={`zcnt-${cnt}`}
                      type="button"
                      onClick={() => handleSetZoneCount(cnt)}
                      className={`py-1.5 text-[11px] font-bold rounded-md whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {cnt} Collier{cnt > 1 ? 's' : ''}
                    </button>
                  );
                })}
              </div>

              {heatingMode === 'monozone' ? (
                <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-950 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold">Spirale à Pas Variable (Base 817019)</p>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setMonoConfig(DEFAULT_MONOZONES_CONFIG)}
                        className={`px-2 py-1 text-[10px] font-bold rounded border cursor-pointer ${
                          monoConfig.midBoostTurns === 0 && monoConfig.bodyPitchMm === 70
                            ? 'bg-amber-800 text-white border-amber-800'
                            : 'bg-white text-amber-900 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        Origine 817019
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setMonoConfig({
                            ...DEFAULT_MONOZONES_CONFIG,
                            midBoostTurns: 5,
                            midBoostPitchMm: 12,
                            midBoostCenterPct: 52,
                          })
                        }
                        className={`px-2 py-1 text-[10px] font-bold rounded border cursor-pointer ${
                          monoConfig.midBoostTurns === 5
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-50'
                        }`}
                      >
                        +5 spires milieu
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 bg-white border border-amber-200 rounded-lg p-2.5">
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">Pas corps central</span>
                        <span className="font-mono font-bold text-slate-950 tabular-nums">
                          {monoConfig.bodyPitchMm} mm
                        </span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={90}
                        step={5}
                        value={monoConfig.bodyPitchMm}
                        onChange={(e) =>
                          setMonoConfig((prev) => ({ ...prev, bodyPitchMm: Number(e.target.value) }))
                        }
                        className="w-full accent-amber-700 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-0.5 pt-1 border-t border-amber-100">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-emerald-900">
                          Spires serrées ajoutées au milieu
                        </span>
                        <span className="font-mono font-extrabold text-emerald-800 tabular-nums">
                          +{monoConfig.midBoostTurns} spires
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={10}
                        step={1}
                        value={monoConfig.midBoostTurns}
                        onChange={(e) =>
                          setMonoConfig((prev) => ({
                            ...prev,
                            midBoostTurns: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-emerald-700 cursor-pointer"
                      />
                    </div>

                    {monoConfig.midBoostTurns > 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-600">
                            <span>Pas milieu</span>
                            <span className="font-mono font-bold text-slate-900">
                              {monoConfig.midBoostPitchMm} mm
                            </span>
                          </div>
                          <input
                            type="range"
                            min={6}
                            max={25}
                            step={1}
                            value={monoConfig.midBoostPitchMm}
                            onChange={(e) =>
                              setMonoConfig((prev) => ({
                                ...prev,
                                midBoostPitchMm: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-emerald-700 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-600">
                            <span>Position</span>
                            <span className="font-mono font-bold text-slate-900">
                              {monoConfig.midBoostCenterPct}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={30}
                            max={75}
                            step={1}
                            value={monoConfig.midBoostCenterPct}
                            onChange={(e) =>
                              setMonoConfig((prev) => ({
                                ...prev,
                                midBoostCenterPct: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-emerald-700 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-amber-100">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-600">
                          <span>Tête (pas 5mm)</span>
                          <span className="font-mono font-bold">{monoConfig.frontTurns} sp.</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={6}
                          step={1}
                          value={monoConfig.frontTurns}
                          onChange={(e) =>
                            setMonoConfig((prev) => ({
                              ...prev,
                              frontTurns: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-amber-700 cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-600">
                          <span>Arrière DI (7mm)</span>
                          <span className="font-mono font-bold">{monoConfig.rearTurns} sp.</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={4}
                          step={1}
                          value={monoConfig.rearTurns}
                          onChange={(e) =>
                            setMonoConfig((prev) => ({
                              ...prev,
                              rearTurns: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-amber-700 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Live Developed Length L_spire + W/kg Summary */}
                  <div className="grid grid-cols-2 gap-2 bg-white border border-amber-300 rounded-lg p-2.5 font-mono tabular-nums">
                    <div>
                      <p className="text-[10px] font-sans font-bold text-slate-600">
                        Longueur spire totale
                      </p>
                      <p className="text-sm font-extrabold text-slate-950">
                        {simResult.monoSpiral.totalSpiralLengthMm} mm
                      </p>
                      <p className="text-[10px] text-amber-800">
                        {simResult.monoSpiral.totalSpiralLengthM.toFixed(2)} m ·{' '}
                        {simResult.monoSpiral.totalTurns} spires
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-sans font-bold text-slate-600">
                        Puissance / Masse acier
                      </p>
                      <p className="text-sm font-extrabold text-sky-900">
                        {simResult.monoSpiral.wPerKg} W/kg
                      </p>
                      <p className="text-[10px] text-slate-700">
                        {simResult.monoSpiral.estimatedPowerW} W · {simResult.steelMassKg.toFixed(2)} kg
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-amber-900 leading-snug">
                    Régulation par 1 THC à X1 = 40 mm. Cliquez sur 1, 2 ou 3 Colliers ci-dessus pour repasser en Multizone.
                  </p>
                </div>
              ) : (
                <>

              <div className="space-y-3">
                {bands.map((band, idx) => {
                  const spec = getBandSpec(band.heightMm);
                  const placement = simResult.placements[idx];
                  const gapAfterVal = gapsBetweenMm[idx] ?? 70;
                  return (
                    <div
                      key={`band-cfg-${idx}`}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          {idx === 0 ? 'CC1 · Collier de Tête' : `CC${idx + 1} · Collier Cœur`}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-bold text-slate-600 tabular-nums">
                            {spec.powerW} W · {spec.costEur.toFixed(1)} €
                          </span>
                          {bands.length > 1 && idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveBand(idx)}
                              aria-label="Supprimer ce collier"
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                            Hauteur collier
                          </label>
                          <select
                            value={band.heightMm}
                            onChange={(e) =>
                              handleUpdateBand(idx, { heightMm: Number(e.target.value) })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-md"
                          >
                            {ZOPPAS_B37_BANDS.map((z) => (
                              <option key={z.id} value={z.heightMm}>
                                H{z.heightMm} mm ({z.costEur} €)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 mb-0.5">
                            <span>Pos. THC</span>
                            <span className="font-mono font-bold text-sky-800 tabular-nums">
                              {band.thcPosPct}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={90}
                            step={1}
                            value={band.thcPosPct}
                            onChange={(e) =>
                              handleUpdateBand(idx, { thcPosPct: Number(e.target.value) })
                            }
                            className="w-full accent-sky-700 cursor-pointer mt-1"
                          />
                        </div>
                      </div>

                      {placement && (
                        <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums pt-1 border-t border-slate-200/80">
                          <span>
                            Pic: <strong className="text-slate-950">{placement.peakTempC} °C</strong>
                          </span>
                          <span>
                            Charge: <strong>{placement.dutyCyclePct}%</strong>
                          </span>
                        </div>
                      )}

                      {idx < bands.length - 1 && (
                        <div className="pt-2 border-t border-dashed border-slate-300 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-sky-900">
                              Espacement e{idx + 1} (CC{idx + 1} → CC{idx + 2})
                            </span>
                            <span className="font-mono font-extrabold text-sky-800 tabular-nums">
                              {gapAfterVal} mm
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={240}
                            step={1}
                            value={gapAfterVal}
                            onChange={(e) => {
                              const next = [...gapsBetweenMm];
                              next[idx] = Number(e.target.value);
                              setGapsBetweenMm(next);
                            }}
                            className="w-full accent-sky-600 cursor-pointer"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs px-3 py-2 bg-slate-100 rounded-lg font-mono tabular-nums">
                <span className="font-semibold text-slate-700">Espace restant vers DI :</span>
                <span
                  className={`font-extrabold ${
                    simResult.computedGapToDiMm < 0
                      ? 'text-red-700'
                      : simResult.computedGapToDiMm > 120
                      ? 'text-red-700'
                      : simResult.computedGapToDiMm > 100
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {simResult.computedGapToDiMm.toFixed(1)} mm
                </span>
              </div>
                </>
              )}
            </div>
          </aside>

          {/* Right Main Stage: KPIs + Interactive CAD/IR SVG + Temperature Profile */}
          <div className="xl:col-span-8 space-y-5">
            {/* KPI Ribbon */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-xs">
                <p className="text-[11px] font-bold text-slate-500">Plage canal matière</p>
                <p className="text-lg font-extrabold font-mono tabular-nums text-slate-950 mt-1">
                  {simResult.tMinChannelC.toFixed(0)}–{simResult.tMaxChannelC.toFixed(0)} °C
                </p>
                <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                  Cible {simResult.toleranceBandLowC}..{simResult.toleranceBandHighC} °C
                </p>
              </div>

              <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-xs">
                <p className="text-[11px] font-bold text-slate-500">Pic collier tête</p>
                <p
                  className={`text-lg font-extrabold font-mono tabular-nums mt-1 ${
                    simResult.tHeadPeakC > 280
                      ? 'text-red-700'
                      : simResult.tHeadPeakC > 272
                      ? 'text-amber-700'
                      : 'text-slate-950'
                  }`}
                >
                  {simResult.tHeadPeakC.toFixed(1)} °C
                </p>
                <p className="text-[11px] text-slate-600">
                  {heatingMode === 'monozone'
                    ? 'Spirale 4×pas 5 mm'
                    : bands[0]?.heightMm === 50
                    ? 'CC50 < 275 °C OK'
                    : 'Alerte CC90 > 275 °C'}
                </p>
              </div>

              <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-xs">
                <p className="text-[11px] font-bold text-slate-500">Perte Embout→Moule</p>
                <p className="text-lg font-extrabold font-mono tabular-nums text-sky-800 mt-1">
                  −{simResult.tipBridgeLossW.toFixed(0)} W
                </p>
                <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                  Moule {moldTempC} °C · {tipBridgeLevel === 'insulated' ? 'Isolé' : tipBridgeLevel === 'strong' ? 'Fort' : 'Nominal'}
                </p>
              </div>

              <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-xs">
                <p className="text-[11px] font-bold text-slate-500">Advection Plastique</p>
                <p className="text-lg font-extrabold font-mono tabular-nums text-emerald-700 mt-1">
                  +{simResult.advectionGapGainC.toFixed(1)} °C
                </p>
                <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                  Sec {simResult.dryBenchMinC.toFixed(0)}° / Flux {simResult.flowingMinC.toFixed(0)}°
                </p>
              </div>

              <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-xs">
                <p className="text-[11px] font-bold text-slate-500">Chauffe / W·kg</p>
                <p className="text-lg font-extrabold font-mono tabular-nums text-slate-950 mt-1">
                  {simResult.heatUpTimeMin} min · {simResult.installedWPerKg} W/kg
                </p>
                <p className="text-[11px] text-slate-600 font-mono tabular-nums truncate">
                  {heatingMode === 'monozone'
                    ? `L_spire ${simResult.monoSpiral.totalSpiralLengthM.toFixed(2)} m · ${simResult.steelMassKg.toFixed(2)} kg`
                    : `${simResult.installedPowerW} W · ${simResult.steelMassKg.toFixed(2)} kg · ${simResult.totalHardwareCostEur.toFixed(0)} €`}
                </p>
              </div>

              <div className="bg-white border border-slate-300 rounded-xl p-3.5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-bold text-slate-500">Verdict &amp; C_pk</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('cpk')}
                    className="text-[10px] font-mono font-bold text-sky-800 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Cpk {liveCpk.cpk.toFixed(2)} →
                  </button>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  {simResult.verdict === 'Conforme' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle
                      className={`w-5 h-5 shrink-0 ${
                        simResult.verdict === 'Non conforme' ? 'text-red-600' : 'text-amber-600'
                      }`}
                    />
                  )}
                  <span
                    className={`text-sm font-extrabold ${
                      simResult.verdict === 'Conforme'
                        ? 'text-emerald-700'
                        : simResult.verdict === 'Non conforme'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {simResult.verdict}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 truncate font-mono tabular-nums">
                  T_min {simResult.tGapMinC.toFixed(1)}° · C_pk {liveCpk.cpk.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Interactive Virtual Nozzle + IR Thermal Camera Stage */}
            <section className="bg-[#0B192C] text-white border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Banc Physique &amp; Caméra Infrarouge Virtuelle (Embout x=0 → Distributeur DI x={simResult.bodyLengthMm.toFixed(0)} mm)
                  </h2>
                  <p className="text-xs text-slate-300">
                    {simResult.verdictSummary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showProtocolHoles}
                      onChange={() => setShowProtocolHoles((v) => !v)}
                      className="rounded border-slate-500 text-sky-400"
                    />
                    <span>Trous Protocole X1..X18</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span>Moule {moldTempC} °C</span>
                    <span className="inline-block w-20 h-2.5 rounded-full bg-gradient-to-r from-blue-600 via-emerald-400 via-amber-400 to-red-600" />
                    <span>&gt;295 °C</span>
                  </div>
                </div>
              </div>

              {/* Nozzle Cross-Section + Thermal Heatmap + Dimensional Callouts SVG */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 900 215"
                  className="w-full min-w-[680px] h-auto select-none"
                  role="img"
                  aria-label="Schéma thermique interactif de la buse et des colliers"
                >
                  <defs>
                    <linearGradient id="nozzleIrGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      {simResult.profile
                        .filter((_, idx) => idx % Math.max(1, Math.floor(simResult.profile.length / 40)) === 0)
                        .map((pt, i) => (
                          <stop
                            key={`stop-${i}`}
                            offset={`${(pt.xMm / Math.max(1, simResult.bodyLengthMm)) * 100}%`}
                            stopColor={irTempColor(pt.tempC, setpointC)}
                          />
                        ))}
                    </linearGradient>
                    <linearGradient id="nozzleCylShade" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#0F172A" stopOpacity="0.25" />
                      <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.22" />
                      <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.02" />
                      <stop offset="88%" stopColor="#020617" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#020617" stopOpacity="0.46" />
                    </linearGradient>
                    <clipPath id="nozzleBodyClip">
                      <rect x={115} y={74} width={680} height={56} rx={2} />
                    </clipPath>
                  </defs>

                  {/* Coordinate mapping: x=0 at px 115, x=L at px 795 (length 680px) */}
                  {(() => {
                    const bx0 = 115;
                    const bw = 680;
                    const scaleX = (mm: number) =>
                      bx0 + (Math.max(0, Math.min(simResult.bodyLengthMm, mm)) / Math.max(1, simResult.bodyLengthMm)) * bw;

                    return (
                      <>
                        {/* Mold Cold Sink / Thermal Ring on Left */}
                        <rect
                          x={35}
                          y={54}
                          width={58}
                          height={96}
                          rx={4}
                          fill="#1E3A5F"
                          stroke="#38BDF8"
                          strokeWidth={1.5}
                        />
                        <text x={64} y={96} textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="700">
                          Moule
                        </text>
                        <text x={64} y={112} textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="monospace">
                          {moldTempC} °C
                        </text>

                        {/* Embout / Bague Thermique + Pont thermique flux */}
                        <polygon
                          points="93,86 115,74 115,130 93,118"
                          fill="#94A3B8"
                          stroke="#E2E8F0"
                          strokeWidth={1}
                        />
                        <text x={96} y={42} textAnchor="middle" fill="#94A3B8" fontSize="10">
                          Embout {tipFamily}
                        </text>
                        <line
                          x1={108}
                          y1={146}
                          x2={72}
                          y2={146}
                          stroke="#38BDF8"
                          strokeWidth={tipBridgeLevel === 'strong' ? 2.5 : tipBridgeLevel === 'nominal' ? 1.8 : 1}
                          strokeDasharray={tipBridgeLevel === 'insulated' ? '3 3' : undefined}
                        />
                        <polygon points="72,146 79,142 79,150" fill="#38BDF8" />
                        <text x={80} y={163} textAnchor="middle" fill="#7DD3FC" fontSize="9.5" fontFamily="monospace">
                          Pont −{simResult.tipBridgeLossW.toFixed(0)} W
                        </text>

                        {/* Nozzle Body Ø37 with IR Thermal Gradient + 3D Cylindrical Shading */}
                        <rect
                          x={bx0}
                          y={74}
                          width={bw}
                          height={56}
                          rx={2}
                          fill="url(#nozzleIrGrad)"
                        />
                        <rect
                          x={bx0}
                          y={74}
                          width={bw}
                          height={56}
                          rx={2}
                          fill="url(#nozzleCylShade)"
                          stroke="#CBD5E1"
                          strokeWidth={1.5}
                        />
                        {/* Inner Bore Ø21 */}
                        <rect
                          x={bx0}
                          y={92}
                          width={bw}
                          height={20}
                          fill="#0F172A"
                          fillOpacity={plasticFlowEnabled ? 0.55 : 0.36}
                          stroke={plasticFlowEnabled ? '#34D399' : '#94A3B8'}
                          strokeDasharray="4 3"
                          strokeWidth={plasticFlowEnabled ? 1.1 : 0.8}
                        />
                        {plasticFlowEnabled &&
                          [0.14, 0.3, 0.46, 0.62, 0.78, 0.9].map((f) => {
                            const ax = bx0 + f * bw;
                            return (
                              <path
                                key={`flow-chev-${f}`}
                                d={`M ${ax + 8} 97 L ${ax} 102 L ${ax + 8} 107`}
                                fill="none"
                                stroke="#34D399"
                                strokeWidth={1.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            );
                          })}

                        {/* Heated Manifold DI on Right */}
                        <rect
                          x={bx0 + bw}
                          y={44}
                          width={82}
                          height={116}
                          rx={4}
                          fill="#7C2D12"
                          stroke="#F97316"
                          strokeWidth={1.5}
                        />
                        <text x={bx0 + bw + 41} y={96} textAnchor="middle" fill="#FED7AA" fontSize="11" fontWeight="700">
                          DI Chaud
                        </text>
                        <text
                          x={bx0 + bw + 41}
                          y={114}
                          textAnchor="middle"
                          fill="#FDBA74"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {gripacimGrease ? `${setpointC} °C` : `${setpointC - 6} °C`}
                        </text>

                        {/* Bague passe-fils thermal bridge indicator if active */}
                        {bagueThermalBridge && (
                          <g>
                            <rect
                              x={bx0 + bw - 28}
                              y={62}
                              width={14}
                              height={80}
                              fill="#38BDF8"
                              fillOpacity={0.35}
                              stroke="#38BDF8"
                              strokeDasharray="2 2"
                            />
                            <text
                              x={bx0 + bw - 21}
                              y={56}
                              textAnchor="middle"
                              fill="#7DD3FC"
                              fontSize="9"
                              fontWeight="700"
                            >
                              PTh -9°C
                            </text>
                          </g>
                        )}

                        {/* Optional Protocole1-PositionsTHC X1..X18 drillings */}
                        {showProtocolHoles && (() => {
                          const proto = PROTOCOL_CBMOX_DRILLINGS.reduce((best, cur) =>
                            Math.abs(cur.bodyLengthMultiMm - simResult.bodyLengthMm) <
                            Math.abs(best.bodyLengthMultiMm - simResult.bodyLengthMm)
                              ? cur
                              : best
                          );
                          const stations =
                            heatingMode === 'monozone' ? proto.monoStationsMm : proto.multiStationsMm;
                          const regSet =
                            heatingMode === 'monozone' ? proto.monoRegulatedXMm : proto.multiRegulatedXMm;
                          return (
                            <g>
                              {stations
                                .filter((xm) => xm <= simResult.bodyLengthMm + 2)
                                .map((xm, idx) => {
                                  const px = scaleX(xm);
                                  const isReg = regSet.some((r) => Math.abs(r - xm) < 1.5);
                                  return (
                                    <g key={`proto-hole-${idx}`}>
                                      <circle
                                        cx={px}
                                        cy={74}
                                        r={isReg ? 3.5 : 2.3}
                                        fill={isReg ? '#10B981' : '#94A3B8'}
                                        stroke="#0B192C"
                                        strokeWidth={0.8}
                                      />
                                      {(idx % 2 === 0 || isReg) && (
                                        <text
                                          x={px}
                                          y={62}
                                          textAnchor="middle"
                                          fill={isReg ? '#6EE7B7' : '#CBD5E1'}
                                          fontSize="8"
                                          fontFamily="monospace"
                                        >
                                          X{idx + 1}
                                        </text>
                                      )}
                                    </g>
                                  );
                                })}
                            </g>
                          );
                        })()}

                        {/* Monozone Helical Spiral (817019_BANC_CBMOx & Variable-Pitch) OR Multizone Bands */}
                        {heatingMode === 'monozone' ? (
                          (() => {
                            const L = Math.max(46, simResult.bodyLengthMm);
                            const yTop = 74;
                            const yBot = 130;
                            const yMid = (yTop + yBot) / 2;
                            const R = (yBot - yTop) / 2;
                            const steps = 16;

                            const frontSegs: string[] = [];
                            const midBoostFrontSegs: string[] = [];
                            const backSegs: string[] = [];

                            for (const t of simResult.monoSpiral.turns) {
                              const fPts: string[] = [];
                              for (let k = 0; k <= steps; k++) {
                                const frac = k / steps;
                                const theta = frac * Math.PI;
                                const xPx = scaleX(t.x0 + (t.xMid - t.x0) * frac);
                                const yPx = yMid - R * Math.cos(theta);
                                fPts.push(`${k === 0 ? 'M' : 'L'} ${xPx.toFixed(1)} ${yPx.toFixed(1)}`);
                              }
                              const fPath = fPts.join(' ');
                              frontSegs.push(fPath);
                              if (t.zone === 'mid_boost') midBoostFrontSegs.push(fPath);

                              const bPts: string[] = [];
                              for (let k = 0; k <= steps; k++) {
                                const frac = k / steps;
                                const theta = Math.PI + frac * Math.PI;
                                const xPx = scaleX(t.xMid + (t.x1 - t.xMid) * frac);
                                const yPx = yMid - R * Math.cos(theta);
                                bPts.push(`${k === 0 ? 'M' : 'L'} ${xPx.toFixed(1)} ${yPx.toFixed(1)}`);
                              }
                              backSegs.push(bPts.join(' '));
                            }

                            const frontD = frontSegs.join(' ');
                            const midBoostD = midBoostFrontSegs.join(' ');
                            const backD = backSegs.join(' ');
                            const monoThcPx = scaleX(Math.min(L - 4, 40));

                            return (
                              <g>
                                <text
                                  x={bx0 + bw / 2}
                                  y={52}
                                  textAnchor="middle"
                                  fill="#FCD34D"
                                  fontSize="11"
                                  fontWeight="800"
                                  fontFamily="monospace"
                                >
                                  Spirale Monozone · L_spire = {simResult.monoSpiral.totalSpiralLengthMm} mm ({simResult.monoSpiral.totalSpiralLengthM.toFixed(2)} m) · {simResult.monoSpiral.totalTurns} spires · {simResult.monoSpiral.wPerKg} W/kg
                                </text>
                                <g clipPath="url(#nozzleBodyClip)">
                                  {/* Faint back-half return behind cylinder */}
                                  <path
                                    d={backD}
                                    fill="none"
                                    stroke="#F59E0B"
                                    strokeWidth={1.6}
                                    strokeDasharray="3 3"
                                    strokeOpacity={0.22}
                                  />
                                  {/* Machined dark helical U-groove */}
                                  <path
                                    d={frontD}
                                    fill="none"
                                    stroke="#0B192C"
                                    strokeWidth={5.4}
                                    strokeOpacity={0.78}
                                    strokeLinecap="round"
                                  />
                                  {/* Metallic chamfer lip on right edge of groove */}
                                  <path
                                    d={frontD}
                                    transform="translate(1.3, 0)"
                                    fill="none"
                                    stroke="#E2E8F0"
                                    strokeWidth={1.2}
                                    strokeOpacity={0.55}
                                    strokeLinecap="round"
                                  />
                                  {/* Copper/amber heating coil inside groove */}
                                  <path
                                    d={frontD}
                                    fill="none"
                                    stroke="#F59E0B"
                                    strokeWidth={2.4}
                                    strokeLinecap="round"
                                  />
                                  {/* Mid-body tight-pitch cluster highlight */}
                                  {midBoostD && (
                                    <path
                                      d={midBoostD}
                                      fill="none"
                                      stroke="#34D399"
                                      strokeWidth={2.6}
                                      strokeLinecap="round"
                                    />
                                  )}
                                  {/* Specular filament highlight */}
                                  <path
                                    d={frontD}
                                    transform="translate(-0.35, -0.35)"
                                    fill="none"
                                    stroke="#FEF3C7"
                                    strokeWidth={0.9}
                                    strokeOpacity={0.85}
                                    strokeLinecap="round"
                                  />
                                </g>
                                {simResult.monoSpiral.midBoostStartMm !== null &&
                                  simResult.monoSpiral.midBoostEndMm !== null && (
                                    <g>
                                      <line
                                        x1={scaleX(simResult.monoSpiral.midBoostStartMm)}
                                        y1={66}
                                        x2={scaleX(simResult.monoSpiral.midBoostEndMm)}
                                        y2={66}
                                        stroke="#34D399"
                                        strokeWidth={2}
                                      />
                                      <text
                                        x={
                                          (scaleX(simResult.monoSpiral.midBoostStartMm) +
                                            scaleX(simResult.monoSpiral.midBoostEndMm)) /
                                          2
                                        }
                                        y={62}
                                        textAnchor="middle"
                                        fill="#6EE7B7"
                                        fontSize="9.5"
                                        fontWeight="700"
                                        fontFamily="monospace"
                                      >
                                        +{monoConfig.midBoostTurns} sp. ({monoConfig.midBoostPitchMm}mm)
                                      </text>
                                    </g>
                                  )}
                                {/* Machined DI collar flange step at right end */}
                                <rect
                                  x={bx0 + bw - 4}
                                  y={70}
                                  width={4}
                                  height={64}
                                  rx={1}
                                  fill="#CBD5E1"
                                  stroke="#475569"
                                  strokeWidth={0.8}
                                />
                                {/* Crisp cylinder silhouette outline over groove edges */}
                                <rect
                                  x={bx0}
                                  y={74}
                                  width={bw}
                                  height={56}
                                  rx={2}
                                  fill="none"
                                  stroke="#CBD5E1"
                                  strokeWidth={1.5}
                                />
                                {/* Monozone THC at X1 = 40 mm */}
                                <line
                                  x1={monoThcPx}
                                  y1={66}
                                  x2={monoThcPx}
                                  y2={146}
                                  stroke="#FFFFFF"
                                  strokeWidth={1.6}
                                  strokeDasharray="3 2"
                                />
                                <circle cx={monoThcPx} cy={146} r={4} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={1.2} />
                                <text
                                  x={monoThcPx + 6}
                                  y={162}
                                  textAnchor="start"
                                  fill="#FCD34D"
                                  fontSize="9.5"
                                  fontFamily="monospace"
                                >
                                  THC Mono X1=40 mm
                                </text>
                              </g>
                            );
                          })()
                        ) : (
                          <>
                            {/* Heater Bands + THC Markers */}
                            {simResult.placements.map((pl) => {
                              const x1 = scaleX(pl.startMm);
                              const x2 = scaleX(pl.endMm);
                              const w = Math.max(12, x2 - x1);
                              const thcPx = scaleX(pl.thcMm);
                              const bandColor = irTempColor(pl.peakTempC, setpointC);
                              return (
                                <g key={`svg-band-${pl.index}`}>
                                  <rect
                                    x={x1}
                                    y={66}
                                    width={w}
                                    height={72}
                                    rx={3}
                                    fill={bandColor}
                                    fillOpacity={0.32}
                                    stroke="#FACC15"
                                    strokeWidth={2}
                                  />
                                  <text
                                    x={x1 + w / 2}
                                    y={56}
                                    textAnchor="middle"
                                    fill="#FEF08A"
                                    fontSize="11"
                                    fontWeight="800"
                                    fontFamily="monospace"
                                  >
                                    CC{pl.index} H{pl.spec.heightMm}
                                  </text>
                                  {/* Thermocouple Pin */}
                                  <line
                                    x1={thcPx}
                                    y1={66}
                                    x2={thcPx}
                                    y2={146}
                                    stroke="#FFFFFF"
                                    strokeWidth={1.6}
                                    strokeDasharray="3 2"
                                  />
                                  <circle cx={thcPx} cy={146} r={4} fill="#38BDF8" stroke="#FFFFFF" strokeWidth={1.2} />
                                  <text
                                    x={thcPx}
                                    y={160}
                                    textAnchor="middle"
                                    fill="#7DD3FC"
                                    fontSize="9.5"
                                    fontFamily="monospace"
                                  >
                                    THC {pl.thcPosPct}%
                                  </text>
                                </g>
                              );
                            })}

                            {/* Gap Dimension Callout Arrows */}
                            {simResult.gapDiagnostics.map((gd, idx) => {
                              const startMm =
                                idx < simResult.placements.length - 1
                                  ? simResult.placements[idx].endMm
                                  : simResult.placements[simResult.placements.length - 1]?.endMm ?? 0;
                              const endMm =
                                idx < simResult.placements.length - 1
                                  ? simResult.placements[idx + 1].startMm
                                  : simResult.bodyLengthMm;
                              const gx1 = scaleX(startMm);
                              const gx2 = scaleX(endMm);
                              if (gx2 - gx1 < 8) return null;
                              const color =
                                gd.status === 'fail'
                                  ? '#F87171'
                                  : gd.status === 'warning'
                                  ? '#FBBF24'
                                  : '#34D399';
                              return (
                                <g key={`gap-dim-${gd.id}`}>
                                  <line
                                    x1={gx1}
                                    y1={182}
                                    x2={gx2}
                                    y2={182}
                                    stroke={color}
                                    strokeWidth={2}
                                  />
                                  <line x1={gx1} y1={174} x2={gx1} y2={190} stroke={color} strokeWidth={1.5} />
                                  <line x1={gx2} y1={174} x2={gx2} y2={190} stroke={color} strokeWidth={1.5} />
                                  <text
                                    x={(gx1 + gx2) / 2}
                                    y={177}
                                    textAnchor="middle"
                                    fill={color}
                                    fontSize="11"
                                    fontWeight="800"
                                    fontFamily="monospace"
                                  >
                                    {gd.lengthMm} mm
                                  </text>
                                  <text
                                    x={(gx1 + gx2) / 2}
                                    y={199}
                                    textAnchor="middle"
                                    fill="#CBD5E1"
                                    fontSize="9.5"
                                    fontFamily="monospace"
                                  >
                                    min {gd.minTempC}°C
                                  </text>
                                </g>
                              );
                            })}
                          </>
                        )}

                        {/* Central Bore Label rendered cleanly above outer bands/grooves */}
                        <text
                          x={bx0 + bw / 2}
                          y={106}
                          textAnchor="middle"
                          fill="#F8FAFC"
                          stroke="#0B192C"
                          strokeWidth={3.5}
                          paintOrder="stroke"
                          fontSize="10"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          {plasticFlowEnabled
                            ? `Flux ${selectedResin.label} (${flowRateGPerSec} g/s) DI → Embout`
                            : `Banc sec (Air statique) · Ø37 / Ø21 · L_CB = ${simResult.bodyLengthMm.toFixed(1)} mm`}
                        </text>
                      </>
                    );
                  })()}
                </svg>
              </div>
            </section>

            {/* Interactive SVG Temperature Profile Chart */}
            <section className="bg-white border border-slate-300 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">
                    Profil de Température Axial ({plasticFlowEnabled ? `Flux ${selectedResin.label}` : 'Banc sec 0 g/s'} · consigne {setpointC} °C)
                  </h2>
                  <p className="text-xs text-slate-600">
                    Survolez la courbe pour lire la température exacte au pas de 2 mm. Zone verte :
                    fenêtre admissible [{simResult.toleranceBandLowC} °C ; {simResult.toleranceBandHighC} °C].
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showFlowOverlay}
                      onChange={() => setShowFlowOverlay((v) => !v)}
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>
                      {plasticFlowEnabled
                        ? 'Superposer Banc Sec (0 g/s)'
                        : `Superposer Flux Plastique (${flowRateGPerSec} g/s)`}
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showMonoOverlay}
                      onChange={() => setShowMonoOverlay((v) => !v)}
                      className="rounded border-slate-300 text-sky-700"
                    />
                    <span>Superposer Spirale Monozone</span>
                  </label>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full min-w-[640px] h-auto cursor-crosshair"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const relX = ((e.clientX - rect.left) / rect.width) * chartW;
                    const frac = Math.max(0, Math.min(1, (relX - padL) / plotW));
                    const idx = Math.round(frac * (simResult.profile.length - 1));
                    setHoverIdx(idx);
                  }}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  {/* Tolerance Band Shading */}
                  <rect
                    x={padL}
                    y={yToPx(simResult.toleranceBandHighC)}
                    width={plotW}
                    height={Math.max(
                      2,
                      yToPx(simResult.toleranceBandLowC) - yToPx(simResult.toleranceBandHighC)
                    )}
                    fill="#10B981"
                    fillOpacity={0.09}
                  />

                  {/* Grid Y */}
                  {Array.from({ length: Math.floor((yMax - yMin) / 20) + 1 }, (_, i) => yMin + i * 20).map(
                    (tempTick) => {
                      const py = yToPx(tempTick);
                      return (
                        <g key={`ytick-${tempTick}`}>
                          <line
                            x1={padL}
                            y1={py}
                            x2={padL + plotW}
                            y2={py}
                            stroke="#E2E8F0"
                            strokeWidth={1}
                          />
                          <text
                            x={padL - 8}
                            y={py + 4}
                            textAnchor="end"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="monospace"
                          >
                            {tempTick}°
                          </text>
                        </g>
                      );
                    }
                  )}

                  {/* Grid X */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const xm = Math.round(f * simResult.bodyLengthMm);
                    const px = xToPx(xm);
                    return (
                      <g key={`xtick-${f}`}>
                        <line
                          x1={px}
                          y1={padT}
                          x2={px}
                          y2={padT + plotH}
                          stroke="#E2E8F0"
                          strokeWidth={1}
                        />
                        <text
                          x={px}
                          y={chartH - 10}
                          textAnchor="middle"
                          fill="#64748B"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {xm} mm
                        </text>
                      </g>
                    );
                  })}

                  {/* Threshold lines */}
                  <line
                    x1={padL}
                    y1={yToPx(simResult.toleranceBandHighC)}
                    x2={padL + plotW}
                    y2={yToPx(simResult.toleranceBandHighC)}
                    stroke="#EF4444"
                    strokeDasharray="5 4"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={padL}
                    y1={yToPx(simResult.toleranceBandLowC)}
                    x2={padL + plotW}
                    y2={yToPx(simResult.toleranceBandLowC)}
                    stroke="#EF4444"
                    strokeDasharray="5 4"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={padL}
                    y1={yToPx(setpointC)}
                    x2={padL + plotW}
                    y2={yToPx(setpointC)}
                    stroke="#64748B"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />

                  {/* Monozone Reference Curve */}
                  {showMonoOverlay && (
                    <path
                      d={monoPath}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                  )}

                  {/* Dry Bench vs Flowing Plastic Comparison Overlay */}
                  {showFlowOverlay && (
                    <path
                      d={flowComparePath}
                      fill="none"
                      stroke={plasticFlowEnabled ? '#64748B' : '#10B981'}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Primary Simulated Curve */}
                  <path d={multiPath} fill="none" stroke="#0284C7" strokeWidth={2.75} />

                  {/* THC dots */}
                  {heatingMode === 'multizone' &&
                    simResult.placements.map((pl) => {
                      const closest = simResult.profile.reduce((best, cur) =>
                        Math.abs(cur.xMm - pl.thcMm) < Math.abs(best.xMm - pl.thcMm) ? cur : best
                      );
                      return (
                        <circle
                          key={`thc-dot-${pl.index}`}
                          cx={xToPx(closest.xMm)}
                          cy={yToPx(closest.tempC)}
                          r={4.5}
                          fill="#0B192C"
                          stroke="#38BDF8"
                          strokeWidth={2}
                        />
                      );
                    })}

                  {/* Hover Crosshair */}
                  {hoveredPoint && (
                    <g>
                      <line
                        x1={xToPx(hoveredPoint.xMm)}
                        y1={padT}
                        x2={xToPx(hoveredPoint.xMm)}
                        y2={padT + plotH}
                        stroke="#0F172A"
                        strokeDasharray="3 2"
                        strokeWidth={1}
                      />
                      <circle
                        cx={xToPx(hoveredPoint.xMm)}
                        cy={yToPx(hoveredPoint.tempC)}
                        r={5}
                        fill="#0284C7"
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                    </g>
                  )}
                </svg>
              </div>

              {/* Legend + Live Crosshair Readout */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <span className="w-4 h-0.5 bg-sky-600 inline-block" />
                    Actif ({heatingMode === 'multizone' ? 'Multizone' : 'Spirale Mono'} · {plasticFlowEnabled ? 'Flux' : 'Banc sec'})
                  </span>
                  {showFlowOverlay && (
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        plasticFlowEnabled ? 'text-slate-600' : 'text-emerald-700'
                      }`}
                    >
                      <span
                        className={`w-4 h-0.5 border-t-2 border-dashed inline-block ${
                          plasticFlowEnabled ? 'border-slate-500' : 'border-emerald-500'
                        }`}
                      />
                      {plasticFlowEnabled ? 'Banc sec (0 g/s)' : `Flux plastique (${flowRateGPerSec} g/s)`}
                    </span>
                  )}
                  {showMonoOverlay && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                      <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" />
                      Spirale Monozone
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                    <span className="w-4 h-0.5 border-t-2 border-dashed border-red-500 inline-block" />
                    Limites ±{setpointC - simResult.toleranceBandLowC} °C
                  </span>
                </div>

                {hoveredPoint ? (
                  <div className="font-mono tabular-nums font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-md">
                    x={hoveredPoint.xMm} mm · Sec: {hoveredPoint.dryBenchTempC} °C · Flux:{' '}
                    {hoveredPoint.flowingTempC} °C
                    {showMonoOverlay ? ` · Mono: ${hoveredPoint.monoTempC} °C` : ''}
                  </div>
                ) : (
                  <span className="text-slate-500">
                    Déplacez le curseur sur le graphe pour inspecter Sec vs Flux Plastique
                  </span>
                )}
              </div>
            </section>

            {/* Gap Diagnostics & Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-300 rounded-2xl p-5 space-y-3 shadow-xs">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Diagnostic des Espacements vs Limites
                </h3>
                <div className="divide-y divide-slate-200">
                  {simResult.gapDiagnostics.map((gd) => (
                    <div key={gd.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-slate-900">{gd.label}</p>
                        <p className="text-[11px] text-slate-600">{gd.reason}</p>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <p
                          className={`text-xs font-extrabold ${
                            gd.status === 'fail'
                              ? 'text-red-700'
                              : gd.status === 'warning'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {gd.lengthMm} mm ({gd.minTempC} °C)
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Règle ≤ {gd.maxAllowedPolicyMm} mm · Phys ≤ {gd.maxAllowedPhysicalMm} mm
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-300 rounded-2xl p-5 space-y-3 shadow-xs">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Points de vigilance &amp; Préconisations Banc
                </h3>
                {simResult.alerts.length === 0 ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-1">
                    <p className="font-bold">Aucune alerte thermique ni géométrique détectée.</p>
                    <p>
                      La configuration respecte la fenêtre cible et les règles de répartition
                      validées en revue de conception HotRunner.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {simResult.alerts.map((al, i) => (
                      <li
                        key={`alert-${i}`}
                        className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>{al}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Bench Perturbations moved below diagnostics to save sidebar height */}
            <section className="bg-white border border-slate-300 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Paramètres d’essais &amp; Perturbations (CR p.6–8)
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Conditions environnementales du banc d’essai
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-xs">
                {[
                  {
                    label: 'Graisse transfert thermique GRIPACIM (CB–DI)',
                    checked: gripacimGrease,
                    toggle: () => setGripacimGrease((v) => !v),
                  },
                  {
                    label: 'Pont thermique Bague passe-fils (-9 °C près DI)',
                    checked: bagueThermalBridge,
                    toggle: () => setBagueThermalBridge((v) => !v),
                  },
                  {
                    label: 'Tube protecteur multizone (-2,5 °C centre)',
                    checked: protectiveTube,
                    toggle: () => setProtectiveTube((v) => !v),
                  },
                  {
                    label: 'Montage moule à l’horizontale (-2,5 °C)',
                    checked: horizontalMount,
                    toggle: () => setHorizontalMount((v) => !v),
                  },
                  {
                    label: 'Excès adhésif isolant 3M Acte 1 (+4,5 °C biais)',
                    checked: excessTape3M,
                    toggle: () => setExcessTape3M((v) => !v),
                  },
                  {
                    label: 'Inclure pire cas disparité colliers (+5 °C, p.12)',
                    checked: includeDisparityWorstCase,
                    toggle: () => setIncludeDisparityWorstCase((v) => !v),
                  },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className="flex items-center gap-2.5 py-1 text-slate-700 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={opt.toggle}
                      className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </section>
          </div>
        </div>

        <NozzlePhenomenaSchematics
          setpointC={setpointC}
          moldTempC={moldTempC}
          supplier={supplier}
          tipFamily={tipFamily}
          tipBridgeLevel={tipBridgeLevel}
          gripacimGrease={gripacimGrease}
          selectedResin={selectedResin}
          flowRateGPerSec={flowRateGPerSec}
          mainSimResult={simResult}
          onApplyReservoirConfig={(cfg) => {
            setBodyLengthMm(cfg.bodyLengthMm);
            setBands(cfg.bands);
            setTipOffsetMm(2);
            setGapsBetweenMm(cfg.gapsBetweenMm);
            setHeatingMode('multizone');
          }}
        />
        </div>
      )}

      {/* TAB 2: ABAQUE MAX SPACING */}
      {activeTab === 'abaque' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-950">
                  Anticipation de l’Espacement Maximal entre Colliers &amp; Distributeur
                </h2>
                <p className="text-xs text-slate-600 max-w-3xl">
                  Modèle prédictif croisant la longueur du collier suiveur (H50→H380), la position du
                  thermocouple (%H) et le contact CB–DI pour anticiper la chute sous {setpointC - 20} °C.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    Collier suiveur testé
                  </label>
                  <select
                    value={sweepFollowerMm}
                    onChange={(e) => setSweepFollowerMm(Number(e.target.value))}
                    className="px-3 py-1.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    {ZOPPAS_B37_BANDS.map((b) => (
                      <option key={b.id} value={b.heightMm}>
                        H{b.heightMm} mm ({b.powerW} W)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    Position THC suiveur
                  </label>
                  <select
                    value={sweepThcPct}
                    onChange={(e) => setSweepThcPct(Number(e.target.value))}
                    className="px-3 py-1.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg"
                  >
                    <option value={20}>20% Haut (réservoir calorifique)</option>
                    <option value={35}>35% Intermédiaire haut</option>
                    <option value={50}>50% Milieu (standard retenu)</option>
                    <option value={80}>80% Bas (peu d’énergie en haut)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 4 Anticipated Max Limits Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <p className="text-xs font-bold text-slate-600">
                  Max Tête (H50) → H{sweepFollowerMm} (±20 °C)
                </p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-sky-800">
                  {spacingSweep.predictedMaxHeadGap20CMm} mm
                </p>
                <p className="text-[11px] text-slate-600">
                  Essai Acte 1 (THC milieu) : {spacingSweep.empiricalReferenceMm} mm · Règle Direction : 80 mm
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <p className="text-xs font-bold text-slate-600">
                  Max Entre 2 Colliers Cœur
                </p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700">
                  {spacingSweep.predictedMaxBetweenGap20CMm} mm
                </p>
                <p className="text-[11px] text-slate-600">
                  « 100 mm fonctionne à tous les coups » (p.16) · Règle : 80–100 mm
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <p className="text-xs font-bold text-slate-600">
                  Max Dernier Collier → DI
                </p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-amber-700">
                  {spacingSweep.predictedMaxDiGap20CMm} mm
                </p>
                <p className="text-[11px] text-slate-600">
                  {gripacimGrease
                    ? 'Avec GRIPACIM : 120 mm max (80 mm si H50 seul)'
                    : 'Sans graisse CB-DI : limité à 100 mm (p.8)'}
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <p className="text-xs font-bold text-slate-600">
                  Distance Mini Anti-Surchauffe
                </p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950">
                  60–70 mm
                </p>
                <p className="text-[11px] text-slate-600">
                  Sous 50 mm : pic arrière collier de tête monte vers 276 °C (p.14 &amp; p.24)
                </p>
              </div>
            </div>

            {/* Sweep Curve SVG (Gap 10..200mm -> T_min gap & T_min DI) */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-slate-900">
                Courbe Prédictive : Température mini dans l’espacement en fonction de la distance (10 → 200 mm)
              </h3>
              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 860 250" className="w-full min-w-[620px] h-auto">
                  {(() => {
                    const w = 860;
                    const h = 250;
                    const pl = 52;
                    const pr = 26;
                    const pt = 20;
                    const pb = 34;
                    const pw = w - pl - pr;
                    const ph = h - pt - pb;
                    const ylo = setpointC - 55;
                    const yhi = setpointC + 35;
                    const sx = (g: number) => pl + ((g - 10) / 190) * pw;
                    const sy = (t: number) => pt + (1 - (t - ylo) / (yhi - ylo)) * ph;

                    const pathGap = spacingSweep.points
                      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.gapMm).toFixed(1)} ${sy(p.tGapMinC).toFixed(1)}`)
                      .join(' ');
                    const pathDi = spacingSweep.points
                      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.gapMm).toFixed(1)} ${sy(p.tDiGapMinC).toFixed(1)}`)
                      .join(' ');

                    return (
                      <>
                        {/* Y Grid */}
                        {[-40, -30, -25, -20, -10, 0, 20].map((d) => {
                          const tv = setpointC + d;
                          const py = sy(tv);
                          const isLimit20 = d === -20;
                          const isLimit25 = d === -25;
                          return (
                            <g key={`sweep-y-${d}`}>
                              <line
                                x1={pl}
                                y1={py}
                                x2={pl + pw}
                                y2={py}
                                stroke={isLimit20 ? '#DC2626' : isLimit25 ? '#F59E0B' : '#E2E8F0'}
                                strokeDasharray={isLimit20 || isLimit25 ? '5 4' : undefined}
                                strokeWidth={isLimit20 ? 1.6 : 1}
                              />
                              <text
                                x={pl - 8}
                                y={py + 4}
                                textAnchor="end"
                                fill={isLimit20 ? '#DC2626' : '#64748B'}
                                fontSize="10"
                                fontFamily="monospace"
                                fontWeight={isLimit20 ? '700' : '400'}
                              >
                                {tv}°
                              </text>
                            </g>
                          );
                        })}

                        {/* X Grid */}
                        {[20, 40, 60, 80, 100, 120, 140, 160, 180, 200].map((g) => (
                          <g key={`sweep-x-${g}`}>
                            <line
                              x1={sx(g)}
                              y1={pt}
                              x2={sx(g)}
                              y2={pt + ph}
                              stroke={g === 80 || g === 100 || g === 120 ? '#CBD5E1' : '#F1F5F9'}
                              strokeWidth={1}
                            />
                            <text
                              x={sx(g)}
                              y={h - 10}
                              textAnchor="middle"
                              fill="#64748B"
                              fontSize="10"
                              fontFamily="monospace"
                            >
                              {g} mm
                            </text>
                          </g>
                        ))}

                        {/* Curves */}
                        <path d={pathGap} fill="none" stroke="#0284C7" strokeWidth={2.75} />
                        <path d={pathDi} fill="none" stroke="#EA580C" strokeWidth={2.2} strokeDasharray="5 3" />

                        {spacingSweep.points.map((p) => (
                          <circle
                            key={`sw-pt-${p.gapMm}`}
                            cx={sx(p.gapMm)}
                            cy={sy(p.tGapMinC)}
                            r={3.2}
                            fill={p.isWithin20C ? '#0284C7' : '#DC2626'}
                          />
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>
              <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700 pt-1">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-4 h-0.5 bg-sky-600 inline-block" />
                  T_min entre CC1 (H50) et CC2 (H{sweepFollowerMm})
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-orange-600 inline-block" />
                  T_min côté Distributeur (DI)
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-red-600 inline-block" />
                  Seuil critique -20 °C ({setpointC - 20} °C)
                </span>
              </div>
            </div>

            {/* Catalogue Zoppas & Max Spacing Table */}
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-100 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">Référence Zoppas</th>
                    <th className="py-2.5 px-3 text-right">Hauteur</th>
                    <th className="py-2.5 px-3 text-right">Coût (THC)</th>
                    <th className="py-2.5 px-3 text-right">Puissance</th>
                    <th className="py-2.5 px-3 text-right">Étages</th>
                    <th className="py-2.5 px-3 text-right">W/mm</th>
                    <th className="py-2.5 px-3 text-right">Max Essai après H50</th>
                    <th className="py-2.5 px-3 text-right">Règle Visuelle Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {ZOPPAS_B37_BANDS.map((band) => (
                    <tr
                      key={band.id}
                      onClick={() => setSweepFollowerMm(band.heightMm)}
                      className={`cursor-pointer transition-colors ${
                        sweepFollowerMm === band.heightMm
                          ? 'bg-sky-50 font-bold'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900">
                        {band.refCode}{' '}
                        {band.isNew2020 && (
                          <span className="text-sky-700 text-[11px]">· Validé 26/11/2020</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">{band.heightMm} mm</td>
                      <td className="py-2.5 px-3 text-right">{band.costEur.toFixed(1)} €</td>
                      <td className="py-2.5 px-3 text-right">{band.powerW} W</td>
                      <td className="py-2.5 px-3 text-right">{band.stages}</td>
                      <td className="py-2.5 px-3 text-right">{band.wPerMm.toFixed(2)}</td>
                      <td className="py-2.5 px-3 text-right text-sky-800 font-bold">
                        {band.empiricalMaxGapAfterH50Mm} mm
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600">
                        ≤ {band.heightMm} mm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: GAINS & DEPLOYMENT MATRIX */}
      {activeTab === 'gains' && (
        <div className="space-y-6">
          {/* Interactive ROI Controls + Summary KPIs */}
          <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-950">
                  Déploiement Industriel &amp; Gains (Base 2019 : 1 799 buses B Multizone)
                </h2>
                <p className="text-xs text-slate-600">
                  Passage 1→2 zones décalé de <strong>102,5 → 111,5 mm</strong> et passage 2→3 zones
                  décalé de <strong>422,5 → 591,5 mm</strong> grâce au collier H380 et aux nouveaux espacements.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="w-44 space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-700">
                    <span>Volume annuel</span>
                    <span className="font-mono text-sky-800 tabular-nums">
                      ×{volumeMultiplier.toFixed(1)} ({roiStats.totalNozzles})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={volumeMultiplier}
                    onChange={(e) => setVolumeMultiplier(Number(e.target.value))}
                    className="w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div className="w-52 space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-700">
                    <span>Gain câble/voie régul/zone</span>
                    <span className="font-mono text-emerald-700 tabular-nums">
                      {extraZoneSavingEur} €/zone
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    step={5}
                    value={extraZoneSavingEur}
                    onChange={(e) => setExtraZoneSavingEur(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-xs font-bold text-slate-600">Coût Actuel (Colliers+THC)</p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
                  {Math.round(roiStats.hardwareOldEur).toLocaleString('fr-FR')} €
                </p>
                <p className="text-[11px] text-slate-500">Répartition historique 2019</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-xs font-bold text-slate-600">Nouvelle Répartition</p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-sky-800 mt-1">
                  {Math.round(roiStats.hardwareNewEur).toLocaleString('fr-FR')} €
                </p>
                <p className="text-[11px] text-slate-500">Inclut H380 validé (39 €)</p>
              </div>

              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                <p className="text-xs font-bold text-emerald-900">Gain Direct Colliers + THC</p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 mt-1">
                  +{Math.round(roiStats.hardwareSavingEur).toLocaleString('fr-FR')} €/an
                </p>
                <p className="text-[11px] text-emerald-800">
                  11 343 €/an certifiés (base ×1,0)
                </p>
              </div>

              <div className="p-4 bg-[#0B192C] text-white border border-slate-800 rounded-xl">
                <p className="text-xs font-bold text-sky-300">
                  Gain Global Estimé ({roiStats.zonesSaved} zones évitées)
                </p>
                <p className="text-2xl font-extrabold font-mono tabular-nums text-white mt-1">
                  +{Math.round(roiStats.totalAnnualSavingEur).toLocaleString('fr-FR')} €/an
                </p>
                <p className="text-[11px] text-slate-300">
                  Dont +{Math.round(roiStats.cablingSavingEur).toLocaleString('fr-FR')} € câblage/régul.
                </p>
              </div>
            </div>

            {/* Full 21-bracket Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-100 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">Tranche Actuelle (mm)</th>
                    <th className="py-2.5 px-3">Actuel (CC1/2/3)</th>
                    <th className="py-2.5 px-3 text-right">Coût Actuel</th>
                    <th className="py-2.5 px-3">Nouvelle Tranche (mm)</th>
                    <th className="py-2.5 px-3">Nouveau (CC1/2/3)</th>
                    <th className="py-2.5 px-3 text-right">Qté/an</th>
                    <th className="py-2.5 px-3 text-right">Coût Nouveau</th>
                    <th className="py-2.5 px-3 text-right">Action Banc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {roiStats.rows.map((r) => {
                    const qtyNew = Math.round((r.newNbEasy + r.newNbTech) * volumeMultiplier);
                    const bandsForNew: BandConfigInput[] = [r.newCc1, r.newCc2, r.newCc3]
                      .filter((h) => h > 0)
                      .map((h, i) => ({ heightMm: h, thcPosPct: i === 0 ? 20 : 50 }));
                    const midLen = Math.round(((r.newMinMm + r.newMaxMm) / 2) * 10) / 10;
                    const remSpace = Math.max(
                      10,
                      midLen - 2 - bandsForNew.reduce((a, b) => a + b.heightMm, 0)
                    );
                    const gapsNew =
                      bandsForNew.length === 1
                        ? []
                        : bandsForNew.length === 2
                        ? [Math.min(80, Math.round(remSpace * 0.5))]
                        : [
                            Math.min(80, Math.round(remSpace * 0.3)),
                            Math.min(100, Math.round(remSpace * 0.35)),
                          ];

                    return (
                      <tr
                        key={r.id}
                        className={r.highlightNote ? 'bg-sky-50/70' : 'hover:bg-slate-50'}
                      >
                        <td className="py-2 px-3">
                          {r.oldMinMm}–{r.oldMaxMm}
                        </td>
                        <td className="py-2 px-3">
                          {r.oldCc1}
                          {r.oldCc2 ? ` / ${r.oldCc2}` : ''}
                          {r.oldCc3 ? ` / ${r.oldCc3}` : ''} ({r.oldZones}z)
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          {Math.round(r.scaledOldCost).toLocaleString('fr-FR')} €
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-950">
                          {r.newMinMm}–{r.newMaxMm}
                        </td>
                        <td className="py-2 px-3 font-bold text-sky-800">
                          {r.newCc1}
                          {r.newCc2 ? ` / ${r.newCc2}` : ''}
                          {r.newCc3 ? ` / ${r.newCc3}` : ''} ({r.newZones}z)
                        </td>
                        <td className="py-2 px-3 text-right">{qtyNew}</td>
                        <td className="py-2 px-3 text-right font-bold text-emerald-700">
                          {Math.round(r.scaledNewCost).toLocaleString('fr-FR')} €
                        </td>
                        <td className="py-2 px-3 text-right font-sans">
                          <button
                            type="button"
                            onClick={() => {
                              setBodyLengthMm(midLen);
                              setBands(bandsForNew);
                              setTipOffsetMm(2);
                              setGapsBetweenMm(gapsNew);
                              setHeatingMode('multizone');
                              setActiveTab('bench');
                            }}
                            className="text-[11px] font-bold text-sky-800 hover:text-sky-950 whitespace-nowrap cursor-pointer"
                          >
                            Simuler →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: PROTOCOLE DE DÉPART RÉTROSPECTIF */}
      {activeTab === 'protocol' && (
        <NozzleStartProtocolTab
          setpointC={setpointC}
          onLoadConfigToBench={(cfg) => {
            setBodyLengthMm(cfg.bodyLengthMm);
            setHeatingMode(cfg.heatingMode);
            setBands(cfg.bands);
            setTipOffsetMm(cfg.tipOffsetMm);
            setGapsBetweenMm(cfg.gapsBetweenMm);
            setShowProtocolHoles(cfg.showHoles);
            setActiveTab('bench');
          }}
        />
      )}

      {/* TAB 3: PROTOCOLE OPTIMISÉ (DoE 34 ESSAIS + W/kg) */}
      {activeTab === 'optimized' && (
        <NozzleOptimizedProtocolTab
          setpointC={setpointC}
          supplier={supplier}
          plasticFlowEnabled={plasticFlowEnabled}
          monoConfig={monoConfig}
          onApplyOptimizedToBench={(cfg) => {
            setBodyLengthMm(cfg.bodyLengthMm);
            if (cfg.heatingMode === 'monozone') {
              setHeatingMode('monozone');
              if (cfg.monoConfig) setMonoConfig(cfg.monoConfig);
            } else {
              const opt = optimizeNozzleBandLayout(
                cfg.bodyLengthMm,
                'direction_final',
                setpointC,
                toleranceProfile,
                supplier,
                bagueThermalBridge,
                gripacimGrease
              );
              setHeatingMode('multizone');
              setRulePolicy('direction_final');
              setBands(opt.bands);
              setTipOffsetMm(opt.tipOffsetMm);
              setGapsBetweenMm(opt.gapsBetweenMm);
            }
            setActiveTab('bench');
          }}
        />
      )}

      {/* TAB 4: STATISTIQUES & CPK */}
      {activeTab === 'cpk' && (
        <NozzleCpkStatsPanel
          simResult={simResult}
          setpointC={setpointC}
          toleranceProfile={toleranceProfile}
          supplier={supplier}
          plasticFlowEnabled={plasticFlowEnabled}
          excessTape3M={excessTape3M}
          bagueThermalBridge={bagueThermalBridge}
          protectiveTube={protectiveTube}
          onApplyRulePolicy={(pol) => {
            handleApplyOptimizer(pol);
            setActiveTab('bench');
          }}
        />
      )}

      {/* TAB 6: HISTORICAL TRIAL LOGS ACTE 1, ACTE 2 & TECHTIP */}
      {activeTab === 'trials' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">
                  Cas Clés Représentatifs à Charger sur le Banc ({filteredTrials.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Presets calibrés issus d’Acte 1, Acte 2, Techtip &amp; Déploiement (Final.pdf).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-300 rounded-lg">
                {(['ALL', 'Acte 1', 'Acte 2', 'Techtip', 'Déploiement'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTrialFilter(f)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md whitespace-nowrap cursor-pointer ${
                      trialFilter === f
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {f === 'ALL' ? 'Tous' : f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTrials.map((tr) => (
                <article
                  key={tr.id}
                  className="border border-slate-300 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-sky-600 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-sky-800">
                        {tr.acte} · {tr.essaiCode}
                      </span>
                      <span
                        className={`font-bold ${
                          tr.verdict === 'Conforme'
                            ? 'text-emerald-700'
                            : tr.verdict === 'Limite'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {tr.verdict}
                      </span>
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-950">{tr.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{tr.observation}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                    <div className="text-[11px] font-mono tabular-nums text-slate-700">
                      Z{tr.zMm} · T_min <strong>{tr.measuredMinC} °C</strong> · Max{' '}
                      <strong>{tr.measuredPeakC} °C</strong>
                      {tr.picTempC ? (
                        <span className="text-orange-700"> · PIC {tr.picTempC} °C</span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadTrial(tr)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Charger sur le banc</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Complete 135-row Raw Database from Acte1, Profile & 250degres PDFs */}
          <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  Journal Complet des Mesures Brutes (Acte 1 · Acte 2 · Techtip · Temps 250 °C)
                </h2>
                <p className="text-xs text-slate-600">
                  {filteredRawTrials.length} essais affichés sur {ALL_RAW_TRIALS.length} lignes consolidées (PDFs <span className="font-mono">Acte1</span>, <span className="font-mono">Profile</span> &amp; <span className="font-mono">250degres</span>).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={rawSearch}
                  onChange={(e) => setRawSearch(e.target.value)}
                  placeholder="Rechercher n° essai, C290, Xhaut..."
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg w-52"
                />
                <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-300 rounded-lg">
                  {(['ALL', 156, 260, 520, 832] as const).map((zf) => (
                    <button
                      key={`zf-${zf}`}
                      type="button"
                      onClick={() => setRawZFilter(zf)}
                      className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded-md cursor-pointer ${
                        rawZFilter === zf
                          ? 'bg-[#0B192C] text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {zf === 'ALL' ? 'Toutes Z' : `Z${zf}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[540px] overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-100 border-b border-slate-300 text-slate-700 font-bold z-10">
                  <tr>
                    <th className="py-2 px-3">Essai</th>
                    <th className="py-2 px-3">Phase</th>
                    <th className="py-2 px-3">Buse</th>
                    <th className="py-2 px-3">Configuration Colliers / THC</th>
                    <th className="py-2 px-3 text-right">T_min</th>
                    <th className="py-2 px-3 text-right">T_max</th>
                    <th className="py-2 px-3 text-right">Amp.</th>
                    <th className="py-2 px-3 text-right">PIC IR</th>
                    <th className="py-2 px-3 text-right">Montée 250°C</th>
                    <th className="py-2 px-3 text-right">±20°C</th>
                    <th className="py-2 px-3 text-right">Banc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {filteredRawTrials.map((row) => {
                    const matchedPreset = row.presetId
                      ? BENCHMARK_TRIALS.find((p) => p.id === row.presetId)
                      : undefined;
                    return (
                      <tr key={`${row.acte}-${row.code}`} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 font-bold text-slate-950">{row.code}</td>
                        <td className="py-1.5 px-3 font-sans text-slate-700">{row.acte}</td>
                        <td className="py-1.5 px-3">Z{row.zMm}</td>
                        <td className="py-1.5 px-3 font-sans text-slate-800">{row.config}</td>
                        <td
                          className={`py-1.5 px-3 text-right ${
                            row.tMinC < 230 ? 'text-red-700 font-bold' : 'text-slate-800'
                          }`}
                        >
                          {row.tMinC}°
                        </td>
                        <td
                          className={`py-1.5 px-3 text-right ${
                            row.tMaxC > 270 ? 'text-orange-700 font-bold' : 'text-slate-800'
                          }`}
                        >
                          {row.tMaxC}°
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-600">{row.ampC}°</td>
                        <td
                          className={`py-1.5 px-3 text-right ${
                            row.picC && row.picC > 280
                              ? 'text-red-700 font-extrabold'
                              : row.picC
                              ? 'text-slate-900 font-bold'
                              : 'text-slate-400'
                          }`}
                        >
                          {row.picC ? `${row.picC}°` : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right text-slate-700">
                          {row.warmupMin && row.warmupMax ? `${row.warmupMin}–${row.warmupMax}` : '—'}
                        </td>
                        <td
                          className={`py-1.5 px-3 text-right font-sans font-bold ${
                            row.status20C === 'OK'
                              ? 'text-emerald-700'
                              : row.status20C === 'Limite'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {row.status20C}
                        </td>
                        <td className="py-1.5 px-3 text-right font-sans">
                          {matchedPreset ? (
                            <button
                              type="button"
                              onClick={() => handleLoadTrial(matchedPreset)}
                              className="text-[11px] font-bold text-sky-800 hover:underline cursor-pointer"
                            >
                              Charger →
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: ANALYSE PROTOCOLE, THC & PLASTIQUE EN ÉCOULEMENT */}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
          <NozzlePhenomenaSchematics
            setpointC={setpointC}
            moldTempC={moldTempC}
            supplier={supplier}
            tipFamily={tipFamily}
            tipBridgeLevel={tipBridgeLevel}
            gripacimGrease={gripacimGrease}
            selectedResin={selectedResin}
            flowRateGPerSec={flowRateGPerSec}
            mainSimResult={simResult}
            onApplyReservoirConfig={(cfg) => {
              setBodyLengthMm(cfg.bodyLengthMm);
              setBands(cfg.bands);
              setTipOffsetMm(2);
              setGapsBetweenMm(cfg.gapsBetweenMm);
              setHeatingMode('multizone');
              setActiveTab('bench');
            }}
          />

          <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="pb-4 border-b border-slate-200 space-y-1">
              <h2 className="text-lg font-extrabold text-slate-950">
                Analyse Critique : Protocole 1 (X1..X18) + Rôle du THC + Effet du Plastique Absent sur Banc
              </h2>
              <p className="text-xs text-slate-600 max-w-4xl">
                Synthèse croisant les plans <span className="font-mono font-bold">817019_BANC_CBMOx</span>{' '}
                (spirale Monozone), la matrice <span className="font-mono font-bold">Protocole1-PositionsTHC</span>,
                la table Access <span className="font-mono font-bold">Colliers_Chauffants</span> et le modèle
                d’advection matière Ø21 mm.
              </p>
            </div>

            {/* 2-Column Synthesis: Protocol alone vs THC discoveries */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <article className="p-5 bg-slate-50 border border-slate-300 rounded-xl space-y-3">
                <h3 className="text-sm font-extrabold text-slate-950">
                  1. Ce que les tests seuls du Protocole 1 auraient permis de trouver
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Avec la table Access (<span className="font-mono">X1TC = −21 mm</span>,{' '}
                  <span className="font-mono">X2TC / X3TC</span> centrés à 50 % du collier) et les trous de
                  mesure fixes <span className="font-mono">X1..X18</span> du Protocole 1 (tous les 25 à 50 mm),
                  l’essai standard seul met en évidence :
                </p>
                <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4">
                  <li>
                    <strong>Limites de la spirale Monozone (817019_BANC_CBMOx)</strong> : le pas serré en tête
                    (4 spires pas 5 mm) produit une bosse à l’embout, tandis que le pas central de 70 mm laisse
                    chuter le milieu sous 220–237 °C sur Z520/Z832 avec une montée lente (~37 min vs ~15 min en
                    Multizone).
                  </li>
                  <li>
                    <strong>Surchauffe en tête avec CC90</strong> : le pont thermique Embout ↔ Moule refroidit
                    l’avant ; avec le THC à <span className="font-mono">21 mm</span> (~23 % d’un H90), la
                    régulation pousse l’arrière du collier tête vers 295–310 °C, alors qu’un{' '}
                    <span className="font-mono">CC50</span> (THC à 42 %) reste &lt; 275 °C.
                  </li>
                  <li>
                    <strong>Surdimensionnement historique</strong> : les entraxes Access (0 à 40 mm) sont très
                    conservateurs ; le protocole montre qu’on peut déjà espacer de 80–100 mm sans décrocher.
                  </li>
                </ul>
              </article>

              <article className="p-5 bg-sky-50/70 border border-sky-200 rounded-xl space-y-3">
                <h3 className="text-sm font-extrabold text-sky-950">
                  2. Ce que le Protocole 1 masquait avant la compréhension du THC (Acte 2)
                </h3>
                <p className="text-xs text-slate-800 leading-relaxed">
                  Parce que <span className="font-mono">X1TC</span> et <span className="font-mono">X2TC/X3TC</span>{' '}
                  étaient figés dans les perçages fixes <span className="font-mono">X1..X18</span>, le protocole
                  initial ne permettait pas de voir trois phénomènes critiques révélés en Acte 2 :
                </p>
                <ul className="space-y-2 text-xs text-slate-800 list-disc pl-4">
                  <li>
                    <strong>Effet « réservoir calorifique » du THC</strong> : décaler le THC vers l’avant (15–20 % H)
                    pour réchauffer un grand espacement fait grimper l’arrière du collier à +25/+45 °C (pics
                    internes &gt; 310–360 °C). Inversement, un THC trop bas (80 % H) affame le côté moule.
                  </li>
                  <li>
                    <strong>Loi d’espacement max selon la hauteur du collier</strong> : l’entraxe admissible chute
                    avec la longueur du collier suiveur (<span className="font-mono">CC90 : 160 mm</span> →{' '}
                    <span className="font-mono">CC330 : 124 mm</span>), validant le maintien du THC centré (50 % H)
                    et la règle Direction <span className="font-mono">80 / 100 / 100 mm</span>.
                  </li>
                  <li>
                    <strong>Distance minimale anti-surchauffe (60–70 mm)</strong> : sous 50 mm d’entraxe, CC2
                    chauffe l’arrière de CC1 et déclenche la surchauffe &gt; 276 °C en tête.
                  </li>
                </ul>
              </article>
            </div>

            {/* Plastic flow vs Dry Bench Analysis */}
            <article className="p-5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-emerald-950">
                  3. Impact du Plastique en Écoulement dans le Canal Ø21 (absent sur le banc d’essai sec)
                </h3>
                <span className="font-mono text-xs font-bold text-emerald-800 tabular-nums">
                  Simulation actuelle ({selectedResin.label}, {flowRateGPerSec} g/s) : T_min sec{' '}
                  {simResult.dryBenchMinC.toFixed(1)} °C → flux {simResult.flowingMinC.toFixed(1)} °C (
                  {simResult.advectionGapGainC >= 0 ? '+' : ''}
                  {simResult.advectionGapGainC.toFixed(1)} °C)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-800">
                <div className="p-3.5 bg-white border border-emerald-200 rounded-lg space-y-1">
                  <p className="font-extrabold text-slate-950">Banc sec = Pire cas conservateur</p>
                  <p className="leading-relaxed">
                    À vide (0 g/s d’air statique), la chaleur doit franchir les espacements uniquement par
                    conduction dans l’acier. En production, l’advection (<span className="font-mono">ṁ·Cp</span> du
                    DI vers l’embout) transporte des calories dans les zones non chauffées et relève les points
                    froids de <strong>+6 à +18 °C</strong> tout en écrêtant les pics de <strong>4 à 12 °C</strong>.
                  </p>
                </div>

                <div className="p-3.5 bg-white border border-emerald-200 rounded-lg space-y-1">
                  <p className="font-extrabold text-slate-950">Risque en phase d’arrêt / maintien cycle</p>
                  <p className="leading-relaxed">
                    Dès que la vis s’arrête (temps de refroidissement moule, changement de moule ou arrêt machine
                    &gt; 30–60 s), l’advection disparaît : le profil retombe sur la courbe du <strong>banc sec</strong>.
                    Valider ±20 °C sur le banc à vide garantit donc l’absence de bouchon froid au redémarrage.
                  </p>
                </div>

                <div className="p-3.5 bg-white border border-emerald-200 rounded-lg space-y-1">
                  <p className="font-extrabold text-slate-950">Cisaillement &amp; Pont Embout ↔ Moule</p>
                  <p className="leading-relaxed">
                    Sur résines visqueuses (<span className="font-mono">PA66, PC</span>), le cisaillement en fin de
                    forage Ø21 ajoute un auto-échauffement en tête (+4 à +10 °C), alors que le pont thermique
                    Embout ↔ Moule ({simResult.tipBridgeLossW.toFixed(0)} W) refroidit la pointe pendant les pauses.
                    D’où l’intérêt critique du <span className="font-mono">CC50</span> en tête plutôt que{' '}
                    <span className="font-mono">CC90</span>.
                  </p>
                </div>
              </div>
            </article>

            {/* Reference Table from Protocole1-PositionsTHC */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-slate-900">
                Stations de Perçage Thermocouples (Protocole1-PositionsTHC vs Table Access Colliers_Chauffants)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-slate-700 font-bold">
                      <th className="py-2.5 px-3">Buse</th>
                      <th className="py-2.5 px-3 text-right">L_CB Multi</th>
                      <th className="py-2.5 px-3">Trous régulés Mono</th>
                      <th className="py-2.5 px-3">Trous régulés Multi (vert)</th>
                      <th className="py-2.5 px-3">Baseline Access (X1TC=−21)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                    {PROTOCOL_CBMOX_DRILLINGS.map((row) => (
                      <tr key={`proto-row-${row.zMm}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-sans font-bold text-slate-950">Z{row.zMm}</td>
                        <td className="py-2.5 px-3 text-right">{row.bodyLengthMultiMm.toFixed(2)} mm</td>
                        <td className="py-2.5 px-3 text-amber-800">
                          X = {row.monoRegulatedXMm.join(', ')} mm ({row.monoStationsMm.length} trous)
                        </td>
                        <td className="py-2.5 px-3 text-emerald-800 font-bold">
                          X = {row.multiRegulatedXMm.join(' / ')} mm ({row.multiStationsMm.length} trous)
                        </td>
                        <td className="py-2.5 px-3 font-sans text-slate-700">{row.accessBaselineDesc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

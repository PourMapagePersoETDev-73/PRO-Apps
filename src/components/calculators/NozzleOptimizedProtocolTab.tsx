import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Gauge, Layers, Sparkles, Timer } from 'lucide-react';
import { BENCH_NOZZLE_STANDARDS } from '../../data/nozzleHeatingBenchData';
import {
  computeNozzleCpkMetrics,
  computeNozzleSteelMassKg,
  DEFAULT_MONOZONES_CONFIG,
  optimizeNozzleBandLayout,
  simulateNozzleThermalBench,
  type MonozoneSpiralConfig,
  type SupplierType,
} from '../../utils/nozzleHeatingSolver';

interface NozzleOptimizedProtocolTabProps {
  setpointC: number;
  supplier: SupplierType;
  plasticFlowEnabled: boolean;
  monoConfig: MonozoneSpiralConfig;
  onApplyOptimizedToBench: (params: {
    bodyLengthMm: number;
    heatingMode: 'multizone' | 'monozone';
    monoConfig?: MonozoneSpiralConfig;
  }) => void;
}

interface SequenceStep {
  id: string;
  phase: string;
  trialsCount: number;
  title: string;
  whatToRun: string;
  immediateFindings: string[];
  outcomeBadge: string;
}

const OPTIMIZED_PROTOCOL_SEQUENCES: SequenceStep[] = [
  {
    id: 'seq-1',
    phase: 'Séquence 1 · Jours 1–2',
    trialsCount: 6,
    title: 'Répétabilité (σ), Loi W/kg & Profil Continu (hors trous X1..X18)',
    whatToRun:
      '3 répétitions sur Z156 (0,60 kg) et 3 sur Z520 (2,68 kg) avec relevé caméra IR / sonde continue + mesure PIC interne sous collier.',
    immediateFindings: [
      'Mesure immédiate de la dispersion intrinsèque Zoppas (σ = 3,9–4,3 °C) sans attendre l’Acte 2.',
      'Calibration de la loi de chauffe W/kg : seuil ≥ 450 W/kg requis pour tenir ≤ 15,5 min à 250 °C (explique les 37–52 min du Monozone à 225–260 W/kg).',
      'Suppression de l’angle mort des perçages fixes X1..X18 qui masquaient les pics internes (PIC) et les vallées entre trous.',
    ],
    outcomeBadge: 'Seuil ≥ 450 W/kg établi',
  },
  {
    id: 'seq-2',
    phase: 'Séquence 2 · Jours 3–4',
    trialsCount: 8,
    title: 'Plan Factoriel Tête (CC50 vs CC90, Buse A/B & C) + Pont Embout',
    whatToRun:
      'Comparaison croisée CC50 (230 W) vs CC90 (420 W) × contact moule nominal/fort × X1TC (20%, 42%, 50%) sur Z156 & Z520.',
    immediateFindings: [
      'Élimination immédiate du CC90 en tête (surchauffe 295–310 °C sur Buse C avec X1TC = −21 mm).',
      'Standardisation unique du CC50 (230 W) en tête sur Buse A, B et C (gain immédiat + suppression d’une référence).',
      'Identification du retour thermique arrière : distance minimale CC1 → CC2 ≥ 60 mm pour ne pas surchauffer l’arrière de CC1.',
    ],
    outcomeBadge: 'CC50 universel validé',
  },
  {
    id: 'seq-3',
    phase: 'Séquence 3 · Jours 5–7',
    trialsCount: 12,
    title: 'Surface de Réponse (RSM) Espacements vs H_collier & Position THC',
    whatToRun:
      'Matrice fractionnaire H_suiveur ∈ {90, 170, 290, 330} × Pos THC ∈ {20%, 50%, 80%} × entraxe ∈ {60, 80, 100, 130 mm}.',
    immediateFindings: [
      'Mise en évidence directe de l’effet « réservoir calorifique » : THC à 20 % fait monter l’arrière à > 320 °C (essai 67/101).',
      'Loi d’espacement max décroissante selon la hauteur (CC90 : 160 mm → CC330 : 124 mm) par effet de moyenne du collier.',
      'Règle industrielle robuste : THC centré à 50 % + espacements 80 / 100 / 100 mm (Cpk ≥ 1,33 dès le premier jet).',
    ],
    outcomeBadge: 'Règle 80/100/100 · THC 50%',
  },
  {
    id: 'seq-4',
    phase: 'Séquence 4 · Jours 8–9',
    trialsCount: 8,
    title: 'Validation Flux Ø21, Bague DI & Spirale Monozone Pas Variable',
    whatToRun:
      'Vérification couplage DI (GRIPACIM vs sec, bague passe-fils −9 °C), modèle advection matière et option +5 spires centrales en Monozone.',
    immediateFindings: [
      'Démonstration que le banc sec (0 g/s) est le majorant conservateur (+6 à +18 °C en flux plastique, mais indispensable pour les pauses cycle).',
      'Validation de la matrice 1 799 buses (−11 343,45 €/an et −461 zones régulées) avec Z156 en 1 zone et Z520 en 2 zones.',
      'Qualification d’une spirale Monozone à pas variable (+5 spires serrées au milieu) pour remonter à > 365 W/kg sur buses longues.',
    ],
    outcomeBadge: 'Matrice 1 799 buses validée',
  },
];

export function NozzleOptimizedProtocolTab({
  setpointC,
  supplier,
  plasticFlowEnabled,
  monoConfig,
  onApplyOptimizedToBench,
}: NozzleOptimizedProtocolTabProps) {
  const [selectedZMm, setSelectedZMm] = useState<156 | 260 | 520 | 832>(520);
  const [strategyMode, setStrategyMode] = useState<'multizone_opt' | 'monozone_var'>('multizone_opt');
  const [chartFilterZ, setChartFilterZ] = useState<'all' | 156 | 260 | 520 | 832>('all');
  const [chartZoomTarget, setChartZoomTarget] = useState(false);
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null);

  const boostedMonoConfig: MonozoneSpiralConfig = useMemo(
    () => ({
      ...DEFAULT_MONOZONES_CONFIG,
      midBoostTurns: monoConfig.midBoostTurns > 0 ? monoConfig.midBoostTurns : 5,
      midBoostPitchMm: monoConfig.midBoostTurns > 0 ? monoConfig.midBoostPitchMm : 12,
      midBoostCenterPct: monoConfig.midBoostCenterPct,
      bodyPitchMm: monoConfig.bodyPitchMm,
    }),
    [monoConfig]
  );

  // Full benchmark table across all 4 nozzle standards (Z156..Z832)
  const wPerKgRows = useMemo(() => {
    return BENCH_NOZZLE_STANDARDS.map((std) => {
      const L = std.bodyLengthColdMm;
      const massKg = computeNozzleSteelMassKg(L);

      const legacyOpt = optimizeNozzleBandLayout(L, 'legacy_std', setpointC, 'hotrunner_20', supplier, false, true);
      const optLayout = optimizeNozzleBandLayout(L, 'direction_final', setpointC, 'hotrunner_20', supplier, false, true);

      const simLegacy = simulateNozzleThermalBench({
        bodyLengthMm: L,
        setpointC,
        moldTempC: 20,
        heatingMode: 'multizone',
        supplier,
        toleranceProfile: 'hotrunner_20',
        rulePolicy: 'legacy_std',
        tipFamily: 'EASYTIP',
        bands: legacyOpt.bands,
        tipOffsetMm: legacyOpt.tipOffsetMm,
        gapsBetweenMm: legacyOpt.gapsBetweenMm,
        gapToDiMm: 0,
        plasticFlowEnabled,
        bagueThermalBridge: false,
        gripacimGrease: true,
        protectiveTube: true,
        horizontalMount: true,
        excessTape3M: false,
        includeDisparityWorstCase: true,
      });

      const simOpt = simulateNozzleThermalBench({
        bodyLengthMm: L,
        setpointC,
        moldTempC: 20,
        heatingMode: 'multizone',
        supplier,
        toleranceProfile: 'hotrunner_20',
        rulePolicy: 'direction_final',
        tipFamily: 'EASYTIP',
        bands: optLayout.bands,
        tipOffsetMm: optLayout.tipOffsetMm,
        gapsBetweenMm: optLayout.gapsBetweenMm,
        gapToDiMm: 0,
        plasticFlowEnabled,
        bagueThermalBridge: false,
        gripacimGrease: true,
        protectiveTube: true,
        horizontalMount: true,
        excessTape3M: false,
        includeDisparityWorstCase: true,
      });

      const simMonoOrig = simulateNozzleThermalBench({
        bodyLengthMm: L,
        setpointC,
        moldTempC: 20,
        heatingMode: 'monozone',
        supplier,
        toleranceProfile: 'hotrunner_20',
        rulePolicy: 'legacy_std',
        tipFamily: 'EASYTIP',
        bands: [{ heightMm: 50, thcPosPct: 40 }],
        tipOffsetMm: 2,
        gapsBetweenMm: [],
        gapToDiMm: 0,
        monoConfig: DEFAULT_MONOZONES_CONFIG,
        plasticFlowEnabled,
        bagueThermalBridge: false,
        gripacimGrease: true,
        protectiveTube: true,
        horizontalMount: true,
        excessTape3M: false,
        includeDisparityWorstCase: true,
      });

      const simMonoVar = simulateNozzleThermalBench({
        bodyLengthMm: L,
        setpointC,
        moldTempC: 20,
        heatingMode: 'monozone',
        supplier,
        toleranceProfile: 'hotrunner_20',
        rulePolicy: 'legacy_std',
        tipFamily: 'EASYTIP',
        bands: [{ heightMm: 50, thcPosPct: 40 }],
        tipOffsetMm: 2,
        gapsBetweenMm: [],
        gapToDiMm: 0,
        monoConfig: boostedMonoConfig,
        plasticFlowEnabled,
        bagueThermalBridge: false,
        gripacimGrease: true,
        protectiveTube: true,
        horizontalMount: true,
        excessTape3M: false,
        includeDisparityWorstCase: true,
      });

      return {
        std,
        massKg,
        legacy: {
          sim: simLegacy,
          cpk: computeNozzleCpkMetrics(simLegacy, setpointC, 20, supplier).cpk,
        },
        optimized: {
          sim: simOpt,
          cpk: computeNozzleCpkMetrics(simOpt, setpointC, 20, supplier).cpk,
        },
        monoOrig: {
          sim: simMonoOrig,
          cpk: computeNozzleCpkMetrics(simMonoOrig, setpointC, 20, supplier).cpk,
        },
        monoVar: {
          sim: simMonoVar,
          cpk: computeNozzleCpkMetrics(simMonoVar, setpointC, 20, supplier).cpk,
        },
      };
    });
  }, [setpointC, supplier, plasticFlowEnabled, boostedMonoConfig]);

  const activeRow =
    wPerKgRows.find((r) => r.std.zMm === selectedZMm) ?? wPerKgRows[2];
  const activeFocus =
    strategyMode === 'multizone_opt' ? activeRow.optimized : activeRow.monoVar;

  // SVG W/kg vs Heat-up Time curve geometry (expanded height + zoom + collision-free labels)
  const cw = 860;
  const ch = 340;
  const pl = 58;
  const pr = 34;
  const pt = 30;
  const pb = 42;
  const pw = cw - pl - pr;
  const ph = ch - pt - pb;
  const xMin = 160;
  const xMax = 860;
  const yMin = chartZoomTarget ? 10.5 : 8;
  const yMax = chartZoomTarget ? 23.5 : 46;
  const sx = (wkg: number) =>
    pl + ((Math.max(xMin, Math.min(xMax, wkg)) - xMin) / (xMax - xMin)) * pw;
  const sy = (tMin: number) =>
    pt + (1 - (Math.max(yMin, Math.min(yMax, tMin)) - yMin) / (yMax - yMin)) * ph;

  const xTicks = [200, 300, 400, 500, 600, 700, 800];
  const yTicks = chartZoomTarget ? [12, 14, 15.5, 18, 20, 22] : [10, 15, 20, 25, 30, 35, 40, 45];

  const inertiaCurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let w = 180; w <= 850; w += 15) {
      const tEst = Math.max(12.5, Math.min(56, 12.2 + (10500 / w - 16)));
      if (tEst > yMax + 1) continue;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${sx(w).toFixed(1)} ${sy(tEst).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [yMax, yMin]);

  interface ChartPlotPoint {
    id: string;
    zMm: number;
    techKey: 'opt' | 'monoVar' | 'monoOrig';
    techLabel: string;
    shortLabel: string;
    wPerKg: number;
    powerW: number;
    heatUpMin: number;
    cpk: number;
    color: string;
    rawX: number;
    rawY: number;
    x: number;
    y: number;
    labelX: number;
    labelY: number;
    anchor: 'start' | 'middle' | 'end';
    needsLeader: boolean;
  }

  const { plottedPoints, outOfZoomCount, trajectoryPaths } = useMemo(() => {
    const visibleRows =
      chartFilterZ === 'all'
        ? wPerKgRows
        : wPerKgRows.filter((r) => r.std.zMm === chartFilterZ);

    let hiddenCount = 0;
    const rawPts: Omit<
      ChartPlotPoint,
      'x' | 'y' | 'labelX' | 'labelY' | 'anchor' | 'needsLeader'
    >[] = [];

    for (const row of visibleRows) {
      const defs = [
        {
          techKey: 'opt' as const,
          techLabel: 'Multizone DoE (80/100)',
          shortLabel: `Opt Z${row.std.zMm}`,
          sim: row.optimized.sim,
          cpk: row.optimized.cpk,
          color: '#0284C7',
        },
        {
          techKey: 'monoVar' as const,
          techLabel: `Spirale +${boostedMonoConfig.midBoostTurns} sp.`,
          shortLabel: `Mono+Sp Z${row.std.zMm}`,
          sim: row.monoVar.sim,
          cpk: row.monoVar.cpk,
          color: '#D97706',
        },
        {
          techKey: 'monoOrig' as const,
          techLabel: 'Monozone Origine',
          shortLabel: `Mono Z${row.std.zMm}`,
          sim: row.monoOrig.sim,
          cpk: row.monoOrig.cpk,
          color: '#DC2626',
        },
      ];

      for (const d of defs) {
        if (chartZoomTarget && d.sim.heatUpTimeMin > yMax) {
          hiddenCount += 1;
          continue;
        }
        rawPts.push({
          id: `${row.std.zMm}-${d.techKey}`,
          zMm: row.std.zMm,
          techKey: d.techKey,
          techLabel: d.techLabel,
          shortLabel: d.shortLabel,
          wPerKg: d.sim.installedWPerKg,
          powerW: d.sim.installedPowerW,
          heatUpMin: d.sim.heatUpTimeMin,
          cpk: d.cpk,
          color: d.color,
          rawX: sx(d.sim.installedWPerKg),
          rawY: sy(d.sim.heatUpTimeMin),
        });
      }
    }

    // Step 1: De-overlap markers that share nearly identical coordinates
    const placedMarkers = rawPts.map((p) => ({ ...p, x: p.rawX, y: p.rawY }));
    for (let i = 0; i < placedMarkers.length; i++) {
      for (let j = i + 1; j < placedMarkers.length; j++) {
        const a = placedMarkers[i];
        const b = placedMarkers[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 11) {
          const shift = (11 - dist) * 0.55 + 2.5;
          a.x = Math.max(pl + 8, a.x - shift);
          b.x = Math.min(pl + pw - 8, b.x + shift);
        }
      }
    }

    // Step 2: 2D bounding-box collision-free label placement
    interface Box {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }
    const boxesOverlap = (a: Box, b: Box, pad = 2) =>
      a.x1 < b.x2 + pad && a.x2 + pad > b.x1 && a.y1 < b.y2 + pad && a.y2 + pad > b.y1;

    // Reserve marker circles + static threshold annotation boxes
    const occupied: Box[] = placedMarkers.map((m) => ({
      x1: m.x - 8,
      y1: m.y - 8,
      x2: m.x + 8,
      y2: m.y + 8,
    }));
    // Target 15.5 min label on far left
    occupied.push({
      x1: pl + 4,
      y1: sy(15.5) - 18,
      x2: pl + 168,
      y2: sy(15.5) - 2,
    });
    // Threshold 450 W/kg label at top
    occupied.push({
      x1: sx(450) + 4,
      y1: pt + 2,
      x2: sx(450) + 128,
      y2: pt + 20,
    });

    const candidates: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }[] = [
      { dx: 0, dy: -16, anchor: 'middle' },
      { dx: 0, dy: 21, anchor: 'middle' },
      { dx: 12, dy: -10, anchor: 'start' },
      { dx: -12, dy: -10, anchor: 'end' },
      { dx: 12, dy: 16, anchor: 'start' },
      { dx: -12, dy: 16, anchor: 'end' },
      { dx: 0, dy: -32, anchor: 'middle' },
      { dx: 0, dy: 36, anchor: 'middle' },
      { dx: 26, dy: -26, anchor: 'start' },
      { dx: -26, dy: -26, anchor: 'end' },
      { dx: 26, dy: 30, anchor: 'start' },
      { dx: -26, dy: 30, anchor: 'end' },
      { dx: 0, dy: -48, anchor: 'middle' },
      { dx: 0, dy: 50, anchor: 'middle' },
      { dx: 42, dy: -40, anchor: 'start' },
      { dx: -42, dy: -40, anchor: 'end' },
      { dx: 42, dy: 42, anchor: 'start' },
      { dx: -42, dy: 42, anchor: 'end' },
      { dx: 54, dy: 4, anchor: 'start' },
      { dx: -54, dy: 4, anchor: 'end' },
    ];

    const finalPts: ChartPlotPoint[] = placedMarkers.map((m) => {
      const labelW = m.shortLabel.length * 6.2 + 8;
      const labelH = 13;

      let best = {
        lx: m.x,
        ly: m.y - 16,
        anchor: 'middle' as 'start' | 'middle' | 'end',
        box: { x1: m.x - labelW / 2, y1: m.y - 27, x2: m.x + labelW / 2, y2: m.y - 14 },
        score: Number.POSITIVE_INFINITY,
      };

      for (const cand of candidates) {
        const lx = m.x + cand.dx;
        const ly = m.y + cand.dy;
        const x1 =
          cand.anchor === 'middle'
            ? lx - labelW / 2
            : cand.anchor === 'start'
            ? lx
            : lx - labelW;
        const x2 = x1 + labelW;
        const y1 = ly - 10;
        const y2 = y1 + labelH;
        const box: Box = { x1, y1, x2, y2 };

        // Out-of-bounds penalty
        let penalty = Math.hypot(cand.dx, cand.dy) * 0.25;
        if (x1 < pl + 2 || x2 > pl + pw - 2 || y1 < pt + 2 || y2 > pt + ph - 2) {
          penalty += 2000;
        }
        for (const occ of occupied) {
          if (boxesOverlap(box, occ, 3)) {
            penalty += 600;
          }
        }
        // Mild penalty for crossing 15.5 min target line
        const targetY = sy(15.5);
        if (y1 <= targetY + 2 && y2 >= targetY - 2) {
          penalty += 80;
        }

        if (penalty < best.score) {
          best = { lx, ly, anchor: cand.anchor, box, score: penalty };
        }
      }

      occupied.push(best.box);
      const dist = Math.hypot(best.lx - m.x, best.ly - m.y);
      return {
        ...m,
        labelX: best.lx,
        labelY: best.ly,
        anchor: best.anchor,
        needsLeader: dist > 18,
      };
    });

    // Trajectory polylines per nozzle when filtered or hovered
    const paths = visibleRows.map((row) => {
      const pts = finalPts
        .filter((p) => p.zMm === row.std.zMm)
        .sort((a, b) => a.wPerKg - b.wPerKg);
      return {
        zMm: row.std.zMm,
        d: pts.length >= 2 ? pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') : '',
      };
    });

    return { plottedPoints: finalPts, outOfZoomCount: hiddenCount, trajectoryPaths: paths };
  }, [wPerKgRows, chartFilterZ, chartZoomTarget, yMin, yMax, boostedMonoConfig.midBoostTurns]);

  const inspectedPoint =
    plottedPoints.find((p) => p.id === hoveredPointId) ??
    plottedPoints.find(
      (p) =>
        p.zMm === selectedZMm &&
        p.techKey === (strategyMode === 'multizone_opt' ? 'opt' : 'monoVar')
    ) ??
    plottedPoints[0] ??
    null;

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-950">
              Protocole Optimisé (DoE 34 Essais) &amp; Facteur Puissance / Masse Acier (W/kg)
            </h2>
            <p className="text-xs text-slate-600 max-w-4xl leading-relaxed">
              Ce que le plan d’expérience optimal aurait permis de découvrir dès les 9 premiers jours
              (34 essais ciblés contre 135 essais réalisés), en intégrant le dimensionnement{' '}
              <span className="font-mono font-bold text-slate-800">W/kg d’acier Ø37/Ø21</span> et
              la spirale Monozone à pas variable.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onApplyOptimizedToBench({
                bodyLengthMm: activeRow.std.bodyLengthColdMm,
                heatingMode: strategyMode === 'multizone_opt' ? 'multizone' : 'monozone',
                monoConfig: strategyMode === 'monozone_var' ? boostedMonoConfig : undefined,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-600 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Charger Z{activeRow.std.zMm} sur le Banc Virtuel</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Interactive Focus Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold text-slate-700">
              Buse de référence analysée (Masse acier Ø37/Ø21 : 5,72 kg/m)
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {wPerKgRows.map((row) => (
                <button
                  key={`opt-z-${row.std.zMm}`}
                  type="button"
                  onClick={() => setSelectedZMm(row.std.zMm as 156 | 260 | 520 | 832)}
                  className={`py-1.5 px-2 text-xs font-mono font-bold rounded-md border cursor-pointer ${
                    selectedZMm === row.std.zMm
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Z{row.std.zMm} ({row.massKg.toFixed(2)}kg)
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold text-slate-700">
              Architecture issue du protocole optimisé
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-0.5 bg-white border border-slate-300 rounded-lg">
              <button
                type="button"
                onClick={() => setStrategyMode('multizone_opt')}
                className={`py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                  strategyMode === 'multizone_opt'
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Multizone DoE (80/100 · CC50)
              </button>
              <button
                type="button"
                onClick={() => setStrategyMode('monozone_var')}
                className={`py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                  strategyMode === 'monozone_var'
                    ? 'bg-amber-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Spirale Pas Variable (+{boostedMonoConfig.midBoostTurns} spires)
              </button>
            </div>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-700" />
              <span>Effort d’Essai DoE</span>
            </p>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-emerald-800">
              34 essais <span className="text-xs font-bold text-emerald-700">(−74,8 %)</span>
            </p>
            <p className="text-[11px] text-emerald-900 font-mono">
              vs 135 essais historiques (~27 jours banc économisés)
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-sky-700" />
              <span>Masse Acier &amp; Puissance</span>
            </p>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950">
              {activeRow.massKg.toFixed(2)} kg · {activeFocus.sim.installedPowerW} W
            </p>
            <p className="text-[11px] text-slate-600 font-mono tabular-nums">
              Maintien {activeFocus.sim.avgSteadyPowerW} W · Énergie {activeFocus.sim.energyTo250Wh} Wh
            </p>
          </div>

          <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-orange-600" />
              <span>Facteur Puissance / Masse</span>
            </p>
            <p
              className={`text-2xl font-extrabold font-mono tabular-nums ${
                activeFocus.sim.installedWPerKg >= 420
                  ? 'text-sky-900'
                  : 'text-amber-700'
              }`}
            >
              {activeFocus.sim.installedWPerKg} W/kg
            </p>
            <p className="text-[11px] text-sky-900 font-mono tabular-nums">
              Cible ≥ 450 W/kg installés ({activeFocus.sim.steadyWPerKg} W/kg maintien)
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-slate-700" />
              <span>Montée 250 °C &amp; C_pk</span>
            </p>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-950">
              {activeFocus.sim.heatUpTimeMin} min · Cpk {activeFocus.cpk.toFixed(2)}
            </p>
            <p className="text-[11px] text-slate-600 font-mono tabular-nums">
              Plage {activeFocus.sim.tMinChannelC.toFixed(0)}–{activeFocus.sim.tMaxChannelC.toFixed(0)} °C (cible ≤ 15,5 min)
            </p>
          </div>
        </div>
      </section>

      {/* 4 Chronological Sequences of the Ideal DoE Protocol */}
      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950">
              Le Protocole en 4 Séquences (34 Essais) &amp; Découvertes Immédiates
            </h3>
            <p className="text-xs text-slate-600">
              Ordre logique qui aurait évité les biais des trous fixes X1..X18 et révélé dès le départ le rôle du THC, du CC50 et du W/kg.
            </p>
          </div>
          <span className="font-mono text-xs font-bold px-2.5 py-1 bg-slate-100 border border-slate-300 rounded-lg text-slate-900">
            Total : 6 + 8 + 12 + 8 = 34 essais
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {OPTIMIZED_PROTOCOL_SEQUENCES.map((seq) => (
            <article
              key={seq.id}
              className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-sky-800">
                  {seq.phase} · {seq.trialsCount} essais
                </span>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md">
                  {seq.outcomeBadge}
                </span>
              </div>
              <h4 className="text-sm font-extrabold text-slate-950">{seq.title}</h4>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong>Méthode :</strong> {seq.whatToRun}
              </p>
              <div className="pt-2 border-t border-slate-200 space-y-1">
                <p className="text-[11px] font-extrabold text-slate-900 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Résultats trouvés dès cette séquence :</span>
                </p>
                <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                  {seq.immediateFindings.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* W/kg vs Heat-Up Curve + Full Comparative Table across Z156..Z832 */}
      <section className="bg-white border border-slate-300 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950">
              Loi Puissance / Masse d’Acier (W/kg) vs Temps de Montée à 250 °C
            </h3>
            <p className="text-xs text-slate-600">
              Pour un corps acier Ø37/Ø21 mm (5,72 kg/m, Cp = 470 J/kg·K), chauffer de 20 → 250 °C en ≤ 15,5 min requiert ~450–600 W/kg installés (soit ~180–240 W/kg nets absorbés).
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
            5,72 kg/m · 30,0 Wh/kg sensibles (+28 % pertes)
          </span>
        </div>

        {/* Chart Toolbar: Filter by Buse + Zoom Zone Cible + Clean Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] inline-block" />
              Multizone DoE (●)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#D97706] rotate-45 inline-block" />
              Spirale +{boostedMonoConfig.midBoostTurns} sp. (◆)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#DC2626] inline-block" />
              Monozone origine (■)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" />
              Loi 1/(W/kg)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 p-0.5 bg-white border border-slate-300 rounded-lg">
              {(['all', 156, 260, 520, 832] as const).map((z) => (
                <button
                  key={`flt-${z}`}
                  type="button"
                  onClick={() => setChartFilterZ(z)}
                  className={`px-2 py-1 text-[11px] font-mono font-bold rounded-md cursor-pointer whitespace-nowrap ${
                    chartFilterZ === z
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {z === 'all' ? 'Toutes' : `Z${z}`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 p-0.5 bg-white border border-slate-300 rounded-lg">
              <button
                type="button"
                onClick={() => setChartZoomTarget(false)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer whitespace-nowrap ${
                  !chartZoomTarget
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Vue complète
              </button>
              <button
                type="button"
                onClick={() => setChartZoomTarget(true)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer whitespace-nowrap ${
                  chartZoomTarget
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Zoom ≤ 23 min
              </button>
            </div>
          </div>
        </div>

        {/* SVG Chart: W/kg (X) vs Heat-up Time (Y) */}
        <div className="w-full overflow-x-auto border border-slate-200 rounded-xl p-3 bg-white space-y-2">
          {/* Interactive Telemetry Probe Bar */}
          {inspectedPoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: inspectedPoint.color }}
                />
                <span className="font-extrabold">Z{inspectedPoint.zMm}</span>
                <span className="text-slate-400">·</span>
                <span>{inspectedPoint.techLabel}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[11px]">
                <span className="text-slate-700">
                  Puissance : <strong className="text-slate-950">{inspectedPoint.powerW} W</strong>
                </span>
                <span className="text-slate-700">
                  Facteur :{' '}
                  <strong
                    className={
                      inspectedPoint.wPerKg >= 450 ? 'text-emerald-700' : 'text-amber-700'
                    }
                  >
                    {inspectedPoint.wPerKg} W/kg
                  </strong>
                </span>
                <span className="text-slate-700">
                  Montée 250 °C :{' '}
                  <strong
                    className={
                      inspectedPoint.heatUpMin <= 15.5 ? 'text-emerald-700' : 'text-red-700'
                    }
                  >
                    {inspectedPoint.heatUpMin} min
                  </strong>
                </span>
                <span className="text-slate-700">
                  C_pk : <strong className="text-slate-950">{inspectedPoint.cpk.toFixed(2)}</strong>
                </span>
              </div>
            </div>
          )}

          <svg viewBox={`0 0 ${cw} ${ch}`} className="w-full min-w-[660px] h-auto select-none">
            {/* Target optimal quadrant: >= 450 W/kg & <= 15.5 min */}
            <rect
              x={sx(450)}
              y={sy(15.5)}
              width={sx(xMax) - sx(450)}
              height={sy(yMin) - sy(15.5)}
              fill="#10B981"
              fillOpacity={0.08}
            />

            {/* Grid lines */}
            {xTicks.map((wkg) => (
              <g key={`gx-${wkg}`}>
                <line x1={sx(wkg)} y1={pt} x2={sx(wkg)} y2={pt + ph} stroke="#E2E8F0" />
                <text
                  x={sx(wkg)}
                  y={ch - 14}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="10.5"
                  fontFamily="monospace"
                >
                  {wkg} W/kg
                </text>
              </g>
            ))}
            {yTicks.map((tm) => (
              <g key={`gy-${tm}`}>
                <line
                  x1={pl}
                  y1={sy(tm)}
                  x2={pl + pw}
                  y2={sy(tm)}
                  stroke={tm === 15.5 ? '#CBD5E1' : '#E2E8F0'}
                />
                <text
                  x={pl - 8}
                  y={sy(tm) + 3.5}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10.5"
                  fontFamily="monospace"
                >
                  {tm}m
                </text>
              </g>
            ))}

            {/* Axes border */}
            <line x1={pl} y1={pt} x2={pl} y2={pt + ph} stroke="#CBD5E1" strokeWidth={1.2} />
            <line
              x1={pl}
              y1={pt + ph}
              x2={pl + pw}
              y2={pt + ph}
              stroke="#CBD5E1"
              strokeWidth={1.2}
            />

            {/* Target <= 15.5 min line & >= 450 W/kg line */}
            <line
              x1={pl}
              y1={sy(15.5)}
              x2={pl + pw}
              y2={sy(15.5)}
              stroke="#059669"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text
              x={pl + 6}
              y={sy(15.5) - 6}
              fill="#047857"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="monospace"
              stroke="#FFFFFF"
              strokeWidth={3.5}
              paintOrder="stroke"
            >
              Cible 250 °C : ≤ 15,5 min
            </text>

            <line
              x1={sx(450)}
              y1={pt}
              x2={sx(450)}
              y2={pt + ph}
              stroke="#0284C7"
              strokeWidth={1.4}
              strokeDasharray="4 4"
            />
            <text
              x={sx(450) + 6}
              y={pt + 13}
              fill="#0369A1"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="monospace"
              stroke="#FFFFFF"
              strokeWidth={3.5}
              paintOrder="stroke"
            >
              Seuil ≥ 450 W/kg
            </text>

            {/* Theoretical 1/(W/kg) inertia curve */}
            <path
              d={inertiaCurvePath}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={1.8}
              strokeDasharray="3 3"
            />

            {/* Subtle trajectory link when a single buse is filtered or hovered */}
            {trajectoryPaths.map((tp) => {
              const isHighlighted =
                chartFilterZ === tp.zMm ||
                (hoveredPointId !== null && hoveredPointId.startsWith(`${tp.zMm}-`));
              if (!tp.d || !isHighlighted) return null;
              return (
                <path
                  key={`traj-${tp.zMm}`}
                  d={tp.d}
                  fill="none"
                  stroke="#0F172A"
                  strokeOpacity={0.28}
                  strokeWidth={1.6}
                  strokeDasharray="2 3"
                />
              );
            })}

            {/* Leader lines first (behind markers & labels) */}
            {plottedPoints.map((ptItem) => {
              if (!ptItem.needsLeader) return null;
              const targetY =
                ptItem.anchor === 'middle'
                  ? ptItem.labelY > ptItem.y
                    ? ptItem.labelY - 11
                    : ptItem.labelY + 3
                  : ptItem.labelY - 3;
              return (
                <line
                  key={`ldr-${ptItem.id}`}
                  x1={ptItem.x}
                  y1={ptItem.y}
                  x2={ptItem.labelX}
                  y2={targetY}
                  stroke="#94A3B8"
                  strokeWidth={1}
                />
              );
            })}

            {/* Plotted markers (distinct shapes per technology) */}
            {plottedPoints.map((ptItem) => {
              const isSelectedZ = ptItem.zMm === selectedZMm;
              const isHovered = ptItem.id === hoveredPointId;
              const dimmed =
                hoveredPointId !== null &&
                !isHovered &&
                !hoveredPointId.startsWith(`${ptItem.zMm}-`);
              const opacity = dimmed ? 0.35 : 1;

              return (
                <g
                  key={`mk-${ptItem.id}`}
                  style={{ opacity, cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredPointId(ptItem.id)}
                  onMouseLeave={() => setHoveredPointId(null)}
                  onClick={() => setSelectedZMm(ptItem.zMm as 156 | 260 | 520 | 832)}
                >
                  {(isHovered || (chartFilterZ === 'all' && isSelectedZ)) && (
                    <circle
                      cx={ptItem.x}
                      cy={ptItem.y}
                      r={isHovered ? 10 : 8.5}
                      fill="none"
                      stroke={ptItem.color}
                      strokeOpacity={0.35}
                      strokeWidth={1.5}
                    />
                  )}

                  {ptItem.techKey === 'opt' && (
                    <circle
                      cx={ptItem.x}
                      cy={ptItem.y}
                      r={5.5}
                      fill={ptItem.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  )}
                  {ptItem.techKey === 'monoVar' && (
                    <polygon
                      points={`${ptItem.x},${ptItem.y - 6.5} ${ptItem.x + 6.5},${ptItem.y} ${ptItem.x},${ptItem.y + 6.5} ${ptItem.x - 6.5},${ptItem.y}`}
                      fill={ptItem.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.4}
                    />
                  )}
                  {ptItem.techKey === 'monoOrig' && (
                    <rect
                      x={ptItem.x - 4.8}
                      y={ptItem.y - 4.8}
                      width={9.6}
                      height={9.6}
                      rx={1.5}
                      fill={ptItem.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.4}
                    />
                  )}
                </g>
              );
            })}

            {/* Collision-free labels rendered on top with crisp white halo */}
            {plottedPoints.map((ptItem) => {
              const isHovered = ptItem.id === hoveredPointId;
              const dimmed =
                hoveredPointId !== null &&
                !isHovered &&
                !hoveredPointId.startsWith(`${ptItem.zMm}-`);

              return (
                <text
                  key={`lbl-${ptItem.id}`}
                  x={ptItem.labelX}
                  y={ptItem.labelY}
                  textAnchor={ptItem.anchor}
                  fill={ptItem.color}
                  fontSize={isHovered ? '11' : '10'}
                  fontWeight={ptItem.techKey === 'opt' || isHovered ? '700' : '600'}
                  fontFamily="monospace"
                  stroke="#FFFFFF"
                  strokeWidth={3.8}
                  paintOrder="stroke"
                  style={{ opacity: dimmed ? 0.35 : 1, cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredPointId(ptItem.id)}
                  onMouseLeave={() => setHoveredPointId(null)}
                  onClick={() => setSelectedZMm(ptItem.zMm as 156 | 260 | 520 | 832)}
                >
                  {ptItem.shortLabel}
                </text>
              );
            })}
          </svg>

          {chartZoomTarget && outOfZoomCount > 0 && (
            <p className="text-[11px] font-mono text-slate-600 px-1">
              Note : {outOfZoomCount} point{outOfZoomCount > 1 ? 's' : ''} Monozone (&gt; {yMax} min) masqué{outOfZoomCount > 1 ? 's' : ''} en mode Zoom. Revenez sur « Vue complète » pour les afficher.
            </p>
          )}
        </div>

        {/* Full W/kg Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-700 font-bold">
                <th className="py-2.5 px-3">Buse &amp; Masse</th>
                <th className="py-2.5 px-3">Technologie</th>
                <th className="py-2.5 px-3 text-right">Puissance Inst.</th>
                <th className="py-2.5 px-3 text-right">Facteur W/kg</th>
                <th className="py-2.5 px-3 text-right">Couverture</th>
                <th className="py-2.5 px-3 text-right">Montée 250°C</th>
                <th className="py-2.5 px-3 text-right">C_pk</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {wPerKgRows.flatMap((row) => {
                const items = [
                  {
                    key: `${row.std.zMm}-opt`,
                    tech: 'Multizone DoE (80/100)',
                    sim: row.optimized.sim,
                    cpk: row.optimized.cpk,
                    mode: 'multizone' as const,
                    monoCfg: undefined,
                    badgeClass: 'text-sky-800 font-bold',
                  },
                  {
                    key: `${row.std.zMm}-monovar`,
                    tech: `Spirale +${boostedMonoConfig.midBoostTurns} sp. milieu`,
                    sim: row.monoVar.sim,
                    cpk: row.monoVar.cpk,
                    mode: 'monozone' as const,
                    monoCfg: boostedMonoConfig,
                    badgeClass: 'text-amber-800 font-bold',
                  },
                  {
                    key: `${row.std.zMm}-monoorig`,
                    tech: 'Monozone 817019 (origine)',
                    sim: row.monoOrig.sim,
                    cpk: row.monoOrig.cpk,
                    mode: 'monozone' as const,
                    monoCfg: DEFAULT_MONOZONES_CONFIG,
                    badgeClass: 'text-red-700',
                  },
                ];
                return items.map((it, i) => (
                  <tr key={it.key} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-sans font-bold text-slate-950">
                      {i === 0 ? `Z${row.std.zMm} (${row.massKg.toFixed(2)} kg)` : ''}
                    </td>
                    <td className={`py-2 px-3 font-sans ${it.badgeClass}`}>{it.tech}</td>
                    <td className="py-2 px-3 text-right">{it.sim.installedPowerW} W</td>
                    <td
                      className={`py-2 px-3 text-right font-extrabold ${
                        it.sim.installedWPerKg >= 420
                          ? 'text-emerald-700'
                          : it.sim.installedWPerKg >= 320
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {it.sim.installedWPerKg} W/kg
                    </td>
                    <td className="py-2 px-3 text-right">{it.sim.bandCoveragePct}%</td>
                    <td className="py-2 px-3 text-right">{it.sim.heatUpTimeMin} min</td>
                    <td
                      className={`py-2 px-3 text-right font-bold ${
                        it.cpk >= 1.33
                          ? 'text-emerald-700'
                          : it.cpk >= 1.0
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {it.cpk.toFixed(2)}
                    </td>
                    <td className="py-2 px-3 text-right font-sans">
                      <button
                        type="button"
                        onClick={() =>
                          onApplyOptimizedToBench({
                            bodyLengthMm: row.std.bodyLengthColdMm,
                            heatingMode: it.mode,
                            monoConfig: it.monoCfg,
                          })
                        }
                        className="px-2 py-1 text-[11px] font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded cursor-pointer whitespace-nowrap"
                      >
                        Simuler →
                      </button>
                    </td>
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

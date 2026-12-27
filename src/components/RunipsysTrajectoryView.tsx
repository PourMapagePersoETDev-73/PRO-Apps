import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  Car,
  FileText,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  TrendingDown,
  X,
} from 'lucide-react';

export type TrajectoryVehicleMode = 'boat' | 'car';

interface TrajectoryYearData {
  year: number;
  title: string;
  events: string[];
  caM: number; // Chiffre d'affaires (M€) -> "force / poussée"
  rnM: number | null; // Résultat net (M€)
  headcountNote?: string;
  baseHalfWidth: number; // 0..1 visual corridor half-width
  baseWallPressure: number; // 0..1 cumulative conjuncture/social/quality pressure
  socialScore: number; // 0..100
  conjunctureScore: number; // 0..100
  qualityScore: number; // 0..100
}

const TRAJECTORY_DATA: TrajectoryYearData[] = [
  {
    year: 2020,
    title: 'Rachat par Yudo',
    events: [
      'Rachat par Yudo',
      'Conjoncture et marché auto en baisse',
      '5 licenciements éco.',
    ],
    caM: 6.84,
    rnM: -0.6,
    baseHalfWidth: 0.88,
    baseWallPressure: 0.24,
    socialScore: 30,
    conjunctureScore: 42,
    qualityScore: 22,
  },
  {
    year: 2021,
    title: 'Bascule Wuhan',
    events: [
      'Bascule des composants de Wuhan',
      'Fermeture du fournisseur principal (nov.)',
    ],
    caM: 6.74,
    rnM: -1.2,
    baseHalfWidth: 0.78,
    baseWallPressure: 0.4,
    socialScore: 38,
    conjunctureScore: 48,
    qualityScore: 46,
  },
  {
    year: 2022,
    title: 'Crise métaux & qualité',
    events: [
      'Crise : métaux et prix',
      'Qualité fab. Yudo',
      '9 licenciements éco. (accords syndicaux)',
    ],
    caM: 7.76,
    rnM: -1.5,
    baseHalfWidth: 0.65,
    baseWallPressure: 0.58,
    socialScore: 68,
    conjunctureScore: 65,
    qualityScore: 72,
  },
  {
    year: 2023,
    title: 'Humain & démissions',
    events: [
      'Incompréhensions culturelles : humain et qualité',
      'Démissions',
    ],
    caM: 8.18,
    rnM: -1.3,
    baseHalfWidth: 0.5,
    baseWallPressure: 0.72,
    socialScore: 78,
    conjunctureScore: 68,
    qualityScore: 76,
  },
  {
    year: 2024,
    title: 'Bascule Suzhou',
    events: [
      'Production basculée vers Suzhou',
      '5 licenciements éco.',
    ],
    caM: 5.54,
    rnM: -2.1,
    baseHalfWidth: 0.36,
    baseWallPressure: 0.86,
    socialScore: 86,
    conjunctureScore: 80,
    qualityScore: 84,
  },
  {
    year: 2025,
    title: 'Érosion critique',
    events: [
      'Conjoncture toujours plus difficile',
      '32 salariés (72 en 2018)',
    ],
    caM: 3.8,
    rnM: null,
    headcountNote: '32 / 72',
    baseHalfWidth: 0.22,
    baseWallPressure: 1.0,
    socialScore: 95,
    conjunctureScore: 92,
    qualityScore: 88,
  },
];

const PDF_PATH = '/assets/aistudio/Runipsys_trajectoire_vue_dessus_f3085ae2.pdf';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateTrajectory(progress: number): {
  yearFloat: number;
  caM: number;
  rnM: number | null;
  halfWidth: number;
  baseWallPressure: number;
  socialScore: number;
  conjunctureScore: number;
  qualityScore: number;
  nearestIndex: number;
} {
  const maxIdx = TRAJECTORY_DATA.length - 1;
  const clamped = clamp(progress, 0, maxIdx + 0.55); // allow slight overshoot past 2025 toward the wall
  const i0 = Math.min(maxIdx - 1, Math.floor(clamped));
  const i1 = i0 + 1;
  const t = clamp(clamped - i0, 0, 1);

  const d0 = TRAJECTORY_DATA[i0];
  const d1 = TRAJECTORY_DATA[i1];

  const extra = Math.max(0, clamped - maxIdx);
  const caM = extra > 0 ? Math.max(2.1, d1.caM - extra * 2.1) : lerp(d0.caM, d1.caM, t);
  const halfWidth =
    extra > 0 ? Math.max(0.11, d1.baseHalfWidth - extra * 0.16) : lerp(d0.baseHalfWidth, d1.baseHalfWidth, t);
  const baseWallPressure =
    extra > 0 ? Math.min(1.28, d1.baseWallPressure + extra * 0.45) : lerp(d0.baseWallPressure, d1.baseWallPressure, t);

  const nearestIndex = clamp(Math.round(clamped), 0, maxIdx);
  const rnM =
    d0.rnM !== null && d1.rnM !== null
      ? lerp(d0.rnM, d1.rnM, t)
      : TRAJECTORY_DATA[nearestIndex].rnM;

  return {
    yearFloat: 2020 + clamped,
    caM,
    rnM,
    halfWidth,
    baseWallPressure,
    socialScore: lerp(d0.socialScore, d1.socialScore, t),
    conjunctureScore: lerp(d0.conjunctureScore, d1.conjunctureScore, t),
    qualityScore: lerp(d0.qualityScore, d1.qualityScore, t),
    nearestIndex,
  };
}

/**
 * Computes steering angle (deg) and relative effort required to avoid the growing wall/abyss.
 * In 2020 (far from wall, high relative margin), ~14° gentle correction suffices.
 * By 2025+ (close to the wall, low CA push, huge wall height), ~160–178° (almost a 180° U-turn) is required.
 */
function computeAvoidanceMetrics(
  progress: number,
  caOverrideRatio: number,
  wallMultiplier: number
): {
  requiredAngleDeg: number;
  effortIndex: number; // 1.0 in 2020 baseline -> up to ~12+
  wallHeightFactor: number; // 0.35 -> 1.8
  distanceRemainingPct: number; // 100% -> 0%
  severityLabel: string;
  severityColor: string;
  caForceNorm: number;
} {
  const maxIdx = TRAJECTORY_DATA.length - 1;
  const norm = clamp(progress / (maxIdx + 0.5), 0, 1);
  const interp = interpolateTrajectory(progress);

  // Wall grows with time + conjuncture/social multiplier
  const wallHeightFactor = clamp(interp.baseWallPressure * wallMultiplier * 1.15, 0.22, 1.9);

  // Force (CA) helps push through / execute a turn before stalling
  const effectiveCa = Math.max(1.5, interp.caM * caOverrideRatio);
  const caForceNorm = clamp(effectiveCa / 8.5, 0.2, 1.25);

  // Remaining distance to the wall (1 -> 0)
  const dRem = clamp(1 - norm * 0.94, 0.05, 1);

  // Non-linear geometric avoidance angle: atan2(wallHeight, distance * caStrength) scaled cleanly to 12°..178°
  const rawRatio = (wallHeightFactor * 0.62) / (Math.pow(dRem, 1.18) * (0.55 + caForceNorm * 0.65));
  const angleRad = Math.atan(rawRatio) * 1.38;
  const requiredAngleDeg = clamp(Math.round((angleRad * 180) / Math.PI), 12, 178);

  // Steering force / lateral energy grows like 1 / dRem^1.5 * wallFactor
  const effortRaw = Math.pow(1 / (0.28 + dRem * 0.9), 1.65) * (0.55 + wallHeightFactor * 0.55) / (0.65 + caForceNorm * 0.35);
  const effortIndex = Math.max(1, effortRaw);

  const distanceRemainingPct = Math.round(clamp((1 - norm) * 100, 0, 100));

  let severityLabel = 'Cap corrigeable facilement';
  let severityColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
  if (requiredAngleDeg >= 135) {
    severityLabel = 'Demi-tour critique (≈ 180°)';
    severityColor = 'text-rose-800 bg-rose-50 border-rose-300';
  } else if (requiredAngleDeg >= 85) {
    severityLabel = 'Manœuvre d’urgence lourde';
    severityColor = 'text-orange-800 bg-orange-50 border-orange-300';
  } else if (requiredAngleDeg >= 42) {
    severityLabel = 'Correction déjà exigeante';
    severityColor = 'text-amber-800 bg-amber-50 border-amber-300';
  }

  return {
    requiredAngleDeg,
    effortIndex,
    wallHeightFactor,
    distanceRemainingPct,
    severityLabel,
    severityColor,
    caForceNorm,
  };
}

export function RunipsysTrajectoryView() {
  const [mode, setMode] = useState<TrajectoryVehicleMode>('boat');
  const [progress, setProgress] = useState<number>(0.15); // 0 = 2020, 5 = 2025, 5.45 = impact zone
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [caFactor, setCaFactor] = useState<number>(1); // 0.5x .. 1.6x
  const [conjunctureBoost, setConjunctureBoost] = useState<number>(1); // 0.6 .. 1.5
  const [socialBoost, setSocialBoost] = useState<number>(1); // 0.6 .. 1.5
  const [evasionActive, setEvasionActive] = useState<boolean>(false);
  const [evasionT, setEvasionT] = useState<number>(0); // 0..1 animation of attempting the turn
  const [userSteerDeg, setUserSteerDeg] = useState<number>(45);
  const [showPdfModal, setShowPdfModal] = useState<boolean>(false);
  const lastFrameRef = useRef<number | null>(null);

  const wallMultiplier = useMemo(
    () => (conjunctureBoost * 0.55 + socialBoost * 0.45),
    [conjunctureBoost, socialBoost]
  );

  // Continuous playback loop
  useEffect(() => {
    if (!isPlaying && !evasionActive) {
      lastFrameRef.current = null;
      return;
    }
    let rafId = 0;
    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (evasionActive) {
        setEvasionT((prev) => {
          const next = prev + dt * 0.72;
          if (next >= 1) {
            return 1;
          }
          return next;
        });
      } else if (isPlaying) {
        setProgress((prev) => {
          const next = prev + dt * 0.48 * speed;
          if (next >= 5.45) {
            return 0;
          }
          return next;
        });
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, speed, evasionActive]);

  const interp = useMemo(() => interpolateTrajectory(progress), [progress]);
  const metrics = useMemo(
    () => computeAvoidanceMetrics(progress, caFactor, wallMultiplier),
    [progress, caFactor, wallMultiplier]
  );

  const activeYearData = TRAJECTORY_DATA[interp.nearestIndex];
  const avoidedWall = userSteerDeg >= metrics.requiredAngleDeg;

  const triggerEvasionTest = () => {
    setIsPlaying(false);
    setEvasionT(0);
    setEvasionActive(true);
  };

  const resetAll = () => {
    setEvasionActive(false);
    setEvasionT(0);
    setProgress(0);
    setIsPlaying(true);
  };

  // Precompute curve points for the diagnostic chart (2020 -> 2025)
  const chartSeries = useMemo(() => {
    return TRAJECTORY_DATA.map((d, idx) => {
      const m = computeAvoidanceMetrics(idx, caFactor, wallMultiplier);
      return {
        year: d.year,
        caM: d.caM * caFactor,
        rnM: d.rnM,
        angleDeg: m.requiredAngleDeg,
        wallFactor: m.wallHeightFactor,
        effort: m.effortIndex,
      };
    });
  }, [caFactor, wallMultiplier]);

  // SVG Diagram geometry constants (matching the PDF landscape proportions)
  const SVG_W = 1040;
  const SVG_H = 380;
  const LEFT_PAD = 24;
  const COL_W = 138; // 6 columns = 828 px
  const TRACK_END_X = LEFT_PAD + COL_W * 6; // 852
  const CENTER_Y = 186;
  const MAX_HALF_H = 140;

  // Build jagged polygon path for the narrowing channel/road matching the PDF aesthetic
  const corridorPoints = useMemo(() => {
    const topPts: [number, number][] = [];
    const botPts: [number, number][] = [];
    const samples = 24;
    for (let s = 0; s <= samples; s++) {
      const p = (s / samples) * 5.0;
      const x = LEFT_PAD + (p / 5.0) * (TRACK_END_X - LEFT_PAD - 8);
      const val = interpolateTrajectory(p);
      // Slight organic wave on the bank/barrier just like the PDF
      const wave = Math.sin(s * 1.45) * 7 + Math.cos(s * 2.3) * 3.5;
      const wallSqueeze = clamp(1 - (wallMultiplier - 1) * 0.25, 0.72, 1.15);
      const halfH = clamp(val.halfWidth * MAX_HALF_H * wallSqueeze + wave, 22, MAX_HALF_H);
      topPts.push([x, CENTER_Y - halfH]);
      botPts.push([x, CENTER_Y + halfH]);
    }
    const d = [
      `M ${topPts[0][0].toFixed(1)} ${topPts[0][1].toFixed(1)}`,
      ...topPts.slice(1).map((pt) => `L ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`),
      ...botPts.reverse().map((pt) => `L ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`),
      'Z',
    ].join(' ');
    const topLine = topPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ');
    const botLine = botPts
      .slice()
      .reverse()
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
      .join(' ');
    return { fillPath: d, topLine, botLine };
  }, [wallMultiplier]);

  // Vehicle position & heading
  const baseVehX = LEFT_PAD + 44 + clamp(progress / 5.45, 0, 1) * (TRACK_END_X - LEFT_PAD - 82);
  const baseVehY = CENTER_Y;

  // Apply interactive evasion arc when user clicks "Tester l'évitement"
  const steerRad = (userSteerDeg * Math.PI) / 180;
  let vehX = baseVehX;
  let vehY = baseVehY;
  let vehRotDeg = 0;

  if (evasionActive && evasionT > 0) {
    const turnDir = -1; // steer upward
    const travel = 125 * evasionT;
    const effectiveTurn = Math.min(steerRad, Math.PI) * evasionT;
    if (avoidedWall) {
      vehX = baseVehX + Math.sin(effectiveTurn * 0.85) * travel * (1 - clamp(progress / 6, 0, 0.72));
      vehY = baseVehY + turnDir * (1 - Math.cos(effectiveTurn)) * 96 * (0.45 + evasionT * 0.55);
      vehRotDeg = turnDir * ((effectiveTurn * 180) / Math.PI);
    } else {
      // Partial turn then hits the wall/rocks
      const wallHitX = TRACK_END_X - 18;
      vehX = Math.min(wallHitX, baseVehX + travel * 0.95);
      vehY = baseVehY + turnDir * Math.sin(effectiveTurn * 0.5) * 42;
      vehRotDeg = turnDir * ((effectiveTurn * 0.65 * 180) / Math.PI);
    }
  } else {
    // Subtle organic motion while sailing/driving
    vehY = CENTER_Y + Math.sin(progress * 4.5) * (mode === 'boat' ? 3.5 : 1.2);
    vehRotDeg = Math.cos(progress * 4.5) * (mode === 'boat' ? 2.5 : 0.8);
  }

  // Dynamic wall: slim constant depth (X), expands dramatically sideways (Y) across both sides of the road
  const wallThicknessPx = 28;
  const wallSpanPx = clamp(56 + metrics.wallHeightFactor * 205, 68, 356);
  const wallTopY = CENTER_Y - wallSpanPx / 2;
  const wallBottomY = CENTER_Y + wallSpanPx / 2;
  const wallX = TRACK_END_X + 10;
  // Separate waterfall span for boat mode so it stays proportional
  const waterfallSpanPx = clamp(180 + metrics.wallHeightFactor * 115, 165, 348);
  const waterfallTopY = CENTER_Y - waterfallSpanPx / 2;

  // Dynamic escape possibility arcs (from current vehicle position)
  const escapeReach = clamp(145 * (1 - progress / 6.2), 28, 145);
  const escapeSpread = clamp(92 * (1 - progress / 5.7), 14, 92);

  // Force arrow length proportional to CA (push)
  const caArrowLen = clamp(28 + metrics.caForceNorm * 58, 26, 98);
  // Required lateral correction effort arrow length
  const lateralArrowLen = clamp(14 + metrics.effortIndex * 11, 16, 108);

  return (
    <div className="space-y-5">
      {/* Main PDF-inspired Banner Card */}
      <div className="bg-[#0B192C] text-white rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800">
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-400">
              Trajectoire 2020 → … · Rachat par Yudo
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {mode === 'boat'
                ? 'Runipsys Europe : un cap de plus en plus difficile à corriger'
                : 'Runipsys Europe : une trajectoire qui mène droit au mur'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {mode === 'boat'
                ? 'Vue de dessus : le chenal se resserre, les caps possibles se ferment, le gouffre s’agrandit.'
                : 'Vue de dessus : la route se rétrécit, les échappatoires disparaissent, le mur ne cesse de grandir.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center p-1 bg-slate-900 border border-slate-700 rounded-xl">
              <button
                type="button"
                onClick={() => setMode('boat')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'boat'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Anchor className="w-3.5 h-3.5" />
                <span>Bateau (Chenal)</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('car')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  mode === 'car'
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>Voiture (Mur)</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-orange-300" />
              <span>Voir le PDF source</span>
            </button>
          </div>
        </div>

        {/* Timeline Header Cards (exact transcription from PDF, interactive) */}
        <div className="bg-white text-slate-900 p-3 sm:p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {TRAJECTORY_DATA.map((d, idx) => {
              const isActive = interp.nearestIndex === idx;
              return (
                <button
                  key={d.year}
                  type="button"
                  onClick={() => {
                    setEvasionActive(false);
                    setIsPlaying(false);
                    setProgress(idx);
                  }}
                  className={`text-left rounded-lg border-t-4 border transition-all p-2.5 flex flex-col justify-between gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-orange-50 border-orange-500 ring-1 ring-orange-400 shadow-xs'
                      : 'bg-orange-50/45 border-orange-200 border-t-orange-500 hover:bg-orange-50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base font-extrabold text-orange-600 font-mono">
                        {d.year}
                      </span>
                      {d.rnM !== null && (
                        <span className="text-[10px] font-mono font-bold text-rose-700">
                          {d.rnM.toFixed(1).replace('.', ',')} M€
                        </span>
                      )}
                    </div>
                    <ul className="space-y-0.5 text-[10.5px] leading-snug text-slate-800">
                      {d.events.map((ev) => (
                        <li key={ev}>• {ev}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-1.5 border-t border-orange-200/80 flex items-center justify-between text-[11px] font-extrabold text-[#0B192C] font-mono">
                    <span>CA {d.caM.toFixed(2).replace('.', ',')} M€</span>
                  </div>
                </button>
              );
            })}

            {/* ? Le gouffre / Le mur card */}
            <button
              type="button"
              onClick={() => {
                setEvasionActive(false);
                setIsPlaying(false);
                setProgress(5.45);
              }}
              className={`text-center rounded-lg border p-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                progress >= 5.2
                  ? 'bg-[#0B192C] text-white border-rose-500 ring-2 ring-rose-500/40'
                  : 'bg-[#0B192C] text-white border-slate-700 hover:border-orange-500'
              }`}
            >
              <span className="text-2xl font-extrabold text-orange-400">?</span>
              <span className="text-xs font-extrabold">
                {mode === 'boat' ? 'Le gouffre' : 'Le mur'}
              </span>
              <span className="text-[10px] text-slate-300 leading-tight">
                Date non écrite… mais le cap y mène
              </span>
            </button>
          </div>
        </div>

        {/* Main Interactive Top-Down SVG Scene */}
        <div className="bg-[#0B192C] px-2 sm:px-4 pb-3">
          <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-[#0A1728]">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Simulation top-down de la trajectoire Runipsys Europe"
            >
              <defs>
                <linearGradient id="waterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#60B2DF" />
                  <stop offset="55%" stopColor="#53A8D8" />
                  <stop offset="100%" stopColor="#3B8CC4" />
                </linearGradient>
                <linearGradient id="roadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#4B5563" />
                  <stop offset="70%" stopColor="#374151" />
                  <stop offset="100%" stopColor="#1F2937" />
                </linearGradient>
                <pattern id="brickWall" width="22" height="16" patternUnits="userSpaceOnUse">
                  <rect width="22" height="16" fill="#7F1D1D" />
                  <rect x="1" y="1" width="19" height="6" fill="#B45309" opacity="0.88" />
                  <rect x="1" y="9" width="9" height="6" fill="#9A3412" opacity="0.92" />
                  <rect x="12" y="9" width="9" height="6" fill="#C2410C" opacity="0.88" />
                </pattern>
                <linearGradient id="waterfallGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#DCEFFB" stopOpacity="0.95" />
                  <stop offset="65%" stopColor="#93C5FD" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#0B192C" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Background abyss / dark ground */}
              <rect width={SVG_W} height={SVG_H} fill={mode === 'boat' ? '#0B192C' : '#0E1726'} />

              {/* Label top-left */}
              <text x="34" y="28" fill="#E2E8F0" fontSize="11" fontWeight="800" opacity="0.9">
                {mode === 'boat' ? 'LE GOUFFRE' : 'HORS-PISTE / IMPASSE'}
              </text>

              {/* Corridor polygon (Water or Asphalt Road) */}
              <path
                d={corridorPoints.fillPath}
                fill={mode === 'boat' ? 'url(#waterGrad)' : 'url(#roadGrad)'}
              />

              {/* Subtle water ripples OR road center dashes */}
              {mode === 'boat' ? (
                <g opacity="0.22" stroke="#E0F2FE" strokeWidth="1.5" fill="none">
                  {[0, 1, 2, 3, 4].map((r) => (
                    <path
                      key={r}
                      d={`M ${65 + r * 145} ${CENTER_Y - 38 + (r % 2) * 28} q 18 -6 36 0 t 36 0`}
                    />
                  ))}
                  {[0, 1, 2, 3].map((r) => (
                    <path
                      key={`b-${r}`}
                      d={`M ${120 + r * 165} ${CENTER_Y + 34 - (r % 2) * 18} q 16 5 32 0`}
                    />
                  ))}
                </g>
              ) : (
                <line
                  x1={LEFT_PAD + 10}
                  y1={CENTER_Y}
                  x2={TRACK_END_X - 10}
                  y2={CENTER_Y}
                  stroke="#E5E7EB"
                  strokeWidth="2"
                  strokeDasharray="10 10"
                  opacity="0.35"
                />
              )}

              {/* Orange narrowing banks / barriers */}
              <path
                d={corridorPoints.topLine}
                fill="none"
                stroke="#F97316"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d={corridorPoints.botLine}
                fill="none"
                stroke="#F97316"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Vertical dashed year markers */}
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const x = LEFT_PAD + idx * COL_W;
                return (
                  <g key={idx}>
                    {idx > 0 && (
                      <line
                        x1={x}
                        y1={16}
                        x2={x}
                        y2={SVG_H - 36}
                        stroke="#F97316"
                        strokeWidth="1.4"
                        strokeDasharray="6 6"
                        opacity="0.82"
                      />
                    )}
                    {/* Bottom RN label */}
                    {idx < 5 && (
                      <text
                        x={x + COL_W / 2}
                        y={SVG_H - 14}
                        textAnchor="middle"
                        fill="#FB923C"
                        fontSize="12"
                        fontWeight="800"
                        fontFamily="monospace"
                      >
                        RN {TRAJECTORY_DATA[idx].rnM?.toFixed(1).replace('.', ',')} M€
                      </text>
                    )}
                    {idx === 5 && (
                      <text
                        x={x + COL_W / 2}
                        y={SVG_H - 14}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        RN 2025 : ?
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Static reference escape arcs matching PDF storytelling */}
              <g fill="none" strokeDasharray="6 5" opacity="0.55">
                {/* 2020-2021 wide turn */}
                <path
                  d={`M 162 ${CENTER_Y} Q 225 ${CENTER_Y - 12} 252 ${CENTER_Y - 78}`}
                  stroke={mode === 'boat' ? '#F8FAFC' : '#FB923C'}
                  strokeWidth="2.2"
                />
                <path
                  d={`M 162 ${CENTER_Y} Q 225 ${CENTER_Y + 12} 252 ${CENTER_Y + 78}`}
                  stroke={mode === 'boat' ? '#F8FAFC' : '#FB923C'}
                  strokeWidth="2.2"
                />
                {/* 2023 reduced turn */}
                <path
                  d={`M 450 ${CENTER_Y} Q 490 ${CENTER_Y - 6} 512 ${CENTER_Y - 48}`}
                  stroke={mode === 'boat' ? '#F8FAFC' : '#FB923C'}
                  strokeWidth="2"
                />
                <path
                  d={`M 450 ${CENTER_Y} Q 490 ${CENTER_Y + 6} 512 ${CENTER_Y + 48}`}
                  stroke={mode === 'boat' ? '#F8FAFC' : '#FB923C'}
                  strokeWidth="2"
                />
                {/* 2024-2025 quasi-null */}
                <path
                  d={`M 610 ${CENTER_Y} Q 642 ${CENTER_Y - 4} 660 ${CENTER_Y - 24}`}
                  stroke={mode === 'boat' ? '#F8FAFC' : '#FB923C'}
                  strokeWidth="1.8"
                />
                <path
                  d={`M 610 ${CENTER_Y} Q 642 ${CENTER_Y + 4} 660 ${CENTER_Y + 24}`}
                  stroke={mode === 'boat' ? '#F8FAFC' : '#FB923C'}
                  strokeWidth="1.8"
                />
              </g>
              <text x="275" y={CENTER_Y + 95} fill="#E2E8F0" fontSize="10.5" fontWeight="700" opacity="0.88">
                Braquage large
              </text>
              <text x="488" y={CENTER_Y + 62} fill="#E2E8F0" fontSize="10.5" fontWeight="700" opacity="0.88">
                Réduit
              </text>
              <text x="646" y={CENTER_Y + 39} fill="#FDE68A" fontSize="10.5" fontWeight="800">
                Quasi nul
              </text>

              {/* Right End Zone: Waterfall & Rocks (Boat) OR Growing Brick Wall (Car) */}
              {mode === 'boat' ? (
                <g>
                  {/* Waterfall edge */}
                  <polygon
                    points={`${TRACK_END_X - 6},${CENTER_Y - 36} ${TRACK_END_X + 54},${waterfallTopY + 32} ${TRACK_END_X + 54},${waterfallTopY + waterfallSpanPx - 32} ${TRACK_END_X - 6},${CENTER_Y + 36}`}
                    fill="url(#waterfallGrad)"
                  />
                  {/* Growing rocks/cliffs representing conjuncture & social pressure */}
                  <g fill="#475569" stroke="#CBD5E1" strokeWidth="1.5" opacity="0.95">
                    <polygon points={`${TRACK_END_X + 66},${CENTER_Y - 68 - metrics.wallHeightFactor * 18} ${TRACK_END_X + 102},${CENTER_Y - 82 - metrics.wallHeightFactor * 22} ${TRACK_END_X + 114},${CENTER_Y - 40} ${TRACK_END_X + 74},${CENTER_Y - 28}`} />
                    <polygon points={`${TRACK_END_X + 86},${CENTER_Y - 8} ${TRACK_END_X + 148},${CENTER_Y - 26 - metrics.wallHeightFactor * 10} ${TRACK_END_X + 158},${CENTER_Y + 26 + metrics.wallHeightFactor * 10} ${TRACK_END_X + 94},${CENTER_Y + 34}`} />
                    <polygon points={`${TRACK_END_X + 64},${CENTER_Y + 46} ${TRACK_END_X + 108},${CENTER_Y + 58} ${TRACK_END_X + 98},${CENTER_Y + 96 + metrics.wallHeightFactor * 18} ${TRACK_END_X + 60},${CENTER_Y + 80 + metrics.wallHeightFactor * 12}`} />
                    <polygon points={`${TRACK_END_X + 124},${CENTER_Y - 96 - metrics.wallHeightFactor * 18} ${TRACK_END_X + 156},${CENTER_Y - 90 - metrics.wallHeightFactor * 12} ${TRACK_END_X + 148},${CENTER_Y - 52} ${TRACK_END_X + 118},${CENTER_Y - 60}`} />
                  </g>
                  <text
                    x={TRACK_END_X + 98}
                    y="34"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="12"
                    fontWeight="800"
                  >
                    Le bord du monde
                  </text>
                  <text
                    x={TRACK_END_X + 98}
                    y="49"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                  >
                    chute &amp; rochers (×{metrics.wallHeightFactor.toFixed(1)})
                  </text>
                </g>
              ) : (
                <g>
                  {/* Skid marks intensifying approaching 2025 */}
                  {progress > 2.8 && (
                    <g stroke="#0F172A" strokeWidth="4" opacity={clamp((progress - 2.8) * 0.35, 0.15, 0.72)}>
                      <line x1={Math.max(540, baseVehX - 95)} y1={CENTER_Y - 12} x2={Math.min(TRACK_END_X - 4, baseVehX)} y2={CENTER_Y - 14} />
                      <line x1={Math.max(540, baseVehX - 95)} y1={CENTER_Y + 12} x2={Math.min(TRACK_END_X - 4, baseVehX)} y2={CENTER_Y + 14} />
                    </g>
                  )}
                  {/* Widening Brick Wall (constant thickness, expands laterally to both sides) */}
                  <rect
                    x={wallX}
                    y={wallTopY}
                    width={wallThicknessPx}
                    height={wallSpanPx}
                    rx="3"
                    fill="url(#brickWall)"
                    stroke="#FCA5A5"
                    strokeWidth="2"
                  />
                  {/* Outward expansion arrows showing the wall spreading sideways */}
                  <g fill="#FCA5A5" opacity="0.9">
                    <line
                      x1={wallX + wallThicknessPx / 2}
                      y1={Math.max(14, wallTopY - 2)}
                      x2={wallX + wallThicknessPx / 2}
                      y2={Math.max(6, wallTopY - 14)}
                      stroke="#FCA5A5"
                      strokeWidth="2"
                    />
                    <polygon
                      points={`${wallX + wallThicknessPx / 2},${Math.max(2, wallTopY - 19)} ${wallX + wallThicknessPx / 2 - 4.5},${Math.max(10, wallTopY - 10)} ${wallX + wallThicknessPx / 2 + 4.5},${Math.max(10, wallTopY - 10)}`}
                    />
                    <line
                      x1={wallX + wallThicknessPx / 2}
                      y1={Math.min(SVG_H - 36, wallBottomY + 2)}
                      x2={wallX + wallThicknessPx / 2}
                      y2={Math.min(SVG_H - 28, wallBottomY + 14)}
                      stroke="#FCA5A5"
                      strokeWidth="2"
                    />
                    <polygon
                      points={`${wallX + wallThicknessPx / 2},${Math.min(SVG_H - 22, wallBottomY + 19)} ${wallX + wallThicknessPx / 2 - 4.5},${Math.min(SVG_H - 30, wallBottomY + 10)} ${wallX + wallThicknessPx / 2 + 4.5},${Math.min(SVG_H - 30, wallBottomY + 10)}`}
                    />
                  </g>
                  {/* Label */}
                  <text
                    x={wallX + wallThicknessPx + 14}
                    y={CENTER_Y - 10}
                    fill="#FCA5A5"
                    fontSize="15"
                    fontWeight="900"
                  >
                    LE MUR
                  </text>
                  <text
                    x={wallX + wallThicknessPx + 14}
                    y={CENTER_Y + 8}
                    fill="#CBD5E1"
                    fontSize="10.5"
                  >
                    Largeur ×{metrics.wallHeightFactor.toFixed(2)}
                  </text>
                  <text
                    x={wallX + wallThicknessPx + 14}
                    y={CENTER_Y + 23}
                    fill="#94A3B8"
                    fontSize="9.5"
                  >
                    S’élargit sur les côtés
                  </text>
                </g>
              )}

              {/* Live Dynamic Escape Envelope from current vehicle position */}
              <g>
                <path
                  d={`M ${baseVehX} ${baseVehY} Q ${baseVehX + escapeReach * 0.55} ${baseVehY - escapeSpread * 0.18} ${baseVehX + escapeReach} ${baseVehY - escapeSpread}`}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  opacity="0.7"
                />
                <path
                  d={`M ${baseVehX} ${baseVehY} Q ${baseVehX + escapeReach * 0.55} ${baseVehY + escapeSpread * 0.18} ${baseVehX + escapeReach} ${baseVehY + escapeSpread}`}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  opacity="0.7"
                />
              </g>

              {/* Physics Force Vectors on the vehicle */}
              <g>
                {/* CA Forward Push Vector (green/emerald) */}
                <line
                  x1={vehX}
                  y1={vehY}
                  x2={vehX + caArrowLen}
                  y2={vehY}
                  stroke="#34D399"
                  strokeWidth="3"
                />
                <polygon
                  points={`${vehX + caArrowLen + 8},${vehY} ${vehX + caArrowLen - 2},${vehY - 5} ${vehX + caArrowLen - 2},${vehY + 5}`}
                  fill="#34D399"
                />
                <text
                  x={vehX + caArrowLen * 0.55}
                  y={vehY - 12}
                  textAnchor="middle"
                  fill="#6EE7B7"
                  fontSize="10"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  CA {interp.caM.toFixed(1)} M€
                </text>

                {/* Required Steering / Lateral Avoidance Effort Vector (amber -> rose) */}
                <line
                  x1={vehX}
                  y1={vehY}
                  x2={vehX}
                  y2={Math.max(24, vehY - lateralArrowLen)}
                  stroke={metrics.requiredAngleDeg >= 120 ? '#FB7185' : '#FBBF24'}
                  strokeWidth="3"
                />
                <polygon
                  points={`${vehX},${Math.max(18, vehY - lateralArrowLen - 6)} ${vehX - 5},${Math.max(26, vehY - lateralArrowLen + 3)} ${vehX + 5},${Math.max(26, vehY - lateralArrowLen + 3)}`}
                  fill={metrics.requiredAngleDeg >= 120 ? '#FB7185' : '#FBBF24'}
                />
                <text
                  x={vehX + 10}
                  y={Math.max(30, vehY - lateralArrowLen + 6)}
                  fill={metrics.requiredAngleDeg >= 120 ? '#FECDD3' : '#FEF08A'}
                  fontSize="10"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  Braquage {metrics.requiredAngleDeg}°
                </text>
              </g>

              {/* Active Vehicle (Boat OR Car, crisp top-down vector) */}
              <g transform={`translate(${vehX.toFixed(1)}, ${vehY.toFixed(1)}) rotate(${vehRotDeg.toFixed(1)})`}>
                {mode === 'boat' ? (
                  <g>
                    {/* Boat wake */}
                    <path
                      d="M -28 -6 L -62 -18 M -28 6 L -62 18"
                      stroke="#E0F2FE"
                      strokeWidth="2"
                      opacity="0.7"
                    />
                    {/* Boat hull */}
                    <path
                      d="M -28 -14 L 10 -15 L 34 0 L 10 15 L -28 14 Z"
                      fill={progress >= 4.2 ? '#EA580C' : '#0F4C5C'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    {/* Cabin */}
                    <polygon
                      points="-14,-8 8,-8 14,0 8,8 -14,8"
                      fill="#FFFFFF"
                      opacity="0.92"
                    />
                    <polygon
                      points="-8,-5 5,-5 9,0 5,5 -8,5"
                      fill={progress >= 4.2 ? '#7C2D12' : '#0B192C'}
                    />
                  </g>
                ) : (
                  <g>
                    {/* Headlight cone */}
                    <polygon
                      points="26,-9 68,-24 68,24 26,9"
                      fill="#FEF08A"
                      opacity="0.22"
                    />
                    {/* Car wheels */}
                    <rect x="-20" y="-16" width="11" height="4" rx="1" fill="#0F172A" />
                    <rect x="8" y="-16" width="11" height="4" rx="1" fill="#0F172A" />
                    <rect x="-20" y="12" width="11" height="4" rx="1" fill="#0F172A" />
                    <rect x="8" y="12" width="11" height="4" rx="1" fill="#0F172A" />
                    {/* Car body */}
                    <rect
                      x="-26"
                      y="-13"
                      width="54"
                      height="26"
                      rx="6"
                      fill={progress >= 4.2 ? '#EA580C' : '#0F766E'}
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                    />
                    {/* Windshield & rear window */}
                    <polygon points="4,-9 16,-8 16,8 4,9" fill="#E0F2FE" />
                    <polygon points="-18,-8 -10,-9 -10,9 -18,8" fill="#CBD5E1" opacity="0.85" />
                  </g>
                )}
              </g>

              {/* Evasion outcome badge directly on diagram when tested */}
              {evasionActive && evasionT >= 0.95 && (
                <g transform={`translate(${SVG_W / 2 - 145}, 20)`}>
                  <rect
                    width="290"
                    height="36"
                    rx="8"
                    fill={avoidedWall ? '#065F46' : '#9F1239'}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x="145"
                    y="22"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="800"
                  >
                    {avoidedWall
                      ? `✓ Évitement réussi (${userSteerDeg}° ≥ ${metrics.requiredAngleDeg}° requis)`
                      : `✕ Impact ! Il fallait ${metrics.requiredAngleDeg}° (vs ${userSteerDeg}°)`}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Interactive Control Strip + Physics Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-300 p-5 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-extrabold text-slate-950">
                Pilotage de la trajectoire &amp; Test d’évitement
              </h3>
              <p className="text-xs text-slate-600">
                Faites avancer l’entreprise de 2020 à 2025+ ou ajustez la poussée (CA) et la taille du mur.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEvasionActive(false);
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Lire'}</span>
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Timeline Scrubber */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Avancement dans le temps</span>
              <span className="font-mono text-orange-700">
                {interp.yearFloat.toFixed(1).replace('.', ',')} · {activeYearData.title}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={5.45}
              step={0.01}
              value={progress}
              onChange={(e) => {
                setEvasionActive(false);
                setIsPlaying(false);
                setProgress(Number(e.target.value));
              }}
              className="w-full accent-orange-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              {TRAJECTORY_DATA.map((d) => (
                <span key={d.year}>{d.year}</span>
              ))}
              <span className="text-rose-600 font-bold">MUR</span>
            </div>
          </div>

          {/* Sliders: CA (force), Conjoncture, Social, Vitesse */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1 block">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Force / Poussée CA</span>
                <span className="font-mono text-emerald-700">×{caFactor.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={caFactor}
                onChange={(e) => setCaFactor(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </label>

            <label className="space-y-1 block">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Vitesse animation</span>
                <span className="font-mono text-slate-700">×{speed.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.2}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </label>

            <label className="space-y-1 block">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Conjoncture / Marché (mur)</span>
                <span className="font-mono text-amber-700">×{conjunctureBoost.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.05}
                value={conjunctureBoost}
                onChange={(e) => setConjunctureBoost(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>

            <label className="space-y-1 block">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Social / Qualité / Humain (mur)</span>
                <span className="font-mono text-rose-700">×{socialBoost.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.5}
                step={0.05}
                value={socialBoost}
                onChange={(e) => setSocialBoost(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </label>
          </div>

          {/* Interactive Evasive Steering Test */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-900">
                Tester mon angle de braquage à cette date ({Math.floor(interp.yearFloat)})
              </div>
              <span className="font-mono text-xs font-extrabold text-sky-800">
                Mon braquage : {userSteerDeg}° (requis : {metrics.requiredAngleDeg}°)
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="range"
                min={5}
                max={180}
                step={1}
                value={userSteerDeg}
                onChange={(e) => {
                  setEvasionActive(false);
                  setUserSteerDeg(Number(e.target.value));
                }}
                className="flex-1 accent-sky-600 cursor-pointer"
              />
              <button
                type="button"
                onClick={triggerEvasionTest}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Tenter d’éviter le {mode === 'boat' ? 'gouffre' : 'mur'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Telemetry Gauge & Metrics */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-300 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-950">
              Effort d’évitement instantané
            </h3>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${metrics.severityColor}`}>
              {metrics.severityLabel}
            </span>
          </div>

          {/* Semicircle Steering Angle Gauge (0° -> 180°) */}
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 240 132" className="w-60 h-32">
              <path
                d="M 24 114 A 96 96 0 0 1 216 114"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* Color zones */}
              <path d="M 24 114 A 96 96 0 0 1 78 30" fill="none" stroke="#10B981" strokeWidth="16" opacity="0.85" />
              <path d="M 78 30 A 96 96 0 0 1 162 30" fill="none" stroke="#F59E0B" strokeWidth="16" opacity="0.85" />
              <path d="M 162 30 A 96 96 0 0 1 216 114" fill="none" stroke="#E11D48" strokeWidth="16" opacity="0.9" />
              {/* Needle */}
              {(() => {
                const ang = Math.PI - (metrics.requiredAngleDeg / 180) * Math.PI;
                const nx = 120 + Math.cos(ang) * 78;
                const ny = 114 - Math.sin(ang) * 78;
                return (
                  <>
                    <line x1="120" y1="114" x2={nx} y2={ny} stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
                    <circle cx="120" cy="114" r="7" fill="#0B192C" />
                  </>
                );
              })()}
              <text x="120" y="96" textAnchor="middle" fill="#0B192C" fontSize="22" fontWeight="900" fontFamily="monospace">
                {metrics.requiredAngleDeg}°
              </text>
              <text x="16" y="128" fill="#64748B" fontSize="9" fontWeight="700">0° léger</text>
              <text x="186" y="128" fill="#BE123C" fontSize="9" fontWeight="700">180° U-turn</text>
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-slate-500">Force (CA courant)</div>
              <div className="text-lg font-extrabold font-mono text-emerald-700 mt-0.5">
                {(interp.caM * caFactor).toFixed(2).replace('.', ',')} M€
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-slate-500">Effort requis vs 2020</div>
              <div className="text-lg font-extrabold font-mono text-rose-700 mt-0.5">
                ×{metrics.effortIndex.toFixed(1)}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-slate-500">
                {mode === 'car' ? 'Largeur du mur' : 'Ampleur du gouffre'}
              </div>
              <div className="text-lg font-extrabold font-mono text-amber-700 mt-0.5">
                ×{metrics.wallHeightFactor.toFixed(2)}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] font-semibold text-slate-500">Marge restante</div>
              <div className="text-lg font-extrabold font-mono text-slate-900 mt-0.5">
                {metrics.distanceRemainingPct} %
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-600 bg-orange-50 border border-orange-200 rounded-lg p-3 flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <span>
              <strong>Lecture clé :</strong> en 2020, un faible virage suffisait avec un CA à 6,84 M€. Avec la chute de force commerciale (3,80 M€ en 2025) et la hausse continue du mur (conjoncture, délocalisations, tensions sociales &amp; qualité), l’effort d’évitement explose jusqu’au <strong>demi-tour complet (≈ 180°)</strong>.
            </span>
          </div>
        </div>
      </div>

      {/* Comparative Progression Chart (2020 -> 2025) */}
      <div className="bg-white rounded-2xl border border-slate-300 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-rose-600" />
            <span>Divergence 2020 → 2025 : baisse de la force (CA) vs explosion du braquage requis (°)</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-500">
            RN : résultat net lu sur graphique source PDF
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[680px]">
            <thead>
              <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                <th className="py-2.5 px-3 font-bold">Année</th>
                <th className="py-2.5 px-3 font-bold">CA (Force)</th>
                <th className="py-2.5 px-3 font-bold">RN</th>
                <th className="py-2.5 px-3 font-bold w-48">Mur (Conjoncture / Social)</th>
                <th className="py-2.5 px-3 font-bold w-56">Angle requis pour éviter</th>
                <th className="py-2.5 px-3 font-bold">Effort vs 2020</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {chartSeries.map((row) => (
                <tr
                  key={row.year}
                  onClick={() => {
                    setEvasionActive(false);
                    setIsPlaying(false);
                    setProgress(row.year - 2020);
                  }}
                  className={`cursor-pointer hover:bg-orange-50/60 transition-colors ${
                    activeYearData.year === row.year ? 'bg-orange-50' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 font-mono font-extrabold text-slate-900">{row.year}</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">
                    {row.caM.toFixed(2).replace('.', ',')} M€
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-rose-700">
                    {row.rnM !== null ? `${row.rnM.toFixed(1).replace('.', ',')} M€` : '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${clamp((row.wallFactor / 1.9) * 100, 10, 100)}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.angleDeg >= 130 ? 'bg-rose-600' : row.angleDeg >= 70 ? 'bg-orange-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${clamp((row.angleDeg / 180) * 100, 5, 100)}%` }}
                        />
                      </div>
                      <span className="font-mono font-extrabold w-10 text-right">{row.angleDeg}°</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-extrabold text-slate-800">
                    ×{row.effort.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-slate-500 pt-1">
          Alberto Ottaviani · VAE Ingénieur Génie Industriel · UTT · RNCP37743 — Inspiré de la planche PDF trajectoire Runipsys Europe 2020–2025.
        </p>
      </div>

      {/* Modal: Original PDF Preview */}
      {showPdfModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPdfModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  PDF source : Runipsys_trajectoire_vue_dessus.pdf (2 planches)
                </h3>
                <p className="text-xs text-slate-500">
                  Planche 1 : version Bateau (chenal) · Planche 2 : version Voiture (mur)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPdfModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={PDF_PATH}
                title="PDF trajectoire Runipsys Europe"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

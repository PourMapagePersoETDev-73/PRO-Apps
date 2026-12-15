import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Flame, Waves } from 'lucide-react';
import {
  ZOPPAS_B37_BANDS,
  type BandConfigInput,
  type ResinFlowSpec,
} from '../../data/nozzleHeatingBenchData';
import {
  simulateNozzleThermalBench,
  type BenchSimResult,
  type SupplierType,
  type TipBridgeLevel,
} from '../../utils/nozzleHeatingSolver';

interface NozzlePhenomenaSchematicsProps {
  setpointC: number;
  moldTempC: number;
  supplier: SupplierType;
  tipFamily: 'EASYTIP' | 'TECHTIP';
  tipBridgeLevel: TipBridgeLevel;
  gripacimGrease: boolean;
  selectedResin: ResinFlowSpec;
  flowRateGPerSec: number;
  mainSimResult: BenchSimResult;
  onApplyReservoirConfig?: (cfg: {
    bodyLengthMm: number;
    bands: BandConfigInput[];
    gapsBetweenMm: number[];
  }) => void;
}

interface OverlayNozzleDiagramProps {
  title: string;
  subtitle: string;
  setpointC: number;
  sim: BenchSimResult;
  highlightThcIndex: number;
  accentCurveColor: string;
  showReservoirFill?: boolean;
  showSecondaryDryCurve?: boolean;
  plasticFlowLabel?: string;
}

/**
 * Schéma type CAO + courbe thermique superposée directement sur les colliers jaunes
 * avec ligne de consigne horizontale et axe température à droite (230 / 250 / 270 °C).
 */
function OverlayNozzleDiagram({
  title,
  subtitle,
  setpointC,
  sim,
  highlightThcIndex,
  accentCurveColor,
  showReservoirFill = true,
  showSecondaryDryCurve = false,
  plasticFlowLabel,
}: OverlayNozzleDiagramProps) {
  const w = 640;
  const h = 228;
  const bx0 = 62;
  const bw = 470;
  const bodyY = 82;
  const bodyH = 44;
  const bandY = 74;
  const bandH = 60;

  const tLo = setpointC - 32;
  const tHi = setpointC + 42;
  const yTop = 26;
  const yBot = 166;
  const L = Math.max(1, sim.bodyLengthMm);

  const scaleX = (mm: number) => bx0 + (Math.max(0, Math.min(L, mm)) / L) * bw;
  const scaleT = (t: number) =>
    yBot - ((Math.max(tLo - 4, Math.min(tHi + 4, t)) - tLo) / (tHi - tLo)) * (yBot - yTop);

  const ySetpoint = scaleT(setpointC);

  const mainCurvePath = sim.profile
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.xMm).toFixed(1)} ${scaleT(p.tempC).toFixed(1)}`)
    .join(' ');

  const dryCurvePath = sim.profile
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${scaleX(p.xMm).toFixed(1)} ${scaleT(p.dryBenchTempC).toFixed(1)}`
    )
    .join(' ');

  const flowingCurvePath = sim.profile
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${scaleX(p.xMm).toFixed(1)} ${scaleT(p.flowingTempC).toFixed(1)}`
    )
    .join(' ');

  const targetBand = sim.placements[highlightThcIndex] ?? sim.placements[sim.placements.length - 1];
  const thcPx = targetBand ? scaleX(targetBand.thcMm) : bx0 + bw * 0.5;

  // Area polygon above setpoint under targetBand (calorific reservoir zone)
  const reservoirAreaPath = useMemo(() => {
    if (!showReservoirFill || !targetBand) return '';
    const pts = sim.profile.filter(
      (p) => p.xMm >= targetBand.startMm && p.xMm <= targetBand.endMm
    );
    if (pts.length < 2) return '';
    const topPts = pts
      .map((p) => {
        const clampedT = Math.max(setpointC, p.tempC);
        return `${scaleX(p.xMm).toFixed(1)},${scaleT(clampedT).toFixed(1)}`;
      })
      .join(' L ');
    const xEnd = scaleX(pts[pts.length - 1].xMm).toFixed(1);
    const xStart = scaleX(pts[0].xMm).toFixed(1);
    return `M ${xStart},${ySetpoint.toFixed(1)} L ${topPts} L ${xEnd},${ySetpoint.toFixed(1)} Z`;
  }, [showReservoirFill, targetBand, sim.profile, setpointC, ySetpoint]);

  const ticks = [setpointC - 20, setpointC, setpointC + 20];

  return (
    <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-xs font-extrabold text-slate-950">{title}</h4>
        <span className="text-[11px] font-mono text-slate-600 tabular-nums">{subtitle}</span>
      </div>

      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-lg p-2">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[460px] h-auto select-none">
          <defs>
            <linearGradient id="steelBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="35%" stopColor="#F8FAFC" />
              <stop offset="75%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="yellowBandGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="40%" stopColor="#FACC15" />
              <stop offset="85%" stopColor="#CA8A04" />
              <stop offset="100%" stopColor="#A16207" />
            </linearGradient>
          </defs>

          {/* Tolerance zone +/-20C subtle band */}
          <rect
            x={bx0 - 18}
            y={scaleT(setpointC + 20)}
            width={bw + 24}
            height={Math.max(4, scaleT(setpointC - 20) - scaleT(setpointC + 20))}
            fill="#10B981"
            fillOpacity={0.07}
          />

          {/* Embout / Bague Thermique on Left (x=0) */}
          <polygon
            points={`36,92 ${bx0},${bodyY} ${bx0},${bodyY + bodyH} 36,116`}
            fill="#94A3B8"
            stroke="#475569"
            strokeWidth={1.2}
          />
          <rect x={16} y={96} width={20} height={16} fill="#CBD5E1" stroke="#475569" strokeWidth={1.2} />
          <text x={36} y={142} textAnchor="middle" fill="#475569" fontSize="9" fontWeight="700">
            Embout
          </text>

          {/* Steel Nozzle Cylinder */}
          <rect
            x={bx0}
            y={bodyY}
            width={bw}
            height={bodyH}
            fill="url(#steelBodyGrad)"
            stroke="#475569"
            strokeWidth={1.2}
          />

          {/* Internal Ø21 Melt Bore when showing plastic flow */}
          {plasticFlowLabel && (
            <g>
              <rect
                x={bx0}
                y={bodyY + 13}
                width={bw}
                height={18}
                fill="#0F172A"
                fillOpacity={0.14}
                stroke="#059669"
                strokeDasharray="4 3"
                strokeWidth={0.9}
              />
              {[0.18, 0.36, 0.54, 0.72, 0.88].map((f) => {
                const ax = bx0 + f * bw;
                return (
                  <path
                    key={`sch-chev-${f}`}
                    d={`M ${ax + 7} ${bodyY + 17} L ${ax} ${bodyY + 22} L ${ax + 7} ${bodyY + 27}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}

          {/* DI Manifold Block on Right */}
          <rect
            x={bx0 + bw}
            y={70}
            width={22}
            height={68}
            rx={2}
            fill="#9A3412"
            stroke="#7C2D12"
            strokeWidth={1.2}
          />
          <text x={bx0 + bw + 11} y={108} textAnchor="middle" fill="#FFEDD5" fontSize="9" fontWeight="700">
            DI
          </text>

          {/* Yellow Heater Bands */}
          {sim.placements.map((pl) => {
            const x1 = scaleX(pl.startMm);
            const width = Math.max(10, scaleX(pl.endMm) - x1);
            return (
              <g key={`sch-band-${pl.index}`}>
                <rect
                  x={x1}
                  y={bandY}
                  width={width}
                  height={bandH}
                  rx={2}
                  fill="url(#yellowBandGrad)"
                  stroke="#854D0E"
                  strokeWidth={1.2}
                />
                <text
                  x={x1 + width / 2}
                  y={bandY + bandH + 13}
                  textAnchor="middle"
                  fill="#475569"
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  CC{pl.index} H{pl.spec.heightMm}
                </text>
              </g>
            );
          })}

          {/* Calorific Reservoir shaded region above setpoint */}
          {reservoirAreaPath && (
            <path d={reservoirAreaPath} fill="#F59E0B" fillOpacity={0.34} stroke="none" />
          )}

          {/* Horizontal Setpoint Baseline across whole drawing */}
          <line
            x1={10}
            y1={ySetpoint}
            x2={bx0 + bw + 34}
            y2={ySetpoint}
            stroke="#0F172A"
            strokeWidth={1.2}
          />

          {/* Right-hand Temperature Scale Box (230°C / 250°C / 270°C) */}
          <rect
            x={bx0 + bw + 34}
            y={yTop - 6}
            width={62}
            height={yBot - yTop + 12}
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth={1.1}
          />
          {ticks.map((tk) => {
            const py = scaleT(tk);
            return (
              <g key={`rtick-${tk}`}>
                <line
                  x1={bx0 + bw + 30}
                  y1={py}
                  x2={bx0 + bw + 34}
                  y2={py}
                  stroke="#0F172A"
                  strokeWidth={1}
                />
                <text
                  x={bx0 + bw + 65}
                  y={py + 3.5}
                  textAnchor="middle"
                  fill={tk === setpointC ? '#0F172A' : '#475569'}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight={tk === setpointC ? '800' : '600'}
                >
                  {tk}°C
                </text>
              </g>
            );
          })}

          {/* Secondary curve when comparing Dry Bench vs Plastic Flow */}
          {showSecondaryDryCurve ? (
            <>
              <path
                d={dryCurvePath}
                fill="none"
                stroke="#0284C7"
                strokeWidth={2.2}
                strokeDasharray="5 3"
              />
              <path d={flowingCurvePath} fill="none" stroke="#059669" strokeWidth={2.6} />
            </>
          ) : (
            <path d={mainCurvePath} fill="none" stroke={accentCurveColor} strokeWidth={2.7} />
          )}

          {/* Dashed Vertical Thermocouple Line + Pin at Consigne */}
          {targetBand && !showSecondaryDryCurve && (
            <g>
              <line
                x1={thcPx}
                y1={yTop + 8}
                x2={thcPx}
                y2={bandY + bandH + 18}
                stroke="#0F172A"
                strokeWidth={1.3}
                strokeDasharray="4 3"
              />
              <circle
                cx={thcPx}
                cy={ySetpoint}
                r={4.2}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={2}
              />
              {/* Callout Box "Thermocouple" */}
              <rect
                x={Math.max(44, Math.min(w - 190, thcPx - 58))}
                y={h - 32}
                width={116}
                height={22}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.1}
              />
              <text
                x={Math.max(102, Math.min(w - 132, thcPx))}
                y={h - 17}
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10"
                fontWeight="700"
              >
                THC {targetBand.thcPosPct}% (pivot {setpointC}°C)
              </text>
            </g>
          )}

          {/* Reservoir Peak Callout Badge */}
          {showReservoirFill && targetBand && targetBand.peakTempC - setpointC >= 4 && (
            <text
              x={scaleX((targetBand.startMm + targetBand.endMm) / 2)}
              y={Math.max(yTop + 10, scaleT(targetBand.peakTempC) - 6)}
              textAnchor="middle"
              fill="#B45309"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="800"
            >
              Réservoir {targetBand.peakTempC.toFixed(0)}°C (+{(targetBand.peakTempC - setpointC).toFixed(0)}°C)
            </text>
          )}

          {/* Gap Valley Callout */}
          {sim.gapDiagnostics[0] && (
            <text
              x={scaleX((sim.placements[0]?.endMm ?? 52) + sim.gapDiagnostics[0].lengthMm / 2)}
              y={Math.min(yBot + 10, scaleT(sim.gapDiagnostics[0].minTempC) + 14)}
              textAnchor="middle"
              fill={sim.gapDiagnostics[0].minTempC < setpointC - 20 ? '#DC2626' : '#0F766E'}
              fontSize="10"
              fontFamily="monospace"
              fontWeight="800"
            >
              Gap {sim.gapDiagnostics[0].minTempC.toFixed(0)}°C
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}

export function NozzlePhenomenaSchematics({
  setpointC,
  moldTempC,
  supplier,
  tipFamily,
  tipBridgeLevel,
  gripacimGrease,
  selectedResin,
  flowRateGPerSec,
  mainSimResult,
  onApplyReservoirConfig,
}: NozzlePhenomenaSchematicsProps) {
  // Interactive Reservoir Explorer state
  const [resBandHeightMm, setResBandHeightMm] = useState<number>(290);
  const [resGapMm, setResGapMm] = useState<number>(115);
  const [resThcPct, setResThcPct] = useState<number>(20); // 20% = côté gap (3/4 vers l'avant du collier arrière)

  const reservoirInputs = useMemo(() => {
    const bodyLen = 2 + 50 + resGapMm + resBandHeightMm + 35;
    const bands: BandConfigInput[] = [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: resBandHeightMm, thcPosPct: resThcPct },
    ];
    const centeredBands: BandConfigInput[] = [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: resBandHeightMm, thcPosPct: 50 },
    ];
    const common = {
      bodyLengthMm: bodyLen,
      setpointC,
      moldTempC,
      heatingMode: 'multizone' as const,
      supplier,
      toleranceProfile: 'hotrunner_20' as const,
      rulePolicy: 'direction_final' as const,
      tipFamily,
      tipOffsetMm: 2,
      gapsBetweenMm: [resGapMm],
      gapToDiMm: 35,
      tipBridgeLevel,
      plasticFlowEnabled: false,
      bagueThermalBridge: false,
      gripacimGrease,
      protectiveTube: true,
      horizontalMount: true,
      excessTape3M: false,
      includeDisparityWorstCase: false,
    };

    return {
      bodyLen,
      bands,
      simOffset: simulateNozzleThermalBench({ ...common, bands }),
      simCentered: simulateNozzleThermalBench({ ...common, bands: centeredBands }),
    };
  }, [resBandHeightMm, resGapMm, resThcPct, setpointC, moldTempC, supplier, tipFamily, tipBridgeLevel, gripacimGrease]);

  const cc2Offset = reservoirInputs.simOffset.placements[1];
  const cc2Centered = reservoirInputs.simCentered.placements[1];
  const reservoirSurplusC = cc2Offset ? Math.round((cc2Offset.peakTempC - setpointC) * 10) / 10 : 0;
  const gapOffsetMinC = reservoirInputs.simOffset.gapDiagnostics[0]?.minTempC ?? setpointC;
  const gapCenteredMinC = reservoirInputs.simCentered.gapDiagnostics[0]?.minTempC ?? setpointC;
  const gapBenefitC = Math.round((gapOffsetMinC - gapCenteredMinC) * 10) / 10;

  // Anticipation formula metrics: free length behind THC when THC faces cold gap
  const freeLengthMm =
    resThcPct <= 50
      ? Math.round(resBandHeightMm * (1 - resThcPct / 100))
      : Math.round(resBandHeightMm * (resThcPct / 100));
  const leverRatio = Math.round((Math.abs(50 - resThcPct) / 50) * 100);

  const anticipationStatus: { label: string; tone: 'ok' | 'warn' | 'danger'; advice: string } =
    reservoirSurplusC > 38
      ? {
          label: 'Surchauffe interne critique (> +38 °C)',
          tone: 'danger',
          advice: `Longueur libre ${freeLengthMm} mm trop élevée : risque de pics > 300 °C et vieillissement collier. Recentrer THC vers 35–50 % ou réduire l’écart.`,
        }
      : reservoirSurplusC > 22
      ? {
          label: 'Réservoir élevé — zone de vigilance',
          tone: 'warn',
          advice: `Surplus de +${reservoirSurplusC.toFixed(1)} °C exploitable en essai pour tenir l’écart ${resGapMm} mm (+${gapBenefitC.toFixed(1)} °C dans le gap), mais surveiller la dérive matière.`,
        }
      : gapOffsetMinC < setpointC - 20
      ? {
          label: 'Déficit calorifique — creux froid',
          tone: 'danger',
          advice: `Le réservoir est insuffisant pour combler ${resGapMm} mm d’écart (T_min ${gapOffsetMinC.toFixed(1)} °C < ${setpointC - 20} °C). Rapprocher le THC du gap ou réduire l’espacement.`,
        }
      : {
          label: 'Équilibre réservoir / espacement maîtrisé',
          tone: 'ok',
          advice: `Réserve modérée (+${reservoirSurplusC.toFixed(1)} °C) tout en maintenant l’écart à ${gapOffsetMinC.toFixed(1)} °C dans la fenêtre ±20 °C.`,
        };

  return (
    <div className="space-y-6">
      {/* SECTION A : EFFET RÉSERVOIR CALORIFIQUE */}
      <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
              <Flame className="w-4 h-4" />
              <span>Point 1 · Schéma Physique du Thermocouple &amp; Protocole 1 vs Acte 2</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-950">
              Voir, Analyser et Anticiper l’Effet « Réservoir Calorifique » du THC
            </h3>
            <p className="text-xs text-slate-600 max-w-4xl">
              La régulation force <strong>T(x_THC) = {setpointC} °C</strong>. Le point de mesure agit
              comme un <strong>pivot thermique</strong> : plus on approche le thermocouple d’un bord froid
              (l’espacement), plus le régulateur pousse la puissance et fait monter l’intérieur du collier en
              réserve d’énergie (zone ambrée au-dessus de la ligne noire).
            </p>
          </div>

          {onApplyReservoirConfig && (
            <button
              type="button"
              onClick={() =>
                onApplyReservoirConfig({
                  bodyLengthMm: reservoirInputs.bodyLen,
                  bands: reservoirInputs.bands,
                  gapsBetweenMm: [resGapMm],
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Charger ce cas sur le banc</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Interactive Controls for Reservoir Anticipation */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="res-thc" className="font-bold text-slate-800">
                Position THC sur CC2 (0% = bord gap)
              </label>
              <span className="font-mono font-extrabold text-amber-700 tabular-nums">
                {resThcPct}% ({resThcPct <= 30 ? 'Côté gap · Réservoir' : resThcPct >= 70 ? 'Côté DI' : 'Centré'})
              </span>
            </div>
            <input
              id="res-thc"
              type="range"
              min={12}
              max={85}
              step={1}
              value={resThcPct}
              onChange={(e) => setResThcPct(Number(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>12% (près gap)</span>
              <span>50% (centre)</span>
              <span>85% (arrière)</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="res-band-h" className="font-bold text-slate-800">
                Hauteur collier suiveur CC2
              </label>
              <span className="font-mono font-extrabold text-slate-900 tabular-nums">
                H{resBandHeightMm} mm
              </span>
            </div>
            <select
              id="res-band-h"
              value={resBandHeightMm}
              onChange={(e) => setResBandHeightMm(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
            >
              {ZOPPAS_B37_BANDS.filter((b) => b.heightMm >= 90).map((b) => (
                <option key={`res-h-${b.id}`} value={b.heightMm}>
                  H{b.heightMm} mm ({b.powerW} W · {b.wPerMm.toFixed(2)} W/mm)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="res-gap" className="font-bold text-slate-800">
                Espacement CC1 → CC2
              </label>
              <span className="font-mono font-extrabold text-sky-800 tabular-nums">{resGapMm} mm</span>
            </div>
            <input
              id="res-gap"
              type="range"
              min={60}
              max={160}
              step={5}
              value={resGapMm}
              onChange={(e) => setResGapMm(Number(e.target.value))}
              className="w-full accent-sky-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>60 mm</span>
              <span>100 mm (Direction)</span>
              <span>160 mm (Max)</span>
            </div>
          </div>
        </div>

        {/* Side-by-side CAD + Thermal Curve Overlay Diagrams */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <OverlayNozzleDiagram
            title={`A. Thermocouple décalé à ${resThcPct}% (Effet Réservoir Acte 2)`}
            subtitle={`Pic CC2 : ${cc2Offset?.peakTempC.toFixed(1)} °C · Gap min : ${gapOffsetMinC.toFixed(1)} °C`}
            setpointC={setpointC}
            sim={reservoirInputs.simOffset}
            highlightThcIndex={1}
            accentCurveColor="#DC2626"
            showReservoirFill={true}
          />

          <OverlayNozzleDiagram
            title="B. Thermocouple centré à 50% (Standard Protocole 1 / Access)"
            subtitle={`Pic CC2 : ${cc2Centered?.peakTempC.toFixed(1)} °C · Gap min : ${gapCenteredMinC.toFixed(1)} °C`}
            setpointC={setpointC}
            sim={reservoirInputs.simCentered}
            highlightThcIndex={1}
            accentCurveColor="#DC2626"
            showReservoirFill={true}
          />
        </div>

        {/* 3-Step Method to See, Analyze & Anticipate */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <h4 className="text-xs font-extrabold text-slate-950">
              1. Comment le VOIR (Signature visuelle)
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              Sur la figure A, le pointillé THC coupe la ligne noire à <strong>{setpointC} °C</strong> près
              du bord froid. Tout le reste du collier CC2 (<strong>{freeLengthMm} mm</strong> derrière le THC)
              forme un dôme au-dessus de {setpointC} °C : c’est le <strong>réservoir calorifique</strong>. Sur
              la figure B (THC à 50 %), la courbe reste plate autour de {setpointC} °C et le creux dans l’écart
              tombe plus bas.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <h4 className="text-xs font-extrabold text-slate-950">
              2. Comment l’ANALYSER (Indicateurs en direct)
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-0.5">
              <div className="p-2 bg-white border border-slate-200 rounded-lg">
                <span className="block text-[10px] font-sans text-slate-500">Surplus réservoir</span>
                <strong className="text-amber-700">+{reservoirSurplusC.toFixed(1)} °C</strong>
              </div>
              <div className="p-2 bg-white border border-slate-200 rounded-lg">
                <span className="block text-[10px] font-sans text-slate-500">Gain dans l’écart</span>
                <strong className={gapBenefitC >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                  {gapBenefitC >= 0 ? '+' : ''}
                  {gapBenefitC.toFixed(1)} °C
                </strong>
              </div>
              <div className="p-2 bg-white border border-slate-200 rounded-lg">
                <span className="block text-[10px] font-sans text-slate-500">Longueur libre L_libre</span>
                <strong className="text-slate-900">{freeLengthMm} mm</strong>
              </div>
              <div className="p-2 bg-white border border-slate-200 rounded-lg">
                <span className="block text-[10px] font-sans text-slate-500">Charge régul. CC2</span>
                <strong className="text-sky-800">{cc2Offset?.dutyCyclePct ?? 50}%</strong>
              </div>
            </div>
          </div>

          <div
            className={`p-4 border rounded-xl space-y-2 ${
              anticipationStatus.tone === 'danger'
                ? 'bg-red-50 border-red-200'
                : anticipationStatus.tone === 'warn'
                ? 'bg-amber-50 border-amber-200'
                : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {anticipationStatus.tone === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 ${
                    anticipationStatus.tone === 'danger' ? 'text-red-700' : 'text-amber-700'
                  }`}
                />
              )}
              <h4 className="text-xs font-extrabold text-slate-950">
                3. Comment l’ANTICIPER (Loi ΔT ∝ L_libre²)
              </h4>
            </div>
            <p className="text-[11px] font-bold text-slate-900">
              {anticipationStatus.label} · Levier {leverRatio}%
            </p>
            <p className="text-xs text-slate-800 leading-relaxed">{anticipationStatus.advice}</p>
          </div>
        </div>
      </section>

      {/* SECTION B : BANC SEC (0 g/s) VS PLASTIQUE EN ÉCOULEMENT */}
      <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <Waves className="w-4 h-4" />
              <span>Point 2 · Schéma Comparatif Banc d’Essai à Vide vs Injection Réelle</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-950">
              Pourquoi le Banc Sec (0 g/s) est Plus Sévère que la Production — et Quand Il Devient Critique
            </h3>
            <p className="text-xs text-slate-600 max-w-4xl">
              Comparaison directe sur votre configuration actuelle ({mainSimResult.bodyLengthMm.toFixed(0)} mm)
              entre la courbe <strong>Banc sec</strong> (pointillés bleus, conduction acier seule) et la courbe{' '}
              <strong>Flux {selectedResin.label} à {flowRateGPerSec} g/s</strong> (ligne verte continue).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums shrink-0">
            <div className="px-3 py-2 bg-sky-50 border border-sky-200 rounded-lg">
              <span className="block text-[10px] font-sans text-sky-800">T_min Banc Sec</span>
              <strong className="text-sky-950">{mainSimResult.dryBenchMinC.toFixed(1)} °C</strong>
            </div>
            <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg">
              <span className="block text-[10px] font-sans text-emerald-800">T_min Avec Flux</span>
              <strong className="text-emerald-950">
                {mainSimResult.flowingMinC.toFixed(1)} °C (+{mainSimResult.advectionGapGainC.toFixed(1)} °C)
              </strong>
            </div>
          </div>
        </div>

        <OverlayNozzleDiagram
          title="Superposition directe : Banc Sec (bleu pointillé) vs Flux Plastique DI → Embout (vert plein)"
          subtitle={`Écrêtage des pics sous colliers : −${mainSimResult.advectionPeakDropC.toFixed(1)} °C · Pont embout : −${mainSimResult.tipBridgeLossW.toFixed(0)} W`}
          setpointC={setpointC}
          sim={mainSimResult}
          highlightThcIndex={0}
          accentCurveColor="#0284C7"
          showReservoirFill={false}
          showSecondaryDryCurve={true}
          plasticFlowLabel={selectedResin.label}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <h4 className="font-extrabold text-slate-950">
              A. En injection continue : le plastique « lisse » la courbe
            </h4>
            <p className="text-slate-700 leading-relaxed">
              Le flux polymère chaud ({selectedResin.cpJPerGK} J/g·K) arrivant du DI transporte des calories
              dans les espacements non chauffés : les creux remontent de{' '}
              <strong className="font-mono">+{mainSimResult.advectionGapGainC.toFixed(1)} °C</strong> et les pics
              sous colliers baissent de{' '}
              <strong className="font-mono">−{mainSimResult.advectionPeakDropC.toFixed(1)} °C</strong>.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <h4 className="font-extrabold text-slate-950">
              B. En pause / refroidissement moule (&gt; 30 s) : retour au Banc Sec
            </h4>
            <p className="text-slate-700 leading-relaxed">
              Dès que l’écoulement s’arrête (maintien, temps de cycle long, micro-arrêt), la courbe verte
              retombe vers la courbe bleue. Valider ±20 °C sur le banc à vide garantit qu’aucun bouchon froid
              ne se forme dans l’espacement au redémarrage.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <h4 className="font-extrabold text-slate-950">
              C. Interaction critique avec l’Embout ↔ Moule
            </h4>
            <p className="text-slate-700 leading-relaxed">
              Le pont thermique moule ({moldTempC} °C) retire{' '}
              <strong className="font-mono">{mainSimResult.tipBridgeLossW.toFixed(0)} W</strong> en pointe. Sur
              banc sec, cette perte refroidit l’avant ; en flux rapide sur résines visqueuses (PA66/PC), le
              cisaillement réchauffe au contraire la buse d’entrée (+4 à +10 °C).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

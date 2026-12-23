import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Gauge,
  Plus,
  RotateCcw,
  ShieldCheck,
  Target,
  Trash2,
} from 'lucide-react';
import { HISTORICAL_PARC_DEMAND, OFFICIAL_2019_SUMMARY } from '../data/nozzleHeatingBenchData';
import type { BuiltinRouteId } from '../types/app';
import { TaguchiDoePanel } from './TaguchiDoePanel';

/* ============================================================================
 * Mathematical helpers (normal CDF / error function for exact PPM & %)
 * ============================================================================ */
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x: number, mean: number, sigma: number): number {
  if (sigma <= 0) return x < mean ? 0 : 1;
  return 0.5 * (1 + erf((x - mean) / (sigma * Math.SQRT2)));
}

function estimateSigmaLevel(dpmo: number): string {
  if (dpmo <= 3.4) return '6,0 σ';
  if (dpmo <= 233) return '5,0 σ';
  if (dpmo <= 6210) return '4,0 σ';
  if (dpmo <= 66807) return '3,0 σ';
  if (dpmo <= 308538) return '2,0 σ';
  return '< 2,0 σ';
}

/* ============================================================================
 * Cp vs Cpk 5-scenario classification (matches reference Cp vs Cpk Table)
 * ============================================================================ */
export type CpCpkScenarioId =
  | 'ideal'
  | 'off_centered'
  | 'high_variation'
  | 'over_controlled'
  | 'misleading';

export interface CpCpkScenarioSpec {
  id: CpCpkScenarioId;
  title: string;
  cpLabel: string;
  cpkLabel: string;
  interpretation: string;
  action: string;
  badgeBg: string;
  textColor: string;
  curveColor: string;
  demoOffsetNorm: number; // relative to half-tolerance (-1..1)
  demoSigmaNorm: number; // relative to half-tolerance (0..1)
}

export const CP_CPK_SCENARIOS: CpCpkScenarioSpec[] = [
  {
    id: 'ideal',
    title: 'Procédé idéal',
    cpLabel: '≥ 1,33',
    cpkLabel: '≥ 1,33',
    interpretation: 'Capable & centré. Production dans les tolérances.',
    action: 'Maintenir & surveiller',
    badgeBg: 'bg-emerald-700',
    textColor: 'text-emerald-700',
    curveColor: '#15803D',
    demoOffsetNorm: 0,
    demoSigmaNorm: 0.22,
  },
  {
    id: 'off_centered',
    title: 'Procédé décentré',
    cpLabel: '≥ 1,33',
    cpkLabel: '< 1,33',
    interpretation: 'Capable mais moyenne décalée hors de la cible.',
    action: 'Centrer le procédé',
    badgeBg: 'bg-amber-600',
    textColor: 'text-amber-700',
    curveColor: '#D97706',
    demoOffsetNorm: 0.42,
    demoSigmaNorm: 0.21,
  },
  {
    id: 'high_variation',
    title: 'Forte dispersion',
    cpLabel: '< 1,33',
    cpkLabel: '< 1,33',
    interpretation: 'Dispersion trop élevée. Procédé non capable.',
    action: 'Réduire la dispersion',
    badgeBg: 'bg-red-600',
    textColor: 'text-red-700',
    curveColor: '#DC2626',
    demoOffsetNorm: 0,
    demoSigmaNorm: 0.44,
  },
  {
    id: 'over_controlled',
    title: 'Sur-contrôlé',
    cpLabel: '> 2,00',
    cpkLabel: '≥ 1,33',
    interpretation: 'Variation très faible. Risque de sur-qualité / surcoût.',
    action: 'Éviter le sur-contrôle',
    badgeBg: 'bg-sky-700',
    textColor: 'text-sky-800',
    curveColor: '#1D4ED8',
    demoOffsetNorm: 0,
    demoSigmaNorm: 0.11,
  },
  {
    id: 'misleading',
    title: 'Capabilité trompeuse',
    cpLabel: '≥ 1,33',
    cpkLabel: '≈ 0 (ou < 0)',
    interpretation: 'Dispersion faible mais moyenne très loin de la cible. Risque élevé de rebuts.',
    action: 'Correction urgente · Recentrer',
    badgeBg: 'bg-rose-800',
    textColor: 'text-rose-800',
    curveColor: '#9F1239',
    demoOffsetNorm: 0.92,
    demoSigmaNorm: 0.19,
  },
];

export function classifyCpCpkScenario(cp: number, cpk: number): CpCpkScenarioSpec {
  if (cp >= 1.33 && cpk <= 0.35) return CP_CPK_SCENARIOS[4]; // misleading
  if (cp > 2.0 && cpk >= 1.33) return CP_CPK_SCENARIOS[3]; // over_controlled
  if (cp >= 1.33 && cpk >= 1.33) return CP_CPK_SCENARIOS[0]; // ideal
  if (cp >= 1.33 && cpk < 1.33) return CP_CPK_SCENARIOS[1]; // off_centered
  return CP_CPK_SCENARIOS[2]; // high_variation
}

/* ============================================================================
 * Reusable Semi-Circular Cpk Gauge (faithful to reference image_163bb2bf)
 * ============================================================================ */
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

export function CpkGaugeSvg({
  cpk,
  compact = false,
}: {
  cpk: number;
  compact?: boolean;
}) {
  // Map cpk ∈ [0, 2.2] to angle ∈ [-180, 0] (left to right upper semicircle)
  const clamped = Math.max(0, Math.min(2.2, cpk));
  const valueToAngle = (v: number) => -180 + (v / 2.2) * 180;

  const cx = 150;
  const cy = 120;
  const r = 84;
  const needleAngle = valueToAngle(clamped);
  const needleTip = polarToCartesian(cx, cy, r - 10, needleAngle);

  const zoneLabel =
    cpk < 1.0
      ? { label: 'CRITIQUE (< 1,0)', color: 'text-red-700' }
      : cpk < 1.33
      ? { label: 'AJUSTEMENT NÉCESSAIRE (1,0–1,33)', color: 'text-amber-700' }
      : cpk <= 1.67
      ? { label: 'BIEN MAÎTRISÉ (1,33–1,67)', color: 'text-emerald-700' }
      : { label: 'ÉLITE (> 1,67)', color: 'text-sky-800' };

  return (
    <div className={compact ? 'w-full max-w-[230px] mx-auto' : 'w-full max-w-[330px] mx-auto'}>
      <svg viewBox="0 0 300 148" className="w-full h-auto select-none" aria-label={`Jauge Cpk ${cpk.toFixed(2)}`}>
        {/* Track background */}
        <path d={describeArc(cx, cy, r, -180, 0)} fill="none" stroke="#E2E8F0" strokeWidth={22} strokeLinecap="butt" />
        {/* Red zone < 1.0 */}
        <path d={describeArc(cx, cy, r, -180, valueToAngle(1.0))} fill="none" stroke="#DC2626" strokeWidth={22} />
        {/* Orange zone 1.0 - 1.33 */}
        <path d={describeArc(cx, cy, r, valueToAngle(1.0), valueToAngle(1.33))} fill="none" stroke="#F59E0B" strokeWidth={22} />
        {/* Green zone 1.33 - 1.67 */}
        <path d={describeArc(cx, cy, r, valueToAngle(1.33), valueToAngle(1.67))} fill="none" stroke="#16A34A" strokeWidth={22} />
        {/* Blue zone > 1.67 */}
        <path d={describeArc(cx, cy, r, valueToAngle(1.67), 0)} fill="none" stroke="#0284C7" strokeWidth={22} />

        {/* Tick labels */}
        {[0, 1.0, 1.33, 1.67, 2.2].map((t) => {
          const p = polarToCartesian(cx, cy, r + 21, valueToAngle(t));
          return (
            <text
              key={t}
              x={p.x}
              y={p.y + 3}
              textAnchor="middle"
              fill="#475569"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
            >
              {t === 2.2 ? '2,2+' : t.toFixed(t === 0 || t === 1 ? 0 : 2).replace('.', ',')}
            </text>
          );
        })}

        {/* Needle */}
        <line x1={cx} y1={cy} x2={needleTip.x} y2={needleTip.y} stroke="#0F172A" strokeWidth={4} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={8} fill="#0F172A" />
        <circle cx={cx} cy={cy} r={3.5} fill="#FFFFFF" />

        {/* Center readout */}
        <text x={cx} y={cy + 24} textAnchor="middle" fill="#0F172A" fontSize="14" fontFamily="monospace" fontWeight="800">
          Cpk = {cpk.toFixed(2).replace('.', ',')}
        </text>
      </svg>

      {!compact && (
        <div className="mt-1 space-y-2">
          <p className={`text-center text-xs font-extrabold ${zoneLabel.color}`}>{zoneLabel.label}</p>
          <div className="grid grid-cols-4 gap-1 text-[10px] text-center font-bold">
            <div className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
              Rouge<br /><span className="font-mono font-normal">&lt; 1,0</span>
            </div>
            <div className="p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
              Orange<br /><span className="font-mono font-normal">1,0–1,33</span>
            </div>
            <div className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800">
              Vert<br /><span className="font-mono font-normal">1,33–1,67</span>
            </div>
            <div className="p-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900">
              Bleu<br /><span className="font-mono font-normal">&gt; 1,67</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Mini bell curve for the 5-scenario table & 3-curve guide */
function MiniBellCurve({
  offsetNorm,
  sigmaNorm,
  color,
  width = 118,
  height = 52,
}: {
  offsetNorm: number;
  sigmaNorm: number;
  color: string;
  width?: number;
  height?: number;
}) {
  const pl = 10;
  const pr = 10;
  const pt = 6;
  const pb = 14;
  const pw = width - pl - pr;
  const ph = height - pt - pb;
  const sx = (u: number) => pl + ((u + 1.35) / 2.7) * pw;

  const pts: string[] = [];
  for (let u = -1.35; u <= 1.35; u += 0.08) {
    const z = (u - offsetNorm) / Math.max(0.08, sigmaNorm);
    const pdf = Math.exp(-0.5 * z * z);
    const y = pt + ph - pdf * (ph - 2);
    pts.push(`${pts.length === 0 ? 'M' : 'L'} ${sx(u).toFixed(1)} ${y.toFixed(1)}`);
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto max-w-[130px] mx-auto select-none">
      {/* Baseline */}
      <line x1={pl} y1={pt + ph} x2={width - pr} y2={pt + ph} stroke="#94A3B8" strokeWidth={1} />
      {/* LSL / Target / USL */}
      <line x1={sx(-1)} y1={pt} x2={sx(-1)} y2={pt + ph} stroke="#64748B" strokeWidth={1} />
      <line x1={sx(0)} y1={pt} x2={sx(0)} y2={pt + ph} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="2 2" />
      <line x1={sx(1)} y1={pt} x2={sx(1)} y2={pt + ph} stroke="#64748B" strokeWidth={1} />
      {/* Curve */}
      <path d={pts.join(' ')} fill="none" stroke={color} strokeWidth={2} />
      <text x={sx(-1)} y={height - 2} textAnchor="middle" fill="#475569" fontSize="7" fontFamily="monospace" fontWeight="700">LSL</text>
      <text x={sx(0)} y={height - 2} textAnchor="middle" fill="#475569" fontSize="7" fontFamily="monospace">CIBLE</text>
      <text x={sx(1)} y={height - 2} textAnchor="middle" fill="#475569" fontSize="7" fontFamily="monospace" fontWeight="700">USL</text>
    </svg>
  );
}

/* ============================================================================
 * PART 1: PARETO 80/20 (Faithful to image_38ae01f8 + real user studies)
 * ============================================================================ */
export interface ParetoRow {
  id: string;
  label: string;
  value: number;
}

interface ParetoStudyPreset {
  id: string;
  label: string;
  subtitle: string;
  unit: string;
  sourceNote: string;
  linkedRoute?: BuiltinRouteId;
  linkedLabel?: string;
  items: ParetoRow[];
}

const PARETO_STUDY_PRESETS: ParetoStudyPreset[] = [
  {
    id: 'colliers_10y',
    label: 'Colliers chauffants (10 ans · 5 834 buses)',
    subtitle: 'Répartition du parc Multi-zones par tranche de longueur (mm)',
    unit: 'buses',
    sourceNote: 'Données réelles ResumeCB / Banc Chauffe Buse — 5 834 buses sur 10 ans.',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Ouvrir Banc Chauffe Buse',
    items: HISTORICAL_PARC_DEMAND[2].bins.map((b, i) => ({
      id: `c10-${i}`,
      label: `${b.minMm}–${b.maxMm} mm`,
      value: b.count,
    })),
  },
  {
    id: 'colliers_1y',
    label: 'Colliers chauffants (1 an · 2 358 buses)',
    subtitle: 'Répartition annuelle des longueurs Multi-zones (mm)',
    unit: 'buses',
    sourceNote: 'Données réelles ResumeCB — 2 358 buses sur 1 an (moyenne 300,2 mm).',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Ouvrir Banc Chauffe Buse',
    items: HISTORICAL_PARC_DEMAND[0].bins.map((b, i) => ({
      id: `c1-${i}`,
      label: `${b.minMm}–${b.maxMm} mm`,
      value: b.count,
    })),
  },
  {
    id: 'recu_parc',
    label: 'Reçu de buse 2P (1 158 pcs)',
    subtitle: 'Couverture Pareto du parc : standard 2 parties vs atypiques monobloc',
    unit: 'pcs',
    sourceNote: 'Étude sit-5 (Reçu de buse 2 parties) : 1 085 pcs (93,7 %) standardisables, 73 pcs < 56 mm (6,3 %) maintenues en monobloc.',
    linkedRoute: 'cv-profile',
    linkedLabel: 'Voir la fiche Reçu de buse',
    items: [
      { id: 'r1', label: 'Standard 2P (≥ 56 mm)', value: 1085 },
      { id: 'r2', label: 'Atypiques (< 56 mm)', value: 73 },
    ],
  },
  {
    id: 'recu_cout',
    label: 'Reçu de buse — Coût Avant (102 €)',
    subtitle: 'Décomposition du coût unitaire avant reconception SKT',
    unit: '€',
    sourceNote: 'Étude sit-5 : 86,2 € de main-d’œuvre SKT (150 min) + 14,8 € de brut matière Ø101,5 mm → réduit à 51 € en 2 parties NTJ.',
    linkedRoute: 'cv-profile',
    linkedLabel: 'Voir la fiche Reçu de buse',
    items: [
      { id: 'rc1', label: 'MO usinage SKT', value: 86.2 },
      { id: 'rc2', label: 'Matière brute Ø101,5', value: 14.8 },
    ],
  },
  {
    id: 'goulotte_flux',
    label: 'Goulotte — Dépenses par flux (2018)',
    subtitle: 'Poids financier des 3 sources de goulottes (264 pièces)',
    unit: '€',
    sourceNote: 'Étude sit-8 : 137 EU (55 000 €), 114 Chine locale (28 500 € ≈ 250 €/pc) et 13 Chine→EU (13 845 € ≈ 1 065 €/pc).',
    linkedRoute: 'cv-profile',
    linkedLabel: 'Voir la fiche Goulotte',
    items: [
      { id: 'g1', label: 'EU (137 pcs)', value: 55000 },
      { id: 'g2', label: 'Chine locale (114 pcs)', value: 28500 },
      { id: 'g3', label: 'Chine→EU (13 pcs)', value: 13845 },
    ],
  },
  {
    id: 'gains_etudes',
    label: 'Gains annuels des études (€/an)',
    subtitle: 'Priorisation financière des 3 chantiers documentés',
    unit: '€/an',
    sourceNote: `Goulotte (−45 %) : 24 750 €/an · Reçu 2P (−50 %) : 18 360 €/an · Colliers chauffants (base 2019) : ${OFFICIAL_2019_SUMMARY.annualSavingEur.toLocaleString('fr-FR')} €/an.`,
    linkedRoute: 'cv-profile',
    linkedLabel: 'Voir les situations VAE',
    items: [
      { id: 'ge1', label: 'Goulotte GOv3', value: 24750 },
      { id: 'ge2', label: 'Reçu de buse 2P', value: 18360 },
      { id: 'ge3', label: 'Colliers chauffants', value: Math.round(OFFICIAL_2019_SUMMARY.annualSavingEur) },
    ],
  },
  {
    id: 'defauts_atelier',
    label: 'Exemple Défauts / FNC (modifiable)',
    subtitle: 'Répartition pédagogique des causes de non-conformité',
    unit: 'FNC',
    sourceNote: 'Données d’exemple éditables pour vos analyses FNC / 8D quotidiennes.',
    items: [
      { id: 'd1', label: 'Frettage / Jeu', value: 44 },
      { id: 'd2', label: 'Dérive CNC Ø', value: 32 },
      { id: 'd3', label: 'Surchauffe collier', value: 14 },
      { id: 'd4', label: 'Câblage THC', value: 6 },
      { id: 'd5', label: 'Divers', value: 4 },
    ],
  },
];

export function ParetoInteractivePanel({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: (route: BuiltinRouteId) => void;
}) {
  const [presetId, setPresetId] = useState<string>('colliers_10y');
  const activePreset =
    PARETO_STUDY_PRESETS.find((p) => p.id === presetId) ?? PARETO_STUDY_PRESETS[0];
  const [items, setItems] = useState<ParetoRow[]>(activePreset.items);
  const [unit, setUnit] = useState<string>(activePreset.unit);
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('10');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const handleLoadPreset = (id: string) => {
    const found = PARETO_STUDY_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(id);
    setItems(found.items.map((x) => ({ ...x })));
    setUnit(found.unit);
    setHoveredIdx(null);
  };

  const sorted = useMemo(() => {
    const clean = items.filter((it) => it.label.trim().length > 0 && it.value >= 0);
    const ordered = [...clean].sort((a, b) => b.value - a.value);
    const total = Math.max(0.0001, ordered.reduce((s, r) => s + r.value, 0));
    let running = 0;
    return ordered.map((row) => {
      const sharePct = (row.value / total) * 100;
      const prevCumPct = running;
      running += sharePct;
      const abcClass: 'A' | 'B' | 'C' =
        prevCumPct < 80 ? 'A' : prevCumPct < 95 ? 'B' : 'C';
      return { ...row, sharePct, cumPct: Math.min(100, running), abcClass };
    });
  }, [items]);

  const totalValue = sorted.reduce((s, r) => s + r.value, 0);
  const classAItems = sorted.filter((r) => r.abcClass === 'A');
  const maxVal = Math.max(1, sorted[0]?.value ?? 1);

  // Clean dual-axis SVG dimensions matching image_38ae01f8
  const svgW = 860;
  const svgH = 330;
  const pl = 72;
  const pr = 58;
  const pt = 28;
  const pb = 78;
  const pw = svgW - pl - pr;
  const ph = svgH - pt - pb;

  const yVal = (v: number) => pt + ph - (v / (maxVal * 1.08)) * ph;
  const yPct = (p: number) => pt + ph - (p / 100) * ph;
  const stepX = pw / Math.max(1, sorted.length);
  const barW = Math.min(82, Math.max(22, stepX * 0.66));

  const formatVal = (v: number) =>
    v >= 1000
      ? Math.round(v).toLocaleString('fr-FR')
      : Number.isInteger(v)
      ? String(v)
      : v.toFixed(1).replace('.', ',');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => maxVal * 1.08 * f);

  const linePath = sorted
    .map((r, i) => {
      const cx = pl + stepX * i + stepX / 2;
      const cy = yPct(r.cumPct);
      return `${i === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
    })
    .join(' ');

  const hovered = hoveredIdx !== null ? sorted[hoveredIdx] ?? null : null;

  return (
    <div className="space-y-4">
      {/* Fundamental Explanation: Loi de Pareto 80/20 */}
      <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-4 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-emerald-950 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-800 shrink-0" />
            <span>La Loi de Pareto : « 20 % des causes produisent 80 % des effets »</span>
          </h3>
          <span className="font-mono text-[11px] font-bold text-emerald-900">
            Règle empirique 80/20 · Vilfredo Pareto / Joseph Juran
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px] leading-relaxed text-slate-800">
          <div className="bg-white/90 border border-emerald-200 rounded-xl p-3">
            <p className="font-extrabold text-emerald-950 mb-1">1. Principe fondamental</p>
            <p>
              Une <strong>minorité vitale</strong> (environ 20 % des causes, références ou défauts) génère la <strong>majorité de l’impact</strong> (environ 80 % des coûts, rebuts ou volumes). Il vaut donc mieux traiter d’abord la <strong>Classe A</strong> plutôt que tout disperser.
            </p>
          </div>
          <div className="bg-white/90 border border-emerald-200 rounded-xl p-3">
            <p className="font-extrabold text-emerald-950 mb-1">2. Comment lire le graphique</p>
            <p>
              Les <strong>barres vertes</strong> classent les catégories de la plus lourde à la plus faible (axe gauche). La <strong>courbe vert foncé</strong> additionne les % (axe droit). Là où elle coupe le <strong>seuil rouge de 80 %</strong>, vous avez vos priorités immédiates.
            </p>
          </div>
          <div className="bg-white/90 border border-emerald-200 rounded-xl p-3">
            <p className="font-extrabold text-emerald-950 mb-1">3. En parallèle avec vos études</p>
            <p>
              Le ratio réel varie : <strong>93,7 / 6,3</strong> sur le <em>Reçu de buse 2P</em> (1 085 pcs standardisées vs 73 atypiques), <strong>~65 %</strong> concentrés sur quelques tranches de <em>Colliers chauffants</em>, et <strong>56 % des coûts</strong> sur les <em>Goulottes EU</em>.
            </p>
          </div>
        </div>
      </div>

      {/* Study Preset Selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {PARETO_STUDY_PRESETS.map((preset) => {
          const active = preset.id === presetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset.id)}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50 hover:border-emerald-400'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Main Chart Card (clean light aesthetic matching image_38ae01f8) */}
      <div className="bg-slate-50 border border-slate-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-center sm:text-left">
          <div className="flex-1 text-center">
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0B2E4C] uppercase">
              Diagramme de Pareto
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              {activePreset.subtitle}
            </p>
          </div>
          {activePreset.linkedRoute && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(activePreset.linkedRoute!)}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-sky-900 bg-white hover:bg-sky-50 border border-sky-300 rounded-lg shrink-0 cursor-pointer"
            >
              <span>{activePreset.linkedLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-2 sm:p-3 overflow-x-auto relative">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[600px] h-auto select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {/* Horizontal gridlines + left/right axis ticks */}
            {yTicks.map((tv, i) => {
              const py = yVal(tv);
              const pctTick = i * 25;
              return (
                <g key={`grid-${i}`}>
                  <line x1={pl} y1={py} x2={svgW - pr} y2={py} stroke="#E2E8F0" strokeWidth={1} />
                  <text
                    x={pl - 8}
                    y={py + 4}
                    textAnchor="end"
                    fill="#334155"
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {formatVal(tv)}
                  </text>
                  <text
                    x={svgW - pr + 8}
                    y={yPct(pctTick) + 4}
                    textAnchor="start"
                    fill="#15803D"
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {pctTick}%
                  </text>
                </g>
              );
            })}

            {/* Axis titles */}
            <text
              x={16}
              y={pt + ph / 2}
              transform={`rotate(-90 16 ${pt + ph / 2})`}
              textAnchor="middle"
              fill="#334155"
              fontSize="11"
              fontWeight="700"
            >
              Volume ({unit})
            </text>
            <text
              x={svgW - 14}
              y={pt + ph / 2}
              transform={`rotate(-90 ${svgW - 14} ${pt + ph / 2})`}
              textAnchor="middle"
              fill="#15803D"
              fontSize="11"
              fontWeight="700"
            >
              Pourcentage cumulé (%)
            </text>

            {/* Green Bars (Class A bright green, B softer green, C slate-green) */}
            {sorted.map((row, i) => {
              const cx = pl + stepX * i + stepX / 2;
              const bx = cx - barW / 2;
              const topY = yVal(row.value);
              const bh = Math.max(0, pt + ph - topY);
              const fill =
                row.abcClass === 'A'
                  ? '#7AE36B'
                  : row.abcClass === 'B'
                  ? '#A8DF9F'
                  : '#CBD5E1';
              const stroke =
                hoveredIdx === i
                  ? '#0B2E4C'
                  : row.abcClass === 'A'
                  ? '#44B536'
                  : row.abcClass === 'B'
                  ? '#68AE5E'
                  : '#94A3B8';

              return (
                <g
                  key={row.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                >
                  <rect
                    x={bx}
                    y={topY}
                    width={barW}
                    height={bh}
                    rx={3}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={hoveredIdx === i ? 2 : 1}
                  />
                  {/* Bar value label */}
                  <text
                    x={cx}
                    y={Math.max(pt + 12, topY - 6)}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="10"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {row.sharePct.toFixed(0)}%
                  </text>
                  {/* X category label */}
                  <text
                    x={cx}
                    y={pt + ph + 16}
                    textAnchor="end"
                    transform={`rotate(-28 ${cx} ${pt + ph + 16})`}
                    fill="#1E293B"
                    fontSize="10.5"
                    fontWeight={row.abcClass === 'A' ? '700' : '500'}
                  >
                    {row.label}
                  </text>
                </g>
              );
            })}

            {/* Red dashed 80% threshold line */}
            <line
              x1={pl}
              y1={yPct(80)}
              x2={svgW - pr}
              y2={yPct(80)}
              stroke="#DC2626"
              strokeWidth={1.8}
              strokeDasharray="6 4"
            />
            <rect x={pl + 6} y={yPct(80) - 21} width={108} height={17} rx={4} fill="#FEF2F2" stroke="#FCA5A5" />
            <text
              x={pl + 60}
              y={yPct(80) - 9}
              textAnchor="middle"
              fill="#DC2626"
              fontSize="11"
              fontWeight="800"
            >
              Seuil de 80 %
            </text>

            {/* Cumulative % dark green curve & dots */}
            <path d={linePath} fill="none" stroke="#2D8A24" strokeWidth={2.5} strokeLinejoin="round" />
            {sorted.map((row, i) => {
              const cx = pl + stepX * i + stepX / 2;
              const cy = yPct(row.cumPct);
              return (
                <circle
                  key={`dot-${row.id}`}
                  cx={cx}
                  cy={cy}
                  r={hoveredIdx === i ? 6 : 4.2}
                  fill="#2D8A24"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                />
              );
            })}

            {/* Baseline */}
            <line x1={pl} y1={pt + ph} x2={svgW - pr} y2={pt + ph} stroke="#334155" strokeWidth={1.4} />
          </svg>

          {/* Interactive hover bar */}
          <div className="mt-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {hovered ? (
              <>
                <span className="font-bold text-slate-900">
                  {hovered.label} ·{' '}
                  <span className="font-mono">{formatVal(hovered.value)} {unit}</span>
                </span>
                <span className="font-mono font-bold text-emerald-800">
                  Part : {hovered.sharePct.toFixed(1).replace('.', ',')} % · Cumul :{' '}
                  {hovered.cumPct.toFixed(1).replace('.', ',')} % · Classe {hovered.abcClass}
                </span>
              </>
            ) : (
              <>
                <span className="text-slate-600">{activePreset.sourceNote}</span>
                <span className="font-mono font-bold text-slate-900">
                  Total : {formatVal(totalValue)} {unit}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Summary ABC Law Readout */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl">
            <p className="text-[11px] font-extrabold text-emerald-900">Classe A · 0 à 80 % (Priorité)</p>
            <p className="text-lg font-extrabold font-mono text-emerald-800 tabular-nums">
              {classAItems.length} / {sorted.length} catégories
            </p>
            <p className="text-[11px] text-emerald-900/90 truncate">
              {classAItems.map((c) => c.label).slice(0, 3).join(', ')}
              {classAItems.length > 3 ? ` +${classAItems.length - 3}` : ''}
            </p>
          </div>
          <div className="p-3 bg-lime-50 border border-lime-300 rounded-xl">
            <p className="text-[11px] font-extrabold text-lime-900">Classe B · 80 à 95 % (Suivi)</p>
            <p className="text-lg font-extrabold font-mono text-lime-800 tabular-nums">
              {sorted.filter((r) => r.abcClass === 'B').length} catégories
            </p>
            <p className="text-[11px] text-lime-900/90">Pilotage intermédiaire &amp; révision régulière.</p>
          </div>
          <div className="p-3 bg-slate-100 border border-slate-300 rounded-xl">
            <p className="text-[11px] font-extrabold text-slate-800">Classe C · 95 à 100 % (Simple)</p>
            <p className="text-lg font-extrabold font-mono text-slate-700 tabular-nums">
              {sorted.filter((r) => r.abcClass === 'C').length} catégories
            </p>
            <p className="text-[11px] text-slate-600">Traitement standardisé ou maintien en l’état.</p>
          </div>
        </div>

        {/* Editable Data Table */}
        {!compact && (
          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900">
                Données sources éditables (trie automatiquement par ordre décroissant)
              </p>
              <button
                type="button"
                onClick={() => handleLoadPreset(presetId)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Réinitialiser</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                    <th className="py-1.5 px-2.5">Catégorie</th>
                    <th className="py-1.5 px-2 text-right">Valeur ({unit})</th>
                    <th className="py-1.5 px-2 text-right">Part %</th>
                    <th className="py-1.5 px-2 text-right">Cumul %</th>
                    <th className="py-1.5 px-2 text-center">ABC</th>
                    <th className="py-1.5 px-2 text-right w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sorted.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-1 px-2.5 font-semibold text-slate-900">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((x) => (x.id === row.id ? { ...x, label: e.target.value } : x))
                            )
                          }
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-0.5 text-xs"
                        />
                      </td>
                      <td className="py-1 px-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={row.value}
                          onChange={(e) => {
                            const next = Math.max(0, Number(e.target.value) || 0);
                            setItems((prev) =>
                              prev.map((x) => (x.id === row.id ? { ...x, value: next } : x))
                            );
                          }}
                          className="w-24 text-right font-mono font-bold bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-1 px-2 text-right font-mono tabular-nums text-slate-700">
                        {row.sharePct.toFixed(1).replace('.', ',')} %
                      </td>
                      <td className="py-1 px-2 text-right font-mono tabular-nums font-bold text-emerald-800">
                        {row.cumPct.toFixed(1).replace('.', ',')} %
                      </td>
                      <td className="py-1 px-2 text-center">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            row.abcClass === 'A'
                              ? 'bg-emerald-100 text-emerald-900'
                              : row.abcClass === 'B'
                              ? 'bg-lime-100 text-lime-900'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {row.abcClass}
                        </span>
                      </td>
                      <td className="py-1 px-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) => (prev.length > 2 ? prev.filter((x) => x.id !== row.id) : prev))
                          }
                          aria-label={`Supprimer ${row.label}`}
                          className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
              <input
                type="text"
                placeholder="Nouvelle catégorie..."
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={0}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-24 px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => {
                  const lbl = newLabel.trim();
                  const val = Math.max(0, Number(newValue) || 0);
                  if (!lbl) return;
                  setItems((prev) => [...prev, { id: `custom-${Date.now()}`, label: lbl, value: val }]);
                  setNewLabel('');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * PART 2: DPMO + CPK + CP vs CPK TABLE + LINKED STUDIES
 * (Faithful to image_163bb2bf & image_d99c62fd)
 * ============================================================================ */
interface StudyCapabilityPreset {
  id: string;
  studyTitle: string;
  characteristic: string;
  unit: string;
  lsl: number;
  target: number;
  usl: number;
  mean: number;
  sigma: number;
  defects: number;
  units: number;
  oppsPerUnit: number;
  statusTag: string;
  evidenceNote: string;
  linkedRoute: BuiltinRouteId;
  linkedLabel: string;
}

const STUDY_CAPABILITY_PRESETS: StudyCapabilityPreset[] = [
  {
    id: 'colliers_h50',
    studyTitle: 'Colliers chauffants (sit-6 · H50)',
    characteristic: 'Homogénéité thermique 250 ± 20 °C',
    unit: '°C',
    lsl: 230,
    target: 250,
    usl: 270,
    mean: 252,
    sigma: 4.1,
    defects: 0,
    units: 1799,
    oppsPerUnit: 2,
    statusTag: 'σ_répét mesuré (essais 54–62)',
    evidenceNote:
      'Banc d’essai HotRunner : tolérance 250 ± 20 °C et répétabilité empirique σ ≈ 3,9–4,3 °C. 0 défaut de puissance depuis 2021 sur 1 799 buses/an.',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Banc Chauffe Buse',
  },
  {
    id: 'colliers_h90',
    studyTitle: 'Colliers chauffants (sit-6 · H90 écarté)',
    characteristic: 'Pic collier tête H90 (écarté vs H50)',
    unit: '°C',
    lsl: 230,
    target: 250,
    usl: 270,
    mean: 268,
    sigma: 4.1,
    defects: 120,
    units: 1799,
    oppsPerUnit: 2,
    statusTag: 'Décentré (pic 310 °C)',
    evidenceNote:
      'Simulation illustrant pourquoi H90 a été écarté malgré +1 500 €/an d’économie : la moyenne glisse vers la limite haute (pic réel relevé 310 °C).',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Banc Chauffe Buse',
  },
  {
    id: 'recu_jeu',
    studyTitle: 'Reçu de buse 2P (sit-5)',
    characteristic: 'Jeu d’étanchéité FEA (0,10 – 0,30 mm)',
    unit: 'mm',
    lsl: 0.1,
    target: 0.2,
    usl: 0.3,
    mean: 0.2,
    sigma: 0.022,
    defects: 0,
    units: 1080,
    oppsPerUnit: 3,
    statusTag: 'Simulation (pas de carte Cpk en 2021)',
    evidenceNote:
      'Limites 0,10–0,30 mm issues de sit-5 (360 pcs/an × 3 ans = 1 080 pcs, 0 défaut en série). σ = 0,022 mm est un exemple réglable pour préparer la carte MSP.',
    linkedRoute: 'cv-profile',
    linkedLabel: 'Fiche Reçu 2P',
  },
  {
    id: 'alesage_h7',
    studyTitle: 'Alésage corps de buse Ø21 H7',
    characteristic: 'Alésage Ø21 ± 0,025 mm (ex. décentrage outil)',
    unit: 'µm',
    lsl: -25,
    target: 0,
    usl: 25,
    mean: 12,
    sigma: 4,
    defects: 6,
    units: 1000,
    oppsPerUnit: 1,
    statusTag: 'Exemple atelier (décentré)',
    evidenceNote:
      'Cas type de la fiche MSP : Cp = 2,08 (machine précise) mais décalage outil +12 µm faisant chuter Cpk à 1,08 → simple recentrage d’outil !',
    linkedRoute: 'methodology',
    linkedLabel: 'Fiche MSP',
  },
  {
    id: 'sav_pologne',
    studyTitle: 'SAV Pologne 1 000 bar (sit-3)',
    characteristic: 'Cadence livrée vs stock tampon (pcs/sem.)',
    unit: 'k pcs',
    lsl: 8,
    target: 10,
    usl: 12,
    mean: 10.2,
    sigma: 0.45,
    defects: 0,
    units: 12000,
    oppsPerUnit: 1,
    statusTag: '0 arrêt ligne client',
    evidenceNote:
      'Découplage par stock tampon de 12 000 pcs pour absorber la réfection des buses frettées en France sans couper la cadence client (10 000 pcs/sem.).',
    linkedRoute: 'safety-stock',
    linkedLabel: 'Simulateur Stock',
  },
];

export function DpmoAndCpkPanel({
  compact = false,
  onNavigate,
}: {
  compact?: boolean;
  onNavigate?: (route: BuiltinRouteId) => void;
}) {
  const [selectedStudyId, setSelectedStudyId] = useState<string>('colliers_h50');
  const activeStudy =
    STUDY_CAPABILITY_PRESETS.find((s) => s.id === selectedStudyId) ?? STUDY_CAPABILITY_PRESETS[0];

  // Cpk interactive parameters
  const [lsl, setLsl] = useState<number>(activeStudy.lsl);
  const [usl, setUsl] = useState<number>(activeStudy.usl);
  const [mean, setMean] = useState<number>(activeStudy.mean);
  const [sigma, setSigma] = useState<number>(activeStudy.sigma);

  // DPMO interactive parameters
  const [defects, setDefects] = useState<number>(activeStudy.defects);
  const [units, setUnits] = useState<number>(activeStudy.units);
  const [oppsPerUnit, setOppsPerUnit] = useState<number>(activeStudy.oppsPerUnit);

  const loadStudyPreset = (preset: StudyCapabilityPreset) => {
    setSelectedStudyId(preset.id);
    setLsl(preset.lsl);
    setUsl(preset.usl);
    setMean(preset.mean);
    setSigma(preset.sigma);
    setDefects(preset.defects);
    setUnits(preset.units);
    setOppsPerUnit(preset.oppsPerUnit);
  };

  // Calculations
  const target = (lsl + usl) / 2;
  const tolSpan = Math.max(0.0001, usl - lsl);
  const safeSigma = Math.max(tolSpan / 50, sigma);
  const cp = tolSpan / (6 * safeSigma);
  const cpkL = (mean - lsl) / (3 * safeSigma);
  const cpkU = (usl - mean) / (3 * safeSigma);
  const cpk = Math.min(cpkL, cpkU);
  const pBelow = normalCdf(lsl, mean, safeSigma);
  const pAbove = 1 - normalCdf(usl, mean, safeSigma);
  const outOfSpecPct = Math.max(0, Math.min(100, (pBelow + pAbove) * 100));
  const ppmTheoretical = Math.round(outOfSpecPct * 10000);

  const activeScenario = classifyCpCpkScenario(cp, cpk);

  const totalOpps = Math.max(1, units * oppsPerUnit);
  const dpmo = (Math.max(0, defects) / totalOpps) * 1_000_000;
  const dpmoLevel =
    dpmo < 3.4 ? 'elite' : dpmo <= 300 ? 'high' : dpmo <= 1000 ? 'mid' : 'low';

  // Bell curve SVG coordinates
  const w = 480;
  const h = 185;
  const pl = 28;
  const pr = 28;
  const pt = 22;
  const pb = 30;
  const pw = w - pl - pr;
  const ph = h - pt - pb;
  const xMin = lsl - tolSpan * 0.4;
  const xMax = usl + tolSpan * 0.4;
  const sx = (x: number) => pl + ((x - xMin) / Math.max(0.0001, xMax - xMin)) * pw;

  const { fullCurvePath, leftTailPath, rightTailPath } = useMemo(() => {
    const steps = 120;
    const dx = (xMax - xMin) / steps;
    const maxPdf = 1 / (safeSigma * Math.sqrt(2 * Math.PI));
    const sy = (pdf: number) => pt + ph - (pdf / maxPdf) * (ph - 6);

    const mainPts: string[] = [];
    const leftPts: string[] = [];
    const rightPts: string[] = [];

    for (let i = 0; i <= steps; i++) {
      const x = xMin + i * dx;
      const z = (x - mean) / safeSigma;
      const pdf = (1 / (safeSigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
      const px = sx(x).toFixed(1);
      const py = sy(pdf).toFixed(1);
      mainPts.push(`${i === 0 ? 'M' : 'L'} ${px} ${py}`);
      if (x <= lsl) leftPts.push(`${leftPts.length === 0 ? 'M' : 'L'} ${px} ${py}`);
      if (x >= usl) rightPts.push(`${rightPts.length === 0 ? 'M' : 'L'} ${px} ${py}`);
    }

    const baseY = (pt + ph).toFixed(1);
    const lEnd =
      leftPts.length > 0
        ? `${leftPts.join(' ')} L ${sx(lsl).toFixed(1)} ${baseY} L ${sx(xMin).toFixed(1)} ${baseY} Z`
        : '';
    const rEnd =
      rightPts.length > 0
        ? `${rightPts.join(' ')} L ${sx(xMax).toFixed(1)} ${baseY} L ${sx(usl).toFixed(1)} ${baseY} Z`
        : '';

    return { fullCurvePath: mainPts.join(' '), leftTailPath: lEnd, rightTailPath: rEnd };
  }, [xMin, xMax, mean, safeSigma, lsl, usl]);

  const fmtNum = (v: number) => {
    const abs = Math.abs(v);
    if (abs < 1) return v.toFixed(3).replace('.', ',');
    if (abs < 10) return v.toFixed(2).replace('.', ',');
    return v.toFixed(1).replace('.', ',');
  };

  return (
    <div className="space-y-5">
      {/* Study Presets Ribbon */}
      <div className="flex flex-wrap items-center gap-1.5">
        {STUDY_CAPABILITY_PRESETS.map((st) => {
          const active = st.id === selectedStudyId;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => loadStudyPreset(st)}
              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-sky-50 hover:border-sky-400'
              }`}
            >
              {st.studyTitle}
            </button>
          );
        })}
      </div>

      {/* Twin Cards matching image_163bb2bf: DPMO (left) + CPK (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* LEFT CARD: DPMO */}
        <section className="xl:col-span-5 bg-white border border-sky-300 rounded-2xl overflow-hidden shadow-xs flex flex-col">
          <div className="bg-gradient-to-r from-[#0F3C66] to-[#1D6FA5] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wide">
                DPMO (Défauts par Million d’Opportunités)
              </h3>
              <p className="text-[11px] text-sky-100">Mesure la fréquence réelle d’apparition des défauts</p>
            </div>
            <ShieldCheck className="w-5 h-5 text-sky-200 shrink-0" />
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col">
            {/* Formula */}
            <div className="p-2.5 bg-sky-50 border border-sky-200 rounded-xl text-center">
              <p className="text-[11px] font-mono font-bold text-sky-950">
                DPMO = (Nombre de défauts / Opportunités totales) × 1 000 000
              </p>
            </div>

            {/* Editable inputs */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-slate-700 block">Défauts</span>
                <input
                  type="number"
                  min={0}
                  value={defects}
                  onChange={(e) => setDefects(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2 py-1.5 font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-slate-700 block">Pièces / Lots</span>
                <input
                  type="number"
                  min={1}
                  value={units}
                  onChange={(e) => setUnits(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2 py-1.5 font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-bold text-slate-700 block">Opp. / pièce</span>
                <input
                  type="number"
                  min={1}
                  value={oppsPerUnit}
                  onChange={(e) => setOppsPerUnit(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2 py-1.5 font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                />
              </label>
            </div>

            {/* Result + Orange vs Blue Ratio Bar */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-slate-500">DPMO Calculé</p>
                <p className="text-2xl font-extrabold font-mono text-slate-950 tabular-nums">
                  {dpmo < 10 ? dpmo.toFixed(1).replace('.', ',') : Math.round(dpmo).toLocaleString('fr-FR')}
                </p>
                <p className="text-[11px] font-semibold text-sky-800">
                  Niveau approx. : <span className="font-mono font-bold">{estimateSigmaLevel(dpmo)}</span> ·{' '}
                  {totalOpps.toLocaleString('fr-FR')} opp.
                </p>
              </div>
              <div className="flex items-end gap-2.5 h-16 px-2">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className="w-8 rounded-t bg-gradient-to-t from-orange-600 to-amber-400 border border-orange-700/30"
                    style={{ height: `${Math.max(4, Math.min(48, (defects / Math.max(1, totalOpps * 0.05)) * 48))}px` }}
                  />
                  <span className="text-[9px] font-bold text-orange-700">Défauts</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="w-8 h-12 rounded-t bg-gradient-to-t from-sky-700 to-sky-400 border border-sky-800/30" />
                  <span className="text-[9px] font-bold text-sky-800">Opp.</span>
                </div>
              </div>
            </div>

            {/* DPMO Performance Thresholds Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F3C66] text-white text-[10.5px] font-extrabold uppercase">
                    <th className="py-1.5 px-3">Niveau de performance</th>
                    <th className="py-1.5 px-3 text-right">Objectif DPMO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    { key: 'elite', label: 'Élite / Classe mondiale (Six Sigma)', target: '< 3,4' },
                    { key: 'high', label: 'Très élevé', target: '3,4 – 300' },
                    { key: 'mid', label: 'Moyen', target: '300 – 1 000' },
                    { key: 'low', label: 'Faible', target: '> 1 000' },
                  ].map((row) => {
                    const active = dpmoLevel === row.key;
                    return (
                      <tr
                        key={row.key}
                        className={active ? 'bg-emerald-50 font-extrabold text-emerald-950' : 'bg-white text-slate-700'}
                      >
                        <td className="py-1.5 px-3 flex items-center gap-1.5">
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                          <span>{row.label}</span>
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono tabular-nums">{row.target}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed mt-auto">
              <strong>Étude :</strong> {activeStudy.evidenceNote}
            </p>
          </div>
        </section>

        {/* RIGHT CARD: CPK GAUGE + BELL CURVE */}
        <section className="xl:col-span-7 bg-white border border-emerald-300 rounded-2xl overflow-hidden shadow-xs flex flex-col">
          <div className="bg-gradient-to-r from-[#14532D] to-[#16A34A] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wide">
                Cpk (Indice de Capabilité du Processus)
              </h3>
              <p className="text-[11px] text-emerald-100">
                {activeStudy.studyTitle} — {activeStudy.characteristic}
              </p>
            </div>
            <Gauge className="w-5 h-5 text-emerald-200 shrink-0" />
          </div>

          <div className="p-4 space-y-4 flex-1">
            {/* Formulas */}
            <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
              <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-[10px] font-sans font-bold text-slate-600 block">Cpk = min(CpkL, CpkU)</span>
                <strong className="text-sm text-emerald-950">{cpk.toFixed(2).replace('.', ',')}</strong>
                <span className="text-[10px] text-slate-500 block">Cp = {cp.toFixed(2).replace('.', ',')}</span>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-sans font-bold text-slate-600 block">CpkL = (μ − LSL) / 3σ</span>
                <strong className="text-sm text-slate-900">{cpkL.toFixed(2).replace('.', ',')}</strong>
              </div>
              <div className="p-2 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-sans font-bold text-slate-600 block">CpkU = (USL − μ) / 3σ</span>
                <strong className="text-sm text-slate-900">{cpkU.toFixed(2).replace('.', ',')}</strong>
              </div>
            </div>

            {/* Gauge + Bell curve side by side */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5">
                <CpkGaugeSvg cpk={cpk} />
              </div>

              <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <svg viewBox={`0 0 ${w} ${h + 18}`} className="w-full h-auto select-none">
                  {/* Tolerance green band */}
                  <rect
                    x={sx(lsl)}
                    y={pt}
                    width={Math.max(2, sx(usl) - sx(lsl))}
                    height={ph}
                    fill="#16A34A"
                    fillOpacity={0.09}
                  />
                  {/* ±1σ, ±2σ, ±3σ dispersion bands centered on μ */}
                  <rect
                    x={Math.max(pl, sx(mean - 3 * safeSigma))}
                    y={pt + 10}
                    width={Math.max(0, Math.min(w - pr, sx(mean + 3 * safeSigma)) - Math.max(pl, sx(mean - 3 * safeSigma)))}
                    height={ph - 10}
                    fill="#0284C7"
                    fillOpacity={0.05}
                  />
                  <rect
                    x={Math.max(pl, sx(mean - 2 * safeSigma))}
                    y={pt + 10}
                    width={Math.max(0, Math.min(w - pr, sx(mean + 2 * safeSigma)) - Math.max(pl, sx(mean - 2 * safeSigma)))}
                    height={ph - 10}
                    fill="#0284C7"
                    fillOpacity={0.07}
                  />
                  <rect
                    x={Math.max(pl, sx(mean - safeSigma))}
                    y={pt + 10}
                    width={Math.max(0, Math.min(w - pr, sx(mean + safeSigma)) - Math.max(pl, sx(mean - safeSigma)))}
                    height={ph - 10}
                    fill="#0284C7"
                    fillOpacity={0.11}
                  />
                  {/* Out of spec tails */}
                  {leftTailPath && <path d={leftTailPath} fill="#EA580C" fillOpacity={0.55} />}
                  {rightTailPath && <path d={rightTailPath} fill="#EA580C" fillOpacity={0.55} />}
                  {/* Curve */}
                  <path d={fullCurvePath} fill="none" stroke="#0284C7" strokeWidth={2.4} />
                  {/* ±1σ, ±2σ, ±3σ vertical ticks */}
                  {[-3, -2, -1, 1, 2, 3].map((k) => {
                    const px = sx(mean + k * safeSigma);
                    if (px < pl || px > w - pr) return null;
                    return (
                      <g key={`sig-${k}`}>
                        <line
                          x1={px}
                          y1={pt + ph - 12}
                          x2={px}
                          y2={pt + ph}
                          stroke="#0369A1"
                          strokeWidth={1}
                          strokeDasharray="2 2"
                        />
                        <text
                          x={px}
                          y={pt + ph - 15}
                          textAnchor="middle"
                          fill="#0369A1"
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          {k > 0 ? `+${k}σ` : `${k}σ`}
                        </text>
                      </g>
                    );
                  })}
                  {/* LSL / Target / USL / Mean lines */}
                  <line x1={sx(lsl)} y1={pt} x2={sx(lsl)} y2={pt + ph} stroke="#DC2626" strokeWidth={1.6} strokeDasharray="4 3" />
                  <line x1={sx(usl)} y1={pt} x2={sx(usl)} y2={pt + ph} stroke="#DC2626" strokeWidth={1.6} strokeDasharray="4 3" />
                  <line x1={sx(target)} y1={pt} x2={sx(target)} y2={pt + ph} stroke="#64748B" strokeWidth={1} strokeDasharray="2 2" />
                  <line x1={sx(mean)} y1={pt} x2={sx(mean)} y2={pt + ph} stroke="#0F172A" strokeWidth={1.8} />
                  {/* 6σ span bracket */}
                  {(() => {
                    const xL = Math.max(pl, sx(mean - 3 * safeSigma));
                    const xR = Math.min(w - pr, sx(mean + 3 * safeSigma));
                    const by = pt + ph + 33;
                    return (
                      <g>
                        <line x1={xL} y1={by} x2={xR} y2={by} stroke="#0369A1" strokeWidth={1.8} />
                        <line x1={xL} y1={by - 4} x2={xL} y2={by + 4} stroke="#0369A1" strokeWidth={1.8} />
                        <line x1={xR} y1={by - 4} x2={xR} y2={by + 4} stroke="#0369A1" strokeWidth={1.8} />
                        <text
                          x={(xL + xR) / 2}
                          y={by + 11}
                          textAnchor="middle"
                          fill="#0369A1"
                          fontSize="8.5"
                          fontFamily="monospace"
                          fontWeight="800"
                        >
                          6σ = {fmtNum(6 * safeSigma)} {activeStudy.unit} (IT = {fmtNum(tolSpan)} {activeStudy.unit})
                        </text>
                      </g>
                    );
                  })()}
                  {/* Labels */}
                  <text x={sx(lsl)} y={pt + ph + 13} textAnchor="middle" fill="#B91C1C" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                    LSL {fmtNum(lsl)}
                  </text>
                  <text x={sx(target)} y={pt + ph + 22} textAnchor="middle" fill="#475569" fontSize="8.5" fontFamily="monospace">
                    Cible {fmtNum(target)}
                  </text>
                  <text x={sx(usl)} y={pt + ph + 13} textAnchor="middle" fill="#B91C1C" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                    USL {fmtNum(usl)}
                  </text>
                  <text x={sx(mean)} y={pt - 6} textAnchor="middle" fill="#0F172A" fontSize="10" fontFamily="monospace" fontWeight="800">
                    μ = {fmtNum(mean)} {activeStudy.unit}
                  </text>
                </svg>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono px-1 pt-1 border-t border-slate-200">
                  <span>Hors tolérance théorique : <strong className="text-orange-700">{outOfSpecPct.toFixed(2).replace('.', ',')} %</strong></span>
                  <span>≈ <strong className="text-slate-900">{ppmTheoretical.toLocaleString('fr-FR')} PPM</strong></span>
                </div>
              </div>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <div>
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Moyenne μ (centrage)</span>
                  <span className="font-mono">{fmtNum(mean)} {activeStudy.unit}</span>
                </div>
                <input
                  type="range"
                  min={lsl - tolSpan * 0.25}
                  max={usl + tolSpan * 0.25}
                  step={tolSpan / 100}
                  value={mean}
                  onChange={(e) => setMean(Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Écart-type σ (dispersion)</span>
                  <span className="font-mono">{fmtNum(sigma)} {activeStudy.unit}</span>
                </div>
                <input
                  type="range"
                  min={tolSpan / 30}
                  max={tolSpan / 3}
                  step={tolSpan / 150}
                  value={sigma}
                  onChange={(e) => setSigma(Number(e.target.value))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
            </div>

            {/* Active Scenario Verdict Banner */}
            <div className="p-3 rounded-xl border border-slate-300 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold text-white ${activeScenario.badgeBg}`}>
                  {activeScenario.title}
                </span>
                <span className="font-semibold text-slate-800">{activeScenario.interpretation}</span>
              </div>
              <span className="font-extrabold text-slate-950">
                Action : <span className={activeScenario.textColor}>{activeScenario.action}</span>
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Fundamental Reminder: Standard Deviation (σ) & 6σ Empirical Rule */}
      <section className="bg-sky-50/70 border border-sky-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-sky-950 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-800 shrink-0" />
            <span>Rappel fondamental : Écart-type σ &amp; Règle des 6σ (Cp = IT / 6σ)</span>
          </h3>
          <span className="font-mono text-[11px] font-bold text-sky-900">
            σ actif = {fmtNum(safeSigma)} {activeStudy.unit} · 6σ = {fmtNum(6 * safeSigma)} {activeStudy.unit} vs IT = {fmtNum(tolSpan)} {activeStudy.unit}
          </span>
        </div>

        <p className="text-[11.5px] text-slate-800 leading-relaxed">
          L’<strong>écart-type σ</strong> (<em>sigma</em>) mesure la dispersion moyenne de vos mesures autour de la moyenne <strong>μ</strong> : plus <strong>σ</strong> est petit, plus la courbe en cloche est resserrée et le procédé régulier. La largeur <strong>6σ</strong> (de μ−3σ à μ+3σ) représente la quasi-totalité de la production naturelle (99,73 %). Pour qu’un procédé soit capable, <strong>6σ doit tenir confortablement dans l’intervalle de tolérance IT = USL − LSL</strong>.
        </p>

        {/* Live bar comparing 6σ spread vs Tolerance IT */}
        <div className="bg-white border border-sky-200 rounded-xl p-3 space-y-1.5">
          <div className="flex justify-between text-[11px] font-bold text-slate-700">
            <span>Emprise naturelle du procédé (6σ) vs Tolérance (IT = USL − LSL)</span>
            <span className="font-mono text-sky-900">
              {Math.round(((6 * safeSigma) / tolSpan) * 100)} % de la tolérance consommée (Cp = {cp.toFixed(2).replace('.', ',')})
            </span>
          </div>
          <div className="relative h-4 bg-emerald-100 border border-emerald-300 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                6 * safeSigma <= tolSpan * 0.75
                  ? 'bg-emerald-600'
                  : 6 * safeSigma <= tolSpan
                  ? 'bg-amber-500'
                  : 'bg-red-600'
              }`}
              style={{ width: `${Math.min(100, ((6 * safeSigma) / tolSpan) * 100)}%` }}
            />
          </div>
        </div>

        {/* 1σ -> 6σ Reference Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-center">
          {[
            { sig: '±1σ', pct: '68,27 %', dpmo: '317 300', note: 'Cœur de distribution', active: false },
            { sig: '±2σ', pct: '95,45 %', dpmo: '45 500', note: 'Hors zone courante', active: false },
            { sig: '±3σ', pct: '99,73 %', dpmo: '2 700', note: 'Cpk = 1,00 (limite)', active: cpk >= 0.9 && cpk < 1.33 },
            { sig: '±4σ', pct: '99,9937 %', dpmo: '63', note: 'Cpk = 1,33 (industrie)', active: cpk >= 1.33 && cpk < 1.67 },
            { sig: '±5σ', pct: '99,99994 %', dpmo: '0,57', note: 'Cpk = 1,67 (auto)', active: cpk >= 1.67 && cpk < 2.0 },
            { sig: '±6σ*', pct: '99,99966 %*', dpmo: '3,4*', note: 'Cpk = 2,00 (*dérive 1,5σ)', active: cpk >= 2.0 },
          ].map((b) => (
            <div
              key={b.sig}
              className={`p-2 rounded-xl border ${
                b.active
                  ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                  : 'bg-white border-sky-200 text-slate-800'
              }`}
            >
              <p className={`text-sm font-extrabold font-mono ${b.active ? 'text-sky-300' : 'text-sky-900'}`}>
                {b.sig}
              </p>
              <p className="text-[11px] font-mono font-bold tabular-nums">{b.pct}</p>
              <p className={`text-[10px] font-mono ${b.active ? 'text-slate-300' : 'text-slate-500'}`}>
                {b.dpmo} DPMO
              </p>
              <p className={`text-[9.5px] mt-0.5 ${b.active ? 'text-emerald-300 font-bold' : 'text-slate-600'}`}>
                {b.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Cp vs Cpk 5-Scenario Diagnostic Table (faithful to image_d99c62fd) */}
      {!compact && (
        <section className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-[#0B2E4C] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold">
                Tableau Comparatif Cp vs Cpk · Les 5 Scénarios Industriels
              </h3>
              <p className="text-[11px] text-sky-200">
                La ligne correspondant à votre réglage ou à l’étude sélectionnée est automatiquement surlignée.
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-sky-300">
              Actif : Cp {cp.toFixed(2).replace('.', ',')} · Cpk {cpk.toFixed(2).replace('.', ',')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0F172A] text-white text-[11px] uppercase tracking-wide">
                  <th className="py-2.5 px-3">Scénario</th>
                  <th className="py-2.5 px-2 text-center">Cp</th>
                  <th className="py-2.5 px-2 text-center">Cpk</th>
                  <th className="py-2.5 px-3">Ce que ça indique</th>
                  <th className="py-2.5 px-3">Action requise</th>
                  <th className="py-2.5 px-3 text-center">Visuel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {CP_CPK_SCENARIOS.map((sc) => {
                  const isActive = sc.id === activeScenario.id;
                  return (
                    <tr
                      key={sc.id}
                      onClick={() => {
                        setMean(target + sc.demoOffsetNorm * (tolSpan / 2));
                        setSigma(Math.max(tolSpan / 30, sc.demoSigmaNorm * (tolSpan / 2)));
                      }}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-sky-50 ring-2 ring-inset ring-sky-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="p-0 w-44">
                        <div className={`${sc.badgeBg} text-white px-3 py-3 font-extrabold text-xs uppercase flex items-center gap-2`}>
                          {sc.id === 'ideal' ? (
                            <Target className="w-4 h-4 shrink-0" />
                          ) : sc.id === 'high_variation' || sc.id === 'misleading' ? (
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                          ) : (
                            <BarChart3 className="w-4 h-4 shrink-0" />
                          )}
                          <span>{sc.title}</span>
                        </div>
                      </td>
                      <td className={`py-2 px-2 text-center font-mono font-extrabold whitespace-nowrap ${sc.textColor}`}>
                        {sc.cpLabel}
                      </td>
                      <td className={`py-2 px-2 text-center font-mono font-extrabold whitespace-nowrap ${sc.textColor}`}>
                        {sc.cpkLabel}
                      </td>
                      <td className="py-2 px-3 text-slate-800">{sc.interpretation}</td>
                      <td className={`py-2 px-3 font-extrabold ${sc.textColor}`}>{sc.action}</td>
                      <td className="py-1.5 px-2 text-center min-w-[130px]">
                        <MiniBellCurve
                          offsetNorm={sc.demoOffsetNorm}
                          sigmaNorm={sc.demoSigmaNorm}
                          color={sc.curveColor}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Key Takeaways + 3-curve guide + Benchmarks matching bottom of image_d99c62fd */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                <h4 className="font-extrabold text-[#0B2E4C] uppercase text-[11px]">Points clés à retenir</h4>
                <p className="text-slate-700">• <strong>Cp</strong> mesure la capabilité potentielle (dispersion naturelle).</p>
                <p className="text-slate-700">• <strong>Cpk</strong> mesure la performance réelle (inclut le centrage μ).</p>
                <p className="text-slate-700">• Toujours piloter <strong>Cpk</strong>, jamais Cp seul.</p>
                <p className="text-slate-700">• Si <strong>Cp ≠ Cpk</strong> → le procédé est décentré.</p>
              </div>
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10.5px] font-extrabold text-emerald-700">Bon &amp; Centré</p>
                  <p className="text-[10px] font-mono text-slate-500">Cp = Cpk</p>
                  <MiniBellCurve offsetNorm={0} sigmaNorm={0.22} color="#15803D" />
                </div>
                <div>
                  <p className="text-[10.5px] font-extrabold text-amber-700">Bonne dispersion, décentré</p>
                  <p className="text-[10px] font-mono text-slate-500">Cp &gt; Cpk</p>
                  <MiniBellCurve offsetNorm={0.44} sigmaNorm={0.22} color="#D97706" />
                </div>
                <div>
                  <p className="text-[10.5px] font-extrabold text-red-700">Forte dispersion</p>
                  <p className="text-[10px] font-mono text-slate-500">Cp &lt; 1,33</p>
                  <MiniBellCurve offsetNorm={0} sigmaNorm={0.45} color="#DC2626" />
                </div>
              </div>
            </div>

            {/* Benchmarks strip */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 bg-white border border-emerald-200 rounded-xl">
                <p className="text-lg font-extrabold font-mono text-emerald-700">1,33</p>
                <p className="text-[11px] text-slate-600">Minimum acceptable (industrie)</p>
              </div>
              <div className="p-2.5 bg-white border border-sky-200 rounded-xl">
                <p className="text-lg font-extrabold font-mono text-sky-800">1,67</p>
                <p className="text-[11px] text-slate-600">Bon · Référentiel automobile</p>
              </div>
              <div className="p-2.5 bg-white border border-indigo-200 rounded-xl">
                <p className="text-lg font-extrabold font-mono text-indigo-800">2,00</p>
                <p className="text-[11px] text-slate-600">Excellent · Classe mondiale</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Parallel Comparison Table with ALL User Studies */}
      {!compact && (
        <section className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-950">
                Mise en parallèle avec vos études industrielles
              </h3>
              <p className="text-[11px] text-slate-600">
                Cliquez sur « Charger » pour tester chaque étude dans la jauge Cpk &amp; DPMO ci-dessus.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                  <th className="py-2 px-3">Étude</th>
                  <th className="py-2 px-2">Caractéristique / Limites</th>
                  <th className="py-2 px-2 text-center">Cp</th>
                  <th className="py-2 px-2 text-center">Cpk</th>
                  <th className="py-2 px-2 text-center">DPMO</th>
                  <th className="py-2 px-2">Statut / Source</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {STUDY_CAPABILITY_PRESETS.map((st) => {
                  const span = Math.max(0.0001, st.usl - st.lsl);
                  const sCp = span / (6 * st.sigma);
                  const sCpk = Math.min((st.usl - st.mean) / (3 * st.sigma), (st.mean - st.lsl) / (3 * st.sigma));
                  const sDpmo = (st.defects / Math.max(1, st.units * st.oppsPerUnit)) * 1_000_000;
                  const sSc = classifyCpCpkScenario(sCp, sCpk);
                  const active = st.id === selectedStudyId;
                  return (
                    <tr key={st.id} className={active ? 'bg-sky-50/70' : 'hover:bg-slate-50'}>
                      <td className="py-2.5 px-3 font-extrabold text-slate-950 whitespace-nowrap">
                        {st.studyTitle}
                      </td>
                      <td className="py-2.5 px-2 text-slate-700">
                        {st.characteristic}{' '}
                        <span className="font-mono text-[11px] text-slate-500">
                          [{st.lsl} ; {st.usl} {st.unit}]
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-900">
                        {sCp.toFixed(2).replace('.', ',')}
                      </td>
                      <td className={`py-2.5 px-2 text-center font-mono font-extrabold ${sSc.textColor}`}>
                        {sCpk.toFixed(2).replace('.', ',')}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-800">
                        {sDpmo === 0 ? '0' : Math.round(sDpmo).toLocaleString('fr-FR')}
                      </td>
                      <td className="py-2.5 px-2 text-[11px] text-slate-600">{st.statusTag}</td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => loadStudyPreset(st)}
                            className="text-xs font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
                          >
                            Charger
                          </button>
                          {onNavigate && (
                            <button
                              type="button"
                              onClick={() => onNavigate(st.linkedRoute)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              {st.linkedLabel} →
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/* ============================================================================
 * COMBINED VIEW: QualityIndicatorsPanel
 * ============================================================================ */
export function QualityIndicatorsPanel({
  onNavigate,
}: {
  onNavigate?: (route: BuiltinRouteId) => void;
}) {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="border-b border-slate-300 pb-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950">
            1. Diagramme &amp; Loi de Pareto (80/20 · ABC) sur vos études
          </h2>
          <p className="text-xs text-slate-600">
            Sélectionnez un jeu de données issu de vos études (Colliers chauffants, Reçu de buse 2P, Goulotte, gains annuels) ou éditez les lignes pour vos analyses terrain.
          </p>
        </div>
        <ParetoInteractivePanel onNavigate={onNavigate} />
      </section>

      <section className="space-y-3">
        <div className="border-b border-slate-300 pb-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950">
            2. Indicateurs DPMO, Capabilité Cp / Cpk &amp; Mise en parallèle Études
          </h2>
          <p className="text-xs text-slate-600">
            Calculateur complet DPMO + Jauge Cpk + Tableau comparatif des 5 scénarios Cp vs Cpk directement relié à vos études.
          </p>
        </div>
        <DpmoAndCpkPanel onNavigate={onNavigate} />
      </section>

      <section className="space-y-3">
        <div className="border-b border-slate-300 pb-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950">
            3. Plans d’Expériences (Taguchi L4 · L8 · L9) &amp; Tri des Essais
          </h2>
          <p className="text-xs text-slate-600">
            Matrices orthogonales interactives, ratio Signal/Bruit (S/N), audit « quels essais on garde / élimine » (135 → 34 essais) et parallèle avec vos 4 études.
          </p>
        </div>
        <TaguchiDoePanel onNavigate={onNavigate} />
      </section>
    </div>
  );
}

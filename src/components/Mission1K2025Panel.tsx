import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Layers,
  Plus,
  Presentation,
  RotateCcw,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_MISSION1_K2025_STATE,
  DEMO_PARETO_ROWS,
  MISSION1_SOURCE_PDFS,
  computeDecisionMatrixTotals,
  computeMarginMetrics,
  computeParetoSeries,
  loadMission1State,
  saveMission1State,
  type Mission1K2025State,
  type ParetoRow,
} from '../data/mission1K2025Data';
import {
  exportMission1FullDeckPptx,
  exportMission1LightDeckPptx,
  exportMission1OnePagePptx,
} from '../utils/exportMission1Pptx';
import { assetUrl } from '../utils/assetUrl';
import {
  BrainstormingBoard,
  BudgetSobreBoard,
  FiveWhysBoard,
  K2025GanttBoard,
  QqoqccpBoard,
} from './Mission1MethodsSection';

type PanelTab = 'summary' | 'deck' | 'onepage';

const SLIDE_LABELS: Array<{ num: number; short: string }> = [
  { num: 1, short: 'Couverture' },
  { num: 2, short: 'Trame' },
  { num: 3, short: 'Mission' },
  { num: 4, short: 'Analyser' },
  { num: 5, short: 'Décider' },
  { num: 6, short: 'Mise en œuvre' },
  { num: 7, short: 'Résultats' },
  { num: 8, short: 'Recul' },
  { num: 9, short: 'Compétences' },
  { num: 10, short: 'Ann. 1 Coûts' },
  { num: 11, short: 'Ann. 2 Gantt 13s' },
  { num: 12, short: 'Ann. 3 Gantt K2025' },
  { num: 13, short: 'Ann. 4 Brainstorm/5P' },
  { num: 14, short: 'Ann. 5 QQOQCCP/Budget' },
  { num: 15, short: 'Ann. 6 Pareto' },
  { num: 16, short: 'Synthèse Outils' },
];

const LIGHT_SLIDE_LABELS: Array<{ num: number; short: string }> = [
  { num: 1, short: 'Mission' },
  { num: 2, short: 'Analyser' },
  { num: 3, short: 'Décider' },
  { num: 4, short: 'Mise en œuvre' },
  { num: 5, short: 'Outils' },
  { num: 6, short: 'Résultats' },
  { num: 7, short: 'Recul' },
  { num: 8, short: 'Compétences' },
];

function formatEur(val: number): string {
  return `${val.toLocaleString('fr-FR')} €`;
}

function ParetoSvgChart({
  rows,
  isDemoData,
}: {
  rows: Mission1K2025State['pareto']['rows'];
  isDemoData: boolean;
}) {
  const pareto = useMemo(() => computeParetoSeries(rows), [rows]);
  const valid = pareto.sorted.filter((r) => typeof r.count === 'number' && r.count > 0);

  if (!pareto.hasData || valid.length === 0) {
    return (
      <div className="h-52 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/70 flex flex-col items-center justify-center p-4 text-center">
        <BarChart3 className="w-7 h-7 text-amber-600 mb-2" />
        <p className="text-xs font-extrabold text-amber-900">
          À COMPLÉTER — Graphe de Pareto 80/20
        </p>
        <p className="text-[11px] text-amber-800 mt-1 max-w-xs leading-relaxed">
          Saisissez le nombre d’affaires par diamètre dans le tableau ci-contre (extraction 2 à 3 ans) pour générer les barres et la courbe % cumulé.
        </p>
      </div>
    );
  }

  const W = 540;
  const H = 220;
  const padL = 38;
  const padR = 38;
  const padT = 22;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxCount = Math.max(...valid.map((r) => r.count ?? 0), 1);
  const slotW = plotW / valid.length;
  const barW = Math.min(44, Math.max(16, slotW * 0.62));

  const linePoints = valid
    .map((r, i) => {
      const x = padL + i * slotW + slotW / 2;
      const y = padT + plotH * (1 - (r.cumPct ?? 0) / 100);
      return `${x},${y}`;
    })
    .join(' ');

  const y80 = padT + plotH * (1 - 0.8);

  return (
    <div className="space-y-1.5">
      {isDemoData && (
        <div className="px-2.5 py-1 rounded bg-amber-100 border border-amber-400 text-[10px] font-extrabold text-amber-900">
          DONNÉES D’EXEMPLE FICTIVES — À REMPLACER PAR VOS DONNÉES RÉELLES (2–3 ANS)
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto bg-white rounded-lg border border-slate-200">
        {/* Horizontal grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="9" fill="#64748B">
                {Math.round(maxCount * t)}
              </text>
              <text x={W - padR + 5} y={y + 3} textAnchor="start" fontSize="9" fill="#0F5C6E">
                {Math.round(t * 100)}%
              </text>
            </g>
          );
        })}

        {/* 80% threshold */}
        <line
          x1={padL}
          x2={W - padR}
          y1={y80}
          y2={y80}
          stroke="#D95D1E"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text x={W - padR - 4} y={y80 - 4} textAnchor="end" fontSize="8.5" fontWeight="700" fill="#D95D1E">
          Seuil 80%
        </text>

        {/* Bars */}
        {valid.map((r, i) => {
          const val = r.count ?? 0;
          const bh = (val / maxCount) * plotH;
          const x = padL + i * slotW + (slotW - barW) / 2;
          const y = padT + plotH - bh;
          const shortLbl = r.label.length > 13 ? `${r.label.slice(0, 12)}…` : r.label;
          return (
            <g key={r.id}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, bh)}
                rx="3"
                fill={(r.cumPct ?? 0) <= 85 ? '#0F5C6E' : '#94A3B8'}
              />
              <text
                x={x + barW / 2}
                y={y - 4}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#0B192C"
              >
                {val}
              </text>
              <text
                x={x + barW / 2}
                y={H - padB + 12}
                textAnchor="end"
                fontSize="8"
                fill="#334155"
                transform={`rotate(-22 ${x + barW / 2} ${H - padB + 12})`}
              >
                {shortLbl}
              </text>
            </g>
          );
        })}

        {/* Cumulative line */}
        <polyline
          fill="none"
          stroke="#D95D1E"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={linePoints}
        />
        {valid.map((r, i) => {
          const x = padL + i * slotW + slotW / 2;
          const y = padT + plotH * (1 - (r.cumPct ?? 0) / 100);
          return <circle key={`pt-${r.id}`} cx={x} cy={y} r="3.2" fill="#D95D1E" stroke="#FFFFFF" strokeWidth="1" />;
        })}
      </svg>
      <p className="text-[11px] text-slate-600">
        Total saisi : <strong className="text-slate-900">{pareto.total} affaires</strong> ·{' '}
        <strong className="text-[#0F5C6E]">{pareto.countFor80Pct} combinaison(s)</strong> couvrent ≈ 80 % du volume.
      </p>
    </div>
  );
}

function CostStackedBarSvg({ costs }: { costs: Mission1K2025State['costs'] }) {
  const margins = computeMarginMetrics(costs);
  const maxVal = Math.max(margins.modulflowTotal, margins.optimaxTotal, 1000);
  const H = 190;
  const baseLine = 154;
  const plotH = 122;

  const bars = [
    { name: 'Modulflow (6 pts)', purchase: costs.modulflowPurchase, cn: costs.cnToMery, client: costs.meryToClient, total: margins.modulflowTotal },
    { name: 'Optimax (6 pts)', purchase: costs.optimaxPurchase, cn: costs.cnToMery, client: costs.meryToClient, total: margins.optimaxTotal },
  ];

  return (
    <div className="space-y-2">
      <svg viewBox="0 0 360 190" className="w-full h-auto">
        <line x1="28" x2="338" y1={baseLine} y2={baseLine} stroke="#94A3B8" strokeWidth="1.2" />
        {bars.map((b, idx) => {
          const x = idx === 0 ? 74 : 210;
          const w = 78;
          const hPur = (b.purchase / maxVal) * plotH;
          const hCn = (b.cn / maxVal) * plotH;
          const hCli = (b.client / maxVal) * plotH;
          const yPur = baseLine - hPur;
          const yCn = yPur - hCn;
          const yCli = yCn - hCli;

          return (
            <g key={b.name}>
              <rect x={x} y={yPur} width={w} height={Math.max(2, hPur)} fill="#2563EB" />
              <text x={x + w / 2} y={yPur + hPur / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">
                {b.purchase.toLocaleString('fr-FR')}
              </text>

              <rect x={x} y={yCn} width={w} height={Math.max(2, hCn)} fill="#EA580C" />
              <text x={x + w / 2} y={yCn + hCn / 2 + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
                {b.cn.toLocaleString('fr-FR')}
              </text>

              <rect x={x} y={yCli} width={w} height={Math.max(2, hCli)} fill="#94A3B8" />
              <text x={x + w / 2} y={yCli - 5} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0B192C">
                {b.total.toLocaleString('fr-FR')} €
              </text>
              <text x={x + w / 2} y={H - 16} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0B192C">
                {b.name}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold text-slate-700">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" />
          Achat Yudo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-orange-600" />
          Chine → Méry
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-slate-400" />
          Méry → client (PT/IT)
        </span>
      </div>
    </div>
  );
}

function PointPriceBarSvg({ costs }: { costs: Mission1K2025State['costs'] }) {
  const items = [
    { label: '2012', val: costs.price2012, color: '#2563EB' },
    { label: '2024', val: costs.price2024, color: '#EA580C' },
    { label: 'Cible', val: costs.priceTarget, color: '#64748B' },
    { label: 'Idéal', val: costs.priceIdeal, color: '#EAB308' },
  ];
  const maxVal = Math.max(...items.map((i) => i.val), 500);
  const baseLine = 154;
  const plotH = 118;

  return (
    <svg viewBox="0 0 360 190" className="w-full h-auto">
      <line x1="20" x2="340" y1={baseLine} y2={baseLine} stroke="#94A3B8" strokeWidth="1.2" />
      {items.map((it, idx) => {
        const x = 36 + idx * 78;
        const w = 52;
        const h = (it.val / maxVal) * plotH;
        const y = baseLine - h;
        return (
          <g key={it.label}>
            <rect x={x} y={y} width={w} height={Math.max(4, h)} rx="3" fill={it.color} />
            <text x={x + w / 2} y={y - 6} textAnchor="middle" fontSize="10" fontWeight="800" fill="#0B192C">
              {it.val.toLocaleString('fr-FR')} €
            </text>
            <text x={x + w / 2} y={173} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">
              {it.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function IshikawaFishboneSvg({
  ishikawa,
}: {
  ishikawa: Mission1K2025State['ishikawa'];
}) {
  const top = ishikawa.branches.slice(0, 3);
  const bottom = ishikawa.branches.slice(3, 5);
  const effectLines = ishikawa.effect.split('\n');

  return (
    <svg viewBox="0 0 640 250" className="w-full h-auto bg-white rounded-lg border border-slate-200">
      {/* Main spine */}
      <line x1="20" y1="126" x2="508" y2="126" stroke="#0B192C" strokeWidth="3" />
      <polygon points="506,120 518,126 506,132" fill="#0B192C" />

      {/* Effect box */}
      <rect x="520" y="92" width="110" height="68" rx="8" fill="#D95D1E" />
      <text x="575" y="120" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#FFFFFF">
        {effectLines[0] ?? 'Effet'}
      </text>
      {effectLines[1] && (
        <text x="575" y="137" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FEF3C7">
          {effectLines[1]}
        </text>
      )}

      {/* Top 3 bones */}
      {top.map((br, idx) => {
        const bx = 95 + idx * 150;
        const spineX = bx + 54;
        const stroke = br.status === 'confirm' ? '#D97706' : '#0F5C6E';
        const bg = br.status === 'confirm' ? '#FFF4E8' : '#EDF4F6';
        return (
          <g key={br.id}>
            <line x1={bx} y1="68" x2={spineX} y2="126" stroke={stroke} strokeWidth="2" />
            <rect x={bx - 70} y="10" width="142" height="72" rx="6" fill={bg} stroke={stroke} strokeWidth="1.2" />
            <text x={bx - 62} y="25" fontSize="9.5" fontWeight="800" fill={stroke}>
              {br.label} {br.status === 'confirm' ? '•' : ''}
            </text>
            {br.causes.slice(0, 3).map((c, ci) => (
              <text key={ci} x={bx - 62} y={40 + ci * 13} fontSize="8" fill="#1E293B">
                • {c.length > 29 ? `${c.slice(0, 28)}…` : c}
              </text>
            ))}
          </g>
        );
      })}

      {/* Bottom 2 bones */}
      {bottom.map((br, idx) => {
        const bx = 175 + idx * 175;
        const spineX = bx + 54;
        const stroke = br.status === 'confirm' ? '#D97706' : '#0F5C6E';
        const bg = br.status === 'confirm' ? '#FFF4E8' : '#EDF4F6';
        return (
          <g key={br.id}>
            <line x1={bx} y1="184" x2={spineX} y2="126" stroke={stroke} strokeWidth="2" />
            <rect x={bx - 80} y="168" width="166" height="72" rx="6" fill={bg} stroke={stroke} strokeWidth="1.2" />
            <text x={bx - 72} y="183" fontSize="9.5" fontWeight="800" fill={stroke}>
              {br.label} {br.status === 'confirm' ? '•' : ''}
            </text>
            {br.causes.slice(0, 3).map((c, ci) => (
              <text key={ci} x={bx - 72} y={198 + ci * 13} fontSize="8" fill="#1E293B">
                • {c.length > 34 ? `${c.slice(0, 33)}…` : c}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function GanttScheduleBoard({
  planning,
}: {
  planning: Mission1K2025State['planning'];
}) {
  const weeks = Array.from({ length: 14 }, (_, i) => `S${38 + i}`);
  const barColors: Record<'navy' | 'teal' | 'slate' | 'orange', string> = {
    navy: 'bg-[#0B192C]',
    teal: 'bg-[#0F5C6E]',
    slate: 'bg-slate-500',
    orange: 'bg-[#D95D1E]',
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
      <table className="w-full text-[11px] border-collapse min-w-[760px]">
        <thead>
          <tr className="text-white">
            <th className="bg-[#0F5C6E] py-2 px-3 text-left font-bold w-60">
              Étape · dates · durée
            </th>
            {weeks.map((wk) => (
              <th
                key={wk}
                className="bg-[#0B192C] py-2 px-1 text-center font-mono text-[10px] border-l border-slate-700"
              >
                {wk}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {planning.tasks.map((task, idx) => (
            <tr key={task.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
              <td className="py-2 px-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#0B192C]">{task.step}</span>
                  <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap">
                    {task.dates} · {task.durationLabel}
                  </span>
                </div>
              </td>
              <td colSpan={14} className="p-0 relative h-8">
                {/* Week gridlines */}
                <div className="absolute inset-0 grid grid-cols-14 pointer-events-none">
                  {weeks.map((wk) => (
                    <div key={wk} className="border-l border-slate-100 h-full" />
                  ))}
                </div>
                <div
                  className={`absolute top-1.5 bottom-1.5 rounded ${barColors[task.color]} shadow-xs`}
                  style={{
                    left: `${(task.startWeek / 14) * 100}%`,
                    width: `${Math.max(2.5, (task.durationWeeks / 14) * 100)}%`,
                  }}
                  title={`${task.step} (${task.dates} · ${task.durationLabel})`}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
        <span>{planning.refLabel}</span>
        <span className="font-bold text-[#D95D1E]">◆ Jalon Commande 11/10 · ◆ Données 14/10</span>
      </div>
    </div>
  );
}

export function Mission1K2025Panel() {
  const [state, setState] = useState<Mission1K2025State>(loadMission1State);
  const [tab, setTab] = useState<PanelTab>('summary');
  const [editMode, setEditMode] = useState(false);
  const [deckVersion, setDeckVersion] = useState<'light' | 'full'>('light');
  const [slideIndex, setSlideIndex] = useState(1);
  const [exporting, setExporting] = useState<'none' | 'full' | 'light' | 'one'>('none');
  const [pdfModal, setPdfModal] = useState<'none' | 'deck' | 'proposal'>('none');

  useEffect(() => {
    saveMission1State(state);
  }, [state]);

  const margins = useMemo(() => computeMarginMetrics(state.costs), [state.costs]);
  const paretoComputed = useMemo(() => computeParetoSeries(state.pareto.rows), [state.pareto.rows]);
  const matrixTotals = useMemo(
    () => computeDecisionMatrixTotals(state.decider.matrix),
    [state.decider.matrix]
  );

  const handleExportFull = async () => {
    setExporting('full');
    try {
      await exportMission1FullDeckPptx(state);
    } finally {
      setExporting('none');
    }
  };

  const handleExportLight = async () => {
    setExporting('light');
    try {
      await exportMission1LightDeckPptx(state);
    } finally {
      setExporting('none');
    }
  };

  const handleExportOnePage = async () => {
    setExporting('one');
    try {
      await exportMission1OnePagePptx(state);
    } finally {
      setExporting('none');
    }
  };

  const handleReset = () => {
    setState(DEFAULT_MISSION1_K2025_STATE);
  };

  const updateParetoRow = (id: string, patch: Partial<ParetoRow>) => {
    setState((prev) => ({
      ...prev,
      pareto: {
        ...prev.pareto,
        isDemoData: false,
        rows: prev.pareto.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      },
    }));
  };

  const addParetoRow = () => {
    const newId = `p-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      pareto: {
        ...prev.pareto,
        rows: [...prev.pareto.rows, { id: newId, label: 'Cl.1 · Buse Ø...', classe: 'Classe 1', count: null }],
      },
    }));
  };

  const removeParetoRow = (id: string) => {
    setState((prev) => ({
      ...prev,
      pareto: {
        ...prev.pareto,
        rows: prev.pareto.rows.filter((r) => r.id !== id),
      },
    }));
  };

  const loadDemoPareto = () => {
    setState((prev) => ({
      ...prev,
      pareto: {
        ...prev.pareto,
        rows: DEMO_PARETO_ROWS.map((r) => ({ ...r })),
        isDemoData: true,
      },
    }));
  };

  const clearPareto = () => {
    setState((prev) => ({
      ...prev,
      pareto: {
        ...DEFAULT_MISSION1_K2025_STATE.pareto,
        rows: DEFAULT_MISSION1_K2025_STATE.pareto.rows.map((r) => ({ ...r })),
        isDemoData: false,
      },
    }));
  };

  const slideFooter = (num: number, total = 16) => (
    <div className="pt-3 mt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
      <span>{state.meta.footer}</span>
      <span className="font-mono font-bold text-slate-700">{num} / {total}</span>
    </div>
  );

  const slideChrome = (
    eyebrow: string,
    title: string,
    badge: string,
    badgeDesc: string,
    num: number,
    content: React.ReactNode,
    total = 16
  ) => (
    <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5 sm:p-6 min-h-[470px] flex flex-col justify-between">
      <div className="space-y-4">
        <div className="border-b border-slate-200 pb-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D95D1E]">
            {eyebrow}
          </p>
          <h4 className="text-lg sm:text-xl font-extrabold text-[#0B192C] mt-0.5 font-serif">
            {title}
          </h4>
        </div>

        <div className="rounded-xl bg-[#EDF4F6] border border-slate-200/80 p-4 space-y-4">
          {badge && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-4 py-1.5 rounded-full bg-[#0F5C6E] text-white text-[11px] font-extrabold uppercase tracking-wide shrink-0">
                {badge}
              </span>
              <span className="text-xs font-medium text-[#0B192C]">{badgeDesc}</span>
            </div>
          )}
          {content}
        </div>
      </div>
      {slideFooter(num, total)}
    </div>
  );

  return (
    <section
      id="mission1-k2025-workspace"
      className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Top Toolbar */}
      <div className="bg-[#0B192C] text-white px-5 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold text-amber-400">
            DOSSIER COMPLET · MISSION 1 · NOUVELLE GAMME &amp; SALON K2025
          </p>
          <h3 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
            Présentation modifiable (1 page / étape) &amp; Zone Synthèse 1 Page PPT (Pareto, 5M, 8D)
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Toutes vos modifications sont sauvegardées localement dans le navigateur. Les zones orange signalent les chiffres restant à compléter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              editMode
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-600'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editMode ? 'Édition activée' : 'Mode Édition'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportOnePage}
            disabled={exporting !== 'none'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#D95D1E] hover:bg-orange-600 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting === 'one' ? 'Export…' : '1 Page PPT (.pptx)'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportLight}
            disabled={exporting !== 'none'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{exporting === 'light' ? 'Export…' : 'Light 8 slides (.pptx)'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportFull}
            disabled={exporting !== 'none'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#0F766E] hover:bg-teal-600 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{exporting === 'full' ? 'Export…' : 'Complet 16 slides (.pptx)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPdfModal('deck')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF Sources</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Réinitialiser les valeurs par défaut"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="bg-slate-100 border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'summary', label: 'Résumé K2025 & Coûts / Flux', icon: FileSpreadsheet },
              { id: 'deck', label: 'Présentation (Light 8 / Complète 16)', icon: Presentation },
              { id: 'onepage', label: 'Méthodes & Outils (Concordance complète)', icon: Layers },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0B192C] text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {editMode && (
          <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded border border-amber-300">
            Modifications enregistrées automatiquement
          </span>
        )}
      </div>

      {/* BODY */}
      <div className="p-5 sm:p-6 bg-slate-50/70 space-y-6">
        {/* TAB 1: RÉSUMÉ K2025 */}
        {tab === 'summary' && (
          <div className="space-y-6">
            {/* 6 Criteria Synthesis */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(
                [
                  { key: 'problematique', title: 'Problématique réelle et complexe' },
                  { key: 'responsabilite', title: 'Responsabilité personnelle' },
                  { key: 'demarche', title: 'Démarche d’analyse et décision' },
                  { key: 'competences', title: 'Compétences GI mobilisées' },
                  { key: 'resultats', title: 'Résultats mesurables' },
                  { key: 'recul', title: 'Capacité de recul' },
                ] as const
              ).map((c) => (
                <div
                  key={c.key}
                  className="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5 shadow-xs"
                >
                  <p className="text-xs font-extrabold text-[#0F5C6E]">{c.title}</p>
                  {editMode ? (
                    <textarea
                      value={state.sixCriteria[c.key]}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          sixCriteria: { ...prev.sixCriteria, [c.key]: e.target.value },
                        }))
                      }
                      rows={3}
                      className="w-full text-xs border border-amber-400 rounded-md p-2 bg-amber-50/40 text-slate-900"
                    />
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed">{state.sixCriteria[c.key]}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Cost Charts & Margin Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 bg-white rounded-xl border border-slate-300 p-4 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold text-[#0B192C]">
                    Coût achat + transport par système ({state.costs.pointsPerSystem} points, €)
                  </h4>
                  <span className="text-[11px] font-bold text-[#D95D1E]">
                    Transport : {margins.modulflowTransportPct}–{margins.optimaxTransportPct}% du coût
                  </span>
                </div>
                <CostStackedBarSvg costs={state.costs} />
                {editMode && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-[11px]">
                    <label className="space-y-0.5">
                      <span className="text-slate-600 font-semibold">Modulflow €</span>
                      <input
                        type="number"
                        value={state.costs.modulflowPurchase}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            costs: { ...prev.costs, modulflowPurchase: Number(e.target.value) || 0 },
                          }))
                        }
                        className="w-full px-2 py-1 border border-amber-400 rounded font-mono"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-slate-600 font-semibold">Optimax €</span>
                      <input
                        type="number"
                        value={state.costs.optimaxPurchase}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            costs: { ...prev.costs, optimaxPurchase: Number(e.target.value) || 0 },
                          }))
                        }
                        className="w-full px-2 py-1 border border-amber-400 rounded font-mono"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-slate-600 font-semibold">CN → Méry €</span>
                      <input
                        type="number"
                        value={state.costs.cnToMery}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            costs: { ...prev.costs, cnToMery: Number(e.target.value) || 0 },
                          }))
                        }
                        className="w-full px-2 py-1 border border-amber-400 rounded font-mono"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-slate-600 font-semibold">Méry → client €</span>
                      <input
                        type="number"
                        value={state.costs.meryToClient}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            costs: { ...prev.costs, meryToClient: Number(e.target.value) || 0 },
                          }))
                        }
                        className="w-full px-2 py-1 border border-amber-400 rounded font-mono"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 bg-white rounded-xl border border-slate-300 p-4 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold text-[#0B192C]">
                    Évolution du prix du point d’injection (€)
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Cible −18 % à −32 % vs 2024
                  </span>
                </div>
                <PointPriceBarSvg costs={state.costs} />
                {editMode && (
                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-[11px]">
                    {(
                      [
                        { k: 'price2012', l: '2012 €' },
                        { k: 'price2024', l: '2024 €' },
                        { k: 'priceTarget', l: 'Cible €' },
                        { k: 'priceIdeal', l: 'Idéal €' },
                      ] as const
                    ).map((f) => (
                      <label key={f.k} className="space-y-0.5">
                        <span className="text-slate-600 font-semibold">{f.l}</span>
                        <input
                          type="number"
                          value={state.costs[f.k]}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              costs: { ...prev.costs, [f.k]: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-full px-2 py-1 border border-amber-400 rounded font-mono"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Margin Table + Logistics Direct PT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-300 overflow-hidden shadow-xs">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0F5C6E] text-white">
                      <th className="py-2.5 px-3 font-bold">Marge sur achat + transport</th>
                      {margins.columns.map((c) => (
                        <th key={c.pricePerPt} className="py-2.5 px-3 text-center font-mono font-bold">
                          {c.pricePerPt.toLocaleString('fr-FR')} €/pt
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0B192C]">
                        Vente {state.costs.pointsPerSystem} points
                      </td>
                      {margins.columns.map((c) => (
                        <td key={`s-${c.pricePerPt}`} className="py-2.5 px-3 text-center font-mono font-semibold text-slate-900">
                          {formatEur(c.sale6Pts)}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-slate-50/60">
                      <td className="py-2.5 px-3 font-bold text-[#0B192C]">
                        Modulflow (coût {formatEur(margins.modulflowTotal)})
                      </td>
                      {margins.columns.map((c) => (
                        <td
                          key={`m-${c.pricePerPt}`}
                          className={`py-2.5 px-3 text-center font-mono font-bold ${
                            c.modulflowMarginPct < 15 ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {formatEur(c.modulflowMargin)} ({c.modulflowMarginPct} %)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-[#0B192C]">
                        Optimax (coût {formatEur(margins.optimaxTotal)})
                      </td>
                      {margins.columns.map((c) => (
                        <td
                          key={`o-${c.pricePerPt}`}
                          className={`py-2.5 px-3 text-center font-mono font-bold ${
                            c.optimaxMarginPct < 25 ? 'text-amber-700' : 'text-emerald-800'
                          }`}
                        >
                          {formatEur(c.optimaxMargin)} ({c.optimaxMarginPct} %)
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <p className="px-3 py-2.5 text-[11px] text-slate-600 bg-slate-50 border-t border-slate-200 leading-relaxed">
                  {state.costs.analysisNote}
                </p>
              </div>

              {/* Flux logistique */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-300 p-4 space-y-3 shadow-xs">
                <h4 className="text-xs font-extrabold text-[#0B192C] flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#D95D1E]" />
                  <span>Flux logistique &amp; gain délai (critère n° 1)</span>
                </h4>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1 text-xs">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Avant (transit Méry)</p>
                  <p className="font-bold text-slate-900">
                    Chine (Suzhou) → Méry ({formatEur(state.costs.cnToMery)}) → Portugal ({state.costs.ptSharePct} %) / Italie ({state.costs.itSharePct} %) ({formatEur(state.costs.meryToClient)})
                  </p>
                </div>

                <div className="rounded-lg bg-emerald-50 border border-emerald-300 p-3 space-y-1 text-xs">
                  <p className="text-[10px] font-bold uppercase text-emerald-800">
                    Mis en place (envoi direct)
                  </p>
                  <p className="font-extrabold text-emerald-950">
                    Chine → Portugal direct · même coût · −{state.costs.directGainDays} gagnés
                  </p>
                  <p className="text-[11px] text-emerald-900 leading-snug">
                    Sur un délai type de <strong>≈ 13 semaines</strong> (repère courant : étude 2 sem., lancement/achats/appro 1,5 sem.).
                  </p>
                </div>
              </div>
            </div>

            {/* Governance + Methods Checklist */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-300 p-4 space-y-3 shadow-xs">
                <h4 className="text-xs font-extrabold text-[#0B192C] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#0F5C6E]" />
                  <span>Gouvernance &amp; Acteurs K2025</span>
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="rounded-lg bg-[#0B192C] text-white px-3 py-2 text-center font-bold">
                    {state.mission.org.boss} — <span className="text-sky-300 font-normal">{state.mission.org.bossSub}</span>
                  </div>
                  <div className="text-center text-[10px] text-slate-500 font-semibold">
                    ▲ présentation des choix · ▼ coordination
                  </div>
                  <div className="rounded-lg bg-[#D95D1E] text-white px-3 py-2 text-center font-bold">
                    {state.mission.org.lead} — <span className="text-orange-100 font-normal">{state.mission.org.leadSub}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-slate-800">
                      {state.mission.org.china}
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-slate-800">
                      {state.mission.org.france}
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-slate-800">
                      {state.mission.org.factory}
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-slate-800">
                      {state.mission.org.korea}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-300 overflow-hidden shadow-xs">
                <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#0B192C]">
                    Méthodes utilisées / à confirmer (cf. Proposition 1)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setTab('onepage')}
                    className="text-[11px] font-bold text-[#0F5C6E] hover:underline cursor-pointer"
                  >
                    Ouvrir la chaîne complète des méthodes →
                  </button>
                </div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0B192C] text-white text-[11px]">
                      <th className="py-2 px-3">Méthode</th>
                      <th className="py-2 px-3 w-28">Statut</th>
                      <th className="py-2 px-3">Preuve</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {state.methodsChecklist.map((m) => (
                      <tr key={m.id} className="bg-white">
                        <td className="py-2 px-3 font-semibold text-slate-900">{m.method}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`text-[11px] font-extrabold ${
                              m.used === 'Oui' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {m.used}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-[11px] text-slate-600">{m.proof}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRÉSENTATION (VERSION LIGHT 8 SLIDES / VERSION COMPLÈTE 16 SLIDES) */}
        {tab === 'deck' && (
          <div className="space-y-4">
            {/* Version Switcher: Light Jury (8) vs Complète (16) */}
            <div className="bg-white border border-slate-300 rounded-xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
                <button
                  type="button"
                  onClick={() => {
                    setDeckVersion('light');
                    setSlideIndex(1);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    deckVersion === 'light'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Version Light Jury (8 slides)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeckVersion('full');
                    setSlideIndex(3);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    deckVersion === 'full'
                      ? 'bg-[#0F5C6E] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Version Complète (16 slides)
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 text-[11px] text-slate-600">
                <span>
                  {deckVersion === 'light'
                    ? 'Format compact VAE : 1 slide / étape + 1 slide Outils dédiée (idéal pour 8 missions).'
                    : 'Format archive détaillée : couverture, trame, 7 étapes et 7 annexes complètes.'}
                </span>
                <button
                  type="button"
                  onClick={deckVersion === 'light' ? handleExportLight : handleExportFull}
                  disabled={exporting !== 'none'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-white cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                    deckVersion === 'light'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-[#0F766E] hover:bg-teal-600'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {deckVersion === 'light'
                      ? exporting === 'light'
                        ? 'Export…'
                        : 'Exporter Light (.pptx)'
                      : exporting === 'full'
                        ? 'Export…'
                        : 'Exporter Complète (.pptx)'}
                  </span>
                </button>
              </div>
            </div>

            {/* Slide Navigation Pills */}
            {(() => {
              const labels = deckVersion === 'light' ? LIGHT_SLIDE_LABELS : SLIDE_LABELS;
              const total = labels.length;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-300 rounded-xl p-2.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {labels.map((s) => (
                      <button
                        key={`${deckVersion}-${s.num}`}
                        type="button"
                        onClick={() => setSlideIndex(s.num)}
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          slideIndex === s.num
                            ? deckVersion === 'light'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#0F5C6E] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {s.num}. {s.short}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => (i > 1 ? i - 1 : total))}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                      aria-label="Slide précédente"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono font-bold text-slate-700 px-1">
                      {slideIndex}/{total}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => (i < total ? i + 1 : 1))}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                      aria-label="Slide suivante"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* VERSION LIGHT JURY (8 SLIDES) */}
            {deckVersion === 'light' && slideIndex === 1 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'MISSION',
                'Contexte, objectif chiffré, délai, contraintes, rôle & gouvernance',
                1,
                <div className="space-y-3">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-2 px-3 text-left w-32">Rubrique</th>
                            <th className="py-2 px-3 text-left">Synthèse</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.mission.rows.map((row) => (
                            <tr key={row.id}>
                              <td className="py-1.5 px-3 font-bold text-[#0B192C] bg-slate-50/70">
                                {row.label}
                              </td>
                              <td className="py-1.5 px-3 text-slate-800">{row.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="lg:col-span-4 space-y-2 text-center">
                      <div className="rounded-lg bg-[#0B192C] text-white px-3 py-2">
                        <p className="text-[11px] font-extrabold">{state.mission.org.boss}</p>
                        <p className="text-[10px] text-slate-300">{state.mission.org.bossSub}</p>
                      </div>
                      <p className="text-[10px] text-slate-600 font-semibold">▲ choix · ▼ coordination</p>
                      <div className="rounded-lg bg-[#D95D1E] text-white px-3 py-2">
                        <p className="text-[11px] font-extrabold">{state.mission.org.lead}</p>
                        <p className="text-[10px] text-amber-100">{state.mission.org.leadSub}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-700">
                        <div className="bg-white rounded border border-slate-200 p-1.5">{state.mission.org.china}</div>
                        <div className="bg-white rounded border border-slate-200 p-1.5">{state.mission.org.france}</div>
                        <div className="bg-white rounded border border-slate-200 p-1.5">{state.mission.org.factory}</div>
                        <div className="bg-white rounded border border-slate-200 p-1.5">{state.mission.org.korea}</div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                    <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-slate-800">
                      <span className="font-extrabold text-[#0F5C6E]">Budget sobre : </span>
                      {state.budget.principle}
                    </div>
                    <div className="rounded-lg bg-[#FFF4E8] border border-dashed border-[#D95D1E] px-3 py-2 text-[#9A3412] font-semibold">
                      {state.mission.todoBudgetVolume}
                    </div>
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 2 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'ANALYSER',
                'Existant technique, structure de coût, délai & causes racines (5 Pourquoi)',
                2,
                <div className="space-y-3">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-7 space-y-3">
                      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                        <table className="w-full text-[11px]">
                          <thead>
                            <tr className="bg-[#0F5C6E] text-white">
                              <th className="py-1.5 px-2.5 text-left">Classe</th>
                              <th className="py-1.5 px-2.5 text-left">Buses (avant)</th>
                              <th className="py-1.5 px-2.5 text-left">Dist. (avant)</th>
                              <th className="py-1.5 px-2.5 text-left">Cible</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {state.analyser.diameterClasses.map((row) => (
                              <tr key={row.id}>
                                <td className="py-1.5 px-2.5 font-bold text-[#0B192C]">{row.classe}</td>
                                <td className="py-1.5 px-2.5 text-slate-700">{row.busesBefore}</td>
                                <td className="py-1.5 px-2.5 text-slate-700">{row.manifoldsBefore}</td>
                                <td className={`py-1.5 px-2.5 font-semibold ${row.isPending ? 'text-[#D95D1E]' : 'text-slate-900'}`}>
                                  {row.target}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Épaisseur dist. : <strong className="text-[#0F5C6E]">Runipsys {state.analyser.runipsysThickness}</strong> vs{' '}
                          <strong>Concurrents {state.analyser.competitorsThickness}</strong>
                        </span>
                        <span className="text-slate-600">{state.analyser.thicknessConsequence}</span>
                      </div>
                    </div>
                    <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-2.5">
                      <p className="text-[11px] font-extrabold text-[#0B192C] text-center mb-1">
                        Coût 6 pts (€) · Transport {margins.modulflowTransportPct}–{margins.optimaxTransportPct} %
                      </p>
                      <CostStackedBarSvg costs={state.costs} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                    {state.fiveWhys.chains.slice(0, 3).map((ch) => (
                      <div key={ch.id} className="rounded-lg bg-white border border-slate-200 p-2.5">
                        <p className="font-extrabold text-[#0F5C6E]">{ch.title}</p>
                        <p className="text-slate-600 mt-0.5 line-clamp-2">
                          <span className="font-bold text-slate-800">Cause racine : </span>
                          {ch.rootCause}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 3 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'DÉCIDER',
                'Arbitrages retenus & matrice pondérée /5 (présentés à Jin)',
                3,
                <div className="space-y-3">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-[11px]">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-1.5 px-2.5 text-left">Élément</th>
                            <th className="py-1.5 px-2.5 text-left">Décision</th>
                            <th className="py-1.5 px-2.5 text-left">Raison</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.decider.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="py-1.5 px-2.5 font-bold text-[#0B192C]">{r.element}</td>
                              <td className="py-1.5 px-2.5 font-semibold text-[#0F5C6E]">{r.decision}</td>
                              <td className="py-1.5 px-2.5 text-slate-700">{r.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-[11px]">
                        <thead>
                          <tr className="bg-[#0B192C] text-white">
                            <th className="py-1.5 px-2 text-left">Critère (poids)</th>
                            <th className="py-1.5 px-1.5 text-center">Yudo</th>
                            <th className="py-1.5 px-1.5 text-center bg-[#0F5C6E]">Hybride</th>
                            <th className="py-1.5 px-1.5 text-center">Sans pl.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.decider.matrix.map((m) => (
                            <tr key={m.id}>
                              <td className="py-1.5 px-2 font-semibold text-slate-800">
                                {m.criterion} <span className="text-slate-400 font-mono">({m.weight}%)</span>
                              </td>
                              <td className="py-1.5 px-1.5 text-center font-mono">{m.standardYudo}</td>
                              <td className="py-1.5 px-1.5 text-center font-mono font-bold text-[#0F5C6E] bg-teal-50/60">
                                {m.hybridRetained}
                              </td>
                              <td className="py-1.5 px-1.5 text-center font-mono">{m.modulflowNoPlate}</td>
                            </tr>
                          ))}
                          <tr className="bg-slate-100 font-extrabold">
                            <td className="py-1.5 px-2 text-[#0B192C]">Total pondéré /5</td>
                            <td className="py-1.5 px-1.5 text-center font-mono">{matrixTotals.standardYudo.toFixed(2)}</td>
                            <td className="py-1.5 px-1.5 text-center font-mono text-[#0F5C6E] bg-teal-50">
                              {matrixTotals.hybridRetained.toFixed(2)}
                            </td>
                            <td className="py-1.5 px-1.5 text-center font-mono">{matrixTotals.modulflowNoPlate.toFixed(2)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#FFF4E8] border border-dashed border-[#D95D1E] px-3 py-2 text-[11px] font-semibold text-[#9A3412]">
                    Date de validation : {state.decider.decisionDate} · {state.decider.todoNote}
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 4 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'MISE EN ŒUVRE',
                'Rétroplanning K2025 (Mai → Oct. 2025), pilotage QQOQCCP & budget sobre',
                4,
                <div className="space-y-3">
                  <K2025GanttBoard k2025Gantt={state.k2025Gantt} />
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-[11px]">
                    <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-[10px]">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-1 px-2 text-left">QQOQCCP</th>
                            <th className="py-1 px-2 text-left">Pièces &amp; montage</th>
                            <th className="py-1 px-2 text-left">Marketing / Docs</th>
                            <th className="py-1 px-2 text-left">Goodies / Stand</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.qqoqccp.rows.slice(0, 4).map((r) => (
                            <tr key={r.id}>
                              <td className="py-1 px-2 font-extrabold text-[#0B192C] whitespace-nowrap">{r.label}</td>
                              <td className="py-1 px-2 text-slate-700">{r.partsAndBuild}</td>
                              <td className="py-1 px-2 text-slate-700">{r.marketingAndDocs}</td>
                              <td className="py-1 px-2 text-slate-700">{r.goodiesAndStand}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-2.5 space-y-1.5">
                      <p className="font-extrabold text-[#0B192C]">Synthèse Budget sobre</p>
                      <p className="text-slate-600">{state.budget.principle}</p>
                      <div className="space-y-1 pt-1">
                        {state.budget.rows.slice(0, 4).map((b) => (
                          <div key={b.id} className="flex items-center justify-between gap-2 text-[10px] border-b border-slate-100 pb-0.5">
                            <span className="font-medium text-slate-800 truncate">{b.item}</span>
                            <span className={`font-mono font-bold whitespace-nowrap ${b.isPending ? 'text-[#D95D1E]' : 'text-[#0F5C6E]'}`}>
                              {b.amountEur}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 5 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                'Enchaînement méthodologique & boîte à outils (Slide dédiée)',
                'OUTILS',
                'Chaîne logique 1 → 7 : Brainstorming, 5 Pourquoi / 5M, Pareto, Matrice, QQOQCCP, Gantt, 8D',
                5,
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 text-[10px]">
                    {[
                      { n: '1', t: 'Brainstorming', s: 'Ouvrir pistes' },
                      { n: '2', t: '5 Pourquoi / 5M', s: 'Causes racines' },
                      { n: '3', t: 'Pareto 80/20', s: 'Trier les Ø' },
                      { n: '4', t: 'Matrice /5', s: 'Arbitrer (Jin)' },
                      { n: '5', t: 'QQOQCCP', s: 'Organiser' },
                      { n: '6', t: 'Budget & Gantt', s: 'Mai → Oct.' },
                      { n: '7', t: '8D (D0→D8)', s: 'Capitaliser' },
                    ].map((st) => (
                      <div key={st.n} className="rounded-lg bg-[#0B192C] text-white p-2 text-center">
                        <p className="font-mono text-amber-400 font-bold text-[9px]">Étape {st.n}</p>
                        <p className="font-extrabold leading-tight">{st.t}</p>
                        <p className="text-[9px] text-slate-300 mt-0.5">{st.s}</p>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                    <div className="lg:col-span-6 bg-white rounded-lg border border-slate-200 p-2.5">
                      <p className="text-[11px] font-extrabold text-[#0B192C] mb-1">
                        Pareto 80/20 des diamètres {state.pareto.isDemoData ? '(Exemple)' : '(À compléter)'}
                      </p>
                      <ParetoSvgChart rows={state.pareto.rows} isDemoData={state.pareto.isDemoData} />
                    </div>
                    <div className="lg:col-span-6 bg-white rounded-lg border border-slate-200 p-2.5">
                      <p className="text-[11px] font-extrabold text-[#0B192C] mb-1">
                        Ishikawa (5M) de la complexité &amp; du prix
                      </p>
                      <IshikawaFishboneSvg ishikawa={state.ishikawa} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[10px]">
                    <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                      <p className="font-extrabold text-[#0F5C6E] mb-1">Brainstorming ({state.brainstorming.items.length} pistes)</p>
                      <ul className="space-y-0.5 text-slate-700 list-disc list-inside">
                        {state.brainstorming.items.slice(0, 3).map((b) => (
                          <li key={b.id}>
                            <strong className="text-slate-900">{b.status} :</strong> {b.idea}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                      <p className="font-extrabold text-[#0F5C6E] mb-1">8D — {state.eightD.problemTitle}</p>
                      <ul className="space-y-0.5 text-slate-700 list-disc list-inside">
                        {state.eightD.steps.filter((s) => ['D2', 'D4', 'D6', 'D8'].includes(s.code)).map((s) => (
                          <li key={s.code}>
                            <strong className="text-slate-900">{s.code} ({s.title}) :</strong> {s.content}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 6 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'RÉSULTATS',
                'Avant / après, évolution du prix du point, preuves & retour stand K2025',
                6,
                <div className="space-y-3">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-[11px]">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-1.5 px-2.5 text-left">Indicateur</th>
                            <th className="py-1.5 px-2.5 text-left">Avant</th>
                            <th className="py-1.5 px-2.5 text-left">Résultat</th>
                            <th className="py-1.5 px-2.5 text-left">Preuve</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.resultats.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="py-1.5 px-2.5 font-bold text-[#0B192C]">{r.indicator}</td>
                              <td className="py-1.5 px-2.5 text-slate-600">{r.before}</td>
                              <td className={`py-1.5 px-2.5 font-semibold ${r.isPending ? 'text-[#D95D1E]' : 'text-emerald-700'}`}>
                                {r.result}
                              </td>
                              <td className="py-1.5 px-2.5 text-slate-600">{r.proof}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="lg:col-span-4 bg-white rounded-lg border border-slate-200 p-2.5">
                      <p className="text-[11px] font-extrabold text-[#0B192C] text-center mb-1">
                        Prix du point d’injection (€)
                      </p>
                      <PointPriceBarSvg costs={state.costs} />
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs text-slate-800">
                    <span className="font-extrabold text-[#0F5C6E]">Retour stand &amp; suite : </span>
                    {state.resultats.standFeedback}
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 7 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'RECUL',
                'Réussites, limites, enseignements & ce que je ferais aujourd’hui',
                7,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-white border border-emerald-200 overflow-hidden">
                      <div className="bg-[#0F5C6E] text-white px-3 py-2 text-xs font-extrabold">Réussites</div>
                      <p className="p-3 text-xs text-slate-800 leading-relaxed">{state.recul.successes}</p>
                    </div>
                    <div className="rounded-xl bg-white border border-amber-200 overflow-hidden">
                      <div className="bg-amber-700 text-white px-3 py-2 text-xs font-extrabold">Limites</div>
                      <p className="p-3 text-xs text-slate-800 leading-relaxed">{state.recul.limits}</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-300 overflow-hidden">
                      <div className="bg-[#0B192C] text-white px-3 py-2 text-xs font-extrabold">Ce que je ferais aujourd’hui</div>
                      <p className="p-3 text-xs text-slate-800 leading-relaxed">{state.recul.todayUpgrade}</p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B192C] text-white p-4 text-center">
                    <p className="text-sm font-serif italic text-amber-100">« {state.recul.keyQuote} »</p>
                  </div>
                </div>,
                8
              )}

            {deckVersion === 'light' && slideIndex === 8 &&
              slideChrome(
                `LIGHT · ${state.meta.missionEyebrow}`,
                state.meta.missionTitle,
                'COMPÉTENCES',
                'Alignement avec le référentiel Ingénieur Génie Industriel UTT · RNCP37743',
                8,
                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#0F5C6E] text-white">
                        <th className="py-2 px-3 text-left w-48">Bloc RNCP37743</th>
                        <th className="py-2 px-3 text-left">Ce que j’ai fait</th>
                        <th className="py-2 px-3 text-left w-44">Preuve associée</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {state.competences.rows.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 px-3 font-extrabold text-[#0B192C]">{row.block}</td>
                          <td className="py-2 px-3 text-slate-800">{row.action}</td>
                          <td className="py-2 px-3 font-semibold text-[#0F5C6E]">{row.proof}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>,
                8
              )}

            {/* VERSION COMPLÈTE (16 SLIDES — CONSERVÉE INTÉGRALEMENT) */}
            {deckVersion === 'full' && (
            <>
            {/* Active Slide */}
            {slideIndex === 1 && (
              <div className="rounded-xl bg-[#0B192C] text-white p-8 sm:p-12 min-h-[440px] flex flex-col justify-between border border-slate-800 shadow-sm">
                <p className="text-xs font-bold text-amber-400 tracking-wider">
                  {state.meta.coverEyebrow}
                </p>
                <div className="space-y-4 my-8 max-w-3xl">
                  <h4 className="text-3xl sm:text-4xl font-extrabold font-serif leading-tight">
                    {state.meta.coverTitle}
                  </h4>
                  <p className="text-sm sm:text-base italic text-slate-300">
                    {state.meta.coverSubtitle}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xl font-extrabold font-serif">{state.meta.candidate}</p>
                  <p className="text-xs text-slate-300">{state.meta.candidateRole}</p>
                  <p className="text-sm text-slate-400 pt-2">{state.meta.mentor}</p>
                </div>
              </div>
            )}

            {slideIndex === 2 &&
              slideChrome(
                'MISSION n° · Intitulé · Période',
                'Nom de la mission — 1 page par étape',
                '',
                '',
                2,
                <div className="space-y-2.5">
                  {[
                    ['MISSION', 'Contexte, demande, objectif chiffré, délai, contraintes, mon rôle'],
                    ['ANALYSER', 'Existant, données de référence, causes, risques'],
                    ['DÉCIDER', 'Solutions envisagées, critères de choix, comparaison, solution retenue, justification'],
                    ['MISE EN ŒUVRE', 'Plan d’actions, acteurs, jalons, essais, aléas, actions correctives'],
                    ['RÉSULTATS', 'Avant / après, objectif atteint ou écart, gains, indicateurs, preuves'],
                    ['RECUL', 'Réussites, limites, enseignements, améliorations'],
                    ['COMPÉTENCES', 'Lien avec les blocs du référentiel RNCP37743'],
                  ].map(([label, desc]) => (
                    <div
                      key={label}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-lg bg-white border border-slate-200 px-3 py-2.5"
                    >
                      <span className="w-36 text-center px-3 py-1 rounded-full bg-[#0F5C6E] text-white text-[10px] font-extrabold shrink-0">
                        {label}
                      </span>
                      <span className="text-xs text-slate-800">{desc}</span>
                    </div>
                  ))}
                </div>
              )}

            {slideIndex === 3 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'MISSION',
                'Contexte, demande, objectif chiffré, délai, contraintes, mon rôle',
                3,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-7 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-2 px-3 text-left w-32">Rubrique</th>
                            <th className="py-2 px-3 text-left">Contenu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.mission.rows.map((r, idx) => (
                            <tr key={r.id}>
                              <td className="py-2 px-3 font-bold text-[#0B192C] align-top">{r.label}</td>
                              <td className="py-2 px-3 text-slate-700">
                                {editMode ? (
                                  <textarea
                                    rows={2}
                                    value={r.value}
                                    onChange={(e) => {
                                      const rows = [...state.mission.rows];
                                      rows[idx] = { ...r, value: e.target.value };
                                      setState((prev) => ({ ...prev, mission: { ...prev.mission, rows } }));
                                    }}
                                    className="w-full text-xs border border-amber-400 rounded p-1.5 bg-amber-50/40"
                                  />
                                ) : (
                                  r.value
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="lg:col-span-5 space-y-2.5">
                      <div className="rounded-lg bg-[#0B192C] text-white p-3 text-center text-xs font-bold">
                        {state.mission.org.boss} · <span className="font-normal text-sky-300">{state.mission.org.bossSub}</span>
                      </div>
                      <p className="text-center text-[10px] text-slate-600 font-semibold">
                        ▲ présentation des choix &nbsp;&nbsp; ▼ coordination
                      </p>
                      <div className="rounded-lg bg-[#D95D1E] text-white p-3 text-center text-xs font-bold">
                        {state.mission.org.lead} · <span className="font-normal text-orange-100">{state.mission.org.leadSub}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-center">{state.mission.org.china}</div>
                        <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-center">{state.mission.org.france}</div>
                        <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-center">{state.mission.org.factory}</div>
                        <div className="rounded-lg bg-white border border-slate-200 p-2.5 text-center">{state.mission.org.korea}</div>
                      </div>
                    </div>
                  </div>

                  {/* Orange À COMPLÉTER editable box */}
                  <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-xs text-amber-900 space-y-2">
                    <p className="font-bold">{state.mission.todoBudgetVolume}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Budget projet (€) — à compléter"
                        value={state.mission.budgetEur}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            mission: { ...prev.mission, budgetEur: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded bg-white border border-amber-400 text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Volume systèmes / an"
                        value={state.mission.annualSystems}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            mission: { ...prev.mission, annualSystems: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded bg-white border border-amber-400 text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Volume points / an"
                        value={state.mission.annualPoints}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            mission: { ...prev.mission, annualPoints: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded bg-white border border-amber-400 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

            {slideIndex === 4 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'ANALYSER',
                'Existant, données de référence, causes, risques',
                4,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-8 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-2 px-3 text-left">Classe</th>
                            <th className="py-2 px-3 text-left">Buses (avant)</th>
                            <th className="py-2 px-3 text-left">Distributeurs (avant)</th>
                            <th className="py-2 px-3 text-left">Cible</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {state.analyser.diameterClasses.map((d, idx) => (
                            <tr key={d.id}>
                              <td className="py-2 px-3 font-bold text-[#0B192C]">{d.classe}</td>
                              <td className="py-2 px-3 text-slate-700">{d.busesBefore}</td>
                              <td className="py-2 px-3 text-slate-700">{d.manifoldsBefore}</td>
                              <td className="py-2 px-3">
                                {editMode ? (
                                  <input
                                    type="text"
                                    value={d.target}
                                    onChange={(e) => {
                                      const diameterClasses = [...state.analyser.diameterClasses];
                                      diameterClasses[idx] = { ...d, target: e.target.value, isPending: false };
                                      setState((prev) => ({
                                        ...prev,
                                        analyser: { ...prev.analyser, diameterClasses },
                                      }));
                                    }}
                                    className="w-full px-2 py-1 border border-amber-400 rounded text-xs"
                                  />
                                ) : (
                                  <span className={d.isPending ? 'text-[#D95D1E] font-bold' : 'text-slate-900 font-semibold'}>
                                    {d.target}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="lg:col-span-4 space-y-2">
                      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#0F5C6E] text-white">
                              <th className="py-2 px-3 text-left">Distributeur</th>
                              <th className="py-2 px-3 text-left">Épaisseur</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            <tr>
                              <td className="py-2 px-3 font-bold text-[#0B192C]">Runipsys</td>
                              <td className="py-2 px-3 font-extrabold text-[#0F5C6E]">{state.analyser.runipsysThickness}</td>
                            </tr>
                            <tr>
                              <td className="py-2 px-3 font-bold text-[#0B192C]">Concurrents</td>
                              <td className="py-2 px-3 text-slate-700">{state.analyser.competitorsThickness}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{state.analyser.thicknessConsequence}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-center">
                    {[
                      { t: state.analyser.pillarCostTitle, d: state.analyser.pillarCostText },
                      { t: state.analyser.pillarDelayTitle, d: state.analyser.pillarDelayText },
                      { t: state.analyser.pillarDiversityTitle, d: state.analyser.pillarDiversityText },
                    ].map((p) => (
                      <div key={p.t} className="rounded-lg bg-white border border-slate-200 p-3.5 space-y-1">
                        <p className="text-xs font-extrabold text-[#0F5C6E]">{p.t}</p>
                        <p className="text-[11px] text-slate-700 leading-relaxed">{p.d}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-xs text-amber-900 space-y-2">
                    <p className="font-bold">{state.analyser.todoNote}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Nb combinaisons AVANT (ex. 48…)"
                        value={state.analyser.combosBefore}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            analyser: { ...prev.analyser, combosBefore: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded bg-white border border-amber-400 text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Nb combinaisons APRÈS (ex. 12 + 2…)"
                        value={state.analyser.combosAfter}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            analyser: { ...prev.analyser, combosAfter: e.target.value },
                          }))
                        }
                        className="px-2.5 py-1.5 rounded bg-white border border-amber-400 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

            {slideIndex === 5 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'DÉCIDER',
                'Solutions envisagées, critères de choix, comparaison, solution retenue, justification',
                5,
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0F5C6E] text-white">
                          <th className="py-2 px-3 text-left">Élément</th>
                          <th className="py-2 px-3 text-left">Décision</th>
                          <th className="py-2 px-3 text-left">Raison</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {state.decider.rows.map((r, idx) => (
                          <tr key={r.id}>
                            <td className="py-2 px-3 font-bold text-[#0B192C]">{r.element}</td>
                            <td className="py-2 px-3 text-slate-800">
                              {editMode ? (
                                <input
                                  type="text"
                                  value={r.decision}
                                  onChange={(e) => {
                                    const rows = [...state.decider.rows];
                                    rows[idx] = { ...r, decision: e.target.value };
                                    setState((prev) => ({ ...prev, decider: { ...prev.decider, rows } }));
                                  }}
                                  className="w-full px-2 py-1 border border-amber-400 rounded text-xs"
                                />
                              ) : (
                                r.decision
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-600">{r.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{state.decider.todoNote}</span>
                    <button
                      type="button"
                      onClick={() => setTab('onepage')}
                      className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Ouvrir la matrice pondérée interactive →
                    </button>
                  </div>
                </div>
              )}

            {slideIndex === 6 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'MISE EN ŒUVRE',
                'Plan d’actions, acteurs, jalons, essais, aléas, actions correctives',
                6,
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0F5C6E] text-white">
                          <th className="py-2 px-3 text-left">Action</th>
                          <th className="py-2 px-3 text-left">Acteurs</th>
                          <th className="py-2 px-3 text-left">Jalon</th>
                          <th className="py-2 px-3 text-left">Résultat / aléa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {state.miseEnOeuvre.actions.map((a, idx) => (
                          <tr key={a.id}>
                            <td className="py-2 px-3 font-semibold text-[#0B192C]">{a.action}</td>
                            <td className="py-2 px-3 text-slate-700">{a.actors}</td>
                            <td className="py-2 px-3">
                              {editMode ? (
                                <input
                                  type="text"
                                  value={a.milestone}
                                  onChange={(e) => {
                                    const actions = [...state.miseEnOeuvre.actions];
                                    actions[idx] = { ...a, milestone: e.target.value, isPending: false };
                                    setState((prev) => ({
                                      ...prev,
                                      miseEnOeuvre: { ...prev.miseEnOeuvre, actions },
                                    }));
                                  }}
                                  className="w-full px-2 py-1 border border-amber-400 rounded text-xs"
                                />
                              ) : (
                                <span className={a.isPending ? 'text-[#D95D1E] font-bold' : 'text-slate-700'}>
                                  {a.milestone}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              {editMode ? (
                                <input
                                  type="text"
                                  value={a.resultOrIssue}
                                  onChange={(e) => {
                                    const actions = [...state.miseEnOeuvre.actions];
                                    actions[idx] = { ...a, resultOrIssue: e.target.value, isPending: false };
                                    setState((prev) => ({
                                      ...prev,
                                      miseEnOeuvre: { ...prev.miseEnOeuvre, actions },
                                    }));
                                  }}
                                  className="w-full px-2 py-1 border border-amber-400 rounded text-xs"
                                />
                              ) : (
                                <span className={a.isPending ? 'text-[#D95D1E] font-semibold' : 'text-slate-700'}>
                                  {a.resultOrIssue}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-xs font-bold text-amber-900">
                    {state.miseEnOeuvre.todoNote}
                  </div>
                </div>
              )}

            {slideIndex === 7 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'RÉSULTATS',
                'Avant / après, objectif atteint ou écart, gains, indicateurs, preuves',
                7,
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0F5C6E] text-white">
                          <th className="py-2 px-3 text-left">Indicateur</th>
                          <th className="py-2 px-3 text-left">Avant</th>
                          <th className="py-2 px-3 text-left">Résultat</th>
                          <th className="py-2 px-3 text-left">Preuve à joindre</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {state.resultats.rows.map((r, idx) => (
                          <tr key={r.id}>
                            <td className="py-2 px-3 font-bold text-[#0B192C]">{r.indicator}</td>
                            <td className="py-2 px-3 text-slate-700">{r.before}</td>
                            <td className="py-2 px-3">
                              {editMode ? (
                                <input
                                  type="text"
                                  value={r.result}
                                  onChange={(e) => {
                                    const rows = [...state.resultats.rows];
                                    rows[idx] = { ...r, result: e.target.value, isPending: false };
                                    setState((prev) => ({
                                      ...prev,
                                      resultats: { ...prev.resultats, rows },
                                    }));
                                  }}
                                  className="w-full px-2 py-1 border border-amber-400 rounded text-xs"
                                />
                              ) : (
                                <span className={r.isPending ? 'text-[#D95D1E] font-bold' : 'text-slate-900 font-semibold'}>
                                  {r.result}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-600">{r.proof}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-[#0B192C] font-medium leading-relaxed">
                    {state.resultats.standFeedback}
                  </p>
                  <div className="rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-xs font-bold text-amber-900">
                    {state.resultats.todoNote}
                  </div>
                </div>
              )}

            {slideIndex === 8 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'RECUL',
                'Réussites, limites, enseignements, améliorations',
                8,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(
                      [
                        { k: 'successes', title: 'Réussites' },
                        { k: 'limits', title: 'Limites' },
                        { k: 'todayUpgrade', title: 'Ce que je ferais aujourd’hui' },
                      ] as const
                    ).map((col) => (
                      <div key={col.k} className="rounded-lg overflow-hidden border border-slate-200 bg-white">
                        <div className="bg-[#0F5C6E] text-white px-3 py-2 text-xs font-bold">
                          {col.title}
                        </div>
                        <div className="p-3.5 text-xs text-slate-800 leading-relaxed">
                          {editMode ? (
                            <textarea
                              rows={4}
                              value={state.recul[col.k]}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  recul: { ...prev.recul, [col.k]: e.target.value },
                                }))
                              }
                              className="w-full text-xs border border-amber-400 rounded p-1.5"
                            />
                          ) : (
                            state.recul[col.k]
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-white border border-[#0F5C6E] p-4 text-center">
                    <p className="text-sm font-bold italic text-[#0B192C] font-serif">
                      « {state.recul.keyQuote} »
                    </p>
                  </div>
                </div>
              )}

            {slideIndex === 9 &&
              slideChrome(
                state.meta.missionEyebrow,
                state.meta.missionTitle,
                'COMPÉTENCES',
                'Lien avec les blocs du référentiel RNCP37743',
                9,
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#0F5C6E] text-white">
                        <th className="py-2.5 px-3 text-left w-56">Bloc RNCP37743</th>
                        <th className="py-2.5 px-3 text-left">Ce que j’ai fait</th>
                        <th className="py-2.5 px-3 text-left w-52">Preuve</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {state.competences.rows.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 px-3 font-extrabold text-[#0B192C]">{r.block}</td>
                          <td className="py-2.5 px-3 text-slate-700">{r.action}</td>
                          <td className="py-2.5 px-3 text-slate-600">{r.proof}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

            {slideIndex === 10 &&
              slideChrome(
                'ANNEXE 1 · Mission 1 · Coûts et marge',
                state.meta.missionTitle,
                'ANALYSER',
                'Coût par système 6 points, prix du point & marges',
                10,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <p className="text-xs font-extrabold text-center text-[#0B192C] mb-1">
                        Coût par système {state.costs.pointsPerSystem} points (€)
                      </p>
                      <CostStackedBarSvg costs={state.costs} />
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <p className="text-xs font-extrabold text-center text-[#0B192C] mb-1">
                        Prix du point d’injection (€)
                      </p>
                      <PointPriceBarSvg costs={state.costs} />
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0F5C6E] text-white">
                          <th className="py-2 px-3 text-left">Marge sur achat + transport</th>
                          {margins.columns.map((c) => (
                            <th key={c.pricePerPt} className="py-2 px-3 text-center font-mono">
                              {c.pricePerPt.toLocaleString('fr-FR')} €/pt
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        <tr>
                          <td className="py-2 px-3 font-bold">Vente {state.costs.pointsPerSystem} points</td>
                          {margins.columns.map((c) => (
                            <td key={c.pricePerPt} className="py-2 px-3 text-center font-mono">{formatEur(c.sale6Pts)}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-bold">Modulflow ({formatEur(margins.modulflowTotal)})</td>
                          {margins.columns.map((c) => (
                            <td key={c.pricePerPt} className="py-2 px-3 text-center font-mono">{formatEur(c.modulflowMargin)} ({c.modulflowMarginPct} %)</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2 px-3 font-bold">Optimax ({formatEur(margins.optimaxTotal)})</td>
                          {margins.columns.map((c) => (
                            <td key={c.pricePerPt} className="py-2 px-3 text-center font-mono">{formatEur(c.optimaxMargin)} ({c.optimaxMarginPct} %)</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {slideIndex === 11 &&
              slideChrome(
                'ANNEXE 2 · Mission 1 · Planning type',
                state.meta.missionTitle,
                'ANALYSER',
                'Planning type R-Project (13 semaines, S38 → S51)',
                11,
                <div className="space-y-4">
                  <GanttScheduleBoard planning={state.planning} />
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                    <div className="lg:col-span-7 text-xs text-slate-800 space-y-1">
                      <p className="font-bold">{state.planning.totalSummary}</p>
                      <p>{state.planning.currentBenchmark}</p>
                      <p className="font-bold text-[#0F5C6E]">{state.planning.keyStatement}</p>
                    </div>
                    <div className="lg:col-span-5 rounded-lg border-2 border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-xs font-bold text-amber-900">
                      {state.planning.todoNote}
                    </div>
                  </div>
                </div>
              )}

            {slideIndex === 12 &&
              slideChrome(
                'ANNEXE 3 · Mission 1 · Gantt Projet Salon K2025',
                state.k2025Gantt.title,
                'MISE EN ŒUVRE',
                'Rétroplanning opérationnel de mai à octobre 2025 (distinct du délai production 13 sem.)',
                12,
                <K2025GanttBoard k2025Gantt={state.k2025Gantt} />
              )}

            {slideIndex === 13 &&
              slideChrome(
                'ANNEXE 4 · Mission 1 · Brainstorming & 5 Pourquoi',
                'Rechercher les solutions puis remonter aux causes racines',
                'ANALYSER',
                'Brainstorming initial FR–CN + 2 chaînes 5 Pourquoi (coût /pt & délai)',
                13,
                <div className="space-y-4">
                  <BrainstormingBoard
                    brainstorming={state.brainstorming}
                    editMode={editMode}
                    onChange={(brainstorming) => setState((prev) => ({ ...prev, brainstorming }))}
                  />
                  <FiveWhysBoard
                    fiveWhys={state.fiveWhys}
                    editMode={editMode}
                    onChange={(fiveWhys) => setState((prev) => ({ ...prev, fiveWhys }))}
                  />
                </div>
              )}

            {slideIndex === 14 &&
              slideChrome(
                'ANNEXE 5 · Mission 1 · QQOQCCP & Budget sobre',
                'Organiser pièces, marketing, goodies et moyens sans budget dédié',
                'MISE EN ŒUVRE',
                'Cadrage QQOQCCP multi-sites + stratégie appui groupe Yudo & interne FR',
                14,
                <div className="space-y-4">
                  <QqoqccpBoard
                    qqoqccp={state.qqoqccp}
                    editMode={editMode}
                    onChange={(qqoqccp) => setState((prev) => ({ ...prev, qqoqccp }))}
                  />
                  <BudgetSobreBoard
                    budget={state.budget}
                    editMode={editMode}
                    onChange={(budget) => setState((prev) => ({ ...prev, budget }))}
                  />
                </div>
              )}

            {slideIndex === 15 &&
              slideChrome(
                'ANNEXE 6 · Mission 1 · Pareto des diamètres',
                state.meta.missionTitle,
                'ANALYSER',
                'Saisissez vos données réelles (2 à 3 ans) pour générer le Pareto 80/20',
                15,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-6 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">
                          Tableau éditable (calcul automatique % &amp; % cumulé)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={loadDemoPareto}
                            className="px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 border border-amber-400 text-[10px] font-bold text-amber-900 cursor-pointer"
                          >
                            Tester jeu démo (fictif)
                          </button>
                          <button
                            type="button"
                            onClick={clearPareto}
                            className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            Vider
                          </button>
                          <button
                            type="button"
                            onClick={addParetoRow}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F5C6E] text-white text-[10px] font-bold cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Ligne
                          </button>
                        </div>
                      </div>
                      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                        <table className="w-full text-[11px] border-collapse">
                          <thead>
                            <tr className="bg-[#0F5C6E] text-white">
                              <th className="py-1.5 px-2 text-left">Diamètre / comb.</th>
                              <th className="py-1.5 px-2 text-center w-20">Nb aff.</th>
                              <th className="py-1.5 px-2 text-center w-12">%</th>
                              <th className="py-1.5 px-2 text-center w-16">% cum.</th>
                              <th className="py-1.5 px-1 w-8" />
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {paretoComputed.sorted.map((r) => (
                              <tr key={r.id}>
                                <td className="py-1 px-2">
                                  <input
                                    type="text"
                                    value={r.label}
                                    onChange={(e) => updateParetoRow(r.id, { label: e.target.value })}
                                    className="w-full bg-transparent text-slate-900 font-medium focus:bg-amber-50 rounded px-1"
                                  />
                                </td>
                                <td className="py-1 px-2">
                                  <input
                                    type="number"
                                    min={0}
                                    placeholder="..."
                                    value={r.count ?? ''}
                                    onChange={(e) =>
                                      updateParetoRow(r.id, {
                                        count: e.target.value === '' ? null : Number(e.target.value),
                                      })
                                    }
                                    className="w-full text-center font-mono bg-amber-50/50 border border-slate-200 rounded px-1 py-0.5"
                                  />
                                </td>
                                <td className="py-1 px-2 text-center font-mono text-slate-600">
                                  {r.pct !== null ? `${Math.round(r.pct)}%` : '…'}
                                </td>
                                <td className="py-1 px-2 text-center font-mono font-bold text-[#0F5C6E]">
                                  {r.cumPct !== null ? `${Math.round(r.cumPct)}%` : '…'}
                                </td>
                                <td className="py-1 px-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() => removeParetoRow(r.id)}
                                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                    aria-label="Supprimer ligne"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <ParetoSvgChart rows={state.pareto.rows} isDemoData={state.pareto.isDemoData} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-800">{state.pareto.todoNote}</p>
                </div>
              )}

            {slideIndex === 16 && (
              <div className="rounded-xl border border-slate-300 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#0B192C]">
                    Aperçu rapide de la Slide 16 (Synthèse 1 Page PPT : Chaîne des outils complète)
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('onepage')}
                    className="text-xs font-bold text-[#D95D1E] hover:underline cursor-pointer"
                  >
                    Ouvrir &amp; éditer toute la chaîne méthodologique →
                  </button>
                </div>
                <IshikawaFishboneSvg ishikawa={state.ishikawa} />
              </div>
            )}
            </>
            )}
          </div>
        )}

        {/* TAB 3: CHAÎNE COMPLÈTE DES MÉTHODES & OUTILS (CONCORDANCE) */}
        {tab === 'onepage' && (
          <div className="space-y-5">
            {/* Logical Method Chain Banner */}
            <div className="rounded-2xl bg-[#0B192C] text-white p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                    CONCORDANCE MÉTHODOLOGIQUE MISSION 1 · K2025
                  </p>
                  <h4 className="text-base font-extrabold text-white">
                    Enchaînement logique des 7 étapes &amp; outils (du brainstorming au salon K2025)
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleExportFull}
                  disabled={exporting !== 'none'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0F766E] hover:bg-teal-600 text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exporter tout (16 slides .pptx)</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
                {[
                  { n: '1', t: 'Brainstorming', s: 'Ouvrir les pistes' },
                  { n: '2', t: '5 Pourquoi / 5M', s: 'Causes racines' },
                  { n: '3', t: 'Pareto 80/20', s: 'Trier les Ø' },
                  { n: '4', t: 'Matrice /5', s: 'Décider (Jin)' },
                  { n: '5', t: 'QQOQCCP', s: 'Fab / Mkt / Goodies' },
                  { n: '6', t: 'Budget & Gantt', s: 'Sobre · Mai→Oct.' },
                  { n: '7', t: '8D (D0→D8)', s: 'Capitaliser' },
                ].map((step) => (
                  <div key={step.n} className="rounded-lg bg-slate-800/90 border border-slate-700 px-2.5 py-2">
                    <p className="text-[10px] font-mono font-bold text-amber-400">Étape {step.n}</p>
                    <p className="font-extrabold text-white leading-tight">{step.t}</p>
                    <p className="text-[10px] text-slate-300 leading-tight mt-0.5">{step.s}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Étape 1 : Brainstorming */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 space-y-3 shadow-xs">
              <h5 className="text-sm font-extrabold text-[#0B192C]">
                1 · Brainstorming initial — Recherche de solutions (Mai 2025)
              </h5>
              <BrainstormingBoard
                brainstorming={state.brainstorming}
                editMode={editMode}
                onChange={(brainstorming) => setState((prev) => ({ ...prev, brainstorming }))}
              />
            </div>

            {/* Étape 2 : 5 Pourquoi */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 space-y-3 shadow-xs">
              <h5 className="text-sm font-extrabold text-[#0B192C]">
                2 · 5 Pourquoi — Causes racines coût &amp; délai
              </h5>
              <FiveWhysBoard
                fiveWhys={state.fiveWhys}
                editMode={editMode}
                onChange={(fiveWhys) => setState((prev) => ({ ...prev, fiveWhys }))}
              />
            </div>

            {/* Étape 5 & 6 : QQOQCCP + Budget sobre + Gantt K2025 */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 space-y-4 shadow-xs">
              <h5 className="text-sm font-extrabold text-[#0B192C]">
                5 · QQOQCCP — Organisation (Fab. pièces, Marketing, Goodies &amp; Stand)
              </h5>
              <QqoqccpBoard
                qqoqccp={state.qqoqccp}
                editMode={editMode}
                onChange={(qqoqccp) => setState((prev) => ({ ...prev, qqoqccp }))}
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-300 p-5 space-y-4 shadow-xs">
              <h5 className="text-sm font-extrabold text-[#0B192C]">
                6A · Budget sobre (sans budget dédié : appui groupe Yudo &amp; interne FR)
              </h5>
              <BudgetSobreBoard
                budget={state.budget}
                editMode={editMode}
                onChange={(budget) => setState((prev) => ({ ...prev, budget }))}
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-300 p-5 space-y-3 shadow-xs">
              <h5 className="text-sm font-extrabold text-[#0B192C]">
                6B · {state.k2025Gantt.title}
              </h5>
              <K2025GanttBoard k2025Gantt={state.k2025Gantt} />
            </div>

            {/* Synthèse 1 Page PPT (Pareto, Ishikawa 5M, 8D, Matrice) */}
            <div className="bg-white rounded-2xl border-2 border-[#0B192C] shadow-md p-5 sm:p-6 space-y-5">
              {/* Slide 1-page header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D95D1E]">
                    SYNTHÈSE 1 PAGE TYPE PPT · EXTRACTABLE &amp; MODIFIABLE (.PPTX)
                  </p>
                  <h4 className="text-xl font-extrabold text-[#0B192C] font-serif mt-0.5">
                    K2025 : Pareto 80/20, Ishikawa 5M, 8D &amp; Matrice de décision pondérée
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleExportOnePage}
                  disabled={exporting !== 'none'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#D95D1E] hover:bg-orange-600 text-white cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{exporting === 'one' ? 'Export…' : 'Extraire cette slide (.pptx modifiable)'}</span>
                </button>
              </div>

              {/* 4 KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#0B192C] text-white p-3">
                  <p className="text-[10px] font-bold text-sky-300">Cible prix / point</p>
                  <p className="text-base font-extrabold font-mono mt-0.5">
                    {state.costs.price2024.toLocaleString('fr-FR')} → &lt; {state.costs.priceTarget.toLocaleString('fr-FR')} €
                  </p>
                  <p className="text-[10px] text-slate-300">Idéal {state.costs.priceIdeal.toLocaleString('fr-FR')} € · 5 mois</p>
                </div>
                <div className="rounded-xl bg-[#EDF4F6] border border-slate-200 p-3">
                  <p className="text-[10px] font-bold text-slate-600">Transport (système 6 pts)</p>
                  <p className="text-base font-extrabold font-mono text-[#0B192C] mt-0.5">
                    {formatEur(margins.transportTotal)} ({margins.modulflowTransportPct}–{margins.optimaxTransportPct}%)
                  </p>
                  <p className="text-[10px] text-slate-600">PT {state.costs.ptSharePct} % · IT {state.costs.itSharePct} %</p>
                </div>
                <div className="rounded-xl bg-[#EDF4F6] border border-slate-200 p-3">
                  <p className="text-[10px] font-bold text-slate-600">Envoi direct Portugal</p>
                  <p className="text-base font-extrabold font-mono text-emerald-800 mt-0.5">
                    −{state.costs.directGainDays}
                  </p>
                  <p className="text-[10px] text-slate-600">Même coût · délai critique (13 sem.)</p>
                </div>
                <div className="rounded-xl bg-[#EDF4F6] border border-slate-200 p-3">
                  <p className="text-[10px] font-bold text-slate-600">Score matrice pondérée</p>
                  <p className="text-base font-extrabold font-mono text-[#0F5C6E] mt-0.5">
                    Hybride {matrixTotals.hybridRetained}/5
                  </p>
                  <p className="text-[10px] text-slate-600">
                    Yudo {matrixTotals.standardYudo} · Sans pl. {matrixTotals.modulflowNoPlate}
                  </p>
                </div>
              </div>

              {/* Row 1: Pareto + Ishikawa */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h5 className="text-xs font-extrabold text-[#0F5C6E]">
                      1 · PARETO 80/20 — DIAMÈTRES &amp; COMBINAISONS
                    </h5>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={loadDemoPareto}
                        className="px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 border border-amber-400 text-[10px] font-bold text-amber-900 cursor-pointer"
                      >
                        Exemple fictif
                      </button>
                      <button
                        type="button"
                        onClick={clearPareto}
                        className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-[10px] font-bold text-slate-700 cursor-pointer"
                      >
                        Vider
                      </button>
                      <button
                        type="button"
                        onClick={addParetoRow}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-[#0F5C6E] text-white text-[10px] font-bold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Ligne
                      </button>
                    </div>
                  </div>
                  <ParetoSvgChart rows={state.pareto.rows} isDemoData={state.pareto.isDemoData} />
                  <div className="overflow-x-auto max-h-40 overflow-y-auto rounded border border-slate-200 bg-white">
                    <table className="w-full text-[11px] border-collapse">
                      <thead className="sticky top-0 bg-[#0F5C6E] text-white">
                        <tr>
                          <th className="py-1 px-2 text-left">Combinaison</th>
                          <th className="py-1 px-2 text-center w-20">Nb</th>
                          <th className="py-1 px-2 text-center w-12">%</th>
                          <th className="py-1 px-2 text-center w-16">% cum.</th>
                          <th className="w-7" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {paretoComputed.sorted.map((r) => (
                          <tr key={r.id}>
                            <td className="py-1 px-2">
                              <input
                                type="text"
                                value={r.label}
                                onChange={(e) => updateParetoRow(r.id, { label: e.target.value })}
                                className="w-full text-[11px] bg-transparent focus:bg-amber-50 rounded px-1"
                              />
                            </td>
                            <td className="py-1 px-2">
                              <input
                                type="number"
                                min={0}
                                placeholder="..."
                                value={r.count ?? ''}
                                onChange={(e) =>
                                  updateParetoRow(r.id, {
                                    count: e.target.value === '' ? null : Number(e.target.value),
                                  })
                                }
                                className="w-full text-center font-mono bg-amber-50/50 border border-slate-200 rounded py-0.5"
                              />
                            </td>
                            <td className="py-1 px-2 text-center font-mono text-slate-600">
                              {r.pct !== null ? `${Math.round(r.pct)}%` : '…'}
                            </td>
                            <td className="py-1 px-2 text-center font-mono font-bold text-[#0F5C6E]">
                              {r.cumPct !== null ? `${Math.round(r.cumPct)}%` : '…'}
                            </td>
                            <td className="py-1 px-1 text-center">
                              <button
                                type="button"
                                onClick={() => removeParetoRow(r.id)}
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="xl:col-span-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h5 className="text-xs font-extrabold text-[#0F5C6E]">
                      2 · ISHIKAWA 5M — CAUSES COÛT &amp; DÉLAI
                    </h5>
                    <span className="text-[10px] font-semibold text-amber-800">
                      Orange = à confirmer en revue
                    </span>
                  </div>
                  <IshikawaFishboneSvg ishikawa={state.ishikawa} />
                  {editMode && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                      {state.ishikawa.branches.map((br, bi) => (
                        <div key={br.id} className="rounded bg-white border border-amber-300 p-2 space-y-1">
                          <p className="text-[10px] font-extrabold text-[#0F5C6E]">{br.label}</p>
                          <textarea
                            rows={2}
                            value={br.causes.join('\n')}
                            onChange={(e) => {
                              const branches = [...state.ishikawa.branches];
                              branches[bi] = { ...br, causes: e.target.value.split('\n').filter(Boolean) };
                              setState((prev) => ({
                                ...prev,
                                ishikawa: { ...prev.ishikawa, branches },
                              }));
                            }}
                            className="w-full text-[10px] border border-slate-200 rounded p-1"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600">{state.ishikawa.note}</p>
                </div>
              </div>

              {/* Row 2: 8D + Matrice pondérée */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <h5 className="text-xs font-extrabold text-[#0F5C6E]">
                    3 · DÉMARCHE 8D (D0 → D8) — {state.eightD.problemTitle}
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {state.eightD.steps.map((st, idx) => (
                      <div
                        key={st.code}
                        className={`rounded-lg border p-2.5 text-[11px] space-y-1 ${
                          st.status === 'À compléter'
                            ? 'bg-[#FFF4E8] border-amber-400'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <p className="font-extrabold text-[#0B192C]">
                          {st.code} · {st.title}
                        </p>
                        {editMode ? (
                          <textarea
                            rows={2}
                            value={st.content}
                            onChange={(e) => {
                              const steps = [...state.eightD.steps];
                              steps[idx] = { ...st, content: e.target.value };
                              setState((prev) => ({
                                ...prev,
                                eightD: { ...prev.eightD, steps },
                              }));
                            }}
                            className="w-full text-[10px] border border-amber-400 rounded p-1 bg-white"
                          />
                        ) : (
                          <p className="text-slate-700 leading-snug">{st.content}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <h5 className="text-xs font-extrabold text-[#0F5C6E]">
                    4 · MATRICE DE DÉCISION PONDÉRÉE (/5 — modifiable)
                  </h5>
                  <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-[#0F5C6E] text-white">
                          <th className="py-2 px-2 text-left">Critère</th>
                          <th className="py-2 px-1.5 text-center w-14">Pds %</th>
                          <th className="py-2 px-1.5 text-center w-12">Yudo</th>
                          <th className="py-2 px-1.5 text-center w-14">Hybr.</th>
                          <th className="py-2 px-1.5 text-center w-12">S/pl.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {state.decider.matrix.map((mx, idx) => (
                          <tr key={mx.id}>
                            <td className="py-1.5 px-2 font-medium text-slate-900">{mx.criterion}</td>
                            <td className="py-1.5 px-1 text-center">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={mx.weight}
                                onChange={(e) => {
                                  const matrix = [...state.decider.matrix];
                                  matrix[idx] = { ...mx, weight: Number(e.target.value) || 0 };
                                  setState((prev) => ({ ...prev, decider: { ...prev.decider, matrix } }));
                                }}
                                className="w-12 text-center font-mono bg-slate-50 border border-slate-200 rounded py-0.5"
                              />
                            </td>
                            {(['standardYudo', 'hybridRetained', 'modulflowNoPlate'] as const).map((field) => (
                              <td
                                key={field}
                                className={`py-1.5 px-1 text-center ${field === 'hybridRetained' ? 'bg-teal-50' : ''}`}
                              >
                                <input
                                  type="number"
                                  min={0}
                                  max={5}
                                  value={mx[field]}
                                  onChange={(e) => {
                                    const matrix = [...state.decider.matrix];
                                    matrix[idx] = { ...mx, [field]: Math.min(5, Math.max(0, Number(e.target.value) || 0)) };
                                    setState((prev) => ({ ...prev, decider: { ...prev.decider, matrix } }));
                                  }}
                                  className="w-10 text-center font-mono font-bold border border-slate-200 rounded py-0.5 bg-white"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                        <tr className="bg-slate-100 font-extrabold text-[#0B192C]">
                          <td className="py-2 px-2">Score pondéré /5</td>
                          <td className="py-2 px-1 text-center font-mono">{matrixTotals.totalWeight}%</td>
                          <td className="py-2 px-1 text-center font-mono">{matrixTotals.standardYudo}</td>
                          <td className="py-2 px-1 text-center font-mono bg-[#0F5C6E] text-white">
                            {matrixTotals.hybridRetained}
                          </td>
                          <td className="py-2 px-1 text-center font-mono">{matrixTotals.modulflowNoPlate}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Modifiez les poids ou notes `/5` directement dans le tableau : les totaux et l’export `.pptx` se mettent à jour instantanément.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PDF Source Preview Modal */}
      {pdfModal !== 'none' && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-300">
            <div className="bg-[#0B192C] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPdfModal('deck')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    pdfModal === 'deck' ? 'bg-[#0F766E] text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 inline mr-1" />
                  {MISSION1_SOURCE_PDFS.deck.title}
                </button>
                <button
                  type="button"
                  onClick={() => setPdfModal('proposal')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    pdfModal === 'proposal' ? 'bg-[#0F766E] text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 inline mr-1" />
                  {MISSION1_SOURCE_PDFS.proposal.title}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPdfModal('none')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              title="PDF Source Mission 1"
              src={assetUrl(
                pdfModal === 'deck' ? MISSION1_SOURCE_PDFS.deck.url : MISSION1_SOURCE_PDFS.proposal.url
              )}
              className="w-full flex-1 bg-slate-100"
            />
          </div>
        </div>
      )}
    </section>
  );
}

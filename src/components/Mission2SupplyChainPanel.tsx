import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Layers,
  Presentation,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_MISSION2_STATE,
  MISSION2_SOURCE_PDFS,
  MISSION2_TIMELINE_LABELS,
  computeMission2MatrixTotals,
  computeMission2Pareto,
  loadMission2State,
  saveMission2State,
  type CriticalRefRow,
  type Mission2GanttTask,
  type Mission2SupplyChainState,
} from '../data/mission2SupplyChainData';
import {
  exportMission2LightDeckPptx,
  exportMission2OnePagePptx,
} from '../utils/exportMission2Pptx';

type PanelTab = 'summary' | 'deck' | 'tools';

const SLIDE_LABELS = [
  '1 · Mission',
  '2 · Analyser',
  '3 · Décider',
  '4 · Mise en œuvre',
  '5 · Outils',
  '6 · Résultats',
  '7 · Recul',
  '8 · Compétences',
];

function IshikawaSvg({ analyser }: { analyser: Mission2SupplyChainState['analyser'] }) {
  const top = analyser.ishikawaBranches.filter((b) => b.position === 'top');
  const bot = analyser.ishikawaBranches.filter((b) => b.position === 'bottom');
  const colors = ['#0B192C', '#0F5C6E', '#D95D1E', '#1D4ED8', '#334155'];
  const spineY = 148;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-extrabold text-[#0B192C]">
          Diagramme d’Ishikawa (5M) — Causes racines menace de rupture
        </p>
        <span className="text-[10px] font-bold text-[#0F5C6E]">Méthode UTT GI</span>
      </div>
      <svg viewBox="0 0 680 280" className="w-full h-auto">
        {/* Spine */}
        <line x1="18" y1={spineY} x2="516" y2={spineY} stroke="#0B192C" strokeWidth="3.5" />
        <polygon points={`514,${spineY - 8} 532,${spineY} 514,${spineY + 8}`} fill="#D95D1E" />

        {/* Effect box */}
        <rect x="536" y={spineY - 54} width="134" height="108" rx="10" fill="#D95D1E" />
        <text x="603" y={spineY - 26} textAnchor="middle" fill="#FFEDD5" fontSize="9" fontWeight="700">
          EFFET / PROBLÈME
        </text>
        <text x="603" y={spineY - 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
          Rupture 40 %
        </text>
        <text x="603" y={spineY + 13} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
          flux critiques
        </text>
        <line x1="554" y1={spineY + 23} x2="652" y2={spineY + 23} stroke="#FDBA74" strokeWidth="1" />
        <text x="603" y={spineY + 38} textAnchor="middle" fill="#FFF7ED" fontSize="8.8">
          {analyser.ishikawaSub}
        </text>

        {/* Top 3 branches */}
        {top.map((br, i) => {
          const x = 14 + i * 165;
          const col = colors[i];
          return (
            <g key={br.id}>
              <rect x={x} y="10" width="154" height="92" rx="7" fill="#FFFFFF" stroke={col} strokeWidth="1.5" />
              <rect x={x} y="10" width="154" height="22" rx="6" fill={col} />
              <text x={x + 77} y="25" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="800">
                {br.label}
              </text>
              {br.causes.slice(0, 3).map((c, ci) => (
                <text key={ci} x={x + 8} y={48 + ci * 18} fill="#0B192C" fontSize="8.6">
                  • {c.length > 30 ? `${c.slice(0, 29)}…` : c}
                </text>
              ))}
              <line x1={x + 82} y1="102" x2={x + 108} y2={spineY} stroke={col} strokeWidth="2.2" />
            </g>
          );
        })}

        {/* Bottom 2 branches */}
        {bot.map((br, i) => {
          const x = 68 + i * 212;
          const col = colors[i + 3];
          return (
            <g key={br.id}>
              <line x1={x + 92} y1="184" x2={x + 118} y2={spineY} stroke={col} strokeWidth="2.2" />
              <rect x={x} y="184" width="188" height="86" rx="7" fill="#FFFFFF" stroke={col} strokeWidth="1.5" />
              <rect x={x} y="184" width="188" height="22" rx="6" fill={col} />
              <text x={x + 94} y="199" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="800">
                {br.label}
              </text>
              {br.causes.slice(0, 3).map((c, ci) => (
                <text key={ci} x={x + 8} y={221 + ci * 17} fill="#0B192C" fontSize="8.6">
                  • {c.length > 35 ? `${c.slice(0, 34)}…` : c}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ParetoAbcSvg({ refs }: { refs: CriticalRefRow[] }) {
  const data = useMemo(() => computeMission2Pareto(refs), [refs]);
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const left = 36;
  const top = 26;
  const w = 310;
  const h = 154;
  const step = w / data.length;
  const barW = step * 0.62;

  const linePoints = data
    .map((d, i) => {
      const cx = left + i * step + step / 2;
      const cy = top + h * (1 - d.cumPct / 100);
      return `${cx},${cy}`;
    })
    .join(' ');

  const y80 = top + h * 0.2;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col justify-between h-full">
      <div>
        <p className="text-xs font-extrabold text-[#0B192C]">
          Pareto ABC — Références critiques (16/03/2022)
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5">
          Top 4 réf. ≈ 77 % du poids ABC (OMAL, FP HYMD_HDE, RAPA)
        </p>
      </div>
      <svg viewBox="0 0 385 224" className="w-full h-auto mt-1">
        {[0, 25, 50, 75, 100].map((pct) => {
          const y = top + h * (1 - pct / 100);
          return (
            <g key={pct}>
              <line x1={left} y1={y} x2={left + w} y2={y} stroke={pct === 0 ? '#334155' : '#E2E8F0'} strokeWidth="1" />
              <text x={left + w + 5} y={y + 3} fontSize="8" fill="#D95D1E" fontWeight="700">
                {pct}%
              </text>
            </g>
          );
        })}

        {/* 80% threshold */}
        <line x1={left} y1={y80} x2={left + w} y2={y80} stroke="#D95D1E" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x={left - 4} y={y80 + 3} textAnchor="end" fontSize="8" fill="#D95D1E" fontWeight="800">
          80%
        </text>

        {data.map((d, i) => {
          const barH = (d.value / maxVal) * h;
          const bx = left + i * step + (step - barW) / 2;
          const by = top + h - barH;
          return (
            <g key={d.label}>
              <rect x={bx} y={by} width={barW} height={barH} rx="2" fill={d.inTop80 ? '#0F5C6E' : '#94A3B8'} />
              <text x={bx + barW / 2} y={by - 4} textAnchor="middle" fontSize="7.8" fontWeight="700" fill="#0B192C">
                {d.value}
              </text>
              <text
                x={bx + barW / 2}
                y={top + h + 11}
                textAnchor="middle"
                fontSize="6.6"
                fill="#334155"
                transform={`rotate(-18 ${bx + barW / 2} ${top + h + 11})`}
              >
                {d.label}
              </text>
            </g>
          );
        })}

        <polyline fill="none" stroke="#D95D1E" strokeWidth="2.2" points={linePoints} />
        {data.map((d, i) => {
          const cx = left + i * step + step / 2;
          const cy = top + h * (1 - d.cumPct / 100);
          return <circle key={d.label} cx={cx} cy={cy} r="3.2" fill="#D95D1E" stroke="#FFFFFF" strokeWidth="1" />;
        })}
      </svg>
      <p className="text-[10px] text-slate-500 italic">
        Source : RefCritique2022-Tableau (exclusion doublon HYMDHDE2).
      </p>
    </div>
  );
}

function RiskMatrixGrid({ items }: { items: Mission2SupplyChainState['decider']['riskMatrix'] }) {
  const cellBg = (p: number, imp: number) => {
    const score = p * imp;
    if (score >= 12) return 'bg-rose-100 border-rose-200';
    if (score >= 6) return 'bg-amber-100 border-amber-200';
    return 'bg-emerald-50 border-emerald-200';
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-extrabold text-[#0B192C]">
          Matrice des risques (Probabilité × Impact)
        </p>
        <span className="text-[10px] text-slate-500 font-semibold">Criticité 1 → 16</span>
      </div>
      <div className="grid grid-cols-[26px_repeat(4,minmax(0,1fr))] gap-1 text-[10px]">
        {[4, 3, 2, 1].map((prob) => (
          <React.Fragment key={prob}>
            <div className="flex items-center justify-end pr-1 font-extrabold text-slate-600">
              P{prob}
            </div>
            {[1, 2, 3, 4].map((imp) => {
              const matched = items.filter((r) => r.probability === prob && r.impact === imp);
              return (
                <div
                  key={`${prob}-${imp}`}
                  className={`min-h-[48px] rounded border p-1 flex flex-col justify-center gap-0.5 ${cellBg(prob, imp)}`}
                >
                  {matched.map((m) => (
                    <span
                      key={m.id}
                      className="text-[9px] font-bold text-slate-900 bg-white/80 rounded px-1 py-0.5 leading-tight truncate"
                      title={`${m.label} (${m.category})`}
                    >
                      {m.label}
                    </span>
                  ))}
                </div>
              );
            })}
          </React.Fragment>
        ))}
        <div />
        {[1, 2, 3, 4].map((imp) => (
          <div key={imp} className="text-center font-extrabold text-slate-600 pt-0.5">
            I{imp}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-500 text-center">
        Impact : I1 faible → I4 arrêt ligne / perte client clé · Probabilité : P1 rare → P4 rupture avérée
      </p>
    </div>
  );
}

function DualSourceChartSvg() {
  const months = ['Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.'];
  const sansChine = [237, -138, -158, -623, -683, -745, -799];
  const avecChine = [237, 200, 400, 750, 950, 1150, 1150];
  const minY = -1000;
  const maxY = 1300;
  const left = 44;
  const top = 22;
  const w = 310;
  const h = 160;
  const mapX = (i: number) => left + (i / (months.length - 1)) * w;
  const mapY = (v: number) => top + ((maxY - v) / (maxY - minY)) * h;
  const y0 = mapY(0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col justify-between h-full">
      <div>
        <p className="text-xs font-extrabold text-[#0B192C]">
          FP HYMD_HDE : Sans Chine vs Dérogation HYMDHDE2
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5">
          Solde disponible projeté (mars → sept. 2022, pièces)
        </p>
      </div>
      <svg viewBox="0 0 375 215" className="w-full h-auto mt-1">
        {[-800, -400, 0, 400, 800, 1200].map((v) => {
          const y = mapY(v);
          return (
            <g key={v}>
              <line
                x1={left}
                y1={y}
                x2={left + w}
                y2={y}
                stroke={v === 0 ? '#0B192C' : '#E2E8F0'}
                strokeWidth={v === 0 ? 1.4 : 0.8}
                strokeDasharray={v === 0 ? '3 2' : undefined}
              />
              <text x={left - 5} y={y + 3} textAnchor="end" fontSize="8" fill="#475569">
                {v}
              </text>
            </g>
          );
        })}

        {/* Red area below 0 */}
        <polyline
          fill="none"
          stroke="#B91C1C"
          strokeWidth="2.4"
          points={sansChine.map((v, i) => `${mapX(i)},${mapY(v)}`).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#047857"
          strokeWidth="2.4"
          points={avecChine.map((v, i) => `${mapX(i)},${mapY(v)}`).join(' ')}
        />
        {sansChine.map((v, i) => (
          <g key={`r-${i}`}>
            <circle cx={mapX(i)} cy={mapY(v)} r="3" fill="#B91C1C" />
            {(i === 0 || i === 3 || i === 6) && (
              <text x={mapX(i)} y={mapY(v) + 12} textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#B91C1C">
                {v}
              </text>
            )}
          </g>
        ))}
        {avecChine.map((v, i) => (
          <g key={`g-${i}`}>
            <circle cx={mapX(i)} cy={mapY(v)} r="3" fill="#047857" />
            {(i === 3 || i === 6) && (
              <text x={mapX(i)} y={mapY(v) - 7} textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#047857">
                +{v}
              </text>
            )}
          </g>
        ))}
        {months.map((m, i) => (
          <text key={m} x={mapX(i)} y={top + h + 16} textAnchor="middle" fontSize="8" fill="#334155">
            {m}
          </text>
        ))}
        <text x={left + 4} y={y0 - 4} fontSize="7" fontWeight="700" fill="#0B192C">
          Seuil rupture = 0
        </text>
      </svg>
      <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold pt-1">
        <span className="inline-flex items-center gap-1 text-rose-700">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-700 inline-block" /> Sans Chine (−799 en sept.)
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-700">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block" /> Avec dérog. HYMDHDE2 (+1 150)
        </span>
      </div>
    </div>
  );
}

function CrisisGantt({ tasks, title }: { tasks: Mission2GanttTask[]; title: string }) {
  const barClass = (s: Mission2GanttTask['stream']) => {
    switch (s) {
      case 'Diagnostic':
        return 'bg-[#0B192C]';
      case 'Substitution':
        return 'bg-[#0F5C6E]';
      case 'Contrats':
        return 'bg-[#D95D1E]';
      case 'Pérennisation':
        return 'bg-emerald-700';
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="grid grid-cols-[minmax(160px,1.5fr)_repeat(7,minmax(36px,1fr))] bg-[#0B192C] text-white text-[10px] font-bold">
        <div className="px-3 py-2 bg-[#0F5C6E] truncate">{title}</div>
        {MISSION2_TIMELINE_LABELS.map((lbl, idx) => (
          <div
            key={lbl}
            className={`px-1 py-2 text-center border-l border-white/15 ${
              idx === 1 ? 'bg-[#D95D1E]' : ''
            }`}
          >
            {lbl}
          </div>
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {tasks.map((t) => (
          <div
            key={t.id}
            className="grid grid-cols-[minmax(160px,1.5fr)_7fr] items-center text-[10px]"
          >
            <div className="px-3 py-1.5 leading-tight">
              <span className="font-bold text-slate-900">{t.label}</span>{' '}
              <span className="text-slate-500">({t.owner})</span>
            </div>
            <div className="relative h-6 bg-slate-50/70">
              <div
                className={`absolute top-1 bottom-1 rounded ${barClass(t.stream)}`}
                style={{
                  left: `${(t.start / 7) * 100}%`,
                  width: `${Math.max(8, (t.span / 7) * 100)}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Mission2SupplyChainPanel() {
  const [state, setState] = useState<Mission2SupplyChainState>(loadMission2State);
  const [tab, setTab] = useState<PanelTab>('summary');
  const [editMode, setEditMode] = useState(false);
  const [slideIndex, setSlideIndex] = useState(1);
  const [exporting, setExporting] = useState<'none' | 'one' | 'light'>('none');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [riskFilter, setRiskFilter] = useState<'ALL' | CriticalRefRow['riskLevel']>('ALL');

  useEffect(() => {
    saveMission2State(state);
  }, [state]);

  const matrixTotals = useMemo(
    () => computeMission2MatrixTotals(state.decider.matrix),
    [state.decider.matrix]
  );

  const filteredRefs = useMemo(() => {
    if (riskFilter === 'ALL') return state.criticalRefs;
    return state.criticalRefs.filter((r) => r.riskLevel === riskFilter);
  }, [state.criticalRefs, riskFilter]);

  const handleExportOnePage = async () => {
    setExporting('one');
    try {
      await exportMission2OnePagePptx(state);
    } finally {
      setExporting('none');
    }
  };

  const handleExportLight = async () => {
    setExporting('light');
    try {
      await exportMission2LightDeckPptx(state);
    } finally {
      setExporting('none');
    }
  };

  const handleReset = () => {
    setState(DEFAULT_MISSION2_STATE);
  };

  const chainToneClasses = (tone: Mission2SupplyChainState['outils']['chainStates'][number]['tone']) => {
    if (tone === 'normal') return { wrap: 'bg-blue-50 border-blue-200', head: 'bg-blue-700 text-white', metric: 'text-blue-800' };
    if (tone === 'alert') return { wrap: 'bg-rose-50 border-rose-200', head: 'bg-rose-700 text-white', metric: 'text-rose-800' };
    if (tone === 'double') return { wrap: 'bg-orange-50 border-orange-300', head: 'bg-[#D95D1E] text-white', metric: 'text-orange-900' };
    return { wrap: 'bg-emerald-50 border-emerald-200', head: 'bg-emerald-700 text-white', metric: 'text-emerald-800' };
  };

  const slideChrome = (
    eyebrow: string,
    title: string,
    badge: string,
    badgeDesc: string,
    num: number,
    content: React.ReactNode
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
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-4 py-1.5 rounded-full bg-[#0F5C6E] text-white text-[11px] font-extrabold uppercase tracking-wide shrink-0">
              {badge}
            </span>
            <span className="text-xs font-medium text-[#0B192C]">{badgeDesc}</span>
          </div>
          {content}
        </div>
      </div>

      <div className="pt-3 mt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
        <span>{state.meta.footer}</span>
        <span className="font-mono font-bold text-slate-700">{num} / 8</span>
      </div>
    </div>
  );

  return (
    <section
      id="mission2-supply-chain-workspace"
      className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Top Dark Navy Toolbar */}
      <div className="bg-[#0B192C] text-white px-5 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold text-amber-400">
            DOSSIER COMPLET · MISSION 2 · SÉCURISATION FLUX APPRO (CRISE FOURNISSEUR UNIQUE)
          </p>
          <h3 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
            Présentation modifiable (1 page / étape) &amp; Synthèse PPT (5M, Pareto ABC, P×I, 8D)
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Données réelles issues de vos 10 PDFs joints (RefCritique2022, 1-Chaine_appro, 2-Rapport Supply Chain). Modifications sauvegardées localement.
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
            onClick={() => setShowPdfModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF Sources ({MISSION2_SOURCE_PDFS.length})</span>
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
              { id: 'summary', label: 'Résumé & Données réelles (2022)', icon: FileSpreadsheet },
              { id: 'deck', label: 'Présentation Light (8 slides)', icon: Presentation },
              { id: 'tools', label: 'Outils GI & Preuves PDF', icon: Layers },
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
        {/* TAB 1: SUMMARY & REAL 2022 DATA */}
        {tab === 'summary' && (
          <div className="space-y-6">
            {/* 6 Criteria Jury Grid */}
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
                <div key={c.key} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                  <p className="text-[11px] font-extrabold text-[#0F5C6E]">{c.title}</p>
                  {editMode ? (
                    <textarea
                      rows={3}
                      value={state.sixCriteria[c.key]}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          sixCriteria: { ...prev.sixCriteria, [c.key]: e.target.value },
                        }))
                      }
                      className="w-full text-xs border border-amber-400 rounded-lg p-1.5"
                    />
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {state.sixCriteria[c.key]}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* 4-State Visual Supply Chain (1-Chaine_appro_Runipsys.pdf) */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0B192C]">
                    Évolution de la chaîne d’approvisionnement en 4 temps
                  </h4>
                  <p className="text-xs text-slate-600">
                    Reprise synthétique de vos 4 schémas isométriques (1-Chaine_appro_Runipsys.pdf).
                  </p>
                </div>
                <a
                  href="/assets/aistudio/1-Chaine_appro_Runipsys_418c4db3.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline"
                >
                  Ouvrir le PDF illustré <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {state.outils.chainStates.map((cs, idx) => {
                  const tone = chainToneClasses(cs.tone);
                  return (
                    <div key={cs.step} className="relative flex items-stretch">
                      <div className={`w-full rounded-xl border overflow-hidden flex flex-col justify-between ${tone.wrap}`}>
                        <div className={`px-3 py-2 text-[11px] font-extrabold ${tone.head}`}>
                          {cs.step}. {cs.title} · {cs.period}
                        </div>
                        <div className="p-3 space-y-2">
                          <p className="text-xs text-slate-800 leading-relaxed">{cs.summary}</p>
                          <p className={`text-[11px] font-bold ${tone.metric}`}>{cs.metrics}</p>
                        </div>
                      </div>
                      {idx < 3 && (
                        <ArrowRight className="hidden xl:block w-4 h-4 text-slate-400 shrink-0 self-center -mx-1.5 z-10" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Real Critical References Table + Chart */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-[#0B192C]">
                      Extrait réel : suivi hors-ERP des références critiques (16/03/2022)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Source : RefCritique2022-Tableau.pdf · 13 références critiques pilotées en boucle quotidienne
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg text-[11px] font-bold">
                    {(['ALL', 'Critique', 'Élevé', 'Modéré'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setRiskFilter(lvl)}
                        className={`px-2 py-1 rounded-md cursor-pointer ${
                          riskFilter === lvl
                            ? 'bg-white text-[#0B192C] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lvl === 'ALL' ? 'Toutes' : lvl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#0F5C6E] text-white whitespace-nowrap">
                        <th className="py-2 px-2.5">Fournisseur</th>
                        <th className="py-2 px-2.5">Référence</th>
                        <th className="py-2 px-2 text-center">ABC</th>
                        <th className="py-2 px-2 text-center">Stock</th>
                        <th className="py-2 px-2 text-center">Chine</th>
                        <th className="py-2 px-2 text-center">Risque</th>
                        <th className="py-2 px-2.5">Action / Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRefs.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-2.5 font-bold text-[#0B192C] whitespace-nowrap">
                            {r.supplier}
                          </td>
                          <td className="py-2 px-2.5 font-mono text-slate-800 whitespace-nowrap">
                            {r.reference}
                          </td>
                          <td className="py-2 px-2 text-center font-mono font-bold tabular-nums">
                            {r.codeAbc}
                          </td>
                          <td className="py-2 px-2 text-center whitespace-nowrap tabular-nums">
                            <span className="font-bold">{r.stock}</span>
                            <span className="text-slate-400 text-[10px]"> ({r.stockWithResa})</span>
                          </td>
                          <td className="py-2 px-2 text-center font-mono text-teal-800 whitespace-nowrap">
                            {r.chinaQty}
                          </td>
                          <td className="py-2 px-2 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex px-1.5 py-0.5 rounded font-bold text-[10px] border ${
                                r.riskLevel === 'Critique'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : r.riskLevel === 'Élevé'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              }`}
                            >
                              {r.riskLevel}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 text-slate-600 leading-snug min-w-[200px]">
                            <span className="font-bold text-slate-800">{r.action} — </span>
                            {r.statusNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="xl:col-span-4">
                <DualSourceChartSvg />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRESENTATION LIGHT (8 SLIDES, 1 PAGE PAR ÉTAPE) */}
        {tab === 'deck' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {SLIDE_LABELS.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setSlideIndex(idx + 1)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      slideIndex === idx + 1
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={slideIndex <= 1}
                  onClick={() => setSlideIndex((i) => Math.max(1, i - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-slate-700 px-1">
                  {slideIndex} / 8
                </span>
                <button
                  type="button"
                  disabled={slideIndex >= 8}
                  onClick={() => setSlideIndex((i) => Math.min(8, i + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* SLIDE 1: MISSION */}
            {slideIndex === 1 &&
              slideChrome(
                state.meta.eyebrow,
                state.mission.title,
                'MISSION',
                state.mission.badgeDesc,
                1,
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                  <div className="xl:col-span-8 space-y-3">
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-2 px-3 text-left w-40">Rubrique</th>
                            <th className="py-2 px-3 text-left">Contenu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {state.mission.table.map((row, idx) => (
                            <tr key={row.rubrique}>
                              <td className="py-2 px-3 font-bold text-[#0B192C] align-top">
                                {row.rubrique}
                              </td>
                              <td className="py-2 px-3 text-slate-700 leading-relaxed">
                                {editMode ? (
                                  <textarea
                                    rows={2}
                                    value={row.contenu}
                                    onChange={(e) => {
                                      const table = [...state.mission.table];
                                      table[idx] = { ...row, contenu: e.target.value };
                                      setState((prev) => ({
                                        ...prev,
                                        mission: { ...prev.mission, table },
                                      }));
                                    }}
                                    className="w-full text-xs border border-amber-400 rounded p-1"
                                  />
                                ) : (
                                  row.contenu
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <CrisisGantt
                      tasks={state.mission.gantt}
                      title="Frise crise → pérennisation (Fin 2021 → Janv. 2025)"
                    />
                  </div>

                  {/* Governance Diagram */}
                  <div className="xl:col-span-4 space-y-3">
                    <div className="rounded-xl bg-[#0B192C] text-white p-3 text-center text-xs font-bold">
                      {state.mission.org.top}
                    </div>
                    <div className="rounded-xl bg-[#D95D1E] text-white p-3.5 text-center space-y-1">
                      <p className="text-sm font-extrabold">{state.mission.org.pilotTitle}</p>
                      <p className="text-[11px] whitespace-pre-line leading-snug text-orange-50">
                        {state.mission.org.pilotBody}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {state.mission.org.actors.map((act) => (
                        <div
                          key={act.title}
                          className="rounded-xl border border-[#0F5C6E]/60 bg-white p-2.5 text-center space-y-0.5"
                        >
                          <p className="text-[11px] font-extrabold text-[#0B192C]">{act.title}</p>
                          <p className="text-[10px] font-bold text-[#D95D1E]">{act.subtitle}</p>
                          <p className="text-[10px] text-slate-600 leading-snug">{act.detail}</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-dashed border-amber-500 bg-[#FFF4E8] p-3 text-[11px] font-bold text-amber-900 text-center leading-snug">
                      {state.mission.bannerNote}
                    </div>
                  </div>
                </div>
              )}

            {/* SLIDE 2: ANALYSER */}
            {slideIndex === 2 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.analyser.title,
                'ANALYSER',
                state.analyser.badgeDesc,
                2,
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-rose-50 border border-rose-300 px-3.5 py-2.5">
                      <p className="text-[10px] font-extrabold text-rose-700">
                        {state.analyser.kpi1Title}
                      </p>
                      <p className="text-base font-extrabold text-[#0B192C] mt-0.5">
                        {state.analyser.kpi1Value}
                      </p>
                      <p className="text-[11px] text-slate-600">{state.analyser.kpi1Sub}</p>
                    </div>
                    <div className="rounded-xl bg-[#FFF4E8] border border-amber-400 px-3.5 py-2.5">
                      <p className="text-[10px] font-extrabold text-[#D95D1E]">
                        {state.analyser.kpi2Title}
                      </p>
                      <p className="text-base font-extrabold text-[#0B192C] mt-0.5">
                        {state.analyser.kpi2Value}
                      </p>
                      <p className="text-[11px] text-slate-600">{state.analyser.kpi2Sub}</p>
                    </div>
                    <div className="rounded-xl bg-white border border-[#0F5C6E] px-3.5 py-2.5">
                      <p className="text-[10px] font-extrabold text-[#0F5C6E]">
                        {state.analyser.kpi3Title}
                      </p>
                      <p className="text-base font-extrabold text-[#0B192C] mt-0.5">
                        {state.analyser.kpi3Value}
                      </p>
                      <p className="text-[11px] text-slate-600">{state.analyser.kpi3Sub}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
                    <div className="xl:col-span-7">
                      <IshikawaSvg analyser={state.analyser} />
                    </div>
                    <div className="xl:col-span-5">
                      <ParetoAbcSvg refs={state.criticalRefs} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {state.analyser.fiveWhys.map((fw, i) => {
                      const isLast = i === state.analyser.fiveWhys.length - 1;
                      return (
                        <div
                          key={fw.code}
                          className={`rounded-xl border p-2.5 text-[11px] space-y-1 ${
                            isLast
                              ? 'bg-[#0B192C] text-white border-[#0B192C]'
                              : 'bg-white text-slate-800 border-slate-200'
                          }`}
                        >
                          <p
                            className={`text-[10px] font-extrabold ${
                              isLast ? 'text-amber-300' : 'text-[#0F5C6E]'
                            }`}
                          >
                            {fw.code} · {fw.q}
                          </p>
                          <p className="leading-snug">{fw.a}</p>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] italic text-slate-600">{state.analyser.rigorNote}</p>
                </div>
              )}

            {/* SLIDE 3: DÉCIDER */}
            {slideIndex === 3 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.decider.title,
                'DÉCIDER',
                state.decider.badgeDesc,
                3,
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                  <div className="xl:col-span-7 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0F5C6E] text-white">
                          <th className="py-2 px-3 text-left">Famille / Réf.</th>
                          <th className="py-2 px-3 text-left">Décision</th>
                          <th className="py-2 px-3 text-left">Justification factuelle</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {state.decider.arbitrages.map((a) => (
                          <tr key={a.element}>
                            <td className="py-2.5 px-3 font-bold text-[#0B192C]">{a.element}</td>
                            <td
                              className={`py-2.5 px-3 font-bold ${
                                a.tone === 'sub'
                                  ? 'text-emerald-700'
                                  : a.tone === 'dual'
                                    ? 'text-blue-700'
                                    : a.tone === 'defer'
                                      ? 'text-amber-700'
                                      : 'text-[#0F5C6E]'
                              }`}
                            >
                              {a.decision}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 leading-snug">{a.raison}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="xl:col-span-5 space-y-3">
                    <RiskMatrixGrid items={state.decider.riskMatrix} />

                    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-[#0B192C] text-white">
                            <th className="py-2 px-2.5 text-left">Critère</th>
                            <th className="py-2 px-1.5 text-center">Pds</th>
                            <th className="py-2 px-1.5 text-center">Att.</th>
                            <th className="py-2 px-1.5 text-center">Stock</th>
                            <th className="py-2 px-1.5 text-center bg-[#0F5C6E]">Multi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {state.decider.matrix.map((r) => (
                            <tr key={r.id}>
                              <td className="py-1.5 px-2.5 text-slate-800">{r.criterion}</td>
                              <td className="py-1.5 px-1.5 text-center font-mono">{r.weight}%</td>
                              <td className="py-1.5 px-1.5 text-center font-mono">{r.waitWuhan}</td>
                              <td className="py-1.5 px-1.5 text-center font-mono">{r.stockOnly}</td>
                              <td className="py-1.5 px-1.5 text-center font-mono font-extrabold bg-teal-50 text-[#0F5C6E]">
                                {r.multiSourceDerog}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-slate-100 font-extrabold text-[#0B192C]">
                            <td className="py-2 px-2.5">Score pondéré /5</td>
                            <td className="py-2 px-1.5 text-center font-mono">{matrixTotals.totalWeight}%</td>
                            <td className="py-2 px-1.5 text-center font-mono">{matrixTotals.waitWuhan}</td>
                            <td className="py-2 px-1.5 text-center font-mono">{matrixTotals.stockOnly}</td>
                            <td className="py-2 px-1.5 text-center font-mono bg-[#0F5C6E] text-white">
                              {matrixTotals.multiSourceDerog}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

            {/* SLIDE 4: MISE EN ŒUVRE */}
            {slideIndex === 4 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.miseEnOeuvre.title,
                'MISE EN ŒUVRE',
                state.miseEnOeuvre.badgeDesc,
                4,
                <div className="space-y-4">
                  <CrisisGantt
                    tasks={state.miseEnOeuvre.gantt}
                    title="Plan d’action crise → pérennisation ISO 9001"
                  />
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                      <h5 className="text-xs font-extrabold text-[#0B192C]">
                        QQOQCCP synthétique — Pilotage de crise Supply Chain
                      </h5>
                      <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                        {state.miseEnOeuvre.qqoqccp.map((it) => (
                          <li key={it.q}>
                            <strong className="text-[#0F5C6E]">{it.q}</strong> {it.a}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="lg:col-span-5 bg-[#FFF4E8] border border-amber-400 rounded-xl p-4 space-y-2">
                      <h5 className="text-xs font-extrabold text-amber-950">
                        {state.miseEnOeuvre.ritualTitle}
                      </h5>
                      <ul className="space-y-2 text-xs text-amber-900 leading-relaxed">
                        {state.miseEnOeuvre.ritualSteps.map((st) => (
                          <li key={st}>▸ {st}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

            {/* SLIDE 5: OUTILS (4 états de la chaîne + 8D) */}
            {slideIndex === 5 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.outils.title,
                'OUTILS',
                state.outils.badgeDesc,
                5,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                    {state.outils.chainStates.map((cs) => {
                      const tone = chainToneClasses(cs.tone);
                      return (
                        <div key={cs.step} className={`rounded-xl border overflow-hidden ${tone.wrap}`}>
                          <div className={`px-3 py-2 text-[11px] font-extrabold ${tone.head}`}>
                            {cs.step}. {cs.title} · {cs.period}
                          </div>
                          <div className="p-3 space-y-2">
                            <p className="text-xs text-slate-800 leading-snug">{cs.summary}</p>
                            <p className={`text-[10px] font-extrabold ${tone.metric}`}>{cs.metrics}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    <h5 className="text-xs font-extrabold text-[#0B192C]">
                      Démarche 8D (D0 → D8) — Gestion complète de la crise fournisseur
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {state.outils.eightD.map((st) => (
                        <div
                          key={st.code}
                          className={`rounded-xl border p-3 text-xs space-y-1 ${
                            st.highlight
                              ? 'bg-[#FFF4E8] border-amber-400'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <p className="font-extrabold text-[#0F5C6E]">
                            {st.code} · {st.title}
                          </p>
                          <p className="text-slate-700 leading-snug">{st.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

            {/* SLIDE 6: RÉSULTATS */}
            {slideIndex === 6 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.resultats.title,
                'RÉSULTATS',
                state.resultats.badgeDesc,
                6,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                    <div className="xl:col-span-7 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#0F5C6E] text-white">
                            <th className="py-2.5 px-3 text-left">Indicateur</th>
                            <th className="py-2.5 px-3 text-left">Avant</th>
                            <th className="py-2.5 px-3 text-left">Résultat</th>
                            <th className="py-2.5 px-3 text-left">Preuve</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {state.resultats.rows.map((r) => (
                            <tr key={r.indicator}>
                              <td className="py-2.5 px-3 font-bold text-[#0B192C]">{r.indicator}</td>
                              <td className="py-2.5 px-3 text-slate-600">{r.before}</td>
                              <td
                                className={`py-2.5 px-3 font-extrabold ${
                                  r.highlight
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'text-[#0F5C6E]'
                                }`}
                              >
                                {r.after}
                              </td>
                              <td className="py-2.5 px-3 text-slate-500">{r.proof}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="xl:col-span-5">
                      <DualSourceChartSvg />
                    </div>
                  </div>
                  <p className="text-xs font-medium text-[#0B192C]">{state.resultats.fieldNote}</p>
                  <div className="rounded-xl border border-dashed border-amber-500 bg-[#FFF4E8] px-4 py-3 text-xs text-amber-900">
                    {state.resultats.pendingNote}
                  </div>
                </div>
              )}

            {/* SLIDE 7: RECUL */}
            {slideIndex === 7 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.recul.title,
                'RECUL',
                state.recul.badgeDesc,
                7,
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {[
                      { title: 'Réussites', body: state.recul.successes, head: 'bg-[#0F5C6E]' },
                      { title: 'Limites assumées', body: state.recul.limits, head: 'bg-[#D95D1E]' },
                      { title: 'Ce que je ferais aujourd’hui', body: state.recul.today, head: 'bg-[#0B192C]' },
                    ].map((c) => (
                      <div key={c.title} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div className={`${c.head} text-white px-3.5 py-2.5 text-xs font-extrabold`}>
                          {c.title}
                        </div>
                        <p className="p-3.5 text-xs text-slate-700 leading-relaxed">{c.body}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border-2 border-[#0F5C6E] bg-white px-5 py-4 text-center font-serif italic font-bold text-[#0B192C] text-sm">
                    {state.recul.quote}
                  </div>
                  <div className="rounded-xl bg-[#E6F2F4] border border-[#0F5C6E]/40 p-4 space-y-1.5 text-xs">
                    <p className="font-extrabold text-[#0F5C6E]">
                      Regard académique UTT · {state.recul.academicNotions}
                    </p>
                    <p className="text-slate-800">
                      <strong>Sur le terrain :</strong> {state.recul.terrainAction}
                    </p>
                    <p className="text-slate-800">
                      <strong>Version formelle GI :</strong> {state.recul.todayUpgrade}
                    </p>
                  </div>
                </div>
              )}

            {/* SLIDE 8: COMPÉTENCES */}
            {slideIndex === 8 &&
              slideChrome(
                `${state.meta.eyebrow} · VERSION LIGHT`,
                state.competences.title,
                'COMPÉTENCES',
                state.competences.badgeDesc,
                8,
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#0F5C6E] text-white">
                        <th className="py-2.5 px-3 text-left">Bloc RNCP37743</th>
                        <th className="py-2.5 px-3 text-center">Niveau</th>
                        <th className="py-2.5 px-3 text-left">Ce que j’ai fait</th>
                        <th className="py-2.5 px-3 text-left">Preuve associée</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.competences.blocks.map((b) => (
                        <tr key={b.code}>
                          <td className="py-2.5 px-3 font-extrabold text-[#0B192C] whitespace-nowrap">
                            {b.code} · {b.label}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                                b.level === 'Dominant'
                                  ? 'bg-[#0B192C] text-white'
                                  : 'bg-[#E6F2F4] text-[#0F5C6E]'
                              }`}
                            >
                              {b.level}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 leading-snug">{b.action}</td>
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{b.proof}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </div>
        )}

        {/* TAB 3: EDITABLE TOOLS & PDF PROOFS */}
        {tab === 'tools' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <h4 className="text-sm font-extrabold text-[#0B192C] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#D95D1E]" />
                  Matrice de décision pondérée (/5 — modifiable en direct)
                </h4>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#0F5C6E] text-white">
                        <th className="py-2 px-2.5 text-left">Critère</th>
                        <th className="py-2 px-1.5 text-center w-16">Pds %</th>
                        <th className="py-2 px-1.5 text-center w-16">Attendre</th>
                        <th className="py-2 px-1.5 text-center w-16">Stock seul</th>
                        <th className="py-2 px-1.5 text-center w-20 bg-[#0B192C]">Multi + Dérog.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {state.decider.matrix.map((mx, idx) => (
                        <tr key={mx.id}>
                          <td className="py-2 px-2.5 font-medium text-slate-900">{mx.criterion}</td>
                          <td className="py-1.5 px-1 text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={mx.weight}
                              onChange={(e) => {
                                const matrix = [...state.decider.matrix];
                                matrix[idx] = { ...mx, weight: Number(e.target.value) || 0 };
                                setState((prev) => ({
                                  ...prev,
                                  decider: { ...prev.decider, matrix },
                                }));
                              }}
                              className="w-12 text-center font-mono bg-slate-50 border border-slate-200 rounded py-0.5"
                            />
                          </td>
                          {(['waitWuhan', 'stockOnly', 'multiSourceDerog'] as const).map((field) => (
                            <td
                              key={field}
                              className={`py-1.5 px-1 text-center ${
                                field === 'multiSourceDerog' ? 'bg-teal-50' : ''
                              }`}
                            >
                              <input
                                type="number"
                                min={0}
                                max={5}
                                value={mx[field]}
                                onChange={(e) => {
                                  const matrix = [...state.decider.matrix];
                                  matrix[idx] = {
                                    ...mx,
                                    [field]: Math.min(5, Math.max(0, Number(e.target.value) || 0)),
                                  };
                                  setState((prev) => ({
                                    ...prev,
                                    decider: { ...prev.decider, matrix },
                                  }));
                                }}
                                className="w-11 text-center font-mono font-bold border border-slate-200 rounded py-0.5 bg-white"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr className="bg-slate-100 font-extrabold text-[#0B192C]">
                        <td className="py-2 px-2.5">Score pondéré /5</td>
                        <td className="py-2 px-1 text-center font-mono">{matrixTotals.totalWeight}%</td>
                        <td className="py-2 px-1 text-center font-mono">{matrixTotals.waitWuhan}</td>
                        <td className="py-2 px-1 text-center font-mono">{matrixTotals.stockOnly}</td>
                        <td className="py-2 px-1 text-center font-mono bg-[#0F5C6E] text-white">
                          {matrixTotals.multiSourceDerog}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="xl:col-span-5">
                <RiskMatrixGrid items={state.decider.riskMatrix} />
              </div>
            </div>

            {/* Source PDFs List */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-[#0B192C] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Preuves &amp; documents sources rattachés ({MISSION2_SOURCE_PDFS.length} PDF)
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {MISSION2_SOURCE_PDFS.map((pdf) => (
                  <a
                    key={pdf.id}
                    href={pdf.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                            pdf.category === 'Preuve 2022'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : pdf.category === 'Schéma'
                                ? 'bg-sky-50 text-sky-800 border-sky-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {pdf.category}
                        </span>
                        <span className="text-xs font-extrabold text-[#0B192C] truncate">
                          {pdf.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{pdf.note}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-sky-700 shrink-0 mt-1" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PDF Sources Modal */}
      {showPdfModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setShowPdfModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-300 max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B192C] text-white flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold">
                  Sources PDF rattachées — Mission 2 Supply Chain
                </h4>
                <p className="text-[11px] text-slate-300">
                  Cliquez sur un fichier pour l’ouvrir dans un nouvel onglet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPdfModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {MISSION2_SOURCE_PDFS.map((pdf) => (
                <a
                  key={pdf.id}
                  href={pdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:bg-sky-50/60 hover:border-sky-300 transition-colors"
                >
                  <div>
                    <p className="text-xs font-extrabold text-[#0B192C]">{pdf.label}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">{pdf.note}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

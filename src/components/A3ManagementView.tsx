import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Link2,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import {
  A3_METHOD_STEPS,
  A3_SHEETS_2025,
  ACTION_STATUS_META,
  MONTHS_SHORT,
  type A3ActionStatus,
  type A3SheetData,
} from '../data/qualityAndA3Data';
import type { BuiltinRouteId } from '../types/app';

export type A3TabId = 'sheets' | 'method' | 'synthesis';

interface A3ManagementViewProps {
  initialTab?: A3TabId;
  initialSheetId?: string;
  tabNonce?: number;
  onNavigate?: (route: BuiltinRouteId) => void;
}

function healthClasses(health?: 'good' | 'warn' | 'bad' | 'neutral'): string {
  if (health === 'good') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (health === 'warn') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (health === 'bad') return 'bg-rose-50 text-rose-800 border-rose-200';
  return 'bg-slate-50 text-slate-600 border-slate-200';
}

export function A3ManagementView({
  initialTab = 'sheets',
  initialSheetId = 'a3-strategie',
  tabNonce = 0,
  onNavigate,
}: A3ManagementViewProps) {
  const [activeTab, setActiveTab] = useState<A3TabId>(initialTab);
  const [selectedSheetId, setSelectedSheetId] = useState<string>(initialSheetId);
  const [statusFilter, setStatusFilter] = useState<'all' | A3ActionStatus>('all');
  const [previewOriginal, setPreviewOriginal] = useState<A3SheetData | null>(null);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialSheetId) setSelectedSheetId(initialSheetId);
  }, [initialTab, initialSheetId, tabNonce]);

  const sheet =
    A3_SHEETS_2025.find((s) => s.id === selectedSheetId) ?? A3_SHEETS_2025[0];

  const filteredActions = useMemo(() => {
    if (statusFilter === 'all') return sheet.actions;
    return sheet.actions.filter((a) => a.status === statusFilter);
  }, [sheet, statusFilter]);

  const sheetStats = useMemo(() => {
    const counts = { done: 0, on_track: 0, at_risk: 0, late: 0, planned: 0 };
    for (const a of sheet.actions) counts[a.status] += 1;
    return counts;
  }, [sheet]);

  const globalStats = useMemo(() => {
    const counts = { total: 0, done: 0, on_track: 0, at_risk: 0, late: 0, planned: 0 };
    for (const s of A3_SHEETS_2025) {
      for (const a of s.actions) {
        counts.total += 1;
        counts[a.status] += 1;
      }
    }
    return counts;
  }, []);

  return (
    <div className="min-h-screen bg-[#E6ECF4] pb-12">
      {/* Header */}
      <div className="bg-[#0B192C] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Pro Perso · Pilotage Lean &amp; Hoshin Kanri</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Démarche A3 &amp; Planches 2025
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              Les 6 planches Excel RUNIPSYS 2025 remises au propre (fini les bulles jaunes et flèches croisées !), la méthode A3 Lean/PDCA et les liens directs vers les normes ISO et vos modules techniques.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-right">
              <div className="text-[11px] text-slate-400 font-semibold">Portefeuille 6 A3</div>
              <div className="text-sm font-extrabold font-mono text-white">
                {globalStats.total} actions · <span className="text-rose-400">{globalStats.late} retard</span>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('quality-iso')}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Qualité &amp; Normes ISO</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {(
            [
              { id: 'sheets', label: 'Planches A3 2025 (6 au propre)', icon: Layers },
              { id: 'method', label: 'Démarche A3 (Méthode Lean)', icon: BookOpen },
              { id: 'synthesis', label: 'Synthèse & Parallèles', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-400 text-white bg-white/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {/* TAB 1: CLEANED-UP 6 A3 SHEETS */}
        {activeTab === 'sheets' && (
          <>
            {/* Selector bar matching the Excel sheet tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {A3_SHEETS_2025.map((s) => {
                const active = s.id === sheet.id;
                const lateCount = s.actions.filter((a) => a.status === 'late').length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSheetId(s.id);
                      setStatusFilter('all');
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-md'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.accentColor }}
                    />
                    <span>{s.shortLabel}</span>
                    {lateCount > 0 && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          active ? 'bg-rose-500/30 text-rose-200' : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {lateCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Clean A3 Sheet Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="h-1.5 w-full" style={{ backgroundColor: sheet.accentColor }} />
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className="font-mono font-extrabold text-white px-2 py-0.5 rounded"
                        style={{ backgroundColor: sheet.accentColor }}
                      >
                        Onglet : {sheet.tabName}
                      </span>
                      <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded">
                        Année {sheet.year}
                      </span>
                      <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded">
                        Pilote : <strong>{sheet.pilot}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded">
                        <Calendar className="w-3 h-3" />
                        Suivi : {sheet.cadence}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      {sheet.title}
                    </h2>
                    <p className="text-sm text-slate-700 leading-relaxed">{sheet.context}</p>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewOriginal(sheet)}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-slate-600" />
                      <span>Comparer avec l’image Excel originale</span>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded border bg-emerald-50 text-emerald-700 border-emerald-200 font-bold">
                        {sheetStats.on_track + sheetStats.done} OK
                      </span>
                      <span className="px-2 py-0.5 rounded border bg-amber-50 text-amber-800 border-amber-200 font-bold">
                        {sheetStats.at_risk} Risque
                      </span>
                      <span className="px-2 py-0.5 rounded border bg-rose-50 text-rose-800 border-rose-200 font-bold">
                        {sheetStats.late} Retard
                      </span>
                    </div>
                  </div>
                </div>

                {/* Objectives */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    <Target className="w-3.5 h-3.5" />
                    Objectifs clés {sheet.year}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {sheet.objectives.map((obj) => (
                      <div key={obj} className="flex items-start gap-2 text-sm text-slate-800">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: sheet.accentColor }}
                        />
                        <span>{obj}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* KPIs Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Indicateurs &amp; Situation Actuelle (2023 → 2025)
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Suivi mensuel J → D
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[980px] text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-bold w-60">Indicateur</th>
                      <th className="py-2.5 px-2 font-bold text-center">2023</th>
                      <th className="py-2.5 px-2 font-bold text-center">2024</th>
                      <th className="py-2.5 px-2 font-bold text-center bg-sky-50 text-sky-900">
                        Obj. 2025
                      </th>
                      {MONTHS_SHORT.map((m, idx) => (
                        <th key={`${m}-${idx}`} className="py-2.5 px-1.5 font-mono font-bold text-center w-12">
                          {m}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 font-bold">Lecture</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sheet.kpis.map((kpi) => (
                      <tr key={kpi.label} className="hover:bg-slate-50 align-middle">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {kpi.label}
                          {kpi.unit && (
                            <span className="ml-1 text-[10px] font-mono text-slate-500">
                              ({kpi.unit})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-slate-600">
                          {kpi.y2023 ?? '—'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-slate-700 font-semibold">
                          {kpi.y2024 ?? '—'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-extrabold bg-sky-50/70 text-sky-900">
                          {kpi.target2025 ?? '—'}
                        </td>
                        {kpi.monthly.map((val, idx) => (
                          <td
                            key={idx}
                            className={`py-2.5 px-1 text-center font-mono text-[11px] ${
                              val ? 'font-bold text-slate-900' : 'text-slate-300'
                            }`}
                          >
                            {val ?? '·'}
                          </td>
                        ))}
                        <td className="py-2.5 px-3">
                          {kpi.totalOrNote ? (
                            <span
                              className={`inline-block text-[11px] leading-snug px-2 py-1 rounded border ${healthClasses(
                                kpi.health
                              )}`}
                            >
                              {kpi.totalOrNote}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Action Plan & Clean Gantt */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Plan d’actions &amp; Gantt mensuel (notes Excel nettoyées)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chaque bulle jaune et flèche croisée est replacée proprement en face de son action.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Toutes (${sheet.actions.length})` },
                      { id: 'on_track', label: 'À l’heure' },
                      { id: 'at_risk', label: 'À risque' },
                      { id: 'late', label: 'Retard' },
                      { id: 'planned', label: 'Planifié' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold border cursor-pointer transition-colors ${
                        statusFilter === f.id
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[980px] text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-bold w-20">Code</th>
                      <th className="py-2.5 px-3 font-bold w-64">Action</th>
                      <th className="py-2.5 px-2 font-bold text-center w-20">Pilote</th>
                      <th className="py-2.5 px-2 font-bold text-center w-32">Statut</th>
                      <th className="py-2.5 px-2 font-bold w-64">
                        <div className="grid grid-cols-12 text-center font-mono text-[10px]">
                          {MONTHS_SHORT.map((m, i) => (
                            <span key={`${m}-${i}`}>{m}</span>
                          ))}
                        </div>
                      </th>
                      <th className="py-2.5 px-3 font-bold">Note terrain mise au propre</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredActions.map((act) => {
                      const meta = ACTION_STATUS_META[act.status];
                      const startPct = ((act.startMonth - 1) / 12) * 100;
                      const widthPct = ((act.endMonth - act.startMonth + 1) / 12) * 100;
                      return (
                        <tr key={act.id} className="hover:bg-slate-50 align-top">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-mono font-extrabold text-slate-900">{act.code}</div>
                            <div className="text-[10px] font-bold text-slate-500">{act.group}</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{act.title}</div>
                            {act.linkedRoute && onNavigate && (
                              <button
                                type="button"
                                onClick={() => onNavigate(act.linkedRoute!)}
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900 cursor-pointer"
                              >
                                <Link2 className="w-3 h-3" />
                                <span>Ouvrir le module lié</span>
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 whitespace-nowrap">
                            {act.owner}
                          </td>
                          <td className="py-3 px-2 text-center">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded border whitespace-nowrap ${meta.badgeClass}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3 px-2 align-middle">
                            <div className="relative h-5 rounded bg-slate-100 border border-slate-200 overflow-hidden">
                              <div className="absolute inset-0 grid grid-cols-12 pointer-events-none">
                                {MONTHS_SHORT.map((_, idx) => (
                                  <div key={idx} className="border-r border-slate-200/70 last:border-r-0" />
                                ))}
                              </div>
                              <div
                                className={`absolute top-1 bottom-1 rounded-sm border ${meta.barClass}`}
                                style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-700 leading-relaxed">
                            {act.cleanNote}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredActions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500 text-xs">
                          Aucune action ne correspond à ce filtre sur cette planche.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Extra Structured Tables (CA breakdown, Historique BE, Pareto QC) */}
            {sheet.extraTables?.map((tbl) => {
              const maxBarVal =
                tbl.barsColumn !== undefined
                  ? Math.max(
                      1,
                      ...tbl.rows.map((r) => Number(r[tbl.barsColumn!].replace(/[^\d.]/g, '')) || 0)
                    )
                  : 1;
              return (
                <div
                  key={tbl.title}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-slate-200">
                    <h3 className="text-sm font-extrabold text-slate-900">{tbl.title}</h3>
                    {tbl.subtitle && <p className="text-xs text-slate-500">{tbl.subtitle}</p>}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                          {tbl.headers.map((h) => (
                            <th key={h} className="py-2.5 px-4 font-bold">
                              {h}
                            </th>
                          ))}
                          {tbl.barsColumn !== undefined && (
                            <th className="py-2.5 px-4 font-bold w-56">Poids relatif (Pareto)</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {tbl.rows.map((row, idx) => {
                          const rawNum =
                            tbl.barsColumn !== undefined
                              ? Number(row[tbl.barsColumn].replace(/[^\d.]/g, '')) || 0
                              : 0;
                          const pct = maxBarVal > 0 ? Math.round((rawNum / maxBarVal) * 100) : 0;
                          return (
                            <tr key={idx} className="hover:bg-slate-50">
                              {row.map((cell, ci) => (
                                <td
                                  key={ci}
                                  className={`py-2.5 px-4 ${
                                    ci === 0
                                      ? 'font-bold text-slate-900 whitespace-nowrap'
                                      : tbl.barsColumn === ci
                                      ? 'font-mono font-extrabold text-rose-700 whitespace-nowrap'
                                      : 'text-slate-700'
                                  }`}
                                >
                                  {tbl.barsColumn === ci ? `${cell} €` : cell}
                                </td>
                              ))}
                              {tbl.barsColumn !== undefined && (
                                <td className="py-2.5 px-4">
                                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-rose-500"
                                      style={{ width: `${Math.max(2, pct)}%` }}
                                    />
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}

            {/* Highlights + SWOT + Cross-links */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Faits marquants &amp; synthèse
                </h3>
                <ul className="space-y-2 text-sm text-slate-800">
                  {sheet.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                        style={{ backgroundColor: sheet.accentColor }}
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  SWOT &amp; Risques / Opportunités
                </h3>
                <div>
                  <div className="text-[11px] font-extrabold text-emerald-700 mb-1">
                    Forces / Opportunités (ce qui aide)
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {sheet.swot.strengthsOrOpportunities.map((item) => (
                      <li key={item}>+ {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="pt-1 border-t border-slate-100">
                  <div className="text-[11px] font-extrabold text-rose-700 mb-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Risques / Menaces (ce qui freine)
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {sheet.swot.risksOrThreats.map((item) => (
                      <li key={item}>− {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-[#0B192C] text-white rounded-2xl p-5 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  Rapprochements ISO, VAE &amp; Modules
                </h3>
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Normes ISO liées</div>
                  <div className="flex flex-wrap gap-1.5">
                    {sheet.isoLinks.map((iso) => (
                      <span
                        key={iso}
                        className="text-[11px] font-semibold bg-white/10 border border-white/15 px-2 py-0.5 rounded"
                      >
                        {iso}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400">VAE UTT RNCP 37743</div>
                  <div className="flex flex-wrap gap-1.5">
                    {sheet.vaeLinks.map((v) => (
                      <span
                        key={v}
                        className="text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-2 py-0.5 rounded"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="pt-2 space-y-1.5">
                  {sheet.crossLinks.map((link) => (
                    <button
                      key={`${link.route}-${link.label}`}
                      type="button"
                      onClick={() => onNavigate?.(link.route)}
                      className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>{link.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 2: A3 METHODOLOGY GUIDE */}
        {activeTab === 'method' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                <GitBranch className="w-4 h-4" />
                <span>Méthode Toyota Lean · PDCA sur une seule page</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                La démarche A3 : structurer, décider et piloter sans se noyer
              </h2>
              <p className="text-sm text-slate-700 max-w-4xl leading-relaxed">
                Un <strong>A3</strong> (format papier 297 × 420 mm) raconte toute une histoire managériale ou de résolution de problème <strong>en une seule vue</strong> : à gauche le diagnostic factuel (<em>Plan</em>), à droite le plan d’actions, le suivi et la standardisation (<em>Do / Check / Act</em>). En <strong>Hoshin Kanri</strong>, l’A3 Stratégie se décline en cascade vers les A3 de chaque service (R&amp;D, BE/Rhéo, Achats, Montage, QC).
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
                <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-800 border border-slate-200">
                  A3 Stratégie (Direction)
                </span>
                <span className="text-slate-400 self-center">→</span>
                <span className="px-2.5 py-1 rounded bg-sky-50 text-sky-800 border border-sky-200">
                  R&amp;D &amp; STD
                </span>
                <span className="px-2.5 py-1 rounded bg-teal-50 text-teal-800 border border-teal-200">
                  Rhéologie &amp; BE
                </span>
                <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  Achats &amp; Logistique
                </span>
                <span className="px-2.5 py-1 rounded bg-purple-50 text-purple-800 border border-purple-200">
                  Montage PT/IT
                </span>
                <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                  QC &amp; Audits
                </span>
              </div>
            </div>

            {/* 2-column Anatomy of an A3 sheet */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {(['left', 'right'] as const).map((col) => (
                <div key={col} className="space-y-3">
                  <div className="px-3 py-2 rounded-lg bg-[#0B192C] text-white text-xs font-extrabold uppercase tracking-wider">
                    {col === 'left'
                      ? 'Colonne gauche · Comprendre & Analyser (PLAN)'
                      : 'Colonne droite · Agir, Vérifier & Standardiser (DO / CHECK / ACT)'}
                  </div>
                  {A3_METHOD_STEPS.filter((st) => st.column === col).map((step) => (
                    <div
                      key={step.number}
                      className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-[#0B192C] text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                            {step.number}
                          </span>
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-900">{step.title}</h3>
                            <div className="text-[11px] font-semibold text-slate-500">
                              {step.question}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 shrink-0">
                          {step.pdca} · {step.isoClause}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{step.whatToPut}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 text-emerald-900">
                          <strong>À faire :</strong> {step.goodPractice}
                        </div>
                        <div className="bg-rose-50 border border-rose-200 rounded-lg p-2 text-rose-900">
                          <strong>À éviter :</strong> {step.badPractice}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {step.linkedTools.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CROSS-A3 SYNTHESIS & PARALLELS */}
        {activeTab === 'synthesis' && (
          <div className="space-y-5">
            {/* Global KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Planches A3', value: A3_SHEETS_2025.length, cls: 'text-slate-900' },
                { label: 'Actions totales', value: globalStats.total, cls: 'text-slate-900' },
                { label: 'À l’heure / Fait', value: globalStats.on_track + globalStats.done, cls: 'text-emerald-700' },
                { label: 'À risque', value: globalStats.at_risk, cls: 'text-amber-700' },
                { label: 'En retard / Critique', value: globalStats.late, cls: 'text-rose-700' },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="text-[11px] font-bold text-slate-500">{kpi.label}</div>
                  <div className={`text-2xl font-extrabold font-mono mt-1 ${kpi.cls}`}>
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Matrix across all 6 A3 */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Tableau de santé des 6 planches A3 2025
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-4 font-bold">Planche A3</th>
                      <th className="py-2.5 px-3 font-bold">Pilote</th>
                      <th className="py-2.5 px-3 font-bold">Cadence</th>
                      <th className="py-2.5 px-3 font-bold w-48">Répartition statuts</th>
                      <th className="py-2.5 px-3 font-bold">Alerte prioritaire</th>
                      <th className="py-2.5 px-3 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {A3_SHEETS_2025.map((s) => {
                      const total = s.actions.length;
                      const ok = s.actions.filter((a) => a.status === 'on_track' || a.status === 'done').length;
                      const risk = s.actions.filter((a) => a.status === 'at_risk').length;
                      const late = s.actions.filter((a) => a.status === 'late').length;
                      const plan = s.actions.filter((a) => a.status === 'planned').length;
                      return (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                              style={{ backgroundColor: s.accentColor }}
                            />
                            {s.shortLabel}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                            {s.pilot}
                          </td>
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{s.cadence}</td>
                          <td className="py-3 px-3">
                            <div className="flex h-3 w-full rounded overflow-hidden bg-slate-200">
                              <div className="bg-emerald-500" style={{ width: `${(ok / total) * 100}%` }} />
                              <div className="bg-amber-400" style={{ width: `${(risk / total) * 100}%` }} />
                              <div className="bg-rose-500" style={{ width: `${(late / total) * 100}%` }} />
                              <div className="bg-slate-400" style={{ width: `${(plan / total) * 100}%` }} />
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 mt-1">
                              {ok} OK · {risk} risque · {late} retard · {plan} plan.
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-700 max-w-xs">
                            {s.actions.find((a) => a.status === 'late')?.title ??
                              s.actions.find((a) => a.status === 'at_risk')?.title ??
                              'Pilotage nominal'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSheetId(s.id);
                                setActiveTab('sheets');
                              }}
                              className="text-sky-700 hover:text-sky-900 font-bold cursor-pointer"
                            >
                              Ouvrir →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Parallel Bridges */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  title: 'A3 ↔ ISO 9001 / 14001 / IATF',
                  text: 'Un A3 bien tenu couvre à lui seul les preuves §4 (contexte), §6 (risques/objectifs), §8 (plan d’action), §9 (KPIs) et §10 (actions correctives).',
                  cta: 'Ouvrir Qualité & ISO',
                  route: 'quality-iso' as BuiltinRouteId,
                },
                {
                  title: 'A3 ↔ Outils Lean & Méthodologie',
                  text: 'Utilisez Pareto sur les coûts FNC (1 100 € sur 310410/420), Kraljic sur les fournisseurs clés Achats et 8D sur les récidives SAV Megatech.',
                  cta: 'Ouvrir Méthodologie',
                  route: 'methodology' as BuiltinRouteId,
                },
                {
                  title: 'A3 ↔ VAE Ingénieur UTT',
                  text: 'Vos 6 planches prouvent en entretien votre maîtrise transverse : stratégie, R&D/PI, rhéologie, supply chain CN/EU, PT/IT et qualité.',
                  cta: 'Ouvrir CV & VAE',
                  route: 'cv-profile' as BuiltinRouteId,
                },
              ].map((b) => (
                <div
                  key={b.title}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <h4 className="text-sm font-extrabold text-slate-900">{b.title}</h4>
                    <p className="text-xs text-slate-700 leading-relaxed">{b.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate?.(b.route)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700 hover:text-sky-900 cursor-pointer self-start"
                  >
                    <span>{b.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal: Original Excel Screenshot Lightbox */}
      {previewOriginal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewOriginal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Image Excel originale · {previewOriginal.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Onglet « {previewOriginal.tabName} » — conservée pour référence face à la version mise au propre.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOriginal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
              <img
                src={previewOriginal.originalImagePath}
                alt={`Planche Excel originale ${previewOriginal.title}`}
                className="max-w-full h-auto rounded-lg border border-slate-300 shadow-sm bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

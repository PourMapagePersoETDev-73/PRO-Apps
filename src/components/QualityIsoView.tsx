import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  Link2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  HLS_CLAUSES,
  ISO_STANDARDS,
  type IsoStandardItem,
  type PdcaPhase,
} from '../data/qualityAndA3Data';
import type { BuiltinRouteId } from '../types/app';

export type QualityIsoTabId = 'standards' | 'hls-pdca' | 'audit';

interface QualityIsoViewProps {
  initialTab?: QualityIsoTabId;
  initialStandardId?: string;
  tabNonce?: number;
  onNavigate?: (route: BuiltinRouteId) => void;
}

const CHECKLIST_STORAGE_KEY = 'quality_iso_audit_checks_v1';

const PDCA_META: Record<PdcaPhase, { label: string; color: string; bg: string; border: string; desc: string }> = {
  Plan: {
    label: 'PLAN · Planifier',
    color: 'text-sky-800',
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    desc: 'Contexte, parties intéressées, risques & objectifs',
  },
  Do: {
    label: 'DO · Réaliser',
    color: 'text-emerald-800',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    desc: 'Support, ressources, conception, achats & production',
  },
  Check: {
    label: 'CHECK · Vérifier',
    color: 'text-amber-800',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    desc: 'Indicateurs, audits internes, capabilité & revue',
  },
  Act: {
    label: 'ACT · Agir',
    color: 'text-rose-800',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    desc: 'FNC, actions correctives (8D) & amélioration continue',
  },
};

function PdcaWheelSvg({ activePhase, onSelect }: { activePhase: PdcaPhase | null; onSelect: (p: PdcaPhase) => void }) {
  const segments: { phase: PdcaPhase; path: string; labelX: number; labelY: number; fill: string }[] = [
    { phase: 'Plan', path: 'M100,100 L100,14 A86,86 0 0,1 186,100 Z', labelX: 138, labelY: 62, fill: '#0284C7' },
    { phase: 'Do', path: 'M100,100 L186,100 A86,86 0 0,1 100,186 Z', labelX: 138, labelY: 142, fill: '#059669' },
    { phase: 'Check', path: 'M100,100 L100,186 A86,86 0 0,1 14,100 Z', labelX: 62, labelY: 142, fill: '#D97706' },
    { phase: 'Act', path: 'M100,100 L14,100 A86,86 0 0,1 100,14 Z', labelX: 62, labelY: 62, fill: '#DC2626' },
  ];

  return (
    <svg viewBox="0 0 200 200" className="w-48 h-48 mx-auto select-none">
      {segments.map((seg) => {
        const isActive = activePhase === seg.phase;
        return (
          <g
            key={seg.phase}
            onClick={() => onSelect(seg.phase)}
            className="cursor-pointer transition-opacity"
            opacity={activePhase && !isActive ? 0.35 : 1}
          >
            <path d={seg.path} fill={seg.fill} stroke="#ffffff" strokeWidth="3" />
            <text
              x={seg.labelX}
              y={seg.labelY}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#FFFFFF"
              fontSize="13"
              fontWeight="800"
            >
              {seg.phase}
            </text>
          </g>
        );
      })}
      <circle cx="100" cy="100" r="32" fill="#0B192C" stroke="#FFFFFF" strokeWidth="3" />
      <text x="100" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
        PDCA
      </text>
      <text x="100" y="110" textAnchor="middle" fill="#93C5FD" fontSize="8" fontWeight="600">
        Deming / HLS
      </text>
    </svg>
  );
}

export function QualityIsoView({
  initialTab = 'standards',
  initialStandardId = 'iso-9001',
  tabNonce = 0,
  onNavigate,
}: QualityIsoViewProps) {
  const [activeTab, setActiveTab] = useState<QualityIsoTabId>(initialTab);
  const [selectedId, setSelectedId] = useState<string>(initialStandardId);
  const [domainFilter, setDomainFilter] = useState<string>('Tous');
  const [activePdca, setActivePdca] = useState<PdcaPhase | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialStandardId) setSelectedId(initialStandardId);
  }, [initialTab, initialStandardId, tabNonce]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // ignore storage errors
    }
  }, [checkedItems]);

  const domains = useMemo(() => ['Tous', ...Array.from(new Set(ISO_STANDARDS.map((s) => s.domain)))], []);

  const filteredStandards = useMemo(() => {
    if (domainFilter === 'Tous') return ISO_STANDARDS;
    return ISO_STANDARDS.filter((s) => s.domain === domainFilter);
  }, [domainFilter]);

  const selectedStandard: IsoStandardItem =
    ISO_STANDARDS.find((s) => s.id === selectedId) ?? ISO_STANDARDS[0];

  const allChecklistItems = useMemo(
    () =>
      ISO_STANDARDS.flatMap((std) =>
        std.auditChecklist.map((item) => ({
          ...item,
          standardId: std.id,
          standardCode: std.code,
          accentColor: std.accentColor,
        }))
      ),
    []
  );

  const globalAuditStats = useMemo(() => {
    const total = allChecklistItems.length;
    const checked = allChecklistItems.filter((i) => checkedItems[i.id]).length;
    return { total, checked, pct: total ? Math.round((checked / total) * 100) : 0 };
  }, [allChecklistItems, checkedItems]);

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#E6ECF4] pb-12">
      {/* Header */}
      <div className="bg-[#0B192C] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Pro Perso · Management de la Qualité</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Qualité &amp; Normes ISO
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              ISO 9001, 14001, 45001, IATF 16949, 50001, 19011, 13485 &amp; 27001 — expliquées simplement, structurées en HLS/PDCA et reliées directement à vos planches A3 et outils terrain.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="bg-slate-800/80 border border-slate-700 rounded-lg px-3 py-2 text-right">
              <div className="text-[11px] text-slate-400 font-semibold">Auto-audit QSE</div>
              <div className="text-base font-extrabold text-emerald-400 font-mono">
                {globalAuditStats.checked}/{globalAuditStats.total} ({globalAuditStats.pct}%)
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('a3-management')}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Voir Démarche A3 &amp; 2025</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {(
            [
              { id: 'standards', label: 'Normes principales (8)', icon: ShieldCheck },
              { id: 'hls-pdca', label: 'Matrice HLS & Roue PDCA', icon: Layers },
              { id: 'audit', label: 'Checklist Audit & Liens sujets', icon: ClipboardCheck },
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
                    ? 'border-sky-400 text-white bg-white/5'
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* TAB 1: STANDARDS CATALOG */}
        {activeTab === 'standards' && (
          <>
            {/* Domain filters */}
            <div className="flex flex-wrap items-center gap-2">
              {domains.map((dom) => (
                <button
                  key={dom}
                  type="button"
                  onClick={() => setDomainFilter(dom)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    domainFilter === dom
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {dom}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left selector list */}
              <div className="lg:col-span-4 space-y-2.5">
                {filteredStandards.map((std) => {
                  const active = std.id === selectedStandard.id;
                  const doneCount = std.auditChecklist.filter((c) => checkedItems[c.id]).length;
                  return (
                    <button
                      key={std.id}
                      type="button"
                      onClick={() => setSelectedId(std.id)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-white border-sky-600 shadow-md ring-1 ring-sky-600/20'
                          : 'bg-white/90 border-slate-200 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: std.accentColor }}
                            />
                            <span className="font-mono text-sm font-extrabold text-slate-900">
                              {std.code}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-700 mt-1">
                            {std.title}
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {std.shortTag}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{std.certification}</span>
                        <span className="font-mono font-bold text-emerald-700">
                          Audit {doneCount}/{std.auditChecklist.length}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right detail sheet */}
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: selectedStandard.accentColor }}
                  />
                  <div className="p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="font-mono text-xs font-extrabold text-white px-2.5 py-1 rounded"
                            style={{ backgroundColor: selectedStandard.accentColor }}
                          >
                            {selectedStandard.code}
                          </span>
                          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            {selectedStandard.certification}
                          </span>
                          <span className="text-xs text-slate-500">
                            Révision : {selectedStandard.revision}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                          {selectedStandard.title}
                        </h2>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {selectedStandard.summary}
                    </p>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Pourquoi c’est clé en plasturgie / industrie
                      </div>
                      <p className="text-sm text-slate-800">{selectedStandard.whyItMatters}</p>
                    </div>

                    {/* Key principles */}
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Principes fondamentaux
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedStandard.keyPrinciples.map((p) => (
                          <div
                            key={p}
                            className="flex items-start gap-2 text-sm text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-2"
                          >
                            <CheckCircle2
                              className="w-4 h-4 shrink-0 mt-0.5"
                              style={{ color: selectedStandard.accentColor }}
                            />
                            <span>{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* PDCA 4-box mapping */}
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Lecture PDCA de la norme
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(['Plan', 'Do', 'Check', 'Act'] as PdcaPhase[]).map((phase) => {
                          const meta = PDCA_META[phase];
                          return (
                            <div
                              key={phase}
                              className={`rounded-xl border p-3.5 ${meta.bg} ${meta.border}`}
                            >
                              <div className={`text-xs font-extrabold ${meta.color}`}>
                                {meta.label}
                              </div>
                              <p className="text-xs sm:text-sm text-slate-800 mt-1">
                                {selectedStandard.pdcaHighlights[phase]}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Documents / Proofs */}
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        Preuves &amp; documents attendus en audit
                      </h3>
                      <ul className="space-y-1.5 text-sm text-slate-700">
                        {selectedStandard.keyDocuments.map((doc) => (
                          <li key={doc} className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                            <span>{doc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Runipsys Parallel */}
                    <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3">
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-sky-800">
                          Rapprochement direct avec vos sujets &amp; A3 2025
                        </div>
                        <p className="text-sm text-slate-800 mt-1">
                          {selectedStandard.runipsysParallel}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {selectedStandard.crossLinks.map((link) => (
                          <button
                            key={`${link.route}-${link.label}`}
                            type="button"
                            onClick={() => onNavigate?.(link.route)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-sky-300 hover:border-sky-500 text-xs font-bold text-sky-900 shadow-sm transition-colors cursor-pointer"
                            title={link.reason}
                          >
                            <Link2 className="w-3.5 h-3.5 text-sky-600" />
                            <span>{link.label}</span>
                            {link.badge && (
                              <span className="text-[10px] font-mono bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded">
                                {link.badge}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Mini Audit Checklist for selected standard */}
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Auto-contrôle rapide · {selectedStandard.code}
                      </h3>
                      <div className="space-y-2">
                        {selectedStandard.auditChecklist.map((item) => {
                          const checked = Boolean(checkedItems[item.id]);
                          return (
                            <label
                              key={item.id}
                              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-emerald-50 border-emerald-200'
                                  : 'bg-slate-50 border-slate-200 hover:bg-white'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCheck(item.id)}
                                className="mt-1 accent-emerald-600 w-4 h-4 shrink-0"
                              />
                              <div className="text-sm">
                                <span className="font-mono text-[11px] font-extrabold text-slate-500 mr-2">
                                  §{item.clause}
                                </span>
                                <span className={checked ? 'text-emerald-900 line-through decoration-emerald-500/60' : 'text-slate-800'}>
                                  {item.question}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 2: HLS MATRIX & PDCA */}
        {activeTab === 'hls-pdca' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4">
                <PdcaWheelSvg
                  activePhase={activePdca}
                  onSelect={(p) => setActivePdca((prev) => (prev === p ? null : p))}
                />
                <p className="text-center text-[11px] text-slate-500 mt-2">
                  Cliquez un quadrant pour filtrer la matrice HLS ci-dessous.
                </p>
              </div>
              <div className="md:col-span-8 space-y-3">
                <h2 className="text-xl font-extrabold text-slate-900">
                  Structure Universelle HLS (High Level Structure · chapitres 4 → 10)
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Toutes les normes ISO modernes partagent la <strong>même ossature en 7 chapitres opérationnels</strong>. On peut donc bâtir un <strong>Système de Management Intégré (SMI / QSE)</strong> unique sans dupliquer les procédures, les audits ni les revues de direction.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {(['Plan', 'Do', 'Check', 'Act'] as PdcaPhase[]).map((phase) => {
                    const meta = PDCA_META[phase];
                    const selected = activePdca === phase;
                    return (
                      <button
                        key={phase}
                        type="button"
                        onClick={() => setActivePdca((prev) => (prev === phase ? null : phase))}
                        className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${meta.bg} ${meta.border} ${
                          selected ? 'ring-2 ring-offset-1 ring-slate-800' : ''
                        }`}
                      >
                        <div className={`text-xs font-extrabold ${meta.color}`}>{phase}</div>
                        <div className="text-[11px] text-slate-700 mt-0.5 leading-snug">
                          {meta.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[920px]">
                  <thead>
                    <tr className="bg-[#0B192C] text-white text-xs">
                      <th className="py-3 px-3 font-bold">Ch.</th>
                      <th className="py-3 px-3 font-bold">PDCA</th>
                      <th className="py-3 px-3 font-bold">ISO 9001 (Qualité)</th>
                      <th className="py-3 px-3 font-bold">ISO 14001 (Env.)</th>
                      <th className="py-3 px-3 font-bold">ISO 45001 (SST)</th>
                      <th className="py-3 px-3 font-bold">IATF 16949 (Auto)</th>
                      <th className="py-3 px-3 font-bold">Lien direct app</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {HLS_CLAUSES.filter((r) => !activePdca || r.pdca === activePdca).map((row) => {
                      const meta = PDCA_META[row.pdca];
                      return (
                        <tr key={row.clause} className="hover:bg-slate-50 align-top">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-mono font-extrabold text-slate-900">§{row.clause}</span>
                            <div className="text-[11px] text-slate-600 font-semibold">{row.title}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded border ${meta.bg} ${meta.border} ${meta.color}`}
                            >
                              {row.pdca}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-700">{row.iso9001}</td>
                          <td className="py-3 px-3 text-slate-700">{row.iso14001}</td>
                          <td className="py-3 px-3 text-slate-700">{row.iso45001}</td>
                          <td className="py-3 px-3 text-slate-700">{row.iatf16949}</td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => onNavigate?.(row.targetRoute)}
                              className="text-left text-sky-700 hover:text-sky-900 font-bold underline decoration-sky-300 cursor-pointer"
                            >
                              {row.appExample}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GLOBAL AUDIT CHECKLIST & CROSS-SUBJECT SYNTHESIS */}
        {activeTab === 'audit' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Grille d’auto-audit QSE multi-normes (sauvegardée en local)
                </h2>
                <p className="text-sm text-slate-600">
                  Cochez les points déjà maîtrisés pour visualiser instantanément les priorités avant audit interne (ISO 19011) ou revue de direction.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-40 h-3 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${globalAuditStats.pct}%` }}
                  />
                </div>
                <span className="font-mono text-sm font-extrabold text-slate-900">
                  {globalAuditStats.pct}%
                </span>
                <button
                  type="button"
                  onClick={() => setCheckedItems({})}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  title="Réinitialiser la checklist"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ISO_STANDARDS.map((std) => {
                const done = std.auditChecklist.filter((i) => checkedItems[i.id]).length;
                const total = std.auditChecklist.length;
                const pct = Math.round((done / total) * 100);
                return (
                  <div
                    key={std.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: std.accentColor }}
                        />
                        <h3 className="font-mono text-sm font-extrabold text-slate-900">
                          {std.code}
                        </h3>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-600">
                        {done}/{total} ({pct}%)
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {std.auditChecklist.map((item) => {
                        const checked = Boolean(checkedItems[item.id]);
                        return (
                          <label
                            key={item.id}
                            className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer p-1.5 rounded hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCheck(item.id)}
                              className="mt-0.5 accent-emerald-600 shrink-0"
                            />
                            <span>
                              <strong className="font-mono text-slate-500 mr-1">§{item.clause}</strong>
                              <span className={checked ? 'line-through text-slate-400' : ''}>
                                {item.question}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Parallel cards to other modules */}
            <div className="bg-[#0B192C] text-white rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="text-lg font-extrabold">
                Comment la Qualité ISO se connecte à tous vos autres modules
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  {
                    title: 'A3 2025 (Stratégie → QC)',
                    desc: 'Traduit concrètement les chapitres ISO 9001 §4–6, §8.7 (FNC) et §9.2 (audits internes).',
                    route: 'a3-management' as BuiltinRouteId,
                  },
                  {
                    title: 'Méthodologie (AMDEC, 8D, Pareto)',
                    desc: 'Fournit les preuves techniques exigées par IATF 16949 et ISO 9001 §10.2.',
                    route: 'methodology' as BuiltinRouteId,
                  },
                  {
                    title: 'Banc Chauffe Buse (Cpk, ANOVA)',
                    desc: 'Démontre la maîtrise statistique (SPC / §9.1.1) et les gains thermiques (ISO 50001).',
                    route: 'nozzle-heating-bench' as BuiltinRouteId,
                  },
                  {
                    title: 'Groupe & Énergie (ROI kWh)',
                    desc: 'Preuve chiffrée ISO 14001 & 50001 : actionneur électrique vs huile hydraulique.',
                    route: 'company' as BuiltinRouteId,
                  },
                  {
                    title: 'Simulateur Rhéologie Moldflow 2D',
                    desc: 'Validation préventive en phase APQP / ISO 9001 §8.3 avant usinage moule.',
                    route: 'rheology' as BuiltinRouteId,
                  },
                  {
                    title: 'CV & VAE Ingénieur UTT (RNCP 37743)',
                    desc: 'Valorise vos actions FNC, standardisation et audits comme preuves d’ingénieur.',
                    route: 'cv-profile' as BuiltinRouteId,
                  },
                ].map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => onNavigate?.(card.route)}
                    className="text-left bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl p-3.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm font-bold text-sky-300">
                      <span>{card.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{card.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

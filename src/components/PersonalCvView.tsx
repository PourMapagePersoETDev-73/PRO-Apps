import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  Factory,
  FileCheck2,
  GraduationCap,
  Heart,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  Minimize2,
  Phone,
  Printer,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Target,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  ACADEMIC_NOTIONS_TABLE,
  CV_COMPETENCY_PILLARS,
  CV_EDUCATION,
  CV_EXPERIENCES,
  CV_HEADLINE_KPIS,
  CV_IDENTITY,
  CV_LANGUAGES,
  CV_SOFTWARE_STACK,
  ENGINEERING_SITUATIONS,
  FACTORY_MERY_HISTORY,
  FACTORY_TRANSFORMATION_TIMELINE,
  JURY_CRITERIA_PROOFS,
  UTT_BLOCKS,
  type BlockCoverageLevel,
  type SituationCluster,
  type UttBlockCode,
} from '../data/cvProfileData';
import type { BuiltinRouteId } from '../types/app';
import { assetUrl } from '../utils/assetUrl';
import { Mission1K2025Panel } from './Mission1K2025Panel';
import { Mission2SupplyChainPanel } from './Mission2SupplyChainPanel';

export type PersonalCvTabId = 'cv' | 'situations' | 'enterprise';

interface PersonalCvViewProps {
  initialTab?: PersonalCvTabId;
  initialSituationId?: string;
  tabNonce?: number;
  onNavigate: (route: BuiltinRouteId) => void;
  onOpenCompanyTab?: (tab: 'energy' | 'group' | 'machines' | 'g4') => void;
}

interface CvLocalPreferences {
  employerLabel: string;
  customPortraitDataUrl: string | null;
}

const PREFS_STORAGE_KEY = 'hotrunner_cv_prefs_v1';

const DEFAULT_PREFS: CvLocalPreferences = {
  employerLabel: CV_IDENTITY.defaultEmployerName,
  customPortraitDataUrl: null,
};

function loadPrefs(): CvLocalPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<CvLocalPreferences>;
    return {
      employerLabel:
        typeof parsed.employerLabel === 'string' && parsed.employerLabel.trim()
          ? parsed.employerLabel
          : CV_IDENTITY.defaultEmployerName,
      customPortraitDataUrl:
        typeof parsed.customPortraitDataUrl === 'string' ? parsed.customPortraitDataUrl : null,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const TIMELINE_ERAs = [
  {
    id: 'era-army',
    years: '1998 – 1999',
    title: 'Service National',
    subtitle: 'Mécanicien avion (BA 701)',
    expId: 'exp-army',
    bgClass: 'bg-emerald-700 hover:bg-emerald-600 text-white',
  },
  {
    id: 'era-rectimo',
    years: '1999 – 2008',
    title: 'Rectimo Aviation',
    subtitle: 'Resp. banc d’essai · −50 % récl.',
    expId: 'exp-rectimo',
    bgClass: 'bg-teal-700 hover:bg-teal-600 text-white',
  },
  {
    id: 'era-be',
    years: '2008 – 2018',
    title: 'BE & Standardisation',
    subtitle: '8 ans BE · 2 ans Standardisation',
    expId: 'exp-be',
    bgClass: 'bg-sky-700 hover:bg-sky-600 text-white',
  },
  {
    id: 'era-indus',
    years: '2019 – mars 2026',
    title: 'Produit & Industrialisation',
    subtitle: 'Management opérationnel 3 pays',
    expId: 'exp-indus',
    bgClass: 'bg-[#0B192C] hover:bg-slate-800 text-white',
  },
  {
    id: 'era-vae',
    years: '2024 → 2026',
    title: 'VAE Ingénieur UTT',
    subtitle: 'Génie Industriel · RNCP 37743',
    expId: 'vae',
    bgClass: 'bg-indigo-700 hover:bg-indigo-600 text-white',
  },
];

export function PersonalCvView({
  initialTab = 'cv',
  initialSituationId,
  tabNonce,
  onNavigate,
  onOpenCompanyTab,
}: PersonalCvViewProps) {
  const [activeTab, setActiveTab] = useState<PersonalCvTabId>(initialTab);
  const [selectedSituationId, setSelectedSituationId] = useState<string>(
    initialSituationId || ENGINEERING_SITUATIONS[0].id
  );
  const [situationSubView, setSituationSubView] = useState<'summary' | 'detail' | 'academic'>(
    'summary'
  );
  const [blockFilter, setBlockFilter] = useState<UttBlockCode | 'ALL'>('ALL');
  const [clusterFilter, setClusterFilter] = useState<SituationCluster | 'ALL'>('ALL');
  const [activeTimelineEraId, setActiveTimelineEraId] = useState<string>('era-indus');
  const [interviewFullscreen, setInterviewFullscreen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState<CvLocalPreferences>(loadPrefs);
  const [portraitError, setPortraitError] = useState(false);

  const portraitInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabNonce]);

  useEffect(() => {
    if (initialSituationId) {
      setSelectedSituationId(initialSituationId);
    }
  }, [initialSituationId, tabNonce]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota
    }
  }, [prefs]);

  const replaceEmployer = (text: string) =>
    text.replaceAll(CV_IDENTITY.defaultEmployerName, prefs.employerLabel);

  const filteredSituations = useMemo(() => {
    return ENGINEERING_SITUATIONS.filter((s) => {
      const matchBlock = blockFilter === 'ALL' || s.blocks[blockFilter] !== 'none';
      const matchCluster = clusterFilter === 'ALL' || s.cluster === clusterFilter;
      return matchBlock && matchCluster;
    });
  }, [blockFilter, clusterFilter]);

  const selectedSituation = useMemo(
    () =>
      ENGINEERING_SITUATIONS.find((s) => s.id === selectedSituationId) ?? ENGINEERING_SITUATIONS[0],
    [selectedSituationId]
  );

  const handleOpenSituation = (situationId: string) => {
    setSelectedSituationId(situationId);
    setActiveTab('situations');
  };

  const handleCycleSituation = (dir: -1 | 1) => {
    const idx = ENGINEERING_SITUATIONS.findIndex((s) => s.id === selectedSituation.id);
    const nextIdx = (idx + dir + ENGINEERING_SITUATIONS.length) % ENGINEERING_SITUATIONS.length;
    setSelectedSituationId(ENGINEERING_SITUATIONS[nextIdx].id);
  };

  const handleUploadPortrait = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPortraitError(false);
        setPrefs((prev) => ({ ...prev, customPortraitDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const portraitSrc = prefs.customPortraitDataUrl || assetUrl('/assets/hotrunner/cv_alberto_portrait.jpg?v=2');

  const blockStats = useMemo(() => {
    return UTT_BLOCKS.map((b) => {
      const dominantCount = ENGINEERING_SITUATIONS.filter((s) => s.blocks[b.code] === 'dominant').length;
      const presentCount = ENGINEERING_SITUATIONS.filter((s) => s.blocks[b.code] === 'present').length;
      return {
        ...b,
        dominantCount,
        presentCount,
        totalCount: dominantCount + presentCount,
      };
    });
  }, []);

  return (
    <div
      className={`${
        interviewFullscreen
          ? 'fixed inset-0 z-50 bg-[#E6ECF4] overflow-y-auto px-4 sm:px-8 py-6'
          : 'max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6'
      } space-y-6`}
    >
      {/* HERO BANNER INSPIRED BY CV_STYLE */}
      <section className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-5 sm:p-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-gradient-to-br from-[#0B192C] via-[#102542] to-[#0E3156]">
          {/* Portrait + Identity */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-white/90 bg-white overflow-hidden shadow-lg shrink-0 flex items-center justify-center">
              {!portraitError ? (
                <img
                  src={portraitSrc}
                  alt="Portrait Alberto Ottaviani"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitError(true)}
                  className="w-full h-full object-cover object-center scale-[1.21] -translate-x-[3%] translate-y-[3.5%]"
                />
              ) : (
                <span className="text-2xl font-extrabold text-[#0B192C]">AO</span>
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-bold text-sky-300">
                Parcours Personnel, CV Interactif &amp; Référentiel Compétences
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {CV_IDENTITY.fullName}
              </h1>
              <p className="text-sm sm:text-base font-semibold text-sky-200">
                {CV_IDENTITY.headline}
              </p>
              <p className="text-xs italic text-slate-300">
                « {CV_IDENTITY.tagline} » — <span className="text-sky-300">{CV_IDENTITY.motto}</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  {CV_IDENTITY.location}
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  {CV_IDENTITY.phone}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  {CV_IDENTITY.email}
                </span>
                <span className="text-emerald-300 font-semibold">{CV_IDENTITY.status}</span>
              </div>
            </div>
          </div>

          {/* Right UTT VAE Target + Actions */}
          <div className="flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-end justify-between gap-3 shrink-0">
            <div className="bg-white text-[#0B192C] rounded-xl px-4 py-3 border border-slate-200 text-left xl:text-right shadow-xs">
              <p className="text-[11px] font-bold text-sky-700">Diplôme visé · UTT Troyes</p>
              <p className="text-sm font-extrabold">Ingénieur Génie Industriel (VAE)</p>
              <p className="text-[11px] font-mono font-bold text-slate-600 tabular-nums">
                RNCP 37743 · Recevabilité validée 2026
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setInterviewFullscreen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {interviewFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span>{interviewFullscreen ? 'Quitter plein écran' : 'Mode Entretien'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer CV</span>
              </button>

              <button
                type="button"
                onClick={() => setPrefsOpen((v) => !v)}
                aria-expanded={prefsOpen}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  prefsOpen
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Personnaliser</span>
              </button>
            </div>
          </div>
        </div>

        {/* Optional Local Customization Panel (employer name + custom headshot upload) */}
        {prefsOpen && (
          <div className="bg-slate-900 border-t border-slate-700 px-5 sm:px-7 py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-xs print:hidden">
            <div className="md:col-span-5 space-y-1">
              <label htmlFor="cv-employer-label" className="block font-bold text-sky-300">
                Libellé entreprise affiché dans mon navigateur (sauvegarde locale uniquement)
              </label>
              <input
                id="cv-employer-label"
                type="text"
                value={prefs.employerLabel}
                onChange={(e) => setPrefs((prev) => ({ ...prev, employerLabel: e.target.value }))}
                placeholder="Ex. HotRunner Europe"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
              />
            </div>

            <div className="md:col-span-4 space-y-1">
              <span className="block font-bold text-sky-300">Photo portrait (stockée en local)</span>
              <div className="flex items-center gap-2">
                <input
                  ref={portraitInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadPortrait(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => portraitInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Importer une photo</span>
                </button>
                {prefs.customPortraitDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPrefs((prev) => ({ ...prev, customPortraitDataUrl: null }))}
                    className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Portrait PDF
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setPrefs(DEFAULT_PREFS);
                  localStorage.removeItem(PREFS_STORAGE_KEY);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            </div>
          </div>
        )}

        {/* Sub-navigation Tabs inside Personal Section */}
        <div className="bg-[#081322] border-t border-slate-700/80 px-5 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 overflow-x-auto" role="tablist" aria-label="Sections du parcours">
            {(
              [
                { id: 'cv', label: 'CV Interactif & Parcours', icon: Briefcase },
                { id: 'situations', label: 'Compétences & 8 Situations VAE (UTT)', icon: Award },
                { id: 'enterprise', label: 'Entreprise, Usine & Chaîne Indus.', icon: Factory },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-600 border-sky-400 text-white shadow-sm ring-1 ring-sky-300/40'
                      : 'bg-slate-800/80 border-slate-600 text-slate-100 hover:bg-slate-700 hover:border-sky-400/80 hover:text-white'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-sky-300'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('my-scope')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-950/50 hover:bg-sky-900/70 hover:border-sky-400 text-xs font-bold text-sky-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Cartographie interactive de mon périmètre</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* CLICKABLE KPI IMPACT STRIP (PROOF ADJACENT TO CLAIMS) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {CV_HEADLINE_KPIS.map((kpi) => (
          <button
            key={kpi.id}
            type="button"
            onClick={() => {
              if (kpi.situationId) {
                handleOpenSituation(kpi.situationId);
              } else {
                onNavigate(kpi.linkedRoute);
              }
            }}
            className="text-left bg-white border border-slate-300 hover:border-sky-600 rounded-xl p-3.5 shadow-xs transition-colors flex flex-col justify-between gap-2 group cursor-pointer"
          >
            <div>
              <p className="text-lg font-extrabold font-mono tabular-nums text-[#0B192C] group-hover:text-sky-700">
                {kpi.value}
              </p>
              <p className="text-xs font-bold text-slate-900 mt-0.5">{kpi.label}</p>
              <p className="text-[11px] text-slate-600 leading-snug mt-1">{kpi.detail}</p>
            </div>
            <span className="text-[11px] font-bold text-sky-700 inline-flex items-center gap-1 pt-1 border-t border-slate-100">
              <span>{kpi.situationId ? 'Voir la preuve VAE' : kpi.linkedLabel}</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          </button>
        ))}
      </section>

      {/* TAB 1: INTERACTIVE INTERVIEW CV */}
      {activeTab === 'cv' && (
        <div className="space-y-6">
          {/* Interactive Timeline Ribbon (inspired by CV_Style arrows) */}
          <section className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-950">
                Trajectoire professionnelle (1998 – 2026+) — Cliquez une étape pour cibler le détail
              </h2>
              <span className="text-xs text-slate-600 font-medium">
                8 ans BE · 2 ans Standardisation · 7 ans Responsabilité Ingénieur « maison »
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {TIMELINE_ERAs.map((era, idx) => {
                const isSelected = activeTimelineEraId === era.id;
                return (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => {
                      setActiveTimelineEraId(era.id);
                      if (era.id === 'era-vae') {
                        setActiveTab('situations');
                      }
                    }}
                    className={`rounded-xl px-3.5 py-3 text-left transition-all cursor-pointer relative border-2 ${
                      era.bgClass
                    } ${isSelected ? 'border-amber-400 ring-2 ring-amber-300/60' : 'border-transparent'}`}
                  >
                    <p className="text-[11px] font-mono font-bold opacity-90 tabular-nums">
                      0{idx + 1}. {era.years}
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold mt-0.5 truncate">{era.title}</p>
                    <p className="text-[11px] opacity-90 truncate">{era.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Main 2-Column CV Sheet */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN (4/12): Bio, Formation, Langues, Logiciels, Centres d'intérêt */}
            <aside className="lg:col-span-4 space-y-5">
              {/* Profil Professionnel */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-extrabold text-[#0B192C] pb-2 border-b border-slate-200 flex items-center gap-2">
                  <Target className="w-4 h-4 text-sky-700" />
                  <span>Profil Professionnel</span>
                </h2>
                <p className="text-xs text-slate-700 leading-relaxed">{CV_IDENTITY.profileBio}</p>
                <p className="text-xs text-slate-700 leading-relaxed pt-2 border-t border-slate-100">
                  {CV_IDENTITY.solidworksBio}
                </p>
              </div>

              {/* Langues */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-extrabold text-[#0B192C] pb-2 border-b border-slate-200">
                  Langues
                </h2>
                <div className="space-y-3">
                  {CV_LANGUAGES.map((lang) => (
                    <div key={lang.language} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900">{lang.language}</span>
                        <div className="flex items-center gap-1" aria-label={`${lang.scoreOutOf5} sur 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span
                              key={n}
                              className={`w-2.5 h-2.5 rounded-full ${
                                n <= lang.scoreOutOf5 ? 'bg-sky-700' : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] font-bold text-sky-800">{lang.levelLabel}</p>
                      <p className="text-[11px] text-slate-600">{lang.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Logiciels & Chaîne Numérique */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-extrabold text-[#0B192C] pb-2 border-b border-slate-200 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-sky-700" />
                  <span>Logiciels &amp; Chaîne Numérique</span>
                </h2>
                <div className="space-y-2.5">
                  {CV_SOFTWARE_STACK.map((sw) => (
                    <div key={sw.name} className="text-xs space-y-0.5">
                      <p className="font-extrabold text-slate-950">{sw.name}</p>
                      <p className="text-[11px] text-slate-600 leading-snug">{sw.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Formation */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-extrabold text-[#0B192C] pb-2 border-b border-slate-200 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-sky-700" />
                  <span>Formation &amp; Parcours Académique</span>
                </h2>
                <div className="space-y-3">
                  {CV_EDUCATION.map((edu) => (
                    <div key={`${edu.period}-${edu.diploma}`} className="text-xs space-y-0.5">
                      <p className="text-[11px] font-mono font-bold text-sky-800 tabular-nums">
                        {edu.period}
                      </p>
                      <p className="font-extrabold text-slate-950">{edu.diploma}</p>
                      <p className="text-[11px] text-slate-600">{edu.school}</p>
                      {edu.highlight && (
                        <p className="text-[11px] font-semibold text-emerald-700">{edu.highlight}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Centres d'intérêt */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-2.5 shadow-xs">
                <h2 className="text-sm font-extrabold text-[#0B192C] pb-2 border-b border-slate-200 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-sky-700" />
                  <span>Centres d’intérêt &amp; Valeurs</span>
                </h2>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {CV_IDENTITY.interests.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-sky-700 font-bold">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] italic text-slate-500 pt-1">
                  Curiosité, engagement et partage — approche terrain structurée.
                </p>
              </div>
            </aside>

            {/* RIGHT COLUMN (8/12): 4 Competency Pillars + Full Professional Timeline + UTT Alignment */}
            <div className="lg:col-span-8 space-y-6">
              {/* 4 Competency Pillars */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <h2 className="text-sm font-extrabold text-[#0B192C]">
                    4 Piliers de Compétences Industrielles
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('situations')}
                    className="text-xs font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Explorer les 8 situations de preuve</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {CV_COMPETENCY_PILLARS.map((pillar) => (
                    <div
                      key={pillar.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: pillar.accentHex }}
                        />
                        <h3 className="text-xs font-extrabold text-slate-950">{pillar.title}</h3>
                      </div>
                      <p className="text-[11px] font-semibold text-slate-600">{pillar.subtitle}</p>
                      <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                        {pillar.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-1.5 leading-snug">
                            <CheckCircle2 className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Expériences Professionnelles Complètes */}
              <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <h2 className="text-sm font-extrabold text-[#0B192C]">
                    Expériences Professionnelles Détaillées (1998 – mars 2026)
                  </h2>
                  <span className="text-xs text-slate-600 font-medium">
                    Employeur principal : {prefs.employerLabel} · Méry (73)
                  </span>
                </div>

                <div className="space-y-4">
                  {CV_EXPERIENCES.map((exp) => {
                    const isEraHighlighted =
                      (activeTimelineEraId === 'era-indus' &&
                        (exp.id === 'exp-indus' || exp.id === 'exp-std' || exp.id === 'exp-chef')) ||
                      (activeTimelineEraId === 'era-be' &&
                        (exp.id === 'exp-be' || exp.id === 'exp-tech-std')) ||
                      (activeTimelineEraId === 'era-rectimo' && exp.id === 'exp-rectimo') ||
                      (activeTimelineEraId === 'era-army' && exp.id === 'exp-army');

                    return (
                      <article
                        key={exp.id}
                        className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                          isEraHighlighted
                            ? 'border-sky-400 bg-sky-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold text-slate-600">
                              {replaceEmployer(exp.company)} · {exp.sector} · {exp.location}
                            </p>
                            <h3 className="text-sm font-extrabold text-[#0B192C] mt-0.5">
                              {exp.roleTitle}
                            </h3>
                          </div>
                          <span className="text-xs font-mono font-bold text-sky-800 tabular-nums shrink-0">
                            {exp.period}
                          </span>
                        </div>

                        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                          {exp.summaryBullets.map((b) => (
                            <li key={b} className="flex items-start gap-2">
                              <span className="text-sky-700 font-extrabold mt-0.5">•</span>
                              <span>{replaceEmployer(b)}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                          <span className="text-slate-600 font-medium">
                            {exp.tags.join(' · ')}
                          </span>

                          {exp.linkedSituationIds && exp.linkedSituationIds.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                              {exp.linkedSituationIds.map((sitId) => {
                                const sit = ENGINEERING_SITUATIONS.find((s) => s.id === sitId);
                                if (!sit) return null;
                                return (
                                  <button
                                    key={sitId}
                                    type="button"
                                    onClick={() => handleOpenSituation(sitId)}
                                    className="font-bold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>
                                      Sit. {sit.number} : {sit.shortTitle}
                                    </span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPÉTENCES & 8 SITUATIONS VAE UTT RNCP 37743 */}
      {activeTab === 'situations' && (
        <div className="space-y-6">
          {/* UTT 6 Competency Blocks Summary Cards */}
          <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-base font-extrabold text-[#0B192C]">
                  Référentiel Ingénieur Génie Industriel — UTT · RNCP 37743 (6 Blocs · 8 Situations)
                </h2>
                <p className="text-xs text-slate-600">
                  Cliquez sur un bloc de compétences (A, B, C, D, X, T) ou sur un pôle pour filtrer les situations professionnelles associées.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {(['ALL', 'Valeur', 'Flux', 'Chaîne', 'Pilotage'] as const).map((cl) => (
                  <button
                    key={cl}
                    type="button"
                    onClick={() => setClusterFilter(cl)}
                    className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      clusterFilter === cl
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {cl === 'ALL' ? 'Tous pôles' : cl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {blockStats.map((blk) => {
                const isActive = blockFilter === blk.code;
                return (
                  <button
                    key={blk.code}
                    type="button"
                    onClick={() => setBlockFilter(isActive ? 'ALL' : blk.code)}
                    className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-extrabold font-mono px-2 py-0.5 rounded ${
                          isActive ? 'bg-sky-600 text-white' : 'bg-[#0B192C] text-white'
                        }`}
                      >
                        Bloc {blk.code}
                      </span>
                      <span className="text-[11px] font-mono font-bold tabular-nums opacity-85">
                        {blk.dominantCount}● · {blk.presentCount}○
                      </span>
                    </div>
                    <p className="text-xs font-extrabold mt-2">{blk.title}</p>
                    <p className={`text-[11px] mt-0.5 leading-snug ${isActive ? 'text-slate-300' : 'text-slate-600'}`}>
                      {blk.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Interactive Coverage Matrix (8 Situations × 6 Blocs) + Active Situation Switcher */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left (5/12): Coverage Matrix Selector Table */}
            <div className="xl:col-span-5 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-[#0B192C] text-white flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold">
                    Matrice des 8 Situations × Blocs UTT ({filteredSituations.length}/8)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    ● Dominant · ○ Présent — Cliquez une ligne pour l’afficher
                  </p>
                </div>
                {(blockFilter !== 'ALL' || clusterFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setBlockFilter('ALL');
                      setClusterFilter('ALL');
                    }}
                    className="text-[11px] font-bold text-sky-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Tout voir
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold text-slate-700">
                      <th className="py-2 px-3">Situation</th>
                      {UTT_BLOCKS.map((b) => (
                        <th key={b.code} className="py-2 px-1.5 text-center font-mono">
                          {b.code}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredSituations.map((sit) => {
                      const active = selectedSituation.id === sit.id;
                      return (
                        <tr
                          key={sit.id}
                          onClick={() => setSelectedSituationId(sit.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-sky-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <p className={`font-extrabold ${active ? 'text-sky-900' : 'text-slate-900'}`}>
                              {sit.number}. {sit.shortTitle}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {sit.cluster} · {sit.period}
                            </p>
                          </td>
                          {UTT_BLOCKS.map((b) => {
                            const lvl: BlockCoverageLevel = sit.blocks[b.code];
                            return (
                              <td key={b.code} className="py-2.5 px-1.5 text-center font-mono">
                                <span
                                  title={
                                    lvl === 'dominant'
                                      ? `Bloc ${b.code} dominant`
                                      : lvl === 'present'
                                      ? `Bloc ${b.code} présent`
                                      : `Bloc ${b.code} non ciblé`
                                  }
                                  className={
                                    lvl === 'dominant'
                                      ? 'text-sm font-extrabold text-[#0B192C]'
                                      : lvl === 'present'
                                      ? 'text-xs font-bold text-slate-500'
                                      : 'text-xs text-slate-300'
                                  }
                                >
                                  {lvl === 'dominant' ? '●' : lvl === 'present' ? '○' : '·'}
                                </span>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                <strong>Lecture jury :</strong> Blocs C et X dominants dans 7 situations sur 8, A dans 6, D dans 5, B et T dans 4. Chaque situation démontre un résultat mesurable et une responsabilité assumée.
              </div>
            </div>

            {/* Right (7/12): Active Situation Presentation Sheet */}
            <div className="xl:col-span-7 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              {/* Situation Header + Prev/Next Presentation Controls */}
              <div className="p-5 bg-[#0B192C] text-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-sky-300">
                    Situation {selectedSituation.number} / 8 · {selectedSituation.period} · Pôle {selectedSituation.cluster}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCycleSituation(-1)}
                      aria-label="Situation précédente"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleSituation(1)}
                      aria-label="Situation suivante"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-xl font-extrabold text-white">{selectedSituation.title}</h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {selectedSituation.tagline}
                  </p>
                  <p className="text-[11px] text-sky-300 font-semibold mt-1">
                    Poste : {selectedSituation.roleAtTime}
                  </p>
                </div>

                {/* Blocks strip + Simulator Launch CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-700/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {UTT_BLOCKS.map((b) => {
                      const lvl = selectedSituation.blocks[b.code];
                      return (
                        <span
                          key={b.code}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                            lvl === 'dominant'
                              ? 'bg-sky-600 text-white'
                              : lvl === 'present'
                              ? 'bg-slate-800 text-slate-300 border border-slate-600'
                              : 'bg-slate-900 text-slate-600'
                          }`}
                        >
                          {b.code} {lvl === 'dominant' ? '●' : lvl === 'present' ? '○' : '·'}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {selectedSituation.id === 'sit-1' && (
                      <button
                        type="button"
                        onClick={() => {
                          document
                            .getElementById('mission1-k2025-workspace')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0F766E] hover:bg-teal-600 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Présentation Mission 1 &amp; PPT</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate(selectedSituation.linkedRoute)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{selectedSituation.linkedLabel}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 KPI Strip of the Situation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50">
                {selectedSituation.kpis.map((k) => (
                  <div key={k.label} className="p-3.5">
                    <p className="text-base font-extrabold font-mono tabular-nums text-[#0B192C]">
                      {k.value}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug mt-0.5">{k.label}</p>
                  </div>
                ))}
              </div>

              {/* View Switch inside Situation */}
              <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'summary', label: 'Synthèse Entretien' },
                      { id: 'detail', label: 'Démarche 6 Étapes' },
                      { id: 'academic', label: 'Regard Académique & Preuves' },
                    ] as const
                  ).map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSituationSubView(sub.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        situationSubView === sub.id
                          ? 'bg-white text-slate-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Situation Body */}
              <div className="p-5 space-y-5">
                {situationSubView === 'summary' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div className="space-y-2">
                        <h4 className="font-extrabold text-[#0B192C] pb-1 border-b border-slate-200">
                          Problème &amp; Démarche
                        </h4>
                        <ul className="space-y-2 text-slate-700 leading-relaxed">
                          {selectedSituation.problemAndApproach.map((item) => (
                            <li key={item} className="flex items-start gap-1.5">
                              <span className="text-sky-700 font-bold">•</span>
                              <span>{replaceEmployer(item)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-extrabold text-[#0B192C] pb-1 border-b border-slate-200">
                          Décisions &amp; Résultats
                        </h4>
                        <ul className="space-y-2 text-slate-700 leading-relaxed">
                          {selectedSituation.decisionsAndResults.map((item) => (
                            <li key={item} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                              <span>{replaceEmployer(item)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-extrabold text-[#0B192C] pb-1 border-b border-slate-200">
                          Compétences &amp; Méthodes
                        </h4>
                        <ul className="space-y-2 text-slate-700 leading-relaxed">
                          {selectedSituation.methodsAndSkills.map((item) => (
                            <li key={item} className="flex items-start gap-1.5">
                              <Wrench className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Quantitative Bar Comparison if present */}
                    {selectedSituation.comparisonChart && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                        <h4 className="text-xs font-extrabold text-slate-950">
                          {selectedSituation.comparisonChart.title}
                        </h4>
                        <div className="space-y-2.5">
                          {selectedSituation.comparisonChart.bars.map((bar) => {
                            const maxVal = Math.max(
                              ...selectedSituation.comparisonChart!.bars.map((b) => b.value),
                              1
                            );
                            const pct = Math.max(8, Math.round((bar.value / maxVal) * 100));
                            return (
                              <div key={bar.label} className="space-y-1 text-xs">
                                <div className="flex items-center justify-between gap-2 font-semibold">
                                  <span className="text-slate-800">{bar.label}</span>
                                  <span className="font-mono font-bold tabular-nums text-slate-950">
                                    {bar.value} {selectedSituation.comparisonChart!.unit}
                                    {bar.note ? ` · ${bar.note}` : ''}
                                  </span>
                                </div>
                                <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      bar.highlight ? 'bg-emerald-600' : 'bg-[#0B192C]'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {situationSubView === 'detail' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {(
                      [
                        { num: '01', title: 'Contexte', text: selectedSituation.detail6Steps.contexte },
                        { num: '02', title: 'Problème', text: selectedSituation.detail6Steps.probleme },
                        { num: '03', title: 'Méthode', text: selectedSituation.detail6Steps.methode },
                        { num: '04', title: 'Ma décision', text: selectedSituation.detail6Steps.decision },
                        { num: '05', title: 'Résultats mesurables', text: selectedSituation.detail6Steps.resultats },
                        { num: '06', title: 'Recul & Retour d’expérience', text: selectedSituation.detail6Steps.recul },
                      ] as const
                    ).map((step) => (
                      <div
                        key={step.num}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
                      >
                        <p className="text-xs font-extrabold text-[#0B192C]">
                          {step.num}. {step.title}
                        </p>
                        <p className="text-slate-700 leading-relaxed">{replaceEmployer(step.text)}</p>
                      </div>
                    ))}
                  </div>
                )}

                {situationSubView === 'academic' && (
                  <div className="space-y-4 text-xs">
                    <div className="rounded-xl bg-[#0F766E] text-white p-4 space-y-1">
                      <p className="text-[11px] font-bold text-teal-100">
                        Regard académique UTT · Notions mobilisées
                      </p>
                      <p className="text-sm font-extrabold">{selectedSituation.academicReview.notions}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                        <h4 className="font-extrabold text-[#0B192C]">Ce que j’ai fait sur le terrain</h4>
                        <p className="text-slate-700 leading-relaxed">
                          {selectedSituation.academicReview.terrainAction}
                        </p>
                      </div>
                      <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-1.5">
                        <h4 className="font-extrabold text-teal-950">Ce que je ferais aujourd’hui</h4>
                        <p className="text-teal-900 leading-relaxed">
                          {selectedSituation.academicReview.todayUpgrade}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-start gap-2.5">
                      <FileCheck2 className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-extrabold text-slate-950">Preuves &amp; livrables associés</p>
                        <p className="text-slate-700 mt-0.5">{selectedSituation.academicReview.proofs}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {selectedSituation.id === 'sit-1' && <Mission1K2025Panel />}
          {selectedSituation.id === 'sit-2' && <Mission2SupplyChainPanel />}

          {/* Jury Proofs & Academic Notions Comparison Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-200">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Mes meilleures preuves pour chaque critère du jury
                </h3>
              </div>
              <div className="divide-y divide-slate-200">
                {JURY_CRITERIA_PROOFS.map((row) => (
                  <div key={row.criterion} className="p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold text-[#0B192C]">{row.criterion}</p>
                      <button
                        type="button"
                        onClick={() => handleOpenSituation(row.situationIds[0])}
                        className="text-[11px] font-bold text-sky-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {row.whereToSee} →
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">{row.whyItProvesIt}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-slate-100 border-b border-slate-200">
                <h3 className="text-sm font-extrabold text-slate-950">
                  Regard académique UTT : de l’empirique terrain au modèle formel
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-700">
                      <th className="py-2.5 px-3">Notion UTT</th>
                      <th className="py-2.5 px-3">Ce que j’ai fait</th>
                      <th className="py-2.5 px-3">Ce que je ferais aujourd’hui</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {ACADEMIC_NOTIONS_TABLE.map((row) => (
                      <tr key={row.notion} className="align-top hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <p className="font-extrabold text-[#0B192C]">{row.notion}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{row.whereEncountered}</p>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 leading-snug">{row.whatWasDone}</td>
                        <td className="py-2.5 px-3 text-teal-900 font-medium leading-snug">
                          {row.whatWouldDoToday}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ENTREPRISE, USINE & CHAÎNE INDUSTRIELLE */}
      {activeTab === 'enterprise' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <h2 className="text-sm font-extrabold text-[#0B192C] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-700" />
                  <span>{prefs.employerLabel} · Méry (73) : Organisation &amp; Moyens</span>
                </h2>
                <span className="text-xs font-mono font-bold text-slate-600">
                  Créée {FACTORY_MERY_HISTORY.founded} · ISO 9001 : 2015
                </span>
              </div>

              <p className="text-xs font-semibold text-sky-800">{FACTORY_MERY_HISTORY.peakScale}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="font-extrabold text-slate-950">4 pôles historiques centralisés</p>
                  {FACTORY_MERY_HISTORY.fourPoles.map((p) => (
                    <p key={p} className="text-[11px] text-slate-700">
                      {p}
                    </p>
                  ))}
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="font-extrabold text-slate-950 flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-sky-700" />
                    <span>Chaîne numérique CAO → ERP</span>
                  </p>
                  {FACTORY_MERY_HISTORY.digitalChainFacts.map((f) => (
                    <p key={f} className="text-[11px] text-slate-700 leading-snug">
                      · {f}
                    </p>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
                <p className="font-extrabold text-slate-950 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-sky-700" />
                  <span>Parc d’usinage complet Méry &amp; Ateliers</span>
                </p>
                <p className="text-[11px] text-slate-700">
                  <strong>Fraisage distributeurs :</strong> {FACTORY_MERY_HISTORY.cncFullInventory.milling.join(' · ')}
                </p>
                <p className="text-[11px] text-slate-700">
                  <strong>Tournage &amp; Rectification :</strong>{' '}
                  {FACTORY_MERY_HISTORY.cncFullInventory.turningAndGrinding.join(' · ')}
                </p>
                <p className="text-[11px] text-slate-700">
                  <strong>Ateliers &amp; Essais :</strong>{' '}
                  {FACTORY_MERY_HISTORY.cncFullInventory.workshops.join(' · ')}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <h2 className="text-sm font-extrabold text-[#0B192C] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-sky-700" />
                  <span>Transformation Industrielle Europe–Chine (2008 – 2026)</span>
                </h2>
              </div>

              <div className="space-y-3">
                {FACTORY_TRANSFORMATION_TIMELINE.map((phase) => (
                  <div
                    key={phase.period}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-sky-800">{phase.period}</span>
                    </div>
                    <p className="text-slate-800 font-medium leading-snug">{phase.events}</p>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      <strong>Impact :</strong> {phase.operationalImpact}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenCompanyTab) {
                      onOpenCompanyTab('group');
                    } else {
                      onNavigate('company');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#0B192C] hover:bg-sky-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Ouvrir Section Complète Entreprise &amp; Usine</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('industry-40')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Supervision IIoT Parc CNC</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

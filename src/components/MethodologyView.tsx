import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Link2,
  ListChecks,
  Search,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import {
  METHOD_SCENARIOS,
  METHODOLOGY_CONCEPTS,
  type MethodCategory,
  type MethodologyConcept,
} from '../data/methodologyData';
import type { BuiltinRouteId } from '../types/app';
import { matchesAllTokens, tokenizeSearchQuery } from '../utils/globalSearchIndex';
import { MethodologyVisual } from './MethodologyVisuals';
import { QualityIndicatorsPanel } from './QualityIndicatorsPanel';

interface MethodologyViewProps {
  onNavigate?: (route: BuiltinRouteId) => void;
  initialNav?: {
    tab?: 'flow' | 'library' | 'indicators';
    conceptId?: string;
    scenarioId?: string;
    nonce?: number;
  };
}

type MethodologyTab = 'flow' | 'library' | 'indicators';

const CONCEPT_CATEGORIES: ('Tous' | MethodCategory)[] = [
  'Tous',
  'Cadrage & Analyse Fonctionnelle',
  'Qualité & Risques (AMDEC / MSP)',
  'Achats & Flux',
  'Lean & Résolution',
];

interface MatchFeedback {
  query: string;
  scenarioId: string;
  scenarioTitle: string;
  matchedConcepts: { id: string; shortName: string }[];
  fallbackUsed: boolean;
}

const QUICK_SITUATIONS = [
  'Je dois faire un plan d’expérience',
  'Comment choisir mon équipe projet ?',
  'Sécurité poste & machine',
  'Contrôler fabrication d’une pièce',
  'Fuite ou non-conformité client',
];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’\-_/.,?!:;()]/g, ' ');
}

export function MethodologyView({ onNavigate, initialNav }: MethodologyViewProps) {
  const [activeTab, setActiveTab] = useState<MethodologyTab>(initialNav?.tab ?? 'library');

  // Interactive Scenario Flow state
  const [scenarioId, setScenarioId] = useState<string>(
    initialNav?.scenarioId ?? METHOD_SCENARIOS[0].id
  );
  const [activeStepId, setActiveStepId] = useState<string>(() => {
    const sc = METHOD_SCENARIOS.find((s) => s.id === initialNav?.scenarioId) ?? METHOD_SCENARIOS[0];
    return sc.steps[0].id;
  });
  const [expandAllSteps, setExpandAllSteps] = useState<boolean>(false);
  const [checkedChecklist, setCheckedChecklist] = useState<Record<string, boolean>>({});
  const [situationQuery, setSituationQuery] = useState<string>('');
  const [matchFeedback, setMatchFeedback] = useState<MatchFeedback | null>(null);

  // Concept Library state + navigation history
  const [categoryFilter, setCategoryFilter] = useState<'Tous' | MethodCategory>('Tous');
  const [conceptSearch, setConceptSearch] = useState<string>('');
  const [focusedConceptId, setFocusedConceptId] = useState<string>(
    initialNav?.conceptId ?? 'amdec'
  );
  const [conceptHistory, setConceptHistory] = useState<string[]>([]);

  useEffect(() => {
    if (!initialNav) return;
    if (initialNav.tab) {
      setActiveTab(initialNav.tab);
    }
    if (initialNav.conceptId) {
      setCategoryFilter('Tous');
      setConceptSearch('');
      setFocusedConceptId(initialNav.conceptId);
    }
    if (initialNav.scenarioId) {
      const sc = METHOD_SCENARIOS.find((s) => s.id === initialNav.scenarioId);
      setScenarioId(initialNav.scenarioId);
      if (sc && sc.steps.length > 0) {
        setActiveStepId(sc.steps[0].id);
      }
    }
  }, [initialNav]);

  const activeScenario = useMemo(
    () => METHOD_SCENARIOS.find((s) => s.id === scenarioId) ?? METHOD_SCENARIOS[0],
    [scenarioId]
  );

  const handleSelectScenario = (id: string) => {
    const sc = METHOD_SCENARIOS.find((s) => s.id === id);
    setScenarioId(id);
    if (sc && sc.steps.length > 0) {
      setActiveStepId(sc.steps[0].id);
    }
  };

  const handleMatchSituation = (rawInput?: string) => {
    const raw = (rawInput ?? situationQuery).trim();
    if (!raw) return;
    if (rawInput !== undefined) setSituationQuery(rawInput);

    const norm = normalizeText(raw);
    const stopWords = new Set(['je', 'dois', 'faire', 'un', 'une', 'des', 'de', 'du', 'le', 'la', 'les', 'mon', 'ma', 'mes', 'comment', 'pour', 'avec', 'sans', 'sur', 'dans', 'et', 'ou', 'est', 'quoi', 'quel', 'quelle']);
    const tokens = norm.split(/\s+/).filter((t) => t.length >= 2 && !stopWords.has(t));

    // Intent keyword rules for precise scenario targeting
    const intentMap: { scenarioId: string; keywords: string[]; concepts: string[] }[] = [
      {
        scenarioId: 'doe-experiments',
        keywords: ['plan d experience', 'plan experience', 'plans d experiences', 'doe', 'taguchi', 'factoriel', 'l4', 'l8', 'l9', 'matrice essai', 'essai', 'essais', 'facteur', 'interaction'],
        concepts: ['doe', 'anova', 'msp'],
      },
      {
        scenarioId: 'project-team-setup',
        keywords: ['equipe', 'raci', 'choisir mon equipe', 'role', 'roles', 'responsable', 'gouvernance', 'pilote', 'sponsor', 'animation', 'reunion', 'comite'],
        concepts: ['equipe_raci', 'aps', 'bpm'],
      },
      {
        scenarioId: 'safety-assessment',
        keywords: ['securite', 'danger', 'risque humain', 'accident', 'presqu accident', 'loto', 'consignation', 'cadenas', 'brulure', 'projection', 'ecrasement', 'epi', 'carter', 'hse', 'ergonomie', 'tms', 'iso 12100', 'duerp'],
        concepts: ['securite_risques', 'amdec', 'smed'],
      },
      {
        scenarioId: 'supplier-sourcing',
        keywords: ['fournisseur', 'achat', 'achats', 'chine', 'europe', 'kraljic', 'stock', 'approvisionnement', 'appro', 'sourcing', 'delai livraison'],
        concepts: ['kraljic', 'pareto', 'amdec'],
      },
      {
        scenarioId: 'quality-incident',
        keywords: ['fuite', 'incident', 'non conformite', 'rebut', 'fnc', '8d', 'sav', 'reclamation', 'defaut', 'cause racine', '5 pourquoi', 'ishikawa', '5m', 'probleme'],
        concepts: ['ishikawa', 'qqoqccp', 'anova'],
      },
      {
        scenarioId: 'lean-workshop',
        keywords: ['delai', 'atelier', 'lean', 'vsm', 'smed', 'bpm', '5s', 'kanban', 'attente', 'ressaisie', 'changement serie', 'trs', 'fluidifier', 'goulet'],
        concepts: ['vsm', 'smed', 'bpm'],
      },
      {
        scenarioId: 'control-part-process',
        keywords: ['controler', 'controle', 'piece', 'fabrication', 'processus', 'gamme', 'usinage', 'cnc', 'capabilite', 'cpk', 'msp', 'amdec', 'bete a corne', 'pieuvre', 'cahier des charges'],
        concepts: ['bete_a_corne', 'pieuvre', 'amdec', 'msp'],
      },
    ];

    let bestScenario = METHOD_SCENARIOS[0];
    let bestScore = 0;
    let bestConceptIds: string[] = [];

    for (const intent of intentMap) {
      let score = 0;
      for (const kw of intent.keywords) {
        if (norm.includes(kw)) score += kw.includes(' ') ? 8 : 5;
      }
      const scObj = METHOD_SCENARIOS.find((s) => s.id === intent.scenarioId);
      if (scObj) {
        const scHay = normalizeText(
          `${scObj.situationTitle} ${scObj.summary} ${scObj.domainLabel} ${scObj.steps.map((st) => `${st.title} ${st.objective}`).join(' ')}`
        );
        for (const tok of tokens) {
          if (scHay.includes(tok)) score += 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestScenario = scObj ?? bestScenario;
        bestConceptIds = intent.concepts;
      }
    }

    // Score matching concepts directly from text
    const scoredConcepts = METHODOLOGY_CONCEPTS.map((c) => {
      const hay = normalizeText(
        `${c.name} ${c.shortName} ${c.tagline} ${c.definition} ${c.whatIsItFor} ${c.whenToUse}`
      );
      let cScore = bestConceptIds.includes(c.id) ? 4 : 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) cScore += 2;
      }
      if (norm.includes(normalizeText(c.shortName))) cScore += 6;
      return { id: c.id, shortName: c.shortName, score: cScore };
    })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    handleSelectScenario(bestScenario.id);
    setMatchFeedback({
      query: raw,
      scenarioId: bestScenario.id,
      scenarioTitle: bestScenario.situationTitle,
      matchedConcepts:
        scoredConcepts.length > 0
          ? scoredConcepts.map(({ id, shortName }) => ({ id, shortName }))
          : bestScenario.steps[0].tools.map((t) => ({ id: t.conceptId, shortName: t.label })),
      fallbackUsed: bestScore === 0,
    });
  };

  const openConceptDetail = (conceptId: string, pushHistory = true) => {
    if (pushHistory && activeTab === 'library' && focusedConceptId !== conceptId) {
      setConceptHistory((prev) => [...prev, focusedConceptId]);
    }
    setCategoryFilter('Tous');
    setConceptSearch('');
    setFocusedConceptId(conceptId);
    setActiveTab('library');
  };

  const handleSelectDirectoryConcept = (conceptId: string) => {
    if (focusedConceptId !== conceptId) {
      setConceptHistory((prev) => [...prev, focusedConceptId]);
    }
    setFocusedConceptId(conceptId);
  };

  const goBackConcept = () => {
    setConceptHistory((prev) => {
      if (prev.length === 0) return prev;
      const lastId = prev[prev.length - 1];
      setCategoryFilter('Tous');
      setConceptSearch('');
      setFocusedConceptId(lastId);
      return prev.slice(0, -1);
    });
  };

  const filteredConcepts = useMemo(() => {
    const tokens = tokenizeSearchQuery(conceptSearch);
    return METHODOLOGY_CONCEPTS.filter((c) => {
      if (categoryFilter !== 'Tous' && c.category !== categoryFilter) return false;
      if (tokens.length === 0) return true;
      const pillarsText = (c.pillars ?? []).map((p) => `${p.title} ${p.detail}`).join(' ');
      const guideText = c.implementationGuide
        .map((st) => `${st.stepTitle} ${st.bullets.map((b) => `${b.lead} ${b.text}`).join(' ')}`)
        .join(' ');
      const hay = normalizeText(
        `${c.name} ${c.shortName} ${c.category} ${c.standardRef ?? ''} ${c.tagline} ${c.definition} ${
          c.whatIsItFor
        } ${c.benefits.join(' ')} ${c.whenToUse} ${c.keyFormulaOrRule} ${pillarsText} ${guideText} ${
          c.industrialExample
        } ${c.pitfallToAvoid}`
      );
      return matchesAllTokens(hay, tokens);
    });
  }, [categoryFilter, conceptSearch]);

  const focusedConcept: MethodologyConcept = useMemo(
    () =>
      filteredConcepts.find((c) => c.id === focusedConceptId) ??
      METHODOLOGY_CONCEPTS.find((c) => c.id === focusedConceptId) ??
      filteredConcepts[0] ??
      METHODOLOGY_CONCEPTS[0],
    [filteredConcepts, focusedConceptId]
  );

  const prevConceptLabel = useMemo(() => {
    if (conceptHistory.length === 0) return null;
    const prevId = conceptHistory[conceptHistory.length - 1];
    return METHODOLOGY_CONCEPTS.find((c) => c.id === prevId)?.shortName ?? prevId;
  }, [conceptHistory]);

  const toggleChecklistItem = (key: string) => {
    setCheckedChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalChecklistCount = activeScenario.steps.reduce((sum, st) => sum + st.checklist.length, 0);
  const doneChecklistCount = activeScenario.steps.reduce(
    (sum, st) =>
      sum + st.checklist.filter((_, idx) => checkedChecklist[`${st.id}-${idx}`]).length,
    0
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <header className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Méthodes &amp; Génie Industriel · HotRunner V1.4</span>
            <span aria-hidden="true">·</span>
            <span>AMDEC · 8D / Ishikawa · 5S / SMED · Pareto · Bête à cornes · Pieuvre</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 text-balance">
            Méthodologie &amp; Boîte à Outils Interactive
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Comprenez à quoi sert chaque principe, comment le mettre en place étape par étape et manipulez
            directement son outil interactif associé.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-300 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('flow')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'flow'
                ? 'bg-[#0B192C] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>1. Flux Méthode Interactif</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'library'
                ? 'bg-[#0B192C] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>2. Définitions &amp; Outils ({METHODOLOGY_CONCEPTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('indicators')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'indicators'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>3. Indicateurs · Pareto, Cpk, 6σ &amp; Taguchi</span>
          </button>
        </div>
      </header>

      {/* TAB 1: INTERACTIVE METHOD FLOW */}
      {activeTab === 'flow' && (
        <div className="space-y-6">
          {/* Scenario selector & custom situation matcher */}
          <section className="bg-white border border-slate-300 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">
                  Choisissez votre situation ou décrivez votre besoin
                </h2>
                <p className="text-xs text-slate-600">
                  L’assistant génère d’abord le flux d’étapes ordonné, puis cliquez sur chaque bloc pour
                  développer la checklist, ouvrir les définitions et manipuler les outils.
                </p>
              </div>

              <div className="flex items-center gap-2 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-96">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={situationQuery}
                    onChange={(e) => setSituationQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleMatchSituation();
                    }}
                    placeholder="Ex: plan d’expérience, équipe projet, sécurité, fuite..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleMatchSituation()}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-600 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Cibler</span>
                </button>
              </div>
            </div>

            {/* Quick Example Suggestions */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-slate-600 mr-1">Exemples :</span>
              {QUICK_SITUATIONS.map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleMatchSituation(sq)}
                  className="px-2.5 py-1 font-semibold text-slate-700 bg-slate-100 hover:bg-sky-100 hover:text-sky-950 border border-slate-300 rounded-md cursor-pointer transition-colors"
                >
                  {sq}
                </button>
              ))}
            </div>

            {/* Visual Targeting Result Banner */}
            {matchFeedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                  matchFeedback.fallbackUsed
                    ? 'bg-amber-50/80 border-amber-300'
                    : 'bg-sky-50/90 border-sky-300'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-950">
                    {matchFeedback.fallbackUsed
                      ? `Aucune correspondance exacte pour « ${matchFeedback.query} » — parcours le plus proche activé :`
                      : `Parcours ciblé pour « ${matchFeedback.query} » :`}{' '}
                    <span className="text-sky-900">{matchFeedback.scenarioTitle}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMatchFeedback(null)}
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Outils &amp; définitions recommandés :
                  </span>
                  {matchFeedback.matchedConcepts.map((mc) => (
                    <button
                      key={`mf-${mc.id}`}
                      type="button"
                      onClick={() => openConceptDetail(mc.id, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-md cursor-pointer transition-colors"
                    >
                      <Wrench className="w-3 h-3" />
                      <span>{mc.shortName}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {METHOD_SCENARIOS.map((sc) => {
                const active = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSelectScenario(sc.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      active
                        ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                        : 'bg-slate-50 text-slate-900 border-slate-300 hover:border-sky-600 hover:bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <span
                        className={`text-[10px] font-bold ${
                          active ? 'text-sky-300' : 'text-sky-800'
                        }`}
                      >
                        {sc.domainLabel}
                      </span>
                      <p className="text-xs font-extrabold leading-snug">{sc.situationTitle}</p>
                    </div>
                    <p
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {sc.steps.length} étapes · Cliquer pour dérouler →
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Visual Interactive Pipeline Flow */}
          <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="space-y-1">
                <p className="text-xs font-bold text-sky-800">{activeScenario.userPromptExample}</p>
                <h2 className="text-lg font-extrabold text-slate-950">
                  {activeScenario.situationTitle}
                </h2>
                <p className="text-xs text-slate-600">{activeScenario.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5 rounded-lg tabular-nums">
                  Progression : {doneChecklistCount} / {totalChecklistCount} actions
                </span>
                <button
                  type="button"
                  onClick={() => setExpandAllSteps((v) => !v)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {expandAllSteps ? 'Vue étape ciblée' : 'Tout déplier'}
                </button>
              </div>
            </div>

            {/* Clickable Horizontal Workflow Diagram */}
            <div className="overflow-x-auto pb-2">
              <div className="flex items-stretch gap-2 min-w-[780px]">
                {activeScenario.steps.map((st, idx) => {
                  const isActive = st.id === activeStepId;
                  const stepDoneCount = st.checklist.filter(
                    (_, cIdx) => checkedChecklist[`${st.id}-${cIdx}`]
                  ).length;
                  const allDone = stepDoneCount === st.checklist.length;
                  return (
                    <div key={st.id} className="flex items-center flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveStepId(st.id)}
                        className={`w-full h-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isActive
                            ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-sm'
                            : allDone
                            ? 'bg-emerald-50 border-emerald-300 text-slate-950 hover:border-emerald-500'
                            : 'bg-slate-50 border-slate-300 text-slate-900 hover:border-sky-600 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-mono font-extrabold ${
                              isActive
                                ? 'text-sky-400'
                                : allDone
                                ? 'text-emerald-700'
                                : 'text-sky-800'
                            }`}
                          >
                            ÉTAPE {st.stepNumber}
                          </span>
                          <span
                            className={`text-[10px] font-mono tabular-nums ${
                              isActive ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {stepDoneCount}/{st.checklist.length}
                          </span>
                        </div>

                        <p className="text-xs font-extrabold leading-snug">{st.title}</p>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {st.tools.map((tl) => (
                            <span
                              key={tl.conceptId}
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                isActive
                                  ? 'bg-sky-900/60 text-sky-200 border-sky-700'
                                  : 'bg-white text-slate-700 border-slate-300'
                              }`}
                            >
                              {tl.label}
                            </span>
                          ))}
                        </div>
                      </button>

                      {idx < activeScenario.steps.length - 1 && (
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mx-1" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expandable Step Details */}
            <div className="space-y-4">
              {activeScenario.steps.map((st) => {
                const isExpanded = expandAllSteps || st.id === activeStepId;
                return (
                  <article
                    key={`detail-${st.id}`}
                    className={`border rounded-xl transition-colors ${
                      isExpanded ? 'border-sky-600 bg-white' : 'border-slate-300 bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveStepId(st.id)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-extrabold text-sky-800 shrink-0">
                          {st.stepNumber}
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-950 truncate">
                          {st.title}
                        </h3>
                        <span className="hidden sm:inline text-xs text-slate-500">
                          · {st.roleSummary} ({st.durationHint})
                        </span>
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-2 border-t border-slate-200 space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                          {/* Left: Objective + Actionable Checklist */}
                          <div className="lg:col-span-7 space-y-3">
                            <p className="text-xs text-slate-700 leading-relaxed">
                              <strong className="text-slate-950">Objectif :</strong> {st.objective}
                            </p>

                            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                              <p className="text-xs font-extrabold text-slate-900">
                                Actions terrain à dérouler
                              </p>
                              <div className="space-y-1.5">
                                {st.checklist.map((item, idx) => {
                                  const key = `${st.id}-${idx}`;
                                  const done = Boolean(checkedChecklist[key]);
                                  return (
                                    <label
                                      key={key}
                                      className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer select-none py-0.5"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={done}
                                        onChange={() => toggleChecklistItem(key)}
                                        className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                                      />
                                      <span className={done ? 'line-through text-slate-500' : ''}>
                                        {item}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Right: Example, Deliverable, Trap, Linked Tools */}
                          <div className="lg:col-span-5 space-y-3 text-xs">
                            <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1">
                              <p className="font-extrabold text-sky-950">Exemple appliqué</p>
                              <p className="text-slate-800 leading-relaxed">{st.concreteExample}</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-0.5">
                                <p className="font-bold text-emerald-900">Livrable attendu</p>
                                <p className="text-slate-800">{st.deliverable}</p>
                              </div>
                              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-0.5">
                                <p className="font-bold text-amber-900">Piège à éviter</p>
                                <p className="text-slate-800">{st.trapToAvoid}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {st.tools.map((tl) => (
                                <button
                                  key={`go-${tl.conceptId}`}
                                  type="button"
                                  onClick={() => openConceptDetail(tl.conceptId, false)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 border border-sky-300 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                  <span>Définition &amp; Outil : {tl.label}</span>
                                </button>
                              ))}

                              {st.linkedRoute && onNavigate && (
                                <button
                                  type="button"
                                  onClick={() => onNavigate(st.linkedRoute!.route)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
                                >
                                  <span>{st.linkedRoute.label}</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: CONCEPTS, DEFINITIONS & INTERACTIVE TOOLS LIBRARY */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          {/* Category Filter + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1.5 bg-white border border-slate-300 rounded-xl overflow-x-auto shadow-xs">
              {CONCEPT_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={conceptSearch}
                onChange={(e) => setConceptSearch(e.target.value)}
                placeholder="Rechercher AMDEC, 8D, 5S, Pareto..."
                className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Directory List */}
            <aside className="xl:col-span-4 bg-white border border-slate-300 rounded-2xl divide-y divide-slate-200 overflow-hidden shadow-xs">
              {filteredConcepts.map((c) => {
                const active = c.id === focusedConcept.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectDirectoryConcept(c.id)}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      active ? 'bg-[#0B192C] text-white' : 'hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p
                        className={`text-[10px] font-bold ${
                          active ? 'text-sky-300' : 'text-sky-800'
                        }`}
                      >
                        {c.category}
                      </p>
                      <p className="text-xs font-extrabold truncate">{c.shortName}</p>
                      <p
                        className={`text-[11px] line-clamp-1 ${
                          active ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {c.tagline}
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 ${
                        active ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
              {filteredConcepts.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-600">
                  Aucun concept trouvé pour cette recherche.
                </div>
              )}
            </aside>

            {/* Right Interactive Concept Workspace */}
            <section className="xl:col-span-8 bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
              {/* Breadcrumb Back Navigation */}
              {prevConceptLabel && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={goBackConcept}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour à « {prevConceptLabel} »</span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-500">
                    Navigation croisée ({conceptHistory.length})
                  </span>
                </div>
              )}

              {/* Title + Norme */}
              <div className="pb-4 border-b border-slate-200 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-sky-800">{focusedConcept.category}</span>
                  {focusedConcept.standardRef && (
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                      {focusedConcept.standardRef}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-extrabold text-slate-950">{focusedConcept.name}</h2>
                <p className="text-xs font-semibold text-slate-600">{focusedConcept.tagline}</p>
              </div>

              {/* SECTION 1: À QUOI ÇA SERT ? + QUAND L'UTILISER */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-sky-50/60 border border-sky-200 rounded-xl space-y-2">
                  <h3 className="text-xs font-extrabold text-sky-950 inline-flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-sky-800" />
                    <span>À quoi ça sert ?</span>
                  </h3>
                  <p className="text-xs text-slate-800 leading-relaxed">
                    {focusedConcept.whatIsItFor}
                  </p>
                  <ul className="space-y-1 pt-1">
                    {focusedConcept.benefits.map((b, idx) => (
                      <li key={`ben-${idx}`} className="flex items-start gap-2 text-[11.5px] text-slate-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <h3 className="text-xs font-extrabold text-slate-950">
                    Définition &amp; Quand l’utiliser
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {focusedConcept.definition}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-200">
                    <strong className="text-slate-950">Quand :</strong> {focusedConcept.whenToUse}
                  </p>
                  <p className="text-[11px] font-mono font-bold text-sky-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    {focusedConcept.keyFormulaOrRule}
                  </p>
                </div>
              </div>

              {/* 3 Pillars / Enjeux (when defined) */}
              {focusedConcept.pillars && focusedConcept.pillars.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {focusedConcept.pillars.map((pl) => (
                    <div
                      key={pl.title}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1"
                    >
                      <h4 className="text-xs font-extrabold text-slate-950">{pl.title}</h4>
                      <p className="text-[11.5px] text-slate-700 leading-snug">{pl.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* SECTION 2: COMMENT LE METTRE EN PLACE (GUIDE PRATIQUE ÉTAPE PAR ÉTAPE) */}
              <div className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <h3 className="text-sm font-extrabold text-slate-950 inline-flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-sky-800" />
                    <span>Comment le mettre en place : Étapes clés</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    {focusedConcept.implementationGuide.length} étapes terrain
                  </span>
                </div>

                <div className="space-y-4">
                  {focusedConcept.implementationGuide.map((step, sIdx) => (
                    <div
                      key={`impl-${sIdx}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 space-y-2"
                    >
                      <h4 className="text-xs sm:text-sm font-extrabold text-slate-950">
                        {step.stepTitle}
                      </h4>
                      <ul className="space-y-1.5 pl-1">
                        {step.bullets.map((blt, bIdx) => (
                          <li
                            key={`blt-${sIdx}-${bIdx}`}
                            className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                          >
                            <span className="text-sky-700 font-bold mt-0.5">•</span>
                            <span>
                              <strong className="text-slate-950">{blt.lead}</strong> {blt.text}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {step.linkedConcepts && step.linkedConcepts.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Outil / principe associé :
                          </span>
                          {step.linkedConcepts.map((lnk) => (
                            <button
                              key={`step-lnk-${sIdx}-${lnk.conceptId}`}
                              type="button"
                              onClick={() => openConceptDetail(lnk.conceptId, true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-300 rounded-md cursor-pointer transition-colors"
                            >
                              <span>{lnk.label}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Prerequisite Callout with Direct Clickable Links */}
              {focusedConcept.prerequisitesNote && (
                <div className="p-4 bg-sky-50/80 border border-sky-300 rounded-xl space-y-2.5">
                  <div className="flex items-start gap-2">
                    <Link2 className="w-4 h-4 text-sky-800 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-xs font-extrabold text-sky-950">
                        {focusedConcept.prerequisitesNote.title}
                      </h3>
                      <p className="text-xs text-slate-800 leading-relaxed">
                        {focusedConcept.prerequisitesNote.text}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    {focusedConcept.prerequisitesNote.conceptLinks.map((lnk) => (
                      <button
                        key={`pre-${lnk.conceptId}`}
                        type="button"
                        onClick={() => openConceptDetail(lnk.conceptId, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors cursor-pointer shadow-xs"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Ouvrir définition &amp; outil : {lnk.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive Tool for Doing It */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-slate-950 inline-flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-800" />
                    <span>Outil Interactif pour le Réaliser ({focusedConcept.shortName})</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Modifiez les curseurs, champs ou tableaux ci-dessous
                  </span>
                </div>
                <MethodologyVisual visualKey={focusedConcept.visualKey} />
              </div>

              {/* Optional Sample Table */}
              {focusedConcept.sampleTable && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-slate-950">
                    {focusedConcept.sampleTable.title}
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200">
                          {focusedConcept.sampleTable.headers.map((h) => (
                            <th key={h} className="px-2.5 py-2 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {focusedConcept.sampleTable.rows.map((row, rIdx) => (
                          <tr key={`st-row-${rIdx}`}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={`st-cell-${rIdx}-${cIdx}`}
                                className={`px-2.5 py-2 ${
                                  cIdx === 0 ? 'font-bold text-slate-950' : 'text-slate-700'
                                } ${
                                  cIdx >= 4 && cIdx <= 7 ? 'font-mono font-bold text-center' : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Example + Trap */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1">
                  <h3 className="text-xs font-extrabold text-sky-950">
                    Exemple concret terrain
                  </h3>
                  <p className="text-xs text-slate-800 leading-relaxed">
                    {focusedConcept.industrialExample}
                  </p>
                </div>
                <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl space-y-1">
                  <h3 className="text-xs font-extrabold text-amber-950">Piège classique à éviter</h3>
                  <p className="text-xs text-amber-950 leading-relaxed">
                    {focusedConcept.pitfallToAvoid}
                  </p>
                </div>
              </div>

              {/* Related Concepts Cross-Links (Amont / Complément / Aval) */}
              {focusedConcept.relatedConcepts.length > 0 && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <h3 className="text-xs font-extrabold text-slate-950 inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-sky-800" />
                    <span>Concepts &amp; Outils Liés (Amont · Complément · Aval)</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {focusedConcept.relatedConcepts.map((rel) => {
                      const relColor =
                        rel.relation === 'Amont'
                          ? 'bg-sky-100 text-sky-900 border-sky-300'
                          : rel.relation === 'Aval'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-slate-100 text-slate-800 border-slate-300';
                      return (
                        <button
                          key={`rel-${rel.conceptId}-${rel.label}`}
                          type="button"
                          onClick={() => openConceptDetail(rel.conceptId, true)}
                          className="p-3.5 bg-slate-50 hover:bg-white border border-slate-200 hover:border-sky-600 rounded-xl text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded border ${relColor}`}
                              >
                                {rel.relation}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-700 transition-colors" />
                            </div>
                            <p className="text-xs font-extrabold text-slate-950">{rel.label}</p>
                            <p className="text-[11px] text-slate-600 leading-snug">{rel.summary}</p>
                          </div>
                          <span className="text-[11px] font-bold text-sky-800 group-hover:underline">
                            Définition &amp; Outil →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: QUALITY INDICATORS (PARETO 80/20, CP/CPK & DPMO + STUDIES) */}
      {activeTab === 'indicators' && (
        <QualityIndicatorsPanel onNavigate={onNavigate} />
      )}
    </div>
  );
}

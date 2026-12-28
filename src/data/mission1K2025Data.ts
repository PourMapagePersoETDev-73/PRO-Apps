export type DecisionMatrixScore = {
  id: string;
  criterion: string;
  weight: number;
  standardYudo: number;
  hybridRetained: number;
  modulflowNoPlate: number;
};

export interface MissionRowPair {
  id: string;
  label: string;
  value: string;
}

export interface DiameterClassRow {
  id: string;
  classe: string;
  busesBefore: string;
  manifoldsBefore: string;
  target: string;
  isPending?: boolean;
}

export interface DecisionRow {
  id: string;
  element: string;
  decision: string;
  reason: string;
}

export interface ImplementationActionRow {
  id: string;
  action: string;
  actors: string;
  milestone: string;
  resultOrIssue: string;
  isPending?: boolean;
}

export interface ResultRow {
  id: string;
  indicator: string;
  before: string;
  result: string;
  proof: string;
  isPending?: boolean;
}

export interface CompetencyRow {
  id: string;
  block: string;
  action: string;
  proof: string;
}

export interface GanttTask {
  id: string;
  step: string;
  dates: string;
  durationLabel: string;
  /** Week index relative to S38 = 0 */
  startWeek: number;
  durationWeeks: number;
  color: 'navy' | 'teal' | 'slate' | 'orange';
}

export interface ParetoRow {
  id: string;
  label: string;
  classe: 'Classe 1' | 'Classe 2' | 'Classe 3';
  count: number | null;
}

export interface IshikawaBranch {
  id: 'matiere' | 'mainDoeuvre' | 'methode' | 'milieu' | 'materiel';
  label: string;
  status: 'confirm' | 'fact';
  causes: string[];
}

export interface EightDStep {
  code: string;
  title: string;
  content: string;
  status: 'Fait' | 'À compléter' | 'En cours';
}

export interface MethodChecklistRow {
  id: string;
  method: string;
  used: 'Oui' | 'À confirmer' | 'Non';
  proof: string;
}

export interface BrainstormingItem {
  id: string;
  axis: 'Produit / Architecture' | 'Gamme / Diamètres' | 'Logistique / Délai' | 'Budget / Salon K2025';
  idea: string;
  origin: string;
  status: 'Retenue' | 'En parallèle' | 'Écartée' | 'À compléter';
  impact: string;
}

export interface QqoqccpRow {
  id: string;
  letter: string;
  label: string;
  partsAndBuild: string;
  marketingAndDocs: string;
  goodiesAndStand: string;
}

export interface BudgetResourceRow {
  id: string;
  item: string;
  owner: 'Groupe Yudo' | 'Interne FR' | 'Externe' | 'À confirmer';
  amountEur: string;
  note: string;
  isPending?: boolean;
}

export interface FiveWhyChain {
  id: string;
  title: string;
  symptom: string;
  whys: string[];
  rootCause: string;
  countermeasure: string;
}

export interface K2025GanttTask {
  id: string;
  stream: 'Technique' | 'Fab. & Flux' | 'Marketing' | 'Salon K2025';
  label: string;
  owner: string;
  /** Offset in months relative to May 1, 2025 (0 = Mai, 1 = Juin, 2 = Juil., 3 = Août, 4 = Sept., 5 = Oct.) */
  startMonth: number;
  durationMonths: number;
  milestoneLabel?: string;
  isPending?: boolean;
}

export interface Mission1K2025State {
  meta: {
    headerEyebrow: string;
    coverEyebrow: string;
    coverTitle: string;
    coverSubtitle: string;
    candidate: string;
    candidateRole: string;
    mentor: string;
    missionTitle: string;
    missionPeriod: string;
    missionEyebrow: string;
    footer: string;
  };
  mission: {
    schemaVersion?: number;
    rows: MissionRowPair[];
    org: {
      boss: string;
      bossSub: string;
      lead: string;
      leadSub: string;
      china: string;
      france: string;
      factory: string;
      korea: string;
    };
    compactGantt: Array<{
      id: string;
      label: string;
      owner: string;
      tone: 'navy' | 'teal' | 'orange';
      startMonth: number;
      durationMonths: number;
      barLabel?: string;
    }>;
    todoBudgetVolume: string;
    annualSystems: string;
    annualPoints: string;
    budgetEur: string;
  };
  analyser: {
    diameterClasses: DiameterClassRow[];
    runipsysThickness: string;
    competitorsThickness: string;
    thicknessConsequence: string;
    pillarCostTitle: string;
    pillarCostText: string;
    pillarDelayTitle: string;
    pillarDelayText: string;
    pillarDiversityTitle: string;
    pillarDiversityText: string;
    combosBefore: string;
    combosAfter: string;
    todoNote: string;
  };
  decider: {
    rows: DecisionRow[];
    decisionDate: string;
    matrix: DecisionMatrixScore[];
    todoNote: string;
  };
  miseEnOeuvre: {
    actions: ImplementationActionRow[];
    todoNote: string;
  };
  resultats: {
    rows: ResultRow[];
    standFeedback: string;
    todoNote: string;
  };
  recul: {
    successes: string;
    limits: string;
    todayUpgrade: string;
    keyQuote: string;
  };
  competences: {
    rows: CompetencyRow[];
  };
  costs: {
    pointsPerSystem: number;
    modulflowPurchase: number;
    optimaxPurchase: number;
    cnToMery: number;
    meryToClient: number;
    ptSharePct: number;
    itSharePct: number;
    otherSharePct: number;
    directGainDays: string;
    directCostNote: string;
    price2012: number;
    price2024: number;
    priceTarget: number;
    priceIdeal: number;
    analysisNote: string;
  };
  planning: {
    refLabel: string;
    totalSummary: string;
    currentBenchmark: string;
    keyStatement: string;
    tasks: GanttTask[];
    todoNote: string;
  };
  pareto: {
    rows: ParetoRow[];
    isDemoData: boolean;
    horizonNote: string;
    todoNote: string;
  };
  ishikawa: {
    effect: string;
    branches: IshikawaBranch[];
    note: string;
  };
  eightD: {
    problemTitle: string;
    steps: EightDStep[];
  };
  methodsChecklist: MethodChecklistRow[];
  brainstorming: {
    sessionNote: string;
    items: BrainstormingItem[];
  };
  qqoqccp: {
    objective: string;
    rows: QqoqccpRow[];
  };
  budget: {
    principle: string;
    rows: BudgetResourceRow[];
    todoNote: string;
  };
  fiveWhys: {
    chains: FiveWhyChain[];
  };
  k2025Gantt: {
    title: string;
    note: string;
    tasks: K2025GanttTask[];
    todoNote: string;
  };
  sixCriteria: {
    problematique: string;
    responsabilite: string;
    demarche: string;
    competences: string;
    resultats: string;
    recul: string;
  };
}

export const MISSION1_STORAGE_KEY = 'mission1_k2025_deck_v1';

export const MISSION1_SOURCE_PDFS = {
  deck: {
    title: 'Présentation missions 1 et 2 (12 pages)',
    url: '/assets/aistudio/Pr_sentation_missions_1_et_2_2__4c1b3fa0.pdf',
  },
  proposal: {
    title: 'Proposition 1 — Missions 1 et 2 (17 pages)',
    url: '/assets/aistudio/Proposition1_Missions1-2_1c275f61.pdf',
  },
};

export const DEMO_PARETO_ROWS: ParetoRow[] = [
  { id: 'p-1', label: 'Cl.1 · Buse Ø16 / Dist. Ø16', classe: 'Classe 1', count: 48 },
  { id: 'p-2', label: 'Cl.1 · Buse Ø14 / Dist. Ø14', classe: 'Classe 1', count: 35 },
  { id: 'p-3', label: 'Cl.1 · Buse Ø18 / Dist. Ø16', classe: 'Classe 1', count: 24 },
  { id: 'p-4', label: 'Cl.2 · Buse Ø10 / Dist. Ø10', classe: 'Classe 2', count: 20 },
  { id: 'p-5', label: 'Cl.1 · Buse Ø20 / Dist. Ø18', classe: 'Classe 1', count: 12 },
  { id: 'p-6', label: 'Cl.2 · Buse Ø12 / Dist. Ø12', classe: 'Classe 2', count: 9 },
  { id: 'p-7', label: 'Cl.1 · Buse Ø24 / Dist. Ø22', classe: 'Classe 1', count: 5 },
  { id: 'p-8', label: 'Cl.3 · Nouveaux petits Ø', classe: 'Classe 3', count: 3 },
];

export const DEFAULT_MISSION1_K2025_STATE: Mission1K2025State = {
  meta: {
    headerEyebrow: 'MISSION 1 · Gammes à prix cible · MAI À OCT. 2025',
    coverEyebrow: 'VAE 2026-27 · INGÉNIEUR GÉNIE INDUSTRIEL · UTT · RNCP37743',
    coverTitle: 'Missions 1 et 2 en détail, environnement technique et matrice de compétences',
    coverSubtitle:
      'Synthèse d’une sélection de mes missions chez Runipsys Europe, de la conception produit au pilotage d’un pôle industriel multisite',
    candidate: 'Alberto Ottaviani',
    candidateRole: 'Responsable produit et industrialisation · Runipsys Europe · 2008 – mars 2026 / fonctions ingénieur 2019 – 2026',
    mentor: 'Accompagnateur - M. CHAKROUN Ayoub - Docteur ingénieur - Maître de conférences UTT',
    missionTitle: 'Piloter une nouvelle gamme à prix cible en cinq mois, présentée au Salon K2025',
    missionPeriod: 'Mai – octobre 2025',
    missionEyebrow: 'MISSION 1 · Gammes à prix cible · MAI À OCT. 2025',
    footer: 'Alberto Ottaviani · VAE Ingénieur Génie Industriel 2026-27 · UTT · RNCP37743',
  },
  mission: {
    schemaVersion: 3,
    rows: [
      {
        id: 'm-contexte',
        label: 'Contexte',
        value:
          'Production transférée chez Yudo (Chine) depuis 2024 ; Runipsys reste trop cher, la concurrence baisse les prix. Le marché de la sous-traitance automobile en France et en Europe se porte très mal.',
      },
      {
        id: 'm-demande',
        label: 'Demande',
        value:
          'Yudo demande une solution pour baisser les prix de vente de nos systèmes à présenter au salon mondial K2025 (Düsseldorf).',
      },
      {
        id: 'm-objectif',
        label: 'Objectif',
        value:
          'Point d’injection : ≈2 200 € → < 1 800 € (idéal 1 500 €), soit -18 % à -32 %.',
      },
      {
        id: 'm-delai',
        label: 'Délai',
        value:
          '5 mois fermes : mai à octobre 2025 (tout prêt le 8 octobre en Allemagne).',
      },
      {
        id: 'm-contraintes',
        label: 'Contraintes',
        value:
          'Préserver l’identité et la différenciation Runipsys ; composants groupes non compatibles (épaisseur distributeur) ; délai de livraison critique.',
      },
      {
        id: 'm-role',
        label: 'Mon rôle',
        value:
          'Compiler les données techniques, arbitrer avec la Chine, présenter les choix au patron et piloter le salon.',
      },
    ],
    org: {
      boss: 'Jin · DG Runipsys Europe · Décision finale',
      bossSub: 'Paul · CEO Groupe Yudo',
      lead: 'Moi · Alberto',
      leadSub: 'Compilation, arbitrage, pilotage',
      china: 'Wenqing (chef Chine)\nZhaoZhao (chef études Wuhan)',
      france: 'ingé rhéologue · 1 pers. BE (impressions, tâches simples) · référent monteur K2025',
      factory: "Sean (Chef d'usine Yudo Suzhou)",
      korea: 'Contact marketing (brochures, supports)',
    },
    compactGantt: [
      {
        id: 'mg-1',
        label: 'Brainstorming, 5 Pourquoi & analyses',
        owner: 'Alberto, Wenqing, ZhaoZhao',
        tone: 'navy',
        startMonth: 0,
        durationMonths: 0.48,
      },
      {
        id: 'mg-2',
        label: 'Arbitrage, décisions & validations Jin',
        owner: 'Alberto → Jin',
        tone: 'navy',
        startMonth: 0.52,
        durationMonths: 0.66,
      },
      {
        id: 'mg-3',
        label: 'Études finales & adaptations',
        owner: 'Alberto, ZhaoZhao',
        tone: 'navy',
        startMonth: 1.0,
        durationMonths: 1.0,
      },
      {
        id: 'mg-4',
        label: 'Fabrication systèmes & pièces démo',
        owner: 'Chef usine Suzhou',
        tone: 'teal',
        startMonth: 2.0,
        durationMonths: 1.44,
      },
      {
        id: 'mg-5',
        label: 'Expédition Chine-Méry',
        owner: 'Alberto, logistique',
        tone: 'teal',
        startMonth: 3.7,
        durationMonths: 0.34,
      },
      {
        id: 'mg-6',
        label: 'Montage, finalisation',
        owner: 'Alberto, réf. monteur FR',
        tone: 'teal',
        startMonth: 4.04,
        durationMonths: 0.52,
      },
      {
        id: 'mg-7',
        label: 'Marketing: brochures, fiches techniques & présentations',
        owner: 'Marketing Corée, rhéologue',
        tone: 'orange',
        startMonth: 3.06,
        durationMonths: 1.88,
      },
      {
        id: 'mg-8',
        label: 'Expédition Allemagne + installation stand',
        owner: '1 pers. BE (FR)',
        tone: 'orange',
        startMonth: 4.74,
        durationMonths: 0.44,
      },
      {
        id: 'mg-9',
        label: 'Salon K2025 Düsseldorf (S1 stand · S2 formation)',
        owner: 'Jin, Alberto + commerciaux',
        tone: 'orange',
        startMonth: 5.2,
        durationMonths: 0.42,
        barLabel: '8 au 15',
      },
    ],
    todoBudgetVolume:
      'Budget sobre (pas de budget dédié) · emplacement salon avec Yudo; goodies fournis par le Groupe // Mobilisation en interne.',
    annualSystems: '',
    annualPoints: '',
    budgetEur: '',
  },
  analyser: {
    diameterClasses: [
      {
        id: 'cl-1',
        classe: 'Classe 1',
        busesBefore: 'Ø 12 à 24 mm',
        manifoldsBefore: 'Ø 12 à 22 mm',
        target: '12 possibilités (à confirmer)',
        isPending: true,
      },
      {
        id: 'cl-2',
        classe: 'Classe 2',
        busesBefore: 'Ø 6 à 16 mm',
        manifoldsBefore: 'Ø 6 à 12 mm',
        target: '1 ou 2 possibilités (à confirmer)',
        isPending: true,
      },
      {
        id: 'cl-3',
        classe: 'Classe 3',
        busesBefore: '—',
        manifoldsBefore: '—',
        target: 'À finaliser : Ø exacts...',
        isPending: true,
      },
    ],
    runipsysThickness: '34 à 52 mm',
    competitorsThickness: '55 à 65 mm',
    thicknessConsequence:
      'Conséquence : beaucoup de composants du groupe Yudo ne sont pas compatibles sans dénaturer nos distributeurs compacts.',
    pillarCostTitle: 'COÛT',
    pillarCostText:
      'Transport (1 500 € CN→Méry + 500 € Méry→client) = 25 à 29 % du coût achat+transport sur un système 6 points (annexe 1).',
    pillarDelayTitle: 'DÉLAI',
    pillarDelayText:
      'Environ 13 semaines sur l’affaire exemple 2024 (R-Project 310730). Repère courant : 2 sem. étude + 1,5 sem. lancement/achats/appro.',
    pillarDiversityTitle: 'DIVERSITÉ',
    pillarDiversityText:
      'Trop de combinaisons buses / distributeurs : références, études, outillages et achats dispersés (annexe 3).',
    combosBefore: '',
    combosAfter: '',
    todoNote: 'À COMPLÉTER — nombre exact de combinaisons avant / après, Pareto des diamètres sur 2 à 3 ans.',
  },
  decider: {
    rows: [
      {
        id: 'd-1',
        element: 'Diamètres d’écoulement',
        decision: 'Restreindre les possibilités (cl.1 → ~12 ; cl.2 → 1 ou 2)',
        reason: 'Économiser, simplifier études, outillages et appros',
      },
      {
        id: 'd-2',
        element: 'Classe 3',
        decision: 'La finaliser',
        reason: 'Compléter la gamme petits volumes / empreintes',
      },
      {
        id: 'd-3',
        element: 'Épaisseur distributeur (34 à 52 mm), architecture',
        decision: 'Conserver',
        reason: 'Identité et différenciation face aux concurrents (55 à 65 mm)',
      },
      {
        id: 'd-4',
        element: 'EGS (fournisseur français)',
        decision: 'Conserver',
        reason: 'Qualité et étanchéité reconnue (leakproof)',
      },
      {
        id: 'd-5',
        element: 'Coupleurs, vérins',
        decision: 'Conserver',
        reason: 'Composants stratégiques de fiabilité',
      },
      {
        id: 'd-6',
        element: 'Embouts, rampes hydrauliques, goulottes, colliers, résistances',
        decision: 'Passer aux standards Yudo',
        reason: 'Baisser le coût unitaire et s’aligner sur l’usine Suzhou',
      },
      {
        id: 'd-7',
        element: 'Boîtiers électriques',
        decision: 'Adaptables (peu stratégiques)',
        reason: 'Gains possibles sans impact sur l’étanchéité ni l’identité',
      },
      {
        id: 'd-8',
        element: 'Modulflow sans plaque',
        decision: 'Développer en parallèle',
        reason: 'Se différencier au salon ; mouliste sans plaque à équiper',
      },
    ],
    decisionDate: '',
    matrix: [
      { id: 'mx-cost', criterion: 'Coût cible (< 1 800 €/pt)', weight: 30, standardYudo: 5, hybridRetained: 4, modulflowNoPlate: 3 },
      { id: 'mx-delay', criterion: 'Délai / Industrialisation 5 mois', weight: 30, standardYudo: 4, hybridRetained: 4, modulflowNoPlate: 2 },
      { id: 'mx-qual', criterion: 'Qualité & Étanchéité (EGS / Leakproof)', weight: 25, standardYudo: 2, hybridRetained: 5, modulflowNoPlate: 5 },
      { id: 'mx-diff', criterion: 'Identité & Différenciation (34–52 mm)', weight: 15, standardYudo: 1, hybridRetained: 4, modulflowNoPlate: 5 },
    ],
    todoNote: 'À COMPLÉTER — confirmer les pondérations / notes de la matrice de décision et préciser la date exacte des arbitrages.',
  },
  miseEnOeuvre: {
    actions: [
      {
        id: 'a-1',
        action: 'Compiler les données et arbitrer les composants (brainstorming)',
        actors: 'Moi, Wenqing, ZhaoZhao',
        milestone: 'mai 2025 → ...',
        resultOrIssue: 'À compléter',
        isPending: true,
      },
      {
        id: 'a-2',
        action: 'Faire valider les choix techniques et gamme',
        actors: 'Moi → Jin',
        milestone: 'À préciser',
        resultOrIssue: 'À compléter',
        isPending: true,
      },
      {
        id: 'a-3',
        action: 'Fabriquer les pièces de démonstration',
        actors: 'Usine Yudo Suzhou',
        milestone: 'Avant le salon',
        resultOrIssue: '100 % conformes et à l’heure',
      },
      {
        id: 'a-4',
        action: 'Monter et ajuster les systèmes pour le salon K2025',
        actors: 'Moi, référent monteur France',
        milestone: 'Avant octobre 2025',
        resultOrIssue: 'Ajustements réalisés en France',
      },
      {
        id: 'a-5',
        action: 'Brochures, présentations salon, impressions',
        actors: 'Moi, ingé rhéologue, BE, marketing Corée',
        milestone: 'Octobre 2025',
        resultOrIssue: 'Supports prêts pour K2025',
      },
      {
        id: 'a-6',
        action: 'Tenir le stand et former les commerciaux',
        actors: 'Moi',
        milestone: 'Salon K (oct. 2025)',
        resultOrIssue: '1re semaine stand, 2e semaine formation',
      },
      {
        id: 'a-7',
        action: 'Envoi direct Chine → Portugal (sans transit Méry)',
        actors: 'Moi, logistique / Suzhou',
        milestone: 'À préciser',
        resultOrIssue: 'Même coût, 2 à 3 jours gagnés sur délai critique',
        isPending: true,
      },
    ],
    todoNote: 'À COMPLÉTER — dates exactes du rétroplanning, aléas rencontrés en cours de route et actions correctives.',
  },
  resultats: {
    rows: [
      { id: 'r-1', indicator: 'Gammes à K2025', before: '—', result: 'EasyOflow, EasyMflow, EasyCflow', proof: 'Brochures, photos' },
      { id: 'r-2', indicator: 'Pièces de Chine (démo)', before: '—', result: '100 % conformes, livrées à l’heure', proof: 'Courriels, planning' },
      { id: 'r-3', indicator: 'Joints de vérin', before: '200 °C (56 €)', result: '240 °C (+2 €)', proof: 'Devis, fiche joint' },
      { id: 'r-4', indicator: 'Diamètres classe 1 / classe 2', before: 'Large éventail (12–24 / 6–16)', result: '12 / 1 ou 2 (à confirmer)', proof: 'Tableau de gamme', isPending: true },
      { id: 'r-5', indicator: 'Modulflow sans plaque', before: '—', result: 'Essais concordants avec la simulation', proof: 'Capture SolidWorks' },
      { id: 'r-6', indicator: 'Prix du point', before: '2 200 €', result: 'À chiffrer (cible < 1 800 €)', proof: 'Chiffrage final', isPending: true },
    ],
    standFeedback:
      'Retours du stand : la gamme hybride intéresse mais le marché est en forte baisse. La série Modulflow sans plaque a été arrêtée par le redressement judiciaire fin 2025.',
    todoNote: 'À COMPLÉTER — chiffrage final du coût / point obtenu après rationalisation et envoi direct.',
  },
  recul: {
    successes: 'Salon tenu en 5 mois ; identité Runipsys préservée ; équipe temporaire mobilisée sans service marketing dédié ; gain logistique direct PT (−2 à 3 j).',
    limits: 'Compatibilité limitée avec les composants standards du groupe (34–52 vs 55–65 mm) ; forte dépendance à Yudo ; série non déployée suite au redressement judiciaire.',
    todayUpgrade: 'Formaliser un cahier des charges partagé Chine–Corée–France dès T0 ; organiser des revues de conception avec SAV et terrain ; documenter coût de revient et jalons.',
    keyQuote: 'L’innovation industrielle est d’abord un flux d’information : la réussite dépend d’un référentiel technique partagé entre les acteurs.',
  },
  competences: {
    rows: [
      { id: 'c-a', block: 'A · Concevoir', action: 'Arbitrage des composants, simulation thermique, Modulflow sans plaque', proof: 'Plans, simulation SolidWorks' },
      { id: 'c-b', block: 'B · Planifier', action: 'Rétroplanning sur 5 mois, optimisation flux direct PT', proof: 'Planning, suivis logistiques' },
      { id: 'c-c', block: 'C · Décider (opérationnel)', action: 'Contrôle des maquettes, ajustements, fiabilisation joints vérins (240 °C)', proof: 'Comptes rendus, fiches joints' },
      { id: 'c-d', block: 'D · Conduire le changement', action: 'Animation équipe temporaire, formation des commerciaux au salon K', proof: 'Supports, présentations' },
      { id: 'c-x', block: 'X · Mener un projet', action: 'Pilotage de bout en bout, compilation coûts/techniques, présentation au patron', proof: 'Présentations direction' },
      { id: 'c-t', block: 'T · Transversal', action: 'Coordination Chine, Corée du Sud, Italie, Portugal ; prise de recul', proof: 'Courriels, dossiers techniques' },
    ],
  },
  costs: {
    pointsPerSystem: 6,
    modulflowPurchase: 6000,
    optimaxPurchase: 5000,
    cnToMery: 1500,
    meryToClient: 500,
    ptSharePct: 55,
    itSharePct: 25,
    otherSharePct: 20,
    directGainDays: '2 à 3 jours',
    directCostNote: 'Envoi direct Chine → Portugal au même coût que le transit Méry (≈ 500 € économisés sur la re-expédition / neutralisés en fret direct), mais −2 à 3 jours critiques gagnés.',
    price2012: 4000,
    price2024: 2200,
    priceTarget: 1800,
    priceIdeal: 1500,
    analysisNote:
      'Attention : prix de vente ≠ coût de revient. Hors douane, montage, SAV et coûts de structure. À 1 500 €/pt, la marge achat+transport (1 000 € Modulflow / 2 000 € Optimax) ne couvre probablement plus les frais : agir à la fois sur l’achat ET la logistique.',
  },
  planning: {
    refLabel: 'Planning type d’après R-Project, affaire 310730 (2024) : de l’étude à la fin du montage au Portugal.',
    totalSummary: 'Environ 13 semaines au total (S38 → S51).',
    currentBenchmark: 'Repère courant : étude 2 sem. · lancement, achats, approvisionnement 1,5 sem.',
    keyStatement: 'Le délai de livraison est le critère n° 1 dans ce business.',
    tasks: [
      { id: 'g-1', step: 'Étude', dates: '17/09–10/10', durationLabel: '3,5 sem.', startWeek: 0, durationWeeks: 3.5, color: 'navy' },
      { id: 'g-2', step: 'Pôle lancement', dates: '11/10–14/10', durationLabel: '2 j', startWeek: 3.5, durationWeeks: 0.5, color: 'teal' },
      { id: 'g-3', step: 'Approvisionnement', dates: '15/10–21/10', durationLabel: '1 sem.', startWeek: 4.0, durationWeeks: 1.0, color: 'teal' },
      { id: 'g-4', step: 'Usinage', dates: '22/10–18/11', durationLabel: '4 sem.', startWeek: 5.0, durationWeeks: 4.0, color: 'teal' },
      { id: 'g-5', step: 'Contrôle', dates: '19/11–21/11', durationLabel: '3 j', startWeek: 9.0, durationWeeks: 0.5, color: 'slate' },
      { id: 'g-6', step: 'Montage', dates: '22/11–05/12', durationLabel: '2 sem.', startWeek: 9.5, durationWeeks: 2.0, color: 'slate' },
      { id: 'g-7', step: 'Expédition', dates: '06/12–09/12', durationLabel: '2 j', startWeek: 11.5, durationWeeks: 0.5, color: 'orange' },
      { id: 'g-8', step: 'Montage Portugal (Yudo)', dates: '10/12–16/12', durationLabel: '1 sem.', startWeek: 12.0, durationWeeks: 1.0, color: 'orange' },
    ],
    todoNote: 'À COMPLÉTER — délais moyens réels sur plusieurs affaires (avant / après envoi direct Portugal).',
  },
  pareto: {
    rows: [
      { id: 'p-1', label: 'Cl.1 · Buse Ø...', classe: 'Classe 1', count: null },
      { id: 'p-2', label: 'Cl.1 · Buse Ø...', classe: 'Classe 1', count: null },
      { id: 'p-3', label: 'Cl.1 · Buse Ø...', classe: 'Classe 1', count: null },
      { id: 'p-4', label: 'Cl.2 · Buse Ø...', classe: 'Classe 2', count: null },
      { id: 'p-5', label: 'Cl.2 · Buse Ø...', classe: 'Classe 2', count: null },
      { id: 'p-6', label: 'Cl.3 · Buse Ø...', classe: 'Classe 3', count: null },
    ],
    isDemoData: false,
    horizonNote: 'Données à extraire : buses et distributeurs par diamètre, par classe, sur 2 à 3 ans.',
    todoNote: 'Lecture prévue : conserver les diamètres couvrant ~80 % des affaires, puis traiter les exceptions.',
  },
  ishikawa: {
    effect: 'Coût > 1 800 €/pt\n& délai 13 sem.',
    branches: [
      {
        id: 'matiere',
        label: 'Matière / Composants',
        status: 'fact',
        causes: [
          'Distributeurs 34–52 mm ≠ Yudo 55–65 mm',
          'Incompatibilité composants groupe',
          'Joints 200 °C → 240 °C (+2 €)',
        ],
      },
      {
        id: 'mainDoeuvre',
        label: 'Main-d’œuvre / Orga',
        status: 'fact',
        causes: [
          '4 cultures (FR / CN / KR / IT-PT)',
          'Pas de service marketing dédié',
          'Équipe temporaire en France',
        ],
      },
      {
        id: 'methode',
        label: 'Méthode',
        status: 'confirm',
        causes: [
          'Trop de Ø en cl.1 (12–24) et cl.2 (6–16)',
          'CDC FR–CN–KR tardif à T0',
          'Pareto historique à formaliser',
        ],
      },
      {
        id: 'milieu',
        label: 'Milieu / Flux',
        status: 'fact',
        causes: [
          'Transit CN → Méry → PT (80 %) / IT (10 %)',
          'Transport = 25 à 29 % du coût achat+port',
          'Marché auto européen en baisse',
        ],
      },
      {
        id: 'materiel',
        label: 'Matériel / Outillage',
        status: 'confirm',
        causes: [
          'Dépendance usine Yudo Suzhou',
          'Outillages spécifiques aux petits Ø',
          'Conception Modulflow sans plaque',
        ],
      },
    ],
    note: 'Branches construites à partir des faits K2025 ; valider en revue avec Wenqing / ZhaoZhao ce qui relève d’une analyse formelle.',
  },
  eightD: {
    problemTitle: 'Réduire le coût/pt (2 200 → < 1 800 €) et sécuriser le délai (13 sem.)',
    steps: [
      { code: 'D0', title: 'Urgence', content: 'Échéance salon K2025 (5 mois) & érosion des marges.', status: 'Fait' },
      { code: 'D1', title: 'Équipe', content: 'Alberto (pilote), Wenqing, ZhaoZhao, Jin, rhéologue, BE, monteur, Suzhou, Corée.', status: 'Fait' },
      { code: 'D2', title: 'Problème', content: 'Trop de Ø, incompatibilité 34–52 vs 55–65 mm, transit Méry (2–3 j).', status: 'Fait' },
      { code: 'D3', title: 'Contention', content: 'Envoi direct Chine → PT (−2–3 j) & sélection composants démo salon.', status: 'Fait' },
      { code: 'D4', title: 'Causes racines', content: 'Pareto diamètres (à chiffrer) + Ishikawa 5M + structure coût achat/transport.', status: 'À compléter' },
      { code: 'D5', title: 'Actions perm.', content: 'Restriction Ø (12 / 1–2), finalisation cl.3, standards Yudo non critiques, EGS conservé.', status: 'Fait' },
      { code: 'D6', title: 'Validation', content: 'Pièces Suzhou 100 % conformes, essais Modulflow sans plaque = simu, joints 240 °C.', status: 'Fait' },
      { code: 'D7', title: 'Prévention', content: 'CDC partagé FR–CN–KR dès T0 + revue conception SAV dès l’amont.', status: 'À compléter' },
      { code: 'D8', title: 'Féliciter / Bilan', content: '3 gammes exposées à l’heure ; série interrompue par redressement fin 2025.', status: 'Fait' },
    ],
  },
  methodsChecklist: [
    { id: 'mc-1', method: 'Brainstorming initial (recherche de pistes)', used: 'Oui', proof: 'Comptes rendus réunions FR–CN / synthèse ci-dessous' },
    { id: 'mc-2', method: '5 Pourquoi (causes racines coût & délai)', used: 'Oui', proof: '2 chaînes structurées (coût /pt & délai K2025)' },
    { id: 'mc-3', method: 'Ishikawa · 5M (cartographie facteurs)', used: 'À confirmer', proof: 'Structuré depuis les faits K2025 — à valider en revue' },
    { id: 'mc-4', method: 'Pareto 80/20 (diamètres & coûts)', used: 'À confirmer', proof: 'Trame prête — extraction 2–3 ans à saisir' },
    { id: 'mc-5', method: 'Analyse de la valeur / DFM & Matrice pondérée', used: 'Oui', proof: 'Arbitrage composant par composant & matrice /5' },
    { id: 'mc-6', method: 'QQOQCCP (fab. pièces, marketing, goodies)', used: 'Oui', proof: 'Plan d’organisation 3 lots (dates/coûts à compléter)' },
    { id: 'mc-7', method: 'Budget sobre (appui groupe Yudo / interne)', used: 'Oui', proof: 'Allocation ressources sans budget dédié' },
    { id: 'mc-8', method: 'Gantt K2025 (Mai → Oct. 2025) & R-Project 13 sem.', used: 'Oui', proof: 'Rétroplanning salon + affaire type 310730' },
    { id: 'mc-9', method: 'Simulation SolidWorks & Voix du client (stand)', used: 'Oui', proof: 'Capture simu Modulflow + retours salon K2025' },
    { id: 'mc-10', method: '8D (D0 → D8) — capitalisation', used: 'À confirmer', proof: 'Trame complète — D4/D7 à consolider' },
  ],
  brainstorming: {
    sessionNote:
      'Étape 1 (mai 2025) : ouvrir le champ des possibles avec Wenqing (Chine), ZhaoZhao (études Chine), Jin (patron) et l’appui France avant de filtrer via 5 Pourquoi, Pareto et matrice pondérée.',
    items: [
      {
        id: 'bs-1',
        axis: 'Gamme / Diamètres',
        idea: 'Restreindre drastiquement les combinaisons Ø buses / distributeurs (cl.1 → ~12 ; cl.2 → 1–2)',
        origin: 'Alberto / BE Chine',
        status: 'Retenue',
        impact: 'Simplifie études, outillages et achats',
      },
      {
        id: 'bs-2',
        axis: 'Gamme / Diamètres',
        idea: 'Finaliser la classe 3 pour compléter l’offre petits volumes',
        origin: 'Équipe produit / Chine',
        status: 'Retenue',
        impact: 'Couvre les besoins manquants (Ø à préciser)',
      },
      {
        id: 'bs-3',
        axis: 'Produit / Architecture',
        idea: 'Fusionner à 100 % avec les standards épaisseur Yudo (55–65 mm)',
        origin: 'Demande groupe Yudo',
        status: 'Écartée',
        impact: 'Perte d’identité & incompatibilité avec 34–52 mm',
      },
      {
        id: 'bs-4',
        axis: 'Produit / Architecture',
        idea: 'Gamme hybride : garder 34–52 mm, EGS, coupleurs, vérins + basculer pièces non critiques chez Yudo',
        origin: 'Brainstorming FR–CN',
        status: 'Retenue',
        impact: 'Préserve leakproof & baisse coûts unitaires',
      },
      {
        id: 'bs-5',
        axis: 'Produit / Architecture',
        idea: 'Développer Modulflow sans plaque (réutilisation système existant Italie)',
        origin: 'Alberto',
        status: 'En parallèle',
        impact: 'Différenciation forte à coût prototype limité',
      },
      {
        id: 'bs-6',
        axis: 'Produit / Architecture',
        idea: 'Passer les joints de vérin de 200 °C à 240 °C (+2 € sur 56 €)',
        origin: 'Revue technique FR',
        status: 'Retenue',
        impact: 'Fiabilité thermique accrue à faible surcoût',
      },
      {
        id: 'bs-7',
        axis: 'Logistique / Délai',
        idea: 'Envoyer directement Chine → Portugal sans transit par Méry',
        origin: 'Alberto',
        status: 'Retenue',
        impact: 'Même coût, −2 à 3 jours gagnés sur délai critique',
      },
      {
        id: 'bs-8',
        axis: 'Budget / Salon K2025',
        idea: 'S’appuyer sur Yudo Suzhou (pièces démo) & marketing Corée + ressources internes BE/monteur',
        origin: 'Pilotage K2025',
        status: 'Retenue',
        impact: 'Coût trésorerie externe minimal (pas de budget dédié)',
      },
      {
        id: 'bs-9',
        axis: 'Gamme / Diamètres',
        idea: 'À compléter — autre piste évoquée lors des séances (ex. boîtiers, outillages, sous-traitance)',
        origin: 'À compléter',
        status: 'À compléter',
        impact: 'À quantifier',
      },
    ],
  },
  qqoqccp: {
    objective: 'Organiser concrètement la préparation K2025 (fab. pièces, marketing/brochures, goodies/stand) en mode sobre et multi-sites.',
    rows: [
      {
        id: 'q-quoi',
        letter: 'Q',
        label: 'Quoi (livrables)',
        partsAndBuild: 'Pièces de démo hybrides (EasyOflow, EasyMflow, EasyCflow) + systèmes montés & ajustés + Modulflow sans plaque.',
        marketingAndDocs: 'Brochures gammes, présentations salon, fiches techniques, impressions.',
        goodiesAndStand: 'Goodies visiteurs, habillage stand, supports de formation commerciaux (sem. 2).',
      },
      {
        id: 'q-qui',
        letter: 'Q',
        label: 'Qui (responsables)',
        partsAndBuild: 'Alberto (pilote), Wenqing & ZhaoZhao (BE Chine), chef usine Yudo Suzhou, référent monteur FR.',
        marketingAndDocs: 'Alberto, ingé rhéologue (contenus), 1 pers. BE (impressions / tâches simples), contact marketing Corée.',
        goodiesAndStand: 'Alberto + contact marketing Corée / groupe Yudo (à préciser qui commande/valide).',
      },
      {
        id: 'q-ou',
        letter: 'O',
        label: 'Où (sites)',
        partsAndBuild: 'Usinage : Yudo Suzhou (CN) · Montage/ajustements démo : France · Client final : PT (80 %) / IT (10 %).',
        marketingAndDocs: 'Conception à distance FR–KR · Impressions en interne BE (FR) · Diffusion stand Düsseldorf (DE).',
        goodiesAndStand: 'Approvisionnement groupe / local (à compléter) · Salon K2025 Düsseldorf (Hall/stand à compléter).',
      },
      {
        id: 'q-quand',
        letter: 'Q',
        label: 'Quand (échéances)',
        partsAndBuild: 'Mai : arbitrage · Été : fab. Suzhou · Sept. : réception & montage FR · Début oct. : prêt salon (dates exactes à compléter).',
        marketingAndDocs: 'Août–sept. : rédaction & maquettes · Fin sept. : validation Jin & impressions (dates à compléter).',
        goodiesAndStand: 'Commande goodies : à compléter · Montage stand : début oct. · Sem. 1 stand / sem. 2 formation.',
      },
      {
        id: 'q-comment',
        letter: 'C',
        label: 'Comment (moyens)',
        partsAndBuild: 'Plans partagés FR–CN, arbitrage composant par composant, simu SolidWorks préalable, envoi direct PT pour séries.',
        marketingAndDocs: 'Templates groupe Yudo Corée, impressions BE interne, réunions de suivi FR–CN–KR.',
        goodiesAndStand: 'Réutilisation supports groupe existants + briefing commerciaux sur place (détails à compléter).',
      },
      {
        id: 'q-combien',
        letter: 'C',
        label: 'Combien (budget / qté)',
        partsAndBuild: 'Nb systèmes démo : à compléter · Coût pièces pris en charge par groupe Yudo (à chiffrer).',
        marketingAndDocs: 'Nb brochures / tirages : à compléter · Coût externe visé ≈ 0 € (moyens internes + Corée).',
        goodiesAndStand: 'Qté goodies & coût unitaire : à compléter · Budget global salon : à compléter.',
      },
      {
        id: 'q-pourquoi',
        letter: 'P',
        label: 'Pourquoi (objectif)',
        partsAndBuild: 'Prouver la nouvelle gamme hybride (< 1 800 €/pt cible) et garder l’identité compacte Runipsys (34–52 mm).',
        marketingAndDocs: 'Rendre l’offre lisible rapidement par les moulistes et aligner les commerciaux Europe.',
        goodiesAndStand: 'Créer du contact commercial qualifié sur un marché auto européen en forte baisse.',
      },
    ],
  },
  budget: {
    principle:
      'Principe « Zéro / Sobriété maximale » : pas de budget projet dédié. S’appuyer au maximum sur le groupe Yudo (Suzhou, Corée, Italie) et les ressources internes France.',
    rows: [
      { id: 'b-1', item: 'Usinage & pièces de démonstration K2025', owner: 'Groupe Yudo', amountEur: 'À chiffrer (refact. groupe ?)', note: 'Fabriqué par l’usine Yudo Suzhou', isPending: true },
      { id: 'b-2', item: 'Système Modulflow sans plaque (prototype)', owner: 'Groupe Yudo', amountEur: '≈ 0 € proto neuf', note: 'Réutilisation d’un système existant en Italie + simu SolidWorks' },
      { id: 'b-3', item: 'Montage, ajustements & contrôle maquettes', owner: 'Interne FR', amountEur: 'Interne (heures)', note: 'Alberto + référent monteur France' },
      { id: 'b-4', item: 'Joints de vérin 240 °C (fiabilisation)', owner: 'Interne FR', amountEur: '+2 € / joint (sur 56 €)', note: 'Amélioration tenue thermique 200 → 240 °C' },
      { id: 'b-5', item: 'Conception brochures & présentations salon', owner: 'Groupe Yudo', amountEur: 'Interne / Corée', note: 'Contact marketing Corée + ingé rhéologue FR' },
      { id: 'b-6', item: 'Impressions & tâches simples BE', owner: 'Interne FR', amountEur: 'À chiffrer (consommables)', note: '1 personne du BE mobilisée en interne', isPending: true },
      { id: 'b-7', item: 'Goodies & habillage stand K2025', owner: 'À confirmer', amountEur: 'À compléter', note: 'Arbitrage : stock groupe Yudo vs achat limité', isPending: true },
      { id: 'b-8', item: 'Stand K2025, déplacements & logistique salon', owner: 'Groupe Yudo', amountEur: 'À compléter', note: 'Semaine 1 stand + semaine 2 formation commerciaux', isPending: true },
      { id: 'b-9', item: 'Flux séries Chine → Portugal (direct)', owner: 'Groupe Yudo', amountEur: 'Neutre (même coût)', note: 'Suppression transit Méry, −2 à 3 jours gagnés' },
    ],
    todoNote: 'À COMPLÉTER — confirmer les coûts réels engagés (goodies, impressions, fret salon, déplacements) et la répartition exacte Runipsys Europe vs Groupe Yudo.',
  },
  fiveWhys: {
    chains: [
      {
        id: 'fw-cost',
        title: 'Chaîne A · Prix du point trop élevé (2 200 € → cible < 1 800 €)',
        symptom: 'Le prix du point d’injection (2 200 €) est trop élevé face à l’attente marché (< 1 800 €, idéal 1 500 €).',
        whys: [
          'Pourquoi ? Parce que le coût achat + transport d’un système 6 pts atteint 8 000 € (Modulflow) / 7 000 € (Optimax), soit 25–29 % de transport.',
          'Pourquoi ? Parce qu’on achète hors fabrication interne à Yudo (6 000 / 5 000 €) avec un double transit CN → Méry (1 500 €) → PT/IT (500 €).',
          'Pourquoi ? Parce que les distributeurs compacts Runipsys (34–52 mm) et nos nombreux Ø empêchent la standardisation directe avec Yudo (55–65 mm).',
          'Pourquoi ? Parce que l’éventail historique des diamètres n’a pas été rationalisé (cl.1 : 12–24 / 12–22 ; cl.2 : 6–16 / 6–12).',
          'Pourquoi ? Parce qu’il manquait une analyse de Pareto structurée (volumes 2–3 ans) et un référentiel partagé coût/standardisation FR–CN.',
        ],
        rootCause: 'Diversité excessive des diamètres + incompatibilité 34–52 vs 55–65 mm + coût logistique en double transit (25–29 %).',
        countermeasure: 'Gamme hybride + restriction Ø (Pareto à chiffrer) + bascule pièces non critiques vers Yudo + maintien EGS/34–52 mm.',
      },
      {
        id: 'fw-delay',
        title: 'Chaîne B · Risque de délai critique (≈ 13 sem.) & échéance K2025 (5 mois)',
        symptom: 'Le délai de livraison (≈ 13 sem.) pénalise le business et laisse une marge très serrée pour préparer K2025 en 5 mois.',
        whys: [
          'Pourquoi ? Parce que le chemin critique cumule études (2–3,5 sem.), lancement/appro (1–1,5 sem.), usinage CN (4 sem.), montage (2 sem.) et transports.',
          'Pourquoi ? Parce que les systèmes destinés au Portugal (80 %) et à l’Italie (10 %) transitaient encore inutilement par Méry.',
          'Pourquoi ? Parce que l’organisation multi-sites (FR / CN / KR / PT / IT) n’avait ni point d’entrée technique unique ni rétroplanning commun dès T0.',
          'Pourquoi ? Parce que le transfert production vers Suzhou a désynchronisé le BE France, le marketing Corée et l’atelier.',
          'Pourquoi ? À compléter — vérifier si d’autres causes bloquantes (outillages, douanes, disponibilité mouliste sans plaque) ont pesé.',
        ],
        rootCause: 'Transit intermédiaire inutile à Méry + absence de pilotage unifié FR–CN–KR dès T0.',
        countermeasure: 'Envoi direct Chine → PT (−2 à 3 j à coût neutre) + pilotage centralisé + QQOQCCP + Gantt dédié Mai → Oct. 2025.',
      },
    ],
  },
  k2025Gantt: {
    title: 'Gantt Projet Salon K2025 (Mai → Octobre 2025 — 5 mois)',
    note: 'Distinct du planning de production type 13 sem. (R-Project 310730) : ce Gantt pilote toutes les activités pour être prêt à l’ouverture du salon en octobre 2025.',
    tasks: [
      { id: 'k-1', stream: 'Technique', label: 'Brainstorming, 5 Pourquoi & audit Ø / coûts', owner: 'Alberto, Wenqing, ZhaoZhao', startMonth: 0, durationMonths: 0.9, milestoneLabel: 'À préciser' },
      { id: 'k-2', stream: 'Technique', label: 'Arbitrage hybride (EGS/34–52 mm) & validation Jin', owner: 'Alberto → Jin', startMonth: 0.7, durationMonths: 0.6, milestoneLabel: 'Jal. Jin', isPending: true },
      { id: 'k-3', stream: 'Technique', label: 'Études finales & Modulflow sans plaque (simu SW)', owner: 'Alberto, ZhaoZhao', startMonth: 1.0, durationMonths: 1.5 },
      { id: 'k-4', stream: 'Fab. & Flux', label: 'Lancement & fab. pièces démo (Yudo Suzhou)', owner: 'Chef usine Suzhou', startMonth: 1.6, durationMonths: 1.8 },
      { id: 'k-5', stream: 'Fab. & Flux', label: 'Mise en place envoi direct Chine → Portugal', owner: 'Alberto, logistique', startMonth: 1.8, durationMonths: 1.4, milestoneLabel: '−2–3 j', isPending: true },
      { id: 'k-6', stream: 'Fab. & Flux', label: 'Réception, montage & ajustements systèmes salon', owner: 'Alberto, réf. monteur FR', startMonth: 3.4, durationMonths: 1.1 },
      { id: 'k-7', stream: 'Marketing', label: 'Brochures, fiches techniques & présentations', owner: 'Marketing Corée, rhéologue', startMonth: 2.3, durationMonths: 1.9 },
      { id: 'k-8', stream: 'Marketing', label: 'Impressions & tâches simples BE interne', owner: '1 pers. BE (FR)', startMonth: 4.0, durationMonths: 0.8, isPending: true },
      { id: 'k-9', stream: 'Marketing', label: 'Goodies & préparation supports stand', owner: 'À confirmer (groupe)', startMonth: 3.2, durationMonths: 1.5, isPending: true },
      { id: 'k-10', stream: 'Salon K2025', label: 'Salon K2025 Düsseldorf (S1 stand · S2 formation)', owner: 'Alberto + commerciaux', startMonth: 4.9, durationMonths: 0.7, milestoneLabel: 'Oct. 2025' },
    ],
    todoNote: 'À COMPLÉTER — remplacer les barres prévisionnelles par les dates exactes (jalon validation Jin, expédition Suzhou, réception brochures/goodies, dates exactes du salon K).',
  },
  sixCriteria: {
    problematique: 'Yudo veut fusionner l’offre Runipsys avec ses standards. Cible : < 1 800 €/pt (vs 2 200 €), en 5 mois, sans budget dédié, entre 4 cultures et sans service marketing.',
    responsabilite: 'Point d’entrée technique unique en France ; arbitrage composant par composant ; organisation QQOQCCP/Gantt du stand K2025 et direction technique Modulflow sans plaque.',
    demarche: 'Enchaînement cohérent : Brainstorming → 5 Pourquoi / 5M → Pareto (à chiffrer) → Matrice pondérée → QQOQCCP & Budget sobre → Gantt K2025 (Mai→Oct.) → 8D.',
    competences: 'Concevoir (A), Planifier (B), Décider (C), Conduire le changement (D), Mener un projet (X), Dimension internationale (T).',
    resultats: '3 gammes exposées à l’heure ; pièces Chine 100 % conformes ; joints 200 → 240 °C (+2 €/56 €) ; envoi direct PT (−2 à 3 j).',
    recul: 'Cahier des charges partagé FR–CN–KR dès T0 ; revue SAV dès l’amont ; série stoppée par le redressement judiciaire fin 2025.',
  },
};

export function loadMission1State(): Mission1K2025State {
  if (typeof window === 'undefined') return DEFAULT_MISSION1_K2025_STATE;
  try {
    const raw = localStorage.getItem(MISSION1_STORAGE_KEY);
    if (!raw) return DEFAULT_MISSION1_K2025_STATE;
    const parsed = JSON.parse(raw) as Partial<Mission1K2025State>;
    return {
      ...DEFAULT_MISSION1_K2025_STATE,
      ...parsed,
      meta: { ...DEFAULT_MISSION1_K2025_STATE.meta, ...(parsed.meta ?? {}) },
      mission:
        parsed.mission?.schemaVersion === 3
          ? {
              ...DEFAULT_MISSION1_K2025_STATE.mission,
              ...parsed.mission,
              org: { ...DEFAULT_MISSION1_K2025_STATE.mission.org, ...(parsed.mission.org ?? {}) },
              compactGantt:
                Array.isArray(parsed.mission.compactGantt) && parsed.mission.compactGantt.length > 0
                  ? parsed.mission.compactGantt
                  : DEFAULT_MISSION1_K2025_STATE.mission.compactGantt,
            }
          : DEFAULT_MISSION1_K2025_STATE.mission,
      analyser: { ...DEFAULT_MISSION1_K2025_STATE.analyser, ...(parsed.analyser ?? {}) },
      decider: { ...DEFAULT_MISSION1_K2025_STATE.decider, ...(parsed.decider ?? {}) },
      miseEnOeuvre: { ...DEFAULT_MISSION1_K2025_STATE.miseEnOeuvre, ...(parsed.miseEnOeuvre ?? {}) },
      resultats: { ...DEFAULT_MISSION1_K2025_STATE.resultats, ...(parsed.resultats ?? {}) },
      recul: { ...DEFAULT_MISSION1_K2025_STATE.recul, ...(parsed.recul ?? {}) },
      competences: { ...DEFAULT_MISSION1_K2025_STATE.competences, ...(parsed.competences ?? {}) },
      costs: { ...DEFAULT_MISSION1_K2025_STATE.costs, ...(parsed.costs ?? {}) },
      planning: { ...DEFAULT_MISSION1_K2025_STATE.planning, ...(parsed.planning ?? {}) },
      pareto: { ...DEFAULT_MISSION1_K2025_STATE.pareto, ...(parsed.pareto ?? {}) },
      ishikawa: { ...DEFAULT_MISSION1_K2025_STATE.ishikawa, ...(parsed.ishikawa ?? {}) },
      eightD: { ...DEFAULT_MISSION1_K2025_STATE.eightD, ...(parsed.eightD ?? {}) },
      methodsChecklist:
        parsed.methodsChecklist && parsed.methodsChecklist.length >= 9
          ? parsed.methodsChecklist
          : DEFAULT_MISSION1_K2025_STATE.methodsChecklist,
      brainstorming: {
        ...DEFAULT_MISSION1_K2025_STATE.brainstorming,
        ...(parsed.brainstorming ?? {}),
      },
      qqoqccp: {
        ...DEFAULT_MISSION1_K2025_STATE.qqoqccp,
        ...(parsed.qqoqccp ?? {}),
      },
      budget: {
        ...DEFAULT_MISSION1_K2025_STATE.budget,
        ...(parsed.budget ?? {}),
      },
      fiveWhys: {
        ...DEFAULT_MISSION1_K2025_STATE.fiveWhys,
        ...(parsed.fiveWhys ?? {}),
      },
      k2025Gantt: {
        ...DEFAULT_MISSION1_K2025_STATE.k2025Gantt,
        ...(parsed.k2025Gantt ?? {}),
      },
      sixCriteria: { ...DEFAULT_MISSION1_K2025_STATE.sixCriteria, ...(parsed.sixCriteria ?? {}) },
    };
  } catch {
    return DEFAULT_MISSION1_K2025_STATE;
  }
}

export function saveMission1State(state: Mission1K2025State): void {
  try {
    localStorage.setItem(MISSION1_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export interface ComputedMarginSummary {
  transportTotal: number;
  modulflowTotal: number;
  optimaxTotal: number;
  modulflowTransportPct: number;
  optimaxTransportPct: number;
  columns: Array<{
    pricePerPt: number;
    sale6Pts: number;
    modulflowMargin: number;
    modulflowMarginPct: number;
    optimaxMargin: number;
    optimaxMarginPct: number;
  }>;
}

export function computeMarginMetrics(costs: Mission1K2025State['costs']): ComputedMarginSummary {
  const pts = Math.max(1, costs.pointsPerSystem || 6);
  const transportTotal = Math.max(0, costs.cnToMery) + Math.max(0, costs.meryToClient);
  const modulflowTotal = Math.max(0, costs.modulflowPurchase) + transportTotal;
  const optimaxTotal = Math.max(0, costs.optimaxPurchase) + transportTotal;

  const prices = [costs.price2024, costs.priceTarget, costs.priceIdeal];
  const columns = prices.map((pricePerPt) => {
    const sale6Pts = pricePerPt * pts;
    const modulflowMargin = sale6Pts - modulflowTotal;
    const optimaxMargin = sale6Pts - optimaxTotal;
    return {
      pricePerPt,
      sale6Pts,
      modulflowMargin,
      modulflowMarginPct: sale6Pts > 0 ? Math.round((modulflowMargin / sale6Pts) * 100) : 0,
      optimaxMargin,
      optimaxMarginPct: sale6Pts > 0 ? Math.round((optimaxMargin / sale6Pts) * 100) : 0,
    };
  });

  return {
    transportTotal,
    modulflowTotal,
    optimaxTotal,
    modulflowTransportPct: modulflowTotal > 0 ? Math.round((transportTotal / modulflowTotal) * 100) : 0,
    optimaxTransportPct: optimaxTotal > 0 ? Math.round((transportTotal / optimaxTotal) * 100) : 0,
    columns,
  };
}

export interface ComputedParetoRow extends ParetoRow {
  pct: number | null;
  cumPct: number | null;
}

export function computeParetoSeries(rows: ParetoRow[]): {
  sorted: ComputedParetoRow[];
  total: number;
  hasData: boolean;
  countFor80Pct: number;
} {
  const validRows = rows.filter((r) => typeof r.count === 'number' && r.count > 0);
  if (validRows.length === 0) {
    return {
      sorted: rows.map((r) => ({ ...r, pct: null, cumPct: null })),
      total: 0,
      hasData: false,
      countFor80Pct: 0,
    };
  }

  const ordered = [...rows].sort((a, b) => (b.count ?? -1) - (a.count ?? -1));
  const total = validRows.reduce((acc, r) => acc + (r.count ?? 0), 0);

  let running = 0;
  let countFor80Pct = 0;
  let reached80 = false;

  const sorted = ordered.map((r) => {
    if (typeof r.count === 'number' && r.count > 0 && total > 0) {
      const pct = (r.count / total) * 100;
      running += pct;
      const cumPct = Math.min(100, running);
      if (!reached80) {
        countFor80Pct += 1;
        if (cumPct >= 80) reached80 = true;
      }
      return { ...r, pct, cumPct };
    }
    return { ...r, pct: null, cumPct: null };
  });

  return { sorted, total, hasData: true, countFor80Pct };
}

export function computeDecisionMatrixTotals(matrix: DecisionMatrixScore[]) {
  const totalWeight = matrix.reduce((acc, row) => acc + Math.max(0, row.weight), 0) || 1;
  const sum = (key: 'standardYudo' | 'hybridRetained' | 'modulflowNoPlate') =>
    matrix.reduce((acc, row) => acc + (Math.max(0, row.weight) / totalWeight) * row[key], 0);
  return {
    totalWeight,
    standardYudo: Number(sum('standardYudo').toFixed(2)),
    hybridRetained: Number(sum('hybridRetained').toFixed(2)),
    modulflowNoPlate: Number(sum('modulflowNoPlate').toFixed(2)),
  };
}

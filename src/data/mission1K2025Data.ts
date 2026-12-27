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
    rows: [
      {
        id: 'm-contexte',
        label: 'Contexte',
        value: 'Production transférée chez Yudo (Chine) ; Yudo demande de fusionner notre offre avec ses standards.',
      },
      {
        id: 'm-demande',
        label: 'Demande',
        value: 'Concevoir et exposer une nouvelle gamme hybride au salon mondial K2025 (Düsseldorf).',
      },
      {
        id: 'm-objectif',
        label: 'Objectif',
        value: 'Point d’injection : 2 200 € → < 1 800 € (idéal 1 500 €), soit −18 % à −32 %.',
      },
      {
        id: 'm-delai',
        label: 'Délai',
        value: '5 mois fermes : mai à octobre 2025.',
      },
      {
        id: 'm-contraintes',
        label: 'Contraintes',
        value: 'Préserver l’identité et la différenciation Runipsys ; composants groupe non compatibles ; délai de livraison critique.',
      },
      {
        id: 'm-role',
        label: 'Mon rôle',
        value: 'Compiler les données techniques et coûts, arbitrer avec la Chine, présenter les choix au patron et piloter le salon.',
      },
    ],
    org: {
      boss: 'Jin · patron',
      bossSub: 'Décision finale',
      lead: 'Moi · Alberto',
      leadSub: 'Compilation, arbitrage, pilotage',
      china: 'Chine : Wenqing (chef Chine) · ZhaoZhao (chef études)',
      france: 'Appui France : ingé rhéologue · 1 pers. BE (impressions, tâches simples) · référent monteur K2025',
      factory: 'Chef d’usine Yudo Suzhou (pièces démo & séries)',
      korea: 'Contact marketing Corée du Sud (brochures, supports)',
    },
    todoBudgetVolume: 'À COMPLÉTER — budget projet et volume annuel (systèmes, points).',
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
    ptSharePct: 80,
    itSharePct: 10,
    otherSharePct: 10,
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
    { id: 'mc-1', method: 'WBS et rétroplanning à rebours', used: 'Oui', proof: 'Planning du projet, tableur de suivi' },
    { id: 'mc-2', method: 'Analyse de la valeur, DFM par sous-ensemble', used: 'Oui', proof: 'Coûts cibles par sous-ensemble' },
    { id: 'mc-3', method: 'Voix du client', used: 'Oui', proof: 'Retours du stand, support Italie, benchmark' },
    { id: 'mc-4', method: 'Simulation SolidWorks (thermique)', used: 'Oui', proof: 'Capture simulation comparée à l’essai Modulflow' },
    { id: 'mc-5', method: 'Pareto 80/20 (diamètres & coûts)', used: 'À confirmer', proof: 'Données 2–3 ans à extraire' },
    { id: 'mc-6', method: 'Ishikawa · 5M', used: 'À confirmer', proof: 'Compte rendu / atelier brainstorming' },
    { id: 'mc-7', method: 'Brainstorming multi-sites', used: 'À confirmer', proof: 'Notes de réunion Chine–France' },
  ],
  sixCriteria: {
    problematique: 'Yudo veut fusionner l’offre Runipsys avec ses standards. Cible : < 1 800 €/pt (vs 2 200 €), en 5 mois, entre 4 cultures et sans service marketing.',
    responsabilite: 'Point d’entrée technique unique en France ; arbitrage composant par composant ; pilotage du stand K2025 et direction technique Modulflow sans plaque.',
    demarche: 'Rétroplanning, analyse de la valeur, restriction des diamètres (Pareto à chiffrer), envoi direct PT, simulation avant prototype.',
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
      mission: {
        ...DEFAULT_MISSION1_K2025_STATE.mission,
        ...(parsed.mission ?? {}),
        org: { ...DEFAULT_MISSION1_K2025_STATE.mission.org, ...(parsed.mission?.org ?? {}) },
      },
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

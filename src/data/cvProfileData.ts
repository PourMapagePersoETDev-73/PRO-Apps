import type { BuiltinRouteId } from '../types/app';

export type UttBlockCode = 'A' | 'B' | 'C' | 'D' | 'X' | 'T';
export type BlockCoverageLevel = 'dominant' | 'present' | 'none';
export type SituationCluster = 'Valeur' | 'Flux' | 'Chaîne' | 'Pilotage';

export interface CvKpiHighlight {
  id: string;
  value: string;
  label: string;
  detail: string;
  situationId?: string;
  linkedRoute: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
  linkedLabel: string;
}

export interface CvExperienceRole {
  id: string;
  period: string;
  company: string;
  sector: string;
  location: string;
  roleTitle: string;
  summaryBullets: string[];
  tags: string[];
  linkedSituationIds?: string[];
}

export interface CvCompetencyPillar {
  id: string;
  title: string;
  subtitle: string;
  bullets: string[];
  accentHex: string;
}

export interface CvEducationItem {
  period: string;
  diploma: string;
  school: string;
  highlight?: string;
}

export interface CvLanguageItem {
  language: string;
  levelLabel: string;
  detail: string;
  scoreOutOf5: number;
}

export interface UttBlockDefinition {
  code: UttBlockCode;
  title: string;
  subtitle: string;
  colorHex: string;
}

export interface SituationKpiItem {
  value: string;
  label: string;
}

export interface EngineeringSituation {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  period: string;
  roleAtTime: string;
  cluster: SituationCluster;
  tagline: string;
  keyTakeaway: string;
  blocks: Record<UttBlockCode, BlockCoverageLevel>;
  kpis: SituationKpiItem[];
  problemAndApproach: string[];
  decisionsAndResults: string[];
  methodsAndSkills: string[];
  detail6Steps: {
    contexte: string;
    probleme: string;
    methode: string;
    decision: string;
    resultats: string;
    recul: string;
  };
  academicReview: {
    notions: string;
    terrainAction: string;
    todayUpgrade: string;
    proofs: string;
  };
  comparisonChart?: {
    title: string;
    unit: string;
    bars: { label: string; value: number; note?: string; highlight?: boolean }[];
  };
  linkedRoute: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
  linkedLabel: string;
}

export interface JuryCriterionProof {
  criterion: string;
  whereToSee: string;
  whyItProvesIt: string;
  situationIds: string[];
}

export interface AcademicNotionRow {
  notion: string;
  definition: string;
  whereEncountered: string;
  whatWasDone: string;
  whatWouldDoToday: string;
}

export interface FactoryTransformationPhase {
  period: string;
  events: string;
  operationalImpact: string;
}

export interface FactoryProductFamily {
  family: string;
  specs: string;
  customerValue: string;
}

export const CV_IDENTITY = {
  fullName: 'Alberto OTTAVIANI',
  headline: 'Responsable produit et industrialisation · Standardisation & Méthodes',
  tagline: 'Construire des solutions durables au service de la performance industrielle',
  motto: 'L’expérience au service de demain',
  phone: '06 33 40 35 99',
  email: 'amottaviani@hotmail.com',
  location: 'La Biolle (73410), Savoie — France',
  nationality: 'Français',
  status: 'Cadre F12 CCN Métallurgie · Disponible immédiatement',
  vaeTarget: 'VAE Ingénieur Génie Industriel — UTT · RNCP 37743 (Recevabilité validée, en cours 2026)',
  defaultEmployerName: 'HotRunner Europe',
  profileBio:
    'Cadre industriel de terrain avec 17 ans d’expérience en bureau d’études, industrialisation et standardisation, dont 7 ans en fonctions d’ingénieur « maison ». Spécialiste de la simplification de gammes produits, de l’amélioration continue et de la fiabilisation du flux de données techniques CAO → ERP. Habitué à arbitrer entre BE, production et achats, à résoudre les aléas de produits en vie série et à coordonner des équipes multisites (France, Italie, Portugal, Chine).',
  solidworksBio:
    '17 années de pratique SolidWorks (référent CAO/PDM) : « feature palette », équations, configurateurs, pièces paramétrables et automatisation des gammes et ordres de fabrication vers l’ERP Cegid PMI via base Access (52 tables · 7 555 entrées).',
  interests: [
    'Recherches historiques (ex. Reprise du fort de Vaux)',
    'Généalogie',
    'Handball · Squash · Ski · Billard',
  ],
};

export const CV_HEADLINE_KPIS: CvKpiHighlight[] = [
  {
    id: 'kpi-supply',
    value: '40 %',
    label: 'Flux supply chain sécurisés',
    detail: '0 rupture majeure après arrêt du fournisseur clé ; contrat plaques 2,1 M€ / 3 ans (périmètre 2,4 M€)',
    situationId: 'sit-2',
    linkedRoute: 'operations',
    linkedLabel: 'Voir Jumeau & Supply Chain',
  },
  {
    id: 'kpi-goulotte',
    value: '−45 %',
    label: 'Coût sur goulottes câbles',
    detail: '616 € → 338,50 € · gain direct 24 750 €/an · masse −23 % (36,4 → 28 kg) · vote 11/11',
    situationId: 'sit-8',
    linkedRoute: 'methodology',
    linkedLabel: 'Voir Analyse de la valeur',
  },
  {
    id: 'kpi-recu',
    value: '÷ 2 coût · ÷ 3 tps',
    label: 'Reçu de buse en 2 parties',
    detail: '150 → 50 min (NTJ Ø51) · 102 → 51 € · gain 18 360 €/an · 0 défaut en 3 ans · goupille 31 kN',
    situationId: 'sit-5',
    linkedRoute: 'lz-bending',
    linkedLabel: 'Simuler Frettage & L/Z',
  },
  {
    id: 'kpi-colliers',
    value: '11 343 € / an',
    label: 'Optimisation colliers chauffants',
    detail: '135 essais banc (2 078 lignes BDD) · 75 % prod 76–406 mm optimisée · 0 défaut depuis 2021',
    situationId: 'sit-6',
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Ouvrir Banc Chauffe Buse',
  },
  {
    id: 'kpi-aero',
    value: '−50 % récl. · +30 %',
    label: 'Banc d’essai aéronautique',
    detail: 'Rendement +30 %, réclamations −50 % et réduction acoustique 134 → 96 dB(A) (Rectimo)',
    linkedRoute: 'industry-40',
    linkedLabel: 'Voir Supervision Bancs',
  },
  {
    id: 'kpi-erp',
    value: '0 ressaisie',
    label: 'Flux continu CAO → BDD → ERP',
    detail: '6 000+ fichiers CAO · 2 000+ configs colliers · 52 tables Access → OF Cegid PMI automatiques',
    situationId: 'sit-7',
    linkedRoute: 'my-scope',
    linkedLabel: 'Voir Flux CAO → ERP',
  },
];

export const CV_COMPETENCY_PILLARS: CvCompetencyPillar[] = [
  {
    id: 'pil-supply',
    title: 'Pilotage industriel & Supply chain',
    subtitle: 'Flux, achats stratégiques et standardisation',
    accentHex: '#0284C7',
    bullets: [
      'Industrialisation de produits, études de temps et optimisation des flux',
      'Sourcing stratégique & achats/transport (périmètre 2,4 M€, contrat acier 2,1 M€)',
      'Standardisation produits, gammes types et pièces paramétrables',
      'Coordination technique multisites (France, Italie, Portugal, Chine)',
    ],
  },
  {
    id: 'pil-mgmt',
    title: 'Management & Organisation',
    subtitle: 'Proximité terrain, sécurité et conduite du changement',
    accentHex: '#0F766E',
    bullets: [
      'Management opérationnel transverse de 7 personnes (Qualité, Achats, Rhéologie, Montage)',
      'Coordination internationale Europe (3 ateliers FR, IT ouvert 2025, PT) & Chine',
      'Encadrement des monteurs, sécurité, ergonomie des postes et méthode 5S',
      'Conduite du changement, revue de direction, intérim BE (6 mois)',
    ],
  },
  {
    id: 'pil-eng',
    title: 'Ingénierie & Gestion de projet',
    subtitle: 'Conception, essais et maîtrise des risques',
    accentHex: '#2563EB',
    bullets: [
      'Conception mécanique avancée (17 ans SolidWorks, feature palette, équations)',
      'Simulations thermiques, flambage et statique / Von Mises (SolidWorks Simulation)',
      'Cahier des charges (CDC/CDCF), analyse fonctionnelle, AMDEC, Gantt, plans d’expériences',
      'Bancs d’essai, qualification fournisseurs, R&D, brevets, marques et dossiers CIR',
    ],
  },
  {
    id: 'pil-it',
    title: 'Systèmes d’information & Qualité',
    subtitle: 'Continuité numérique et amélioration continue',
    accentHex: '#7C3AED',
    bullets: [
      'ERP Cegid PMI, workflow PDM, configuration R-Modeling (Access 52 tables / 7 555 entrées)',
      'Automatisation Office / VBA / Userform et MyCadTools (SmartBom, BatchProperties)',
      'Résolution de problèmes : méthodes A3, 8D, Ishikawa, 5 Pourquoi, SWOT, KPI PDCA',
      'Conformité ISO 9001 : 2015, interlocuteur principal SAV et usines clients',
    ],
  },
];

export const CV_EXPERIENCES: CvExperienceRole[] = [
  {
    id: 'exp-indus',
    period: '2024 – mars 2026',
    company: 'HotRunner Europe',
    sector: 'Systèmes d’injection plastique à canaux chauds',
    location: 'Méry (73) · Multisite EU/CN',
    roleTitle: 'Responsable produit et industrialisation → Management opérationnel',
    summaryBullets: [
      'Management opérationnel d’une équipe transverse de 7 personnes (Qualité, Achats/Logistique, Rhéologie, Montage) sur 3 pays (FR, IT, PT) en lien quotidien avec la Chine ; intérim du responsable BE pendant 6 mois.',
      'Ouverture de l’atelier italien (début 2025) et pilotage de l’assemblage multisite après fermeture de l’usine de Méry fin 2024.',
      'Pilotage du périmètre achats/transport (2,4 M€), sécurisation fournisseur et continuité ISO 9001 via dossiers A3 et SWOT.',
      'Interlocuteur technique principal du SAV, des commerciaux et des usines : résolution de la crise SAV Pologne (1 000 bar ABS/PC, stock tampon 12 000 pcs, frettage en France).',
      'Direction technique France du projet Salon K2025 (3 gammes en 5 mois + Modulflow sans plaque validé par simulation thermique).',
    ],
    tags: ['Management 7 pers.', '3 pays FR/IT/PT', 'A3 · SWOT · 8D', 'Achats 2,4 M€'],
    linkedSituationIds: ['sit-1', 'sit-3', 'sit-4'],
  },
  {
    id: 'exp-std',
    period: '2022 – 2024',
    company: 'HotRunner Europe',
    sector: 'Systèmes d’injection plastique à canaux chauds',
    location: 'Méry (73)',
    roleTitle: 'Responsable standardisation & Continuité Supply Chain',
    summaryBullets: [
      'Seul garant depuis sept. 2022 de toute la chaîne numérique : règles de conception communes, gammes types, nomenclatures, codification et référentiel produit.',
      'Automatisation du flux SolidWorks → Access (52 tables / 7 555 entrées) → ERP Cegid PMI : articles, gammes et ordres de fabrication générés sans ressaisie.',
      'Gestion de crise supply chain (défaillance fournisseur unique coupant 40 % des composants critiques) : matrice probabilité × impact, ABC/Pareto, dérogations, contrat plaques acier 2,1 M€ / 3 ans, 0 rupture majeure.',
      'Arbitrage BE / Production / Achats, formation des équipes et accompagnement du changement.',
    ],
    tags: ['CAO → Access → ERP', 'Supply Chain 40 %', 'Pièces paramétrables', 'Formation'],
    linkedSituationIds: ['sit-2', 'sit-7'],
  },
  {
    id: 'exp-chef',
    period: '2019 – 2021',
    company: 'HotRunner Europe',
    sector: 'Systèmes d’injection plastique à canaux chauds',
    location: 'Méry (73)',
    roleTitle: 'Chef de projets produit (R&D & Industrialisation série)',
    summaryBullets: [
      'Goulottes (chemins de câbles) : analyse de la valeur, atelier 11 pers. (Chapeaux de Bono), FEA SolidWorks → coût −45 % (616 → 338,50 €), gain 24 750 €/an, vote 11/11.',
      'Reçu de buse en 2 parties : conception fût emmanché serré + goupille DIN 6325 (31 kN) pour embarreur NTJ Ø51 → temps ÷ 3 (150 → 50 min), coût ÷ 2, gain 18 360 €/an, 0 défaut en 3 ans.',
      'Colliers chauffants : reprise en autonomie et plan d’expériences (135 essais, 2 078 lignes BDD) → règles d’espacement & thermocouple centré, gain 11 343 €/an, 0 défaut depuis 2021.',
      'Brevets, dépôts de marques et montage technique Crédit d’Impôt Recherche (CIR).',
    ],
    tags: ['−45 % Goulottes', 'Reçu ÷2 / ÷3', '135 essais thermiques', 'Brevets & CIR'],
    linkedSituationIds: ['sit-5', 'sit-6', 'sit-8'],
  },
  {
    id: 'exp-tech-std',
    period: '2016 – 2018',
    company: 'HotRunner Europe',
    sector: 'Systèmes d’injection plastique à canaux chauds',
    location: 'Méry (73)',
    roleTitle: 'Technicien standardisation',
    summaryBullets: [
      'Structuration des métadonnées SolidWorks–ERP, normalisation des composants et qualification technique.',
      'Développement de bancs d’essai mécaniques et thermiques et pilotage de migrations logicielles.',
    ],
    tags: ['Métadonnées SW–ERP', 'Bancs d’essai', 'Qualification'],
  },
  {
    id: 'exp-be',
    period: '2008 – 2016',
    company: 'HotRunner Europe',
    sector: 'Systèmes d’injection plastique à canaux chauds',
    location: 'Méry (73)',
    roleTitle: 'Technicien bureau d’études (8 ans)',
    summaryBullets: [
      'Référent cahiers des charges clients (moulistes et équipementiers rang 1 automobile), co-développement et suivi complet des projets.',
      'Conception SolidWorks d’ensembles chauds complexes séquentiels (Modulflow, Optimax, bi-matière 2K).',
    ],
    tags: ['SolidWorks', 'CDC Clients', 'Canaux chauds'],
  },
  {
    id: 'exp-rectimo',
    period: '1999 – 2008',
    company: 'RECTIMO AVIATION',
    sector: 'Maintenance aéronautique',
    location: 'Le Bourget-du-Lac (73)',
    roleTitle: 'Responsable banc d’essai moteur & Mécanicien avion',
    summaryBullets: [
      'Optimisation des process d’essai et de contrôle : +30 % de rendement sur banc et −50 % de réclamations clients.',
      'Ingénierie acoustique du banc d’essai moteur : réduction du bruit de 134 dB(A) à 96 dB(A).',
      'Garant de la conformité réglementaire aéronautique des moteurs reconditionnés.',
    ],
    tags: ['+30 % rendement', '−50 % réclamations', '134 → 96 dB(A)', 'Conformité aéro'],
  },
  {
    id: 'exp-army',
    period: '1998 – 1999',
    company: 'SERVICE NATIONAL · Armée de l’Air',
    sector: 'Base Aérienne 701',
    location: 'Salon-de-Provence (13)',
    roleTitle: 'Mécanicien avion',
    summaryBullets: [
      'Maintenance aéronautique opérationnelle ; décoré de la Médaille de bronze de la Défense Nationale à titre exceptionnel.',
    ],
    tags: ['Aéronautique', 'Médaille Défense Nationale'],
  },
];

export const CV_EDUCATION: CvEducationItem[] = [
  {
    period: '2026 (en cours)',
    diploma: 'Ingénieur Génie Industriel — VAE (RNCP 37743)',
    school: 'UTT · Université de Technologie de Troyes',
    highlight: 'Recevabilité validée · 8 situations professionnelles documentées',
  },
  {
    period: '2006 – 2008',
    diploma: 'DUT Science et Génie des Matériaux (SGM)',
    school: 'IUT Chambéry · Savoie Technolac',
  },
  {
    period: '2004 – 2005',
    diploma: 'Formation comptable',
    school: 'Par correspondance',
  },
  {
    period: '1996 – 1998',
    diploma: 'CAP Mécanicien avion, moteur à piston',
    school: 'IMAA74',
  },
  {
    period: '1993 – 1995',
    diploma: 'DEUG de Psychologie',
    school: 'Université de Savoie',
  },
  {
    period: '1993',
    diploma: 'Équivalence BAC (High School Diploma)',
    school: 'Boulder, Colorado (USA)',
  },
];

export const CV_LANGUAGES: CvLanguageItem[] = [
  {
    language: 'Anglais',
    levelLabel: 'Courant · B2+ (C1 écrit)',
    detail: 'Certifié English360 (2025) · Compréhension écrite & grammaire C1 · Usage quotidien Pologne/Chine/Corée/USA',
    scoreOutOf5: 4,
  },
  {
    language: 'Espagnol',
    levelLabel: 'Intermédiaire',
    detail: 'Échanges techniques & projets Ibérie / Portugal',
    scoreOutOf5: 3,
  },
  {
    language: 'Italien',
    levelLabel: 'Notions',
    detail: 'Coordination technique atelier & support Italie',
    scoreOutOf5: 2,
  },
];

export const CV_SOFTWARE_STACK = [
  {
    name: 'SolidWorks (17 ans)',
    detail: 'PDM, Simulation (thermique, statique, flambage), Routing, Équations, Feature Palette, Bibliothèques, Configurateurs',
  },
  {
    name: 'Microsoft Access & SQL/XML',
    detail: 'Configurateur R-Modeling : 52 tables, 38 liens relationnels, 7 555 entrées dont 2 000+ configs colliers',
  },
  {
    name: 'ERP Cegid PMI',
    detail: 'Articles, nomenclatures, gammes types, ordres de fabrication (OF), achats et stocks sans ressaisie',
  },
  {
    name: 'Suite Office · VBA Userform · MyCadTools · Trello',
    detail: 'SmartBom, BatchProperties, macros automatisées, tableaux de charge, KPI & suivi PDCA',
  },
];

export const UTT_BLOCKS: UttBlockDefinition[] = [
  {
    code: 'A',
    title: 'Concevoir',
    subtitle: 'Analyse du besoin, conception, simulation',
    colorHex: '#0B192C',
  },
  {
    code: 'B',
    title: 'Planifier',
    subtitle: 'Ordonnancement, charge, flux',
    colorHex: '#1D4ED8',
  },
  {
    code: 'C',
    title: 'Décider',
    subtitle: 'Décisions opérationnelles, qualité, indicateurs',
    colorHex: '#0F766E',
  },
  {
    code: 'D',
    title: 'Conduire le changement',
    subtitle: 'Standardiser, former, faire adopter',
    colorHex: '#B45309',
  },
  {
    code: 'X',
    title: 'Mener un projet',
    subtitle: 'Pilotage, arbitrage, responsabilité',
    colorHex: '#4338CA',
  },
  {
    code: 'T',
    title: 'Transversal',
    subtitle: 'International, pluridisciplinaire, recul',
    colorHex: '#0369A1',
  },
];

export const ENGINEERING_SITUATIONS: EngineeringSituation[] = [
  {
    id: 'sit-1',
    number: 1,
    title: 'Nouvelle gamme et salon K2025',
    shortTitle: 'Salon K2025',
    period: 'Mai – fin 2025',
    roleAtTime: 'Responsable produit et industrialisation',
    cluster: 'Pilotage',
    tagline:
      'Baisser le prix du point d’injection avec des composants du groupe pour le salon mondial K de Düsseldorf en 5 mois, tout en préparant la vraie réponse produit.',
    keyTakeaway:
      'Point d’entrée technique unique en France ; arbitrage composant par composant ; 3 gammes livrées 100 % conformes à l’heure + Modulflow sans plaque validé par simulation.',
    blocks: { A: 'dominant', B: 'dominant', C: 'present', D: 'dominant', X: 'dominant', T: 'dominant' },
    kpis: [
      { value: '< 1 800 €', label: 'Prix cible point (vs 2 200 € en 2024, 4 000 € en 2012)' },
      { value: '5 mois', label: 'De la demande en mai au salon K d’octobre' },
      { value: '3 gammes', label: 'EasyOflow, EasyMflow, EasyCflow présentées' },
      { value: '+40 °C', label: 'Tenue joints vérin (200 → 240 °C pour +2 € sur 56 €)' },
    ],
    problemAndApproach: [
      'En mai 2025, la maison-mère Yudo veut fusionner notre offre avec ses composants standards pour passer sous 1 800 €/pt (vs 2 200 € en 2024 ; idéal 1 500 €) et exposer au salon K de Düsseldorf en octobre.',
      'Diagnostic coûts & flux : achat Yudo 6 000 € (Modulflow 6 pts) / 5 000 € (Optimax 6 pts) + 1 500 € CN→Méry + 500 € Méry→PT (80 %) / IT (10 %), soit 25–29 % de transport sur un délai type ≈ 13 sem. (étude 2 sem., lancement/appro 1,5 sem.).',
      'Point d’entrée technique unique en France : compilation et arbitrage avec Wenqing (chef Chine), ZhaoZhao (chef études Wuhan), Sean (chef d’usine Yudo Suzhou), marketing Corée, appui France (rhéologue, 1 pers. BE, référent monteur) et validation Jin (patron) // Paul (CEO Groupe Yudo).',
    ],
    decisionsAndResults: [
      'Restriction des Ø d’écoulement (cl.1 : buses 12–24 / dist. 12–22 → ~12 poss. ; cl.2 : 6–16 / 6–12 → 1 ou 2 poss. à confirmer) et finalisation classe 3, tout en gardant nos distributeurs 34–52 mm (vs 55–65 mm concurrents), EGS français (leakproof), coupleurs et vérins.',
      'Envoi direct Chine → Portugal mis en place au même coût (−2 à 3 jours gagnés sur délai critique) ; pièces démo Suzhou 100 % conformes et à l’heure ; 3 gammes K2025 exposées et formation commerciaux semaine 2.',
      'Développement parallèle de Modulflow sans plaque (essais concordants avec simulation thermique SolidWorks) ; joints de vérin portés de 200 à 240 °C (+2 € sur 56 €).',
    ],
    methodsAndSkills: [
      'WBS, rétroplanning 5 mois & planning type R-Project (13 sem., affaire 310730)',
      'Analyse de la valeur, DFM, coût cible & Pareto des diamètres (à consolider sur 2–3 ans)',
      'Voix du client sur stand, Ishikawa 5M / 8D & matrice de décision pondérée',
      'SolidWorks Simulation thermique avant prototypes & management transversal 4 cultures',
    ],
    detail6Steps: {
      contexte:
        'Le point d’injection est passé de 4 000 € (2012) à 2 200 € (2024) alors que le marché attend < 1 800 €, idéalement ~1 500 €. Production basculée à Yudo Suzhou : système 6 pts acheté 6 000 € (Modulflow) ou 5 000 € (Optimax) + 2 000 € de port (1 500 € CN→Méry + 500 € PT 80 % / IT 10 %).',
      probleme:
        'Réduire le coût de 20 à 30 % en 5 mois et tenir le délai critique (≈ 13 sem.) sans perdre notre identité (distributeurs 34–52 mm vs 55–65 mm concurrents, incompatibilité composants groupe) ni la fiabilité leakproof (EGS).',
      methode:
        'Compilation technique/coûts multi-sites (Wenqing, ZhaoZhao, Suzhou, Corée, France, Jin), restriction des Ø (cl.1/cl.2, finalisation cl.3), analyse de la valeur composant par composant, flux direct PT, Pareto/5M/8D et simulation SolidWorks avant prototype.',
      decision:
        'Conserver les composants stratégiques (architecture 34–52 mm, EGS français, coupleurs, vérins), basculer les standards non critiques (embouts, rampes, goulottes, colliers, résistances, boîtiers) vers Yudo, et lancer Modulflow sans plaque en parallèle.',
      resultats:
        '3 gammes présentées à l’heure (EasyOflow, EasyMflow, EasyCflow) ; pièces Chine 100 % conformes ; −2 à 3 j gagnés en envoi direct PT à coût constant ; joints 200 → 240 °C (+2 €/56 €) ; essais Modulflow sans plaque concordants avec la simulation.',
      recul:
        'L’innovation industrielle est d’abord un flux d’information : imposer un CDC marketing/technique partagé dès T0 entre Chine, Corée, France et SAV. Série Modulflow sans plaque arrêtée par le redressement judiciaire fin 2025.',
    },
    academicReview: {
      notions: 'Ordonnancement et makespan · Ingénierie de la valeur · Management de projet international',
      terrainAction:
        'Rétroplanning depuis l’ouverture du salon, jalons de livraison Suzhou, envoi direct PT, analyse de coût achat+transport (hors douane/montage/SAV/structure) et simulation thermique préalable.',
      todayUpgrade:
        'Consolider le Pareto réel des diamètres sur 2–3 ans, formaliser la matrice pondérée coût/délai/qualité/différenciation et la revue SAV dès T0.',
      proofs: 'Brochures, films, planning 310730, deck Mission 1 modifiable (.pptx), synthèse 1 page Pareto/5M/8D, simulation SolidWorks comparée à l’essai réel Modulflow.',
    },
    comparisonChart: {
      title: 'Évolution du prix cible du point d’injection (€)',
      unit: '€',
      bars: [
        { label: 'Référence 2012', value: 4000 },
        { label: 'Standard 2024', value: 2200 },
        { label: 'Cible imposée K2025', value: 1800, highlight: true },
        { label: 'Objectif marché idéal', value: 1500, highlight: true },
      ],
    },
    linkedRoute: 'interactive-product',
    linkedLabel: 'Ouvrir Sélecteur Gammes & Buses',
  },
  {
    id: 'sit-2',
    number: 2,
    title: 'Supply chain : la crise du fournisseur unique',
    shortTitle: 'Crise Supply Chain',
    period: 'Fin 2021 – 2022 (→ 2025)',
    roleAtTime: 'Chef de projets produit → Resp. standardisation → Resp. achats-logistique',
    cluster: 'Flux',
    tagline:
      'Maintenir la production et les livraisons clients malgré la coupure du fournisseur assurant 40 % des composants critiques et l’absence de direction achats.',
    keyTakeaway:
      '0 rupture majeure sur produits stratégiques ; encadrement de l’acheteur junior ; contrat plaques acier sécurisé à 2,1 M€ sur 3 ans ; périmètre 2,4 M€ en 2025.',
    blocks: { A: 'present', B: 'dominant', C: 'dominant', D: 'present', X: 'dominant', T: 'present' },
    kpis: [
      { value: '40 %', label: 'Composants critiques coupés (fournisseur unique)' },
      { value: '0', label: 'Rupture majeure sur les produits stratégiques' },
      { value: '2,1 M€', label: 'Contrat plaques acier sécurisé sur 3 ans' },
      { value: '2,4 M€', label: 'Périmètre achats/transport piloté en 2025' },
    ],
    problemAndApproach: [
      'Fin 2021, après rachat, la filiale qui fournissait 40 % des composants critiques coupe ses livraisons en pleine pénurie mondiale de matières premières.',
      'Simultanément, le contrat des plaques d’acier arrive à échéance, le directeur supply chain est absent et la responsable achats se retire : seul reste un technicien achats fraîchement recruté.',
      'Je reprends la continuité supply chain en autonomie en croisant criticité technique et carnet de commandes.',
    ],
    decisionsAndResults: [
      'Cartographie des risques (matrice probabilité × impact) et priorisation ABC/Pareto sur les références bloquant le plus de commandes.',
      'Sourcing mondial d’équivalents et validation technique de dérogations (substitution matière/composant sans dégrader la fonction).',
      'Négociation avec la direction du contrat plaques d’acier (2,1 M€ / 3 ans). Flux stabilisés dès mi-2022 et zéro client majeur perdu.',
    ],
    methodsAndSkills: [
      'Matrice probabilité × impact et évaluation de criticité fournisseurs',
      'Tri ABC / Pareto croisé avec le carnet de commandes client',
      'Arbitrage coût–délai–faisabilité et dérogations techniques maîtrisées',
      'Boucle PDCA quotidienne, suivi hors-ERP composants critiques, puis A3/SWOT ISO 9001',
    ],
    detail6Steps: {
      contexte:
        'Migration industrielle post-rachat et baisse de charge en France fin 2021 ; le fournisseur unique à 40 % cesse de livrer en pleine tension mondiale.',
      probleme:
        'Garantir les livraisons clients sans direction achats avec un contrat acier expirant et 40 % des flux critiques coupés.',
      methode:
        'Cartographie des risques, ABC/Pareto croisé carnet de commandes, qualification rapide d’équivalents européens/groupe, suivi quotidien achats-production-commerce.',
      decision:
        'Séparer l’urgence du structurel ; arbitrer au cas par cas coût/délai quitte à payer plus cher à l’unité pour éviter toute pénalité ou perte de client stratégique.',
      resultats:
        'Zéro rupture majeure, aucun client clé perdu en 2021–2022, contrat plaques 2,1 M€ / 3 ans signé, périmètre achats/transport de 2,4 M€ piloté en 2025 (délégation 5 000 €).',
      recul:
        'La résilience d’une chaîne tient autant à la flexibilité et à la maîtrise du référentiel technique (substitutions fiables) qu’au stock.',
    },
    academicReview: {
      notions: 'Modélisation des flux · Gestion des stocks · Méthode exacte vs approchée',
      terrainAction:
        'Méthode approchée structurée dans l’urgence : matrice probabilité × impact, tri ABC croisé commandes, arbitrages quotidiens.',
      todayUpgrade:
        'Dimensionner formellement le stock de sécurité par la variabilité de la demande et des délais (σ_D, σ_L), automatiser les fiches articles ERP et suivre le taux de service sur carte de contrôle.',
      proofs: 'Tableau de suivi hors-ERP des composants critiques, matrice criticité/ABC, courriels de qualification fournisseurs.',
    },
    linkedRoute: 'operations',
    linkedLabel: 'Ouvrir Jumeau Flux & Supply',
  },
  {
    id: 'sit-3',
    number: 3,
    title: 'SAV Pologne : crise buse 1 000 bar',
    shortTitle: 'SAV Pologne',
    period: '2025',
    roleAtTime: 'Responsable produit et industrialisation',
    cluster: 'Pilotage',
    tagline:
      'Résoudre une crise de fuites et casses d’éjecteurs chez un transformateur polonais en flux tendu (10 000 pcs/sem.) sans arrêter sa ligne de production.',
    keyTakeaway:
      'Plan B physique préparé contre l’avis initial ; cause racine identifiée sur place (304L vs 1.2312 + flexion en 2 parties) ; stock tampon 12 000 pcs et frettage définitif en France.',
    blocks: { A: 'dominant', B: 'present', C: 'dominant', D: 'present', X: 'dominant', T: 'dominant' },
    kpis: [
      { value: '6 mois', label: 'De crise SAV bloquée avant reprise du dossier' },
      { value: '1 000 bar', label: 'Pression injection ABS/PC à 300 °C (> 800 mm)' },
      { value: '12 000 pcs', label: 'Stock tampon négocié (10 000 pcs/sem. tenues)' },
      { value: '4 pays', label: 'Pologne, Espagne, Chine, France (pilotage anglais)' },
    ],
    problemAndApproach: [
      'Un moule et bloc chaud (> 800 mm, buse en 2 parties) injectant de l’ABS/PC dur à 1 000 bar / 300 °C fuit et casse des éjecteurs chez un transformateur polonais (10 000 pcs/sem., constructeur US, outilleur chinois, groupe espagnol).',
      'Depuis 6 mois, les remplacements de pièces à l’identique échouent et les pénalités s’accumulent.',
      'Je propose le frettage de la buse en 2 parties ; le chef SAV l’écarte pour une solution de rondelles et la Chine reconstruit un second système identique.',
    ],
    decisionsAndResults: [
      'Anticipant l’échec du second système identique, je prépare en parallèle un Plan B : limite de serrage, joints PEEK-GF40, joints Viton hydrauliques + entretoise et appariement sélectif sur 3 jeux de buses frettées.',
      'Je me déplace en Pologne, j’assume la responsabilité technique devant le client et identifie la cause cachée : buse en 2 parties fléchissant sous charge + substitution d’acier non maîtrisée (304L au lieu de 1.2312).',
      'Je négocie une surproduction tampon (12 000 pièces ≈ 1 semaine), rapatrie l’ensemble en France le temps de la maintenance lourde (fretter les buses en 2 parties), puis remets en service : 0 arrêt de ligne client, fuites et casses supprimées.',
    ],
    methodsAndSkills: [
      'Démarche 8D complète (confinement, cause racine, action corrective, prévention)',
      'Analyse Ishikawa (5M) / 5 Pourquoi + analyse mécanique RDM (flexion, frettage)',
      'Dimensionnement de stock tampon de découplage (consommation × durée immobilisation)',
      'Gestion de configuration : verrou strict sur tout changement matière/traitement thermique Chine',
    ],
    detail6Steps: {
      contexte:
        'Système rapatrié d’Asie en Europe pour production grande série (10 000 pcs/sem.) en ABS/PC ; 4 pays impliqués sous pression de pénalités constructeur.',
      probleme:
        'Diagnostiquer la cause réelle après 6 mois d’échecs et réaliser une réfection lourde sans couper la cadence du transformateur polonais.',
      methode:
        '8D, RDM flexion sous 1 000 bar et comparaison matériaux (1.2312 vs 304L : dilatation/dureté), appariement sur 3 jeux, découplage maintenance par stock tampon.',
      decision:
        'Ne pas parier sur la solution fragile du groupe : préparer le Plan B en amont, aller porter la solution chez le client puis frettage définitif en France.',
      resultats:
        'Aucune rupture client (10 000 pcs/sem. maintenues), fuite à 1 000 bar et casses d’éjecteurs éradiquées, pénalités stoppées ; règles matières 1.2312/304L et calcul de frettage capitalisés.',
      recul:
        'L’argument d’autorité ne remplace jamais la physique : une substitution d’acier traitée comme simple équivalence d’achat crée une défaillance critique ; désormais toute modification matière passe par validation technique renforcée.',
    },
    academicReview: {
      notions: 'Ordonnancement (fenêtre de maintenance) · Modèle de stock · Sûreté de fonctionnement (SY40)',
      terrainAction:
        'Analyse physique + Plan B anticipé, appariement sélectif, stock tampon = conso × durée d’immobilisation, intervention corrective pilotée sur site.',
      todayUpgrade:
        'Quantifier d’emblée par simulation RDM la flexion/jeux à chaud et le comparatif coût buse monobloc vs coût SAV/pénalités ; suivre les joints en maintenance prédictive (cycles/pression/T°).',
      proofs: 'Comptes rendus client/mouliste, simulateur stock tampon S20→S29, protocole d’intervention, règles 1.2312/304L et calcul frettage.',
    },
    linkedRoute: 'safety-stock',
    linkedLabel: 'Ouvrir Simulateur Stock Tampon & L/Z',
  },
  {
    id: 'sit-4',
    number: 4,
    title: 'Pôle industriel multisite (FR · IT · PT · CN)',
    shortTitle: 'Pôle Multisite',
    period: 'Mi-2024 – mars 2026',
    roleAtTime: 'Responsable produit et industrialisation',
    cluster: 'Pilotage',
    tagline:
      'Piloter une chaîne industrielle éclatée (achats, qualité, rhéologie, montage 3 pays) après la fermeture de l’usine de Méry fin 2024.',
    keyTakeaway:
      'Continuité assurée malgré fermeture d’usine et perte de 4 rhéologues + R&D + prod ; ouverture atelier italien début 2025 ; renouvellement ISO 9001 sécurisé via méthode A3.',
    blocks: { A: 'present', B: 'dominant', C: 'dominant', D: 'dominant', X: 'dominant', T: 'dominant' },
    kpis: [
      { value: '7 pers.', label: 'Équipe transverse dans 3 pays (FR, IT, PT) + Chine' },
      { value: '3 ateliers', label: 'Montage en Europe dont l’Italie ouverte début 2025' },
      { value: '6 mois', label: 'Intérim du responsable BE en plus du pôle' },
      { value: 'ISO 9001', label: 'Renouvellement qualité sécurisé par méthode A3' },
    ],
    problemAndApproach: [
      'La fabrication quitte Méry fin 2024 vers la Chine et l’assemblage final bascule sur 3 ateliers européens, tandis que les départs s’enchaînent (4 rhéologues, R&D, montage, intérim BE).',
      'La direction me confie le pôle complet : Achats/Logistique, Montage (3 monteurs multi-pays), Qualité, Magasin et supervision Rhéologie.',
    ],
    decisionsAndResults: [
      'Rééquilibrage de charge entre sites et ouverture de l’atelier italien début 2025 pour assembler au plus près des clients et éviter le transport de plaques de plusieurs tonnes.',
      'Double sous-traitance rhéologie (Yudo Italie + cabinet externe) avec maintien de la décision technique et du lien client en France (économie vs structure > 300 k€/an).',
      'Formalisation du pilotage : plan de charge hebdomadaire, dossiers A3 et SWOT par service toutes les 4 à 8 semaines, KPI hebdomadaires (OTD, retards, FNC, manquants).',
    ],
    methodsAndSkills: [
      'Capacity planning et équilibrage de charge multisite',
      'Management visuel A3 & SWOT par service, boucles PDCA courtes',
      'Gestion de configuration internationale sur pièces usinées en Chine',
      'Regroupement logistique des expéditions et pilotage ISO 9001',
    ],
    detail6Steps: {
      contexte:
        'Transformation post-rachat : Méry devient une plateforme d’ingénierie, sourcing et montage européen avec usinage en Chine.',
      probleme:
        'Tenir les délais, la qualité ISO 9001, les coûts et les flux de plaques multi-tonnes pendant les départs d’experts clés.',
      methode:
        'Plan de charge hebdomadaire par atelier, A3/SWOT par service, KPI hebdomadaires, contrôle strict des configurations venant de Chine.',
      decision:
        'Remplacer le management informel par des standards visuels partagés entre 3 pays ; ouvrir l’atelier Italie ; externaliser la rhéologie en bi-source sous contrôle technique France.',
      resultats:
        'Continuité d’activité tenue malgré la fermeture usine, délais stabilisés, ISO 9001 renouvelé, transport lourd réduit, équipe de 7 personnes stabilisée.',
      recul:
        'Intégrer d’emblée des indicateurs carbone et bien-être au travail ; anticiper les transitions par la polyvalence.',
    },
    academicReview: {
      notions: 'Ordonnancement multisite · Équilibrage de charge · Management de la qualité (ISO 9001)',
      terrainAction:
        'Suivi et arbitrage du plan de charge hebdomadaire, réunions bi-hebdomadaires, A3 par service, KPI partagés.',
      todayUpgrade:
        'Formaliser la capacité de chaque atelier dans un modèle d’ordonnancement multi-sites pour minimiser le makespan et développer la polyvalence ingénieur.',
      proofs: 'Dossier A3, plan de charge type, tableau de bord 16 KPI, organigramme du pôle, jumeau flux Europe-Chine.',
    },
    linkedRoute: 'my-scope',
    linkedLabel: 'Ouvrir Mon Flux & Périmètre',
  },
  {
    id: 'sit-5',
    number: 5,
    title: 'Reçu de buse en deux parties',
    shortTitle: 'Reçu de buse 2P',
    period: 'Déc. 2020 – 2021 (gains 2022)',
    roleAtTime: 'Chef de projets produit & Concepteur',
    cluster: 'Valeur',
    tagline:
      'Reconcevoir un sous-ensemble critique usiné en 150 min sur un tour semi-manuel dépendant d’un seul tourneur pour le passer sur embarreur NTJ.',
    keyTakeaway:
      'Coût ÷ 2 (102 → 51 €) · Temps ÷ 3 (150 → 50 min) · Économie 18 360 €/an · Vote 6/6 contre la solution initialement préférée · 0 défaut en 3 ans.',
    blocks: { A: 'dominant', B: 'present', C: 'dominant', D: 'dominant', X: 'dominant', T: 'present' },
    kpis: [
      { value: '÷ 2 (51 €)', label: 'Coût de revient abaissé (102 → 51 €)' },
      { value: '÷ 3 (50 min)', label: 'Temps fabrication (150 → 50 min sur NTJ)' },
      { value: '18 360 €/an', label: 'Gain annuel sur 360 pièces (base 2022)' },
      { value: '0 défaut', label: 'En 3 ans de production série' },
    ],
    problemAndApproach: [
      'Le reçu de buse relie le distributeur à la presse : usiné en monobloc dans un brut Ø 101,5 mm pour une fonction Ø 46 mm (150 min sur SKT, un seul tourneur proche de la retraite, 102 €/pc).',
      'Deux tentatives passées (2017, 2019) ont échoué car refusées par l’atelier ou trop complexes.',
      'En décembre 2020, je constitue un groupe de travail terrain (usineur + monteur) et cadre un cahier des charges strict.',
    ],
    decisionsAndResults: [
      'Comparaison chiffrée de 3 concepts le 12 janvier 2021 : je démontre pourquoi la solution « 2 pièces vissées » plébiscitée par la direction ne passe pas (indexation thermocouple impossible, limite embarreur Ø 51 mm, couple 300 N·m).',
      'Je défends et fais valider à l’unanimité (6/6 voix) l’outsider : embase + fût cylindrique Ø 46 emmanché serré et indexé par une goupille DIN 6325 à 0,30 € (Ø 5 × 12 mm).',
      'Dimensionnement validé : double cisaillement goupille 31 kN vs 15 kN appliqués (coeff. 2,07) et simulation FEA de l’écart d’étanchéité (0,1 à 0,3 mm). Segmentation Pareto sur 1 158 pièces : on couvre 93,7 % du parc en laissant les 6,3 % atypiques en monobloc.',
    ],
    methodsAndSkills: [
      'Analyse de la valeur, Pareto du parc (1 158 pièces → 93,7 % couvertes)',
      'RDM : cisaillement goupille DIN 6325, tenue matériau à 300 °C, éléments finis',
      'Ajustements ISO serrés, chiffrage coût de revient & outillages atelier',
      'Animation comité de pilotage terrain (usinage + montage) et vote pondéré (6/6)',
    ],
    detail6Steps: {
      contexte:
        '82 % de Classe 1 (~360 reçus non frettés/an) fabriqués sur tour semi-manuel SKT (86,2 € MO + 14,8 € matière = 102 €).',
      probleme:
        'Passer sur embarreur NTJ limité à Ø 51 mm pour diviser temps par 3 et coût par 2 tout en tenant 300 N·m sans desserrage et un jeu étanchéité de 0,1 à 0,3 mm.',
      methode:
        'Pareto 1 158 pièces, groupe de travail usinage/montage, étude 3 solutions, calcul cisaillement + FEA, chiffrage barres (137,7 → 44,9 €/m), vote.',
      decision:
        'Remettre en cause la solution préférée par la direction grâce aux preuves physiques et exclure les 73 pièces < 56 mm (6,3 %) pour garder 93,7 % simples.',
      resultats:
        'Embase 14 € + cylindre 37 € = 51 € (-50 %), temps 150 → 50 min, barre 3× moins chère, poste SKT libéré, 18 360 €/an économisés et 0 défaut en 3 ans.',
      recul:
        'Une bonne idée CAO échoue si elle ignore la machine et l’opérateur ; compléter la moyenne de 51 € par un suivi de coût réel et une carte de contrôle Cp/Cpk sur l’ajustement.',
    },
    academicReview: {
      notions: 'Résistance des matériaux · Tolérancement ISO · Maîtrise statistique des procédés (MSP) · Makespan unitaire',
      terrainAction:
        'Preuves physiques (indexation, cisaillement 31 kN, simulation jeu 0,1–0,3 mm) qui ont convaincu l’atelier et les 6 décideurs.',
      todayUpgrade:
        'Prouver la capabilité de l’emmanchement par carte de contrôle et indices Cp/Cpk, calculer le ROI outillage et modéliser la capacité libérée sur le tour SKT.',
      proofs: 'CR lancement 08/12/2020, présentation choix 3 solutions & vote 6/6, note de gain 18 360 €.',
    },
    comparisonChart: {
      title: 'Décomposition du coût de revient d’un reçu de buse (€)',
      unit: '€',
      bars: [
        { label: 'Monobloc SKT (Avant · 150 min)', value: 102 },
        { label: '2 Parties NTJ (Après · 50 min)', value: 51, highlight: true },
      ],
    },
    linkedRoute: 'lz-bending',
    linkedLabel: 'Ouvrir Simulateur RDM & Frettage',
  },
  {
    id: 'sit-6',
    number: 6,
    title: 'Colliers chauffants : de l’essai à la règle',
    shortTitle: 'Colliers Chauffants',
    period: '2020 (en service depuis 2021)',
    roleAtTime: 'Chef de projets produit (décisionnaire en autonomie)',
    cluster: 'Chaîne',
    tagline:
      'Optimiser l’espacement et le pilotage thermique des buses multizones sans dégrader l’homogénéité (±20 °C à 250 °C) : de l’échec initial à la règle codée.',
    keyTakeaway:
      '135 essais banc (2 078 lignes BDD) · Répétabilité assainie à 3–7 °C · Thermocouple centré · Gain 11 343 €/an sur prod 2019 · 0 défaut de puissance depuis 2021.',
    blocks: { A: 'dominant', B: 'present', C: 'dominant', D: 'present', X: 'dominant', T: 'dominant' },
    kpis: [
      { value: '135 essais', label: '52 en Acte 1 + 83 en Acte 2 → 2 078 lignes BDD' },
      { value: '11 343 €/an', label: 'Gain annuel validé (base production 2019)' },
      { value: '75 %', label: 'De la prod entre 76 et 406 mm optimisée' },
      { value: '0 défaut', label: 'De manque de puissance depuis 2021' },
    ],
    problemAndApproach: [
      'Depuis 2008, la règle imposait des colliers très rapprochés (~55 mm), générant un coût élevé en zones et thermocouples sur 1 797 buses multizones/an.',
      'Acte 1 (juillet 2020, 52 essais) échoue : courbes erratiques car plusieurs facteurs bougeaient en même temps et confusion entre stabilisation du thermocouple et équilibre de la buse. Mon responsable quitte le projet : je le reprends seul.',
    ],
    decisionsAndResults: [
      'Assainissement métrologique du banc (bague passe-fils créant un pont thermique de 9 °C, adhésif, graisse conductrice) : bruit de mesure réduit à 3–7 °C.',
      'Plan d’expériences « un facteur à la fois » sur 4 longueurs (156, 260, 520, 832 mm) puis validation sur Techtip (7 essais) et 3 jalons de décision en 2020.',
      'Décision raisonnée : refus du collier tête H90 (pic à 310 °C malgré +1 500 € de gain), thermocouple fixé au centre du collier, espacements modérés pour l’esthétique (seuil 2 zones 102,5→111,5 mm, 3 zones 422,5→591,5 mm). Règles codées dans Access dès 2021.',
    ],
    methodsAndSkills: [
      'Métrologie 5M, analyse de répétabilité et isolation des facteurs',
      'Plan d’expériences (1 facteur à la fois) & corrélations ΔTmin / ΔTmax / temps à 250 °C',
      'Arbitrage multicritère (coût, homogénéité ±20 °C, temps de montée, esthétique)',
      'Traduction des essais en règles simples codées dans le configurateur Access',
    ],
    detail6Steps: {
      contexte:
        '1 797 buses multizones sur 3 251 buses produites en 2019 : réduire le coût de chauffe sans perdre l’homogénéité (±20 °C à 250 °C).',
      probleme:
        'Comprendre pourquoi l’Acte 1 a échoué, fiabiliser la mesure et établir des règles robustes applicables de 80 à 1 200 mm.',
      methode:
        'Correction pont thermique bague (9 °C), protocole positions thermocouple X1–X18, plan 1 facteur/fois sur 4 longueurs + validation Techtip.',
      decision:
        'Modérer les espacements pour l’aspect visuel, centrer le thermocouple, rejeter le collier tête H90 (pic 310 °C vs H50 ~275 °C), valider le collier 380 mm.',
      resultats:
        '11 343 € de gain annuel validé, seuils multizones relevés durablement, règles en production depuis 2021 sans aucun défaut de manque de puissance.',
      recul:
        'L’échec de l’Acte 1 était purement méthodologique ; limites assumées (formule ΔTmax corrigée sur 48–52, pas d’ANOVA ni carte de contrôle Cpk à l’époque).',
    },
    academicReview: {
      notions: 'Plans d’expériences (DoE) · Métrologie et incertitudes · MSP / SPC · Décision multicritère',
      terrainAction:
        'Diagnostic métrologique (pont thermique 9 °C), plan un facteur à la fois, 3 jalons de décision et codage des règles dans Access.',
      todayUpgrade:
        'Utiliser un plan factoriel avec ANOVA pour hiérarchiser les 4 facteurs, formaliser une étude R&R du banc et suivre ΔTmax par carte de contrôle X̄–R.',
      proofs: 'Compte rendu final décembre 2020 (37 pages), protocole positions THC X1–X18, simulateur interactif Banc Chauffe Buse.',
    },
    comparisonChart: {
      title: 'Pic de température collier de tête vs limite (cible 250 ± 20 °C)',
      unit: '°C',
      bars: [
        { label: 'Cible nominale', value: 250 },
        { label: 'Plafond toléré (+20 °C)', value: 270 },
        { label: 'Collier tête H50 (retenu)', value: 275, highlight: true },
        { label: 'Collier tête H90 (écarté)', value: 310 },
      ],
    },
    linkedRoute: 'nozzle-heating-bench',
    linkedLabel: 'Ouvrir Banc Chauffe & Taguchi/Cpk',
  },
  {
    id: 'sit-7',
    number: 7,
    title: 'Flux numérique CAO, BDD Access et ERP',
    shortTitle: 'Flux Numérique CAO→ERP',
    period: '2019 – 2024',
    roleAtTime: 'Chef de projets produit → Responsable standardisation',
    cluster: 'Chaîne',
    tagline:
      'Construire un flux continu et fiable sans PDM, de la maquette 3D SolidWorks jusqu’à l’ordre de fabrication dans l’ERP Cegid PMI, sans aucune ressaisie.',
    keyTakeaway:
      '6 000+ fichiers CAO · 52 tables / 38 liens / 7 555 entrées Access · Feature palette couleur → fabrication · Gammes et OF générés automatiquement sans ressaisie.',
    blocks: { A: 'dominant', B: 'present', C: 'dominant', D: 'dominant', X: 'present', T: 'present' },
    kpis: [
      { value: '6 000+', label: 'Fichiers CAO historiques gérés dans le référentiel' },
      { value: '52 tables', label: 'Base Access R-Modeling (38 liens · 7 555 entrées)' },
      { value: '0', label: 'Ressaisie entre la 3D SolidWorks et l’OF Cegid' },
      { value: '1 garant', label: 'Seul responsable de toute la chaîne depuis sept. 2022' },
    ],
    problemAndApproach: [
      'Entre SolidWorks, le configurateur maison R-Modeling (Access) et l’ERP Cegid PMI : données hétérogènes, ressaisies manuelles multiples, erreurs d’indices et de cotes.',
      'En 2021, le projet PDM échoue (besoin mal défini, > 3 500 fichiers à reprendre) ; en sept. 2022 l’ancien responsable standardisation part : je deviens seul garant de toute la chaîne (et sans codeur depuis 2024).',
    ],
    decisionsAndResults: [
      'Cartographie BPM complète des flux et des points de rupture, puis formalisation stricte : nommage, codification, indices de révision, métadonnées SolidWorks.',
      'Déploiement de pièces paramétrables (pièce mère → variantes pilotées par variables usinage) et « feature palette » couleur → méthode d’usinage.',
      'Workflow alternatif sécurisé sans PDM (dossier tampon, déploiements nocturnes, purge des doublons) : l’article, la nomenclature, la gamme et l’OF sortent automatiquement de la 3D.',
    ],
    methodsAndSkills: [
      'BPM : modélisation des processus et des flux d’information',
      'Gestion de configuration, codification, purge et intégrité référentiel',
      'Ingénierie paramétrique SolidWorks (équations, feature palette, familles)',
      'Architecture BDD relationnelle (52 tables), règles d’import Cegid, formation utilisateurs',
    ],
    detail6Steps: {
      contexte:
        'Chaque affaire client est un système sur mesure devant se traduire instantanément en données d’achat, d’usinage et de montage via SolidWorks, Access et Cegid PMI.',
      probleme:
        'Bâtir sans PDM ni équipe dev un flux continu 3D → OF sans interrompre la production en vie série.',
      methode:
        'BPM des flux, règles de nommage/codification, pièces paramétrables, configurateurs d’import, déploiements nocturnes et contrôles de délégation.',
      decision:
        'Formaliser d’abord les règles métier avant l’outil, sécuriser un workflow tampon maîtrisé et purger les doublons articles.',
      resultats:
        'Zéro ressaisie entre la 3D et l’OF ERP, baisse nette des erreurs de transcription BE/atelier et moins de références actives à maintenir.',
      recul:
        'Un outil ne corrige jamais un processus flou ; limite assumée d’une base Access portée par un expert unique → à terme, vrai PLM/PDM relié à l’ERP.',
    },
    academicReview: {
      notions: 'Modélisation des flux d’information · Gestion de configuration · Qualité des données (carte p)',
      terrainAction:
        'Cartographie BPM, règles de codification, pièces paramétrables, configurateurs Cegid, formation et contrôles systématiques.',
      todayUpgrade:
        'Mesurer formellement la qualité des données (proportion d’erreurs pour 1 000 lignes de gamme sur carte de contrôle p) et tracer le gain de temps OF avant/après.',
      proofs: 'Schéma de flux classique vs automatisé, architecture 52 tables / 38 liens / 7 555 entrées, feature palette SolidWorks.',
    },
    linkedRoute: 'my-scope',
    linkedLabel: 'Ouvrir Architecture CAO → ERP',
  },
  {
    id: 'sit-8',
    number: 8,
    title: 'Goulotte : réingénierie et analyse de la valeur',
    shortTitle: 'Goulotte (−45 %)',
    period: '2019 (Guide 2022)',
    roleAtTime: 'Chef de projets produit (1er projet complet)',
    cluster: 'Valeur',
    tagline:
      'Réduire de 35 % minimum le coût des chemins de câbles sans perdre la rigidité ni l’identité du produit, en levant un veto interne par la simulation.',
    keyTakeaway:
      '−45 % de coût (616 → 338,50 €) · Gain 24 750 €/an · Vote unanime 11/11 pour GOv3 · Masse −23 % (36,4 → 28 kg) · Guide conception BE & fournisseur.',
    blocks: { A: 'dominant', B: 'present', C: 'dominant', D: 'dominant', X: 'dominant', T: 'present' },
    kpis: [
      { value: '−45 %', label: 'Coût abaissé (616 € → 338,50 €) vs −35 % exigés' },
      { value: '24 750 €/an', label: 'Gain annuel direct (45 % de 55 k€ 2018)' },
      { value: '11 / 11', label: 'Vote unanime pour GOv3 (0 pour GOv4)' },
      { value: '−23 %', label: 'Masse finale (36,4 → 28 kg · logistique)' },
    ],
    problemAndApproach: [
      'En 2018, 264 goulottes coûtent ~98 000 € (616 € en moyenne). Objectif minimum : −35 % de coût en conservant manutention, levage, flexibles et image produit.',
      'Le directeur écarte d’emblée la tôle de 3 mm suite à d’anciens échecs non diagnostiqués et estime que −30 % est un plafond.',
    ],
    decisionsAndResults: [
      'Atelier créatif du 27 juin 2019 (11 participants, méthode des Chapeaux de Bono) : deux concepts challengés, GOv3 « réduction de la surqualité » et GOv4 « squelette léger ».',
      'La simulation éléments finis SolidWorks (600 N par appui) démontre que la tôle 3 mm bien dessinée (9,27e8 Pa) est plus résistante que l’ancienne 4 mm (16,4e8 Pa) : l’échec passé venait d’une concentration de contrainte locale au pied d’une patte.',
      'Je défends GOv3 (340 → 338,50 €) contre GOv4 (285 € mais fragile et low-cost) : vote unanime 11/11, puis rédaction du guide de conception standardisé repéré par couleur pour le BE et le fournisseur.',
    ],
    methodsAndSkills: [
      'Analyse fonctionnelle (Cahier des Charges Fonctionnel, diagramme pieuvre)',
      'Animation d’atelier de créativité (Chapeaux de Bono : noir, jaune, rouge, vert) & vote',
      'Simulation Éléments Finis (FEA SolidWorks, 600 N, Von Mises) & DFM',
      'Standardisation pièces (TOGOBRA, TOGOCAL, Rivkle), assemblage générique & nomenclature ERP',
    ],
    detail6Steps: {
      contexte:
        'En 2018 : 137 goulottes EU (55 000 €) + 13 Chine pour EU (1 065 €) + 114 Chine locale (250 €). Tôle 4 mm lourde (35–36,4 kg).',
      probleme:
        'Dépasser l’a priori anti-3 mm et atteindre −35 à −45 % sans sacrifier ni la tenue mécanique ni l’esthétique ni la facilité de câblage.',
      methode:
        'CdCF, pieuvre, atelier Chapeaux de Bono (11 pers.), FEA SolidWorks sur 3 géométries, vote, paramétrage R-Modeling et Cegid.',
      decision:
        'Écarter la solution la moins chère sur le papier (GOv4 285 €) jugée trop fragile et incompatible ; porter GOv3 (340 € puis 338,50 €) soutenue par la preuve FEA.',
      resultats:
        'Coût −45 % (24 750 €/an d’économie), masse 36,4 → 28 kg (−23 %), ouverte des deux côtés pour le précâblage, unanimité 11/11 et guide standard 2022 déployé.',
      recul:
        'Ne jamais écarter une piste sur un échec passé non diagnostiqué : le pic de contrainte venait de la forme locale, pas de l’épaisseur ; étendre la faisabilité à plusieurs fournisseurs.',
    },
    academicReview: {
      notions: 'Analyse fonctionnelle · Analyse de la valeur · Décision multicritère · Éléments finis (FEA)',
      terrainAction:
        'CdCF + pieuvre, atelier Chapeaux de Bono, levée d’un veto technique par simulation FEA (600 N), vote unanime 11/11.',
      todayUpgrade:
        'Qualifier dès la phase de conception la faisabilité sur plusieurs fournisseurs pour éviter toute mono-dépendance.',
      proofs: 'CR du 27/06/2019, guide « New cable trunk », captures FEA Von Mises (4 mm vs 3 mm ancien vs GOv3).',
    },
    comparisonChart: {
      title: 'Contrainte Von Mises sous 600 N par appui (×10⁸ Pa) & Prix (€)',
      unit: '€',
      bars: [
        { label: 'Goulotte actuelle (4 mm · 35 kg)', value: 616, note: '16,4e8 Pa' },
        { label: 'GOv3 retenue (3 mm · 29→28 kg)', value: 338.5, note: '9,27e8 Pa · 11/11 voix', highlight: true },
        { label: 'GOv4 écartée (fragile · 28 kg)', value: 285, note: '0 voix' },
      ],
    },
    linkedRoute: 'methodology',
    linkedLabel: 'Ouvrir Outils Méthodes & FEA',
  },
];

export const JURY_CRITERIA_PROOFS: JuryCriterionProof[] = [
  {
    criterion: 'Une problématique industrielle réelle et complexe',
    whereToSee: 'SAV Pologne · Pôle multisite',
    whyItProvesIt:
      'Quatre pays, pénalités client ; une usine fermée et des restructurations : contraintes dures, simultanées et évolutives.',
    situationIds: ['sit-3', 'sit-4'],
  },
  {
    criterion: 'Une démarche d’analyse, de décision et de résolution',
    whereToSee: 'Reçu de buse · Colliers chauffants',
    whyItProvesIt:
      'Trois concepts comparés, calculs RDM et simulation FEA ; 135 essais banc, facteurs isolés et règles de standardisation.',
    situationIds: ['sit-5', 'sit-6'],
  },
  {
    criterion: 'Une mobilisation de plusieurs compétences Génie Industriel',
    whereToSee: 'Salon K2025 · Supply chain',
    whyItProvesIt:
      'Conception, planification WBS, pilotage projet multisite et conduite du changement réunis dans le même dossier.',
    situationIds: ['sit-1', 'sit-2'],
  },
  {
    criterion: 'Des résultats mesurables ou observables',
    whereToSee: 'Goulotte · Reçu de buse · Colliers chauffants',
    whyItProvesIt:
      '−45 % et 24 750 €/an ; coût ÷ 2, temps ÷ 3 et 18 360 €/an ; 11 343 €/an et 0 défaut depuis 2021.',
    situationIds: ['sit-8', 'sit-5', 'sit-6'],
  },
  {
    criterion: 'Une prise de responsabilité personnelle',
    whereToSee: 'SAV Pologne · Supply chain',
    whyItProvesIt:
      'Plan B lancé contre l’avis initial et déplacement chez le client ; reprise de la continuité achats/supply sans direction achats.',
    situationIds: ['sit-3', 'sit-2'],
  },
  {
    criterion: 'Une capacité de recul et d’amélioration',
    whereToSee: 'Colliers chauffants · Pôle multisite',
    whyItProvesIt:
      'Limites assumées explicitement (ni carte de contrôle ni ANOVA / Cpk à l’époque ; méthodes approchées vs modèles formels).',
    situationIds: ['sit-6', 'sit-4'],
  },
];

export const ACADEMIC_NOTIONS_TABLE: AcademicNotionRow[] = [
  {
    notion: 'Ordonnancement et makespan',
    definition: 'Organiser les tâches pour que l’ensemble se termine le plus tôt possible.',
    whereEncountered: 'K2025 (5 mois), SAV Pologne (fenêtre 2 sem.), Pôle multisite (3 sites)',
    whatWasDone: 'Rétroplanning, jalons, tableur de charge, arbitrage hebdomadaire.',
    whatWouldDoToday:
      'Tracer durées et dépendances pour identifier le chemin critique, protéger les marges et optimiser la répartition de charge des 3 ateliers.',
  },
  {
    notion: 'Méthode exacte ou approchée',
    definition: 'Calculer l’optimum exact, ou trouver vite une bonne solution avec des règles simples.',
    whereEncountered: 'Supply chain, Pôle multisite, Colliers chauffants',
    whatWasDone:
      'Priorité aux références bloquant le plus de commandes, stock tampon, règles d’espacement validées en revue.',
    whatWouldDoToday:
      'Documenter le compromis temps/optimum sous contrainte d’urgence, puis vérifier à froid l’écart à la solution optimale.',
  },
  {
    notion: 'Modélisation des flux',
    definition: 'Représenter par schémas et chiffres la circulation des matières, pièces et informations.',
    whereEncountered: 'Supply chain (EU–CN–FR), Flux numérique CAO→ERP, Stock tampon SAV',
    whatWasDone: 'Cartographie BPM des flux, stock tampon = conso × durée, suivi quotidien.',
    whatWouldDoToday:
      'Quantifier délais réels et retards fournisseurs, dimensionner le stock de sécurité par σ_L/σ_D et compter les ressaisies éliminées.',
  },
  {
    notion: 'Suivi statistique et plans d’expériences (MSP)',
    definition: 'Suivre la stabilité procédé dans le temps et structurer les essais.',
    whereEncountered: 'Colliers (135 essais), Reçu de buse (emmanchement), SAV (dispersion buses)',
    whatWasDone: 'Un facteur à la fois, répétabilité mesurée (3–7 °C), suivi qualité sur 3 ans.',
    whatWouldDoToday:
      'Plan factoriel + ANOVA pour hiérarchiser les effets, étude R&R préalable et cartes de contrôle X̄–R / indices Cp–Cpk.',
  },
  {
    notion: 'SY40 : fiabilité et maintenance prédictive',
    definition: 'Anticiper l’usure ou la casse pour intervenir avant la panne.',
    whereEncountered: 'SAV Pologne (joints, fuites), Reçu de buse (tenue série)',
    whatWasDone: 'Maintenance corrective d’urgence, joints Viton HT, pièces de secours préparées.',
    whatWouldDoToday:
      'Tracer chaque fuite/casse (date, cycles, pression, T°) pour déterminer le MTBF et planifier le remplacement préventif en arrêt programmé.',
  },
];

// Données d'enrichissement Entreprise & Usine (Méry 73 -> Réseau multisite EU/CN)
export const FACTORY_MERY_HISTORY = {
  founded: '1994',
  peakScale: 'Jusqu’à 73 salariés · ≈ 12 M€ CA (2017) · ≈ 3 200 points/an · > 500 systèmes/an',
  fourPoles: [
    '1. Commercial & client (SAV Europe inclus)',
    '2. Conception (Bureau d’Études, Standardisation, R&D)',
    '3. Production & Assemblage (usinage + montage)',
    '4. Achats, Logistique & Administratif',
  ],
  digitalChainFacts: [
    'Configurateur maison R-Modeling sur Microsoft Access : 52 tables, 38 liens relationnels, 7 555 entrées.',
    'SolidWorks avec « Feature Palette » couleur appliquant automatiquement les méthodes de fabrication.',
    'Intégration MyCadTools (SmartBom, BatchProperties) → génération sans ressaisie vers ERP Cegid PMI (articles, nomenclatures, gammes, OF).',
  ],
  cncFullInventory: {
    milling: ['Eumach DVM-2021 & DVM-3021', 'IMSA MFT 1000 & MF 500 (perçage profond)', 'Ibarmia ZV 58', 'Tiger', 'KIA VX 500'],
    turningAndGrinding: [
      'Nakamura Super NTJ (bi-broche)',
      'Nakamura WT-150 (axes & leviers)',
      'Nakamura NTJ-100 (bagues & Ø51)',
      'Hyundai WIA E200MA',
      'Tour semi-manuel SKT 21',
      'Schaublin 102TM-CNC & rectifieuse S&T TNCP-35',
    ],
    workshops: ['Montage systèmes Plug & Play', 'Cabine matage & câblage', 'Bancs d’essai thermiques/étanchéité', 'SAV & R&D'],
  },
  oemEcosystem: [
    'Constructeurs : Renault · Stellantis (PSA) · VW / Audi · Mercedes-Benz · BMW · FCA · Jaguar Land Rover · Seat',
    'Équipementiers Rang 1 : Forvia (Faurecia) · OP Mobility (Plastic Omnium) · Magna · Yanfeng · Cooper Standard · Simoldes · Novares · Mecaplast · Reydel · IAC · Flex-N-Gate',
  ],
};

export const FACTORY_PRODUCT_FAMILIES: FactoryProductFamily[] = [
  {
    family: 'Modulflow',
    specs: 'Système sandwich à plaque compact (105–140 mm), vérins alignés dans l’axe des buses, sans eau vérin ni goulotte, guidage colonnes, embouts indexés.',
    customerValue: 'Support moule maximal, encombrement réduit, montage & maintenance simplifiés (hydraulique ou pneumatique).',
  },
  {
    family: 'Optimax',
    specs: 'Système à goulotte rigide (125 mm), vérins déportés à basculeur renforcé (162,5 / 190,5 mm), sans refroidissement eau.',
    customerValue: 'Solution économique à faible hauteur d’empilage, livrée câblée Plug & Play.',
  },
  {
    family: 'Stepflow',
    specs: 'Systèmes pour moules à étages (stack-molds) avec buse transfert automatique.',
    customerValue: 'Doublement de la productivité presse sans augmenter le tonnage machine.',
  },
  {
    family: 'Oneflow · Canalflow · Coolflow',
    specs: 'Gammes sans obturation (Oneflow, Canalflow) et système refroidissement air + eau (Coolflow).',
    customerValue: 'Couverture complète des « packages » moulistes face aux gammes généralistes.',
  },
  {
    family: 'Solutions & Programme G4+',
    specs: 'Embouts Easytip (20°) et Techtip (10°), obturation séquentielle Flow Control / Flow Driver, buses latérales, 2K bi-matière, Colorex, PTFE 08 > 1M cycles, douille Ø39→46 mm.',
    customerValue: 'Embouts à arasage propre, suppression lignes de soudure, étanchéité longue durée.',
  },
  {
    family: 'Ingénierie, Rhéologie & SAV',
    specs: 'Échanges CAO STEP/Parasolid/IGES/DXF, études Moldflow amont, conception à chaud & demi-dilatation L/Z, pièces standards sous 24h.',
    customerValue: 'Intégration directe dans le moule client et réactivité dépannage multi-sites.',
  },
];

export const FACTORY_TRANSFORMATION_TIMELINE: FactoryTransformationPhase[] = [
  {
    period: '2008 – 2012',
    events: 'Intégration progressive à Méry des pièces à forte valeur ajoutée ; implantation à Wuhan (Chine) dès 2008 en BE puis fabrication à partir de 2012.',
    operationalImpact: 'Wuhan vient en renfort de la France et sert le marché asiatique jusqu’à produire 40 % des composants maison.',
  },
  {
    period: '2020 – 2022',
    events: 'Rachat par le leader mondial sino-coréen (2020), transition de 2 ans en double commandement, puis transfert progressif des outillages et plan social sept. 2022.',
    operationalImpact: 'Ralentissement des ateliers français, crise fournisseur unique (−40 % composants) maîtrisée sans rupture client.',
  },
  {
    period: '2023 – Fin 2024',
    events: 'Intégration complète des moyens d’usinage dans le groupe en Chine (Suzhou) et fermeture de la production à Méry fin 2024.',
    operationalImpact: 'Bascule vers un modèle plateforme ingénierie/sourcing + 3 ateliers d’assemblage européens (FR, IT ouverte 2025, PT).',
  },
  {
    period: 'Fin 2025 – Mars 2026',
    events: 'Déploiement de 3 nouvelles gammes (Salon K2025), support SAV international, puis redressement judiciaire et fermeture définitive en mars 2026.',
    operationalImpact: 'Recentrage total sur la continuité client, le maintien qualité et la capitalisation du savoir-faire ingénierie.',
  },
];

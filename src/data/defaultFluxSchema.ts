export type FluxScenarioId = 'all' | 'europe' | 'china_suzhou' | 'mixed';
export type DiClassId = 'CL1' | 'CL2' | 'CL3' | 'BIMAT';
export type BeOfficeId = 'BE_FR' | 'BE_CN' | 'BE_MIX';
export type ClientDestinationId = 'France' | 'Italie' | 'Portugal' | 'Chine / Asie';

export interface FluxLane {
  id: string;
  label: string;
  sublabel: string;
  rowIndex: number;
  bgHex: string;
  accentHex: string;
  textHex: string;
}

export interface FluxNode {
  id: string;
  laneId: string;
  col: number;
  rowOffset?: number;
  title: string;
  actor: string;
  toolScreen: string;
  details: string;
  durationHint: string;
  validationRule: string;
  fillHex: string;
  borderHex: string;
  scenarios: FluxScenarioId[];
  linkedHubTab: 'board' | 'milestones' | 'twin' | 'logistics' | 'kpis';
}

export interface FluxEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  bidirectional?: boolean;
  dashed?: boolean;
  isValidationLoop?: boolean;
  colorHex: string;
  scenarios: FluxScenarioId[];
}

export interface ValidationLoopSpec {
  id: string;
  code: string;
  title: string;
  fromActor: string;
  toActor: string;
  rProjectTrigger: string;
  blockingRisk: string;
  studyTimeImpactHours: number;
  calendarDaysImpact: number;
  mitigation: string;
}

export interface FluxScenarioMeta {
  id: FluxScenarioId;
  label: string;
  rProjectFlag: string;
  summary: string;
  beOwner: string;
  procurement: string;
  assemblySite: string;
  shippingRoute: string;
  leadTimeWeeks: string;
}

export interface RProjectScreenMap {
  moduleName: string;
  menuPath: string;
  flowStage: string;
  keyFields: string;
  actors: string;
}

export interface StudyCrossInput {
  nozzleCount: number;
  diClass: DiClassId;
  beOffice: BeOfficeId;
  clientIterations: number; // 0 (Ind 0) .. 3 (Ind C)
  scenario: Exclude<FluxScenarioId, 'all'>;
  destination: ClientDestinationId;
  earlyPreBom: boolean; // Prénomenclature anticipée dès Ind A
}

export interface StudyCrossResult {
  baseBeHours: number;
  cadAndPlansHours: number;
  checkerHours: number;
  iterationReworkHours: number;
  preBomHours: number;
  totalBeHours: number;
  beEngineerWeekLoadPct: number; // % of 39h week
  beCalendarDays: number;
  clientWaitDays: number;
  procurementDays: number;
  earlyPreBomOverlapDaysSaved: number;
  manufacturingAndAssemblyDays: number;
  transitDays: number;
  totalLeadTimeDays: number;
  criticalPathBreakdown: {
    step: string;
    owner: string;
    days: number;
    parallelGainDays: number;
    colorHex: string;
  }[];
  otdStatus: 'optimal' | 'vigilance' | 'critique';
  otdComment: string;
}

export const FLUX_LANES: FluxLane[] = [
  {
    id: 'lane-commerce',
    label: 'Commerce EU & Chine',
    sublabel: 'Prise de commande · CEGID',
    rowIndex: 0,
    bgHex: 'EFF6FF',
    accentHex: '1D4ED8',
    textHex: '1E3A8A',
  },
  {
    id: 'lane-be',
    label: 'BE France & BE Chine',
    sublabel: 'Tri Resp. BE · Études · Vérif.',
    rowIndex: 1,
    bgHex: 'EEF2FF',
    accentHex: '4338CA',
    textHex: '312E81',
  },
  {
    id: 'lane-client',
    label: 'Clients & Moulistes',
    sublabel: 'Boucles Ind 0 → A → B → C',
    rowIndex: 2,
    bgHex: 'FFFBEB',
    accentHex: 'D97706',
    textHex: '92400E',
  },
  {
    id: 'lane-supply',
    label: 'Prénomenclature & Achats',
    sublabel: 'Fournisseurs Rang 1/2 · Stock',
    rowIndex: 3,
    bgHex: 'F5F3FF',
    accentHex: '7C3AED',
    textHex: '4C1D95',
  },
  {
    id: 'lane-launch',
    label: 'Lancement & Montage',
    sublabel: 'Pôle FR · Suzhou · Ordo FR/PT',
    rowIndex: 4,
    bgHex: 'ECFDF5',
    accentHex: '059669',
    textHex: '065F46',
  },
  {
    id: 'lane-logistics',
    label: 'Expéditions & Livraison',
    sublabel: 'Chine → FR · IT · PT → Client',
    rowIndex: 5,
    bgHex: 'F0FDF4',
    accentHex: '0F766E',
    textHex: '134E4A',
  },
];

export const DEFAULT_FLUX_NODES: FluxNode[] = [
  {
    id: 'cmd-eu',
    laneId: 'lane-commerce',
    col: 0,
    rowOffset: 0,
    title: 'Commande Europe',
    actor: 'Commerce Europe',
    toolScreen: 'R-Project Commercial · CEGID V16',
    details: 'Création N° Affaire, Pays (FR/PT/IT/ES), Délai client, Mouliste, Transfo., XLS Client.',
    durationHint: 'J0',
    validationRule: 'Gate 0 : Délai client + XLS Client + CAO moule complets',
    fillHex: 'DBEAFE',
    borderHex: '1D4ED8',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'board',
  },
  {
    id: 'cmd-cn',
    laneId: 'lane-commerce',
    col: 0,
    rowOffset: 1,
    title: 'Commande Chine / Asie',
    actor: 'Commerce Chine',
    toolScreen: 'R-Project Commercial · Att. data',
    details: 'Enregistrement affaire Asie, Classe DI (1/2/3), Nb points, Énergie, Embout EASYTIP/TECHTIP.',
    durationHint: 'J0',
    validationRule: 'Gate 0 : Synchro CEGID + validation données Chine',
    fillHex: 'E0F2FE',
    borderHex: '0284C7',
    scenarios: ['all', 'china_suzhou', 'mixed'],
    linkedHubTab: 'board',
  },
  {
    id: 'resp-be',
    laneId: 'lane-be',
    col: 1,
    rowOffset: 0,
    title: 'Responsable BE (Tri)',
    actor: 'Responsable BE',
    toolScreen: 'BE Suivi · Réception Cde & Données',
    details: 'Contrôle complétude données (sinon Blocage BE / Att. données), calcul charge pts, tri BE France / BE Chine.',
    durationHint: 'J+1',
    validationRule: 'Boucle B1 : Validation données d’entrée ou mise en Attente données client',
    fillHex: 'E0E7FF',
    borderHex: '3730A3',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'milestones',
  },
  {
    id: 'be-fr',
    laneId: 'lane-be',
    col: 2,
    rowOffset: 0,
    title: 'BE France (Étude & Vérif.)',
    actor: 'Tech Pro FR + Vérificateur',
    toolScreen: 'CAO 3D · Fin d’étude · Plan plaque',
    details: 'Dimensionnement, CAO 3D, Envoi Plan plaque, revue Vérificateur BE avant émission Indice.',
    durationHint: '2–6 j',
    validationRule: 'Boucle B2 : Contrôle croisé Tech Pro ↔ Vérificateur BE',
    fillHex: 'DBEAFE',
    borderHex: '2563EB',
    scenarios: ['all', 'europe', 'mixed'],
    linkedHubTab: 'milestones',
  },
  {
    id: 'be-cn',
    laneId: 'lane-be',
    col: 2,
    rowOffset: 1,
    title: 'BE Chine (Étude & Synchro)',
    actor: 'Tech Pro Chine (J. Liang...)',
    toolScreen: 'Case Chine · Att. data Chine',
    details: 'Conception CAO Chine sous pilotage Responsable BE France, transfert données & vérification.',
    durationHint: '3–7 j',
    validationRule: 'Boucle B2 : Double validation BE Chine ↔ Vérificateur BE France',
    fillHex: 'FEF3C7',
    borderHex: 'D97706',
    scenarios: ['all', 'china_suzhou', 'mixed'],
    linkedHubTab: 'milestones',
  },
  {
    id: 'client-loop',
    laneId: 'lane-client',
    col: 3,
    rowOffset: 0,
    title: 'Échanges Clients (Indices)',
    actor: 'Client / Mouliste ↔ BE',
    toolScreen: 'Ind 0 → A → B → C · Envoyé / Retour',
    details: 'Allers-retours plan distributeur/plaque (`Att. retour client`), Stand By / Blocage le jusqu’à Validé.',
    durationHint: '2–10 j',
    validationRule: 'Boucle B3 : Itérations Ind 0/A/B/C jusqu’à signature Validé client',
    fillHex: 'FEF3C7',
    borderHex: 'B45309',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'milestones',
  },
  {
    id: 'prenomencl',
    laneId: 'lane-supply',
    col: 4,
    rowOffset: 0,
    title: 'Prénomenclature',
    actor: 'BE / Supply Chain',
    toolScreen: 'Prénomenclature · Prélancement pièces',
    details: 'Extraction anticipée dès Ind A/B des articles longs délais (buses, vérins, aciers, résistances).',
    durationHint: 'Dès Ind A',
    validationRule: 'Boucle B4 : Déclenche prélancement avant gel final pour gagner 5–10 j',
    fillHex: 'EDE9FE',
    borderHex: '6D28D9',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'logistics',
  },
  {
    id: 'achats-fourn',
    laneId: 'lane-supply',
    col: 4,
    rowOffset: 1,
    title: 'Achat (Fournisseurs R1/R2)',
    actor: 'Achats & Appros (G. Vanneuville)',
    toolScreen: 'Planning Fournisseurs · CEGID · Appro',
    details: 'Commandes YUDO Suzhou, FP Hydraulique, ALP Hydro, Electro-Savoie, Aldiance + Stock Mini / Chine.',
    durationHint: '2–5 sem',
    validationRule: 'Boucle B4 : Acquittement Appro + suivi manquants & délais fournisseurs',
    fillHex: 'F3E8FF',
    borderHex: '7C3AED',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'logistics',
  },
  {
    id: 'pole-lancement',
    laneId: 'lane-launch',
    col: 5,
    rowOffset: 0,
    title: 'Pôle Lancement France & Achat',
    actor: 'Lanceur FR (G. Gimenez) + Achats',
    toolScreen: 'Pré-Lancement Hebdo · Dossier Fab · Dotation',
    details: 'Arbitrage semaine S/S+1 : Lancé Europe / Chine / Mixte. Contrôle Dotation, Plaque client reçue & Info LCT.',
    durationHint: 'Hebdo',
    validationRule: 'Boucle B5 : Gel Dossier Fab + Acquittement Dotation + Confirmation Plaque',
    fillHex: 'D1FAE5',
    borderHex: '047857',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'board',
  },
  {
    id: 'montage-suzhou',
    laneId: 'lane-launch',
    col: 6,
    rowOffset: 1,
    title: 'Montage Suzhou (Chine)',
    actor: 'Atelier Suzhou / YUDO',
    toolScreen: 'Fab Chine · Date Exp. Chine',
    details: 'Usinage Chine, pré-montage ou montage complet Suzhou, câblage, contrôle étanchéité & expédition.',
    durationHint: '2–4 sem',
    validationRule: 'Boucle B6 : Contrôle qualité Suzhou + levée réserves avant Exp. Chine',
    fillHex: 'FEF9C3',
    borderHex: 'CA8A04',
    scenarios: ['all', 'china_suzhou', 'mixed'],
    linkedHubTab: 'logistics',
  },
  {
    id: 'montage-eu',
    laneId: 'lane-launch',
    col: 6,
    rowOffset: 0,
    title: 'Ordo Atelier & Montage FR / PT',
    actor: 'Ordo Atelier · Monteurs FR / PT',
    toolScreen: 'Ordo DI/CB/RB/OB · Prod Montage',
    details: 'Acquittement Ordo, usinage CNC, frettage, élec, hyd./pneu, Ctrl OK / FNC. Montage final FR ou Portugal.',
    durationHint: '1–3 sem',
    validationRule: 'Boucle B6 : Acquittement Ordo + Ctrl OK (ou boucle reprise FNC)',
    fillHex: 'CCFBF1',
    borderHex: '0F766E',
    scenarios: ['all', 'europe', 'mixed'],
    linkedHubTab: 'logistics',
  },
  {
    id: 'expe-chine',
    laneId: 'lane-logistics',
    col: 7,
    rowOffset: 0,
    title: 'Expédition Chine → EU',
    actor: 'Logistique Chine / Transit',
    toolScreen: 'Exp. de Chine · Départ prév.',
    details: 'Transport depuis Suzhou (aérien / maritime) vers France, Italie ou Portugal · Déblocage Expé.',
    durationHint: '1–4 sem',
    validationRule: 'Gate Expé : Vérif absence Blocage BE / Expé bloquée / Manquants',
    fillHex: 'E0F2FE',
    borderHex: '0369A1',
    scenarios: ['all', 'china_suzhou', 'mixed'],
    linkedHubTab: 'logistics',
  },
  {
    id: 'expe-client',
    laneId: 'lane-logistics',
    col: 7,
    rowOffset: 1,
    title: 'France / Italie / Portugal → Client',
    actor: 'Expé / Transport & Client OEM',
    toolScreen: 'Expé / Transport · BL · Liv. Plaque',
    details: 'Réception / contrôle final ou livraison directe vers Mouliste & Transformateur (FR, IT, PT, EU, Asie).',
    durationHint: 'BL Final',
    validationRule: 'Clôture : BL émis, Délai Client respecté (OTD), retour SAV tracé',
    fillHex: 'DCFCE7',
    borderHex: '15803D',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
    linkedHubTab: 'kpis',
  },
];

export const DEFAULT_FLUX_EDGES: FluxEdge[] = [
  {
    id: 'e-eu-resp',
    from: 'cmd-eu',
    to: 'resp-be',
    label: 'Cde EU',
    colorHex: '1D4ED8',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-cn-resp',
    from: 'cmd-cn',
    to: 'resp-be',
    label: 'Cde CN',
    colorHex: '0284C7',
    scenarios: ['all', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-resp-befr',
    from: 'resp-be',
    to: 'be-fr',
    label: 'Tri FR',
    colorHex: '2563EB',
    scenarios: ['all', 'europe', 'mixed'],
  },
  {
    id: 'e-resp-becn',
    from: 'resp-be',
    to: 'be-cn',
    label: 'Tri CN',
    colorHex: 'D97706',
    scenarios: ['all', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-befr-client',
    from: 'be-fr',
    to: 'client-loop',
    label: 'Ind 0/A/B',
    bidirectional: true,
    isValidationLoop: true,
    colorHex: 'B45309',
    scenarios: ['all', 'europe', 'mixed'],
  },
  {
    id: 'e-becn-client',
    from: 'be-cn',
    to: 'client-loop',
    label: 'Plans CN',
    bidirectional: true,
    isValidationLoop: true,
    colorHex: 'D97706',
    scenarios: ['all', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-client-preno',
    from: 'client-loop',
    to: 'prenomencl',
    label: 'Validé / Ind A',
    colorHex: '6D28D9',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-preno-achat',
    from: 'prenomencl',
    to: 'achats-fourn',
    label: 'Besoins',
    colorHex: '7C3AED',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-achat-pole',
    from: 'achats-fourn',
    to: 'pole-lancement',
    label: 'Appro & Délais',
    bidirectional: true,
    isValidationLoop: true,
    colorHex: '047857',
    scenarios: ['all', 'europe', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-pole-eu',
    from: 'pole-lancement',
    to: 'montage-eu',
    label: 'Lancé EU/Mix',
    colorHex: '0F766E',
    scenarios: ['all', 'europe', 'mixed'],
  },
  {
    id: 'e-pole-suzhou',
    from: 'pole-lancement',
    to: 'montage-suzhou',
    label: 'Lancé Chine',
    dashed: true,
    colorHex: 'CA8A04',
    scenarios: ['all', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-suzhou-expe',
    from: 'montage-suzhou',
    to: 'expe-chine',
    label: 'Exp. Suzhou',
    colorHex: '0369A1',
    scenarios: ['all', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-expe-cn-client',
    from: 'expe-chine',
    to: 'expe-client',
    label: 'FR / IT / PT',
    colorHex: '15803D',
    scenarios: ['all', 'china_suzhou', 'mixed'],
  },
  {
    id: 'e-eu-client',
    from: 'montage-eu',
    to: 'expe-client',
    label: 'BL Final',
    colorHex: '15803D',
    scenarios: ['all', 'europe', 'mixed'],
  },
];

export const VALIDATION_LOOPS: ValidationLoopSpec[] = [
  {
    id: 'b1',
    code: 'B1',
    title: 'Complétude Commande & Données BE',
    fromActor: 'Responsable BE',
    toActor: 'Commerce EU / Chine & Client',
    rProjectTrigger: 'Attente données client / Blocage BE',
    blockingRisk: 'Décalage Deadline début étude (+3 à 7 j)',
    studyTimeImpactHours: 2.5,
    calendarDaysImpact: 4,
    mitigation: 'Checklist XLS Client + Classe DI + Embout dès prise de commande',
  },
  {
    id: 'b2',
    code: 'B2',
    title: 'Revue Technique Interne BE (Vérificateur)',
    fromActor: 'Tech Pro FR / Chine',
    toActor: 'Vérificateur BE France',
    rProjectTrigger: 'Case Chine · Att. data Chine · Vérificateur',
    blockingRisk: 'Reprise CAO si erreur cote ou dilatation / L/Z',
    studyTimeImpactHours: 4.0,
    calendarDaysImpact: 2,
    mitigation: 'Vérification amont ThermoBar / Dilatation / L/Z avant envoi Ind 0',
  },
  {
    id: 'b3',
    code: 'B3',
    title: 'Boucle Client Indices (Ind 0 → A → B → C)',
    fromActor: 'BE France / BE Chine',
    toActor: 'Client Mouliste / Transformateur',
    rProjectTrigger: 'Envoyé le / Retour le · Att. retour client · Stand By',
    blockingRisk: 'Chaque indice ajoute +3 à 6 h BE et +4 j d’attente retour',
    studyTimeImpactHours: 5.5,
    calendarDaysImpact: 5,
    mitigation: 'Lancer Prénomenclature anticipée dès Ind A sans attendre Ind C',
  },
  {
    id: 'b4',
    code: 'B4',
    title: 'Prénomenclature & Manquants Fournisseurs',
    fromActor: 'Pôle Lancement France & Achats',
    toActor: 'YUDO Suzhou / FP Hydro / Electro-Savoie',
    rProjectTrigger: 'Prénomenclature · Appro · Dotation · Liste manquants',
    blockingRisk: 'Rupture composant critique bloquant Montage Suzhou ou FR/PT',
    studyTimeImpactHours: 2.0,
    calendarDaysImpact: 6,
    mitigation: 'Prélancement pièces longues + suivi hebdo Week S/S+1/S+2',
  },
  {
    id: 'b5',
    code: 'B5',
    title: 'Acquittement Ordo, Plaque Client & FNC',
    fromActor: 'Ordo Atelier / Suzhou / Monteurs PT',
    toActor: 'BE & Expédition',
    rProjectTrigger: 'Acquittement Ordo · Plaque reçue · Ctrl OK / FNC · Expé bloquée',
    blockingRisk: 'Blocage expédition Chine/EU si FNC ou Plaque RSI manquante',
    studyTimeImpactHours: 3.0,
    calendarDaysImpact: 4,
    mitigation: 'Contrôle dimensionnel intermédiaire & anticipation Plaque client',
  },
];

export const FLUX_SCENARIOS: FluxScenarioMeta[] = [
  {
    id: 'europe',
    label: '100% Europe (France / Portugal)',
    rProjectFlag: 'Lancé Europe',
    summary: 'Commande EU → BE France → Échanges Client → Prénomenclature → Pôle Lancement FR → Atelier & Montage FR/PT → Client.',
    beOwner: 'BE France',
    procurement: 'Achats FR + Stock FR (FP Hydro, ALP, Electro-Savoie)',
    assemblySite: 'Atelier France ou Montage Portugal',
    shippingRoute: 'Direct France / Portugal / Italie → Client',
    leadTimeWeeks: '4–6 sem.',
  },
  {
    id: 'china_suzhou',
    label: 'Chine & Montage Suzhou → FR / IT / PT',
    rProjectFlag: 'Lancé Chine + Livraison France/EU',
    summary: 'Commande EU/CN → Tri BE Chine → Échanges Client → Prénomenclature → Pôle Lancement FR & Achat → Montage Suzhou → Expédition Chine vers FR/IT/PT → Client.',
    beOwner: 'BE Chine (piloté Resp. BE)',
    procurement: 'YUDO Suzhou + Stock Chine + Achats FR',
    assemblySite: 'Montage Suzhou (Chine)',
    shippingRoute: 'Chine (Suzhou) → France / Italie / Portugal → Client',
    leadTimeWeeks: '7–10 sem.',
  },
  {
    id: 'mixed',
    label: 'Fabrication Mixte (Chine + Europe)',
    rProjectFlag: 'Lancé Mixte (/!\\ Fab Mixte)',
    summary: 'Pièces standard/usinage Chine (Suzhou) + finitions/plaque/contrôle en France ou au Portugal avant expédition client finale.',
    beOwner: 'BE France + BE Chine',
    procurement: 'Double flux YUDO Suzhou + Fournisseurs EU',
    assemblySite: 'Pré-montage Suzhou + Montage final FR / PT',
    shippingRoute: 'Suzhou → France / Portugal → Contrôle → Client',
    leadTimeWeeks: '6–8 sem.',
  },
];

export const RPROJECT_SCREEN_MAPS: RProjectScreenMap[] = [
  {
    moduleName: 'Commercial · MàJ / Création',
    menuPath: 'Accueil → Commercial',
    flowStage: '1. Flux Commerciaux Europe & Chine',
    keyFields: 'N° Affaire, Pays, Délai Client, Moule, Transfo., XLS Client',
    actors: 'Commerce EU / Chine',
  },
  {
    moduleName: 'BE · Suivi des affaires',
    menuPath: 'Accueil → BE → Suivi DT / Lancement',
    flowStage: '2. Responsable BE (Tri) & 3. Boucles Clients',
    keyFields: 'Tech Pro, Vérificateur, Case Chine, Ind 0/A/B/C, Envoyé/Retour, Validation',
    actors: 'Resp. BE, BE France, BE Chine',
  },
  {
    moduleName: 'Supply Chain · Prénomenclature & Planning Fournisseurs',
    menuPath: 'Accueil → Supply Chain',
    flowStage: '4. Prénomenclature & Achat (Fournisseurs R1/R2)',
    keyFields: 'Prénomenclature, Prélancement pièces, Cde CEGID, YUDO Suzhou, Stock Mini/Chine',
    actors: 'BE, Achats, Appros',
  },
  {
    moduleName: 'Pré-Lancement Hebdo · Appro & Dotation',
    menuPath: 'Mail Week S / S+1 + Appro / Dotation',
    flowStage: '5. Pôle Lancement France & Achat',
    keyFields: 'Lanceur, Dossier Fab, Info LCT, Lancé EU/Chine/Mixte, Liste manquants, Plaque reçue',
    actors: 'Pôle Lancement FR, Achats',
  },
  {
    moduleName: 'Prod · Ordo Atelier & Montage (FR / PT / Suzhou)',
    menuPath: 'Accueil → Suivi Prod → Ordo / Montage',
    flowStage: '6. Montage Suzhou / France / Portugal',
    keyFields: 'DI/CB/RB/OB, Acquittement Ordo, Fretté/Elec/Hyd, Date Exp. Chine, Montage PT-YUDO',
    actors: 'Suzhou, Atelier FR, Monteurs PT',
  },
  {
    moduleName: 'Prod · Expé / Transport & Plan de Prod',
    menuPath: 'Accueil → Suivi Prod / Suivi Affaires',
    flowStage: '7. Expédition Chine → FR / IT / PT → Client',
    keyFields: 'Exp. de Chine, Départ prév., Expé PT le, BL, Liv. Plaque, Ctrl OK / FNC',
    actors: 'Logistique Chine & EU, Client',
  },
];

export function computeStudyCrossAnalysis(input: StudyCrossInput): StudyCrossResult {
  const pts = Math.max(1, Math.min(32, input.nozzleCount));
  const classFactorMap: Record<DiClassId, number> = {
    CL1: 1.0,
    CL2: 1.35,
    CL3: 1.75,
    BIMAT: 2.15,
  };
  const cf = classFactorMap[input.diClass];

  // Engineering hours breakdown
  const baseBeHours = Number(((3.5 + pts * 0.65) * cf).toFixed(1));
  const cadAndPlansHours = Number(((5.0 + pts * 1.15) * cf).toFixed(1));
  const checkerHours = Number(((1.5 + pts * 0.2) * cf).toFixed(1));
  const synchroChinaHours = input.beOffice === 'BE_FR' ? 0 : input.beOffice === 'BE_CN' ? 2.5 : 3.5;
  const iterationReworkHours = Number(
    (input.clientIterations * (2.8 + pts * 0.35) * cf).toFixed(1)
  );
  const preBomHours = Number((1.8 + pts * 0.12).toFixed(1));

  const totalBeHours = Number(
    (
      baseBeHours +
      cadAndPlansHours +
      checkerHours +
      synchroChinaHours +
      iterationReworkHours +
      preBomHours
    ).toFixed(1)
  );

  const beEngineerWeekLoadPct = Math.round((totalBeHours / 39) * 100);

  // Calendar days calculation
  const beEffectiveHoursPerDay = input.beOffice === 'BE_CN' ? 6.0 : 6.5;
  const beCalendarDays = Math.max(2, Math.ceil(totalBeHours / beEffectiveHoursPerDay));
  const clientWaitDays =
    input.clientIterations * 3 + (input.beOffice !== 'BE_FR' ? 1 : 0);

  // Supply chain & manufacturing by scenario
  const rawProcDays =
    input.scenario === 'europe' ? 10 : input.scenario === 'china_suzhou' ? 14 : 12;
  const earlyPreBomOverlapDaysSaved = input.earlyPreBom
    ? Math.min(rawProcDays - 3, Math.max(3, Math.round((beCalendarDays + clientWaitDays) * 0.55)))
    : 0;
  const effectiveProcAfterStudyDays = Math.max(3, rawProcDays - earlyPreBomOverlapDaysSaved);

  const manufacturingAndAssemblyDays =
    input.scenario === 'europe' ? 11 : input.scenario === 'china_suzhou' ? 16 : 15;

  let transitDays = 2;
  if (input.scenario === 'china_suzhou') {
    transitDays =
      input.destination === 'Chine / Asie'
        ? 3
        : input.destination === 'France'
        ? 9
        : 11; // Italie / Portugal
  } else if (input.scenario === 'mixed') {
    transitDays =
      input.destination === 'France' ? 7 : input.destination === 'Chine / Asie' ? 6 : 9;
  } else {
    transitDays = input.destination === 'France' ? 2 : 4;
  }

  const intakeAndLaunchDays = 2; // J0 commande/tri + arbitrage Pôle Lancement

  const totalLeadTimeDays =
    intakeAndLaunchDays +
    beCalendarDays +
    clientWaitDays +
    effectiveProcAfterStudyDays +
    manufacturingAndAssemblyDays +
    transitDays;

  const criticalPathBreakdown = [
    {
      step: '1. Commande & Tri Resp. BE',
      owner: 'Commerce + Resp. BE',
      days: 1,
      parallelGainDays: 0,
      colorHex: '#1D4ED8',
    },
    {
      step: '2. Étude BE + Vérificateur',
      owner:
        input.beOffice === 'BE_FR'
          ? 'BE France'
          : input.beOffice === 'BE_CN'
          ? 'BE Chine'
          : 'BE FR + Chine',
      days: beCalendarDays,
      parallelGainDays: 0,
      colorHex: '#4338CA',
    },
    {
      step: `3. Boucles Validation Client (${input.clientIterations} ind.)`,
      owner: 'Client / Mouliste',
      days: clientWaitDays,
      parallelGainDays: 0,
      colorHex: '#D97706',
    },
    {
      step: '4. Prénomenclature, Achats & Lancement FR',
      owner: 'Supply Chain + Pôle Lancement',
      days: effectiveProcAfterStudyDays + 1,
      parallelGainDays: earlyPreBomOverlapDaysSaved,
      colorHex: '#7C3AED',
    },
    {
      step:
        input.scenario === 'china_suzhou'
          ? '5. Fabrication & Montage Suzhou'
          : input.scenario === 'mixed'
          ? '5. Mixte Suzhou + Montage FR/PT'
          : '5. Ordo Atelier & Montage FR/PT',
      owner:
        input.scenario === 'china_suzhou'
          ? 'Suzhou (Chine)'
          : input.scenario === 'mixed'
          ? 'Suzhou + FR/PT'
          : 'Atelier FR/PT',
      days: manufacturingAndAssemblyDays,
      parallelGainDays: 0,
      colorHex: '#059669',
    },
    {
      step: `6. Expédition → ${input.destination} → Client`,
      owner: 'Logistique Chine / EU',
      days: transitDays,
      parallelGainDays: 0,
      colorHex: '#0F766E',
    },
  ];

  const otdStatus: StudyCrossResult['otdStatus'] =
    totalLeadTimeDays <= 34 ? 'optimal' : totalLeadTimeDays <= 46 ? 'vigilance' : 'critique';
  const otdComment =
    otdStatus === 'optimal'
      ? `Flux maîtrisé (${totalLeadTimeDays} j ouvrés ≈ ${(totalLeadTimeDays / 5).toFixed(1)} sem.) — Prénomenclature efficace.`
      : otdStatus === 'vigilance'
      ? `Attention chemin critique (${totalLeadTimeDays} j ouvrés ≈ ${(totalLeadTimeDays / 5).toFixed(1)} sem.) — Surveiller boucle client & appros.`
      : `Risque retard Délai Client (${totalLeadTimeDays} j ouvrés ≈ ${(totalLeadTimeDays / 5).toFixed(1)} sem.) — Activer Prénomenclature anticipée & réduire indices.`;

  return {
    baseBeHours,
    cadAndPlansHours,
    checkerHours,
    iterationReworkHours,
    preBomHours,
    totalBeHours,
    beEngineerWeekLoadPct,
    beCalendarDays,
    clientWaitDays,
    procurementDays: effectiveProcAfterStudyDays,
    earlyPreBomOverlapDaysSaved,
    manufacturingAndAssemblyDays,
    transitDays,
    totalLeadTimeDays,
    criticalPathBreakdown,
    otdStatus,
    otdComment,
  };
}

export type ChinaTransportMode = 'sea' | 'mixed' | 'air';

export interface EnterpriseTwinInput {
  ordersPointsPerMonth: number; // 40..340 pts/mois (R-Project Nombre de points/mois)
  chinaSharePct: number; // 0..100% routés vers Fournisseurs & Montage Chine / Suzhou
  beEngineersCount: number; // 2..10 Tech Pro BE (FR + CN)
  avgClientIndices: number; // 0..3 boucles Indices client
  earlyPreBomPct: number; // 0..100% dossiers avec prénomenclature anticipée
  supplierServicePct: number; // 60..100% taux service Fournisseurs / Stock
  workshopCapacityPct: number; // 60..140% capacité Montage FR + PT + Suzhou
  chinaSupplierLeadDays: number; // 1..10 jours (ex. 2 j Chine)
  chinaTransportMode: ChinaTransportMode; // Maritime 35j, Mixte 18j, Aérien 6j
  europeSupplierLeadMonths: number; // 2.0..6.0 mois (France / Europe)
}

export interface EnterpriseTwinNodeLoad {
  id:
    | 'suppliers_cn'
    | 'suppliers_eu'
    | 'transport_cn'
    | 'be'
    | 'client_loop'
    | 'suzhou'
    | 'europe_shop'
    | 'logistics';
  label: string;
  loadPct: number;
  status: 'fluide' | 'tendu' | 'sature';
  detail: string;
}

export interface EnterpriseTwinResult {
  pointsCdeMonth: number;
  pointsInBeStudy: number;
  pointsLaunchedMonth: number;
  pointsToShip: number;
  suzhouPoints: number;
  europePoints: number;
  beHoursPerSystem: number;
  beLoadPct: number;
  supplyChainLoadPct: number;
  suzhouLoadPct: number;
  europeAssemblyLoadPct: number;
  logisticsLoadPct: number;
  shortageRatePct: number;
  preBomGainDays: number;
  clientWaitDays: number;
  chinaTransitDays: number;
  chinaTotalApproTransportDays: number;
  europeTotalApproTransportDays: number;
  transportCostPerSystemEur: number;
  avgEndToEndDays: number;
  projectedOtdPct: number;
  fncRiskPct: number;
  bottleneckName: string;
  bottleneckLoadPct: number;
  bottleneckAdvice: string;
  nodeLoads: EnterpriseTwinNodeLoad[];
}

export const DEFAULT_ENTERPRISE_TWIN_INPUT: EnterpriseTwinInput = {
  ordersPointsPerMonth: 165,
  chinaSharePct: 45,
  beEngineersCount: 5,
  avgClientIndices: 1.2,
  earlyPreBomPct: 75,
  supplierServicePct: 88,
  workshopCapacityPct: 100,
  chinaSupplierLeadDays: 2,
  chinaTransportMode: 'sea',
  europeSupplierLeadMonths: 3.5,
};

export function computeEnterpriseTwin(input: EnterpriseTwinInput): EnterpriseTwinResult {
  const ptsMonth = Math.max(20, input.ordersPointsPerMonth);
  const avgPtsPerSys = 6; // Moyenne R-Project (~6 pts par système)
  const systemsPerMonth = ptsMonth / avgPtsPerSys;

  // BE hours per system & monthly BE load
  const beHoursPerSystem = Number((13.5 + input.avgClientIndices * 4.8).toFixed(1));
  const requiredBeHoursMonth = systemsPerMonth * beHoursPerSystem;
  const availableBeHoursMonth = Math.max(1, input.beEngineersCount) * 145; // 145h productives/mois/Tech Pro
  const beLoadPct = Math.round((requiredBeHoursMonth / availableBeHoursMonth) * 100);

  // Split China suppliers/Suzhou vs European suppliers/FR-PT
  const suzhouPoints = Math.round((ptsMonth * input.chinaSharePct) / 100);
  const europePoints = ptsMonth - suzhouPoints;

  // Dual supplier lead times + transport impact
  const chinaTransitDays =
    input.chinaTransportMode === 'air' ? 6 : input.chinaTransportMode === 'mixed' ? 18 : 35;
  const chinaTotalApproTransportDays = Math.round(input.chinaSupplierLeadDays + chinaTransitDays);

  const europeApproDays = Math.round(input.europeSupplierLeadMonths * 30);
  const europeRouteTransportDays = 3;
  const europeTotalApproTransportDays = europeApproDays + europeRouteTransportDays;

  // Transport cost impact (€/système moyen selon mix Chine & mode fret)
  const cnFreightPerSys =
    input.chinaTransportMode === 'air' ? 2350 : input.chinaTransportMode === 'mixed' ? 1150 : 480;
  const euFreightPerSys = 240;
  const transportCostPerSystemEur = Math.round(
    (input.chinaSharePct / 100) * cnFreightPerSys +
      ((100 - input.chinaSharePct) / 100) * euFreightPerSys
  );

  // Supply chain & shortages (mitigated by Prénomenclature anticipée)
  const shortageRatePct = Number(
    Math.max(
      1.5,
      (100 - input.supplierServicePct) * 0.95 +
        (100 - input.earlyPreBomPct) * 0.08 +
        Math.max(0, input.europeSupplierLeadMonths - 3) * 0.7
    ).toFixed(1)
  );
  const supplyChainLoadPct = Math.round(
    (ptsMonth / 185) * 76 +
      (100 - input.supplierServicePct) * 1.1 +
      (100 - input.earlyPreBomPct) * 0.14
  );
  const europeSupplyLoadPct = Math.round(
    supplyChainLoadPct * 0.65 + (input.europeSupplierLeadMonths / 6) * 32
  );
  const chinaSupplyLoadPct = Math.round(
    supplyChainLoadPct * 0.72 + (input.chinaSupplierLeadDays / 10) * 14
  );

  // Production / Assembly loads
  const capFactor = Math.max(0.5, input.workshopCapacityPct / 100);
  const suzhouLoadPct = Math.round(((suzhouPoints / 95) * 82) / capFactor);
  const europeAssemblyLoadPct = Math.round(((europePoints / 115) * 84) / capFactor);

  // Transport & Logistics saturation (heavily driven by China sea freight vs air + volume)
  const transportCnLoadPct = Math.round(
    (ptsMonth / 180) * 48 +
      (input.chinaSharePct / 100) *
        (input.chinaTransportMode === 'sea' ? 46 : input.chinaTransportMode === 'mixed' ? 32 : 20)
  );
  const logisticsLoadPct = Math.round(
    (ptsMonth / 180) * 58 + (input.chinaSharePct / 100) * (chinaTransitDays * 0.85)
  );

  // Timings & OTD
  const preBomGainDays = Number(((input.earlyPreBomPct / 100) * 18).toFixed(1));
  const clientWaitDays = Number((input.avgClientIndices * 3.4).toFixed(1));
  // Effective weighted supply + transport horizon (after pre-BOM anticipation & stock coverage)
  const effectiveCnSupplyDays = input.chinaSupplierLeadDays + chinaTransitDays * 0.75;
  const effectiveEuSupplyDays = europeTotalApproTransportDays * (1 - input.earlyPreBomPct / 150) * 0.45;
  const weightedSupplyDays =
    (input.chinaSharePct / 100) * effectiveCnSupplyDays +
    ((100 - input.chinaSharePct) / 100) * effectiveEuSupplyDays;

  const avgEndToEndDays = Math.round(
    14 + clientWaitDays + weightedSupplyDays - preBomGainDays * 0.35 + Math.max(0, beLoadPct - 95) * 0.18
  );

  const bottleneckPenalty =
    Math.max(0, beLoadPct - 92) * 0.36 +
    Math.max(0, europeSupplyLoadPct - 90) * 0.28 +
    Math.max(0, transportCnLoadPct - 88) * 0.25 +
    Math.max(0, suzhouLoadPct - 95) * 0.24 +
    Math.max(0, europeAssemblyLoadPct - 95) * 0.24;
  const projectedOtdPct = Number(
    Math.max(52, Math.min(99, 96.2 - bottleneckPenalty - shortageRatePct * 0.42)).toFixed(1)
  );

  const fncRiskPct = Number(
    Math.max(0.8, 1.4 + Math.max(0, Math.max(suzhouLoadPct, europeAssemblyLoadPct) - 90) * 0.09).toFixed(1)
  );

  // R-Project monthly flow buckets
  const pointsInBeStudy = Math.round(ptsMonth * (0.28 + input.avgClientIndices * 0.08));
  const pointsLaunchedMonth = Math.round(ptsMonth * Math.min(1.05, 100 / Math.max(85, beLoadPct)));
  const pointsToShip = Math.round(ptsMonth * (0.95 + (100 - projectedOtdPct) * 0.015));

  const statusOf = (pct: number): 'fluide' | 'tendu' | 'sature' =>
    pct >= 98 ? 'sature' : pct >= 82 ? 'tendu' : 'fluide';

  const nodeLoads: EnterpriseTwinNodeLoad[] = [
    {
      id: 'suppliers_cn',
      label: 'Fournisseurs Chinois (Appro ~2 j)',
      loadPct: chinaSupplyLoadPct,
      status: statusOf(chinaSupplyLoadPct),
      detail: `Appro Chine ${input.chinaSupplierLeadDays} j · YUDO Suzhou`,
    },
    {
      id: 'transport_cn',
      label: 'Transport Chine → Europe',
      loadPct: transportCnLoadPct,
      status: statusOf(transportCnLoadPct),
      detail: `${chinaTransitDays} j transit · ${transportCostPerSystemEur} €/sys`,
    },
    {
      id: 'suppliers_eu',
      label: 'Fournisseurs Européens (Appro 2–6 mois)',
      loadPct: europeSupplyLoadPct,
      status: statusOf(europeSupplyLoadPct),
      detail: `Délai FR/UE ${input.europeSupplierLeadMonths.toFixed(1)} mois (${europeTotalApproTransportDays} j)`,
    },
    {
      id: 'be',
      label: 'BE France & BE Chine (Tri + Études)',
      loadPct: beLoadPct,
      status: statusOf(beLoadPct),
      detail: `${input.beEngineersCount} Tech Pro · ${beHoursPerSystem} h/syst.`,
    },
    {
      id: 'client_loop',
      label: 'Boucle Mouliste / TIER 1 (Indices 0→C)',
      loadPct: Math.round(55 + input.avgClientIndices * 18),
      status: statusOf(Math.round(55 + input.avgClientIndices * 18)),
      detail: `${input.avgClientIndices.toFixed(1)} ind. moy. (+${clientWaitDays} j)`,
    },
    {
      id: 'suzhou',
      label: 'Montage Suzhou (Chine)',
      loadPct: suzhouLoadPct,
      status: statusOf(suzhouLoadPct),
      detail: `${suzhouPoints} pts/mois (${input.chinaSharePct}%)`,
    },
    {
      id: 'europe_shop',
      label: 'Pôle Lancement & Montage FR/PT',
      loadPct: europeAssemblyLoadPct,
      status: statusOf(europeAssemblyLoadPct),
      detail: `${europePoints} pts/mois · FNC ${fncRiskPct}%`,
    },
    {
      id: 'logistics',
      label: 'Flux Expé → Mouliste → TIER 1 Injection',
      loadPct: logisticsLoadPct,
      status: statusOf(logisticsLoadPct),
      detail: `Cycle pondéré ${avgEndToEndDays} j · OTD ${projectedOtdPct}%`,
    },
  ];

  const sortedBottlenecks = [...nodeLoads].sort((a, b) => b.loadPct - a.loadPct);
  const topBottleneck = sortedBottlenecks[0];

  const adviceMap: Record<EnterpriseTwinNodeLoad['id'], string> = {
    be: 'Ajouter 1 ressource BE Chine/FR ou réduire les allers-retours Indices client (< 1.2).',
    suppliers_cn: 'Maintenir le Stock Mini Suzhou pour exploiter l’appro locale Chine à 2 jours.',
    transport_cn: 'Arbitrer transport Mixte/Aérien sur les urgences ou grouper les envois maritimes hebdo.',
    suppliers_eu: 'Déclencher la Prénomenclature dès Ind A (≥ 85%) pour absorber les 2 à 6 mois d’appro Europe.',
    client_loop: 'Figer la plaque moule plus tôt (Envoi Plan plaque dès Ind 0) pour éviter le Stand By.',
    suzhou: 'Rééquilibrer une part de Fab Mixte vers l’atelier France / Portugal.',
    europe_shop: 'Basculer une partie des ensembles standards vers Montage Suzhou.',
    logistics: 'Sécuriser les créneaux de transit Chine → FR/IT/PT et l’intégration chez le mouliste.',
  };

  return {
    pointsCdeMonth: ptsMonth,
    pointsInBeStudy,
    pointsLaunchedMonth,
    pointsToShip,
    suzhouPoints,
    europePoints,
    beHoursPerSystem,
    beLoadPct,
    supplyChainLoadPct,
    suzhouLoadPct,
    europeAssemblyLoadPct,
    logisticsLoadPct,
    shortageRatePct,
    preBomGainDays,
    clientWaitDays,
    chinaTransitDays,
    chinaTotalApproTransportDays,
    europeTotalApproTransportDays,
    transportCostPerSystemEur,
    avgEndToEndDays,
    projectedOtdPct,
    fncRiskPct,
    bottleneckName: topBottleneck.label,
    bottleneckLoadPct: topBottleneck.loadPct,
    bottleneckAdvice: adviceMap[topBottleneck.id],
    nodeLoads,
  };
}

export interface FluxCustomTexts {
  headerTitle: string;
  headerSubtitle: string;
  simTitle: string;
  simSubtitle: string;
  isoTitle: string;
  isoSubtitle: string;
  topPhysicalArrow: string;
  bottomInfoArrow: string;
  bilateralLegend: string;
  cnSupplierTitle: string;
  cnSupplierSubtitle: string;
  cnTransportTitle: string;
  cnTransportImpactTag: string;
  euSupplierTitle: string;
  euSupplierSubtitle: string;
  euTransportTitle: string;
  euTransportSubtitle: string;
  centerTitle: string;
  moldmakerTitle: string;
  moldmakerSubtitle: string;
  tier1Title: string;
  tier1Subtitle: string;
  tier1Clients: string;
  arrowExpeLine1: string;
  arrowExpeLine2: string;
  arrowSavLine1: string;
  arrowSavLine2: string;
  section3Title: string;
  section4Title: string;
  section4Subtitle: string;
}

export const DEFAULT_FLUX_CUSTOM_TEXTS: FluxCustomTexts = {
  headerTitle:
    'Jumeau Numérique de l’Entreprise (Le Flux) : Supply Chain, Suivi BE & KPI Live',
  headerSubtitle:
    'Pilotez les 2 flux fournisseurs (Chine ~2 j + Transport CN→EU vs Europe 2–6 mois), l’ingénierie BE, la fabrication Suzhou/FR/PT, le Mouliste et l’Usine Plastique Injection TIER 1 (Équipementier Rang 1) avec export PowerPoint 5 diapositives.',
  simTitle:
    '1. Simulateur Jumeau Entreprise (Appros Chine / Europe, Transport & Charge)',
  simSubtitle:
    'Ajustez le mix fournisseurs Chine (2 j) vs Europe (2–6 mois), le mode de transport CN→EU, l’effectif BE et la capacité atelier pour visualiser l’impact sur les délais, les coûts transport et le goulot.',
  isoTitle:
    '2. Schéma Visuel Isométrique : Double Appro Chine (~2 j) / Europe (2–6 mois) · Transport · HotRunner · TIER 1 Usine Injection',
  isoSubtitle:
    'Visualisation dynamique des deux filières d’approvisionnement (Chine vs Europe), du poids décisif du transport, du cœur HotRunner, du Mouliste et de l’Usine d’Injection Plastique TIER 1 (Équipementier Rang 1).',
  topPhysicalArrow:
    'FLUX PHYSIQUES → (Fournisseurs Chine 2 j & Europe 2–6 mois · Transport Mer/Air/Route · Montage HotRunner · Mouliste · Usine Injection TIER 1)',
  bottomInfoArrow:
    '← FLUX D’INFORMATIONS (Commande TIER 1 / Mouliste · Tri Resp. BE · Boucles Indices · Prénomenclature · Achats Chine & Europe)',
  bilateralLegend:
    'Flux bilatéraux : Physique, Transport & Information (CEGID ↔ R-Project ↔ Fournisseurs CN/EU ↔ Mouliste / TIER 1)',
  cnSupplierTitle: 'Fournisseurs Chinois',
  cnSupplierSubtitle: 'YUDO Suzhou · Aciers/Composants CN',
  cnTransportTitle: 'Transport Chine → Europe',
  cnTransportImpactTag: 'Fort impact',
  euSupplierTitle: 'Fournisseurs Européens',
  euSupplierSubtitle: 'France / UE · Aciers 1.2312 · Traitements',
  euTransportTitle: 'Transport Route EU',
  euTransportSubtitle: 'Transit court 2–4 j (coût modéré)',
  centerTitle: 'ENTREPRISE · HotRunner',
  moldmakerTitle: 'Mouliste (Outilleur)',
  moldmakerSubtitle: 'France · Italie · Portugal',
  tier1Title: 'TIER 1 · Équipementier Rang 1',
  tier1Subtitle: 'Usine Plastique Injection → OEM',
  tier1Clients: 'OP Mobility · Forvia · Stellantis · Valeo',
  arrowExpeLine1: 'Expé CN→EU',
  arrowExpeLine2: '& Indices',
  arrowSavLine1: 'Moule &',
  arrowSavLine2: 'SAV Série',
  section3Title:
    '3. Cartographie Opérationnelle R-Project : Tri BE, Boucles de Validation & Routage Suzhou / Europe',
  section4Title:
    '4. Croisement Temps d’Étude BE × Complexité × Boucles de Validation × Délai Global',
  section4Subtitle:
    'Modèle quantitatif croisant charge ingénierie (Tech Pro / Vérificateur), allers-retours Indices client, Prénomenclature anticipée et route Suzhou / Europe.',
};




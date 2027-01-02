export interface Mission2SourcePdf {
  id: string;
  label: string;
  category: 'Synthèse' | 'Preuve 2022' | 'Schéma';
  url: string;
  note: string;
}

export const MISSION2_SOURCE_PDFS: Mission2SourcePdf[] = [
  {
    id: 'chaine-appro',
    label: '1-Chaine_appro_Runipsys.pdf',
    category: 'Schéma',
    url: '/assets/aistudio/1-Chaine_appro_Runipsys_418c4db3.pdf',
    note: '4 schémas isométriques : flux normal, rupture fournisseur fin 2021, choc Ukraine févr. 2022, chaîne reconfigurée mi-2022.',
  },
  {
    id: 'rapport-sc',
    label: '2-Rapport_Supply_Chain-VAE_UTT.pdf',
    category: 'Synthèse',
    url: '/assets/aistudio/2-Rapport_Supply_Chain-VAE_UTT_bdb220de.pdf',
    note: 'Dossier rédigé complet (6 pages) : contexte, enjeux, démarche GI, arbitrages, gains et recul.',
  },
  {
    id: 'diag-fournisseurs',
    label: 'diagramme_fournisseurs.pdf',
    category: 'Schéma',
    url: '/assets/aistudio/diagramme_fournisseurs_c22603b8.pdf',
    note: 'Schéma synthétique Avant / Après (fournisseur unique 40 % → multi-sourcing pilote quotidien).',
  },
  {
    id: 'ref-tableau',
    label: 'RefCritique2022-Tableau.pdf',
    category: 'Preuve 2022',
    url: '/assets/aistudio/RefCritique2022-Tableau_574f2948.pdf',
    note: 'Extraction réelle du suivi hors-ERP (16/03/2022) : Plaques, OMAL, FP Hydraulique, Electro Savoie, SISE, Aldiance + tableau de bord Cegid V10.',
  },
  {
    id: 'ref-plaques',
    label: 'RefCritique2022-Plaques.pdf',
    category: 'Preuve 2022',
    url: '/assets/aistudio/RefCritique2022-Plaques_f67b7f37.pdf',
    note: 'Suivi hebdomadaire des plaques acier 2311/2312 (CR Stamp, Lucchini, stock tampon de réserve).',
  },
  {
    id: 'ref-omal',
    label: 'RefCritique2022-Omal.pdf',
    category: 'Preuve 2022',
    url: '/assets/aistudio/RefCritique2022-Omal_94cbf80f.pdf',
    note: 'Suivi prévisionnel OMAL T0401308 / T0401307 (intercalaires LED, prénomenclature réserve).',
  },
  {
    id: 'ref-fphydro',
    label: 'RefCritique2022-FPHydro.pdf',
    category: 'Preuve 2022',
    url: '/assets/aistudio/RefCritique2022-FPHydro_4f72afb7.pdf',
    note: 'Suivi FP Hydraulique HYMD_HDE, HYMDHDE2 (substitution), HYB_RAMP, PO Self-Locking.',
  },
  {
    id: 'ref-fd',
    label: 'RefCritique2022-FD.pdf',
    category: 'Preuve 2022',
    url: '/assets/aistudio/RefCritique2022-FD_2831e2d9.pdf',
    note: 'Suivi FD_ETRF6 (Novares) avec alertes rouges/jaunes et courbe hebdomadaire.',
  },
  {
    id: 'synthese-8',
    label: 'Synthese_8-situations_VAE_UTT_Ottaviani.pdf',
    category: 'Synthèse',
    url: '/assets/aistudio/Synthese_8-situations_VAE_UTT_Ottaviani_33e8d59d.pdf',
    note: 'Livret de synthèse complet des 8 situations (pages 10–11 : Supply chain).',
  },
  {
    id: 'notes-missions',
    label: 'Notes_missions_mises_au_propre.pdf',
    category: 'Synthèse',
    url: '/assets/aistudio/Notes_missions_mises_au_propre_9c649400.pdf',
    note: 'Notes détaillées section 5.5 (Supply chain 2021–2025) et glossaire des méthodes GI.',
  },
];

export interface CriticalRefRow {
  id: string;
  supplier: string;
  reference: string;
  codeAbc: number;
  stock: string;
  stockWithResa: string;
  chinaQty: string;
  riskLevel: 'Critique' | 'Élevé' | 'Modéré';
  action: 'Dual source Chine' | 'Substitution / Dérogation' | 'Contrat sécurisé' | 'Relance sans délai' | 'Report / Suivi';
  statusNote: string;
  dispoWithoutChina?: number[]; // Mars -> Sept 2022 (7 mois)
  dispoWithChina?: number[];
}

export interface RiskMatrixItem {
  id: string;
  label: string;
  probability: number; // 1..4
  impact: number; // 1..4
  category: 'Contrat' | 'Mono-source' | 'Retard' | 'Substitution';
}

export interface Mission2MatrixRow {
  id: string;
  criterion: string;
  weight: number;
  waitWuhan: number;
  stockOnly: number;
  multiSourceDerog: number;
}

export interface Mission2GanttTask {
  id: string;
  label: string;
  owner: string;
  start: number; // 0..6 (Fin 21, T1 22, T2 22, Mi-22, 2023, 2024, Jan 25)
  span: number;
  stream: 'Diagnostic' | 'Substitution' | 'Contrats' | 'Pérennisation';
}

export interface Mission2IshikawaBranch {
  id: string;
  label: string;
  position: 'top' | 'bottom';
  causes: string[];
}

export interface Mission2SupplyChainState {
  meta: {
    eyebrow: string;
    footer: string;
    period: string;
    authorRole: string;
  };
  mission: {
    title: string;
    badgeDesc: string;
    table: Array<{ rubrique: string; contenu: string }>;
    org: {
      top: string;
      pilotTitle: string;
      pilotBody: string;
      actors: Array<{ title: string; subtitle: string; detail: string }>;
    };
    gantt: Mission2GanttTask[];
    bannerNote: string;
  };
  analyser: {
    title: string;
    badgeDesc: string;
    kpi1Title: string;
    kpi1Value: string;
    kpi1Sub: string;
    kpi2Title: string;
    kpi2Value: string;
    kpi2Sub: string;
    kpi3Title: string;
    kpi3Value: string;
    kpi3Sub: string;
    rigorNote: string;
    ishikawaEffect: string;
    ishikawaSub: string;
    ishikawaBranches: Mission2IshikawaBranch[];
    fiveWhys: Array<{ code: string; q: string; a: string }>;
  };
  decider: {
    title: string;
    badgeDesc: string;
    arbitrages: Array<{
      element: string;
      decision: string;
      tone: 'keep' | 'sub' | 'defer' | 'dual';
      raison: string;
    }>;
    riskMatrix: RiskMatrixItem[];
    matrix: Mission2MatrixRow[];
    matrixNote: string;
  };
  miseEnOeuvre: {
    title: string;
    badgeDesc: string;
    qqoqccp: Array<{ q: string; a: string }>;
    ritualTitle: string;
    ritualSteps: string[];
    gantt: Mission2GanttTask[];
  };
  outils: {
    title: string;
    badgeDesc: string;
    chainStates: Array<{
      step: string;
      title: string;
      period: string;
      summary: string;
      tone: 'normal' | 'alert' | 'double' | 'recovered';
      metrics: string;
    }>;
    eightD: Array<{ code: string; title: string; content: string; highlight?: boolean }>;
  };
  resultats: {
    title: string;
    badgeDesc: string;
    rows: Array<{ indicator: string; before: string; after: string; proof: string; highlight?: boolean }>;
    fieldNote: string;
    pendingNote: string;
  };
  recul: {
    title: string;
    badgeDesc: string;
    successes: string;
    limits: string;
    today: string;
    quote: string;
    academicNotions: string;
    terrainAction: string;
    todayUpgrade: string;
  };
  competences: {
    title: string;
    badgeDesc: string;
    blocks: Array<{
      code: string;
      label: string;
      level: 'Dominant' | 'Présent';
      action: string;
      proof: string;
    }>;
  };
  criticalRefs: CriticalRefRow[];
  sixCriteria: {
    problematique: string;
    responsabilite: string;
    demarche: string;
    competences: string;
    resultats: string;
    recul: string;
  };
}

export const MISSION2_STORAGE_KEY = 'hotrunner_mission2_supply_chain_v1';

export const MISSION2_TIMELINE_LABELS = [
  'Fin 21',
  'T1 22',
  'T2 22',
  'Mi-22',
  '2023',
  '2024',
  'Jan. 25',
];

export const DEFAULT_MISSION2_STATE: Mission2SupplyChainState = {
  meta: {
    eyebrow: 'MISSION 2 · Sécurisation flux appro · FIN 2021 → 2022 (→ JANV. 2025)',
    footer: 'Alberto Ottaviani · VAE Ingénieur Génie Industriel 2026-27 · UTT · RNCP37743 · Version Light Mission 2 (8 slides)',
    period: 'Fin 2021 – Mi-2022 (pérennisation 2025)',
    authorRole: 'Chef de projets produit → Resp. standardisation → Resp. achats-logistique',
  },
  mission: {
    title: 'Sécuriser la chaîne d’approvisionnement après la rupture du fournisseur unique',
    badgeDesc: 'Contexte, double choc (40 % + Ukraine), objectif, gouvernance vacante & mon rôle',
    table: [
      {
        rubrique: 'Contexte',
        contenu:
          'Post-rachat par Yudo (2020), transfert progressif vers la Chine. Fin 2021, notre fournisseur historique coupe brutalement 40 % des composants critiques ; en févr. 2022, la guerre en Ukraine déclenche une pénurie et une flambée des aciers.',
      },
      {
        rubrique: 'Urgence / Double choc',
        contenu:
          'Délai de réactivité de 2 semaines sur les pièces bloquées + échéance simultanée du contrat stratégique plaques d’acier 2311/2312 (100 plaques/an · 7 000 €/u = 2,1 M€ sur 3 ans).',
      },
      {
        rubrique: 'Gouvernance vacante',
        contenu:
          'Directeur supply chain absent + Responsable achats en arrêt longue durée (2 ans avant départ) : il ne reste qu’un technicien achats fraîchement recruté.',
      },
      {
        rubrique: 'Objectif',
        contenu:
          'Garantir la continuité d’activité (Business Continuity) : 0 rupture majeure sur les produits stratégiques, 0 client majeur perdu et sécurisation du contrat plaques.',
      },
      {
        rubrique: 'Contraintes',
        contenu:
          'Pénurie mondiale, livraisons fournisseurs « sans délai », ERP Cegid V10 peu adapté au suivi rupture quotidien (besoin d’un pilotage hors-ERP alimenté en temps réel).',
      },
      {
        rubrique: 'Mon rôle',
        contenu:
          'Reprendre en autonomie le pilotage supply chain : cartographie risques, tri ABC/Pareto, dérogations techniques / substitutions mondiales, encadrement du technicien achats et binôme DG sur le contrat plaques.',
      },
    ],
    org: {
      top: 'Direction générale Runipsys Europe · Contrat plaques (2,1 M€ / 3 ans) en binôme',
      pilotTitle: 'Moi · Alberto Ottaviani',
      pilotBody: 'Pilote continuité Supply Chain\nCartographie · ABC · Dérogations\nArbitrages coût–délai–faisabilité',
      actors: [
        {
          title: 'Technicien achats',
          subtitle: 'Junior · récemment recruté',
          detail: 'Relances, suivi cdes, sourcing mondial encadré',
        },
        {
          title: 'Commerce & ADV',
          subtitle: 'Priorités clients',
          detail: 'Arbitrage quotidien carnet de cdes & urgences',
        },
        {
          title: 'BE / Prod. / Montage',
          subtitle: 'Référentiel technique',
          detail: 'Validation tolérances, équivalences & dérogations',
        },
        {
          title: 'Sources Europe & Chine',
          subtitle: 'Dual sourcing',
          detail: 'OMAL, FP Hydro, Lucchini + usines groupe Chine',
        },
      ],
    },
    gantt: [
      { id: 'g1', label: 'Diagnostic & cartographie risques', owner: 'Alberto', start: 0, span: 1.4, stream: 'Diagnostic' },
      { id: 'g2', label: 'Suivi hors-ERP (RefCritique2022)', owner: 'Alberto + achats', start: 0.8, span: 2.3, stream: 'Diagnostic' },
      { id: 'g3', label: 'Dérogations & équivalences (ex. HYMDHDE2)', owner: 'Alberto + BE', start: 1, span: 2.5, stream: 'Substitution' },
      { id: 'g4', label: 'Choc Ukraine févr. 22 & sécurisation aciers', owner: 'DG + Alberto', start: 1.3, span: 2.2, stream: 'Contrats' },
      { id: 'g5', label: 'Dual source Europe + Usines Chine', owner: 'Alberto + Chine', start: 1.8, span: 2.8, stream: 'Substitution' },
      { id: 'g6', label: 'Stabilisation flux & conseil contrats 1 M€', owner: 'Alberto', start: 3, span: 2.5, stream: 'Pérennisation' },
      { id: 'g7', label: 'A3 / ISO 9001 & Resp. Achats-Log. (2,4 M€)', owner: 'Alberto (délég. 5 k€)', start: 5, span: 2, stream: 'Pérennisation' },
    ],
    bannerNote: 'Double choc documenté : arrêt fournisseur (fin 2021) + guerre en Ukraine (févr. 2022) · Périmètre achats 2,4 M€ en 2025 (50 % du CA).',
  },
  analyser: {
    title: 'Analyser le double choc, la criticité ABC/Pareto & les causes racines',
    badgeDesc: 'Faits chiffrés (extraction 16/03/2022), Ishikawa 5M, Pareto des réf. critiques & 5 Pourquoi',
    kpi1Title: '1 · EXPOSITION CRITIQUE',
    kpi1Value: '40 % des composants critiques',
    kpi1Sub: 'Délai court 2 sem. · 14 réf. suivies hors-ERP',
    kpi2Title: '2 · DOUBLE CHOC EXTERNE',
    kpi2Value: 'Fin 2021 + Févr. 2022',
    kpi2Sub: 'Rupture Wuhan + choc Ukraine / flambée aciers',
    kpi3Title: '3 · CONTRAT & GOUVERNANCE',
    kpi3Value: '2,1 M€ / 3 ans (plaques)',
    kpi3Sub: 'Dir. SC absent + Resp. achats arrêt → vacance',
    rigorNote: 'Rigueur GI : l’analyse isole les causes de vulnérabilité (single sourcing, vacance, double choc) ; les dérogations et le dual sourcing relèvent de l’étape DÉCIDER.',
    ishikawaEffect: 'Rupture 40 % flux critiques',
    ishikawaSub: 'Contraintes 2 sem. · 2,1 M€ plaques',
    ishikawaBranches: [
      {
        id: 'milieu',
        label: 'MILIEU (Marché)',
        position: 'top',
        causes: [
          'Pénurie mondiale post-Covid',
          'Guerre Ukraine févr. 2022 (aciers)',
          'Flambée prix & délais étirés',
        ],
      },
      {
        id: 'matiere',
        label: 'MATIÈRE / PRODUIT',
        position: 'top',
        causes: [
          'Single sourcing (40 % réf. critiques)',
          'Plaques 2311/2312 : fin de contrat',
          'Cdes « PAS DE DÉLAI » (Electro Savoie, SISE)',
        ],
      },
      {
        id: 'methode',
        label: 'MÉTHODE / FLUX',
        position: 'top',
        causes: [
          'Pas de double source préventive',
          '0 stock de sécurité formel (σD, σL)',
          'Pas de suivi rupture quotidien ERP',
        ],
      },
      {
        id: 'mo',
        label: 'MAIN-D’ŒUVRE / ORGA',
        position: 'bottom',
        causes: [
          'Directeur supply chain absent',
          'Responsable achats en arrêt (2 ans)',
          '1 seul acheteur junior récemment recruté',
        ],
      },
      {
        id: 'moyens',
        label: 'MOYENS / OUTILS',
        position: 'bottom',
        causes: [
          'Dépendance filiale Wuhan (40 %)',
          'Cegid V10 : manque vue rupture hebdo',
          'Cloisonnement historique BE ↔ Achats',
        ],
      },
    ],
    fiveWhys: [
      { code: 'P1', q: 'Pourquoi risque d’arrêt ligne ?', a: '40 % des composants critiques sont stoppés à 2 semaines.' },
      { code: 'P2', q: 'Pourquoi un tel impact immédiat ?', a: 'Fournisseur unique (Wuhan) + pénurie Ukraine sur les aciers.' },
      { code: 'P3', q: 'Pourquoi pas de secours immédiat ?', a: 'Pas de dual source qualifiée ni de stock sécurité dimensionné.' },
      { code: 'P4', q: 'Pourquoi impossible de substituer vite ?', a: 'Cloisonnement BE / Achats & absence de référentiel d’équivalences.' },
      { code: 'P5', q: 'Cause racine systémique', a: 'Dépendance single-source sans maîtrise des risques ni gouvernance transversale BE–Achats.' },
    ],
  },
  decider: {
    title: 'Décider : matrice des risques (P × I), arbitrages & dérogations techniques',
    badgeDesc: 'Séparer l’urgence du structurel et débloquer le sourcing grâce à la double casquette BE / Achats',
    arbitrages: [
      {
        element: 'Plaques acier 2311/2312',
        decision: 'Sécuriser contrat 2,1 M€ / 3 ans + Lucchini',
        tone: 'keep',
        raison: '100 plaques/an (7 000 €/u) ; stock réserve CR Stamp & +3 plaques 14/04.',
      },
      {
        element: 'OMAL T0401308 / T0401307',
        decision: 'Dual source Chine (500+275 / 440) + cdes 800 p.',
        tone: 'dual',
        raison: 'Sans Chine, T0401308 passe à −623 pcs en juin ; 1 000 moulés sous 12 sem.',
      },
      {
        element: 'FP Hydro HYMD_HDE',
        decision: 'Substitution / dérogation HYMDHDE2 (Chine)',
        tone: 'sub',
        raison: 'Sans équivalent, déficit −799 pcs en sept. ; avec HYMDHDE2 : +1 150 pcs.',
      },
      {
        element: 'FP Hydro HYMD_HDN / HYB_RAMP',
        decision: 'Alerte PO Self-Locking + livraisons échelonnées',
        tone: 'keep',
        raison: 'Séquencement 50/56 p. pour absorber les pics (−47 en juin ramené à 0).',
      },
      {
        element: 'Electro Savoie M0331620/21 & SISE',
        decision: 'Relances quotidiennes « PAS DE DÉLAI »',
        tone: 'keep',
        raison: 'M0331620 à 0 stock (−5 résa) ; sécurisation 20 + 100 p. et 80 p. SISE.',
      },
      {
        element: 'Aldiance RAPA 06-60 / 06-45',
        decision: 'Report cde 2 000 p. (avr. → juin) + stock Chine 400',
        tone: 'defer',
        raison: 'Dispo positive jusque fin juillet (+70) ; suivi −130 août / −330 sept.',
      },
    ],
    riskMatrix: [
      { id: 'r1', label: 'Plaques 2311/2312', probability: 4, impact: 4, category: 'Contrat' },
      { id: 'r2', label: 'OMAL T0401308', probability: 4, impact: 4, category: 'Mono-source' },
      { id: 'r3', label: 'FP HYMD_HDE', probability: 4, impact: 3, category: 'Substitution' },
      { id: 'r4', label: 'Electro Savoie', probability: 3, impact: 3, category: 'Retard' },
      { id: 'r5', label: 'RAPA 06-45/60', probability: 3, impact: 2, category: 'Retard' },
      { id: 'r6', label: 'FP HYB_RAMP', probability: 3, impact: 3, category: 'Mono-source' },
      { id: 'r7', label: 'SISE M0332410', probability: 2, impact: 2, category: 'Retard' },
      { id: 'r8', label: 'OMAL T0401924', probability: 2, impact: 2, category: 'Mono-source' },
    ],
    matrix: [
      { id: 'm1', criterion: 'Continuité production (0 rupture)', weight: 35, waitWuhan: 1, stockOnly: 3, multiSourceDerog: 5 },
      { id: 'm2', criterion: 'Maîtrise délai (< 2 sem. critique)', weight: 25, waitWuhan: 1, stockOnly: 2, multiSourceDerog: 4 },
      { id: 'm3', criterion: 'Maîtrise coût & trésorerie', weight: 20, waitWuhan: 4, stockOnly: 1, multiSourceDerog: 4 },
      { id: 'm4', criterion: 'Conformité technique & qualité', weight: 20, waitWuhan: 4, stockOnly: 5, multiSourceDerog: 5 },
    ],
    matrixNote: 'Scores /5 modifiables. La stratégie Multi-sourcing + Dérogations techniques obtient 4,55/5 (vs 2,75 stock seul et 2,20 attente).',
  },
  miseEnOeuvre: {
    title: 'Mise en œuvre : plan d’actions, QQOQCCP & boucle PDCA quotidienne',
    badgeDesc: 'Pilotage court terme (hors-ERP Cegid V10) et sécurisation structurelle (2022 → 2025)',
    qqoqccp: [
      { q: 'Quoi ?', a: 'Sécuriser 40 % de composants critiques (14 réf. ABC suivies), dérogations équivalences et contrat plaques 2,1 M€.' },
      { q: 'Qui ?', a: 'Alberto (pilote autonome), technicien achats junior, DG (plaques), BE, Production, Commerce, usines Yudo Chine.' },
      { q: 'Où ?', a: 'Runipsys Europe (Méry, Savoie) · Fournisseurs Europe (Lucchini, OMAL, FP Hydro, Electro Savoie) · Chine (Wuhan / Suzhou).' },
      { q: 'Quand ?', a: 'Crise aiguë fin 2021 → mi-2022 (choc Ukraine févr. 2022) · Conseil continu 2022–2024 · Resp. Achats-Logistique janv. 2025.' },
      { q: 'Comment ?', a: 'Extraction auto Cegid V10 (màj 20 min) → tableau Excel RefCritique2022 → rituel quotidien PDCA + dérogations BE.' },
      { q: 'Combien / Pourquoi ?', a: 'Accepter ponctuellement un surcoût unitaire ou transport express pour éviter pénalités et perte de clients clés (2,4 M€ périmètre 2025).' },
    ],
    ritualTitle: 'Boucle PDCA quotidienne (pilotage visuel hors-ERP)',
    ritualSteps: [
      'PLAN · Extraction auto Cegid V10 (commandes 1 490 pts lancés / 1 785 à expédier) croisée avec les stocks.',
      'DO · Relances fournisseurs, validation de dérogations (ex. HYMDHDE2), bascule flux Chine/Europe.',
      'CHECK · Codes couleur sur RefCritique2022 (Vert = arrivée, Jaune = cde passée, Violet = Chine standby, Rouge = solde négatif / retard).',
      'ACT · Arbitrage quotidien Achats–Prod.–Commerce : prioriser les commandes clients critiques au cas par cas.',
    ],
    gantt: [
      { id: 'g1', label: 'Diagnostic & cartographie risques', owner: 'Alberto', start: 0, span: 1.4, stream: 'Diagnostic' },
      { id: 'g2', label: 'Suivi hors-ERP (RefCritique2022)', owner: 'Alberto + achats', start: 0.8, span: 2.3, stream: 'Diagnostic' },
      { id: 'g3', label: 'Dérogations & équivalences (ex. HYMDHDE2)', owner: 'Alberto + BE', start: 1, span: 2.5, stream: 'Substitution' },
      { id: 'g4', label: 'Choc Ukraine févr. 22 & sécurisation aciers', owner: 'DG + Alberto', start: 1.3, span: 2.2, stream: 'Contrats' },
      { id: 'g5', label: 'Dual source Europe + Usines Chine', owner: 'Alberto + Chine', start: 1.8, span: 2.8, stream: 'Substitution' },
      { id: 'g6', label: 'Stabilisation flux & conseil contrats 1 M€', owner: 'Alberto', start: 3, span: 2.5, stream: 'Pérennisation' },
      { id: 'g7', label: 'A3 / ISO 9001 & Resp. Achats-Log. (2,4 M€)', owner: 'Alberto (délég. 5 k€)', start: 5, span: 2, stream: 'Pérennisation' },
    ],
  },
  outils: {
    title: 'Chaîne reconfigurée (4 temps) & démarche 8D de gestion de crise',
    badgeDesc: 'Synthèse des 4 visuels 1-Chaine_appro_Runipsys.pdf & pilotage structuré D0 → D8',
    chainStates: [
      {
        step: '1',
        title: 'Flux normal',
        period: 'Jusqu’à fin 2021',
        summary: 'Matières premières → Fournisseurs → Runipsys Europe → Distribution → Mouliste → Clients / Tier 1.',
        tone: 'normal',
        metrics: 'Coûts maîtrisés · Délais tenus · Appro assuré',
      },
      {
        step: '2',
        title: 'Rupture fournisseur',
        period: 'Fin 2021',
        summary: 'Le principal fournisseur cesse ses livraisons après le rachat : 40 % des composants critiques manquent.',
        tone: 'alert',
        metrics: 'Livraisons stoppées · Délai 2 sem. · Clients en jeu',
      },
      {
        step: '3',
        title: 'Choc Ukraine',
        period: 'Février 2022',
        summary: 'Second choc qui s’ajoute au premier : pénurie mondiale de métaux et flambée des prix sur l’acier.',
        tone: 'double',
        metrics: '2 verrous simultanés · Surcoûts à arbitrer',
      },
      {
        step: '4',
        title: 'Chaîne reconfigurée',
        period: 'Dès mi-2022',
        summary: 'Nouveaux fournisseurs qualifiés (dérogations) + Usines du groupe (Chine) en second flux sécurisé.',
        tone: 'recovered',
        metrics: 'Multi-sources · 0 rupture majeure · Taux de service tenu',
      },
    ],
    eightD: [
      { code: 'D0', title: 'Urgence', content: 'Coupure 40 % flux critiques fin 2021 + fin contrat plaques (2,1 M€).' },
      { code: 'D1', title: 'Équipe', content: 'Alberto (pilote), acheteur junior, DG, BE, Production, Commerce, Chine.' },
      { code: 'D2', title: 'Problème', content: 'Rupture annoncée à 2 sem. + choc Ukraine + vacance direction achats.' },
      { code: 'D3', title: 'Contention', content: 'Tableau hors-ERP quotidien (16/03/22), réservations stocks & report RAPA.' },
      { code: 'D4', title: 'Causes racines', content: 'Single sourcing 40 %, absence dual source & cloisonnement BE–Achats.', highlight: true },
      { code: 'D5', title: 'Actions perm.', content: 'Substitutions/dérogations (HYMDHDE2), dual source Chine + EU, Lucchini.' },
      { code: 'D6', title: 'Validation', content: 'Flux stabilisés mi-2022, 0 rupture majeure, 0 client stratégique perdu.' },
      { code: 'D7', title: 'Prévention', content: 'Plans A3 ISO 9001 (tous 1–2 mois), SWOT, KPI retards & manquants.', highlight: true },
      { code: 'D8', title: 'Reconnaissance', content: 'Nomination Resp. Achats-Logistique (janv. 2025, délégation < 5 k€).' },
    ],
  },
  resultats: {
    title: 'Résultats mesurables, impact dual sourcing & évolution 2021 → 2025',
    badgeDesc: 'Preuves chiffrées du tableau RefCritique2022-Tableau et trajectoire du périmètre achats',
    rows: [
      { indicator: 'Ruptures majeures (prod. stratégiques)', before: '40 % flux coupés', after: '0 rupture majeure', proof: 'RefCritique2022 & bilans', highlight: true },
      { indicator: 'Clients majeurs perdus (2021–2022)', before: 'Risque pénalités', after: '0 client perdu', proof: 'Suivi commercial / OTD' },
      { indicator: 'Contrat plaques acier (2311/2312)', before: 'À échéance', after: '2,1 M€ / 3 ans sécurisé', proof: 'Contrat Lucchini / CR Stamp', highlight: true },
      { indicator: 'Substitution FP HYMD_HDE → HDE2', before: '−799 pcs (sept. 22)', after: '+1 150 pcs dispo (Chine)', proof: 'RefCritique2022-FPHydro' },
      { indicator: 'Périmètre achats-logistique piloté', before: '≤ 1 M€ (~10 % CA)', after: '2,4 M€ en 2025 (50 % CA)', proof: 'Organigramme & budget 2025' },
      { indicator: 'Statut & délégation de signature', before: 'Soutien informel BE', after: 'Resp. Achats-Log. (< 5 000 €)', proof: 'Fiche poste janv. 2025' },
    ],
    fieldNote: 'Activité maintenue en mars 2022 : 292 → 301 pts en étude, 1 205 → 1 490 pts lancés, 254 → 336 pts expédiés, 1 785 pts à expédier (màj auto Cegid V10).',
    pendingNote: 'À compléter pour le jury (si retrouvé) : taux de service OTD exact avant/après 2021–2022 (en %) et montant des surcoûts unitaires évitant les pénalités.',
  },
  recul: {
    title: 'Prise de recul, limites assumées & ce que je ferais aujourd’hui',
    badgeDesc: 'Formaliser une démarche empirique d’urgence en méthode d’ingénieur GI',
    successes:
      '0 rupture majeure sur produits stratégiques malgré un double choc (fournisseur 40 % + Ukraine) et une gouvernance vacante. Le verrou technique BE–Achats levé via les dérogations et l’appui des usines du groupe a permis de tenir le service et de sécuriser 2,1 M€ / 3 ans de plaques.',
    limits:
      'Démarche approchée pilotée dans l’urgence via Excel hors-ERP : absence de stock de sécurité calculé statistiquement (σD, σL), pas de carte de contrôle formalisée sur le taux de service (OTD), et chiffrage incomplet des surcoûts d’achat / transport express.',
    today:
      'Dimensionner formellement le stock de sécurité par la variabilité de demande et délai ; automatiser les seuils de réapprovisionnement dans l’ERP ; généraliser la double source préventive (matrice Kraljic) et suivre OTD / retards sur carte de contrôle en revue A3 ISO 9001.',
    quote:
      '« La résilience d’une chaîne industrielle tient autant à la flexibilité du référentiel technique (capacité à substituer sans dégrader la fonction) qu’au stock. »',
    academicNotions: 'Modélisation des flux · Gestion des stocks · Méthode exacte vs approchée',
    terrainAction:
      'Face à l’arrêt sous 2 semaines, méthode approchée structurée : matrice P × I, tri ABC croisé carnet de commandes, tableau visuel hors-ERP et arbitrages quotidiens.',
    todayUpgrade:
      'Formule formelle SS = z · √(L·σ_D² + D²·σ_L²), automatisation des fiches articles ERP, suivi OTD sur carte de contrôle et audit annuel des risques fournisseurs (Kraljic).',
  },
  competences: {
    title: 'Compétences mobilisées — Référentiel UTT RNCP37743',
    badgeDesc: 'Alignement exact sur la synthèse des 8 situations (dominants : B, C, X · présents : A, D, T)',
    blocks: [
      { code: 'A', label: 'Concevoir', level: 'Présent', action: 'Reconfiguration du réseau Europe–Chine–France & dérogations techniques / substitutions (ex. HYMDHDE2).', proof: '1-Chaine_appro_Runipsys, FPHydro' },
      { code: 'B', label: 'Planifier', level: 'Dominant', action: 'Priorisation ABC/Pareto croisée avec le carnet de commandes, séquencement des livraisons & stock réserve plaques.', proof: 'RefCritique2022-Tableau, Plaques' },
      { code: 'C', label: 'Décider (opér.)', level: 'Dominant', action: 'Matrice probabilité × impact, suivi quotidien PDCA, arbitrages coût–délai–faisabilité au cas par cas.', proof: 'Dashboard Cegid V10, comptes rendus' },
      { code: 'D', label: 'Conduire le chgt.', level: 'Présent', action: 'Refonte procédures achats/logistique, plans A3 / SWOT ISO 9001, transition usine → assemblage multisite.', proof: 'Revues A3 2025, procédures' },
      { code: 'X', label: 'Mener un projet', level: 'Dominant', action: 'Reprise autonome sans direction achats, encadrement acheteur junior, contrat plaques 2,1 M€ / 3 ans (délég. 5 k€).', proof: 'Organigramme 2025, contrat plaques' },
      { code: 'T', label: 'Transversal', level: 'Présent', action: 'Sourcing international (Europe / Chine), coordination BE–Prod–Commerce–DG en situation de crise aiguë.', proof: 'Courriels qualification, 2-Rapport SC' },
    ],
  },
  criticalRefs: [
    {
      id: 'cr1',
      supplier: 'Plaques (Lucchini)',
      reference: '2311/2312',
      codeAbc: 100,
      stock: '11',
      stockWithResa: 'conso 7/m',
      chinaQty: '—',
      riskLevel: 'Critique',
      action: 'Contrat sécurisé',
      statusNote: 'Cde à 2 mois · +3 plaques 14/04 Lucchini · contrat 2,1 M€/3 ans (100/an à 7 000 €).',
      dispoWithoutChina: [1, 11, 9, 10, 3, -2, -2],
    },
    {
      id: 'cr2',
      supplier: 'OMAL',
      reference: 'T0401308',
      codeAbc: 194,
      stock: '162',
      stockWithResa: '-601',
      chinaQty: '500 + 275',
      riskLevel: 'Critique',
      action: 'Dual source Chine',
      statusNote: '15/05 800 p. · 03/08 800 p. · 1 000 moulés sous 12 sem. Sans Chine : −623 pcs en juin.',
      dispoWithoutChina: [104, -21, -158, -623, -203, -265, 481],
      dispoWithChina: [104, 183, 300, 177, 597, 535, 1281],
    },
    {
      id: 'cr3',
      supplier: 'OMAL',
      reference: 'T0401307',
      codeAbc: 235,
      stock: '606',
      stockWithResa: '244',
      chinaQty: '440',
      riskLevel: 'Modéré',
      action: 'Dual source Chine',
      statusNote: '15/06/2022 800 p. LED · flux sécurisé avec apport Chine.',
      dispoWithoutChina: [340, 305, 255, 1005, 955, 893, 839],
    },
    {
      id: 'cr4',
      supplier: 'OMAL',
      reference: 'T0401924',
      codeAbc: 36,
      stock: '166',
      stockWithResa: '73',
      chinaQty: '—',
      riskLevel: 'Modéré',
      action: 'Report / Suivi',
      statusNote: '07/07/2022 250 p. · tension passagère juin (−5) résolue par livraison juillet.',
      dispoWithoutChina: [73, 73, 31, -5, 209, 173, 137],
    },
    {
      id: 'cr5',
      supplier: 'FP HYDRAULIQUE',
      reference: 'HYMD_HDE',
      codeAbc: 209,
      stock: '182',
      stockWithResa: '-211',
      chinaQty: '200',
      riskLevel: 'Critique',
      action: 'Substitution / Dérogation',
      statusNote: 'Sans substitution : −799 pcs en sept. Cdes 150 p. (28/03), 300 p. (11/04), 200 p. (03/06).',
      dispoWithoutChina: [237, -138, -158, -623, -683, -745, -799],
      dispoWithChina: [237, 200, 400, 750, 950, 1150, 1150],
    },
    {
      id: 'cr6',
      supplier: 'FP HYDRAULIQUE',
      reference: 'HYMDHDE2 (Éq.)',
      codeAbc: 209,
      stock: '0',
      stockWithResa: '0',
      chinaQty: '200+200+350',
      riskLevel: 'Modéré',
      action: 'Substitution / Dérogation',
      statusNote: 'Équivalent / dérogation qualifié : monte à +1 150 pcs disponibles en septembre 2022.',
    },
    {
      id: 'cr7',
      supplier: 'FP HYDRAULIQUE',
      reference: 'HYMD_HDN',
      codeAbc: 8,
      stock: '29',
      stockWithResa: '-35',
      chinaQty: '—',
      riskLevel: 'Élevé',
      action: 'Relance sans délai',
      statusNote: 'Warning: PO Self-Locking · cde 11/05/2022 20 p. · trou −15 en août résorbé sept.',
    },
    {
      id: 'cr8',
      supplier: 'FP HYDRAULIQUE',
      reference: 'HYB_RAMP',
      codeAbc: 31,
      stock: '25',
      stockWithResa: '-31',
      chinaQty: '—',
      riskLevel: 'Élevé',
      action: 'Report / Suivi',
      statusNote: 'Séquencement 56 p. (30/03), 50 p. (02/05), 50 p. (17/05), 50 p. (01/06) · −47 en juin.',
    },
    {
      id: 'cr9',
      supplier: 'FP HYDRAULIQUE',
      reference: 'FD_ETRF6',
      codeAbc: 37,
      stock: '176',
      stockWithResa: '-12',
      chinaQty: '152',
      riskLevel: 'Élevé',
      action: 'Dual source Chine',
      statusNote: 'Client Novares · creux −26 en mai absorbé grâce à l’apport Chine (152 p.).',
    },
    {
      id: 'cr10',
      supplier: 'ELECTRO SAVOIE',
      reference: 'M0331620',
      codeAbc: 22,
      stock: '0',
      stockWithResa: '-5',
      chinaQty: '—',
      riskLevel: 'Critique',
      action: 'Relance sans délai',
      statusNote: 'Cde 20 p. (07/02) PAS DE DÉLAI · Cde 100 p. (21/03) PAS DE DÉLAI.',
    },
    {
      id: 'cr11',
      supplier: 'ELECTRO SAVOIE',
      reference: 'M0331621',
      codeAbc: 18,
      stock: '23',
      stockWithResa: '8',
      chinaQty: '—',
      riskLevel: 'Élevé',
      action: 'Relance sans délai',
      statusNote: 'Cde 80 p. (21/03/2022) PAS DE DÉLAI.',
    },
    {
      id: 'cr12',
      supplier: 'SISE',
      reference: 'M0332410',
      codeAbc: 20,
      stock: '40',
      stockWithResa: '—',
      chinaQty: '—',
      riskLevel: 'Élevé',
      action: 'Relance sans délai',
      statusNote: 'Réf. 0933 024 2601 · Cde 80 p. (21/03/2022) PAS DE DÉLAI.',
    },
    {
      id: 'cr13',
      supplier: 'ALDIANCE',
      reference: 'RAPA 06-60 / 06-45',
      codeAbc: 100,
      stock: '0',
      stockWithResa: '+RAPA 06-60',
      chinaQty: '400',
      riskLevel: 'Élevé',
      action: 'Report / Suivi',
      statusNote: 'Cde 2 000 p. repoussée avr. → juin (22/03/2022). Stock +400 Chine couvre jusque juillet.',
      dispoWithoutChina: [870, 870, 670, 470, 270, 70, -130],
    },
  ],
  sixCriteria: {
    problematique: 'Perte brutale de 40 % des composants critiques fin 2021 + choc Ukraine (févr. 2022) + fin contrat plaques (2,1 M€) avec gouvernance achats vacante.',
    responsabilite: 'Reprise autonome du pilotage supply chain (sans direction achats), encadrement du technicien junior, délégation < 5 k€ en janv. 2025.',
    demarche: 'Cartographie risques (P × I), priorisation ABC/Pareto croisée carnet de commandes, substitutions techniques BE, boucle PDCA quotidienne hors-ERP.',
    competences: 'Blocs B, C, X dominants (A, D, T présents) : modélisation flux, gestion de crise, dérogations techniques, négociation et management transversal.',
    resultats: '0 rupture majeure, 0 client stratégique perdu, contrat plaques 2,1 M€ / 3 ans sécurisé, périmètre achats-log. porté à 2,4 M€ (50 % CA 2025).',
    recul: 'Limites empiriques assumées (suivi Excel, pas de σD/σL ni carte de contrôle OTD). La résilience tient à la flexibilité du référentiel technique autant qu’au stock.',
  },
};

export function loadMission2State(): Mission2SupplyChainState {
  try {
    const raw = window.localStorage.getItem(MISSION2_STORAGE_KEY);
    if (!raw) return DEFAULT_MISSION2_STATE;
    const parsed = JSON.parse(raw) as Partial<Mission2SupplyChainState>;
    return {
      ...DEFAULT_MISSION2_STATE,
      ...parsed,
      meta: { ...DEFAULT_MISSION2_STATE.meta, ...(parsed.meta ?? {}) },
      mission: { ...DEFAULT_MISSION2_STATE.mission, ...(parsed.mission ?? {}) },
      analyser: { ...DEFAULT_MISSION2_STATE.analyser, ...(parsed.analyser ?? {}) },
      decider: { ...DEFAULT_MISSION2_STATE.decider, ...(parsed.decider ?? {}) },
      miseEnOeuvre: { ...DEFAULT_MISSION2_STATE.miseEnOeuvre, ...(parsed.miseEnOeuvre ?? {}) },
      outils: { ...DEFAULT_MISSION2_STATE.outils, ...(parsed.outils ?? {}) },
      resultats: { ...DEFAULT_MISSION2_STATE.resultats, ...(parsed.resultats ?? {}) },
      recul: { ...DEFAULT_MISSION2_STATE.recul, ...(parsed.recul ?? {}) },
      competences: { ...DEFAULT_MISSION2_STATE.competences, ...(parsed.competences ?? {}) },
      criticalRefs:
        Array.isArray(parsed.criticalRefs) && parsed.criticalRefs.length > 0
          ? parsed.criticalRefs
          : DEFAULT_MISSION2_STATE.criticalRefs,
      sixCriteria: { ...DEFAULT_MISSION2_STATE.sixCriteria, ...(parsed.sixCriteria ?? {}) },
    };
  } catch {
    return DEFAULT_MISSION2_STATE;
  }
}

export function saveMission2State(state: Mission2SupplyChainState): void {
  try {
    window.localStorage.setItem(MISSION2_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function computeMission2MatrixTotals(rows: Mission2MatrixRow[]) {
  const totalWeight = rows.reduce((s, r) => s + r.weight, 0);
  const denom = totalWeight > 0 ? totalWeight : 1;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    totalWeight,
    waitWuhan: round2(rows.reduce((s, r) => s + r.waitWuhan * r.weight, 0) / denom),
    stockOnly: round2(rows.reduce((s, r) => s + r.stockOnly * r.weight, 0) / denom),
    multiSourceDerog: round2(rows.reduce((s, r) => s + r.multiSourceDerog * r.weight, 0) / denom),
  };
}

export interface Mission2ParetoPoint {
  label: string;
  value: number;
  pct: number;
  cumPct: number;
  inTop80: boolean;
}

/**
 * Computes Pareto 80/20 on the real ABC criticality weights from RefCritique2022-Tableau
 * (unique references excluding the substitute HYMDHDE2 so we don't double-count).
 */
export function computeMission2Pareto(refs: CriticalRefRow[]): Mission2ParetoPoint[] {
  const filtered = refs.filter((r) => !r.reference.includes('HYMDHDE2') && r.codeAbc > 0);
  const sorted = [...filtered].sort((a, b) => b.codeAbc - a.codeAbc).slice(0, 8);
  const total = sorted.reduce((s, r) => s + r.codeAbc, 0) || 1;
  let running = 0;
  return sorted.map((r) => {
    running += r.codeAbc;
    const cumPct = Math.round((running / total) * 100);
    return {
      label: r.reference.replace(/\s*\(.*\)/, '').replace('RAPA 06-60 / 06-45', 'RAPA 06-45'),
      value: r.codeAbc,
      pct: Math.round((r.codeAbc / total) * 100),
      cumPct,
      inTop80: cumPct <= 82,
    };
  });
}

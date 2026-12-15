import type { BuiltinRouteId } from '../types/app';

export type MethodCategory =
  | 'Cadrage & Analyse Fonctionnelle'
  | 'Qualité & Risques (AMDEC / MSP)'
  | 'Achats & Flux'
  | 'Lean & Résolution';

export type MethodVisualKey =
  | 'kraljic'
  | 'anova'
  | 'aps'
  | 'bpm'
  | 'amdec'
  | 'bete_a_corne'
  | 'pieuvre'
  | 'qqoqccp'
  | 'msp'
  | 'vsm'
  | 'pareto'
  | 'ishikawa'
  | 'smed'
  | 'doe'
  | 'equipe_raci'
  | 'securite_risques';

export interface RelatedConceptLink {
  conceptId: string;
  label: string;
  relation: 'Amont' | 'Complément' | 'Aval';
  summary: string;
}

export interface ImplementationStep {
  stepTitle: string;
  bullets: { lead: string; text: string }[];
  linkedConcepts?: { conceptId: string; label: string }[];
}

export interface MethodologyConcept {
  id: string;
  name: string;
  shortName: string;
  category: MethodCategory;
  visualKey: MethodVisualKey;
  standardRef?: string;
  tagline: string;
  definition: string;
  whatIsItFor: string;
  benefits: string[];
  whenToUse: string;
  keyFormulaOrRule: string;
  pillars?: { title: string; detail: string }[];
  prerequisitesNote?: {
    title: string;
    text: string;
    conceptLinks: { conceptId: string; label: string }[];
  };
  implementationGuide: ImplementationStep[];
  sampleTable?: {
    title: string;
    headers: string[];
    rows: string[][];
  };
  industrialExample: string;
  pitfallToAvoid: string;
  relatedConcepts: RelatedConceptLink[];
}

export interface MethodFlowStep {
  id: string;
  stepNumber: string;
  title: string;
  roleSummary: string;
  durationHint: string;
  tools: { conceptId: string; label: string }[];
  objective: string;
  checklist: string[];
  concreteExample: string;
  deliverable: string;
  trapToAvoid: string;
  linkedRoute?: {
    label: string;
    route: BuiltinRouteId;
  };
}

export interface MethodScenario {
  id: string;
  situationTitle: string;
  userPromptExample: string;
  domainLabel: string;
  summary: string;
  steps: MethodFlowStep[];
}

export const METHODOLOGY_CONCEPTS: MethodologyConcept[] = [
  {
    id: 'amdec',
    name: 'AMDEC — Analyse des Modes de Défaillance, de leurs Effets et de leur Criticité',
    shortName: 'AMDEC · IPR & IEC 60812',
    category: 'Qualité & Risques (AMDEC / MSP)',
    visualKey: 'amdec',
    standardRef: 'Norme IEC 60812 (NF EN IEC 60812 : 2018)',
    tagline: 'Anticiper les pannes et dérives avant qu’elles ne surviennent · IPR = G × O × D & Matrice Criticité',
    definition:
      'Méthode préventive et structurée de sûreté de fonctionnement (FMDS : Fiabilité, Maintenabilité, Disponibilité, Sécurité) qui analyse un produit, un processus ou un équipement pour traiter les pannes potentielles avant qu’elles n’arrivent.',
    whatIsItFor:
      'Elle sert à éviter de subir les pannes en urgence : au lieu d’attendre une fuite client ou un arrêt machine, l’équipe identifie à l’avance les points faibles les plus graves/fréquents/indétectables et met en place des barrières préventives (détrompeurs, contrôles, maintenance ciblée).',
    benefits: [
      'Réduire les arrêts machine non planifiés et sécuriser la disponibilité atelier.',
      'Protéger la sécurité opérateur et client (fuites haute pression, brûlures, casse outil).',
      'Éliminer les rebuts, retouches et coûts SAV en agissant dès la conception ou la gamme.',
    ],
    whenToUse:
      'Lors de la conception d’un nouveau produit (AMDEC Produit), de la création/validation d’une gamme de fabrication (AMDEC Processus) ou pour fiabiliser une machine critique (AMDEC Moyen).',
    keyFormulaOrRule:
      'IPR = Gravité (1–10) × Occurrence (1–10) × Non-Détection (1–10) · Règle d’or : G ≥ 9 ou IPR > 100 → action immédiate',
    pillars: [
      {
        title: 'Disponibilité',
        detail: 'Réduction drastique des arrêts machine non planifiés et fuites polymère.',
      },
      {
        title: 'Sécurité',
        detail: 'Protection des opérateurs (brûlures 250–350 °C, projection 1 000 bar) et des outillages.',
      },
      {
        title: 'Coûts & Qualité',
        detail: 'Suppression des rebuts, retouches et surstocks de pièces de rechange.',
      },
    ],
    prerequisitesNote: {
      title: 'L’analyse fonctionnelle : le squelette indispensable avant l’AMDEC',
      text: 'Avant de chercher comment un système peut tomber en panne, il faut savoir à qui il rend service et quelles fonctions exactes il doit remplir. La norme IEC 60812 s’appuie directement sur la Bête à cornes et le Diagramme Pieuvre (APTE) en amont.',
      conceptLinks: [
        { conceptId: 'bete_a_corne', label: 'Bête à cornes (Besoin)' },
        { conceptId: 'pieuvre', label: 'Diagramme Pieuvre (FP / FC)' },
        { conceptId: 'qqoqccp', label: 'QQOQCCP (Périmètre)' },
      ],
    },
    implementationGuide: [
      {
        stepTitle: '1. Constituer l’équipe et définir le périmètre',
        bullets: [
          {
            lead: 'Groupe pluridisciplinaire.',
            text: 'Réunissez un animateur et des acteurs de terrain (production, maintenance, qualité, bureau d’études, méthodes) pour croiser les expertises.',
          },
          {
            lead: 'Délimitation précise.',
            text: 'Fixez les frontières exactes de l’étude et choisissez le type d’AMDEC adapté : Produit, Processus (gamme) ou Moyen de production.',
          },
        ],
        linkedConcepts: [{ conceptId: 'qqoqccp', label: 'Cadrer le périmètre avec QQOQCCP' }],
      },
      {
        stepTitle: '2. Réaliser l’analyse fonctionnelle',
        bullets: [
          {
            lead: 'Décomposition.',
            text: 'Découpez le système ou le processus en sous-ensembles physiques ou en étapes chronologiques de fabrication.',
          },
          {
            lead: 'Fonctions attendues.',
            text: 'Listez ce que chaque élément doit accomplir en fonctionnement normal (et non uniquement ce que dit la procédure théorique).',
          },
        ],
        linkedConcepts: [
          { conceptId: 'bete_a_corne', label: 'Bête à cornes' },
          { conceptId: 'pieuvre', label: 'Diagramme Pieuvre (FP/FC)' },
        ],
      },
      {
        stepTitle: '3. Identifier les défaillances, causes et effets',
        bullets: [
          {
            lead: 'Mode de défaillance.',
            text: 'De quelle manière l’élément peut-il faillir ? (arrêt, fuite, hors tolérance, retard, erreur de montage).',
          },
          {
            lead: 'Effet.',
            text: 'Quel est l’impact concret sur le client final, la sécurité ou l’étape suivante ?',
          },
          {
            lead: 'Cause probable.',
            text: 'Quelle est l’origine technique ou humaine ? (usure outil, jeu excessif, oubli contrôle, dérive thermique).',
          },
        ],
      },
      {
        stepTitle: '4. Évaluer la criticité (IPR = G × O × D)',
        bullets: [
          {
            lead: 'Cotation sur 10.',
            text: 'Attribuez une note de 1 à 10 à la Gravité (G), l’Occurrence / fréquence (O) et la Non-Détection (D), puis calculez l’IPR ou placez le risque dans la matrice Fréquence × Gravité.',
          },
          {
            lead: 'Seuil d’alerte.',
            text: 'Tout IPR > 100 (ou toute Gravité G ≥ 9 même à IPR modéré) déclenche obligatoirement une action corrective.',
          },
        ],
      },
      {
        stepTitle: '5. Définir le plan d’actions et réévaluer',
        bullets: [
          {
            lead: 'Actions de réduction.',
            text: 'Priorisez la suppression de la cause (baisser O via Poka-Yoke / conception) avant l’ajout de contrôles (baisser D), avec un responsable et une date.',
          },
          {
            lead: 'Recalcul résiduel.',
            text: 'Une fois les actions déployées sur le terrain, recotez G, O et D pour vérifier que l’IPR est passé sous le seuil acceptable et mettez le tableau à jour lors des retours FNC.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'msp', label: 'Piloter les cotes critiques en MSP' },
          { conceptId: 'ishikawa', label: 'Traiter un incident en 8D / 5M' },
        ],
      },
    ],
    sampleTable: {
      title: 'Exemple pratique AMDEC (Sous-ensemble Chauffe & Frettage)',
      headers: ['Organe / Fonction', 'Mode défaillance', 'Effet', 'Cause probable', 'G', 'O', 'D', 'IPR', 'Action recommandée'],
      rows: [
        ['Pompe hydraulique / Pression', 'Pression faible', 'Arrêt convoyeur, rejets', 'Usure interne, fuite joint', '9', '4', '7', '252', 'Maintenance conditionnelle + capteur IoT'],
        ['Collier tête CC90 / Chauffer embout', 'Surchauffe arrière (>295 °C)', 'Cramage résine / coupure', 'THC à 23% + pont thermique moule', '8', '6', '5', '240', 'Passer en CC50 (THC centré) + isolant'],
        ['Frettage corps 2 parties', 'Jeu positif (+0,1 mm)', 'Fuite polymère 1 000 bar', 'Dérive alésage / serrage insuffisant', '9', '3', '5', '135', 'Tampon Entre/N’entre pas + contrôle presse'],
      ],
    },
    industrialExample:
      'Frettage d’une buse en 2 parties : Mode = précharge nulle → Effet = fuite à 1 000 bar → Cause = tolérance cumulée CNC → Action = contrôle tampon Ø21 H7 + mesure force d’emmanchement.',
    pitfallToAvoid:
      'Se contenter d’ajouter un « contrôle visuel opérateur » (qui baisse peu D) au lieu de supprimer la cause racine (baisser O) ou d’ignorer un G ≥ 9 sous prétexte que l’IPR < 100.',
    relatedConcepts: [
      {
        conceptId: 'bete_a_corne',
        label: 'Bête à cornes',
        relation: 'Amont',
        summary: 'Formuler le besoin exact du produit avant de décomposer ses risques.',
      },
      {
        conceptId: 'pieuvre',
        label: 'Diagramme Pieuvre',
        relation: 'Amont',
        summary: 'Identifier toutes les fonctions FP et contraintes FC dont la perte crée un mode de défaillance.',
      },
      {
        conceptId: 'pareto',
        label: 'Diagramme de Pareto',
        relation: 'Complément',
        summary: 'Prioriser les organes à auditer en premier à partir de l’historique FNC/pannes.',
      },
      {
        conceptId: 'msp',
        label: 'MSP (Cp / Cpk)',
        relation: 'Aval',
        summary: 'Prouver la maîtrise des cotes critiques identifiées dans l’AMDEC Processus.',
      },
      {
        conceptId: 'ishikawa',
        label: '8D / Ishikawa 5M',
        relation: 'Aval',
        summary: 'Traiter en profondeur une cause racine apparue malgré la barrière AMDEC.',
      },
    ],
  },
  {
    id: 'bete_a_corne',
    name: 'Diagramme « Bête à Cornes » (Expression du Besoin · Méthode APTE)',
    shortName: 'Bête à cornes',
    category: 'Cadrage & Analyse Fonctionnelle',
    visualKey: 'bete_a_corne',
    standardRef: 'Méthode APTE · Norme NF X50-150 / NF X50-151',
    tagline: 'Répondre aux 3 questions fondatrices : À qui ? Sur quoi ? Dans quel but ?',
    definition:
      'Outil graphique d’expression fonctionnelle du besoin qui oblige à clarifier l’utilité réelle d’un produit, d’un outillage ou d’un projet avant d’imaginer une solution technique.',
    whatIsItFor:
      'Elle sert à éviter de concevoir une solution hors-sujet (sur-qualité inutile ou oubli du vrai besoin utilisateur). En 3 questions simples, toute l’équipe s’accorde sur ce que le système doit accomplir et pourquoi il existe.',
    benefits: [
      'Aligner BE, Méthodes, Production et Client sur la finalité exacte du produit ou projet.',
      'Éviter de figer trop tôt une solution technologique avant d’avoir compris le besoin.',
      'Servir de point de départ officiel au Diagramme Pieuvre et à l’AMDEC.',
    ],
    whenToUse:
      'Au tout démarrage d’un cahier des charges, d’une nouvelle machine/buse, d’un projet méthodes ou en étape 2 d’une AMDEC.',
    keyFormulaOrRule:
      'Phrase canonique : « [Le Produit] rend service à [À qui ?] en agissant sur [Sur quoi ?] pour [Dans quel but ?] »',
    pillars: [
      { title: 'À qui rend-il service ?', detail: 'L’utilisateur final ou le système client bénéficiaire (ex. Mouliste / Presse à injecter).' },
      { title: 'Sur quoi agit-il ?', detail: 'La matière d’œuvre transformée ou maintenue (ex. Résine polymère fondue, Corps de buse).' },
      { title: 'Dans quel but ?', detail: 'La finalité créatrice de valeur (ex. Injecter sans fuite ni point froid).' },
    ],
    implementationGuide: [
      {
        stepTitle: '1. Isoler le système étudié au centre',
        bullets: [
          {
            lead: 'Nommer l’objet sans solution imposée.',
            text: 'Placez le produit, poste ou projet dans l’ellipse centrale sans décrire encore sa technologie (ex. « Système de maintien thermique » plutôt que « Collier 400 W »).',
          },
        ],
      },
      {
        stepTitle: '2. Renseigner les 2 cornes et le socle',
        bullets: [
          {
            lead: 'Corne gauche (À qui ?).',
            text: 'Identifiez le bénéficiaire direct (opérateur, client mouliste, service aval).',
          },
          {
            lead: 'Corne droite (Sur quoi agit-il ?).',
            text: 'Précisez la matière d’œuvre ou donnée sur laquelle le produit intervient.',
          },
          {
            lead: 'Socle (Dans quel but ?).',
            text: 'Formulez le service rendu avec un verbe d’action clair et mesurable.',
          },
        ],
      },
      {
        stepTitle: '3. Valider la stabilité du besoin et enchaîner',
        bullets: [
          {
            lead: 'Test des 3 questions de validation.',
            text: 'Vérifiez : Pourquoi ce besoin existe-t-il ? Qu’est-ce qui pourrait le faire évoluer ou disparaître ? Puis détaillez les interactions avec le Diagramme Pieuvre.',
          },
        ],
        linkedConcepts: [{ conceptId: 'pieuvre', label: 'Passer au Diagramme Pieuvre' }],
      },
    ],
    industrialExample:
      'Banc d’essai chauffe buse : « Le banc virtuel rend service à l’ingénieur méthodes/BE en agissant sur le profil thermique Ø37/Ø21 pour anticiper l’espacement max des colliers sans multiplier les prototypes. »',
    pitfallToAvoid:
      'Mettre déjà la solution technique dans la Bête à cornes (ex. écrire « utiliser des colliers H50 » au lieu d’exprimer le besoin de maintien thermique uniforme).',
    relatedConcepts: [
      {
        conceptId: 'pieuvre',
        label: 'Diagramme Pieuvre',
        relation: 'Aval',
        summary: 'Traduit le besoin global de la Bête à cornes en fonctions FP et contraintes FC.',
      },
      {
        conceptId: 'aps',
        label: 'APS (Analyse Préliminaire)',
        relation: 'Complément',
        summary: 'Complète la Bête à cornes par les faits mesurés et le périmètre IN/OUT.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC (IEC 60812)',
        relation: 'Aval',
        summary: 'Utilise le besoin formulé pour évaluer les effets client d’une défaillance.',
      },
    ],
  },
  {
    id: 'pieuvre',
    name: 'Diagramme Pieuvre (Graphe des Interactions · Analyse Fonctionnelle APTE)',
    shortName: 'Diagramme Pieuvre (FP/FC)',
    category: 'Cadrage & Analyse Fonctionnelle',
    visualKey: 'pieuvre',
    standardRef: 'Méthode APTE · Norme NF X50-151 (CdCF)',
    tagline: 'Cartographier toutes les Fonctions Principales (FP) et Contraintes (FC) avec le milieu extérieur',
    definition:
      'Outil d’analyse fonctionnelle externe qui place le produit au centre et recense toutes ses interactions avec son environnement (matière, moule, opérateur, énergie, sécurité, normes).',
    whatIsItFor:
      'Il sert à dresser la liste exhaustive de tout ce que le produit doit réussir et respecter (Cahier des Charges Fonctionnel), afin de n’oublier aucune exigence ni aucun mode de défaillance lors de la conception ou de l’AMDEC.',
    benefits: [
      'Distinguer les fonctions d’usage vitales (FP) des contraintes limites (FC).',
      'Chiffrer chaque exigence avec un critère mesurable et une tolérance (ex. ±20 °C, 1 000 bar).',
      'Fournir directement la liste des fonctions d’entrée du tableau AMDEC.',
    ],
    whenToUse:
      'Juste après la Bête à cornes pour bâtir un Cahier des Charges Fonctionnel (CdCF) complet ou avant une AMDEC Produit/Moyen.',
    keyFormulaOrRule:
      'FP = relie 2 milieux extérieurs via le produit · FC = relie le produit à 1 milieu extérieur · Chaque fonction = Critère + Niveau + Flexibilité',
    pillars: [
      { title: 'Fonctions Principales (FP)', detail: 'Justifient l’existence du produit (ex. FP1 : Transférer la résine du DI vers l’empreinte moule).' },
      { title: 'Fonctions Contraintes (FC)', detail: 'Limites imposées (ex. FC1 : Tenir 1 000 bar sans fuite · FC2 : Tenir ±20 °C · FC3 : Encombrement).' },
      { title: 'Critères chiffrés', detail: 'Rend chaque fonction vérifiable par un test ou une cote (ΔT ≤ ±20 °C, Cpk ≥ 1,33).' },
    ],
    implementationGuide: [
      {
        stepTitle: '1. Lister les éléments du milieu extérieur',
        bullets: [
          {
            lead: 'Balayer tout le cycle de vie.',
            text: 'Placez le produit au centre et dessinez autour les 5 à 8 éléments en contact : Matière, Moule/Machine, Énergie, Opérateur, Maintenance, Ambiance/Normes.',
          },
        ],
      },
      {
        stepTitle: '2. Tracer les Fonctions Principales (FP) et Contraintes (FC)',
        bullets: [
          {
            lead: 'Tracer les FP (arcs entre 2 milieux).',
            text: 'Reliez deux éléments extérieurs qui interagissent grâce au produit (ex. Polymère ↔ Produit ↔ Empreinte moule).',
          },
          {
            lead: 'Tracer les FC (segments vers 1 milieu).',
            text: 'Reliez directement le produit à chaque élément qui lui impose une limite (pression, température, encombrement, sécurité électrique).',
          },
        ],
      },
      {
        stepTitle: '3. Rédiger et chiffrer le Cahier des Charges (CdCF)',
        bullets: [
          {
            lead: 'Verbe à l’infinitif + Critère mesurable.',
            text: 'Pour chaque FP et FC, rédigez la fonction sans citer de solution et fixez son critère d’acceptation chiffré avant de passer à l’AMDEC.',
          },
        ],
        linkedConcepts: [{ conceptId: 'amdec', label: 'Analyser les pannes dans l’AMDEC' }],
      },
    ],
    industrialExample:
      'Buse d’injection : FP1 = Acheminer le polymère du DI à l’empreinte ; FC1 = Maintenir 250 ± 20 °C ; FC2 = Assurer l’étanchéité à 1 000 bar ; FC3 = S’intégrer dans l’alésage moule.',
    pitfallToAvoid:
      'Oublier les phases de montage, démontage, transport ou arrêt machine (ex. pont thermique vers un moule froid qui provoque un figeage).',
    relatedConcepts: [
      {
        conceptId: 'bete_a_corne',
        label: 'Bête à cornes',
        relation: 'Amont',
        summary: 'Valide d’abord le besoin global avant de détailler les interactions FP/FC.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC (IEC 60812)',
        relation: 'Aval',
        summary: 'Chaque fonction FP/FC du Diagramme Pieuvre devient une ligne d’analyse dans l’AMDEC.',
      },
      {
        conceptId: 'bpm',
        label: 'BPM / Processus',
        relation: 'Complément',
        summary: 'Décline les fonctions techniques en tâches et flux entre services.',
      },
    ],
  },
  {
    id: 'qqoqccp',
    name: 'QQOQCCP (Méthode du Questionnement Exhaustif)',
    shortName: 'QQOQCCP',
    category: 'Cadrage & Analyse Fonctionnelle',
    visualKey: 'qqoqccp',
    standardRef: 'Cadrage Qualité · Outil APS & 8D (D2)',
    tagline: 'Décrire objectivement une situation ou une non-conformité en 7 questions factuelles',
    definition:
      'Grille d’analyse systématique (Qui, Quoi, Où, Quand, Comment, Combien, Pourquoi) permettant de collecter tous les faits vérifiables autour d’un défaut, d’un chantier ou d’un processus.',
    whatIsItFor:
      'Elle sert à éviter les diagnostics flous du type « ça fuit souvent sur les buses » : en 5 minutes, on dispose d’un constat chiffré, daté et localisé qui permet de chercher la vraie cause sans se tromper de piste.',
    benefits: [
      'Séparer immédiatement les faits observables des opinions ou suppositions.',
      'Chiffrer l’impact réel (€, pièces, heures) pour décider de la priorité.',
      'Alimenter proprement l’APS, l’étape D2 du 8D et la préparation d’une AMDEC.',
    ],
    whenToUse:
      'Dès qu’un problème survient (FNC, réclamation client, arrêt machine) ou en lancement d’un audit/chantier APS.',
    keyFormulaOrRule:
      '7 axes obligatoires : Qui · Quoi · Où · Quand · Comment · Combien (chiffrage €, %, pièces) · Pourquoi (enjeu)',
    implementationGuide: [
      {
        stepTitle: '1. Observer le terrain et bannir les suppositions',
        bullets: [
          {
            lead: 'Aller voir les pièces et relevés (Gemba).',
            text: 'Interrogez les acteurs directement concernés devant la pièce ou le poste, en notant numéros de lot, cotes mesurées et horaires exacts.',
          },
        ],
      },
      {
        stepTitle: '2. Renseigner les 7 axes de manière chiffrée',
        bullets: [
          {
            lead: 'Qui / Quoi / Où / Quand.',
            text: 'Identifiez qui est touché ou impliqué, quel défaut exact apparaît, sur quelle zone précise et à quel moment du cycle.',
          },
          {
            lead: 'Comment / Combien / Pourquoi.',
            text: 'Précisez comment le défaut est détecté, combien il coûte (taux rebut, €) et pourquoi il faut le résoudre.',
          },
        ],
      },
      {
        stepTitle: '3. Isoler par la logique « Est / N’est pas »',
        bullets: [
          {
            lead: 'Cibler la zone suspecte.',
            text: 'Notez ce qui EST touché vs ce qui N’EST PAS touché (ex. CNC 2 touchée, CNC 1 et 3 indemnes) puis basculez vers Ishikawa 5M ou l’APS.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'aps', label: 'Synthétiser dans l’APS' },
          { conceptId: 'ishikawa', label: 'Chercher les causes (8D / 5M)' },
        ],
      },
    ],
    industrialExample:
      'FNC fuite embout : Qui = Client X / Presse 4 ; Quoi = Trace matière au cône Ø22 ; Où = Côté moule à x=0 ; Quand = Redémarrage après arrêt 15 min ; Combien = 6 buses / 120 (4 200 €).',
    pitfallToAvoid:
      'Confondre les faits (« 12 % des alésages hors tolérance sur CNC 2 ») avec des jugements prématurés (« l’opérateur n’a pas fait attention »).',
    relatedConcepts: [
      {
        conceptId: 'aps',
        label: 'APS (Analyse Préliminaire)',
        relation: 'Aval',
        summary: 'Agrège les réponses du QQOQCCP avec le périmètre IN/OUT et les enjeux.',
      },
      {
        conceptId: 'ishikawa',
        label: '8D / Ishikawa 5M',
        relation: 'Aval',
        summary: 'Utilise le QQOQCCP (D2) comme point de départ de l’arbre des causes (D4).',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC',
        relation: 'Complément',
        summary: 'Alimente la préparation et les effets observés sur le terrain.',
      },
    ],
  },
  {
    id: 'aps',
    name: 'APS (Analyse Préliminaire de la Situation)',
    shortName: 'APS · Cadrage 0',
    category: 'Cadrage & Analyse Fonctionnelle',
    visualKey: 'aps',
    tagline: 'Poser le diagnostic factuel 0 avant de lancer une étude, un audit ou un chantier',
    definition:
      'Démarche structurée de cadrage initial visant à comprendre le contexte réel, séparer les faits des hypothèses, quantifier les enjeux (Coût, Qualité, Délai, Sécurité) et borner le périmètre exact d’action.',
    whatIsItFor:
      'Elle sert à éviter de lancer un projet ou un investissement dans la mauvaise direction : avant de dépenser du temps BE ou d’acheter un équipement, on vérifie les chiffres réels, ce qui est inclus/exclu (IN/OUT) et la bonne méthode à dérouler.',
    benefits: [
      'Éviter la dérive de périmètre (« tant qu’on y est, on refait tout »).',
      'Justifier le chantier par des gains chiffrés (€, heures, taux de FNC).',
      'Choisir le bon outil aval (BPM, AMDEC, 8D ou SMED) dès le départ.',
    ],
    whenToUse:
      'Au tout début d’un chantier méthodes, d’une mise sous contrôle pièce ou d’un projet d’amélioration atelier/SI.',
    keyFormulaOrRule:
      'Trépied APS : Faits mesurés (QQOQCCP) + Périmètre IN/OUT + Enjeux chiffrés + Parties prenantes',
    implementationGuide: [
      {
        stepTitle: '1. Collecter les faits bruts sur le terrain',
        bullets: [
          {
            lead: 'Observer le réel (Gemba).',
            text: 'Extrayez les données existantes (taux FNC, temps gamme, volumes annuels, pannes SAV) et structurez-les avec un QQOQCCP.',
          },
        ],
        linkedConcepts: [{ conceptId: 'qqoqccp', label: 'Structurer avec QQOQCCP' }],
      },
      {
        stepTitle: '2. Délimiter le périmètre IN / OUT et le besoin',
        bullets: [
          {
            lead: 'Tracer la frontière.',
            text: 'Listez explicitement ce qui fait partie du projet (IN) et ce qui en est volontairement exclu (OUT) pour rester tenable dans le temps.',
          },
          {
            lead: 'Clarifier les parties prenantes.',
            text: 'Identifiez le sponsor décisionnaire, les contributeurs terrain et les utilisateurs finaux.',
          },
        ],
        linkedConcepts: [{ conceptId: 'bete_a_corne', label: 'Valider le besoin (Bête à cornes)' }],
      },
      {
        stepTitle: '3. Fixer l’objectif chiffré et lancer la suite',
        bullets: [
          {
            lead: 'Critère de succès mesurable.',
            text: 'Définissez l’objectif cible (ex. réduire FNC de 4,2 % à < 1,5 % ou gagner 35 % de délai saisie) puis lancez BPM, AMDEC ou VSM.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'bpm', label: 'Cartographier le processus (BPM)' },
          { conceptId: 'amdec', label: 'Analyser les risques (AMDEC)' },
        ],
      },
    ],
    industrialExample:
      'Avant de modifier des colliers chauffants en série, l’APS recense le volume annuel concerné (1 799 buses), les pannes SAV réelles, le budget régulateurs et la tolérance thermique ±20 °C attendue.',
    pitfallToAvoid:
      'Sauter directement à la solution technique (« on va changer de machine ») sans avoir vérifié si l’écart provient du réglage, du fournisseur ou de la gamme.',
    relatedConcepts: [
      {
        conceptId: 'qqoqccp',
        label: 'QQOQCCP',
        relation: 'Amont',
        summary: 'Collecter les faits bruts structurés en 7 questions avant la synthèse APS.',
      },
      {
        conceptId: 'bete_a_corne',
        label: 'Bête à cornes',
        relation: 'Complément',
        summary: 'Clarifier à qui et à quoi sert le système étudié.',
      },
      {
        conceptId: 'bpm',
        label: 'BPM / Processus',
        relation: 'Aval',
        summary: 'Cartographier le processus réel une fois le périmètre APS validé.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC',
        relation: 'Aval',
        summary: 'Analyser les modes de défaillance sur le périmètre retenu.',
      },
    ],
  },
  {
    id: 'bpm',
    name: 'BPM — Business Process Management (Gestion des Processus Métiers)',
    shortName: 'BPM · Swimlanes',
    category: 'Cadrage & Analyse Fonctionnelle',
    visualKey: 'bpm',
    tagline: 'Modéliser, piloter et automatiser les flux transverses entre services',
    definition:
      'Discipline de management qui cartographie les processus de bout en bout entre plusieurs services (acteurs, tâches, décisions, échanges ERP/CAO) pour éliminer les ruptures et ressaisies.',
    whatIsItFor:
      'Il sert à fluidifier le passage de relais entre services (Devis → BE → Méthodes → Achats → Atelier → Contrôle) : chacun sait qui fait quoi, avec quelles données, en supprimant les attentes administratives et erreurs de ressaisie.',
    benefits: [
      'Supprimer les doubles saisies manuelles entre CAO, fichiers locaux et ERP.',
      'Rendre visibles les boucles de retours (« dossier incomplet renvoyé au BE »).',
      'Réduire le délai global de traitement de commande (OTD) et responsabiliser chaque couloir.',
    ],
    whenToUse:
      'Quand un dossier traverse plusieurs services avec des délais d’attente, des oublis de validation ou des ressaisies informatiques.',
    keyFormulaOrRule:
      'Cycle BPM : Cartographier le réel (AS-IS) → Simplifier & Automatiser (TO-BE) → Mesurer (Lead Time, erreurs) → Améliorer',
    implementationGuide: [
      {
        stepTitle: '1. Tracer les couloirs d’acteurs (Swimlanes)',
        bullets: [
          {
            lead: 'Un couloir par service ou rôle.',
            text: 'Dessinez des bandes horizontales (BE, Méthodes, Achats, Atelier, Qualité) afin que chaque tâche soit clairement rattachée à un responsable.',
          },
        ],
      },
      {
        stepTitle: '2. Modéliser le flux réel (AS-IS) avec ses boucles',
        bullets: [
          {
            lead: 'Capturer la réalité terrain.',
            text: 'Tracez les tâches, décisions Oui/Non et outils utilisés (SolidWorks, Excel/Access, ERP) en incluant les retours arrière et attentes.',
          },
        ],
      },
      {
        stepTitle: '3. Éliminer les pertes et définir le flux cible (TO-BE)',
        bullets: [
          {
            lead: 'Supprimer les ressaisies & jalons flous.',
            text: 'Automatisez les passerelles de données, posez des critères « Bon pour lancement » et vérifiez les risques critiques par AMDEC Processus.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'vsm', label: 'Chiffrer les attentes avec VSM' },
          { conceptId: 'amdec', label: 'Sécuriser les jalons en AMDEC' },
        ],
      },
    ],
    industrialExample:
      'Suppression de la ressaisie manuelle entre SolidWorks, Access et l’ERP via une passerelle de pré-nomenclature : gain de 35 % de temps de traitement et zéro erreur de référence.',
    pitfallToAvoid:
      'Modéliser un processus théorique idéal (« tel qu’il devrait être ») au lieu d’observer d’abord le flux réel avec ses contournements.',
    relatedConcepts: [
      {
        conceptId: 'aps',
        label: 'APS',
        relation: 'Amont',
        summary: 'Fixer les limites du processus avant de dessiner les couloirs BPMN.',
      },
      {
        conceptId: 'vsm',
        label: 'VSM (Cartographie Flux)',
        relation: 'Complément',
        summary: 'Quantifier les temps VA/NVA et stocks physiques sur le même flux.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC Processus',
        relation: 'Aval',
        summary: 'Sécuriser les points de rupture et contrôles critiques sur chaque étape BPM.',
      },
    ],
  },
  {
    id: 'anova',
    name: 'ANOVA (Analyse de la Variance)',
    shortName: 'ANOVA (Test F)',
    category: 'Qualité & Risques (AMDEC / MSP)',
    visualKey: 'anova',
    tagline: 'Comparer plusieurs groupes / machines / lots pour prouver statistiquement une différence réelle',
    definition:
      'Test statistique (ratio F de Fisher) qui compare la variation entre plusieurs groupes (machines, opérateurs, fournisseurs, réglages) par rapport au bruit naturel à l’intérieur de chaque groupe.',
    whatIsItFor:
      'Elle sert à trancher objectivement quand on observe un écart entre 2 ou 3 machines, lots ou configurations : s’agit-il d’un vrai problème à corriger (p < 0,05) ou simplement du hasard/bruit de mesure normal ?',
    benefits: [
      'Éviter de dérégler une machine sur la base d’une fausse alerte due au hasard.',
      'Identifier avec certitude quel paramètre ou fournisseur explique un défaut.',
      'Réduire le nombre d’essais nécessaires en prouvant les facteurs vraiment influents.',
    ],
    whenToUse:
      'Pour comparer ≥ 3 machines CNC, fournisseurs, opérateurs, lots matière ou paramètres d’essai (température, pression, vitesse).',
    keyFormulaOrRule:
      'F = Variance inter-groupes (CM_inter) / Variance intra-groupe (CM_intra) · Si p < 0,05 → différence réelle prouvée',
    implementationGuide: [
      {
        stepTitle: '1. Définir le facteur testé et les hypothèses',
        bullets: [
          {
            lead: 'Formuler H0 et H1.',
            text: 'H0 : toutes les moyennes sont identiques (ex. CNC 1 = CNC 2 = CNC 3). H1 : au moins un groupe produit différemment.',
          },
        ],
      },
      {
        stepTitle: '2. Mesurer un échantillon équilibré et aléatoire',
        bullets: [
          {
            lead: 'Protocole de prélèvement.',
            text: 'Mesurez le même nombre de pièces dans chaque groupe (ex. n = 8 à 15 pièces par machine) dans des conditions représentatives, sans trier les résultats.',
          },
        ],
      },
      {
        stepTitle: '3. Calculer F / p-value et décider l’action',
        bullets: [
          {
            lead: 'Lire le verdict statistique.',
            text: 'Si p < 0,05 (F > F_critique), l’écart est réel : corrigez le groupe décalé. Sinon, travaillez sur la dispersion globale via la MSP.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'msp', label: 'Vérifier la capabilité en MSP' },
          { conceptId: 'ishikawa', label: 'Valider une cause 8D / 5M' },
        ],
      },
    ],
    industrialExample:
      'Comparaison de l’alésage Ø21 H7 de corps de buse sur 3 centres d’usinage ou vérification de l’influence réelle du pas de collier vs dispersion thermique fournisseur.',
    pitfallToAvoid:
      'Comparer uniquement les moyennes à l’œil sans tenir compte de la dispersion interne (bruit) ou conclure avec seulement 2 pièces par machine.',
    relatedConcepts: [
      {
        conceptId: 'msp',
        label: 'MSP (Cp / Cpk)',
        relation: 'Complément',
        summary: 'Mesurer la capabilité globale une fois l’homogénéité entre machines prouvée par ANOVA.',
      },
      {
        conceptId: 'ishikawa',
        label: '8D / 5 Pourquoi',
        relation: 'Complément',
        summary: 'Prouver statistiquement en D4 quelle branche du 5M explique le défaut.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC',
        relation: 'Aval',
        summary: 'Mettre à jour les notes d’Occurrence après identification du facteur dominant.',
      },
    ],
  },
  {
    id: 'msp',
    name: 'MSP / SPC (Maîtrise Statistique des Procédés · Cp, Cpk)',
    shortName: 'MSP · Cp / Cpk',
    category: 'Qualité & Risques (AMDEC / MSP)',
    visualKey: 'msp',
    tagline: 'Piloter la dérive d’un procédé avant qu’il ne produise de pièces hors tolérance',
    definition:
      'Méthode de pilotage statistique de production qui mesure l’aptitude d’une machine (Cp) et son centrage réel dans la tolérance (Cpk), puis surveille les dérives par cartes de contrôle.',
    whatIsItFor:
      'Elle sert à passer d’un contrôle « pompier » (trier des pièces déjà mauvaises à la fin) à un pilotage préventif : voir si la machine est assez précise pour la tolérance demandée et détecter l’usure outil avant de sortir la première pièce rebut.',
    benefits: [
      'Prouver objectivement qu’un process tient les cotes (Cpk ≥ 1,33) devant un client ou audit.',
      'Distinguer un problème de réglage (centrage Cpk) d’un problème machine (dispersion Cp).',
      'Adapter la fréquence de contrôle : moins de contrôles inutiles si Cpk > 1,67.',
    ],
    whenToUse:
      'Lors de la qualification d’une nouvelle pièce/machine, pour suivre une cote critique issue de l’AMDEC ou pour réduire des contrôles à 100 %.',
    keyFormulaOrRule:
      'Cp = (TS − TI) / (6σ) · Cpk = min[(TS − μ)/(3σ) ; (μ − TI)/(3σ)] · Cible industrielle : Cpk ≥ 1,33 (auto ≥ 1,67)',
    implementationGuide: [
      {
        stepTitle: '1. Choisir la cote critique et vérifier le moyen de mesure',
        bullets: [
          {
            lead: 'Cibler l’essentiel.',
            text: 'Sélectionnez les cotes fonctionnelles critiques (identifiées par l’AMDEC ou le Pieuvre) et vérifiez que l’instrument de mesure est 10× plus précis que la tolérance.',
          },
        ],
        linkedConcepts: [{ conceptId: 'amdec', label: 'Identifier les cotes critiques (AMDEC)' }],
      },
      {
        stepTitle: '2. Prélever 30 à 50 pièces et calculer Cp / Cpk',
        bullets: [
          {
            lead: 'Mesurer sans trier.',
            text: 'Mesurez 30 à 50 pièces consécutives en production stabilisée, tracez l’histogramme et calculez la moyenne μ et l’écart-type σ.',
          },
        ],
      },
      {
        stepTitle: '3. Interpréter et corriger selon Cp vs Cpk',
        bullets: [
          {
            lead: 'Cp bon mais Cpk faible.',
            text: 'La machine est précise mais décalée : modifiez simplement le correcteur outil pour recentrer μ au milieu de la tolérance.',
          },
          {
            lead: 'Cp < 1,33.',
            text: 'La dispersion naturelle est trop large : améliorez le bridage, l’outil ou la rigidité avant de lancer la série.',
          },
        ],
      },
      {
        stepTitle: '4. Mettre en place la carte de contrôle en série',
        bullets: [
          {
            lead: 'Limites de surveillance.',
            text: 'Placez des bornes d’alerte plus serrées que la tolérance plan pour réagir dès qu’une tendance d’usure apparaît.',
          },
        ],
      },
    ],
    industrialExample:
      'Sur un alésage Ø21 ± 0,025 mm, une machine avec σ = 0,004 mm donne Cp = 2,08, mais un décalage outil de +0,012 mm fait chuter le Cpk à 1,08 : un simple recentrage d’outil restaure la capabilité.',
    pitfallToAvoid:
      'Calculer un Cpk sur un lot déjà trié à 100 % ou sur seulement 5 pièces (ce qui masque complètement la vraie dispersion série).',
    relatedConcepts: [
      {
        conceptId: 'amdec',
        label: 'AMDEC Processus',
        relation: 'Amont',
        summary: 'Désigne les caractéristiques critiques (CTC) qui doivent être pilotées par carte MSP.',
      },
      {
        conceptId: 'anova',
        label: 'ANOVA (Test F)',
        relation: 'Complément',
        summary: 'Sépare la part de variance inter-machines vs intra-machine quand le Cp chute.',
      },
      {
        conceptId: 'pareto',
        label: 'Pareto 80/20',
        relation: 'Complément',
        summary: 'Cibler les cotes les plus souvent hors tolérance.',
      },
    ],
  },
  {
    id: 'kraljic',
    name: 'Matrice de Kraljic (Portefeuille Achats)',
    shortName: 'Matrice de Kraljic',
    category: 'Achats & Flux',
    visualKey: 'kraljic',
    standardRef: 'Harvard Business Review · Peter Kraljic (1983)',
    tagline: 'Segmenter les achats selon Impact Financier × Risque d’Approvisionnement',
    definition:
      'Outil stratégique qui classe toutes les familles d’achats ou fournisseurs dans 4 quadrants (Simples, Effet de Levier, Goulots, Stratégiques) selon leur poids financier et leur risque de rupture.',
    whatIsItFor:
      'Elle sert à ne pas gérer tous les fournisseurs de la même façon : négocier dur là où il y a concurrence (Levier), sécuriser par double source et stocks là où la rupture bloque l’usine (Stratégiques & Goulots), et automatiser les petits achats.',
    benefits: [
      'Concentrer l’énergie des acheteurs sur les familles à fort enjeu ou fort risque.',
      'Éviter les ruptures bloquantes sur des composants à bas prix mais long délai (Goulots).',
      'Arbitrer objectivement sourcing local (Europe) vs grand import (Asie) selon le risque.',
    ],
    whenToUse:
      'Lors de la révision du panel fournisseurs, d’un arbitrage make-or-buy / Europe vs Asie ou pour dimensionner les stocks de sécurité.',
    keyFormulaOrRule:
      'Axe Y = Impact coût/marge (CA acheté, poids BOM) · Axe X = Risque marché (mono-source, délai, technicité)',
    implementationGuide: [
      {
        stepTitle: '1. Extraire les dépenses achats par famille (Pareto ABC)',
        bullets: [
          {
            lead: 'Quantifier l’axe vertical (Impact).',
            text: 'Classez vos familles d’articles par dépense annuelle et poids dans le prix de revient à l’aide d’un Pareto.',
          },
        ],
        linkedConcepts: [{ conceptId: 'pareto', label: 'Classer d’abord en Pareto ABC' }],
      },
      {
        stepTitle: '2. Évaluer le risque marché de chaque famille',
        bullets: [
          {
            lead: 'Quantifier l’axe horizontal (Risque).',
            text: 'Notez de 0 à 100 : nombre de fournisseurs qualifiés, délai d’approvisionnement/douane, technicité et barrières de changement.',
          },
        ],
      },
      {
        stepTitle: '3. Appliquer la stratégie adaptée à chaque quadrant',
        bullets: [
          {
            lead: 'Simples (Bas/Bas) & Levier (Haut/Bas).',
            text: 'Automatisez les achats Simples (Kanban / commandes ouvertes) et mettez en concurrence les achats Levier.',
          },
          {
            lead: 'Goulots (Bas/Haut) & Stratégiques (Haut/Haut).',
            text: 'Posez un stock de sécurité sur les Goulots, développez une double source et auditez les Stratégiques via AMDEC Fournisseur.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'amdec', label: 'Auditer les risques (AMDEC)' },
          { conceptId: 'smed', label: 'Automatiser en Kanban' },
        ],
      },
    ],
    industrialExample:
      'Les colliers chauffants multizone ou pointeaux traités sont « Stratégiques » (double source + stock sécurité), les joints FKM « Goulots » (tampon), alors que la visserie standard est « Simple » (Kanban).',
    pitfallToAvoid:
      'Traiter un article « Goulot » (petit prix unitaire mais 16 semaines de délai ou mono-source) comme un achat simple : une rupture à 5 € bloque une commande à 15 k€.',
    relatedConcepts: [
      {
        conceptId: 'pareto',
        label: 'Pareto ABC',
        relation: 'Amont',
        summary: 'Fournit l’axe vertical « Impact financier » de chaque famille achetée.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC Fournisseur',
        relation: 'Aval',
        summary: 'Évalue la criticité technique des fournisseurs classés Stratégiques ou Goulots.',
      },
      {
        conceptId: 'smed',
        label: 'Kanban (Articles Simples)',
        relation: 'Aval',
        summary: 'Automatise le réapprovisionnement des articles classés « Simples ».',
      },
    ],
  },
  {
    id: 'vsm',
    name: 'VSM (Value Stream Mapping / Cartographie des Flux)',
    shortName: 'VSM · Lead Time',
    category: 'Achats & Flux',
    visualKey: 'vsm',
    standardRef: 'Lean Manufacturing · Toyota MIFA',
    tagline: 'Visualiser flux matière + flux d’information pour traquer les temps morts',
    definition:
      'Cartographie visuelle complète d’une famille de produits, depuis la commande/réception matière jusqu’à l’expédition client, qui sépare le temps utile (Valeur Ajoutée) des temps d’attente et de stockage.',
    whatIsItFor:
      'Elle sert à comprendre pourquoi un produit qui demande seulement 2 heures d’usinage met 3 semaines à être livré : elle montre concrètement où dorment les pièces et quel goulet ou flux d’information freine toute l’usine.',
    benefits: [
      'Diviser par 2 à 4 les délais de livraison (Lead Time) sans investir dans de nouvelles machines.',
      'Réduire les encours (WIP) qui encombrent l’atelier et immobilisent de la trésorerie.',
      'Aligner les équipes sur le même plan de transformation (VSM actuelle → VSM future).',
    ],
    whenToUse:
      'Quand les délais clients s’allongent, que les en-cours s’accumulent devant les machines ou avant de réorganiser un atelier.',
    keyFormulaOrRule:
      'Efficience de flux (%) = Σ Temps Valeur Ajoutée (VA) / Lead Time total (VA + NVA) × 100',
    implementationGuide: [
      {
        stepTitle: '1. Choisir une famille de produits représentative',
        bullets: [
          {
            lead: 'Cibler les 80 % du flux.',
            text: 'Utilisez Pareto pour sélectionner la famille qui partage la même gamme principale au lieu de tout mélanger.',
          },
        ],
        linkedConcepts: [{ conceptId: 'pareto', label: 'Sélectionner la famille (Pareto)' }],
      },
      {
        stepTitle: '2. Relever le flux réel à pied (État Actuel)',
        bullets: [
          {
            lead: 'Marcher le flux de l’expédition à la réception.',
            text: 'Comptez les stocks/encours physiques devant chaque poste (convertis en heures/jours d’attente NVA) et relevez les temps de cycle et réglages réels.',
          },
          {
            lead: 'Tracer le flux d’information au-dessus.',
            text: 'Notez comment les OF et plannings arrivent aux postes (ERP, papier, mails).',
          },
        ],
      },
      {
        stepTitle: '3. Tracer la ligne de temps et dessiner l’État Futur',
        bullets: [
          {
            lead: 'Calculer l’efficience VA / Lead Time.',
            text: 'Repérez les plus grosses attentes, puis réduisez les lots sur le goulet grâce au SMED, au Kanban ou à la fluidification BPM.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'smed', label: 'Réduire les lots (SMED / Kanban)' },
          { conceptId: 'bpm', label: 'Fluidifier les infos (BPM)' },
        ],
      },
    ],
    industrialExample:
      'Une pièce nécessite seulement 2,4 h d’usinage/montage (VA) mais met 18 jours à sortir à cause des attentes entre tournage, traitement thermique et métrologie : efficience = 1,7 %.',
    pitfallToAvoid:
      'Chercher à gagner 10 % sur le temps de coupe CNC (qui ne touche qu’à la VA) alors que 95 % du délai vient de l’attente entre postes.',
    relatedConcepts: [
      {
        conceptId: 'bpm',
        label: 'BPM (Flux Transverse)',
        relation: 'Complément',
        summary: 'Détailler la partie administrative / ERP (BE → Lancement) de la VSM.',
      },
      {
        conceptId: 'smed',
        label: 'SMED & Kanban',
        relation: 'Aval',
        summary: 'Réduit la taille de lot et les temps de changement sur le poste goulet VSM.',
      },
      {
        conceptId: 'pareto',
        label: 'Pareto',
        relation: 'Amont',
        summary: 'Choisir la famille de produits majoritaire (80 % du flux) avant de tracer la VSM.',
      },
    ],
  },
  {
    id: 'pareto',
    name: 'Diagramme de Pareto (Loi 80/20 & Classification ABC)',
    shortName: 'Pareto 80/20',
    category: 'Achats & Flux',
    visualKey: 'pareto',
    tagline: 'Concentrer 80 % de l’effort sur les 20 % de causes ou références les plus critiques',
    definition:
      'Graphique en barres triées par ordre décroissant associé à une courbe de pourcentage cumulé, reposant sur la loi empirique des 80/20 : une minorité de causes produit la majorité des effets.',
    whatIsItFor:
      'Il sert à prioriser instantanément quand on a 15 problèmes ou 500 références : au lieu de se disperser sur des détails, il désigne visuellement les 2 ou 3 sujets prioritaires (Classe A) qui apportent 80 % du gain.',
    benefits: [
      'Mettre fin aux débats d’opinions en montrant les chiffres triés par impact réel.',
      'Obtenir des résultats rapides en attaquant d’abord la Classe A (0–80 % du cumul).',
      'Adapter les règles de gestion de stock (ABC) ou les priorités d’audits AMDEC/8D.',
    ],
    whenToUse:
      'Au démarrage de toute démarche d’amélioration (analyse FNC, causes d’arrêts machine, dépenses achats, coûts SAV).',
    keyFormulaOrRule:
      'Classe A = 0–80 % du cumul (prioritaire) · Classe B = 80–95 % · Classe C = 95–100 %',
    implementationGuide: [
      {
        stepTitle: '1. Choisir l’unité de mesure et collecter les données',
        bullets: [
          {
            lead: 'Fréquence, Heures ou Euros.',
            text: 'Recensez sur une période fixe (ex. 6 mois) les incidents, rebuts ou dépenses, en privilégiant l’impact financier (€) ou les heures perdues plutôt que le simple nombre.',
          },
        ],
      },
      {
        stepTitle: '2. Trier par ordre décroissant et calculer le cumul %',
        bullets: [
          {
            lead: 'Construire le tableau.',
            text: 'Rangez les catégories de la plus lourde à la plus faible, calculez le % de chaque ligne puis additionnez le % cumulé de haut en bas.',
          },
        ],
      },
      {
        stepTitle: '3. Tracer le seuil des 80 % et agir sur la Classe A',
        bullets: [
          {
            lead: 'Lancer les actions ciblées.',
            text: 'Tracez la ligne horizontale à 80 % : les barres situées avant ce croisement constituent votre priorité immédiate (à creuser par 8D/Ishikawa ou AMDEC).',
          },
        ],
        linkedConcepts: [
          { conceptId: 'ishikawa', label: 'Analyser la cause n° 1 (8D / 5M)' },
          { conceptId: 'kraljic', label: 'Croiser avec Kraljic (Achats)' },
        ],
      },
    ],
    industrialExample:
      'Sur un parc de 1 799 buses, 3 tranches de longueurs (111–341 mm) représentent plus de 65 % des volumes : optimiser d’abord ces tranches capture l’essentiel des gains.',
    pitfallToAvoid:
      'Compter uniquement le nombre d’occurrences sans pondérer par la gravité ou le coût (10 vis manquantes coûtent bien moins cher qu’1 corps de buse rebuté après traitement).',
    relatedConcepts: [
      {
        conceptId: 'kraljic',
        label: 'Matrice de Kraljic',
        relation: 'Aval',
        summary: 'Croise la valeur ABC avec le risque marché fournisseur.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC',
        relation: 'Aval',
        summary: 'Cible les sous-ensembles prioritaires à analyser en profondeur.',
      },
      {
        conceptId: 'ishikawa',
        label: 'Ishikawa 5M / 8D',
        relation: 'Aval',
        summary: 'Recherche la cause racine du défaut n° 1 identifié par Pareto.',
      },
    ],
  },
  {
    id: 'ishikawa',
    name: '8D, Ishikawa (5M), 5 Pourquoi & Rapport A3',
    shortName: '8D · Ishikawa 5M · 5P',
    category: 'Lean & Résolution',
    visualKey: 'ishikawa',
    standardRef: 'Méthode 8D · Diagramme d’Ishikawa · A3 Toyota',
    tagline: 'Éradiquer une non-conformité jusqu’à sa cause racine vérifiée et empêcher la récidive',
    definition:
      'Démarche complète de résolution de problème combinant la structure 8D (8 étapes du confinement client à la clôture), le diagramme d’Ishikawa 5M (explorer toutes les pistes) et les 5 Pourquoi (creuser jusqu’à la cause racine).',
    whatIsItFor:
      'Elle sert à résoudre définitivement un problème qualité ou client au lieu de poser un pansement temporaire : on sécurise d’abord le client, on trouve la vraie cause racine sans accuser au hasard, et on verrouille le process pour que le défaut ne revienne jamais.',
    benefits: [
      'Stopper immédiatement l’hémorragie chez le client dès les premières heures (tri D3).',
      'Balayer 100 % des causes possibles (Matière, Machine, Méthode, Milieu, Main-d’œuvre) sans biais.',
      'Capitaliser la solution dans les gammes et AMDEC sur une fiche A3 claire.',
    ],
    whenToUse:
      'Dès qu’une non-conformité grave (FNC), une réclamation client ou une dérive machine récurrente apparaît.',
    keyFormulaOrRule:
      'Sécuriser (D3) → Explorer 5M (Ishikawa) → Creuser (5 Pourquoi) → Prouver (essai/ANOVA) → Pérenniser (Standard/AMDEC)',
    implementationGuide: [
      {
        stepTitle: '1. D1–D3 : Former l’équipe, décrire le défaut et sécuriser',
        bullets: [
          {
            lead: 'D1–D2 : Faits exacts.',
            text: 'Constituez une petite équipe terrain (opérateur, régleur, qualité) et décrivez le défaut sans interprétation avec le QQOQCCP.',
          },
          {
            lead: 'D3 : Action de confinement immédiate.',
            text: 'Bloquez et triez les stocks, en-cours et livraisons en transit pour protéger le client dans les 24 h.',
          },
        ],
        linkedConcepts: [{ conceptId: 'qqoqccp', label: 'Décrire le problème (QQOQCCP)' }],
      },
      {
        stepTitle: '2. D4 : Explorer les 5M (Ishikawa) et creuser les 5 Pourquoi',
        bullets: [
          {
            lead: 'Diagramme d’Ishikawa (5M).',
            text: 'Brainstormez toutes les causes potentielles sur les 5 branches : Matière, Machine, Méthode, Milieu, Main-d’œuvre.',
          },
          {
            lead: '5 Pourquoi sur la piste retenue.',
            text: 'Posez la question « Pourquoi ? » 5 fois de suite sur la cause suspecte jusqu’à trouver le défaut d’organisation, de gamme ou de conception (et vérifiez-la par un test ou ANOVA).',
          },
        ],
        linkedConcepts: [{ conceptId: 'anova', label: 'Prouver par test / ANOVA' }],
      },
      {
        stepTitle: '3. D5–D6 : Choisir, tester et déployer l’action corrective',
        bullets: [
          {
            lead: 'Vérifier l’efficacité.',
            text: 'Testez la solution sur un lot pilote, mesurez que le défaut disparaît totalement, puis déployez-la et levez le tri D3.',
          },
        ],
      },
      {
        stepTitle: '4. D7–D8 : Standardiser, mettre à jour l’AMDEC et féliciter',
        bullets: [
          {
            lead: 'Empêcher toute récidive.',
            text: 'Mettez à jour plans, gammes, fiches de poste 5S et le tableau AMDEC (D7), puis synthétisez sur une fiche A3 partagée avec l’équipe (D8).',
          },
        ],
        linkedConcepts: [
          { conceptId: 'amdec', label: 'Mettre à jour l’AMDEC' },
          { conceptId: 'smed', label: 'Standardiser au poste (5S)' },
        ],
      },
    ],
    industrialExample:
      'Fuite au nez de buse chez un client : 5M pointe « Méthode & Machine » → 5 Pourquoi révèle l’absence de contrôle de la cote de précharge à froid (-0,25 mm) avant montage.',
    pitfallToAvoid:
      'S’arrêter au premier « erreur opérateur » au lieu de demander « Pourquoi l’opérateur a-t-il pu monter la pièce dans le mauvais sens ? » (absence de détrompeur).',
    relatedConcepts: [
      {
        conceptId: 'qqoqccp',
        label: 'QQOQCCP (D2)',
        relation: 'Amont',
        summary: 'Pose factuellement le problème avant de lancer les 5M.',
      },
      {
        conceptId: 'anova',
        label: 'ANOVA / Essai Comparatif',
        relation: 'Complément',
        summary: 'Vérifie objectivement que la cause suspecte explique bien la variance.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC (D7 Capitalisation)',
        relation: 'Aval',
        summary: 'Met à jour les modes de défaillance et barrières de détection pour éviter la récidive.',
      },
    ],
  },
  {
    id: 'smed',
    name: 'Lean Atelier : 5S, SMED & Kanban',
    shortName: '5S · SMED · Kanban',
    category: 'Lean & Résolution',
    visualKey: 'smed',
    tagline: 'Organiser le poste (5S), accélérer les changements de série (SMED) et tirer les flux (Kanban)',
    definition:
      'Triptyque opérationnel d’atelier : les 5S éliminent les pertes de recherche et sécurisent le poste, le SMED réduit drastiquement le temps d’arrêt lors des changements de série, et le Kanban déclenche le réapprovisionnement selon la consommation réelle.',
    whatIsItFor:
      'Ces 3 principes servent à rendre l’atelier fluide, propre et réactif au quotidien : moins de temps perdu à chercher des outils ou brides (5S), des changements de série rapides permettant de petites séries sans perte de capacité (SMED), et zéro rupture de consommables (Kanban).',
    benefits: [
      'Gagner immédiatement 15 à 30 % de capacité machine utile (TRS) sans acheter de machine.',
      'Rendre toute anomalie visible en 3 secondes (outils manquants, fuite, hors standard).',
      'Supprimer les ruptures et surstocks sur les composants courants par boucles visuelles.',
    ],
    whenToUse:
      'Dès que les changements d’outillage CNC/presse dépassent 20–30 min, que les postes sont encombrés ou qu’on manque régulièrement de composants simples.',
    keyFormulaOrRule:
      '5S (Trier, Ranger, Nettoyer, Standardiser, Pérenniser) · SMED (Séparer Interne/Externe → Convertir en Externe)',
    implementationGuide: [
      {
        stepTitle: '1. Déployer le 5S sur le poste pilote',
        bullets: [
          {
            lead: '1. Trier (Seiri) & 2. Ranger (Seiton).',
            text: 'Évacuez tout ce qui ne sert pas sur le poste, puis donnez une place fixe, repérée par mousse/ombre et étiquetée, aux outils et gabarits fréquents.',
          },
          {
            lead: '3. Nettoyer (Seiso), 4. Standardiser, 5. Maintenir.',
            text: 'Nettoyez pour inspecter l’état machine, affichez une photo standard « poste conforme » et faites un audit rapide hebdomadaire.',
          },
        ],
      },
      {
        stepTitle: '2. Appliquer la méthode SMED sur le changement de série',
        bullets: [
          {
            lead: 'Observer et chronométrer un changement complet.',
            text: 'Listez toutes les opérations effectuées et séparez les tâches Internes (machine obligatoirement arrêtée) des tâches Externes (faisables machine en marche).',
          },
          {
            lead: 'Convertir l’Interne en Externe & simplifier.',
            text: 'Préparez outils, plans et pré-réglages sur chariot avant la fin de la série précédente, puis remplacez les vis longues par des bridages rapides / zéro-point.',
          },
        ],
      },
      {
        stepTitle: '3. Mettre en boucle Kanban les composants courants',
        bullets: [
          {
            lead: 'Dimensionner les bacs doubles.',
            text: 'Calculez le seuil par Bac = (Consommation/jour × Délai réappro) + Sécurité. Quand le bac 1 est vide, l’étiquette déclenche le réapprovisionnement pendant que l’opérateur consomme le bac 2.',
          },
        ],
        linkedConcepts: [
          { conceptId: 'vsm', label: 'Cibler le goulet via VSM' },
          { conceptId: 'kraljic', label: 'Choisir les articles Simples (Kraljic)' },
        ],
      },
    ],
    industrialExample:
      'Pré-réglage des porte-outils hors machine + chariot 5S + bridage zéro-point sur tour CNC : changement de série réduit de 45 min à 14 min (−69 % d’arrêt).',
    pitfallToAvoid:
      'Réduire le 5S à un simple « grand coup de balai » ponctuel sans emplacements repérés ni standard affiché, ou faire du SMED sur une machine qui n’est pas un goulet.',
    relatedConcepts: [
      {
        conceptId: 'vsm',
        label: 'VSM (Temps de traversée)',
        relation: 'Amont',
        summary: 'Repère sur quel poste goulet le gain SMED réduit réellement le Lead Time.',
      },
      {
        conceptId: 'kraljic',
        label: 'Kraljic (Articles Simples)',
        relation: 'Complément',
        summary: 'Définit les familles adaptées à une boucle Kanban atelier.',
      },
      {
        conceptId: 'msp',
        label: 'MSP (1ère pièce)',
        relation: 'Complément',
        summary: 'Garantit un redémarrage centré après changement rapide SMED.',
      },
    ],
  },
  {
    id: 'doe',
    name: 'Plan d’Expériences (DOE · Plans Factoriels & Taguchi)',
    shortName: 'Plan d’expériences (DOE)',
    category: 'Qualité & Risques (AMDEC / MSP)',
    visualKey: 'doe',
    standardRef: 'Méthode Taguchi · Plans factoriels 2^k / L4–L9',
    tagline: 'Trouver les réglages optimaux et les interactions influentes en un minimum d’essais',
    definition:
      'Méthode statistique d’organisation rationnelle des essais faisant varier simultanément plusieurs paramètres (facteurs) selon une matrice orthogonale équilibrée afin de mesurer leur effet propre et leurs interactions.',
    whatIsItFor:
      'Il sert à remplacer les essais « un paramètre à la fois » (longs, coûteux et aveugles aux interactions) : en 4 à 8 essais structurés au lieu de 27, on découvre quels réglages pilotent vraiment la qualité et quelle combinaison donne le meilleur résultat.',
    benefits: [
      'Diviser par 3 à 5 le nombre de prototypes ou d’heures de banc d’essai nécessaires.',
      'Détecter les interactions cachées entre 2 paramètres (ex. puissance collier × pas de spire).',
      'Fournir des réglages robustes qui restent bons malgré la dispersion matière ou atelier.',
    ],
    whenToUse:
      'Lors de la mise au point d’un procédé complexe (chauffe buse, usinage, injection, collage), quand plusieurs facteurs peuvent jouer en même temps.',
    keyFormulaOrRule:
      'Plan complet 2^k (ex. 3 facteurs × 2 niveaux = 8 essais) ou Taguchi L4 / L8 / L9 · Analyse des effets + confirmation',
    implementationGuide: [
      {
        stepTitle: '1. Définir la réponse mesurable Y et choisir les facteurs X',
        bullets: [
          {
            lead: 'Fixer un indicateur chiffré Y.',
            text: 'Choisissez une grandeur objective à optimiser (ex. ΔT min/max °C, rugosité Ra, taux de fuite, temps de cycle).',
          },
          {
            lead: 'Borner les facteurs et niveaux (−1 / +1).',
            text: 'Sélectionnez les 2 à 4 paramètres les plus probables (via brainstorming ou Ishikawa) avec un niveau Bas (−1) et un niveau Haut (+1) réalistes.',
          },
        ],
        linkedConcepts: [{ conceptId: 'ishikawa', label: 'Lister les facteurs candidats (5M)' }],
      },
      {
        stepTitle: '2. Construire la matrice d’essais orthogonale',
        bullets: [
          {
            lead: 'Choisir le plan adapté.',
            text: 'Utilisez un plan L4 (3 facteurs, 4 essais), 2^2 (2 facteurs, 4 essais) ou 2^3 / L8 (3 facteurs avec interactions, 8 essais).',
          },
          {
            lead: 'Randomiser l’ordre de passage.',
            text: 'Mélangez l’ordre d’exécution des essais pour éviter qu’une dérive temporelle (échauffement machine) ne fausse les résultats.',
          },
        ],
      },
      {
        stepTitle: '3. Réaliser les essais, calculer les effets et vérifier par ANOVA',
        bullets: [
          {
            lead: 'Calculer l’effet moyen de chaque facteur.',
            text: 'Pour chaque facteur, calculez (Moyenne des Y au niveau +1) − (Moyenne des Y au niveau −1) : les plus grands écarts désignent les facteurs majeurs.',
          },
          {
            lead: 'Valider la significativité.',
            text: 'Vérifiez par ANOVA ou répétition que l’effet dépasse le bruit de mesure.',
          },
        ],
        linkedConcepts: [{ conceptId: 'anova', label: 'Tester les écarts (ANOVA)' }],
      },
      {
        stepTitle: '4. Lancer l’essai de confirmation et figer le standard',
        bullets: [
          {
            lead: 'Vérifier la prédiction sur le terrain.',
            text: 'Appliquez la combinaison optimale prédite par le DOE sur 3 à 5 pièces de confirmation, puis verrouillez les tolérances en MSP / gamme.',
          },
        ],
        linkedConcepts: [{ conceptId: 'msp', label: 'Verrouiller la tolérance en MSP' }],
      },
    ],
    industrialExample:
      'Optimisation chauffe buse Ø37 (longueur 341 mm) par DOE 2^3 : Facteur A = Espacement spires (5 vs 12 mm), Facteur B = Position THC (23 % vs 50 %), Facteur C = Isolant moule (Sans vs Avec) → en 8 essais seulement, ΔT chute de 68 °C à 14 °C.',
    pitfallToAvoid:
      'Faire varier les niveaux de manière trop timide (on ne voit rien dans le bruit) ou oublier de faire l’essai final de confirmation.',
    relatedConcepts: [
      {
        conceptId: 'ishikawa',
        label: 'Ishikawa 5M',
        relation: 'Amont',
        summary: 'Sélectionner les 3 ou 4 facteurs physiques les plus suspects avant de bâtir le DOE.',
      },
      {
        conceptId: 'anova',
        label: 'ANOVA (Test F)',
        relation: 'Complément',
        summary: 'Prouver mathématiquement quels facteurs du DOE sont statistiquement significatifs.',
      },
      {
        conceptId: 'msp',
        label: 'MSP · Cp / Cpk',
        relation: 'Aval',
        summary: 'Surveiller en série la stabilité du réglage optimal trouvé par le DOE.',
      },
    ],
  },
  {
    id: 'equipe_raci',
    name: 'Équipe Projet & Matrice RACI (Rôles, Compétences & Gouvernance)',
    shortName: 'Équipe Projet · RACI',
    category: 'Cadrage & Analyse Fonctionnelle',
    visualKey: 'equipe_raci',
    standardRef: 'Management de Projet · Règle des 5T & Matrice RACI',
    tagline: 'Choisir les bons profils et clarifier qui Fait (R), qui Valide (A), qui Conseille (C) et qui est Informé (I)',
    definition:
      'Méthode de structuration d’équipe projet combinant la sélection par compétences complémentaires (4 à 7 acteurs clés) et la matrice RACI qui attribue sans ambiguïté les responsabilités sur chaque livrable.',
    whatIsItFor:
      'Elle sert à éviter les équipes « trop grosses où personne ne décide » ou au contraire les projets menés dans son coin sans le terrain : elle garantit d’avoir les bonnes compétences dès le jour 1 et zéro zone grise sur qui réalise et qui valide.',
    benefits: [
      'Éviter les oublis et doublons (« je pensais que c’était le BE / l’atelier qui s’en occupait »).',
      'Intégrer le terrain (régleur, opérateur, acheteur, qualité) avant de figer des choix irréversibles.',
      'Accélérer les décisions grâce à un unique responsable d’approbation (A) par tâche.',
    ],
    whenToUse:
      'Au démarrage d’un nouveau projet industriel, d’un chantier méthodes/ERP, d’une AMDEC ou d’une résolution 8D (étape D1).',
    keyFormulaOrRule:
      'Règle d’or RACI : Exactement 1 seul « A » (Décideur) et au moins 1 « R » (Réalisateur) sur chaque ligne · Taille cœur : 4 à 7 personnes',
    pillars: [
      { title: 'R — Réalisateur', detail: 'La ou les personnes qui produisent concrètement l’action ou le livrable.' },
      { title: 'A — Approbateur (Unique)', detail: 'Le décideur final responsable du résultat (1 seul A par ligne, jamais 2).' },
      { title: 'C / I — Consulté / Informé', detail: 'Experts sollicités avant décision (C) et parties tenues au courant après (I).' },
    ],
    implementationGuide: [
      {
        stepTitle: '1. Partir du besoin et des compétences requises (APS)',
        bullets: [
          {
            lead: 'Lister les domaines impactés.',
            text: 'À partir de l’APS, identifiez les métiers touchés : Conception/BE, Méthodes, Production/Régleur, Qualité, Achats, Maintenance ou Client.',
          },
        ],
        linkedConcepts: [{ conceptId: 'aps', label: 'Cadrer le périmètre (APS)' }],
      },
      {
        stepTitle: '2. Sélectionner le noyau dur (4 à 7 personnes) + Sponsor',
        bullets: [
          {
            lead: 'Privilégier les acteurs terrain légitimes.',
            text: 'Choisissez des profils qui connaissent réellement la pièce/machine (pas seulement des managers) et nommez 1 Pilote + 1 Sponsor décisionnaire.',
          },
          {
            lead: 'Éviter le comité surdimensionné.',
            text: 'Gardez 4 à 7 membres permanents ; les autres experts n’interviennent que ponctuellement en statut Consulté (C).',
          },
        ],
      },
      {
        stepTitle: '3. Construire et auditer la Matrice RACI',
        bullets: [
          {
            lead: 'Vérifier chaque ligne horizontalement.',
            text: 'Assurez-vous qu’il y a 1 seul « A » (sinon personne ne tranche) et au moins 1 « R » (sinon rien n’avance).',
          },
          {
            lead: 'Vérifier chaque colonne verticalement.',
            text: 'Si une personne cumule trop de « R », rééquilibrez la charge avant le lancement.',
          },
        ],
        linkedConcepts: [{ conceptId: 'bpm', label: 'Relier aux couloirs BPM' }],
      },
    ],
    industrialExample:
      'Lancement d’une nouvelle gamme buse : Pilote Méthodes (R sur gamme), Responsable Indu (A), Régleur CNC + Contrôleur Qualité (C sur faisabilité et tampons), Acheteur + ADV (I sur date série).',
    pitfallToAvoid:
      'Mettre 12 personnes en réunion par politesse ou nommer deux « A » sur la même tâche (ce qui crée systématiquement un blocage de décision).',
    relatedConcepts: [
      {
        conceptId: 'aps',
        label: 'APS (Cadrage 0)',
        relation: 'Amont',
        summary: 'Définit le périmètre et les enjeux avant de sélectionner les membres de l’équipe.',
      },
      {
        conceptId: 'bpm',
        label: 'BPM · Swimlanes',
        relation: 'Complément',
        summary: 'Traduit les rôles RACI en couloirs opérationnels dans le flux entre services.',
      },
      {
        conceptId: 'amdec',
        label: 'AMDEC (Règle des 5T)',
        relation: 'Aval',
        summary: 'La constitution de l’équipe (Team) est le premier « T » indispensable de l’AMDEC.',
      },
    ],
  },
  {
    id: 'securite_risques',
    name: 'Analyse des Risques Sécurité (ISO 12100 · Consignation LOTO · Ergonomie)',
    shortName: 'Sécurité · ISO 12100 & LOTO',
    category: 'Qualité & Risques (AMDEC / MSP)',
    visualKey: 'securite_risques',
    standardRef: 'Norme ISO 12100 · Principes Généraux de Prévention (L.4121-2)',
    tagline: 'Repérer les dangers machines/atelier et hiérarchiser la prévention : Supprimer → Protéger → EPI',
    definition:
      'Démarche réglementaire et technique d’identification des phénomènes dangereux (mécaniques, thermiques, pression, électriques, chimiques, TMS), d’évaluation de la criticité et de mise en place de barrières hiérarchisées.',
    whatIsItFor:
      'Elle sert à éviter tout accident grave lors de la production, du réglage ou de la maintenance (brûlures à 250–350 °C, projection polymère sous pression, écrasement broche/presse, électrocution) en agissant d’abord sur la conception et la protection collective avant les consignes.',
    benefits: [
      'Protéger physiquement les opérateurs, régleurs et équipes maintenance.',
      'Sécuriser les phases hors-production (réglage, débourrage, maintenance) via la consignation LOTO.',
      'Respecter la hiérarchie légale de prévention et alimenter le Document Unique (DUERP).',
    ],
    whenToUse:
      'Lors de l’installation ou modification d’une machine/banc d’essai, de la création d’un poste, après un presqu’accident ou lors d’une AMDEC Sécurité.',
    keyFormulaOrRule:
      'Hiérarchie stricte : 1. Supprimer le danger à la source > 2. Protection collective & LOTO > 3. Signalisation, formation & EPI',
    pillars: [
      { title: 'Niveau 1 · Suppression intrinsèque', detail: 'Supprimer le danger par conception (baisser pression/T°, capoter l’énergie, ergonomie).' },
      { title: 'Niveau 2 · Protection collective & LOTO', detail: 'Carters asservis, barrières immatérielles, aspiration fumées, cadenas consignation.' },
      { title: 'Niveau 3 · Information & EPI', detail: 'Pictogrammes, modes opératoires, gants thermiques, visière anti-projection (dernier rempart).' },
    ],
    implementationGuide: [
      {
        stepTitle: '1. Observer toutes les phases de vie du poste ou de la machine',
        bullets: [
          {
            lead: 'Ne pas regarder que la production normale.',
            text: 'Listez les dangers en production, mais surtout en réglage, changement de série, purge/débourrage à chaud, nettoyage et maintenance.',
          },
          {
            lead: 'Balayer les familles de dangers.',
            text: 'Mécanique (happement, écrasement), Thermique (brûlure buse 300 °C), Pression/Projection (polymère 1 000 bar), Électrique, Chimique/Fumées et TMS.',
          },
        ],
      },
      {
        stepTitle: '2. Évaluer la gravité et l’exposition au risque',
        bullets: [
          {
            lead: 'Coter Gravité × Probabilité × Évitement.',
            text: 'Estimez la gravité potentielle (blessure légère vs irréversible/mortelle), la fréquence d’exposition en zone dangereuse et la possibilité d’éviter le danger à temps.',
          },
        ],
      },
      {
        stepTitle: '3. Appliquer les barrières dans l’ordre hiérarchique (ISO 12100)',
        bullets: [
          {
            lead: '1. Prévention intrinsèque → 2. Protection collective.',
            text: 'Éliminez d’abord la source ou isolez physiquement la zone (carter interverrouillé, écran pare-projection, extraction).',
          },
          {
            lead: 'Procédure LOTO (Consignation / Déconsignation).',
            text: 'Avant toute intervention maintenance/câblage, imposez les 5 étapes : Séparer → Condamner par cadenas individuel → Signaler → Vérifier absence de tension/pression (VAT) → Délimiter.',
          },
          {
            lead: '3. EPI et consignes en complément final.',
            text: 'Complétez par les EPI obligatoires (gants Kevlar, visière, chaussures) et affichez les points de vigilance au poste (5S sécurité).',
          },
        ],
        linkedConcepts: [
          { conceptId: 'amdec', label: 'Croiser avec AMDEC Sécurité (G ≥ 9)' },
          { conceptId: 'smed', label: 'Intégrer au standard poste 5S' },
        ],
      },
    ],
    industrialExample:
      'Intervention sur banc chauffe buse ou presse à injecter : Purge de pression résiduelle + refroidissement < 50 °C ou écrans anti-projection + consignation électrique cadenassée (LOTO) avant toute dépose collier/thermocouple.',
    pitfallToAvoid:
      'Se contenter d’écrire « porter des gants et faire attention » face à un risque grave au lieu de poser un carter, une procédure de purge ou un cadenas de consignation.',
    relatedConcepts: [
      {
        conceptId: 'amdec',
        label: 'AMDEC (Gravité G ≥ 9)',
        relation: 'Complément',
        summary: 'Toute défaillance menaçant l’intégrité humaine impose G = 9–10 et action immédiate.',
      },
      {
        conceptId: 'smed',
        label: '5S & Standard Poste',
        relation: 'Aval',
        summary: 'Ancre les vérifications sécurité, emplacements EPI et cadenas LOTO au poste.',
      },
      {
        conceptId: 'equipe_raci',
        label: 'Équipe & RACI',
        relation: 'Amont',
        summary: 'Désigne clairement le chargé de consignation et le valideur sécurité (HSE / Atelier).',
      },
    ],
  },
];

export const METHOD_SCENARIOS: MethodScenario[] = [
  {
    id: 'control-part-process',
    situationTitle: 'Je dois contrôler la fabrication d’une pièce & son processus',
    userPromptExample: '« Je dois sécuriser et contrôler une pièce usinée/assemblée et son process de fabrication »',
    domainLabel: 'Qualité · Méthodes · Industrialisation',
    summary:
      'Enchaînement structuré en 5 étapes pour passer du cadrage du besoin (Bête à cornes, Pieuvre, APS) à la gamme de contrôle sous maîtrise statistique (AMDEC, ANOVA, MSP).',
    steps: [
      {
        id: 'cp-1',
        stepNumber: '01',
        title: 'Cadrer le besoin & les fonctions critiques (Bête à cornes, Pieuvre, APS)',
        roleSummary: 'Méthodes / Qualité',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'bete_a_corne', label: 'Bête à cornes' },
          { conceptId: 'pieuvre', label: 'Pieuvre (FP/FC)' },
          { conceptId: 'aps', label: 'APS · QQOQCCP' },
        ],
        objective:
          'Définir précisément à qui sert la pièce, ses fonctions FP/FC chiffrées, les cotes fonctionnelles critiques et le périmètre IN/OUT avant de rédiger la gamme.',
        checklist: [
          'Rassembler plan 2D/3D, tolérances critiques (ISO GPS) et historique FNC/SAV.',
          'Formuler les fonctions FP/FC via la Bête à cornes et le Diagramme Pieuvre (ex. étanchéité 1 000 bar).',
          'Valider les critères d’acceptation dans l’APS avant de lancer l’AMDEC.',
        ],
        concreteExample:
          'Corps de buse B Ø37 : fonctions critiques identifiées = guider et étancher la résine à 1 000 bar (alésage Ø21 H7, L_CB ±0,02 mm à froid, portée embout).',
        deliverable: 'Bête à cornes + Pieuvre + Liste des Caractéristiques Critiques (CTC)',
        trapToAvoid:
          'Contrôler 30 cotes non fonctionnelles au pied à coulisse tout en oubliant la cote critique d’étanchéité.',
      },
      {
        id: 'cp-2',
        stepNumber: '02',
        title: 'Cartographier le flux de fabrication & points de mesure (BPM)',
        roleSummary: 'Méthodes / Atelier',
        durationHint: '0,5–1 jour',
        tools: [
          { conceptId: 'bpm', label: 'BPM · Swimlanes' },
          { conceptId: 'vsm', label: 'VSM Flux' },
        ],
        objective:
          'Visualiser chaque opération dans l’ordre réel (Débit → CNC → Traitement → Métrologie → Montage), les responsables et les passages ERP.',
        checklist: [
          'Tracer les étapes et points de contrôle intermédiaires (auto-contrôle vs contrôle volant vs métrologie).',
          'Repérer où une non-conformité serait irréversible (ex. après traitement thermique ou frettage).',
          'Vérifier la circulation de l’ordre de fabrication et fiche suiveuse dans l’ERP.',
        ],
        concreteExample:
          'Placer le contrôle Ø21 et concentricité AVANT le traitement thermique / frettage pour ne pas valoriser une pièce déjà hors cote.',
        deliverable: 'Logigramme / BPMN du processus avec jalons de contrôle',
        trapToAvoid:
          'Ne contrôler qu’en bout de ligne une fois toute la valeur ajoutée consommée.',
      },
      {
        id: 'cp-3',
        stepNumber: '03',
        title: 'Analyser les risques de dérive & hiérarchiser (AMDEC + Pareto)',
        roleSummary: 'Méthodes / BE / Régleurs',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'amdec', label: 'AMDEC Processus (IPR)' },
          { conceptId: 'pareto', label: 'Pareto FNC' },
        ],
        objective:
          'Lister ce qui peut dériver à chaque opération (usure plaquette, flexion outil, serrage mandrin, erreur opérateur) et traiter les IPR ≥ 100.',
        checklist: [
          'Coter Gravité, Occurrence et Détection pour chaque mode de défaillance.',
          'Croiser avec le Pareto des rebuts passés sur pièces similaires.',
          'Ajouter des détrompeurs physiques (Poka-Yoke) ou réglages bornés sur les risques majeurs.',
        ],
        concreteExample:
          'Risque de flexion barre/foret profond Ø21 (IPR 144) → imposition d’un cycle brise-copeaux + contrôle concentricité 1ère pièce.',
        deliverable: 'Tableau AMDEC Processus + Plan d’actions réduction IPR',
        trapToAvoid:
          'Mettre la même fréquence de contrôle partout au lieu de concentrer la surveillance sur les hauts IPR.',
      },
      {
        id: 'cp-4',
        stepNumber: '04',
        title: 'Valider la capabilité & tester les écarts (ANOVA + MSP)',
        roleSummary: 'Qualité / Métrologie',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'anova', label: 'ANOVA (Machines/Lots)' },
          { conceptId: 'msp', label: 'MSP · Cp / Cpk' },
        ],
        objective:
          'Prouver statistiquement que le procédé tient la tolérance (Cpk ≥ 1,33) et qu’il n’y a pas d’écart caché entre machines, équipes ou lots.',
        checklist: [
          'Mesurer 30 pièces consécutives et calculer Cp / Cpk sur les cotes critiques.',
          'Réaliser une ANOVA si plusieurs CNC, moules ou sous-traitants fabriquent la même pièce.',
          'Ajuster les bornes de carte de contrôle et calibrer les moyens de mesure.',
        ],
        concreteExample:
          'ANOVA sur 3 lots de tubes frettés : détection d’un écart significatif (F = 6,8 · p < 0,01) entre fournisseur EU et CN → ajustement du serrage de référence.',
        deliverable: 'Rapport de capabilité (Cp/Cpk) + Verdict ANOVA inter-sources',
        trapToAvoid:
          'Valider un processus sur 2 ou 3 pièces « bonnes » au démarrage sans vérifier la dispersion sur série.',
      },
      {
        id: 'cp-5',
        stepNumber: '05',
        title: 'Déployer la gamme de contrôle, standards & boucle FNC (5S / 8D)',
        roleSummary: 'Production / Qualité',
        durationHint: 'Continu',
        tools: [
          { conceptId: 'smed', label: '5S & Standard Poste' },
          { conceptId: 'ishikawa', label: '8D / 5M si dérive' },
        ],
        objective:
          'Rendre le contrôle simple, rapide et répétable au poste (tampons Entre/N’entre pas, visuels clairs) et définir la réaction immédiate en cas d’écart.',
        checklist: [
          'Rédiger la gamme de contrôle visuelle (fréquence, instrument étalonné, seuils verts/rouges).',
          'Installer le poste en 5S (gabarits dédiés à portée de main).',
          'Définir la règle d’escalade 8D / FNC en cas de point hors carte.',
        ],
        concreteExample:
          'Tampon lisse Ø21 H7 + comparateur longueur L_CB avec fiche réflexe « si > +0,015 mm : vérifier usure plaquette + décalage correcteur ».',
        deliverable: 'Gamme de contrôle validée + Plan de surveillance série',
        trapToAvoid:
          'Laisser des consignes ambiguës sans définir qui arrête la machine et comment isoler le lot.',
      },
    ],
  },
  {
    id: 'quality-incident',
    situationTitle: 'Une non-conformité ou réclamation client survient (FNC / SAV)',
    userPromptExample: '« J’ai une fuite, un rebut récurrent ou un écart dimensionnel en série »',
    domainLabel: 'Résolution de Problèmes · Qualité',
    summary:
      'Parcours rapide de confinement puis d’éradication définitive de la cause racine sans bricolage.',
    steps: [
      {
        id: 'qi-1',
        stepNumber: '01',
        title: 'Sécuriser & factualiser (QQOQCCP + APS + D1–D3)',
        roleSummary: 'Qualité / Atelier',
        durationHint: '< 24 h',
        tools: [
          { conceptId: 'qqoqccp', label: 'QQOQCCP (D2)' },
          { conceptId: 'aps', label: 'APS Factuel' },
          { conceptId: 'ishikawa', label: '8D · D1–D3' },
        ],
        objective: 'Protéger immédiatement le client (tri du stock/encours) et décrire le défaut sans interprétation.',
        checklist: [
          'Bloquer et trier les pièces en stock, en cours et en transit.',
          'Quantifier combien de pièces touchées, sur quel lot et quelle machine via QQOQCCP.',
        ],
        concreteExample:
          'Isoler le lot de 40 buses présentant une marque sur cône d’étanchéité avant expédition client.',
        deliverable: 'Lot bloqué + Fiche D1–D3 QQOQCCP',
        trapToAvoid: 'Modifier un réglage machine avant même d’avoir conservé une pièce défectueuse témoin.',
      },
      {
        id: 'qi-2',
        stepNumber: '02',
        title: 'Explorer toutes les pistes (Ishikawa 5M + Pareto)',
        roleSummary: 'Méthodes / Régleurs',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'ishikawa', label: 'Ishikawa 5M' },
          { conceptId: 'pareto', label: 'Pareto Historique' },
        ],
        objective: 'Balayer Matière, Machine, Méthode, Milieu, Main-d’œuvre sans oublier de facteur caché.',
        checklist: [
          'Réunir opérateur, régleur et méthodes devant la pièce.',
          'Vérifier matière, outillage, programme CNC, température atelier et gamme.',
        ],
        concreteExample:
          'Le 5M identifie à la fois une température d’huile hydraulique élevée (Milieu) et une tolérance de jeu trop large (Méthode).',
        deliverable: 'Diagramme 5M pondéré par probabilité',
        trapToAvoid: 'Se focaliser uniquement sur l’humain et ignorer les dérives machine ou matière.',
      },
      {
        id: 'qi-3',
        stepNumber: '03',
        title: 'Prouver la cause racine (5 Pourquoi + ANOVA)',
        roleSummary: 'Méthodes / Banc Essais',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'ishikawa', label: '5 Pourquoi' },
          { conceptId: 'anova', label: 'ANOVA / Essai' },
        ],
        objective: 'Reproduire le défaut ou prouver statistiquement quel paramètre explique la variance.',
        checklist: [
          'Enchaîner 5 Pourquoi jusqu’à la défaillance système ou méthode.',
          'Tester par essai comparatif / ANOVA (ex. ancien lot vs nouveau lot).',
        ],
        concreteExample:
          'L’ANOVA confirme que la variabilité provient du fournisseur de joints (F = 9,4) et non du tour CNC.',
        deliverable: 'Cause racine prouvée par essai ou statistique',
        trapToAvoid: 'Appliquer 4 correctifs en même temps sans savoir lequel résout réellement le problème.',
      },
      {
        id: 'qi-4',
        stepNumber: '04',
        title: 'Corriger durablement & capitaliser (A3 + AMDEC)',
        roleSummary: 'Méthodes / BE',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'ishikawa', label: 'Rapport A3 · D8' },
          { conceptId: 'amdec', label: 'Mise à jour AMDEC' },
        ],
        objective: 'Verrouiller la solution dans les standards CAO/ERP et vérifier son efficacité sur 30 jours.',
        checklist: [
          'Mettre à jour plan, gamme ERP et grille AMDEC.',
          'Synthétiser le retour d’expérience sur une fiche A3 partagée.',
        ],
        concreteExample:
          'Ajout d’une cote de contrôle réception fournisseur + mise à jour du standard SolidWorks.',
        deliverable: 'Fiche A3 clôturée + AMDEC révisée',
        trapToAvoid: 'Clôturer le 8D sans mettre à jour le standard documentaire.',
      },
    ],
  },
  {
    id: 'supplier-sourcing',
    situationTitle: 'Sécuriser un fournisseur ou arbitrer Europe vs Chine',
    userPromptExample: '« Je dois optimiser mes approvisionnements, délais et risques fournisseurs »',
    domainLabel: 'Achats · Supply Chain · Risques',
    summary:
      'Méthode structurée pour segmenter les achats (Kraljic), évaluer la capabilité fournisseur et calibrer les stocks.',
    steps: [
      {
        id: 'ss-1',
        stepNumber: '01',
        title: 'Analyser les dépenses & criticités (APS + Pareto ABC)',
        roleSummary: 'Achats / Méthodes',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'aps', label: 'APS Besoin' },
          { conceptId: 'pareto', label: 'Pareto ABC' },
        ],
        objective: 'Extraire les 20 % de références qui pèsent 80 % du chiffre d’achats ou bloquent l’OTD.',
        checklist: [
          'Classer les articles par montant annuel et par fréquence de rupture.',
          'Mesurer les délais réels (Chine ~2 mois mer / France ou Europe ~2–6 semaines).',
        ],
        concreteExample:
          'Identifier que 12 références d’ébauches et colliers représentent 78 % du risque de retard montage.',
        deliverable: 'Extraction ABC pondérée coût × retard',
        trapToAvoid: 'Comparer uniquement le prix unitaire départ usine sans intégrer transport et rupture.',
      },
      {
        id: 'ss-2',
        stepNumber: '02',
        title: 'Positionner sur la Matrice de Kraljic',
        roleSummary: 'Achats / Direction',
        durationHint: '0,5 jour',
        tools: [{ conceptId: 'kraljic', label: 'Matrice Kraljic' }],
        objective: 'Affecter chaque famille dans un des 4 quadrants et décider la stratégie adaptée.',
        checklist: [
          'Évaluer Impact Marge (Y) et Risque Approvisionnement (X).',
          'Décider : double sourcing (Stratégique), stock tampon (Goulot), mise en concurrence (Levier).',
        ],
        concreteExample:
          'Passer les corps de buse complexes en double sourcing Europe + Chine sécurisé plutôt qu’en mono-source.',
        deliverable: 'Cartographie Kraljic & plan d’action par quadrant',
        trapToAvoid: 'Laisser un fournisseur unique sur un article Stratégique ou Goulot.',
      },
      {
        id: 'ss-3',
        stepNumber: '03',
        title: 'Qualifier le process fournisseur (AMDEC + ANOVA)',
        roleSummary: 'Qualité Fournisseur',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'amdec', label: 'AMDEC Réception' },
          { conceptId: 'anova', label: 'ANOVA Lots' },
        ],
        objective: 'Vérifier que les échantillons initiaux (EI) et les lots série restent homogènes.',
        checklist: [
          'Contrôler la capabilité sur les cotes d’interface (filetage, portée joint).',
          'Comparer lot pilote vs lot série via ANOVA.',
        ],
        concreteExample:
          'Validation des tolérances filetage M36×1,50 et dureté sur acier 1.2312 avant bascule volume.',
        deliverable: 'Rapport EI validé + Plan de contrôle entrée',
        trapToAvoid: 'Valider un fournisseur sur 1 prototype parfait sans auditer son contrôle série.',
      },
      {
        id: 'ss-4',
        stepNumber: '04',
        title: 'Modéliser le flux & le stock de sécurité (BPM + VSM)',
        roleSummary: 'Supply Chain / Ordo',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'bpm', label: 'BPM Flux Appro' },
          { conceptId: 'vsm', label: 'VSM Transit' },
        ],
        objective: 'Caler les seuils de réapprovisionnement dans l’ERP selon les délais de transport réels.',
        checklist: [
          'Paramétrer les points de commande et stocks mini/sécurité.',
          'Suivre les écarts de délai de transit (douane, maritime, routier).',
        ],
        concreteExample:
          'Constitution d’un réservoir de 12 000 pièces sur 8 semaines avant passage en sourcing décalé.',
        deliverable: 'Flux approvisionnement + Seuils sécurité ERP',
        trapToAvoid: 'Oublier le temps de dédouanement et de contrôle réception dans le calcul du point de commande.',
      },
    ],
  },
  {
    id: 'lean-workshop',
    situationTitle: 'Réduire les délais atelier & fluidifier le flux administratif/production',
    userPromptExample: '« Trop d’attentes entre BE, lancement et usinage CNC ; je veux fluidifier »',
    domainLabel: 'Lean · BPM · Performance Atelier',
    summary:
      'Attaquer simultanément les temps de traversée administratifs (BPM) et les goulets physiques atelier (VSM + SMED).',
    steps: [
      {
        id: 'lw-1',
        stepNumber: '01',
        title: 'Mesurer la situation initiale (APS + VSM)',
        roleSummary: 'Méthodes / Ordo',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'aps', label: 'APS' },
          { conceptId: 'vsm', label: 'VSM Actuelle' },
        ],
        objective: 'Mesurer le vrai ratio Valeur Ajoutée / Lead Time total entre commande et expédition.',
        checklist: [
          'Relever les encours devant chaque machine et poste BE.',
          'Chronométrer les temps réels de saisie, réglage et usinage.',
        ],
        concreteExample:
          'Constat de 4 jours perdus entre validation SolidWorks et création gamme dans l’ERP.',
        deliverable: 'Carte VSM état actuel chiffrée',
        trapToAvoid: 'Optimiser un poste qui n’est pas le goulet.',
      },
      {
        id: 'lw-2',
        stepNumber: '02',
        title: 'Éliminer les ressaisies transverses (BPM)',
        roleSummary: 'Méthodes / IT / BE',
        durationHint: '1–2 jours',
        tools: [{ conceptId: 'bpm', label: 'BPM Swimlanes' }],
        objective: 'Fluidifier les transitions entre services et automatiser les passages de données.',
        checklist: [
          'Supprimer les doubles saisies CAO ↔ Access ↔ ERP.',
          'Clarifier les règles de validation « Bon pour lancement ».',
        ],
        concreteExample:
          'Mise en place du flux automatique Nomenclature SolidWorks → Pré-gamme ERP.',
        deliverable: 'Processus BPM cible sans ressaisie',
        trapToAvoid: 'Automatiser un mauvais processus sans l’avoir simplifié d’abord.',
      },
      {
        id: 'lw-3',
        stepNumber: '03',
        title: 'Libérer de la capacité sur le goulet (Pareto + SMED + 5S)',
        roleSummary: 'Atelier / Méthodes',
        durationHint: '2 jours',
        tools: [
          { conceptId: 'pareto', label: 'Pareto Arrêts' },
          { conceptId: 'smed', label: 'SMED + 5S' },
        ],
        objective: 'Transformer les réglages machines arrêtées en préparation externe et standardiser le poste.',
        checklist: [
          'Identifier les 20 % d’arrêts causant 80 % de perte TRS.',
          'Externaliser montage mors/outils et équiper le poste en 5S.',
        ],
        concreteExample:
          'Gain de 30 min par changement de série sur tour CNC grâce à un chariot SMED dédié.',
        deliverable: 'Standard changement de série + Gain TRS mesuré',
        trapToAvoid: 'Ne pas mesurer le temps de réglage avant/après.',
      },
    ],
  },
  {
    id: 'doe-experiments',
    situationTitle: 'Réaliser un plan d’expériences (DOE / Taguchi & ANOVA)',
    userPromptExample: '« Je dois faire un plan d’expériences pour trouver les bons réglages en peu d’essais »',
    domainLabel: 'Essais · Mise au Point · Statistique',
    summary:
      'Méthode complète en 4 étapes pour choisir les facteurs influents, générer une matrice orthogonale (2^k ou Taguchi), analyser les résultats par ANOVA et figer le réglage optimal.',
    steps: [
      {
        id: 'doe-1',
        stepNumber: '01',
        title: 'Cadrer l’objectif Y et sélectionner les facteurs X (QQOQCCP + 5M)',
        roleSummary: 'Méthodes / BE / Essais',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'doe', label: 'Plan d’expériences (DOE)' },
          { conceptId: 'ishikawa', label: 'Ishikawa 5M' },
        ],
        objective: 'Définir la grandeur mesurée à optimiser (Y) et les 2 à 4 paramètres physiques à tester avec leurs bornes Bas/Haut.',
        checklist: [
          'Choisir une réponse chiffrée fiable (ex. ΔT max °C, serrage, rugosité Ra).',
          'Éliminer les facteurs secondaires pour se concentrer sur 2 à 4 facteurs majeurs (niveaux −1 / +1).',
        ],
        concreteExample:
          'Pour maîtriser la chauffe d’une buse longue : Y = ΔT longitudinal ; Facteurs = Pas de spire, Position THC, Isolant moule.',
        deliverable: 'Liste des facteurs X avec niveaux Bas (−1) / Haut (+1)',
        trapToAvoid: 'Mettre 10 facteurs d’un coup ou choisir des écarts trop faibles entre niveaux.',
      },
      {
        id: 'doe-2',
        stepNumber: '02',
        title: 'Générer la matrice orthogonale & préparer les essais (DOE)',
        roleSummary: 'Méthodes / Banc Essais',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'doe', label: 'Générateur Matrice DOE' },
          { conceptId: 'securite_risques', label: 'Sécurité Essais' },
        ],
        objective: 'Construire un plan équilibré (2^2, 2^3 ou Taguchi L4/L8) et randomiser l’ordre de passage.',
        checklist: [
          'Construire la matrice d’essais et vérifier la faisabilité physique de chaque combinaison.',
          'Vérifier les conditions sécurité avant de pousser les bornes hautes (T°, pression).',
        ],
        concreteExample:
          'Plan 2^3 à 8 essais aléatoires au lieu de 27 essais empiriques.',
        deliverable: 'Feuille de route des essais ordonnée aléatoirement',
        trapToAvoid: 'Tester les combinaisons dans un ordre logique qui confond l’échauffement progressif de la machine avec un facteur.',
      },
      {
        id: 'doe-3',
        stepNumber: '03',
        title: 'Mesurer les réponses & calculer effets + ANOVA',
        roleSummary: 'Méthodes / Qualité',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'doe', label: 'Calcul Effets DOE' },
          { conceptId: 'anova', label: 'ANOVA (Test F)' },
        ],
        objective: 'Quantifier le poids exact de chaque facteur et vérifier si les interactions sont réelles ou dues au bruit.',
        checklist: [
          'Saisir les résultats mesurés dans la matrice DOE et tracer les effets principaux.',
          'Valider la significativité statistique via le ratio F de l’ANOVA (p < 0,05).',
        ],
        concreteExample:
          'Le calcul montre que la position THC explique 64 % du ΔT et le pas de spire 28 %.',
        deliverable: 'Classement des facteurs influents + combinaison optimale',
        trapToAvoid: 'Ignorer une interaction forte entre deux réglages.',
      },
      {
        id: 'doe-4',
        stepNumber: '04',
        title: 'Confirmer le réglage optimal & verrouiller (MSP + AMDEC)',
        roleSummary: 'Production / Qualité',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'msp', label: 'MSP · Cp / Cpk' },
          { conceptId: 'amdec', label: 'AMDEC Processus' },
        ],
        objective: 'Reproduire le réglage optimal sur pièces réelles puis l’inscrire dans la gamme standard.',
        checklist: [
          'Réaliser 3 à 5 essais de confirmation avec les paramètres gagnants.',
          'Mettre à jour les spécifications, l’AMDEC et le suivi MSP série.',
        ],
        concreteExample:
          'Confirmation à ΔT = 14 °C puis mise à jour du standard bobinage colliers.',
        deliverable: 'Réglage validé en gamme & plan de surveillance',
        trapToAvoid: 'Ne jamais faire l’essai de confirmation final.',
      },
    ],
  },
  {
    id: 'project-team-setup',
    situationTitle: 'Choisir & structurer mon équipe projet (RACI · APS · 5T)',
    userPromptExample: '« Comment choisir mon équipe projet et répartir les rôles sans blocage ? »',
    domainLabel: 'Organisation · Gouvernance · Méthodes',
    summary:
      'Parcours en 4 étapes pour identifier les compétences critiques, limiter le noyau dur (4–7 pers.), définir un RACI clair et lancer les rituels.',
    steps: [
      {
        id: 'pt-1',
        stepNumber: '01',
        title: 'Clarifier l’enjeu, les livrables & le périmètre (APS + Bête à cornes)',
        roleSummary: 'Chef de Projet / Direction',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'aps', label: 'APS · IN / OUT' },
          { conceptId: 'bete_a_corne', label: 'Bête à cornes' },
        ],
        objective: 'Savoir exactement ce qu’il faut livrer avant de choisir qui doit être autour de la table.',
        checklist: [
          'Lister les objectifs mesurables (délai, coût, qualité) et le périmètre IN/OUT.',
          'Identifier quels services seront impactés en aval (BE, Atelier, Achats, SAV).',
        ],
        concreteExample:
          'Projet passerelle ERP : nécessite BE SolidWorks, Méthodes, Ordonnancement et Direction — pas toute l’usine.',
        deliverable: 'Fiche APS validée avec livrables attendus',
        trapToAvoid: 'Constituer une équipe avant de savoir quel est l’objectif du projet.',
      },
      {
        id: 'pt-2',
        stepNumber: '02',
        title: 'Sélectionner les compétences clés (4 à 7 membres + Sponsor)',
        roleSummary: 'Pilote Projet',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'equipe_raci', label: 'Équipe & RACI' },
        ],
        objective: 'Réunir un noyau légitime issu du terrain avec un décideur (Sponsor) capable de trancher.',
        checklist: [
          'Choisir 1 pilote opérationnel et 1 représentant légitime par métier clé.',
          'Écarter les contributeurs occasionnels du noyau dur (statut Consulté uniquement).',
        ],
        concreteExample:
          'Équipe AMDEC/Indu à 5 personnes : Méthodes (pilote), BE, Régleur CNC, Qualité, Maintenance.',
        deliverable: 'Trombinoscope / liste noyau projet + disponibilité validée',
        trapToAvoid: 'Oublier les opérateurs/régleurs terrain ou inviter 14 personnes à chaque réunion.',
      },
      {
        id: 'pt-3',
        stepNumber: '03',
        title: 'Attribuer les responsabilités avec la Matrice RACI',
        roleSummary: 'Équipe Projet',
        durationHint: '2 heures',
        tools: [
          { conceptId: 'equipe_raci', label: 'Constructeur RACI' },
          { conceptId: 'bpm', label: 'BPM Swimlanes' },
        ],
        objective: 'Garantir qu’il y a 1 seul Décideur (A) et au moins 1 Réalisateur (R) sur chaque tâche.',
        checklist: [
          'Lister les 6 à 10 jalons majeurs du projet en lignes et les acteurs en colonnes.',
          'Vérifier qu’aucune ligne n’a zéro « R » ou deux « A ».',
        ],
        concreteExample:
          'Validation plan 2D : BE = R, Responsable Indu = A, Atelier = C, Achats = I.',
        deliverable: 'Matrice RACI signée en réunion de lancement',
        trapToAvoid: 'Nommer deux co-décideurs (A) qui bloquent les arbitrages.',
      },
      {
        id: 'pt-4',
        stepNumber: '04',
        title: 'Animer le suivi & lever les risques projet (AMDEC / Pareto)',
        roleSummary: 'Pilote Projet',
        durationHint: 'Hebdo',
        tools: [
          { conceptId: 'amdec', label: 'Risques Projet' },
          { conceptId: 'pareto', label: 'Priorisation 80/20' },
        ],
        objective: 'Tenir un point court hebdomadaire orienté blocages, décisions et avancement concret.',
        checklist: [
          'Mettre en place un point hebdo de 15–20 min sur les actions en retard.',
          'Escalader immédiatement au Sponsor (A) les arbitrages budget ou délai.',
        ],
        concreteExample:
          'Point flash mardi 8h30 devant le tableau d’avancement avec décision immédiate sur les jalons critiques.',
        deliverable: 'Plan d’actions vivant (Qui / Quoi / Quand)',
        trapToAvoid: 'Faire des réunions d’1h30 de compte-rendu sans plan d’actions daté.',
      },
    ],
  },
  {
    id: 'safety-assessment',
    situationTitle: 'Sécuriser un poste, une machine ou une intervention (ISO 12100 · LOTO)',
    userPromptExample: '« Je dois évaluer la sécurité d’un poste, banc ou machine et éviter tout accident »',
    domainLabel: 'Sécurité · HSE · Conformité Atelier',
    summary:
      'Démarche terrain en 4 étapes : recenser les dangers en production ET maintenance, coter les risques, appliquer les barrières dans l’ordre légal (Source > Collective/LOTO > EPI) et standardiser.',
    steps: [
      {
        id: 'sf-1',
        stepNumber: '01',
        title: 'Observer les dangers en production, réglage et maintenance',
        roleSummary: 'HSE / Atelier / Méthodes',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'securite_risques', label: 'Analyse Sécurité ISO 12100' },
          { conceptId: 'qqoqccp', label: 'QQOQCCP Terrain' },
        ],
        objective: 'Identifier toutes les situations dangereuses (écrasement, brûlure, projection, électricité, TMS), surtout hors cycle normal.',
        checklist: [
          'Observer le poste lors d’un cycle complet + d’un réglage + d’une opération de nettoyage/débourrage.',
          'Recenser les énergies présentes (électrique, thermique > 50 °C, pression hydraulique/polymère).',
        ],
        concreteExample:
          'Repérage du risque de brûlure 280 °C et projection résine lors du démontage d’embout à chaud.',
        deliverable: 'Inventaire des situations dangereuses du poste',
        trapToAvoid: 'Analyser uniquement le poste en marche normale sans regarder les interventions de maintenance ou débourrage.',
      },
      {
        id: 'sf-2',
        stepNumber: '02',
        title: 'Évaluer la criticité sécurité (Gravité × Exposition × Évitement)',
        roleSummary: 'HSE / Maintenance',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'securite_risques', label: 'Évaluateur Risque Sécurité' },
          { conceptId: 'amdec', label: 'AMDEC (G ≥ 9)' },
        ],
        objective: 'Prioriser sans compromis les risques pouvant entraîner une blessure grave ou irréversible.',
        checklist: [
          'Coter chaque situation dans l’évaluateur ISO 12100.',
          'Classer en priorité absolue tout risque de gravité irréversible (G ≥ 9).',
        ],
        concreteExample:
          'Contact pièce sous tension ou projection polymère à 1 000 bar = Criticité Inacceptable → blocage avant action.',
        deliverable: 'Grille de criticité sécurité hiérarchisée',
        trapToAvoid: 'Tolérer un risque grave sous prétexte que « cela n’est jamais arrivé ».',
      },
      {
        id: 'sf-3',
        stepNumber: '03',
        title: 'Déployer les barrières : Source > Protection Collective & LOTO > EPI',
        roleSummary: 'Méthodes / Maintenance',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'securite_risques', label: 'Hiérarchie & LOTO' },
        ],
        objective: 'Éliminer ou capoter physiquement le danger avant d’imposer des consignes ou des EPI.',
        checklist: [
          '1. Supprimer le danger (baisser T° d’intervention, isolant, bridage hors zone).',
          '2. Installer protections collectives (carter asservi, écran, aspiration) et procédure de consignation cadenassée LOTO.',
          '3. Compléter par signalétique et EPI adaptés (gants thermiques, visière).',
        ],
        concreteExample:
          'Pose d’un écran transparent + procédure LOTO (coupure disjoncteur + cadenas personnel + attente T° < 50 °C).',
        deliverable: 'Plan de prévention & fiche de consignation LOTO du poste',
        trapToAvoid: 'Remplacer un carter manquant par une simple affiche « Attention danger ».',
      },
      {
        id: 'sf-4',
        stepNumber: '04',
        title: 'Former les équipes, standardiser en 5S et auditer',
        roleSummary: 'Production / HSE',
        durationHint: 'Continu',
        tools: [
          { conceptId: 'smed', label: '5S Sécurité Poste' },
          { conceptId: 'equipe_raci', label: 'Responsables RACI' },
        ],
        objective: 'Rendre les réflexes sécurité visuels et vérifier régulièrement que les protections ne sont pas shuntées.',
        checklist: [
          'Intégrer les points sécurité + emplacement cadenas LOTO/EPI dans le standard 5S du poste.',
          'Former et habiliter les opérateurs et régleurs concernés.',
        ],
        concreteExample:
          'Tableau d’ombrage dédié au poste regroupant cadenas LOTO, pince VAT et gants Kevlar.',
        deliverable: 'Standard sécurité affiché + registre formation validé',
        trapToAvoid: 'Laisser des dispositifs de sécurité contournables par facilité.',
      },
    ],
  },
];

import modulflowRealisteImg from '../assets/images/hotrunner_modulflow_realiste_1795809538585.jpg';
import optimaxRealisteImg from '../assets/images/hotrunner_optimax_clean_1797000108416.jpg';
import explodedStandardImg from '../assets/images/hotrunner_exploded_standard_1798395586415.jpg';
import nozzleCutawayImg from '../assets/images/hotrunner_nozzle_cutaway_1798395587542.jpg';
import { assetUrl } from '../utils/assetUrl';

export type GlossaryCategory =
  | 'Architecture & Plaque'
  | 'Buses & Matière'
  | 'Chauffe & Électrique'
  | 'Hydraulique & Actionnement'
  | 'Concepts clés';

export type ModulflowZone =
  | 'elec_matiere'
  | 'plaque_client'
  | 'hydraulique'
  | 'transverse';

export type ExplodedViewId = 'modulflow' | 'optimax' | 'cutaway' | 'standard';

export interface GlossaryTerm {
  id: string;
  code: string;
  name: string;
  englishName: string;
  category: GlossaryCategory;
  modulflowZone: ModulflowZone;
  role: string;
  machines: string[];
  machineGroup: string[];
  materials: string;
  workshopNote: string;
  defaultView?: ExplodedViewId;
}

export interface ViewHotspot {
  termId: string;
  label: string;
  xPct: number;
  yPct: number;
  accent: 'amber' | 'sky' | 'emerald' | 'slate';
}

export interface ExplodedViewSpec {
  id: ExplodedViewId;
  shortTitle: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  aspectClass: string;
  hotspots: ViewHotspot[];
  zoneHeaders?: Array<{
    title: string;
    detail: string;
    leftPct: number;
    widthPct: number;
    tone: 'amber' | 'slate' | 'sky';
  }>;
  legendNote: string;
}

export interface MachineGlossaryCard {
  id: string;
  filterKey: string;
  name: string;
  process: string;
  image: string;
  summary: string;
  termIds: string[];
}

export const MODULFLOW_ZONE_META: Record<
  ModulflowZone,
  { label: string; shortLabel: string; colorClass: string; dotHex: string }
> = {
  elec_matiere: {
    label: 'Côté Électrique & Matière (gauche de la plaque)',
    shortLabel: 'Élec & Matière',
    colorClass: 'text-amber-700',
    dotHex: '#D97706',
  },
  plaque_client: {
    label: 'Plaque Client (paroi de séparation)',
    shortLabel: 'Plaque Client',
    colorClass: 'text-slate-700',
    dotHex: '#475569',
  },
  hydraulique: {
    label: 'Côté Hydraulique (droite de la plaque)',
    shortLabel: 'Hydraulique',
    colorClass: 'text-sky-700',
    dotHex: '#0284C7',
  },
  transverse: {
    label: 'Transverse / Conception & Régulation',
    shortLabel: 'Transverse',
    colorClass: 'text-emerald-700',
    dotHex: '#059669',
  },
};

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'Architecture & Plaque',
  'Buses & Matière',
  'Chauffe & Électrique',
  'Hydraulique & Actionnement',
  'Concepts clés',
];

export const MACHINE_FILTER_OPTIONS = [
  'Toutes',
  'Eumach DVM-3021',
  'SUPER NTJ',
  'NTJ-100',
  'WT-150',
  'Hyundai WIA E200MA',
  'Schaublin / S&T',
  'SKT 21 (hist.)',
  'Fournisseur / Standard',
] as const;

export const HOTRUNNER_GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'di',
    code: 'DI',
    name: 'Distributeur (Manifold)',
    englishName: 'Manifold',
    category: 'Architecture & Plaque',
    modulflowZone: 'elec_matiere',
    role: 'Bloc acier chauffé qui répartit la matière plastique fondue depuis le reçu de buse vers chaque buse en garantissant un écoulement équilibré (longueurs et pertes de charge identiques).',
    machines: ['Eumach DVM-3021 (fraisage 3D, poches de chauffe, perçages profonds équilibrés)'],
    machineGroup: ['Eumach DVM-3021'],
    materials: 'Acier 1.2312 / 1.2344 · 42CrMo4 (blocs haute pression)',
    workshopNote: 'Épaisseur historique Runipsys : 34 à 52 mm (contre 55 à 65 mm chez les concurrents), signature technique majeure et facteur de non-interchangeabilité de certains composants.',
    defaultView: 'modulflow',
  },
  {
    id: 'rb',
    code: 'RB',
    name: 'Reçu de buse',
    englishName: 'Sprue bushing',
    category: 'Architecture & Plaque',
    modulflowZone: 'elec_matiere',
    role: 'Interface d’entrée matière entre la buse de la presse à injecter et le distributeur. Assure l’étanchéité à haute pression (jusqu’à 1 000+ bar) et absorbe le contact thermique avec la presse.',
    machines: ['SUPER NTJ (version 2 parties Ø51, 50 min)', 'Tour semi-manuel SKT 21 (historique monobloc, 150 min)'],
    machineGroup: ['SUPER NTJ', 'SKT 21 (hist.)'],
    materials: 'Acier 1.2344 / 1.2312 · goupille DIN 6325',
    workshopNote: 'Reconceptualisé en 2 parties (embase + fût emmanché serré indexé par goupille DIN 6325 à 0,30 €) : temps ÷3 (150 → 50 min), coût ÷2 (102 → 51 €), gain 18 360 €/an, 0 défaut en 3 ans.',
    defaultView: 'standard',
  },
  {
    id: 'pl',
    code: 'PL',
    name: 'Plaque client (Entretoise / Support)',
    englishName: 'Manifold / Clamping plate',
    category: 'Architecture & Plaque',
    modulflowZone: 'plaque_client',
    role: 'Plaque acier usinée du moule client. Sur l’architecture Modulflow, elle joue le rôle de paroi structurelle étanche séparant physiquement la face chaude/électrique (DI, buses, résistances, connecteurs) de la face froide/hydraulique (rampes, vérins, coupleurs).',
    machines: ['Usinage mouliste / Eumach DVM-3021 (alésages traversants, poches, centrage)'],
    machineGroup: ['Eumach DVM-3021', 'Fournisseur / Standard'],
    materials: 'Acier moule 1.1730 / 1.2311 / 1.2312',
    workshopNote: 'Sur Modulflow, les alésages traversants permettent aux vérins hydrauliques côté droit d’actionner les pointeaux des buses côté gauche sans aucun contact huile / chauffe.',
    defaultView: 'modulflow',
  },
  {
    id: 'ca',
    code: 'CA',
    name: 'Canal matière',
    englishName: 'Melt channel / Runner',
    category: 'Buses & Matière',
    modulflowZone: 'elec_matiere',
    role: 'Conduit interne usiné dans le distributeur et les buses où circule le polymère fondu (200 à 320 °C, 800 à 1 200 bar). Ses diamètres sont optimisés selon la viscosité, le temps de séjour et le cisaillement.',
    machines: ['Eumach DVM-3021 (forage profond distributeur)', 'SUPER NTJ / NTJ-100 (alésage buse)'],
    machineGroup: ['Eumach DVM-3021', 'SUPER NTJ', 'NTJ-100'],
    materials: 'Paroi acier poli Ra faible (éviter rétention & points noirs)',
    workshopNote: 'En rationalisation K2025 : réduction des variantes de diamètres Classe 1 (buses Ø12–24, DI Ø12–22 → ≈12 combinaisons) et Classe 2 (buses Ø6–16, DI Ø6–12 → 1 ou 2) + création Classe 3.',
    defaultView: 'cutaway',
  },
  {
    id: 'bc',
    code: 'BC',
    name: 'Bague de centrage',
    englishName: 'Locating ring',
    category: 'Architecture & Plaque',
    modulflowZone: 'plaque_client',
    role: 'Bague cylindrique positionnée sur le plateau fixe permettant d’aligner précisément l’axe du reçu de buse avec la buse presse lors du montage moule.',
    machines: ['WT-150 / Hyundai WIA E200MA', 'Achat standard catalogue'],
    machineGroup: ['WT-150', 'Hyundai WIA E200MA', 'Fournisseur / Standard'],
    materials: 'Acier C45 / 42CrMo4 traité',
    workshopNote: 'Standardisé selon diamètre presse client (ex. Ø100, Ø110, Ø125, Ø160 mm).',
    defaultView: 'standard',
  },
  {
    id: 'pa',
    code: 'PA',
    name: 'Pion / Goupille d’indexation',
    englishName: 'Dowel / Anti-rotation pin',
    category: 'Architecture & Plaque',
    modulflowZone: 'plaque_client',
    role: 'Élément mécanique empêchant la rotation du distributeur, des embouts ou de l’embase du reçu de buse et garantissant le bon alignement des canaux à froid comme à chaud.',
    machines: ['Standard DIN 6325 / montage atelier FR', 'Perçage-alésage Hyundai WIA / DVM-3021'],
    machineGroup: ['Hyundai WIA E200MA', 'Eumach DVM-3021', 'Fournisseur / Standard'],
    materials: 'Acier trempé rectifié DIN 6325 (tenue cisaillement élevée)',
    workshopNote: 'Sur le reçu de buse 2 parties NTJ, une goupille Ø5 × 12 mm (0,30 €) tient 31 kN au cisaillement et bloque le couple de serrage 300 N·m.',
    defaultView: 'standard',
  },
  {
    id: 'bp',
    code: 'BP',
    name: 'Bouchon de purge / Obturateur de canal',
    englishName: 'End plug / Flow plug',
    category: 'Architecture & Plaque',
    modulflowZone: 'elec_matiere',
    role: 'Pièce conique ou filetée fermant hermétiquement les extrémités des perçages droits du distributeur tout en guidant la courbe de flux matière sans zone morte.',
    machines: ['SUPER NTJ / NTJ-100', 'Fourniture EGS (étanchéité)'],
    machineGroup: ['SUPER NTJ', 'NTJ-100', 'Fournisseur / Standard'],
    materials: 'Acier inox / acier à outils traité',
    workshopNote: 'Les bouchons d’étanchéité stratégiques EGS (fournisseur français) sont conservés pour la fiabilité leakproof.',
    defaultView: 'standard',
  },
  {
    id: 'tp',
    code: 'TP',
    name: 'Cale d’appui / Pastille isolante',
    englishName: 'Support / Insulating pad',
    category: 'Architecture & Plaque',
    modulflowZone: 'plaque_client',
    role: 'Entretoise de faible conductivité thermique reprenant les efforts de fermeture et d’injection entre le distributeur chaud (~260 °C) et les plaques froides du moule (~40–80 °C).',
    machines: ['NTJ-100 / WT-150', 'Rectification plane sous-traitance'],
    machineGroup: ['NTJ-100', 'WT-150'],
    materials: 'Titane TA6V / Acier inoxydable haute résistance',
    workshopNote: 'Indispensable pour limiter les pertes thermiques par conduction vers la plaque client et assurer la précharge mécanique de l’ensemble.',
    defaultView: 'standard',
  },
  {
    id: 'cb',
    code: 'CB',
    name: 'Corps de buse',
    englishName: 'Nozzle body',
    category: 'Buses & Matière',
    modulflowZone: 'elec_matiere',
    role: 'Tube usiné de haute précision conduisant la matière fondue depuis le distributeur jusqu’à l’empreinte. Supporte la résistance chauffante, le thermocouple et la pression interne d’injection.',
    machines: ['SUPER NTJ (Classe 1 · séries A, B, C)', 'NTJ-100 (Classe 2 compactes)', 'Hyundai WIA E200MA (spéciales)'],
    machineGroup: ['SUPER NTJ', 'NTJ-100', 'Hyundai WIA E200MA'],
    materials: 'Acier 1.2344 / 1.2312 · inox selon résine corrosive',
    workshopNote: 'Le corps de buse doit supporter l’effet de dilatation longitudinale (ΔL = L₀·α·ΔT) et la flexion éventuelle due à l’expansion du distributeur (ratio L/Z < 3).',
    defaultView: 'cutaway',
  },
  {
    id: 'em',
    code: 'EM',
    name: 'Embout de buse',
    englishName: 'Nozzle tip / Gate insert',
    category: 'Buses & Matière',
    modulflowZone: 'elec_matiere',
    role: 'Extrémité démontable de la buse assurant le transfert thermique fin jusqu’au seuil d’injection afin d’éviter le figeage prématuré (bouchon froid) ou le bavage.',
    machines: ['NTJ-100 / SUPER NTJ', 'Rectification Schaublin / S&T (portées)'],
    machineGroup: ['NTJ-100', 'SUPER NTJ', 'Schaublin / S&T'],
    materials: 'CuBe2 (haute conductivité), TZM (molybdène anti-abrasion), carbure',
    workshopNote: 'Deux grandes familles : EASYTIP (matières standards/commodités type PP, PE) et TECHTIP (polymères techniques chargés GF, PA66, PC/ABS, hautes T°).',
    defaultView: 'cutaway',
  },
  {
    id: 'pt',
    code: 'PT',
    name: 'Pointeau d’obturation',
    englishName: 'Valve pin',
    category: 'Buses & Matière',
    modulflowZone: 'elec_matiere',
    role: 'Tige cylindrique ou conique rectifiée coulissant au centre de la buse pour ouvrir et fermer mécaniquement le seuil d’injection. Permet le remplissage séquentiel (cascade) et une trace de seuil quasi invisible.',
    machines: ['Schaublin 102TM-CNC & rectifieuse S&T TNCP-35 (micrométrique)', 'WT-150 (ébauche)'],
    machineGroup: ['Schaublin / S&T', 'WT-150'],
    materials: 'Acier rapide / 1.2344 traité · revêtement DLC anti-usure',
    workshopNote: 'Piloté en séquence par le vérin hydraulique (côté opposé de la plaque sur Modulflow). Jeu fonctionnel de quelques micromètres pour éviter toute fuite matière.',
    defaultView: 'cutaway',
  },
  {
    id: 'ba',
    code: 'BA',
    name: 'Bague thermique / d’étanchéité',
    englishName: 'Insulating / Thermal ring',
    category: 'Buses & Matière',
    modulflowZone: 'elec_matiere',
    role: 'Collerette d’extrémité isolant la buse chaude de l’acier refroidi de l’empreinte moule. Elle crée un joint matière contrôlé (gaine plastique figée) empêchant la fuite dans le moule.',
    machines: ['NTJ-100 (haute finesse & micro-entraxes)', 'Schaublin / S&T (finition)'],
    machineGroup: ['NTJ-100', 'Schaublin / S&T'],
    materials: 'Titane TA6V (faible conductivité) / acier inox traité',
    workshopNote: 'Un mauvais état de surface ou jeu hors tolérance provoque immédiatement des fuites plastiques autour de la buse (critique sur les pièces automobiles visibles).',
    defaultView: 'cutaway',
  },
  {
    id: 'se',
    code: 'SE',
    name: 'Seuil d’injection',
    englishName: 'Gate',
    category: 'Buses & Matière',
    modulflowZone: 'plaque_client',
    role: 'Orifice calibré dans la pièce d’empreinte client par lequel la matière fondue pénètre dans la cavité. Son diamètre détermine le cisaillement, le temps de compactage et la qualité esthétique.',
    machines: ['Usinage empreinte mouliste (fraisage / électroérosion)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Acier empreinte moule (1.2343, 1.2738, Stavax...)',
    workshopNote: 'Peut être ouvert (buse chaude directe) ou obturé (buse à pointeau cylindrique ou conique).',
    defaultView: 'cutaway',
  },
  {
    id: 'fd',
    code: 'FD',
    name: 'Flow Driver (Équilibrage différentiel)',
    englishName: 'Flow Driver',
    category: 'Buses & Matière',
    modulflowZone: 'hydraulique',
    role: 'Mécanisme breveté permettant de réguler la position d’ouverture du pointeau sur un système Modulflow afin d’équilibrer les débits entre empreintes asymétriques ou bi-matières.',
    machines: ['WT-150 (axes & mécanismes)', 'Hyundai WIA E200MA (pièces indexées)'],
    machineGroup: ['WT-150', 'Hyundai WIA E200MA'],
    materials: 'Aciers traités haute répétabilité',
    workshopNote: 'Compatible base Modulflow (+20 mm de hauteur d’étage : 280 → 300 mm).',
    defaultView: 'modulflow',
  },
  {
    id: 'co',
    code: 'CO',
    name: 'Collier chauffant / Résistance spirale',
    englishName: 'Coil heater / Heater band',
    category: 'Chauffe & Électrique',
    modulflowZone: 'elec_matiere',
    role: 'Élément chauffant gainé spiralé ou brasé enroulé autour du corps de buse (ou inséré dans le distributeur) pour maintenir la matière à sa température exacte de fusion (200–350 °C).',
    machines: ['Achat fournisseur / Standard (règles codées dans Access : 2 000+ configs)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Gaine acier/inox + oxyde MgO + fil résistif NiCr (cuivre diffuseur)',
    workshopNote: 'Optimisation thermique validée sur 135 essais banc buse : espacements élargis (2 zones 102,5→111,5 mm, 3 zones 422,5→591,5 mm), rejet du H90 (pic 310 °C), gain +11,3 k€/an.',
    defaultView: 'cutaway',
  },
  {
    id: 'tc',
    code: 'TC',
    name: 'Thermocouple (Sonde J ou K)',
    englishName: 'Thermocouple',
    category: 'Chauffe & Électrique',
    modulflowZone: 'elec_matiere',
    role: 'Capteur de température bimétallique relié au régulateur PID. Mesure la température réelle en différents points du distributeur et de chaque zone de buse.',
    machines: ['Achat standard (intégration atelier montage FR)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Type J (Fer / Constantan) ou Type K (Chromel / Alumel) · gaine blindée',
    workshopNote: 'Centré au milieu du collier chauffant (règle post-essais 2021) pour une mesure représentative et une excellente stabilité de régulation.',
    defaultView: 'modulflow',
  },
  {
    id: 'gc',
    code: 'GC',
    name: 'Goulotte câbles',
    englishName: 'Cable channel / Harness duct',
    category: 'Chauffe & Électrique',
    modulflowZone: 'elec_matiere',
    role: 'Protection métallique rigide cheminant les câbles de puissance (colliers) et de mesure (thermocouples) entre les buses, le distributeur et les connecteurs extérieurs.',
    machines: ['Découpe laser / pliage tôle sous-traitance (EU / CN)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Tôle acier ou aluminium (allégée lors de la reconception)',
    workshopNote: 'Reconceptualisation goulottes (2018–2019) : coût moyen abaissé de ~45 % (vs objectif −35 %) tout en conservant manutention, levage et protection des flexibles.',
    defaultView: 'optimax',
  },
  {
    id: 'bx',
    code: 'BX',
    name: 'Boîtier & Connecteurs électriques',
    englishName: 'Electrical connector box (Harting)',
    category: 'Chauffe & Électrique',
    modulflowZone: 'elec_matiere',
    role: 'Boîtier de raccordement fixé sur le flanc du moule regroupant les broches de puissance (chauffe) et les signaux thermocouples vers l’armoire de régulation externe.',
    machines: ['Fournisseur / Standard (assemblage & câblage atelier FR)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Boîtier alu moulé + inserts multipôles type Harting (16 / 24 broches)',
    workshopNote: 'Considéré comme composant non stratégique lors des arbitrages K2025 : adaptable aux standards groupe Yudo pour réduire les coûts.',
    defaultView: 'modulflow',
  },
  {
    id: 're',
    code: 'RE',
    name: 'Régulateur de température',
    englishName: 'Temperature controller',
    category: 'Chauffe & Électrique',
    modulflowZone: 'transverse',
    role: 'Armoire électronique pilotant la chauffe en boucle fermée (PID) de chaque zone du bloc chaud à ±1 °C. Existe en version monozone ou multizone (buse découpée en 2 ou 3 zones).',
    machines: ['Fournisseur externe (intégration système Plug & Play)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Électronique puissance SSR / Triac + IHM tactile',
    workshopNote: 'La régulation multizone améliore l’homogénéité sur les buses longues (> 111,5 mm) et réduit les défauts d’aspect.',
    defaultView: 'standard',
  },
  {
    id: 'vr',
    code: 'VR',
    name: 'Vérin hydraulique / pneumatique',
    englishName: 'Valve-gate cylinder / Actuator',
    category: 'Hydraulique & Actionnement',
    modulflowZone: 'hydraulique',
    role: 'Actionneur linéaire commandant l’ouverture et la fermeture du pointeau. Sur Modulflow, il est monté strictement sur la face opposée (froide/hydraulique) de la plaque client, aligné dans l’axe de la buse.',
    machines: ['WT-150 (pistons & axes)', 'SUPER NTJ / Hyundai WIA (corps spécifiques)', 'Fournisseur stratégique'],
    machineGroup: ['WT-150', 'SUPER NTJ', 'Hyundai WIA E200MA', 'Fournisseur / Standard'],
    materials: 'Acier traité / inox · joints viton/PTFE haute T°',
    workshopNote: 'Composant stratégique conservé dans la gamme hybride K2025. Actionnement hydraulique HP (très compact et puissant) vs actionneur électrique concurrentiel (ROI énergie étudié).',
    defaultView: 'modulflow',
  },
  {
    id: 'jv',
    code: 'JV',
    name: 'Joints de vérin haute température',
    englishName: 'Cylinder high-temp seals',
    category: 'Hydraulique & Actionnement',
    modulflowZone: 'hydraulique',
    role: 'Garnitures assurant l’étanchéité de l’huile hydraulique (ou de l’air comprimé) autour du piston et de la tige malgré la proximité thermique du bloc chaud.',
    machines: ['Fournisseur spécialisé / contrôle montage FR'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Élastomères FKM / PTFE chargés haute température',
    workshopNote: 'Amélioration directe validée K2025 : passage de la tenue thermique de 200 °C à 240 °C pour seulement +2 € sur un kit à 56 €.',
    defaultView: 'modulflow',
  },
  {
    id: 'rh',
    code: 'RH',
    name: 'Rampe hydraulique',
    englishName: 'Hydraulic manifold rail',
    category: 'Hydraulique & Actionnement',
    modulflowZone: 'hydraulique',
    role: 'Collecteur rigide usiné distribuant simultanément ou séquentiellement l’huile sous pression vers les chambres ouverture/fermeture des vérins côté froid de la plaque client.',
    machines: ['Eumach DVM-3021 / sous-traitance usinage', 'Standardisable Yudo'],
    machineGroup: ['Eumach DVM-3021', 'Fournisseur / Standard'],
    materials: 'Acier hydraulique / bloc anodisé haute pression',
    workshopNote: 'Classé en élément standardisable vers Yudo (K2025) pour baisser le coût sans dégrader la différenciation produit.',
    defaultView: 'modulflow',
  },
  {
    id: 'th',
    code: 'TH',
    name: 'Tuyauterie rigide & coupleurs rapides',
    englishName: 'Hydraulic tubing & quick couplers',
    category: 'Hydraulique & Actionnement',
    modulflowZone: 'hydraulique',
    role: 'Réseau de tubes acier cintrés, flexibles et raccords à déconnexion rapide anti-goutte permettant de brancher le moule sur la presse en quelques secondes.',
    machines: ['Cintrage & montage atelier FR / achat coupleurs stratégiques'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Inox / acier zingué + raccords laiton/acier à clapets',
    workshopNote: 'Les coupleurs stratégiques d’origine sont conservés dans l’arbitrage K2025 pour garantir l’absence de fuite et la compatibilité parc client.',
    defaultView: 'modulflow',
  },
  {
    id: 'bh',
    code: 'BH',
    name: 'Bloc de raccordement hydraulique',
    englishName: 'Hydraulic distribution block',
    category: 'Hydraulique & Actionnement',
    modulflowZone: 'hydraulique',
    role: 'Nourrice centrale placée en périphérie du côté hydraulique pour regrouper l’alimentation (Pression P / Retour T) de l’ensemble des vérins ou circuits séquentiels.',
    machines: ['Eumach DVM-3021 / achat standard'],
    machineGroup: ['Eumach DVM-3021', 'Fournisseur / Standard'],
    materials: 'Acier usiné avec taraudages BSP / métriques étanches',
    workshopNote: 'Permet un branchement propre à l’extérieur du moule loin de la zone électrique.',
    defaultView: 'modulflow',
  },
  {
    id: 'bs',
    code: 'BS',
    name: 'Basculeur / Levier déporté (Optimax)',
    englishName: 'Pivot lever / Rocker arm',
    category: 'Hydraulique & Actionnement',
    modulflowZone: 'hydraulique',
    role: 'Mécanisme articulé propre aux gammes à vérin déporté (ex. Optimax / Runflow) permettant d’éloigner le vérin de la chaleur directe du distributeur et de réduire la hauteur totale du système.',
    machines: ['WT-150 (axes haute répétabilité)', 'Hyundai WIA E200MA (leviers)'],
    machineGroup: ['WT-150', 'Hyundai WIA E200MA'],
    materials: 'Acier traité anti-matage',
    workshopNote: 'Contrairement à Modulflow (vérins dans l’axe derrière la plaque client), le basculeur place l’actionneur à distance sur le même côté ou en périphérie.',
    defaultView: 'optimax',
  },
  {
    id: 'lz',
    code: 'L/Z',
    name: 'Ratio L/Z & Dilatation ΔL',
    englishName: 'Thermal expansion L/Z ratio',
    category: 'Concepts clés',
    modulflowZone: 'transverse',
    role: 'Règle mécanique de conception vérifiant que la buse supporte la flexion engendrée par la dilatation du distributeur (ΔL = L₀ · α · ΔT) lors de la montée à 250–320 °C sans fuite par frettage.',
    machines: ['Calcul BE (module L/Z & Flexion ΔL + SolidWorks)'],
    machineGroup: ['Fournisseur / Standard'],
    materials: 'Acier α ≈ 12×10⁻⁶ /°C vs Titane α ≈ 8,6×10⁻⁶ /°C',
    workshopNote: 'Critère interne HotRunner : L/Z < 3 à chaud (demi-dilatation ~125 °C) et < 2 au montage à froid pour préserver l’étanchéité.',
    defaultView: 'cutaway',
  },
];

export const EXPLODED_VIEWS: Record<ExplodedViewId, ExplodedViewSpec> = {
  modulflow: {
    id: 'modulflow',
    shortTitle: 'Modulflow · Plaque Client',
    title: 'Vrai modèle Runipsys MODULFLOW — Double face séparée par la plaque client',
    subtitle:
      'Modèle issu de Gammes HotRunner : à gauche, la face chaude/électrique (DI, buses CB, câbles chauffe, boîtiers Harting) ; à droite, la face froide/hydraulique derrière la plaque client (vérins VR, rampes RH, tuyauterie, reçu de buse RB).',
    imageUrl: modulflowRealisteImg,
    aspectClass: 'aspect-[4/3]',
    zoneHeaders: [
      {
        title: 'Face gauche · Buses, DI & Électrique',
        detail: 'PL · DI · CB · TC · BX (Harting)',
        leftPct: 0,
        widthPct: 50,
        tone: 'amber',
      },
      {
        title: 'Face droite · Plaque arrière & Hydraulique',
        detail: 'RB central · VR · RH · Boucle hydraulique',
        leftPct: 50,
        widthPct: 50,
        tone: 'sky',
      },
    ],
    hotspots: [
      { termId: 'pl', label: 'PL', xPct: 20, yPct: 24, accent: 'slate' },
      { termId: 'cb', label: 'CB', xPct: 18, yPct: 45, accent: 'amber' },
      { termId: 'di', label: 'DI', xPct: 28, yPct: 40, accent: 'amber' },
      { termId: 'tc', label: 'TC', xPct: 33, yPct: 49, accent: 'amber' },
      { termId: 'bx', label: 'BX', xPct: 42, yPct: 30, accent: 'amber' },
      { termId: 'bh', label: 'BH', xPct: 42, yPct: 72, accent: 'sky' },
      { termId: 'vr', label: 'VR', xPct: 78, yPct: 31, accent: 'sky' },
      { termId: 'rb', label: 'RB', xPct: 80, yPct: 50, accent: 'slate' },
      { termId: 'th', label: 'TH', xPct: 89, yPct: 34, accent: 'sky' },
      { termId: 'rh', label: 'RH', xPct: 72, yPct: 71, accent: 'sky' },
      { termId: 'jv', label: 'JV', xPct: 62, yPct: 68, accent: 'sky' },
    ],
    legendNote:
      'Architecture sandwich Runipsys MODULFLOW (105–140 mm) : la plaque client isole physiquement la face distributeur/buses/électrique de la face vérins/hydraulique, sans eau vérin ni goulotte.',
  },
  optimax: {
    id: 'optimax',
    shortTitle: 'Optimax · Goulotte',
    title: 'Vrai modèle Runipsys OPTIMAX — Goulotte rigide & vérins déportés',
    subtitle:
      'Modèle issu de Gammes HotRunner : châssis goulotte périphérique (GC) protégeant câbles & flexibles, distributeur central (DI), buses spiralées (CB/CO), boîtiers bleus (BX), vérins à basculeur (VR/BS) et coupleurs rapides (TH).',
    imageUrl: optimaxRealisteImg,
    aspectClass: 'aspect-[4/3]',
    zoneHeaders: [
      {
        title: 'Périphérie · Goulotte & Branchements',
        detail: 'GC · BX élec · BH · Coupleurs TH',
        leftPct: 0,
        widthPct: 50,
        tone: 'amber',
      },
      {
        title: 'Cœur chaud · Distributeur, Buses & Vérins',
        detail: 'DI · CB · CO · EM · VR · BS déporté',
        leftPct: 50,
        widthPct: 50,
        tone: 'sky',
      },
    ],
    hotspots: [
      { termId: 'bx', label: 'BX', xPct: 22, yPct: 40, accent: 'amber' },
      { termId: 'bh', label: 'BH', xPct: 34, yPct: 16, accent: 'sky' },
      { termId: 'rh', label: 'RH', xPct: 33, yPct: 33, accent: 'sky' },
      { termId: 'co', label: 'CO', xPct: 45, yPct: 39, accent: 'amber' },
      { termId: 'di', label: 'DI', xPct: 56, yPct: 53, accent: 'amber' },
      { termId: 'cb', label: 'CB', xPct: 66, yPct: 26, accent: 'amber' },
      { termId: 'em', label: 'EM', xPct: 31, yPct: 41, accent: 'amber' },
      { termId: 'bs', label: 'BS', xPct: 62, yPct: 46, accent: 'sky' },
      { termId: 'vr', label: 'VR', xPct: 72, yPct: 45, accent: 'sky' },
      { termId: 'th', label: 'TH', xPct: 81, yPct: 59, accent: 'sky' },
      { termId: 'gc', label: 'GC', xPct: 25, yPct: 80, accent: 'slate' },
      { termId: 'tc', label: 'TC', xPct: 50, yPct: 79, accent: 'amber' },
    ],
    legendNote:
      'Architecture Runipsys OPTIMAX (125 mm) : la goulotte rigide (GC) protège tout le câblage électrique et hydraulique autour du bloc ; les vérins déportés (VR) actionnent les pointeaux via basculeur (BS).',
  },
  cutaway: {
    id: 'cutaway',
    shortTitle: 'Coupe Macro Buse',
    title: 'Coupe longitudinale d’une buse à obturation (Valve Gate)',
    subtitle:
      'Visualisation interne du canal matière annulaire, du pointeau coaxial, de la chauffe spirale et de l’isolation thermique au seuil d’injection.',
    imageUrl: nozzleCutawayImg,
    aspectClass: 'aspect-[4/3]',
    hotspots: [
      { termId: 'rb', label: 'RB', xPct: 50, yPct: 12, accent: 'slate' },
      { termId: 'pt', label: 'PT', xPct: 50, yPct: 37, accent: 'emerald' },
      { termId: 'cb', label: 'CB', xPct: 43, yPct: 45, accent: 'amber' },
      { termId: 'tc', label: 'TC', xPct: 34, yPct: 42, accent: 'amber' },
      { termId: 'ca', label: 'CA', xPct: 48, yPct: 56, accent: 'amber' },
      { termId: 'co', label: 'CO', xPct: 39, yPct: 59, accent: 'amber' },
      { termId: 'ba', label: 'BA', xPct: 42, yPct: 78, accent: 'slate' },
      { termId: 'em', label: 'EM', xPct: 55, yPct: 82, accent: 'amber' },
    ],
    legendNote:
      'Vue en coupe idéale pour comprendre la régulation thermique en bout de buse : le collier cuivre (CO) chauffe le corps (CB), le thermocouple (TC) mesure, tandis que la bague titane (BA) isole du moule froid.',
  },
  standard: {
    id: 'standard',
    shortTitle: 'Éclaté Schématique',
    title: 'Éclaté isométrique générique d’un bloc chaud complet',
    subtitle:
      'Vue éclatée complémentaire permettant de visualiser l’empilage vertical des sous-ensembles (RB → VR → DI → CB → EM → PT).',
    imageUrl: explodedStandardImg,
    aspectClass: 'aspect-[16/9]',
    hotspots: [
      { termId: 'rb', label: 'RB', xPct: 50, yPct: 12, accent: 'slate' },
      { termId: 'bc', label: 'BC', xPct: 50, yPct: 21, accent: 'slate' },
      { termId: 'vr', label: 'VR', xPct: 39, yPct: 24, accent: 'sky' },
      { termId: 'rh', label: 'RH', xPct: 57, yPct: 33, accent: 'sky' },
      { termId: 'pa', label: 'PA', xPct: 36, yPct: 43, accent: 'slate' },
      { termId: 'di', label: 'DI', xPct: 44, yPct: 50, accent: 'amber' },
      { termId: 'ca', label: 'CA', xPct: 53, yPct: 48, accent: 'amber' },
      { termId: 'co', label: 'CO', xPct: 43, yPct: 60, accent: 'amber' },
      { termId: 'cb', label: 'CB', xPct: 50, yPct: 69, accent: 'amber' },
      { termId: 'em', label: 'EM', xPct: 50, yPct: 79, accent: 'amber' },
      { termId: 'pt', label: 'PT', xPct: 41, yPct: 83, accent: 'emerald' },
      { termId: 'gc', label: 'GC', xPct: 72, yPct: 55, accent: 'amber' },
      { termId: 'bx', label: 'BX', xPct: 83, yPct: 44, accent: 'amber' },
    ],
    legendNote:
      'La coupe partielle du distributeur (DI) met en évidence le parcours du polymère fondu (orange) depuis le reçu de buse (RB) jusqu’aux corps de buse (CB).',
  },
};

export const WORKSHOP_MACHINE_MAP: MachineGlossaryCard[] = [
  {
    id: 'dvm-3021',
    filterKey: 'Eumach DVM-3021',
    name: 'Eumach DVM-3021',
    process: 'Fraisage grande capacité & forages profonds',
    image: assetUrl('/assets/hotrunner/company/machine_dvm3021.jpg'),
    summary: 'Centre d’usinage grand format pour blocs distributeurs auto, perçages équilibrés et poches chauffe.',
    termIds: ['di', 'ca', 'pl', 'rh', 'bh'],
  },
  {
    id: 'super-ntj',
    filterKey: 'SUPER NTJ',
    name: 'Nakamura SUPER NTJ',
    process: 'Tournage CNC bi-broche / embarreur Ø51',
    image: assetUrl('/assets/hotrunner/company/machine_super_ntj.jpg'),
    summary: 'Usinage rapide des corps de buses Classe 1 (A, B, C) et du reçu de buse 2 parties (150 → 50 min).',
    termIds: ['cb', 'rb', 'em', 'bp', 'vr'],
  },
  {
    id: 'ntj-100',
    filterKey: 'NTJ-100',
    name: 'Nakamura NTJ-100',
    process: 'Tournage précision petits diamètres',
    image: assetUrl('/assets/hotrunner/company/machine_ntj100.jpg'),
    summary: 'Composants fins et compacts : bagues thermiques, embouts, buses Classe 2 et cales titane.',
    termIds: ['cb', 'ba', 'em', 'tp', 'bp'],
  },
  {
    id: 'wt-150',
    filterKey: 'WT-150',
    name: 'Nakamura WT-150',
    process: 'Tournage axes & séries répétables',
    image: assetUrl('/assets/hotrunner/company/machine_wt150.jpg'),
    summary: 'Pistons, axes de vérins, leviers Optimax, ébauches de pointeaux et mécanismes Flow Driver.',
    termIds: ['vr', 'bs', 'fd', 'pt', 'bc'],
  },
  {
    id: 'wia-200',
    filterKey: 'Hyundai WIA E200MA',
    name: 'Hyundai WIA E200MA',
    process: 'Tournage-fraisage axe C (outils tournants)',
    image: assetUrl('/assets/hotrunner/company/machine_wia200.jpg'),
    summary: 'Pièces spéciales, indexation mécanique, bagues de centrage et corps de vérins spécifiques.',
    termIds: ['cb', 'pa', 'bc', 'fd', 'bs'],
  },
  {
    id: 'schaublin-st',
    filterKey: 'Schaublin / S&T',
    name: 'Schaublin 102TM-CNC & S&T TNCP-35',
    process: 'Rectification cylindrique micrométrique',
    image: assetUrl('/assets/hotrunner/company/machine_schaublin_st.jpg'),
    summary: 'Finition au micron des pointeaux, chemises, portées d’étanchéité et états de surface miroir Ra.',
    termIds: ['pt', 'ba', 'em'],
  },
];

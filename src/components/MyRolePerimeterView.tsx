import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  Edit3,
  ExternalLink,
  Factory,
  GitBranch,
  Layers,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import type { BuiltinRouteId } from '../types/app';

interface MyRolePerimeterViewProps {
  onNavigate: (route: BuiltinRouteId) => void;
}

type RoleHatId = string;

interface RoleHatConfig {
  id: string;
  label: string;
  period: string;
}

interface FlowStageScope {
  id: string;
  stepNum: number;
  shortTitle: string;
  fullTitle: string;
  raciBadge: string;
  raciTone: 'pilot' | 'arbitre' | 'support';
  hats: string[];
  perimeterSummary: string;
  concreteActions: string[];
  tools: string[];
  interfaces: string;
  cvProof: string;
  linkedRoute: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
  linkedLabel: string;
}

interface HeroKpiItem {
  label: string;
  value: string;
  sub: string;
  valueClass: string;
  subClass: string;
}

interface ArchBlockItem {
  id: string;
  step: string;
  accent: string;
  titleColor: string;
  bullets: string[];
}

interface ImpactProofItem {
  title: string;
  year: string;
  metric: string;
  gain: string;
  detail: string;
  route: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
}

interface TransverseTeamItem {
  role: string;
  scope: string;
  site: string;
}

interface CareerStepItem {
  period: string;
  role: string;
  detail: string;
}

interface MyRoleContentState {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroKpis: HeroKpiItem[];
  roleHats: RoleHatConfig[];
  section1Title: string;
  section1Subtitle: string;
  topBridgeTitle: string;
  topBridgeSubtitle: string;
  loopPhrase: string;
  stages: FlowStageScope[];
  section2Title: string;
  section2Subtitle: string;
  archBlocks: ArchBlockItem[];
  section3Title: string;
  section3Badge: string;
  impactProofs: ImpactProofItem[];
  transverseHeader: string;
  transverseTeam: TransverseTeamItem[];
  section4Title: string;
  careerTimeline: CareerStepItem[];
  toolboxTitle: string;
  toolboxText: string;
}

const STORAGE_KEY = 'hotrunner_my_role_scope_v1';

const DEFAULT_ROLE_HATS: RoleHatConfig[] = [
  { id: 'all', label: 'Vue Globale (Mon Périmètre)', period: '2008 – 2026' },
  { id: 'indus', label: 'Resp. Produit & Indus.', period: '2024 – 2026' },
  { id: 'standard', label: 'Resp. Standardisation & CAO→ERP', period: '2022 – 2024' },
  { id: 'rnd_prod', label: 'Chef de Projets Produit', period: '2019 – 2022' },
  { id: 'sav_support', label: 'Support SAV, Commerce & Usines', period: 'Transverse' },
];

const DEFAULT_CONTENT: MyRoleContentState = {
  heroEyebrow: 'ALBERTO OTTAVIANI · HOTRUNNER EUROPE (MÉRY 73) · 2008 – 2026',
  heroTitle: 'Mon Flux, Mon Périmètre & Mon Rôle Transverse',
  heroSubtitle:
    'De la revue du cahier des charges client jusqu’au SAV sur site : un rôle pivot entre Bureau d’Études, Standardisation CAO → ERP, Achats / Supply Chain et Montage multi-sites (FR · IT · PT).',
  heroKpis: [
    {
      label: 'Expérience HotRunner',
      value: '17 ans',
      sub: 'BE · Standardisation · Indus.',
      valueClass: 'text-white',
      subClass: 'text-sky-400',
    },
    {
      label: 'Équipe Transverse',
      value: '7 pers. · 3 pays',
      sub: 'Qualité · Achats · Rhéo · Montage',
      valueClass: 'text-emerald-400',
      subClass: 'text-slate-300',
    },
    {
      label: 'Crise Supply Chain',
      value: '40 % sécurisés',
      sub: 'Flux restructurés & sourcing',
      valueClass: 'text-amber-400',
      subClass: 'text-slate-300',
    },
    {
      label: 'Gains Directs Série',
      value: '+54 110 €',
      sub: 'Buse 2P · Goulottes · Colliers',
      valueClass: 'text-sky-400',
      subClass: 'text-slate-300',
    },
  ],
  roleHats: DEFAULT_ROLE_HATS,
  section1Title: '1. Cartographie de Mon Rôle & Périmètre dans le Flux Global (Cliquez une étape)',
  section1Subtitle:
    'Filtrez par « poste » pour isoler vos responsabilités à chaque étape, puis cliquez sur un bloc du flux pour voir ou modifier librement vos textes, outils et rôles.',
  topBridgeTitle:
    'PÉRIMÈTRE D’ARBITRAGE TRANSVERSE : BE ↔ STANDARDISATION CAO/ERP ↔ ACHATS ↔ PRODUCTION ↔ SAV (3 PAYS · 7 PERS.)',
  topBridgeSubtitle:
    'Management opérationnel · Standards ISO 9001 · Sécurité & Ergonomie terrain · Résolution aléas vie série',
  loopPhrase:
    'BOUCLE AMÉLIORATION CONTINUE : Retour SAV & Terrain → A3 / AMDEC → Mise à jour Standards SolidWorks & Gammes ERP',
  stages: [
    {
      id: 'stage-cdc',
      stepNum: 1,
      shortTitle: 'Commerce & CDC',
      fullTitle: '1. Cahiers des Charges (CDC/CDCF) & Support Commerce',
      raciBadge: 'Référent & Support',
      raciTone: 'support',
      hats: ['indus', 'sav_support', 'rnd_prod'],
      perimeterSummary:
        'Analyse technique des cahiers des charges clients, faisabilité des solutions spéciales et appui direct aux commerciaux.',
      concreteActions: [
        'Revue CDC / CDCF clients moulistes & OEM dès l’amont',
        'Arbitrage solutions standard vs conceptions spécifiques',
        'Appui technique aux commerciaux sur les appels d’offres complexes',
      ],
      tools: ['SolidWorks', 'Interactive Product', 'R-Project Commercial'],
      interfaces: 'Commerciaux EU/CN · Clients Moulistes · TIER 1 / OEM',
      cvProof: 'Référent cahiers des charges clients depuis 2008 (BE → Indus.)',
      linkedRoute: 'interactive-product',
      linkedLabel: 'Ouvrir Interactive Product',
    },
    {
      id: 'stage-be-std',
      stepNum: 2,
      shortTitle: 'Tri & Règles BE',
      fullTitle: '2. Règles de Conception Communes, Gammes Types & Vérification',
      raciBadge: 'Pilote & Arbitre',
      raciTone: 'pilot',
      hats: ['standard', 'indus'],
      perimeterSummary:
        'Définition des standards BE, règles de conception communes, référentiel produit et formation des équipes études FR/Chine.',
      concreteActions: [
        'Rédaction des règles de conception communes & standards ISO 9001',
        'Calculs critiques : dilatation, L/Z < 3, pression 1200 bar & serrage',
        'Arbitrage technique entre BE, Production et Achats',
      ],
      tools: ['SolidWorks PDM', 'ThermoBar', 'Simulateur L/Z & Serrage'],
      interfaces: 'Resp. BE · Tech Pro FR / Chine · Vérificateurs',
      cvProof: 'Référentiel produit & règles BE déployés sur équipes multisites',
      linkedRoute: 'lz-bending',
      linkedLabel: 'Ouvrir L/Z & Buse 2 parties',
    },
    {
      id: 'stage-cao',
      stepNum: 3,
      shortTitle: 'CAO SolidWorks',
      fullTitle: '3. Conception Modulaire, Pièces Paramétrables & Feature Palette',
      raciBadge: 'Architecte CAO',
      raciTone: 'pilot',
      hats: ['standard', 'rnd_prod'],
      perimeterSummary:
        '17 ans d’expertise SolidWorks : bibliothèques, équations, configurateurs et réduction du nombre de références.',
      concreteActions: [
        'Création de « feature palettes », équations et pièces paramétrables',
        'Standardisation des gammes (moins de références à gérer en stock)',
        'Conception de nouvelles architectures série (Buse 2 parties, Goulottes)',
      ],
      tools: ['SolidWorks (PDM, Simulation, Équations)', 'Modélisateur 3D'],
      interfaces: 'Bureau d’Études · Méthodes · Propriété Industrielle (CIR)',
      cvProof: 'Buse 2 parties : temps ÷ 3 (150→50 min), coût ÷ 2 (+18 360 €)',
      linkedRoute: 'modeler-3d',
      linkedLabel: 'Ouvrir Modélisateur 3D',
    },
    {
      id: 'stage-erp',
      stepNum: 4,
      shortTitle: 'Flux CAO → ERP',
      fullTitle: '4. Automatisation Flux SolidWorks → Access → Cegid PMI (ERP)',
      raciBadge: 'Pilote Flux Data',
      raciTone: 'pilot',
      hats: ['standard'],
      perimeterSummary:
        'Fiabilisation bout-en-bout des métadonnées techniques : gammes et ordres de fabrication générés sans ressaisie.',
      concreteActions: [
        'Pilotage des paramètres d’usinage directement dans la 3D SolidWorks',
        'Passerelle automatisée SolidWorks → Access → ERP Cegid PMI',
        'Suppression des ressaisies manuelles → baisse nette des erreurs d’OF',
      ],
      tools: ['SolidWorks PDM', 'Base Access', 'Cegid PMI V16'],
      interfaces: 'BE · Méthodes · Pôle Lancement · Ordo Atelier',
      cvProof: 'Gammes et OF générés sans ressaisie · moins d’erreurs fabrication',
      linkedRoute: 'operations',
      linkedLabel: 'Ouvrir Jumeau Entreprise (Flux)',
    },
    {
      id: 'stage-supply',
      stepNum: 5,
      shortTitle: 'Supply & Sourcing',
      fullTitle: '5. Prénomenclature, Achats Techniques & Sourcing Mondial',
      raciBadge: 'Co-Pilote & Crise',
      raciTone: 'arbitre',
      hats: ['indus', 'standard'],
      perimeterSummary:
        'Restructuration et sécurisation des flux d’approvisionnement, pilotage de l’acheteur dans l’équipe transverse et gestion de crise.',
      concreteActions: [
        'Management transverse pôle Achats & sécurisation fournisseurs clés',
        'Sourcing mondial & équilibrage fabrication Europe / Chine (Suzhou)',
        'Prénomenclature anticipée & gestion des composants critiques',
      ],
      tools: ['Cegid PMI', 'Planning Fournisseurs', 'R-Project Appro'],
      interfaces: 'Achats (équipe 7 pers.) · Fournisseurs CN/EU · Suzhou',
      cvProof: 'Crise Supply Chain : 40 % des flux restructurés et sécurisés',
      linkedRoute: 'operations',
      linkedLabel: 'Voir Supply & Manquants',
    },
    {
      id: 'stage-launch',
      stepNum: 6,
      shortTitle: 'Indus. & Lancement',
      fullTitle: '6. Industrialisation, Arbitrage Lancement & Mise en Série',
      raciBadge: 'Pilote Indus.',
      raciTone: 'pilot',
      hats: ['indus', 'rnd_prod'],
      perimeterSummary:
        'Passage fluide du prototype / dossier BE vers l’atelier : études de temps, gammes d’usinage et arbitrage priorités.',
      concreteActions: [
        'Arbitrage hebdomadaire entre BE, Production (Ordo) et Achats',
        'Industrialisation des nouveaux produits (Goulottes, Colliers chauffants)',
        'Suivi Gantt, analyse de risques AMDEC et réduction coûts de revient',
      ],
      tools: ['Gantt', 'AMDEC', 'Trello / Ordo', 'Bancs d’essai'],
      interfaces: 'Pôle Lancement FR · Usinage CNC · Rhéologie',
      cvProof: 'Goulottes -45 % coût (+24 750 €) · Colliers chauffants (+11 000 €)',
      linkedRoute: 'company',
      linkedLabel: 'Voir Usine & Parc CNC',
    },
    {
      id: 'stage-assembly',
      stepNum: 7,
      shortTitle: 'Montage 3 Pays',
      fullTitle: '7. Encadrement Montage, Qualité, Sécurité & Ergonomie (FR / IT / PT)',
      raciBadge: 'Manager Terrain',
      raciTone: 'pilot',
      hats: ['indus', 'sav_support'],
      perimeterSummary:
        'Proximité terrain quotidienne : encadrement des monteurs, qualité, sécurité, ergonomie des postes et coordination 3 pays.',
      concreteActions: [
        'Management opérationnel transverse (7 pers. · qualité, achats, rhéo, montage)',
        'Amélioration ergonomie & sécurité des postes de montage (5S)',
        'Formation des équipes aux nouveaux standards de montage & tests',
      ],
      tools: ['5S', 'A3', 'Bancs de tests thermiques/étanchéité', 'Industrie 4.0'],
      interfaces: 'Monteurs FR · Filiales Italie & Portugal · Qualité',
      cvProof: 'Management 7 personnes sur 3 pays · proximité terrain quotidienne',
      linkedRoute: 'industry-40',
      linkedLabel: 'Ouvrir Industrie 4.0',
    },
    {
      id: 'stage-sav',
      stepNum: 8,
      shortTitle: 'SAV & Amélioration',
      fullTitle: '8. Interlocuteur Principal SAV, Usines & Boucle Amélioration Continue',
      raciBadge: 'Interlocuteur Clé',
      raciTone: 'arbitre',
      hats: ['indus', 'sav_support'],
      perimeterSummary:
        'Résolution durable des aléas de vie série (ex. SAV complexe en Pologne) et réinjection du retour terrain dans les standards BE.',
      concreteActions: [
        'Interlocuteur technique principal du SAV, des commerciaux et des usines',
        'Résolution de problèmes complexes sur site (A3, AMDEC, cause racine)',
        'Boucle fermée : retour SAV → mise à jour gammes & règles SolidWorks',
      ],
      tools: ['A3 / AMDEC / SWOT', 'FNC', 'ThermoBar'],
      interfaces: 'SAV Europe (Pologne, FR, IT, PT) · Usines TIER 1 · BE',
      cvProof: 'SAV complexe Pologne résolu durablement · -50% réclamations (expérience antérieure)',
      linkedRoute: 'thermobar',
      linkedLabel: 'Ouvrir ThermoBar',
    },
  ],
  section2Title:
    '2. Mon Architecture Données Techniques : Flux CAO SolidWorks → Access → ERP Cegid PMI',
  section2Subtitle:
    'Suppression des ressaisies entre Bureau d’Études, Achats et Production : les paramètres d’usinage et nomenclatures sont pilotés dès la 3D.',
  archBlocks: [
    {
      id: 'arch-1',
      step: '1. SolidWorks 3D & PDM',
      accent: 'border-sky-300 bg-sky-50/70',
      titleColor: 'text-sky-900',
      bullets: [
        'Feature palettes & équations',
        'Pièces paramétrables & configurateurs',
        'Paramètres usinage embarqués dans le 3D',
      ],
    },
    {
      id: 'arch-2',
      step: '2. Base Access & Standards',
      accent: 'border-indigo-300 bg-indigo-50/70',
      titleColor: 'text-indigo-900',
      bullets: [
        'Métadonnées PDM contrôlées',
        'Codification & référentiel produit',
        'Gammes types & règles communes BE',
      ],
    },
    {
      id: 'arch-3',
      step: '3. Cegid PMI (ERP)',
      accent: 'border-violet-300 bg-violet-50/70',
      titleColor: 'text-violet-900',
      bullets: [
        'Nomenclatures & BOM automatiques',
        'Gammes & Ordres de Fabrication (OF) générés sans ressaisie',
        'Moins d’erreurs d’approvisionnement & d’usinage',
      ],
    },
    {
      id: 'arch-4',
      step: '4. Atelier & Multi-Sites',
      accent: 'border-emerald-300 bg-emerald-50/70',
      titleColor: 'text-emerald-900',
      bullets: [
        'Ordo atelier CNC (FR / Suzhou / PT)',
        'Prénomenclature rapide vers Achats',
        'Réduction des délais & fiabilité qualité',
      ],
    },
  ],
  section3Title: '3. Preuves d’Impact Industriel & Projets Clés',
  section3Badge: 'Gains directs & robustesse flux',
  impactProofs: [
    {
      title: 'Reçu / Buse en 2 parties',
      year: '2022',
      metric: 'Temps ÷ 3 (150 → 50 min) · Coût ÷ 2',
      gain: '+18 360 € / an',
      detail: 'Re-conception modulaire standardisée pour usinage rapide et montage simplifié.',
      route: 'lz-bending',
    },
    {
      title: 'Goulottes (Chemins de câbles)',
      year: '2020',
      metric: '-45 % de coût de production',
      gain: '+24 750 € / an',
      detail: 'Projet transverse R&D + industrialisation série, simplification assemblage atelier.',
      route: 'company',
    },
    {
      title: 'Colliers chauffants',
      year: '2021',
      metric: 'Optimisation thermique & gamme',
      gain: '+11 000 € / an',
      detail: 'Performance thermique améliorée et rationalisation des références.',
      route: 'thermobar',
    },
    {
      title: 'Crise Supply Chain & Flux CAO→ERP',
      year: '2022–2025',
      metric: '40 % des flux sécurisés · Zéro ressaisie',
      gain: 'Fiabilité OF & OTD',
      detail: 'Flux SolidWorks → Access → Cegid PMI générant gammes et OF automatiquement.',
      route: 'operations',
    },
  ],
  transverseHeader:
    'Management Transverse (7 personnes · France, Italie, Portugal + coordination Chine)',
  transverseTeam: [
    { role: 'Qualité & Conformité', scope: 'Contrôles, FNC, ISO 9001, A3 / AMDEC', site: 'FR · IT · PT' },
    { role: 'Achats & Sourcing', scope: 'Fournisseurs CN/EU, sécurisation flux, coûts', site: 'EU & Chine' },
    { role: 'Rhéologie & Thermique', scope: 'Validation écoulement, équilibrage, simulations', site: 'BE / Support' },
    { role: 'Montage & Bancs d’essai', scope: 'Encadrement terrain, sécurité, ergonomie, 5S', site: 'Méry · PT · IT' },
  ],
  section4Title: '4. Évolution & Légitimité Terrain (2008 – 2026)',
  careerTimeline: [
    {
      period: '2024 – mars 2026',
      role: 'Responsable produit et industrialisation',
      detail:
        'Management 7 pers. (3 pays), industrialisation, sourcing mondial, ergonomie montage, SAV complexe (Pologne).',
    },
    {
      period: '2022 – 2024',
      role: 'Responsable standardisation',
      detail:
        'Règles communes BE, flux SolidWorks → Access → ERP sans ressaisie, arbitrage BE/Prod/Achats, 40 % flux sécurisés.',
    },
    {
      period: '2019 – 2021',
      role: 'Chef de projets produit',
      detail: 'Projets R&D série (goulottes -45 %, colliers, buse 2 parties), brevets, marques, CIR.',
    },
    {
      period: '2016 – 2018',
      role: 'Technicien standardisation',
      detail: 'Métadonnées SolidWorks–ERP, bancs d’essai, migrations logicielles.',
    },
    {
      period: '2008 – 2016',
      role: 'Technicien bureau d’études',
      detail: 'Référent cahiers des charges clients, conception SolidWorks d’ensembles complexes.',
    },
  ],
  toolboxTitle: 'Boîte à Outils Méthodes & Terrain',
  toolboxText:
    'A3 · AMDEC · SWOT · 5S · ISO 9001 · Ergonomie postes · SolidWorks PDM · Access · Cegid PMI · Trello · Génie Industriel (VAE 2026).',
};

const OLD_LOOP_PREFIX = '← BOUCLE AMÉLIORATION CONTINUE :';

function loadContent(): MyRoleContentState {
  if (typeof window === 'undefined') return DEFAULT_CONTENT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONTENT;
    const parsed = JSON.parse(raw) as Partial<MyRoleContentState>;
    const normalizedLoop =
      typeof parsed.loopPhrase === 'string' && parsed.loopPhrase.startsWith(OLD_LOOP_PREFIX)
        ? parsed.loopPhrase.replace(/^←\s*/, '')
        : parsed.loopPhrase;
    return {
      ...DEFAULT_CONTENT,
      ...parsed,
      loopPhrase: normalizedLoop || DEFAULT_CONTENT.loopPhrase,
      roleHats:
        Array.isArray(parsed.roleHats) && parsed.roleHats.length >= 2
          ? parsed.roleHats
          : DEFAULT_ROLE_HATS,
      heroKpis:
        Array.isArray(parsed.heroKpis) && parsed.heroKpis.length === DEFAULT_CONTENT.heroKpis.length
          ? parsed.heroKpis
          : DEFAULT_CONTENT.heroKpis,
      stages:
        Array.isArray(parsed.stages) && parsed.stages.length === DEFAULT_CONTENT.stages.length
          ? parsed.stages
          : DEFAULT_CONTENT.stages,
      archBlocks:
        Array.isArray(parsed.archBlocks) &&
        parsed.archBlocks.length === DEFAULT_CONTENT.archBlocks.length
          ? parsed.archBlocks
          : DEFAULT_CONTENT.archBlocks,
      impactProofs:
        Array.isArray(parsed.impactProofs) &&
        parsed.impactProofs.length === DEFAULT_CONTENT.impactProofs.length
          ? parsed.impactProofs
          : DEFAULT_CONTENT.impactProofs,
      transverseTeam:
        Array.isArray(parsed.transverseTeam) &&
        parsed.transverseTeam.length === DEFAULT_CONTENT.transverseTeam.length
          ? parsed.transverseTeam
          : DEFAULT_CONTENT.transverseTeam,
      careerTimeline:
        Array.isArray(parsed.careerTimeline) &&
        parsed.careerTimeline.length === DEFAULT_CONTENT.careerTimeline.length
          ? parsed.careerTimeline
          : DEFAULT_CONTENT.careerTimeline,
    };
  } catch {
    return DEFAULT_CONTENT;
  }
}

export function MyRolePerimeterView({ onNavigate }: MyRolePerimeterViewProps) {
  const [content, setContent] = useState<MyRoleContentState>(loadContent);
  const [editMode, setEditMode] = useState(false);
  const [editPostesPanel, setEditPostesPanel] = useState(false);
  const [activeHat, setActiveHat] = useState<RoleHatId>('all');
  const [selectedStageId, setSelectedStageId] = useState<string>('stage-erp');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    } catch {
      // ignore quota errors
    }
  }, [content]);

  const selectedStage = useMemo(
    () => content.stages.find((s) => s.id === selectedStageId) ?? content.stages[0],
    [content.stages, selectedStageId]
  );

  const activeHatObj = useMemo(
    () => content.roleHats.find((h) => h.id === activeHat) ?? content.roleHats[0],
    [content.roleHats, activeHat]
  );

  const isStageHighlighted = (stage: FlowStageScope) =>
    activeHat === 'all' || stage.hats.includes(activeHat);

  const updateField = <K extends keyof MyRoleContentState>(
    key: K,
    value: MyRoleContentState[K]
  ) => {
    setContent((prev) => ({ ...prev, [key]: value }));
  };

  const updateStage = (stageId: string, patch: Partial<FlowStageScope>) => {
    setContent((prev) => ({
      ...prev,
      stages: prev.stages.map((s) => (s.id === stageId ? { ...s, ...patch } : s)),
    }));
  };

  const toggleStageHat = (stageId: string, hatId: string) => {
    if (hatId === 'all') return;
    setContent((prev) => ({
      ...prev,
      stages: prev.stages.map((s) => {
        if (s.id !== stageId) return s;
        const exists = s.hats.includes(hatId);
        return {
          ...s,
          hats: exists ? s.hats.filter((h) => h !== hatId) : [...s.hats, hatId],
        };
      }),
    }));
  };

  const updateRoleHat = (hatId: string, patch: Partial<RoleHatConfig>) => {
    setContent((prev) => ({
      ...prev,
      roleHats: prev.roleHats.map((h) => (h.id === hatId ? { ...h, ...patch } : h)),
    }));
  };

  const addRoleHat = () => {
    const newId = `custom_${Date.now()}`;
    const newHat: RoleHatConfig = {
      id: newId,
      label: 'Nouveau Poste',
      period: '2026',
    };
    setContent((prev) => ({
      ...prev,
      roleHats: [...prev.roleHats, newHat],
    }));
    setActiveHat(newId);
    setEditPostesPanel(true);
  };

  const removeRoleHat = (hatId: string) => {
    if (hatId === 'all') return;
    setContent((prev) => ({
      ...prev,
      roleHats: prev.roleHats.filter((h) => h.id !== hatId),
      stages: prev.stages.map((s) => ({
        ...s,
        hats: s.hats.filter((h) => h !== hatId),
      })),
    }));
    if (activeHat === hatId) setActiveHat('all');
  };

  const updateStageAction = (stageId: string, idx: number, value: string) => {
    setContent((prev) => ({
      ...prev,
      stages: prev.stages.map((s) => {
        if (s.id !== stageId) return s;
        const nextActions = [...s.concreteActions];
        nextActions[idx] = value;
        return { ...s, concreteActions: nextActions };
      }),
    }));
  };

  const addStageAction = (stageId: string) => {
    setContent((prev) => ({
      ...prev,
      stages: prev.stages.map((s) =>
        s.id === stageId ? { ...s, concreteActions: [...s.concreteActions, 'Nouvelle action / livrable'] } : s
      ),
    }));
  };

  const removeStageAction = (stageId: string, idx: number) => {
    setContent((prev) => ({
      ...prev,
      stages: prev.stages.map((s) => {
        if (s.id !== stageId || s.concreteActions.length <= 1) return s;
        return { ...s, concreteActions: s.concreteActions.filter((_, i) => i !== idx) };
      }),
    }));
  };

  const goAdjacentStage = (dir: -1 | 1) => {
    const curIdx = content.stages.findIndex((s) => s.id === selectedStage.id);
    if (curIdx === -1) return;
    const nextIdx = (curIdx + dir + content.stages.length) % content.stages.length;
    setSelectedStageId(content.stages[nextIdx].id);
  };

  const handleResetAll = () => {
    setContent(DEFAULT_CONTENT);
    setActiveHat('all');
    localStorage.removeItem(STORAGE_KEY);
  };

  const archIcons = [Cpu, Layers, Database, Factory];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* HERO HEADER: ALBERTO OTTAVIANI PERIMETER & PROFILE */}
      <section className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl flex-1">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
              <Compass className="w-4 h-4 shrink-0" />
              {editMode ? (
                <input
                  type="text"
                  value={content.heroEyebrow}
                  onChange={(e) => updateField('heroEyebrow', e.target.value)}
                  className="w-full px-2.5 py-1 rounded bg-slate-900 border border-sky-500/60 text-sky-300 text-xs font-bold"
                />
              ) : (
                <span>{content.heroEyebrow}</span>
              )}
            </div>

            {editMode ? (
              <input
                type="text"
                value={content.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-sky-500/60 text-white text-xl sm:text-2xl font-extrabold"
              />
            ) : (
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {content.heroTitle}
              </h1>
            )}

            {editMode ? (
              <textarea
                rows={2}
                value={content.heroSubtitle}
                onChange={(e) => updateField('heroSubtitle', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-sm leading-relaxed"
              />
            ) : (
              <p className="text-sm text-slate-300 leading-relaxed">{content.heroSubtitle}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                editMode
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/60'
              }`}
            >
              {editMode ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
              <span>{editMode ? 'Terminer édition' : 'Modifier les phrases'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              title="Réinitialiser toutes les phrases par défaut"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('operations')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Jumeau Entreprise (Flux)</span>
            </button>
          </div>
        </div>

        {/* 4 Key Proof Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-700/80">
          {content.heroKpis.map((kpi, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
              {editMode ? (
                <>
                  <input
                    type="text"
                    value={kpi.label}
                    onChange={(e) => {
                      const next = [...content.heroKpis];
                      next[idx] = { ...kpi, label: e.target.value };
                      updateField('heroKpis', next);
                    }}
                    className="w-full px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[11px] text-slate-300"
                  />
                  <input
                    type="text"
                    value={kpi.value}
                    onChange={(e) => {
                      const next = [...content.heroKpis];
                      next[idx] = { ...kpi, value: e.target.value };
                      updateField('heroKpis', next);
                    }}
                    className={`w-full px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-base font-extrabold font-mono ${kpi.valueClass}`}
                  />
                  <input
                    type="text"
                    value={kpi.sub}
                    onChange={(e) => {
                      const next = [...content.heroKpis];
                      next[idx] = { ...kpi, sub: e.target.value };
                      updateField('heroKpis', next);
                    }}
                    className={`w-full px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[11px] ${kpi.subClass}`}
                  />
                </>
              ) : (
                <>
                  <div className="text-[11px] text-slate-400 font-medium">{kpi.label}</div>
                  <div className={`text-xl font-extrabold font-mono tabular-nums mt-0.5 ${kpi.valueClass}`}>
                    {kpi.value}
                  </div>
                  <div className={`text-[11px] ${kpi.subClass}`}>{kpi.sub}</div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 1: ROLE / HAT SELECTOR & INTERACTIVE FLOW DIAGRAM */}
      <section className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3.5">
          {/* Full-width Title Row (no squeezing!) */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              {editMode ? (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={content.section1Title}
                    onChange={(e) => updateField('section1Title', e.target.value)}
                    className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-sky-400 rounded-md"
                  />
                  <input
                    type="text"
                    value={content.section1Subtitle}
                    onChange={(e) => updateField('section1Subtitle', e.target.value)}
                    className="w-full px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md"
                  />
                </div>
              ) : (
                <>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-950 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>{content.section1Title}</span>
                  </h2>
                  <p className="text-xs text-slate-600">{content.section1Subtitle}</p>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditPostesPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  editPostesPanel
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-300'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editPostesPanel ? 'Fermer config. postes' : 'Configurer postes & étapes'}</span>
              </button>
            </div>
          </div>

          {/* Role / Hat Selector Pills across full width */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            {content.roleHats.map((hat) => {
              const active = activeHat === hat.id;
              return (
                <button
                  key={hat.id}
                  type="button"
                  onClick={() => setActiveHat(hat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span>{hat.label}</span>
                  <span className="ml-1.5 text-[10px] opacity-75 font-mono">{hat.period}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={addRoleHat}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-dashed border-sky-400 text-sky-800 bg-sky-50/70 hover:bg-sky-100 cursor-pointer"
            >
              + Ajouter un poste
            </button>
          </div>

          {/* Easy Role / Stage Association Panel */}
          {(editPostesPanel || editMode) && (
            <div className="rounded-xl border border-sky-300 bg-sky-50/70 p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-sky-950">
                  Configuration du poste sélectionné : « {activeHatObj.label} »
                </div>
                {activeHatObj.id !== 'all' && (
                  <button
                    type="button"
                    onClick={() => removeRoleHat(activeHatObj.id)}
                    className="px-2.5 py-1 text-[11px] font-bold text-red-700 bg-white border border-red-300 rounded hover:bg-red-50 cursor-pointer"
                  >
                    Supprimer ce poste
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Intitulé du poste / filtre</label>
                  <input
                    type="text"
                    value={activeHatObj.label}
                    onChange={(e) => updateRoleHat(activeHatObj.id, { label: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-0.5">Période affichée</label>
                  <input
                    type="text"
                    value={activeHatObj.period}
                    onChange={(e) => updateRoleHat(activeHatObj.id, { period: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono text-slate-800"
                  />
                </div>
              </div>

              {activeHatObj.id === 'all' ? (
                <p className="text-[11px] text-slate-700">
                  « Vue Globale » met en avant les 8 étapes. Cliquez sur un poste spécifique ci-dessus (ou ajoutez-en un) pour choisir facilement quelles étapes s’allument pour ce poste.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-800">
                    Cliquez sur les étapes actives pour « {activeHatObj.label} » :
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {content.stages.map((st) => {
                      const included = st.hats.includes(activeHatObj.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleStageHat(st.id, activeHatObj.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer ${
                            included
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          <span>{included ? '✓' : '+'}</span>
                          <span>
                            {st.stepNum}. {st.shortTitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* INLINE DIAGRAM BANNER PHRASES EDITOR (WHEN EDIT MODE ON) */}
        {editMode && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-300 text-xs">
            <div>
              <label className="block font-bold text-amber-950 mb-1">
                Phrase bandeau haut (Périmètre Transverse)
              </label>
              <input
                type="text"
                value={content.topBridgeTitle}
                onChange={(e) => updateField('topBridgeTitle', e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded font-bold text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-amber-950 mb-1">
                Sous-phrase bandeau haut
              </label>
              <input
                type="text"
                value={content.topBridgeSubtitle}
                onChange={(e) => updateField('topBridgeSubtitle', e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded font-medium text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-emerald-950 mb-1">
                Phrase boucle basse (Amélioration Continue)
              </label>
              <input
                type="text"
                value={content.loopPhrase}
                onChange={(e) => updateField('loopPhrase', e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-emerald-400 rounded font-bold text-emerald-950"
              />
            </div>
          </div>
        )}

        {/* INTERACTIVE SVG FLOW MAP SHOWING ALBERTO'S SCOPE & TRANSVERSE BRIDGES */}
        <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-3 overflow-x-auto">
          <svg
            viewBox="0 0 1320 350"
            className="min-w-[1040px] w-full h-auto select-none"
            role="img"
            aria-label="Positionnement du périmètre et du rôle d'Alberto Ottaviani dans le flux HotRunner"
          >
            {/* Top Bridge: Périmètre Transverse & Arbitrage (Auto-wrapping inside box) */}
            <rect
              x="176"
              y="10"
              width="978"
              height="52"
              rx="8"
              fill="#EFF6FF"
              stroke="#1D4ED8"
              strokeWidth="1.6"
              strokeDasharray="6,3"
            />
            <foreignObject x="186" y="13" width="958" height="46">
              <div className="w-full h-full flex flex-col items-center justify-center text-center leading-tight px-2">
                <div className="text-[11px] font-extrabold text-[#1E3A8A] truncate max-w-full">
                  {content.topBridgeTitle}
                </div>
                <div className="text-[9.5px] font-semibold text-[#2563EB] mt-0.5 truncate max-w-full">
                  {content.topBridgeSubtitle}
                </div>
              </div>
            </foreignObject>

            {/* Connecting Vertical Ties from Top Bridge to Stages 2..8 */}
            {[2, 3, 4, 5, 6, 7, 8].map((step) => {
              const cx = 24 + (step - 1) * 161 + 72;
              return (
                <line
                  key={`tie-${step}`}
                  x1={cx}
                  y1={62}
                  x2={cx}
                  y2={88}
                  stroke="#60A5FA"
                  strokeWidth="1.6"
                  strokeDasharray="3,3"
                />
              );
            })}

            {/* 8 Flow Stages */}
            {content.stages.map((stage, idx) => {
              const x = 24 + idx * 161;
              const y = 88;
              const w = 144;
              const h = 156;
              const highlighted = isStageHighlighted(stage);
              const isSelected = selectedStage.id === stage.id;
              const toneColors =
                stage.raciTone === 'pilot'
                  ? { header: '#0B192C', border: '#0284C7', bg: '#FFFFFF', badgeBg: '#DBEAFE', badgeText: '#1E3A8A' }
                  : stage.raciTone === 'arbitre'
                  ? { header: '#B45309', border: '#D97706', bg: '#FFFBEB', badgeBg: '#FEF3C7', badgeText: '#92400E' }
                  : { header: '#334155', border: '#64748B', bg: '#F8FAFC', badgeBg: '#E2E8F0', badgeText: '#334155' };

              return (
                <g
                  key={stage.id}
                  onClick={() => setSelectedStageId(stage.id)}
                  className="cursor-pointer"
                  opacity={highlighted ? 1 : 0.28}
                >
                  {/* Arrow connector to next stage */}
                  {idx < content.stages.length - 1 && (
                    <path
                      d={`M ${x + w} ${y + h / 2} L ${x + w + 12} ${y + h / 2}`}
                      stroke="#475569"
                      strokeWidth="2"
                    />
                  )}
                  {idx < content.stages.length - 1 && (
                    <polygon
                      points={`${x + w + 10},${y + h / 2 - 4} ${x + w + 17},${y + h / 2} ${x + w + 10},${y + h / 2 + 4}`}
                      fill="#475569"
                    />
                  )}

                  {/* Stage Card */}
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={9}
                    fill={toneColors.bg}
                    stroke={isSelected ? '#0284C7' : toneColors.border}
                    strokeWidth={isSelected ? 3.2 : 1.4}
                  />
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={36}
                    rx={9}
                    fill={toneColors.header}
                  />
                  <rect x={x} y={y + 26} width={w} height={10} fill={toneColors.header} />

                  <text x={x + w / 2} y={y + 14} textAnchor="middle" fontSize="9" fontWeight="700" fill="#93C5FD">
                    ÉTAPE {stage.stepNum}
                  </text>
                  <foreignObject x={x + 4} y={y + 17} width={w - 8} height={18}>
                    <div className="w-full h-full flex items-center justify-center text-center text-[10.5px] font-extrabold text-white truncate px-1">
                      {stage.shortTitle}
                    </div>
                  </foreignObject>

                  {/* RACI Role Tag */}
                  <rect
                    x={x + 10}
                    y={y + 44}
                    width={w - 20}
                    height={21}
                    rx={4}
                    fill={toneColors.badgeBg}
                  />
                  <foreignObject x={x + 12} y={y + 45} width={w - 24} height={19}>
                    <div
                      className="w-full h-full flex items-center justify-center text-center text-[9.2px] font-extrabold truncate px-1"
                      style={{ color: toneColors.badgeText }}
                    >
                      {stage.raciBadge}
                    </div>
                  </foreignObject>

                  <foreignObject x={x + 8} y={y + 72} width={w - 16} height={78}>
                    <div className="text-[10px] text-slate-700 leading-snug text-center font-medium">
                      {stage.concreteActions[0]}
                    </div>
                  </foreignObject>
                </g>
              );
            })}

            {/* Bottom Feedback Loop: Amélioration Continue Terrain & SAV -> Standards BE */}
            <path
              d="M 1220 246 L 1220 302 L 257 302 L 257 250"
              fill="none"
              stroke="#059669"
              strokeWidth="2.4"
            />
            <polygon points="252,254 257,243 262,254" fill="#059669" />

            {/* Auto-sizing green container so text NEVER overflows or gets crossed by the green line */}
            <foreignObject x="275" y="274" width="925" height="58">
              <div className="w-full h-full flex items-center justify-center">
                <div className="inline-block max-w-[905px] bg-[#ECFDF5] border-[1.5px] border-emerald-600 rounded-md px-4 py-1.5 text-[10.5px] font-extrabold text-emerald-900 text-center leading-snug">
                  {content.loopPhrase}
                </div>
              </div>
            </foreignObject>
          </svg>
        </div>

        {/* SELECTED STAGE DEEP-DIVE PANEL (DIRECTLY EDITABLE) */}
        <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/70 pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-sky-950">
                Détail de l’étape sélectionnée · Étape {selectedStage.stepNum} / {content.stages.length}
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => goAdjacentStage(-1)}
                  className="px-2 py-0.5 text-[11px] font-bold bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                >
                  ← Étape préc.
                </button>
                <button
                  type="button"
                  onClick={() => goAdjacentStage(1)}
                  className="px-2 py-0.5 text-[11px] font-bold bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer"
                >
                  Étape suiv. →
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className={`inline-flex items-center gap-1 px-3 py-1 text-[11px] font-bold rounded-md border cursor-pointer ${
                editMode
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-white border-sky-300 text-sky-800 hover:bg-sky-100'
              }`}
            >
              {editMode ? <Check className="w-3 h-3" /> : <Edit3 className="w-3 h-3" />}
              <span>{editMode ? 'Terminer & enregistrer' : 'Modifier tout le texte de cette étape'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-2">
              {editMode ? (
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">Titre court (bloc)</label>
                      <input
                        type="text"
                        value={selectedStage.shortTitle}
                        onChange={(e) => updateStage(selectedStage.id, { shortTitle: e.target.value })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">Badge RACI</label>
                      <input
                        type="text"
                        value={selectedStage.raciBadge}
                        onChange={(e) => updateStage(selectedStage.id, { raciBadge: e.target.value })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-0.5">Couleur bloc</label>
                      <select
                        value={selectedStage.raciTone}
                        onChange={(e) =>
                          updateStage(selectedStage.id, {
                            raciTone: e.target.value as FlowStageScope['raciTone'],
                          })
                        }
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-semibold text-slate-900"
                      >
                        <option value="pilot">Pilote (Bleu)</option>
                        <option value="arbitre">Arbitre (Orange)</option>
                        <option value="support">Support (Gris)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Interfaces</label>
                    <input
                      type="text"
                      value={selectedStage.interfaces}
                      onChange={(e) => updateStage(selectedStage.id, { interfaces: e.target.value })}
                      className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Titre complet</label>
                    <input
                      type="text"
                      value={selectedStage.fullTitle}
                      onChange={(e) => updateStage(selectedStage.id, { fullTitle: e.target.value })}
                      className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded font-extrabold text-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">Phrase résumé périmètre</label>
                    <textarea
                      rows={2}
                      value={selectedStage.perimeterSummary}
                      onChange={(e) =>
                        updateStage(selectedStage.id, { perimeterSummary: e.target.value })
                      }
                      className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-0.5">
                      Outils &amp; logiciels (séparés par une virgule)
                    </label>
                    <input
                      type="text"
                      value={selectedStage.tools.join(', ')}
                      onChange={(e) =>
                        updateStage(selectedStage.id, {
                          tools: e.target.value
                            .split(',')
                            .map((item) => item.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded font-mono text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Postes associés à cette étape :
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {content.roleHats
                        .filter((h) => h.id !== 'all')
                        .map((hat) => {
                          const checked = selectedStage.hats.includes(hat.id);
                          return (
                            <button
                              key={hat.id}
                              type="button"
                              onClick={() => toggleStageHat(selectedStage.id, hat.id)}
                              className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer ${
                                checked
                                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                                  : 'bg-white text-slate-600 border-slate-300'
                              }`}
                            >
                              {checked ? '✓ ' : '+ '}
                              {hat.label}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-[#0B192C] text-white text-[11px] font-bold">
                      Étape {selectedStage.stepNum} · {selectedStage.raciBadge}
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      {selectedStage.interfaces}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-950">
                    {selectedStage.fullTitle}
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {selectedStage.perimeterSummary}
                  </p>
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {selectedStage.tools.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[11px] font-mono font-semibold text-slate-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  Missions &amp; Livrables concrets {editMode ? '(1ère ligne = texte sur le bloc)' : ':'}
                </span>
                {editMode && (
                  <button
                    type="button"
                    onClick={() => addStageAction(selectedStage.id)}
                    className="px-2 py-0.5 text-[11px] font-bold bg-white border border-emerald-400 text-emerald-800 rounded hover:bg-emerald-50 cursor-pointer"
                  >
                    + Ligne
                  </button>
                )}
              </div>
              {editMode ? (
                <div className="space-y-1.5">
                  {selectedStage.concreteActions.map((act, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                      <input
                        type="text"
                        value={act}
                        onChange={(e) => updateStageAction(selectedStage.id, idx, e.target.value)}
                        className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900"
                      />
                      {selectedStage.concreteActions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeStageAction(selectedStage.id, idx)}
                          title="Supprimer cette ligne"
                          className="px-2 py-1 text-xs font-bold text-red-700 bg-white border border-slate-300 rounded hover:bg-red-50 cursor-pointer"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="space-y-1.5 text-xs text-slate-800">
                  {selectedStage.concreteActions.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="lg:col-span-3 flex flex-col justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Preuve Terrain / CV
                </div>
                {editMode ? (
                  <textarea
                    rows={2}
                    value={selectedStage.cvProof}
                    onChange={(e) => updateStage(selectedStage.id, { cvProof: e.target.value })}
                    className="w-full mt-1 px-2 py-1 text-xs bg-slate-50 border border-slate-300 rounded font-bold text-slate-900"
                  />
                ) : (
                  <p className="text-xs font-bold text-slate-900 mt-1 leading-snug">
                    {selectedStage.cvProof}
                  </p>
                )}
              </div>
              {editMode ? (
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    Texte du bouton lien
                  </label>
                  <input
                    type="text"
                    value={selectedStage.linkedLabel}
                    onChange={(e) => updateStage(selectedStage.id, { linkedLabel: e.target.value })}
                    className="w-full px-2 py-1 text-xs bg-slate-50 border border-slate-300 rounded font-bold text-sky-800"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate(selectedStage.linkedRoute)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                >
                  <span>{selectedStage.linkedLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: MON FLUX DIGITAL SIGNATURE : SOLIDWORKS -> ACCESS -> CEGID ERP */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
        <div className="space-y-1">
          {editMode ? (
            <div className="space-y-1.5">
              <input
                type="text"
                value={content.section2Title}
                onChange={(e) => updateField('section2Title', e.target.value)}
                className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-indigo-400 rounded-md"
              />
              <input
                type="text"
                value={content.section2Subtitle}
                onChange={(e) => updateField('section2Subtitle', e.target.value)}
                className="w-full px-2.5 py-1 text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-md"
              />
            </div>
          ) : (
            <>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
                <Database className="w-4 h-4 text-indigo-700 shrink-0" />
                <span>{content.section2Title}</span>
              </h2>
              <p className="text-xs text-slate-600">{content.section2Subtitle}</p>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          {content.archBlocks.map((block, idx) => {
            const Icon = archIcons[idx] ?? Database;
            return (
              <div key={block.id} className="relative flex items-stretch gap-2">
                <div className={`flex-1 rounded-xl border p-4 space-y-2 ${block.accent}`}>
                  <div className={`flex items-center gap-2 text-xs font-extrabold ${block.titleColor}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    {editMode ? (
                      <input
                        type="text"
                        value={block.step}
                        onChange={(e) => {
                          const next = [...content.archBlocks];
                          next[idx] = { ...block, step: e.target.value };
                          updateField('archBlocks', next);
                        }}
                        className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded text-xs font-extrabold text-slate-900"
                      />
                    ) : (
                      <span>{block.step}</span>
                    )}
                  </div>
                  {editMode ? (
                    <div className="space-y-1">
                      {block.bullets.map((b, bIdx) => (
                        <input
                          key={bIdx}
                          type="text"
                          value={b}
                          onChange={(e) => {
                            const next = [...content.archBlocks];
                            const nextBullets = [...block.bullets];
                            nextBullets[bIdx] = e.target.value;
                            next[idx] = { ...block, bullets: nextBullets };
                            updateField('archBlocks', next);
                          }}
                          className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded text-xs text-slate-800"
                        />
                      ))}
                    </div>
                  ) : (
                    <ul className="space-y-1 text-xs text-slate-800">
                      {block.bullets.map((b, bIdx) => (
                        <li key={bIdx}>• {b}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {idx < 3 && (
                  <div className="hidden md:flex items-center text-slate-400">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: RÉSULTATS CHIFFRÉS + ÉQUIPE TRANSVERSE + PARCOURS 2008-2026 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Industrial & Financial Gains (7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {editMode ? (
              <div className="flex-1 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={content.section3Title}
                  onChange={(e) => updateField('section3Title', e.target.value)}
                  className="flex-1 min-w-[240px] px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-emerald-400 rounded"
                />
                <input
                  type="text"
                  value={content.section3Badge}
                  onChange={(e) => updateField('section3Badge', e.target.value)}
                  className="px-2.5 py-1 text-xs font-mono font-bold text-emerald-800 bg-slate-50 border border-slate-300 rounded"
                />
              </div>
            ) : (
              <>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                  <span>{content.section3Title}</span>
                </h2>
                <span className="text-xs font-mono font-bold text-emerald-800">
                  {content.section3Badge}
                </span>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {content.impactProofs.map((item, idx) =>
              editMode ? (
                <div
                  key={idx}
                  className="rounded-xl border border-sky-300 bg-slate-50 p-3.5 space-y-1.5 text-xs"
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={item.year}
                      onChange={(e) => {
                        const next = [...content.impactProofs];
                        next[idx] = { ...item, year: e.target.value };
                        updateField('impactProofs', next);
                      }}
                      className="px-2 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-600"
                    />
                    <input
                      type="text"
                      value={item.gain}
                      onChange={(e) => {
                        const next = [...content.impactProofs];
                        next[idx] = { ...item, gain: e.target.value };
                        updateField('impactProofs', next);
                      }}
                      className="px-2 py-0.5 bg-white border border-slate-300 rounded font-mono font-extrabold text-emerald-700"
                    />
                  </div>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...content.impactProofs];
                      next[idx] = { ...item, title: e.target.value };
                      updateField('impactProofs', next);
                    }}
                    className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded font-extrabold text-slate-950"
                  />
                  <input
                    type="text"
                    value={item.metric}
                    onChange={(e) => {
                      const next = [...content.impactProofs];
                      next[idx] = { ...item, metric: e.target.value };
                      updateField('impactProofs', next);
                    }}
                    className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded font-bold text-sky-800"
                  />
                  <textarea
                    rows={2}
                    value={item.detail}
                    onChange={(e) => {
                      const next = [...content.impactProofs];
                      next[idx] = { ...item, detail: e.target.value };
                      updateField('impactProofs', next);
                    }}
                    className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded text-[11px] text-slate-700"
                  />
                </div>
              ) : (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="text-left rounded-xl border border-slate-200 hover:border-sky-400 bg-slate-50/70 hover:bg-white p-4 space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold text-slate-500">{item.year}</span>
                    <span className="font-extrabold text-emerald-700">{item.gain}</span>
                  </div>
                  <div className="text-sm font-extrabold text-slate-950">{item.title}</div>
                  <div className="text-xs font-bold text-sky-800">{item.metric}</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{item.detail}</p>
                </button>
              )
            )}
          </div>

          {/* Transverse Team (7 people / 3 countries) */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            {editMode ? (
              <input
                type="text"
                value={content.transverseHeader}
                onChange={(e) => updateField('transverseHeader', e.target.value)}
                className="w-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-800 bg-slate-50 border border-sky-300 rounded"
              />
            ) : (
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-700" />
                <span>{content.transverseHeader}</span>
              </h3>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {content.transverseTeam.map((t, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-1"
                >
                  {editMode ? (
                    <>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={t.role}
                          onChange={(e) => {
                            const next = [...content.transverseTeam];
                            next[idx] = { ...t, role: e.target.value };
                            updateField('transverseTeam', next);
                          }}
                          className="flex-1 px-2 py-0.5 bg-white border border-slate-300 rounded text-xs font-extrabold text-slate-950"
                        />
                        <input
                          type="text"
                          value={t.site}
                          onChange={(e) => {
                            const next = [...content.transverseTeam];
                            next[idx] = { ...t, site: e.target.value };
                            updateField('transverseTeam', next);
                          }}
                          className="w-24 px-2 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono font-bold text-sky-800"
                        />
                      </div>
                      <input
                        type="text"
                        value={t.scope}
                        onChange={(e) => {
                          const next = [...content.transverseTeam];
                          next[idx] = { ...t, scope: e.target.value };
                          updateField('transverseTeam', next);
                        }}
                        className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded text-[11px] text-slate-700"
                      />
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-950">{t.role}</span>
                        <span className="text-[10px] font-mono font-bold text-sky-800">{t.site}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">{t.scope}</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Career Arc & Methodology Pillars (5 cols) */}
        <section className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-4">
          {editMode ? (
            <input
              type="text"
              value={content.section4Title}
              onChange={(e) => updateField('section4Title', e.target.value)}
              className="w-full px-2.5 py-1 text-sm font-extrabold text-slate-950 bg-slate-50 border border-amber-400 rounded"
            />
          ) : (
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600" />
              <span>{content.section4Title}</span>
            </h2>
          )}

          <div className="space-y-2.5">
            {content.careerTimeline.map((step, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl border ${
                  i === 0 ? 'bg-sky-50/70 border-sky-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                {editMode ? (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={step.role}
                        onChange={(e) => {
                          const next = [...content.careerTimeline];
                          next[i] = { ...step, role: e.target.value };
                          updateField('careerTimeline', next);
                        }}
                        className="flex-1 px-2 py-0.5 bg-white border border-slate-300 rounded text-xs font-extrabold text-slate-950"
                      />
                      <input
                        type="text"
                        value={step.period}
                        onChange={(e) => {
                          const next = [...content.careerTimeline];
                          next[i] = { ...step, period: e.target.value };
                          updateField('careerTimeline', next);
                        }}
                        className="w-28 px-2 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono font-bold text-sky-800"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={step.detail}
                      onChange={(e) => {
                        const next = [...content.careerTimeline];
                        next[i] = { ...step, detail: e.target.value };
                        updateField('careerTimeline', next);
                      }}
                      className="w-full px-2 py-0.5 bg-white border border-slate-300 rounded text-[11px] text-slate-700"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-950">{step.role}</span>
                      <span className="text-[10px] font-mono font-bold text-sky-800 shrink-0">
                        {step.period}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                      {step.detail}
                    </p>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-[#0B192C] text-white space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-sky-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {editMode ? (
                <input
                  type="text"
                  value={content.toolboxTitle}
                  onChange={(e) => updateField('toolboxTitle', e.target.value)}
                  className="w-full px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-sky-300 font-extrabold"
                />
              ) : (
                <span>{content.toolboxTitle}</span>
              )}
            </div>
            {editMode ? (
              <textarea
                rows={2}
                value={content.toolboxText}
                onChange={(e) => updateField('toolboxText', e.target.value)}
                className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-slate-200 text-xs"
              />
            ) : (
              <p className="text-slate-200 leading-relaxed">
                <Wrench className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                {content.toolboxText}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

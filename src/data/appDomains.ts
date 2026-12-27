import type { BuiltinRouteId, LauncherAppItem } from '../types/app';

export type AppPoleId = 'conception' | 'calculs' | 'methodes' | 'usine' | 'perso';
export type LauncherDomainGroup = 'pro_perso' | 'pro_injection';

export interface AppPoleGroup {
  id: AppPoleId;
  title: string;
  shortNavLabel: string;
  description: string;
  accentColor: string;
  routes: {
    route: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
    navLabel: string;
    subtitle: string;
  }[];
}

export const APP_POLE_GROUPS: AppPoleGroup[] = [
  {
    id: 'conception',
    title: 'Conception Produit & Essais Thermiques',
    shortNavLabel: 'Conception & 3D',
    description: 'Sélection gammes chaudes, modélisation 3D et banc thermique multizone',
    accentColor: '#0284C7',
    routes: [
      {
        route: 'interactive-product',
        navLabel: 'Interactive Product',
        subtitle: 'Sélecteur buses A–D & gammes',
      },
      {
        route: 'hotrunner-ranges',
        navLabel: 'Gammes HotRunner',
        subtitle: 'Plaques, épaisseurs, buses & options',
      },
      {
        route: 'hotrunner-glossary',
        navLabel: 'Lexique Bloc Chaud',
        subtitle: 'Codes DI/CB/RB, machines & éclatés',
      },
      {
        route: 'nozzle-heating-bench',
        navLabel: 'Banc Chauffe Buse',
        subtitle: 'Colliers, THC, spirale Mono & gains',
      },
      {
        route: 'modeler-3d',
        navLabel: 'Modélisateur 3D',
        subtitle: 'Configurateur bloc chaud & Passerelle SW',
      },
      {
        route: 'injection-3d',
        navLabel: 'Simulation presse 3D',
        subtitle: 'Presse complète + bloc chaud 5 buses séquentielles',
      },
      {
        route: 'rheology',
        navLabel: 'Simulateur Rhéologie',
        subtitle: 'Remplissage Moldflow 2D, P, T°, soudures & η(γ̇)',
      },
    ],
  },
  {
    id: 'calculs',
    title: 'Calculs RDM, Pression & Dilatation',
    shortNavLabel: 'Calculs RDM',
    description: 'Dimensionnement mécanique, pression Lamé, serrage VDI 2230 et flexion ΔL',
    accentColor: '#2563EB',
    routes: [
      {
        route: 'dilatation',
        navLabel: 'Dilatation Thermique',
        subtitle: 'Calcul ΔL = L₀ · α · ΔT',
      },
      {
        route: 'thermobar',
        navLabel: 'ThermoBar · 800–1200 bar',
        subtitle: 'Paroi épaisse Lamé à 250–320 °C',
      },
      {
        route: 'torque',
        navLabel: 'Couple Serrage M36',
        subtitle: 'Précharge & filets bimatières',
      },
      {
        route: 'bending',
        navLabel: 'Flexion Barre & Tube',
        subtitle: 'Effort max & flèche Øi/Øe',
      },
      {
        route: 'lz-bending',
        navLabel: 'L/Z & Flexion ΔL',
        subtitle: 'Ratio L/Z & fuite frettage',
      },
    ],
  },
  {
    id: 'methodes',
    title: 'Méthodes, Flux & Planification',
    shortNavLabel: 'Méthodes & Flux',
    description: 'Boîte à outils interactive, rôle transverse, jumeau flux et stock sécurité',
    accentColor: '#0F766E',
    routes: [
      {
        route: 'methodology',
        navLabel: 'Méthodologie & Outils',
        subtitle: 'Flux méthode + Kraljic, ANOVA, APS, BPM',
      },
      {
        route: 'operations',
        navLabel: 'Ordo, Jumeau & Simu.',
        subtitle: 'Trello, flux CN/EU, PPTX & KPI',
      },
      {
        route: 'safety-stock',
        navLabel: 'Stock Sécurité Client',
        subtitle: 'Réservoir & planning S20→S29',
      },
      {
        route: 'planner',
        navLabel: 'Planificateur d’Études',
        subtitle: 'Jalons projets moulistes',
      },
    ],
  },
  {
    id: 'usine',
    title: 'Usine 4.0, Groupe & Gestion',
    shortNavLabel: 'Usine & Gestion',
    description: 'Rentabilité entreprise, supervision IIoT machines et comparaison énergie',
    accentColor: '#0369A1',
    routes: [
      {
        route: 'company-finance',
        navLabel: 'Gestion & Rentabilité',
        subtitle: 'Salaires, bâtiment, OPEX & seuil',
      },
      {
        route: 'industry-40',
        navLabel: 'Industrie 4.0 · IIoT',
        subtitle: 'Capteurs CNC, TRS & alertes',
      },
      {
        route: 'company',
        navLabel: 'Groupe HotRunner & Énergie',
        subtitle: 'Parc CNC, Méry & élec vs hydraulique',
      },
    ],
  },
  {
    id: 'perso',
    title: 'Espace Personnel · CV, Candidatures & Planning',
    shortNavLabel: 'Perso & CV',
    description: 'CV entretien, suivi candidatures IA, planning unifié Mon Jardin & Widget PC',
    accentColor: '#1E3A8A',
    routes: [
      {
        route: 'cv-profile',
        navLabel: 'CV Interactif & Compétences',
        subtitle: 'Présentation entretien, KPIs & 8 situations VAE',
      },
      {
        route: 'job-tracker',
        navLabel: 'Suivi Candidatures & Analyse CV',
        subtitle: 'Excel FT/VAE, classement /10, IA URL & relances',
      },
      {
        route: 'unified-calendar',
        navLabel: 'Planning Unifié, Jardin & Widget',
        subtitle: 'Emploi, taille arbres, To-Do & Widget PC',
      },
      {
        route: 'quality-iso',
        navLabel: 'Qualité & Normes ISO',
        subtitle: 'ISO 9001, 14001, 45001, IATF 16949 & audits',
      },
      {
        route: 'a3-management',
        navLabel: 'Démarche A3 & 2025',
        subtitle: 'Méthode Lean + 6 planches RUNIPSYS au propre',
      },
      {
        route: 'my-scope',
        navLabel: 'Mon Flux & Périmètre',
        subtitle: 'Rôle transverse & passerelle CAO→ERP',
      },
    ],
  },
];

export function getPoleForRoute(route?: BuiltinRouteId): AppPoleId | 'custom' {
  if (!route || route === 'custom-app') return 'custom';
  for (const grp of APP_POLE_GROUPS) {
    if (grp.routes.some((r) => r.route === route)) return grp.id;
  }
  return 'custom';
}

const PRO_PERSO_ROUTES = new Set<BuiltinRouteId>([
  'cv-profile',
  'job-tracker',
  'unified-calendar',
  'methodology',
  'quality-iso',
  'a3-management',
  'my-scope',
  'planner',
]);

const COMPACT_SUMMARIES: Record<string, string> = {
  'cv-profile': 'Parcours, KPIs et situations VAE',
  'job-tracker': 'Classement /10, relances et offres',
  'unified-calendar': 'Emploi, jardin, To-Do, widget PC',
  methodology: 'Kraljic, ANOVA, AMDEC et flux',
  'quality-iso': 'ISO 9001, 14001, IATF et audits',
  'a3-management': 'Méthode Lean et 6 A3 2025',
  'my-scope': 'Rôle transverse CAO vers ERP',
  planner: 'Kanban et jalons projets techniques',
  'interactive-product': 'Sélecteur buses A–D et gammes',
  'hotrunner-ranges': 'Plaques, épaisseurs et options gammes',
  'hotrunner-glossary': 'Codes DI/CB/RB, machines et éclatés',
  'nozzle-heating-bench': 'Colliers, THC et profil thermique',
  'modeler-3d': 'Configurateur bloc et passerelle SW',
  'injection-3d': 'Presse coupe et 5 buses',
  rheology: 'Moldflow 2D, pression et soudures',
  dilatation: 'Calcul ΔL blocs et buses',
  thermobar: 'Tenue Lamé 1200 bar @ 320 °C',
  torque: 'Précharge filets bimatières VDI 2230',
  bending: 'Effort max et flèche à chaud',
  'lz-bending': 'Ratio L/Z et fuite frettage',
  operations: 'Flux CN/EU, Trello et KPIs',
  'safety-stock': 'Réservoir tampon et cadence presse',
  'company-finance': 'Salaires, OPEX CNC et seuil',
  'industry-40': 'Capteurs CNC, TRS et alertes',
  company: 'Usine Méry, CNC et ROI',
  'app-custom-clamping': 'Tonnage presse empreinte et pression',
};

export function getLauncherGroupForApp(app: LauncherAppItem): LauncherDomainGroup {
  if (app.isBuiltin && app.builtinRoute && PRO_PERSO_ROUTES.has(app.builtinRoute)) {
    return 'pro_perso';
  }
  if (!app.isBuiltin) {
    if (app.id === 'app-custom-clamping') return 'pro_injection';
    if (app.category === 'Ingénierie' || app.category === 'Calcul' || app.category === '3D & CAO') {
      return 'pro_injection';
    }
    return 'pro_perso';
  }
  return 'pro_injection';
}

export function getCompactSummaryForApp(app: LauncherAppItem): string {
  if (app.builtinRoute && COMPACT_SUMMARIES[app.builtinRoute]) {
    return COMPACT_SUMMARIES[app.builtinRoute];
  }
  if (COMPACT_SUMMARIES[app.id]) {
    return COMPACT_SUMMARIES[app.id];
  }
  const words = (app.subtitle || app.description || app.category).trim().split(/\s+/);
  return words.slice(0, 5).join(' ');
}

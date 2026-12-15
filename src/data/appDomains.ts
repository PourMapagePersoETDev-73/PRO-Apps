import type { BuiltinRouteId } from '../types/app';

export type AppPoleId = 'conception' | 'calculs' | 'methodes' | 'usine' | 'perso';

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
        navLabel: 'Injection 3D · Presse & Pare-chocs',
        subtitle: 'Presse complète + bloc chaud 5 buses séquentielles',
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

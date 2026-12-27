import { ENGINEERING_SITUATIONS, UTT_BLOCKS } from '../data/cvProfileData';
import { DEFAULT_INDUSTRY40_STATE } from '../data/defaultIndustry40';
import {
  ALL_MATERIALS,
  EASYTIP_MATERIALS,
  PRODUCT_FAMILIES,
  PRODUCT_OPTIONS,
  TECHTIP_MATERIALS,
} from '../data/interactiveProductData';
import { METHOD_SCENARIOS, METHODOLOGY_CONCEPTS } from '../data/methodologyData';
import { MATERIALS as THERMOBAR_MATERIALS } from '../data/thermobarMaterials';
import { A3_SHEETS_2025, ISO_STANDARDS } from '../data/qualityAndA3Data';
import { HOTRUNNER_GLOSSARY_TERMS } from '../data/hotrunnerGlossaryData';
import type { BuiltinRouteId, LauncherAppItem } from '../types/app';

export interface DeepSearchTarget {
  route: BuiltinRouteId;
  methodologyTab?: 'flow' | 'library' | 'indicators';
  conceptId?: string;
  scenarioId?: string;
  benchTab?:
    | 'bench'
    | 'protocol'
    | 'optimized'
    | 'cpk'
    | 'abaque'
    | 'gains'
    | 'trials'
    | 'analysis';
  opsTab?: 'board' | 'flux_ppt' | 'milestones' | 'twin' | 'logistics' | 'kpis';
  companyTab?: 'energy' | 'group' | 'machines' | 'g4' | 'trajectory';
  cvTab?: 'cv' | 'situations' | 'enterprise';
  situationId?: string;
  jobTab?: 'ranking' | 'excel' | 'submit' | 'planning';
  calendarTab?: 'calendar' | 'garden' | 'todos' | 'widget';
  qualityTab?: 'standards' | 'hls-pdca' | 'audit';
  standardId?: string;
  a3Tab?: 'sheets' | 'method' | 'synthesis';
  a3SheetId?: string;
}

export interface DeepSearchEntry {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accentColor: string;
  target: DeepSearchTarget;
  normalizedTitle: string;
  normalizedText: string;
}

export interface AppSearchMatch {
  app: LauncherAppItem;
  matchedHints: string[];
  score: number;
}

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’\-_/.,?!:;()[\]{}+°·•&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSearchQuery(query: string): string[] {
  const norm = normalizeSearchText(query);
  if (!norm) return [];
  return norm.split(' ').filter((tok) => tok.length > 0);
}

export function matchesAllTokens(normalizedHaystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  return tokens.every((tok) => normalizedHaystack.includes(tok));
}

const ROUTE_EXTRA_KEYWORDS: Partial<Record<BuiltinRouteId, string>> = {
  'interactive-product':
    'buse easytip techtip viscosite debit volume empreinte gamme optimax modulflow runflow stepflow lateral bimatiere pointe seuils polymeres matiere plastique',
  'hotrunner-ranges':
    'gammes hotrunner plaques epaisseurs manifold logement verin entraxe pression optimax modulflow runflow stepflow lateral bimatiere buses rf08 rf22 comparatif encombrement',
  'hotrunner-glossary':
    'lexique vocabulaire bloc chaud di distributeur cb corps buse rb recu em embout pt pointeau ba bague co collier tc thermocouple gc goulotte bx boitier harting vr verin rh rampe hydraulique pl plaque client modulflow optimax basculeur eclate coupe super ntj eumach',
  'nozzle-heating-bench':
    'chauffe buse collier thermocouple thc multizone monozone spirale spires pas variable longueur spire reservoir calorifique plastique z156 z832 zoppas acim jouanin h380 camera ir protocole depart protocole optimise facteur w kg masse acier cpk cp normalite gauss weibull anova taguchi rsm 135 essais 1799',
  'modeler-3d':
    '3d cao bloc chaud distributeur pointeau colliers vue eclatee threejs export import stl glb gltf obj 3mf ply sldprt sldasm step passerelle solidworks macro vba cotes assemblage dessiner',
  'injection-3d':
    'injection plastique 3d anime presse horizontale complete genouillere vis plastification clapet tremie granules bloc chaud hotrunner 5 buses pointeaux pare chocs voiture automobile cascade sequentielle simultanee ligne soudure moule fermeture ejection refroidissement pp epdm pc abs pa6 gf30 tonnage',
  rheology:
    'rheologie moldflow remplissage simulation hele shaw cross wlf viscosite cisaillement pression injection force fermeture tonnage ligne soudure poche air event short shot court shot retassure figeage cascade sequentielle ratio l e pp abs pc pa66 gf30 pom peek',
  dilatation:
    'dilatation thermique delta l longueur acier titane cube2 inox chauffe 260 alesage arbre serrage jeu',
  thermobar:
    'pression lame bar 800 1000 1200 paroi epaisse von mises 1.2312 1.2344 h13 304l 316l peek titane cube2 contrainte',
  torque:
    'couple serrage filetages m36 m24 m30 m42 m48 vdi 2230 precharge arrachement grippage frottement cle dynamometrique',
  bending:
    'flexion barre tube creux fleche appuis rp02 module young moment quadratique inertie',
  'lz-bending':
    'lz ratio dilatation frettage jeu fuite matiere buse 2 parties solidworks rdm demi dilatation 125 ecrou pression contact',
  methodology:
    'methodologie boite a outils kraljic anova aps bpm bpmn amdec iec 60812 ipr msp spc cpk cp vsm pareto abc 80 20 ishikawa 5m 5 pourquoi 8d 5s smed kanban bete a cornes apte pieuvre qqoqccp plan d experience doe taguchi l4 l8 l9 factoriel equipe projet raci securite iso 12100 loto consignation duerp ergonomie',
  'quality-iso':
    'qualite normes iso 9001 14001 45001 19011 50001 13485 27001 iatf 16949 smq sme sst qse hls pdca deming audit interne checklist ppap apqp msa spc fnc capa',
  'a3-management':
    'a3 demarche toyota lean hoshin kanri runipsys 2025 strategie r&d std rheologie be achats logistique montage portugal italie qc fnc gantt swot excel megatech brevets',
  'my-scope':
    'flux perimetre role transverse solidworks access cegid pmi erp france italie portugal alberto ottaviani standardisation nomenclature',
  operations:
    'ordonnancement jumeau numerique flux chine europe suzhou trello kpi pptx powerpoint export simulateur injection jalons logistique',
  'safety-stock':
    'stock securite client reservoir tampon surproduction cadence presse s20 s29 rupture',
  planner: 'planificateur etudes gantt jalons moulistes kanban charge be',
  'company-finance':
    'gestion entreprise rentabilite p&l ebitda salaires batiment opex seuil point mort marge prix de revient usine taux horaire dirigeant cadre technicien operateur csv points mois flotte voitures lld scenarios',
  'industry-40':
    'industrie 4.0 iiot capteurs cnc trs oee opc ua mqtt modbus mtconnect alertes broche vibration super ntj wt 150 ntj 100 wia schaublin eumach',
  company:
    'groupe hotrunner mery savoie wuhan windsor atelier parc cnc electrique hydraulique energie roi emporia kwh g4 ptfe 08 douille flow driver eumach imsa ibarmia nakamura schaublin modulflow optimax stepflow colliers coolflow',
  'cv-profile':
    'cv curriculum vitae alberto ottaviani entretien competences vae utt rncp 37743 ingenieur genie industriel rectimo aviation salon k2025 sav pologne goulotte recu buse colliers chauffants flux numerique access 52 tables solidworks cegid pmi',
  'job-tracker':
    'emploi candidature recherche travail offre excel suivi demarches classement compatibilite alpee etudin 3d techniwood prodways rumilly ge vernova coris alpha 3i supply chain outdoor atral antaes aktid mnd relance courrier entretien ia gemini url lien',
  'unified-calendar':
    'calendrier planning unifie mon jardin taille arbres verger pommiers poiriers savoie to do list notes rapides memos widget bureau windows cmd hta ics alerte relance',
};

function makeEntry(
  id: string,
  title: string,
  subtitle: string,
  badge: string,
  accentColor: string,
  target: DeepSearchTarget,
  extraSearchText: string
): DeepSearchEntry {
  return {
    id,
    title,
    subtitle,
    badge,
    accentColor,
    target,
    normalizedTitle: normalizeSearchText(`${title} ${subtitle} ${badge}`),
    normalizedText: normalizeSearchText(`${title} ${subtitle} ${badge} ${extraSearchText}`),
  };
}

function buildDeepSearchEntries(): DeepSearchEntry[] {
  const entries: DeepSearchEntry[] = [];

  // 1. All Methodology Concepts (16 interactive concepts)
  for (const c of METHODOLOGY_CONCEPTS) {
    const pillarsText = (c.pillars ?? []).map((p) => `${p.title} ${p.detail}`).join(' ');
    const guideText = c.implementationGuide
      .map(
        (step) =>
          `${step.stepTitle} ${step.bullets.map((b) => `${b.lead} ${b.text}`).join(' ')}`
      )
      .join(' ');
    const tableText = c.sampleTable
      ? `${c.sampleTable.title} ${c.sampleTable.headers.join(' ')} ${c.sampleTable.rows
          .flat()
          .join(' ')}`
      : '';
    const relatedText = c.relatedConcepts.map((r) => `${r.label} ${r.summary}`).join(' ');

    entries.push(
      makeEntry(
        `concept-${c.id}`,
        c.name,
        `${c.category} · ${c.tagline}`,
        'Méthode · Concept',
        '#0F766E',
        { route: 'methodology', methodologyTab: 'library', conceptId: c.id },
        `${c.shortName} ${c.standardRef ?? ''} ${c.definition} ${c.whatIsItFor} ${c.benefits.join(
          ' '
        )} ${c.whenToUse} ${c.keyFormulaOrRule} ${pillarsText} ${guideText} ${tableText} ${
          c.industrialExample
        } ${c.pitfallToAvoid} ${relatedText}`
      )
    );
  }

  // 2. All Methodology Guided Scenarios (7 interactive workflows)
  for (const sc of METHOD_SCENARIOS) {
    const stepsText = sc.steps
      .map(
        (st) =>
          `${st.title} ${st.roleSummary} ${st.objective} ${st.checklist.join(' ')} ${
            st.concreteExample
          } ${st.deliverable} ${st.tools.map((t) => t.label).join(' ')}`
      )
      .join(' ');

    entries.push(
      makeEntry(
        `scenario-${sc.id}`,
        sc.situationTitle,
        `${sc.domainLabel} · ${sc.steps.length} étapes guidées`,
        'Scénario Guidé',
        '#0284C7',
        { route: 'methodology', methodologyTab: 'flow', scenarioId: sc.id },
        `${sc.userPromptExample} ${sc.summary} ${stepsText}`
      )
    );
  }

  // 3. Nozzle Heating Bench Sub-Tabs & Specific Analysis Features
  const benchTabs: {
    tab: NonNullable<DeepSearchTarget['benchTab']>;
    title: string;
    subtitle: string;
    keywords: string;
  }[] = [
    {
      tab: 'bench',
      title: '1. Banc Virtuel Chauffe Buse (Monozone & Multizone)',
      subtitle: 'Simulation 1D, caméra IR, spires variables, pas de spire, longueur spire, THC',
      keywords:
        'banc essai chauffe buse monozone multizone spire spires pas variable serrees milieu longueur totale zoppas acim jouanin thc thermocouple camera ir h380 tube protection aluminium cuivre 135 essais',
    },
    {
      tab: 'protocol',
      title: '2. Protocole de Départ (Essais Historiques)',
      subtitle: 'Reconstitution de ce que les essais initiaux auraient donné vs comportement réel',
      keywords:
        'protocole depart initial essais historiques buse 37 colliers echecs point froid surchauffe comportement thermique',
    },
    {
      tab: 'optimized',
      title: '3. Protocole Optimisé & Facteur Puissance / Masse (W/kg)',
      subtitle: 'Plan d’essais optimal, ratio W/kg selon masse acier des corps de buses',
      keywords:
        'protocole optimise ideal plan essais reduit facteur w kg watt par kilo masse acier corps de buse densite puissance chauffage inertie thermique',
    },
    {
      tab: 'cpk',
      title: '4. Statistiques, Capabilité Cpk, ANOVA & DoE Taguchi/RSM',
      subtitle: 'Cp, Cpk, loi normale Gauss, Weibull, ANOVA et comparaison DoE Taguchi / RSM',
      keywords:
        'statistiques cpk cp capabilite dispersion ecart type sigma normale gauss weibull anova doe taguchi rsm plan experience 1 an 4 ans 10 ans 135 essais',
    },
    {
      tab: 'abaque',
      title: '5. Abaque Espacement Max entre Colliers',
      subtitle: 'Règles 40 / 60 / 80 mm et limites techniques selon longueur buse',
      keywords: 'abaque espacement distance max colliers 40 60 80 mm longueur buse',
    },
    {
      tab: 'gains',
      title: '6. Matrice Gains (1 799 combinaisons)',
      subtitle: 'Gains annuels (+11,3 k€/an) et optimisation Z156–Z832',
      keywords: 'matrice gains 1799 combinaisons economique cout energie parc z156 z832',
    },
    {
      tab: 'trials',
      title: '7. Journal des Essais Bruts PDF (135 essais)',
      subtitle: 'Historique complet des relevés thermocouple et essais laboratoire',
      keywords: 'journal essais bruts pdf 135 releves mesures laboratoire z156 z832',
    },
    {
      tab: 'analysis',
      title: '8. Analyse Thermocouple (THC) & Flux Thermique',
      subtitle: 'Positionnement optimal du thermocouple et transfert vers le moule',
      keywords: 'analyse thc thermocouple position flux thermique pont thermique seuil',
    },
  ];

  for (const bt of benchTabs) {
    entries.push(
      makeEntry(
        `bench-${bt.tab}`,
        bt.title,
        bt.subtitle,
        'Banc Chauffe · Onglet',
        '#EA580C',
        { route: 'nozzle-heating-bench', benchTab: bt.tab },
        bt.keywords
      )
    );
  }

  // 4. Product Families, Options & Polymer Materials (Interactive Product)
  for (const fam of PRODUCT_FAMILIES) {
    const compatText = fam.compatibilityRows
      .map((r) => `${r.feature} ${r.status} ${r.detail}`)
      .join(' ');
    const variantsText = fam.plateVariants
      .map((v) => `${v.label} ${v.energyLabel} ${v.pressureBar} ${v.minPitchMm}`)
      .join(' ');
    entries.push(
      makeEntry(
        `family-${fam.id}`,
        `Gamme ${fam.name} — ${fam.tagline}`,
        `${fam.plateSummary} · Buses ${fam.supportedNozzles.join('/')}`,
        'Gamme Produit',
        fam.accentColor,
        { route: 'interactive-product' },
        `${fam.description} ${fam.gateStyle} ${fam.highlights.join(' ')} ${compatText} ${variantsText}`
      )
    );
  }

  for (const opt of PRODUCT_OPTIONS) {
    entries.push(
      makeEntry(
        `option-${opt.id}`,
        opt.label,
        `${opt.category} · ${opt.detail}`,
        'Option Produit',
        '#0284C7',
        { route: 'interactive-product' },
        `${opt.category} ${opt.detail} interactive product`
      )
    );
  }

  entries.push(
    makeEntry(
      'materials-polymers',
      'Matières plastiques injectées (EASYTIP / TECHTIP)',
      `${EASYTIP_MATERIALS.join(', ')} · ${TECHTIP_MATERIALS.join(', ')}`,
      'Polymères · Résines',
      '#0284C7',
      { route: 'interactive-product' },
      `${ALL_MATERIALS.join(' ')} viscosite debit empreinte buse a b c d`
    )
  );

  // 5. ThermoBar & RDM Materials (1.2312, 1.2344, 304L, PEEK, Titane, CuBe2...)
  for (const mat of THERMOBAR_MATERIALS) {
    entries.push(
      makeEntry(
        `mat-${mat.id}`,
        mat.name,
        `${mat.family} · ${mat.serviceRangeLabel} · ${mat.designation}`,
        'Matériau RDM',
        mat.color,
        { route: 'thermobar' },
        `${mat.shortName} ${mat.sourceStandard} ${mat.notes} lame paroi epaisse von mises dilatation`
      )
    );
  }

  // 6. RDM Specialized Calculators Sub-Topics
  entries.push(
    makeEntry(
      'rdm-lz-frettage',
      'Frettage, Fuite Matière & Buse 2 Parties (Ratio L/Z < 3)',
      'Simulation demi-dilatation ~125 °C, jeu radial sous écrou et comparaison montage froid',
      'Calcul RDM · L/Z',
      '#DC2626',
      { route: 'lz-bending' },
      'lz ratio frettage emmanchement serre fuite matiere buse 2 parties jeu radial solidworks flexion dilatation 125'
    ),
    makeEntry(
      'rdm-torque-m36',
      'Couple de serrage VDI 2230 (Filetages M24 à M48 · M36×1.5)',
      'Précharge axiale, coefficient de frottement, limite arrachement et grippage à chaud',
      'Calcul RDM · Serrage',
      '#7C3AED',
      { route: 'torque' },
      'couple serrage vdi 2230 m36 m24 m30 m42 m48 filetage precharge arrachement grippage bague'
    ),
    makeEntry(
      'rdm-bending-tube',
      'Flexion Barre & Tube Creux (Øe / Øi)',
      'Calcul de flèche maximale, contrainte admissible Rp0,2 et moment quadratique',
      'Calcul RDM · Flexion',
      '#0F766E',
      { route: 'bending' },
      'flexion barre tube creux fleche appuis moment quadratique rp02 module young'
    ),
    makeEntry(
      'cad-solidworks-bridge',
      'Passerelle SolidWorks & Import CAO 3D (.STL / .GLB / .OBJ / .3MF)',
      'Piloter SolidWorks local (ouvrir, cotes, assemblage, dessiner pièce) et importer vos fichiers 3D',
      'Conception 3D · CAO',
      '#0F766E',
      { route: 'modeler-3d' },
      'passerelle solidworks sw macro vba ps1 com sldprt sldasm step iges stl glb gltf obj 3mf import export'
    ),
    makeEntry(
      'bumper-injection-3d',
      'Simulation presse 3D',
      'Presse complète en coupe (vis, trémie, genouillère) + bloc chaud HotRunner 5 buses séquentielles',
      'Conception 3D · Injection',
      '#EA580C',
      { route: 'injection-3d' },
      'presse injection horizontale vis fourreau clapet tremie bloc chaud hotrunner 5 buses pare chocs voiture automobile 3d anime sequentielle cascade ligne soudure pp epdm pc abs pa6 moule'
    ),
    makeEntry(
      'rheology-moldflow-sim',
      'Simulateur Rhéologie (style Moldflow)',
      'Cartes remplissage 2D, pression, température, cisaillement, soudures, air et courbe viscosité η(γ̇)',
      'Pro Injection · Rhéologie',
      '#0284C7',
      { route: 'rheology' },
      'rheologie moldflow remplissage hele shaw cross wlf viscosite cisaillement pression soudures poches air eventage court shot cascade'
    )
  );

  // 7. Operations Hub Tabs & Digital Twin
  const opsTabs: {
    tab: NonNullable<DeepSearchTarget['opsTab']>;
    title: string;
    subtitle: string;
    keywords: string;
  }[] = [
    {
      tab: 'board',
      title: 'Tableau Kanban Projets & Affaires',
      subtitle: 'Suivi BE, Devis, CAO, Usinage et Livraison',
      keywords: 'kanban tableau affaires projets client priorite trello',
    },
    {
      tab: 'flux_ppt',
      title: 'Schéma Flux Global & Export PowerPoint (PPTX)',
      subtitle: 'Double flux Chine / Europe, boucles indices & export PPTX 100% modifiable',
      keywords: 'schema flux global pptx powerpoint export modifiable chine europe suzhou r-project cegid',
    },
    {
      tab: 'twin',
      title: 'Jumeau Numérique Bloc Chaud & Presse',
      subtitle: 'Simulation température, pression injection et temps de cycle',
      keywords: 'jumeau numerique simulateur injection temps cycle pression temperature',
    },
    {
      tab: 'milestones',
      title: 'Jalons & Échéancier Affaires',
      subtitle: 'Suivi des jalons critiques et retards projets',
      keywords: 'jalons echeancier planning retard livrables',
    },
    {
      tab: 'logistics',
      title: 'Logistique Pièces, Stock & Expéditions',
      subtitle: 'Suivi fabrication CNC, traitements, métrologie et transport',
      keywords: 'logistique pieces usinage traitement metrologie stock expeditions',
    },
    {
      tab: 'kpis',
      title: 'KPIs Direction, BE & Supply Chain',
      subtitle: 'OTD, charge BE, taux ruptures, pré-nomenclatures et FNC',
      keywords: 'kpi indicateurs otd charge be rupture prenomenclature fnc',
    },
  ];

  for (const ot of opsTabs) {
    entries.push(
      makeEntry(
        `ops-${ot.tab}`,
        ot.title,
        ot.subtitle,
        'Opérations · Onglet',
        '#0369A1',
        { route: 'operations', opsTab: ot.tab },
        ot.keywords
      )
    );
  }

  // 8. Company & Energy Tabs + Industry 4.0 CNC Machines
  const companyTabs: {
    tab: NonNullable<DeepSearchTarget['companyTab']>;
    title: string;
    subtitle: string;
    keywords: string;
  }[] = [
    {
      tab: 'energy',
      title: 'Comparatif Électrique vs Hydraulique (ROI & Emporia)',
      subtitle: 'Mesures réelles 1,16 vs 0,24 kWh/buse/24h et temps d’amortissement',
      keywords: 'electrique hydraulique roi tco emporia kwh consommation buse energie amortissement',
    },
    {
      tab: 'group',
      title: 'Groupe HotRunner, Siège Méry & Filiales Monde',
      subtitle: 'France Méry (Savoie), Allemagne, Italie, Ibérie, Slovaquie, USA, Chine Wuhan',
      keywords: 'groupe mery savoie chambéry wuhan chine windsor usa allemagne italie iberie slovaquie',
    },
    {
      tab: 'machines',
      title: 'Parc Machines CNC & Atelier d’Usinage Interne',
      subtitle: 'SUPER NTJ, WT-150, NTJ-100, Hyundai WIA, Schaublin, Eumach DVM-3021',
      keywords: 'parc machines cnc atelier tournage fraisage rectification schaublin super ntj wt 150',
    },
    {
      tab: 'g4',
      title: 'Innovations G4+ & Fiabilité SAV',
      subtitle: 'Étanchéité PTFE 08 (> 1M cycles), douille Ø46, axes céramique, Flow Driver',
      keywords: 'innovations g4 ptfe 08 etancheite 1 million cycles douille 46 axes ceramique flow driver flow control',
    },
    {
      tab: 'trajectory',
      title: 'Trajectoire Runipsys 2020–2025 · Bateau & Voiture vers le Mur',
      subtitle: 'Animation effort d’évitement (0°→180°), force CA, mur conjoncture/social & PDF source',
      keywords: 'trajectoire mur gouffre bateau voiture yudo rachat 2020 2021 2022 2023 2024 2025 conjoncture social licenciements ca resultat net braquage 180',
    },
  ];

  for (const term of HOTRUNNER_GLOSSARY_TERMS) {
    entries.push(
      makeEntry(
        `glossary-${term.id}`,
        `${term.code} · ${term.name}`,
        `${term.category} — ${term.machines[0] ?? term.englishName}`,
        'Lexique Bloc Chaud',
        '#D97706',
        { route: 'hotrunner-glossary' },
        `${term.code} ${term.name} ${term.englishName} ${term.role} ${term.materials} ${term.machines.join(' ')} ${term.workshopNote}`
      )
    );
  }

  for (const ct of companyTabs) {
    entries.push(
      makeEntry(
        `company-${ct.tab}`,
        ct.title,
        ct.subtitle,
        'Groupe & Énergie',
        '#0B192C',
        { route: 'company', companyTab: ct.tab },
        ct.keywords
      )
    );
  }

  for (const m of DEFAULT_INDUSTRY40_STATE.machines) {
    const sensorText = m.sensors.map((s) => `${s.label} ${s.protocol} ${s.address}`).join(' ');
    entries.push(
      makeEntry(
        `i40-${m.id}`,
        `${m.code} · ${m.name}`,
        `${m.zone} · TRS ${m.oeePct}% · ${m.operatorOrNote}`,
        'Industrie 4.0 · CNC',
        '#0D9488',
        { route: 'industry-40' },
        `${sensorText} iiot capteurs télémétrie`
      )
    );
  }

  // 9. Personal CV & All 8 Engineering VAE Situations
  entries.push(
    makeEntry(
      'cv-main',
      'CV Interactif Alberto Ottaviani (1998 – 2026)',
      'Parcours entretien, KPIs, compétences, langues, formations & timeline',
      'Perso · CV Entretien',
      '#1E3A8A',
      { route: 'cv-profile', cvTab: 'cv' },
      'cv curriculum vitae alberto ottaviani entretien experience rectimo aviation la biolle savoie solidworks cegid pmi access anglais b2'
    )
  );

  for (const sit of ENGINEERING_SITUATIONS) {
    const kpiBlob = sit.kpis.map((k) => `${k.value} ${k.label}`).join(' ');
    entries.push(
      makeEntry(
        `cv-sit-${sit.id}`,
        `Situation ${sit.number}/8 · ${sit.title}`,
        `${sit.period} · ${sit.roleAtTime} · Pôle ${sit.cluster}`,
        'Compétences · VAE UTT',
        '#0F766E',
        { route: 'cv-profile', cvTab: 'situations', situationId: sit.id },
        `${sit.tagline} ${sit.keyTakeaway} ${kpiBlob} ${sit.methodsAndSkills.join(' ')} ${sit.academicReview.notions}`
      )
    );
  }

  for (const blk of UTT_BLOCKS) {
    entries.push(
      makeEntry(
        `utt-block-${blk.code}`,
        `Bloc UTT ${blk.code} · ${blk.title}`,
        `${blk.subtitle} — Référentiel Ingénieur RNCP 37743`,
        'Référentiel UTT',
        blk.colorHex,
        { route: 'cv-profile', cvTab: 'situations' },
        `vae utt genie industriel rncp 37743 bloc ${blk.code} ${blk.title} ${blk.subtitle}`
      )
    );
  }

  // 10. Job Search Tracker & Unified Calendar / Garden / PC Widget
  entries.push(
    makeEntry(
      'job-ranking',
      'Classement Offres & Analyse Compatibilité CV/VAE (/10)',
      'ALPEE 9,5 · ETUD’IN 3D 8,5 · Techniwood 8,5 · GE Vernova 8 · Masquer postes clos',
      'Emploi · Classement',
      '#0284C7',
      { route: 'job-tracker', jobTab: 'ranking' },
      'classement offres emploi alpee etudin 3d techniwood prodways ge vernova coris alpha 3i supply chain outdoor atral compatibilite cv vae'
    ),
    makeEntry(
      'job-excel',
      'Tableau Suivi Démarches Excel FT/VAE + Export CSV',
      'Colonnes complètes (entreprise, distance, salaire, envoi, relance, entretien, statut)',
      'Emploi · Excel',
      '#0F766E',
      { route: 'job-tracker', jobTab: 'excel' },
      'suivi demarches excel tableau candidatures aktid mnd cts kali antaes mecalac pfeiffer celeros csv'
    ),
    makeEntry(
      'job-submit-ai',
      'Soumettre Nouvelle Offre (Lien Internet ou Texte + Analyse IA)',
      'Extraction automatique des colonnes, score /10 vs CV Alberto et situations UTT liées',
      'Emploi · IA Gemini',
      '#2563EB',
      { route: 'job-tracker', jobTab: 'submit' },
      'soumettre offre lien url copier coller analyse ia gemini compatibilite cv'
    ),
    makeEntry(
      'job-alerts',
      'Planning Envois Courriers & Alertes de Relance',
      'Suivi J+7, emails de remerciement, entretiens et synchronisation calendrier',
      'Emploi · Relances',
      '#D97706',
      { route: 'job-tracker', jobTab: 'planning' },
      'planning envoi courrier alerte relance remerciement entretien france travail'
    ),
    makeEntry(
      'cal-unified',
      'Calendrier Unifié (Emploi + Mon Jardin + Ingénierie + VAE)',
      'Vue mensuelle, échéances 14 jours et synchronisation automatique',
      'Planning · Unifié',
      '#0B192C',
      { route: 'unified-calendar', calendarTab: 'calendar' },
      'calendrier planning unifie emploi relances jardin taille arbres vae utt ics'
    ),
    makeEntry(
      'cal-garden',
      'Mon Jardin · Calendrier Taille des Arbres (Savoie)',
      'Connecté à pourmapagepersoetdev-73.github.io/mon-jardin/ + import JSON/ICS',
      'Planning · Jardin',
      '#059669',
      { route: 'unified-calendar', calendarTab: 'garden' },
      'mon jardin taille arbres verger pommiers poiriers cerisiers bouillie bordelaise savoie'
    ),
    makeEntry(
      'cal-todos-widget',
      'To-Do List, Notes Rapides & Widgets Bureau Windows (.CMD / .HTA)',
      'Tâches prioritaires, mémos épinglés et lanceur Widget PC autonome',
      'Planning · Widget PC',
      '#4338CA',
      { route: 'unified-calendar', calendarTab: 'widget' },
      'to do list notes rapides memos widget bureau windows pc cmd hta compact'
    )
  );

  // 11. Quality & ISO Standards + A3 2025 Sheets
  for (const std of ISO_STANDARDS) {
    entries.push(
      makeEntry(
        `iso-${std.id}`,
        `${std.code} · ${std.title}`,
        `${std.domain} · ${std.shortTag}`,
        'Qualité · ISO',
        std.accentColor,
        { route: 'quality-iso', qualityTab: 'standards', standardId: std.id },
        `${std.summary} ${std.whyItMatters} ${std.runipsysParallel} ${std.keyPrinciples.join(' ')}`
      )
    );
  }

  for (const sh of A3_SHEETS_2025) {
    entries.push(
      makeEntry(
        `a3-${sh.id}`,
        sh.title,
        `Pilote ${sh.pilot} · ${sh.actions.length} actions · ${sh.cadence}`,
        'Démarche A3 · 2025',
        sh.accentColor,
        { route: 'a3-management', a3Tab: 'sheets', a3SheetId: sh.id },
        `${sh.tabName} ${sh.context} ${sh.highlights.join(' ')} ${sh.actions.map((a) => `${a.title} ${a.cleanNote}`).join(' ')}`
      )
    );
  }

  return entries;
}

export const DEEP_SEARCH_ENTRIES: DeepSearchEntry[] = buildDeepSearchEntries();

const DEEP_ENTRIES_BY_ROUTE: Partial<Record<BuiltinRouteId, DeepSearchEntry[]>> = (() => {
  const map: Partial<Record<BuiltinRouteId, DeepSearchEntry[]>> = {};
  for (const entry of DEEP_SEARCH_ENTRIES) {
    const r = entry.target.route;
    if (!map[r]) map[r] = [];
    map[r]!.push(entry);
  }
  return map;
})();

export function getSearchKeywordsForApp(app: LauncherAppItem): string {
  const route = app.isBuiltin ? app.builtinRoute : undefined;
  const extra = route ? ROUTE_EXTRA_KEYWORDS[route] ?? '' : '';
  const deepEntries = route ? DEEP_ENTRIES_BY_ROUTE[route] ?? [] : [];
  const deepBlob = deepEntries.map((d) => `${d.title} ${d.subtitle}`).join(' ');
  return normalizeSearchText(
    `${app.title} ${app.subtitle} ${app.description} ${app.category} ${extra} ${deepBlob}`
  );
}

export function searchGlobalCatalog(
  apps: LauncherAppItem[],
  query: string
): {
  matchedApps: AppSearchMatch[];
  matchedDeepEntries: DeepSearchEntry[];
} {
  const tokens = tokenizeSearchQuery(query);

  if (tokens.length === 0) {
    return {
      matchedApps: apps.map((app) => ({
        app,
        matchedHints: [],
        score: app.pinned ? 10 : 0,
      })),
      matchedDeepEntries: [],
    };
  }

  const matchedDeepEntries = DEEP_SEARCH_ENTRIES
    .filter((entry) => matchesAllTokens(entry.normalizedText, tokens))
    .map((entry) => {
      const titleHit = matchesAllTokens(entry.normalizedTitle, tokens);
      const exactTitle = tokens.some((t) => entry.normalizedTitle.includes(t));
      const score = (titleHit ? 20 : 0) + (exactTitle ? 10 : 0);
      return { entry, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.entry);

  const deepHintsByRoute = new Map<BuiltinRouteId, string[]>();
  for (const entry of matchedDeepEntries) {
    const r = entry.target.route;
    const arr = deepHintsByRoute.get(r) ?? [];
    if (arr.length < 3) arr.push(entry.title);
    deepHintsByRoute.set(r, arr);
  }

  const matchedApps: AppSearchMatch[] = [];

  for (const app of apps) {
    const route = app.isBuiltin ? app.builtinRoute : undefined;
    const ownText = normalizeSearchText(
      `${app.title} ${app.subtitle} ${app.description} ${app.category}`
    );
    const extraText = route ? normalizeSearchText(ROUTE_EXTRA_KEYWORDS[route] ?? '') : '';
    const routeDeepEntries = route ? DEEP_ENTRIES_BY_ROUTE[route] ?? [] : [];
    const routeDeepFull = routeDeepEntries.map((d) => d.normalizedText).join(' ');

    const combined = `${ownText} ${extraText} ${routeDeepFull}`;
    if (!matchesAllTokens(combined, tokens)) continue;

    let score = 0;
    if (matchesAllTokens(normalizeSearchText(app.title), tokens)) score += 30;
    if (matchesAllTokens(ownText, tokens)) score += 15;
    if (matchesAllTokens(`${ownText} ${extraText}`, tokens)) score += 8;
    const hints = route ? deepHintsByRoute.get(route) ?? [] : [];
    if (hints.length > 0) score += 10 + Math.min(hints.length * 3, 9);
    if (app.pinned) score += 1;

    matchedApps.push({ app, matchedHints: hints, score });
  }

  matchedApps.sort((a, b) => b.score - a.score);

  return {
    matchedApps,
    matchedDeepEntries,
  };
}

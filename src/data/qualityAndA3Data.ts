import type { BuiltinRouteId } from '../types/app';

export type PdcaPhase = 'Plan' | 'Do' | 'Check' | 'Act';

export interface CrossModuleLink {
  label: string;
  route: BuiltinRouteId;
  reason: string;
  badge?: string;
}

export interface IsoStandardItem {
  id: string;
  code: string;
  title: string;
  shortTag: string;
  domain: 'Qualité' | 'Environnement' | 'SST' | 'Sectoriel' | 'Énergie' | 'Audit' | 'Cybersécurité';
  accentColor: string;
  certification: 'Certifiable' | 'Lignes directrices';
  revision: string;
  summary: string;
  whyItMatters: string;
  keyPrinciples: string[];
  pdcaHighlights: Record<PdcaPhase, string>;
  keyDocuments: string[];
  auditChecklist: { id: string; clause: string; question: string }[];
  runipsysParallel: string;
  crossLinks: CrossModuleLink[];
}

export interface HlsClauseRow {
  clause: string;
  title: string;
  pdca: PdcaPhase;
  iso9001: string;
  iso14001: string;
  iso45001: string;
  iatf16949: string;
  appExample: string;
  targetRoute: BuiltinRouteId;
}

export const ISO_STANDARDS: IsoStandardItem[] = [
  {
    id: 'iso-9001',
    code: 'ISO 9001:2015',
    title: 'Système de Management de la Qualité (SMQ)',
    shortTag: 'Qualité · Socle',
    domain: 'Qualité',
    accentColor: '#0284C7',
    certification: 'Certifiable',
    revision: '2015 (amendement climat 2024)',
    summary:
      'La référence mondiale pour garantir la conformité des produits/services, la satisfaction client et l’amélioration continue via l’approche processus et la gestion des risques.',
    whyItMatters:
      'Socle commun de tous les autres référentiels ISO (structure HLS 4→10). Indispensable pour structurer les flux BE, achats, montage, SAV et audits internes.',
    keyPrinciples: [
      'Orientation client',
      'Leadership',
      'Implication du personnel',
      'Approche processus',
      'Amélioration continue',
      'Décision fondée sur les preuves',
      'Management des relations intéressées',
    ],
    pdcaHighlights: {
      Plan: 'Contexte, parties intéressées, risques/opportunités, objectifs qualité & planification (ch. 4–6).',
      Do: 'Compétences, documentation, conception, achats, production, montage & maîtrise des sorties non conformes (ch. 7–8).',
      Check: 'KPIs mensuels, satisfaction client, audits internes & revue de direction (ch. 9).',
      Act: 'FNC, actions correctives (8D / 5P) et amélioration continue du SMQ (ch. 10).',
    },
    keyDocuments: [
      'Cartographie des processus & fiches pilotes',
      'Politique qualité & objectifs annuels (ex. A3 2025)',
      'Procédures de contrôle, reprise et traitement FNC',
      'Matrice de polyvalence & habilitations',
      'Rapports d’audits internes & revues de direction',
    ],
    auditChecklist: [
      { id: '9001-1', clause: '4.4', question: 'Les interactions entre processus (BE, CN, PT, IT, SAV) sont-elles cartographiées ?' },
      { id: '9001-2', clause: '6.1', question: 'Les risques et opportunités sont-ils formalisés et revus (ex. plan A3) ?' },
      { id: '9001-3', clause: '7.2', question: 'La polyvalence et le plan de formation des nouveaux monteurs/concepteurs sont-ils à jour ?' },
      { id: '9001-4', clause: '8.4', question: 'La qualité des systèmes fabriqués en Chine (fournisseurs externes) est-elle surveillée ?' },
      { id: '9001-5', clause: '8.7', question: 'Chaque FNC est-elle tracée, chiffrée (coût + temps) et soldée par une solution standard ?' },
      { id: '9001-6', clause: '9.2', question: 'Le programme d’audits internes couvre-t-il Sales, R&D, Finances et Technique ?' },
    ],
    runipsysParallel:
      'Lien direct avec l’A3 QC 2025 (Action 4 : mise à jour SMQ, Action Daily : audits internes non démarrés, suivi FNC CN chiffrées en € et heures).',
    crossLinks: [
      { label: 'Planches A3 2025 (QC & Stratégie)', route: 'a3-management', reason: 'Actions SMQ, audits internes & FNC CN', badge: 'A3' },
      { label: 'Méthodologie & Outils (8D, AMDEC, Pareto)', route: 'methodology', reason: 'Outils de preuve ch. 8.7 & 10.2', badge: 'Outils' },
      { label: 'Mon Flux & Périmètre', route: 'my-scope', reason: 'Cartographie SolidWorks → Access → Cegid PMI', badge: 'Flux' },
    ],
  },
  {
    id: 'iso-14001',
    code: 'ISO 14001:2015',
    title: 'Système de Management Environnemental (SME)',
    shortTag: 'Environnement',
    domain: 'Environnement',
    accentColor: '#059669',
    certification: 'Certifiable',
    revision: '2015 (amendement climat 2024)',
    summary:
      'Cadre de maîtrise des impacts environnementaux sur tout le cycle de vie : consommations d’énergie, déchets, huiles, fluides, solvants de dégraissage et transport.',
    whyItMatters:
      'Les donneurs d’ordres industriels et automobiles exigent des preuves concrètes sur l’empreinte carbone, le transport intercontinental (CN → EU) et le tri des déchets d’atelier.',
    keyPrinciples: [
      'Perspective de cycle de vie',
      'Conformité réglementaire stricte',
      'Prévention de la pollution',
      'Maîtrise des situations d’urgence',
      'Réduction des consommations (énergie, eau, déchets)',
    ],
    pdcaHighlights: {
      Plan: 'Analyse environnementale, aspects significatifs (AES), veille réglementaire & objectifs réduction.',
      Do: 'Gestion des déchets (huiles, copeaux, chiffons), produits chimiques, sobriété énergétique & transports.',
      Check: 'Suivi kWh, eau, gaz, tonnes CO₂ transport CN→FR, incidents environnementaux.',
      Act: 'Plans de substitution (ex. actionneur électrique vs huile hydraulique), revue de direction.',
    },
    keyDocuments: [
      'Registre des Aspects Environnementaux Significatifs (AES)',
      'Bordereaux de suivi des déchets (BSD) & FDS solvants',
      'Suivi énergétique (eau, gaz, électricité) par site',
      'Plan de maîtrise des déversements accidentels (huiles)',
    ],
    auditChecklist: [
      { id: '14001-1', clause: '6.1.2', question: 'Les impacts du transport CN → FR et de l’usinage/montage sont-ils évalués ?' },
      { id: '14001-2', clause: '8.1', question: 'Les bacs de rétention, huiles hydrauliques et produits de dégraissage sont-ils maîtrisés ?' },
      { id: '14001-3', clause: '8.2', question: 'Les kits anti-pollution et consignes en cas de fuite sont-ils testés ?' },
      { id: '14001-4', clause: '9.1', question: 'Les consommations énergie/eau/gaz (A3 Achats Daily) sont-elles suivies mensuellement ?' },
    ],
    runipsysParallel:
      'Écho direct au comparatif Électrique vs Hydraulique (suppression huile & gains kWh), à la ligne Daily A3 Achats (énergie, gaz, eau, nettoyage) et à la FNC dégraissage CE.',
    crossLinks: [
      { label: 'Groupe & Énergie (Élec vs Hydraulique)', route: 'company', reason: 'Mesures kWh réelles & ROI environnemental', badge: 'Énergie' },
      { label: 'A3 Achats & Logistique 2025', route: 'a3-management', reason: 'Suivi transport CN→FR & énergies site', badge: 'A3' },
      { label: 'Banc Chauffe Buse (Gains multizone)', route: 'nozzle-heating-bench', reason: 'Optimisation thermique & puissance installée', badge: 'Thermique' },
    ],
  },
  {
    id: 'iatf-16949',
    code: 'IATF 16949:2016',
    title: 'Management de la Qualité Automobile',
    shortTag: 'Automobile',
    domain: 'Sectoriel',
    accentColor: '#1E3A8A',
    certification: 'Certifiable',
    revision: '2016 (s’appuie sur ISO 9001:2015)',
    summary:
      'Surcouche exigeante de l’ISO 9001 dédiée à la chaîne automobile (OEM & rang 1/2), axée sur la prévention des défauts, la capabilité statistique et la réduction de la variabilité.',
    whyItMatters:
      'Cœur de marché des blocs chauds séquentiels (pare-chocs, grilles, pièces techniques). Impose les Core Tools AIAG/VDA : APQP, PPAP, FMEA/AMDEC, MSA, SPC.',
    keyPrinciples: [
      'Zéro défaut & prévention (pas seulement détection)',
      'Core Tools : APQP, PPAP, AMDEC, MSA, SPC',
      'Plans de surveillance & traçabilité lot complète',
      'Maîtrise stricte des modifications produit/process',
      'Résolution structurée 8D et réactivité client',
    ],
    pdcaHighlights: {
      Plan: 'APQP, faisabilité, AMDEC Produit/Process (AIAG-VDA) & plans de surveillance proto/pré-série/série.',
      Do: 'Validation PPAP, études capabilité MSA (R&R), production avec SPC / MSP.',
      Check: 'Indices Cp/Cpk, taux PPM, audits produit/process (VDA 6.3), OTD & retours garanties.',
      Act: '8D sous 24h/10j, Poka-Yoke, mise à jour AMDEC & capitalisation leçons apprises.',
    },
    keyDocuments: [
      'Dossier PPAP (niveau 3 standard : 18 éléments)',
      'AMDEC Produit & Process + Plan de surveillance',
      'Études Capabilité SPC (Cp, Cpk ≥ 1,33 / 1,67)',
      'Études MSA (Répétabilité & Reproductibilité)',
      'Rapports 8D & fiches Poka-Yoke',
    ],
    auditChecklist: [
      { id: 'iatf-1', clause: '8.3', question: 'Une AMDEC est-elle tenue à jour avant lancement de nouvelle gamme (Easy M/O Flow) ?' },
      { id: 'iatf-2', clause: '8.5.1', question: 'Les cotes critiques et couples de serrage sont-ils suivis sous plan de surveillance ?' },
      { id: 'iatf-3', clause: '9.1.1', question: 'Les études de capabilité Cp/Cpk sont-elles calculées sur les essais représentatifs ?' },
      { id: 'iatf-4', clause: '10.2', question: 'Les réclamations client / SAV (ex. Megatech Pologne) suivent-elles une trame 8D ?' },
    ],
    runipsysParallel:
      'Relié directement aux essais thermiques 135 points (Cpk / ANOVA), au simulateur pare-chocs 5 buses séquentielles, à la rhéologie Moldflow et aux FNC SAV Megatech.',
    crossLinks: [
      { label: 'Banc Chauffe Buse (Cpk & ANOVA)', route: 'nozzle-heating-bench', reason: 'Capabilité statistique & plan d’essais', badge: 'SPC' },
      { label: 'Simulateur Rhéologie Moldflow 2D', route: 'rheology', reason: 'Validation APQP / lignes de soudure pare-chocs', badge: 'APQP' },
      { label: 'Simulation presse 3D', route: 'injection-3d', reason: 'Cinématique 5 buses séquentielles auto', badge: '3D' },
    ],
  },
  {
    id: 'iso-45001',
    code: 'ISO 45001:2018',
    title: 'Santé & Sécurité au Travail (SST)',
    shortTag: 'Sécurité · SST',
    domain: 'SST',
    accentColor: '#D97706',
    certification: 'Certifiable',
    revision: '2018',
    summary:
      'Cadre de prévention des accidents du travail, des maladies professionnelles et des risques liés aux machines, au levage, à la chaleur et à l’ergonomie.',
    whyItMatters:
      'En atelier d’usinage, de montage hydraulique et d’essais à 250–320 °C, la maîtrise du risque (DUERP, consignation LOTO, levage, EPI) protège les équipes et sécurise la continuité.',
    keyPrinciples: [
      'Participation et consultation des travailleurs',
      'Hiérarchie de prévention (éliminer → substituer → EPC → EPI)',
      'Maîtrise des risques critiques (levage, chaud, pression)',
      'Préparation et réponse aux situations d’urgence',
    ],
    pdcaHighlights: {
      Plan: 'Identification des dangers, évaluation des risques (DUERP) & exigences légales SST.',
      Do: 'Consignation LOTO, contrôles périodiques levage, protections machine (ISO 12100), formations.',
      Check: 'Taux de fréquence/gravité (TF/TG), audits sécurité terrain, quasi-accidents.',
      Act: 'Analyses d’incidents (arbre des causes), plans de prévention et amélioration ergonomie.',
    },
    keyDocuments: [
      'Document Unique d’Évaluation des Risques (DUERP)',
      'Registre des vérifications périodiques (levage, électricité, pression)',
      'Procédures LOTO & consignation thermique/hydraulique',
      'Suivi des habilitations (chariots, pont roulant, électricité)',
    ],
    auditChecklist: [
      { id: '45001-1', clause: '6.1.2', question: 'Les risques brûlure (280–320 °C), pression huile HP et levage sont-ils évalués ?' },
      { id: '45001-2', clause: '8.1.2', question: 'Les opérations de maintenance et reprise appliquent-elles la hiérarchie de prévention ?' },
      { id: '45001-3', clause: '8.1.4', question: 'Les contrôles levage/bâtiment/clim (A3 Achats Daily) sont-ils à jour ?' },
    ],
    runipsysParallel:
      'Connecté à la fiche Sécurité ISO 12100 / LOTO / DUERP dans Méthodologie, aux contrôles levage de l’A3 Achats et aux calculs de tenue pression ThermoBar (1200 bar).',
    crossLinks: [
      { label: 'Méthodologie · Fiche Sécurité & DUERP', route: 'methodology', reason: 'ISO 12100, consignation LOTO & ergonomie', badge: 'SST' },
      { label: 'ThermoBar · Pression 1200 bar', route: 'thermobar', reason: 'Facteur sécurité rupture & éclatement à chaud', badge: 'RDM' },
    ],
  },
  {
    id: 'iso-50001',
    code: 'ISO 50001:2018',
    title: 'Système de Management de l’Énergie (SMÉ)',
    shortTag: 'Énergie',
    domain: 'Énergie',
    accentColor: '#0F766E',
    certification: 'Certifiable',
    revision: '2018',
    summary:
      'Approche méthodique basée sur les données pour réduire la consommation énergétique, les coûts associés et les émissions grâce aux Indicateurs de Performance Énergétique (IPÉ).',
    whyItMatters:
      'La chauffe continue des blocs chauds et des presses représente un poste majeur de kWh : optimiser la régulation thermique et les actionneurs rapporte un ROI immédiat.',
    keyPrinciples: [
      'Revue énergétique & Usages Énergétiques Significatifs (UES)',
      'Consommation de référence (EnB) & IPÉ mesurables',
      'Conception et achats éco-énergétiques',
      'Mesurage & vérification continue des gains',
    ],
    pdcaHighlights: {
      Plan: 'Cartographie des usages (presses, CNC, chauffe, clim, air comprimé) & cibles kWh/pt.',
      Do: 'Réglages thermiques optimisés, maintenance préventive, investissements électriques.',
      Check: 'Mesures capteurs (type Emporia / IIoT) comparées à la consommation de référence.',
      Act: 'Standardisation des profils économes & renégociation contrats énergie.',
    },
    keyDocuments: [
      'Revue énergétique & liste des UES',
      'Tableau des IPÉ (ex. kWh / buse / 24h)',
      'Preuves de mesure (compteurs, relevés IIoT)',
      'Dossiers ROI achats (ex. électrique vs hydraulique)',
    ],
    auditChecklist: [
      { id: '50001-1', clause: '6.3', question: 'Les gros postes consommateurs (groupes hydrauliques, colliers, CNC, clim) sont-ils mesurés ?' },
      { id: '50001-2', clause: '6.4', question: 'Existe-t-il un IPÉ exploitable (ex. kWh/buse/24h ou €/point produit) ?' },
      { id: '50001-3', clause: '8.2', question: 'Le gain énergie est-il intégré dans la conception (SWOT A3 R&D : simulation gain $) ?' },
    ],
    runipsysParallel:
      'Rapprochement direct avec le SWOT de l’A3 R&D 2025 (« simulation consommation énergie pour promouvoir gain $ ») et le module Énergie (1,16 vs 0,24 kWh/buse/24h).',
    crossLinks: [
      { label: 'Groupe & Énergie (ROI kWh)', route: 'company', reason: 'Comparatif réel Emporia élec vs hydraulique', badge: 'ROI' },
      { label: 'Industrie 4.0 · Capteurs', route: 'industry-40', reason: 'Suivi puissance kW machines CNC en continu', badge: 'IIoT' },
      { label: 'A3 R&D & STD 2025', route: 'a3-management', reason: 'SWOT simulation gain énergie pour le commerce', badge: 'A3' },
    ],
  },
  {
    id: 'iso-19011',
    code: 'ISO 19011:2018',
    title: 'Lignes directrices pour l’Audit de Systèmes de Management',
    shortTag: 'Audits internes',
    domain: 'Audit',
    accentColor: '#7C3AED',
    certification: 'Lignes directrices',
    revision: '2018',
    summary:
      'La méthode officielle pour préparer, conduire et suivre efficacement les audits internes et fournisseurs (ISO 9001, 14001, 45001, 50001...).',
    whyItMatters:
      'Sans audits structurés, un SMQ reste « sur le papier ». Cette norme garantit des audits factuels, bienveillants, indépendants et orientés amélioration.',
    keyPrinciples: [
      'Déontologie, impartialité & indépendance',
      'Présentation impartiale & approche par les preuves',
      'Approche par les risques (auditer en priorité ce qui coûte/expose)',
      'Échantillonnage pertinent & entretiens terrain',
    ],
    pdcaHighlights: {
      Plan: 'Programme annuel d’audits, priorisation par risques, désignation d’auditeurs indépendants.',
      Do: 'Réunion d’ouverture, collecte de preuves (dossiers, pièces, entretiens), réunion de clôture.',
      Check: 'Rapport d’audit factuel (points forts, pistes de progrès, écarts mineurs/majeurs).',
      Act: 'Suivi de clôture des actions correctives et vérification d’efficacité.',
    },
    keyDocuments: [
      'Programme annuel d’audits (Processus & Fournisseurs)',
      'Plan d’audit & guide d’entretien / checklist',
      'Rapport d’audit avec preuves tangibles (réf. dossiers)',
      'Suivi des écarts & dates de clôture vérifiées',
    ],
    auditChecklist: [
      { id: '19011-1', clause: '5.3', question: 'Le programme couvre-t-il les processus prioritaires (Sales, R&D, Finances, Technique) ?' },
      { id: '19011-2', clause: '6.3', question: 'L’auditeur est-il indépendant du processus qu’il audite ?' },
      { id: '19011-3', clause: '6.4', question: 'Chaque constat est-il appuyé par une preuve vérifiable (date, réf., échantillon) ?' },
    ],
    runipsysParallel:
      'Directement lié à l’action Daily de l’A3 QC 2025 (« Internal audits : Sales, Développement, Finances, Technique — en retard »).',
    crossLinks: [
      { label: 'A3 QC 2025 (Audits internes)', route: 'a3-management', reason: 'Suivi du plan d’audit interne & FNC', badge: 'A3' },
      { label: 'CV & VAE UTT (RNCP 37743)', route: 'cv-profile', reason: 'Preuves de maîtrise qualité & amélioration continue', badge: 'VAE' },
    ],
  },
  {
    id: 'iso-13485',
    code: 'ISO 13485:2016',
    title: 'Dispositifs Médicaux — Management de la Qualité',
    shortTag: 'Médical',
    domain: 'Sectoriel',
    accentColor: '#0EA5E9',
    certification: 'Certifiable',
    revision: '2016',
    summary:
      'Référentiel qualité très strict pour la conception et la fabrication de dispositifs médicaux et composants plastiques associés (salles propres, traçabilité, validation).',
    whyItMatters:
      'Pertinent pour diversifier les systèmes à canaux chauds vers la plasturgie médicale à forte valeur ajoutée (pièces stériles, tolérances serrées, zéro contamination).',
    keyPrinciples: [
      'Conformité réglementaire avant tout (MDR UE / FDA)',
      'Gestion des risques tout au long du cycle (ISO 14971)',
      'Validation des procédés (IQ / OQ / PQ)',
      'Traçabilité complète & propreté / maîtrise contamination',
    ],
    pdcaHighlights: {
      Plan: 'Dossier de gestion des risques (ISO 14971) & cahier des charges réglementaire.',
      Do: 'Conception maîtrisée, validation IQ/OQ/PQ, dossiers de lot (DMR/DHR).',
      Check: 'Audits réglementaires, surveillance post-marché, traçabilité complète.',
      Act: 'CAPA (actions correctives & préventives) rigoureuses avec vérification d’efficacité.',
    },
    keyDocuments: [
      'Dossier Technique / Device Master Record (DMR)',
      'Protocoles & rapports de validation IQ / OQ / PQ',
      'Fiches CAPA & traçabilité lot matière/composant',
    ],
    auditChecklist: [
      { id: '13485-1', clause: '7.5.6', question: 'Les procédés spéciaux (dégraissage, collage, traitement thermique) sont-ils validés ?' },
      { id: '13485-2', clause: '7.5.9', question: 'La traçabilité unitaire/lot (FIFO) est-elle garantie de la réception au client ?' },
    ],
    runipsysParallel:
      'Utile pour comparer nos exigences industrielles (ex. FNC dégraissage CE + FIFO absent sur 8 lots) au standard médical où la moindre dérive est bloquante.',
    crossLinks: [
      { label: 'Interactive Product (Sélection buses)', route: 'interactive-product', reason: 'Dimensionnement pièces médicales & micro-volumes', badge: 'Produit' },
      { label: 'A3 QC 2025 (FIFO & Dégraissage)', route: 'a3-management', reason: 'Écarts traçabilité / propreté constatés', badge: 'FNC' },
    ],
  },
  {
    id: 'iso-27001',
    code: 'ISO 27001:2022',
    title: 'Sécurité de l’Information & Cybersécurité',
    shortTag: 'Cyber · SI',
    domain: 'Cybersécurité',
    accentColor: '#4F46E5',
    certification: 'Certifiable',
    revision: '2022 (93 mesures Annexe A)',
    summary:
      'Protège la confidentialité, l’intégrité et la disponibilité des données critiques de l’entreprise (plans CAO, propriétés intellectuelles, ERP, prix, bases clients).',
    whyItMatters:
      'Indispensable dans un contexte multi-sites France / Italie / Portugal / Chine avec échanges de plans SolidWorks, ERP Cegid, brevets et données clients.',
    keyPrinciples: [
      'Confidentialité, Intégrité, Disponibilité (triade CID)',
      'Gestion des accès au moindre privilège',
      'Sauvegardes testées & continuité d’activité',
      'Protection de la propriété intellectuelle & savoir-faire',
    ],
    pdcaHighlights: {
      Plan: 'Inventaire des actifs (CAO, ERP, Access, brevets) & analyse des risques cyber.',
      Do: 'Droits d’accès par rôle, MFA, sauvegardes 3-2-1, chiffrement échanges CN↔EU.',
      Check: 'Revues de comptes, tests de restauration, surveillance incidents IT.',
      Act: 'Correction vulnérabilités, sensibilisation équipes & mise à jour PRA/PCA.',
    },
    keyDocuments: [
      'Politique de Sécurité des Systèmes d’Information (PSSI)',
      'Déclaration d’Applicabilité (SoA — 93 mesures)',
      'Matrice des habilitations ERP / PDM / Cloud',
      'Plan de reprise d’activité (PRA) & preuves sauvegardes',
    ],
    auditChecklist: [
      { id: '27001-1', clause: 'A.5.15', question: 'Les accès SolidWorks / Access / Cegid sont-ils révoqués immédiatement lors d’un départ ?' },
      { id: '27001-2', clause: 'A.8.13', question: 'Les sauvegardes de la base CAO/ERP sont-elles testées régulièrement ?' },
      { id: '27001-3', clause: 'A.5.10', question: 'La propriété intellectuelle (brevets, plans échangés avec sous-traitants/CN) est-elle protégée ?' },
    ],
    runipsysParallel:
      'Écho aux enjeux de protection des brevets (A3 R&D Action 5), de fiabilité documentaire FR↔CN (A3 Rhéo Action BE 6) et de pérennité de la passerelle Access 52 tables.',
    crossLinks: [
      { label: 'Mon Flux & Périmètre (CAO → ERP)', route: 'my-scope', reason: 'Intégrité du flux SolidWorks → Access → Cegid', badge: 'Flux' },
      { label: 'A3 R&D 2025 (Brevets & PI)', route: 'a3-management', reason: 'Protection propriété intellectuelle groupe', badge: 'PI' },
    ],
  },
];

export const HLS_CLAUSES: HlsClauseRow[] = [
  {
    clause: '4',
    title: 'Contexte de l’organisme',
    pdca: 'Plan',
    iso9001: 'Enjeux internes/externes, parties intéressées, cartographie processus',
    iso14001: 'Enjeux environnementaux & climat, attentes réglementaires/riverains',
    iso45001: 'Conditions de travail, sous-traitants, consultation travailleurs',
    iatf16949: 'Exigences Spécifiques Clients (CSR OEM), sécurité produit',
    appExample: 'Contexte & parties intéressées des 6 planches A3 2025',
    targetRoute: 'a3-management',
  },
  {
    clause: '5',
    title: 'Leadership & Engagement',
    pdca: 'Plan',
    iso9001: 'Politique qualité, rôles & responsabilités, orientation client',
    iso14001: 'Politique environnementale, engagement prévention pollution',
    iso45001: 'Politique SST, culture sécurité, droit de retrait & consultation',
    iatf16949: 'Responsabilité éthique, propriétaires processus, anti-corruption',
    appExample: 'Pilotage mensuel Direction & pilotes A3 (JL, AO, SP, CF, MG)',
    targetRoute: 'a3-management',
  },
  {
    clause: '6',
    title: 'Planification',
    pdca: 'Plan',
    iso9001: 'Risques/opportunités, objectifs qualité chiffrés, gestion changements',
    iso14001: 'Aspects environnementaux (AES), conformité légale, objectifs CO₂',
    iso45001: 'Identification dangers, évaluation risques (DUERP), objectifs SST',
    iatf16949: 'Plans de continuité d’activité, leçons apprises, prévention',
    appExample: 'SWOT, risques/opportunités & objectifs 2025 sur chaque A3',
    targetRoute: 'a3-management',
  },
  {
    clause: '7',
    title: 'Support',
    pdca: 'Do',
    iso9001: 'Compétences, polyvalence, équipements mesure, doc. maîtrisée',
    iso14001: 'Sensibilisation éco-gestes, communication interne/externe',
    iso45001: 'Formation sécurité, habilitations levage/électrique, consignes',
    iatf16949: 'Laboratoires accrédités, études MSA, motivation qualité',
    appExample: 'Recrutement rhéo/monteurs PT-IT, bible BE, tuto lancement, instructions EN',
    targetRoute: 'my-scope',
  },
  {
    clause: '8',
    title: 'Réalisation des activités opérationnelles',
    pdca: 'Do',
    iso9001: 'Conception, achats/fournisseurs, fabrication, maîtrise FNC',
    iso14001: 'Maîtrise opérationnelle déchets/solvants, urgences pollution',
    iso45001: 'Prévention terrain, LOTO, gestion entreprises extérieures',
    iatf16949: 'APQP, PPAP, AMDEC, Plan de surveillance, changement temporaire',
    appExample: 'Flux CAO→ERP, Ordo CN/EU, Rhéologie, Banc chauffe & FNC CN',
    targetRoute: 'operations',
  },
  {
    clause: '9',
    title: 'Évaluation des performances',
    pdca: 'Check',
    iso9001: 'KPIs, satisfaction client, audits internes, revue de direction',
    iso14001: 'Mesures consommations, évaluation conformité réglementaire',
    iso45001: 'Suivi TF/TG, inspections terrain, audits conformité SST',
    iatf16949: 'Cp/Cpk/SPC, audits process/produit, performance livraison',
    appExample: 'Indicateurs mensuels A3, Cpk/ANOVA banc chauffe, KPIs R-Project',
    targetRoute: 'nozzle-heating-bench',
  },
  {
    clause: '10',
    title: 'Amélioration',
    pdca: 'Act',
    iso9001: 'Traitement NC, actions correctives durables, amélioration continue',
    iso14001: 'Correction écarts environnementaux & réduction continue impacts',
    iso45001: 'Analyse accidents/presqu’accidents & amélioration continue SST',
    iatf16949: '8D obligatoire, Poka-Yoke, réduction variabilité & coûts NC',
    appExample: 'Solutions standards reprises QC (inserts GP8, cales, M8) & Kaizen',
    targetRoute: 'methodology',
  },
];

// =========================================================================
// DÉMARCHE A3 (TOYOTA LEAN / PDCA)
// =========================================================================

export interface A3MethodStep {
  number: number;
  title: string;
  pdca: PdcaPhase;
  column: 'left' | 'right';
  question: string;
  whatToPut: string;
  goodPractice: string;
  badPractice: string;
  linkedTools: string[];
  isoClause: string;
}

export const A3_METHOD_STEPS: A3MethodStep[] = [
  {
    number: 1,
    title: 'Titre, Pilote & Cadence',
    pdca: 'Plan',
    column: 'left',
    question: 'De quel sujet parle-t-on et qui est responsable ?',
    whatToPut: 'Thème clair, année, pilote unique nommé, fréquence de revue (mensuelle ou bimensuelle).',
    goodPractice: 'Un pilote clairement identifié + une date de mise à jour lisible.',
    badPractice: 'Responsabilité diluée sur « toute l’équipe » sans rythme de suivi.',
    linkedTools: ['RACI', 'Hoshin Kanri'],
    isoClause: 'ISO 9001 §5.3',
  },
  {
    number: 2,
    title: 'Contexte & Enjeux',
    pdca: 'Plan',
    column: 'left',
    question: 'Pourquoi ce sujet est-il prioritaire aujourd’hui ?',
    whatToPut: 'Faits business, client ou terrain qui déclenchent la démarche, alignés avec l’A3 Stratégie.',
    goodPractice: '3 à 5 lignes factuelles reliées au client, au CA, aux délais ou à la qualité.',
    badPractice: 'Recopier un pavé générique sans lien avec la réalité de l’année.',
    linkedTools: ['QQOQCCP', 'SIPOC'],
    isoClause: 'ISO 9001 §4.1–4.2',
  },
  {
    number: 3,
    title: 'Situation actuelle & Indicateurs',
    pdca: 'Plan',
    column: 'left',
    question: 'Où en est-on réellement (chiffres prouvés) ?',
    whatToPut: 'Historique (N-2, N-1), objectif annuel et suivi mensuel J→D coloré vert/orange/rouge.',
    goodPractice: 'Séparer les résultats (€, pts, FNC, h/pt) des simples commentaires.',
    badPractice: 'Laisser les cellules vides ou empiler des encadrés jaunes illisibles.',
    linkedTools: ['Pareto', 'Run Chart', 'Cpk / MSP'],
    isoClause: 'ISO 9001 §9.1',
  },
  {
    number: 4,
    title: 'Risques, Opportunités & SWOT',
    pdca: 'Plan',
    column: 'left',
    question: 'Qu’est-ce qui peut m’empêcher d’atteindre l’objectif ou m’y aider ?',
    whatToPut: 'Synthèse Forces/Faiblesses/Opportunités/Menaces et risques majeurs (propriété PI, mono-compétence, délais CN).',
    goodPractice: 'Relier chaque risque majeur à une action concrète du plan à droite.',
    badPractice: 'Écrire des généralités non actionnables.',
    linkedTools: ['SWOT', 'AMDEC', 'Matrice risques'],
    isoClause: 'ISO 9001 §6.1',
  },
  {
    number: 5,
    title: 'Analyse des causes racines',
    pdca: 'Plan',
    column: 'left',
    question: 'Quelles causes expliquent réellement l’écart ?',
    whatToPut: 'Ventilation des écarts (ex. Assemblage vs Fab vs Design), 5 Pourquoi, Ishikawa 5M.',
    goodPractice: 'Remonter jusqu’aux causes système (processus, contrôle, formation, documentation).',
    badPractice: 'Sauter directement à une solution sans chiffrer l’origine du problème.',
    linkedTools: ['5 Pourquoi', 'Ishikawa 5M', 'Pareto 80/20'],
    isoClause: 'ISO 9001 §10.2',
  },
  {
    number: 6,
    title: 'Plan d’actions & Gantt mensuel',
    pdca: 'Do',
    column: 'right',
    question: 'Qui fait quoi, quand et avec quel statut ?',
    whatToPut: 'Actions numérotées, catégorie (R&D/STD/Daily), pilote, échéance visuelle J→D et code couleur unique.',
    goodPractice: 'Code couleur standard : Vert (à l’heure), Orange (risque), Rouge (retard), Plein (fait).',
    badPractice: 'Des flèches croisées partout dans Excel qui masquent le statut réel.',
    linkedTools: ['Gantt', '5W2H', 'Kanban'],
    isoClause: 'ISO 9001 §6.2 / §8.1',
  },
  {
    number: 7,
    title: 'Revue, Preuves & Audits',
    pdca: 'Check',
    column: 'right',
    question: 'Les actions produisent-elles l’effet attendu ?',
    whatToPut: 'Journal de notes datées et structurées par action, vérification sur le terrain et audits internes.',
    goodPractice: 'Une note courte datée par action (« 19/3 : réunion faite, attente FS »).',
    badPractice: 'Multiplier les post-its volants non reliés à une action précise.',
    linkedTools: ['Obeya', 'ISO 19011 Audit', 'KPI Board'],
    isoClause: 'ISO 9001 §9.2–9.3',
  },
  {
    number: 8,
    title: 'Standardisation & Capitalisation',
    pdca: 'Act',
    column: 'right',
    question: 'Comment pérenniser le gain et éviter la récidive ?',
    whatToPut: 'Mise à jour bible BE, procédures de reprise standards, modélisateur, SMQ, tutoriels multilingues.',
    goodPractice: 'Transformer chaque action réussie en standard visuel transmis aux équipes (FR/IT/PT/CN).',
    badPractice: 'Tout garder dans la tête d’une seule personne (« 1 seul worker »).',
    linkedTools: ['Standard Work', '8D D7', 'Bible BE'],
    isoClause: 'ISO 9001 §7.1.6 / §10.3',
  },
];

// =========================================================================
// 6 PLANCHES A3 RUNIPSYS 2025 (MISES AU PROPRE)
// =========================================================================

export type A3ActionStatus = 'on_track' | 'at_risk' | 'late' | 'done' | 'planned';

export interface A3KpiRow {
  label: string;
  unit?: string;
  y2023?: string;
  y2024?: string;
  target2025?: string;
  monthly: (string | null)[]; // 12 months J..D
  totalOrNote?: string;
  health?: 'good' | 'warn' | 'bad' | 'neutral';
}

export interface A3ActionItem {
  id: string;
  code: string;
  group: string;
  title: string;
  owner: string;
  status: A3ActionStatus;
  startMonth: number; // 1..12
  endMonth: number; // 1..12
  cleanNote: string;
  detailTags?: string[];
  linkedRoute?: BuiltinRouteId;
}

export interface A3ExtraTable {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: string[][];
  barsColumn?: number; // optional index for Pareto-style horizontal bar visualization
}

export interface A3SheetData {
  id: string;
  tabName: string;
  shortLabel: string;
  title: string;
  year: number;
  pilot: string;
  cadence: string;
  accentColor: string;
  originalImagePath: string;
  context: string;
  objectives: string[];
  kpis: A3KpiRow[];
  actions: A3ActionItem[];
  highlights: string[];
  swot: {
    strengthsOrOpportunities: string[];
    risksOrThreats: string[];
  };
  extraTables?: A3ExtraTable[];
  isoLinks: string[];
  vaeLinks: string[];
  crossLinks: CrossModuleLink[];
}

export const MONTHS_SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

export const A3_SHEETS_2025: A3SheetData[] = [
  {
    id: 'a3-strategie',
    tabName: 'A3 Strategic',
    shortLabel: '1. Stratégie',
    title: 'A3 — Stratégie RUNIPSYS Europe',
    year: 2025,
    pilot: 'J. LIANG',
    cadence: 'Mensuel',
    accentColor: '#DC2626',
    originalImagePath: '/assets/aistudio/A3-1_dee8d2f9.png',
    context:
      'Marché bloc chaud et automobile européen très tendu. Runipsys Europe reste déficitaire après la délocalisation de la production et d’une grande partie du montage en Chine (désorganisation, départs, arrêts).',
    objectives: [
      'Développer l’atelier de montage au Portugal (objectif 70 % des points).',
      'Ouvrir un nouvel atelier de montage en Italie (objectif 20 % des points).',
      'Recouvrer une capacité d’études rhéologiques et de conception solide en France.',
      'Retrouver l’équilibre financier (CA cible 6,9 M€ / 2 300 points).',
    ],
    kpis: [
      {
        label: 'Chiffre d’affaires RE',
        unit: 'K€',
        y2023: '8 226',
        y2024: '5 759',
        target2025: '6 900 (575/m)',
        monthly: ['627', '403', '222', '351', '208', null, null, null, null, null, null, null],
        totalOrNote: 'Cumul J–M : 1 811 K€ (≈ 44 % rythme annuel, 648 pts de retard cumulés en juin)',
        health: 'bad',
      },
      {
        label: 'Nombre de points livrés',
        unit: 'pts',
        y2023: '2 431',
        y2024: '1 609',
        target2025: '2 300 (191/m)',
        monthly: ['59', '164', '29', '148', '69', '30', null, null, null, null, null, null],
        totalOrNote: 'Cumul S1 : 499 pts (forte volatilité mensuelle)',
        health: 'bad',
      },
      {
        label: '% points assemblés au Portugal',
        unit: '%',
        y2023: '22,9 %',
        y2024: '28,6 %',
        target2025: '70 %',
        monthly: ['37 %', '13 %', '55 %', '46 %', '50 %', '54 %', null, null, null, null, null, null],
        totalOrNote: 'Progression régulière vers la cible 58 % → 70 %',
        health: 'warn',
      },
      {
        label: '% points assemblés en Italie',
        unit: '%',
        y2023: '—',
        y2024: '—',
        target2025: '20 %',
        monthly: ['0 %', '0 %', '0 %', '0 %', '0 %', '0 %', null, null, null, null, null, null],
        totalOrNote: 'Site en construction, recrutement clos — démarrage décalé sept. 2025',
        health: 'bad',
      },
      {
        label: 'Concepteurs de systèmes en FR',
        unit: 'pers.',
        y2023: '—',
        y2024: '2',
        target2025: '4',
        monthly: ['2+1', '2+1', '2+1', '2+1', '2+1', '2+1', null, null, null, null, null, null],
        totalOrNote: '1 tech. systèmes complexes + 1 tech. simples + 1 resp. études',
        health: 'warn',
      },
      {
        label: 'Charges (directes + indirectes)',
        unit: 'K€',
        y2023: '—',
        y2024: '—',
        target2025: 'À suivre',
        monthly: [null, null, null, null, null, null, null, null, null, null, null, null],
        totalOrNote: 'Indicateur non renseigné dans la planche initiale',
        health: 'neutral',
      },
    ],
    actions: [
      {
        id: 'st-1',
        code: 'Act. 1',
        group: 'Supply',
        title: 'YUDO Suzhou : délais & qualité d’approvisionnement',
        owner: 'JL',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Visite Chine effectuée en mai 2025 pour sécuriser les délais et le niveau qualité.',
        linkedRoute: 'operations',
      },
      {
        id: 'st-2',
        code: 'Act. 2',
        group: 'Produit',
        title: 'Nouveaux produits : EASY M FLOW, EASY O FLOW & RUN FLOW',
        owner: 'JL / AO',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Soutien du groupe Yudo pour abaisser les prix de revient et dynamiser l’offre Europe.',
        linkedRoute: 'hotrunner-ranges',
      },
      {
        id: 'st-3',
        code: 'Act. 3',
        group: 'Commerce',
        title: 'Augmenter les parts de marché (entrée marché turc)',
        owner: 'JL',
        status: 'on_track',
        startMonth: 2,
        endMonth: 12,
        cleanNote: 'Ouverture commerciale ciblée sur la Turquie pour compenser la pression auto Europe.',
      },
      {
        id: 'st-4',
        code: 'Act. 4',
        group: 'Industriel',
        title: 'Développer les ateliers déportés (IT & PT)',
        owner: 'JL / CF',
        status: 'at_risk',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'PT monte en cadence (54 % en juin). IT : travaux en cours, démarrage repoussé à septembre 2025.',
        linkedRoute: 'operations',
      },
      {
        id: 'st-5',
        code: 'Act. 5',
        group: 'Finance',
        title: 'Analyse financière & retour à l’équilibre',
        owner: 'JL',
        status: 'at_risk',
        startMonth: 1,
        endMonth: 10,
        cleanNote: 'À renforcer : l’indicateur de charges directes/indirectes n’est pas encore renseigné mensuellement.',
        linkedRoute: 'company-finance',
      },
      {
        id: 'st-6',
        code: 'Act. 6',
        group: 'RH',
        title: 'Polyvalence et développement des compétences',
        owner: 'JL',
        status: 'at_risk',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Risque clé : reconstitution des équipes rhéo/BE et pérennisation du savoir-faire.',
      },
    ],
    highlights: [
      'Janvier inclut 308 K€ de composants vendus à Yudo (CA 627 K€).',
      'Montage Portugal passé de 22,9 % (2023) → 28,6 % (2024) → 54 % en juin 2025.',
      'Décalage d’ouverture du site Italie : cible initiale 1er juillet → sept. 2025.',
    ],
    swot: {
      strengthsOrOpportunities: [
        'Soutien industriel du groupe Yudo pour les nouvelles gammes à coût optimisé.',
        'Dynamique de montée en puissance avérée sur le site Portugal.',
        'Diversification géographique via l’ouverture du marché turc.',
      ],
      risksOrThreats: [
        'Déficit de suivi sur les charges mensuelles (P&L incomplet).',
        'Retard cumulé de points livrés et forte baisse de charge en mars/juin.',
        'Dépendance à la chaîne logistique Suzhou (délais & qualité).',
      ],
    },
    extraTables: [
      {
        title: 'Ventilation du Chiffre d’Affaires de référence (5 602 518 €)',
        headers: ['Famille de revenu', 'Montant (€)', 'Part'],
        rows: [
          ['Systèmes neufs', '3 836 977 €', '68,5 %'],
          ['Pièces détachées', '1 020 915 €', '18,2 %'],
          ['PDS YUDO', '399 078 €', '7,1 %'],
          ['SAV hors garantie', '260 746 €', '4,7 %'],
          ['Ventes machines', '68 000 €', '1,2 %'],
          ['Rhéologie / Assistance', '10 200 €', '0,2 %'],
          ['Avoirs / refact. / bonus', '6 600 €', '0,1 %'],
        ],
      },
    ],
    isoLinks: ['ISO 9001 §4–6 (Contexte, Leadership, Objectifs)', 'ISO 9001 §9.3 (Revue de direction)'],
    vaeLinks: ['Bloc A (Pilotage industriel)', 'Situation Flux CN/EU'],
    crossLinks: [
      { label: 'Gestion & Rentabilité (P&L)', route: 'company-finance', reason: 'Modéliser charges directes/indirectes & seuil', badge: 'Finance' },
      { label: 'Ordo & Jumeau CN/EU', route: 'operations', reason: 'Visualiser les flux Chine → PT/IT/FR', badge: 'Flux' },
      { label: 'Qualité & Normes ISO', route: 'quality-iso', reason: 'Alignement HLS §4–6 & revue de direction', badge: 'ISO' },
    ],
  },
  {
    id: 'a3-rd-std',
    tabName: 'Développement',
    shortLabel: '2. R&D & STD',
    title: 'A3 : R&D et Standardisation (STD)',
    year: 2025,
    pilot: 'A. OTTAVIANI',
    cadence: 'Bimensuel (mois 1/3/5/7/9/11)',
    accentColor: '#0284C7',
    originalImagePath: '/assets/aistudio/A3-2_1c199cbd.png',
    context:
      'Mener les nouveaux développements produits dans les délais, capter les besoins clients et marché pour différencier les systèmes, piloter les brevets et appuyer techniquement les ventes.',
    objectives: [
      'Tenir le planning R&D (objectif 100 %).',
      'Lancer les gammes compétitives Easy M Flow, Easy O Flow & Run Flow.',
      'Assainir et sécuriser le portefeuille brevets / marques (réduction coûts sans valeur).',
      'Standardiser la Nozzle D cl2 et les solutions modélisateur / SAV.',
    ],
    kpis: [
      {
        label: 'Respect Planning',
        unit: '%',
        y2023: '—',
        y2024: '100 %',
        target2025: '100 %',
        monthly: ['90 %', '80 %', '80 %', '80 %', '80 %', '75 %', '75 %', null, null, null, null, null],
        totalOrNote: 'Érosion progressive (90 % → 75 %) due aux arbitrages charge & attentes partenaires',
        health: 'warn',
      },
      {
        label: 'Compétences à acquérir (skill improvement)',
        unit: 'nb',
        y2023: '—',
        y2024: '—',
        target2025: 'À formaliser',
        monthly: [null, null, null, null, null, null, null, null, null, null, null, null],
        totalOrNote: 'Sujet identifié : 1 seul référent → risque de perte de savoir',
        health: 'neutral',
      },
    ],
    actions: [
      {
        id: 'rd-1',
        code: 'Act. 1',
        group: 'R&D',
        title: 'Développer gamme Nozzle D MF + OP',
        owner: 'AO',
        status: 'at_risk',
        startMonth: 1,
        endMonth: 6,
        cleanNote: '19/03 : réunion d’enclenchement interne réalisée. En attente des données d’entrée de FS.',
        linkedRoute: 'interactive-product',
      },
      {
        id: 'rd-2',
        code: 'Act. 2',
        group: 'R&D',
        title: 'Développer OP cl 2',
        owner: 'AO',
        status: 'late',
        startMonth: 7,
        endMonth: 12,
        cleanNote: 'Projet mis en pause pour 2025 afin de libérer du temps prioritaire sur Easy M Flow.',
      },
      {
        id: 'rd-3',
        code: 'Act. 3',
        group: 'R&D',
        title: 'Nouvelle gamme Easy M Flow, Easy O Flow & Run Flow',
        owner: 'AO',
        status: 'on_track',
        startMonth: 5,
        endMonth: 12,
        cleanNote: 'Nouvelle gamme orientée réduction coûts & prix de vente. Dossier suivi d’affaires Techtip+ à créer.',
        linkedRoute: 'hotrunner-ranges',
      },
      {
        id: 'rd-4',
        code: 'Act. 4',
        group: 'R&D',
        title: 'Développer Injection gaz (projet SAPA)',
        owner: 'AO',
        status: 'on_track',
        startMonth: 3,
        endMonth: 9,
        cleanNote: 'En attente du GO officiel du codéveloppeur SAPA et du déclenchement client.',
      },
      {
        id: 'rd-5',
        code: 'Act. 5',
        group: 'R&D',
        title: 'Gérer les brevets et marques déposées',
        owner: 'AO',
        status: 'late',
        startMonth: 2,
        endMonth: 7,
        cleanNote:
          'Critique : propriété Yudo mais au nom Runipsys (11–20 k€/an sans protection réelle). 1re échéance brevet MF France le 15 mai ; tri du portefeuille & décision direction avant 31/03/25.',
      },
      {
        id: 'rd-6',
        code: 'Act. 6',
        group: 'STD',
        title: 'Standardisation Nozzle D cl2 (RModeling)',
        owner: 'AO / NR',
        status: 'planned',
        startMonth: 8,
        endMonth: 12,
        cleanNote: 'Projet fin 2025 / 2026. Remplacement prévu des joints Vickersil par TiALN (ref SAV Megatech Pologne C38930-940-150-130-170).',
        linkedRoute: 'modeler-3d',
      },
      {
        id: 'rd-7',
        code: 'Act. 7',
        group: 'STD',
        title: 'Extended Nozzle Tip Techtip+',
        owner: 'AO',
        status: 'planned',
        startMonth: 8,
        endMonth: 12,
        cleanNote: 'Systèmes en études : développement traité au cas par cas selon affaires entrantes.',
        linkedRoute: 'interactive-product',
      },
      {
        id: 'rd-8',
        code: 'Act. 8',
        group: 'STD Daily',
        title: 'Support technique BE / Supply chain / Commercial / SAV',
        owner: 'AO',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Activité quotidienne transverse ; Nicolas commence à être initié aux logiciels R…',
      },
    ],
    highlights: [
      'Tous les encadrés jaunes superposés de l’Excel ont été reliés proprement à leur action respective (1→8).',
      'Arbitrage fort sur le portefeuille PI : 11 à 20 k€/an économisables par rationalisation.',
      'Action concrète fiabilité issue du SAV Megatech Pologne : joints Vickersil → TiALN.',
    ],
    swot: {
      strengthsOrOpportunities: [
        'Calcul & simulation consommation énergie pour chiffrer le gain ($) et appuyer l’équipe commerciale.',
        'Capitalisation rapide possible via le modélisateur RModeling et la gamme Easy Flow.',
      ],
      risksOrThreats: [
        '1 seul référent technique (« 1 worker ») : risque fort si l’historique et le savoir ne sont pas formalisés.',
        'Risque de perte de marque / brevet mal enregistré + coût cabinet non adapté.',
      ],
    },
    isoLinks: ['ISO 9001 §8.3 (Conception & développement)', 'ISO 50001 §8.2 (Énergie en conception)', 'ISO 27001 (Propriété intellectuelle)'],
    vaeLinks: ['Bloc B (Conception & industrialisation)', 'Situations Colliers chauffants / SAV Pologne'],
    crossLinks: [
      { label: 'Gammes HotRunner (Comparatif)', route: 'hotrunner-ranges', reason: 'Easy M/O Flow, Run Flow & Techtip+', badge: 'Gammes' },
      { label: 'Modélisateur 3D & SolidWorks', route: 'modeler-3d', reason: 'Standardisation Nozzle D cl2 / RModeling', badge: 'CAO' },
      { label: 'Groupe & Énergie (Gain $)', route: 'company', reason: 'Chiffrer l’argument énergie du SWOT', badge: 'Énergie' },
    ],
  },
  {
    id: 'a3-rheo-be',
    tabName: 'Tech opér',
    shortLabel: '3. Rhéo & BE',
    title: 'A3 : Rhéologie et Conception (BE)',
    year: 2025,
    pilot: 'S. PONT / A. OTTAVIANI',
    cadence: 'Bimensuel (mois 1/3/5/7/9/11)',
    accentColor: '#0F766E',
    originalImagePath: '/assets/aistudio/A3-3_c8820af4.png',
    context:
      'La disparition de l’équipe rhéologie impose de la reconstruire entièrement. En parallèle, les capacités d’études France s’érodent et doivent être renforcées tout en fiabilisant le flux avec la Chine.',
    objectives: [
      'Recruter, former et appuyer la nouvelle cellule rhéologie (objectif 75 études/an).',
      'Maintenir la capacité de lancement (2 300 buses / 5 h par point).',
      'Réduire de 2 jours le délai d’approbation client → lancement.',
      'Sécuriser la vérification des systèmes étudiés et fabriqués en Chine.',
    ],
    kpis: [
      {
        label: 'Compétences à acquérir Rhéo',
        unit: 'comp.',
        y2023: '—',
        y2024: '5',
        target2025: '4',
        monthly: [null, null, '1', '1', '2', '2', '2', null, null, null, null, null],
        totalOrNote: 'Montée en compétences progressive (arrivée Benjamin avril 2025)',
        health: 'warn',
      },
      {
        label: 'Études rhéologiques réalisées',
        unit: 'nb',
        y2023: '156',
        y2024: '—',
        target2025: '75',
        monthly: ['2', '1', '1', '1', '2', '0', '0', null, null, null, null, null],
        totalOrNote: 'Volume très bas (7 sur 7 mois vs 156 en 2023) → levier sous-traitance IPC',
        health: 'bad',
      },
      {
        label: '% études rhéologiques vendues',
        unit: '%',
        y2023: '65,4 %',
        y2024: '—',
        target2025: '60 %',
        monthly: ['100 %', '100 %', '0 %', '0 %', '0 %', '0 %', null, null, null, null, null, null],
        totalOrNote: 'Volatilité liée au très faible volume d’études mensuelles',
        health: 'warn',
      },
      {
        label: 'Buses (Nozzles) lancées',
        unit: 'pts',
        y2023: '3 002',
        y2024: '2 248',
        target2025: '2 300',
        monthly: ['121', '100', '131', '105', '107', '81', '54', null, null, null, null, null],
        totalOrNote: 'Cumul J–J : 699 buses (rythme inférieur à l’objectif)',
        health: 'warn',
      },
      {
        label: 'Temps Design (EU+CN) + lancement MF',
        unit: 'h/pt',
        y2023: '—',
        y2024: '—',
        target2025: '5,0 h/pt',
        monthly: [null, null, null, null, null, null, null, null, null, null, null, null],
        totalOrNote: 'Historique : 5,0 h/pt Méry (2019), 4,9 h/pt Chine (2020)',
        health: 'neutral',
      },
      {
        label: 'Délai moyen approbation client → lancement',
        unit: 'jrs',
        y2023: '—',
        y2024: '—',
        target2025: '3 jrs',
        monthly: [null, '4', null, null, null, null, null, null, null, null, null, null],
        totalOrNote: 'Gain visé : −2 jours sur le flux FR ↔ CN',
        health: 'warn',
      },
    ],
    actions: [
      {
        id: 'rh-1',
        code: 'Rhéo 1',
        group: 'Rhéo',
        title: 'Recruter et former une nouvelle équipe rhéologie',
        owner: 'AO / SP',
        status: 'on_track',
        startMonth: 2,
        endMonth: 12,
        cleanNote: 'Arrivée rhéologue Benjamin le 10/03 (début contrat 03/04/2025). Départ Yann (CN).',
        linkedRoute: 'rheology',
      },
      {
        id: 'rh-2',
        code: 'Rhéo 2',
        group: 'Rhéo',
        title: 'Renforcer la sous-traitance d’études rhéo',
        owner: 'AO / SP',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Partenariat IPC FR (Martial & Claire). Arrêt CZ pour se concentrer sur FR / IT / IPC.',
        linkedRoute: 'rheology',
      },
      {
        id: 'rh-3',
        code: 'Rhéo 3',
        group: 'Rhéo',
        title: 'S’approprier les Golden rules',
        owner: 'AO / SP',
        status: 'planned',
        startMonth: 6,
        endMonth: 12,
        cleanNote: 'Attente de la nouvelle gamme produits prévue début 2026.',
      },
      {
        id: 'be-1',
        code: 'BE 1',
        group: 'BE',
        title: 'Former les nouveaux concepteurs',
        owner: 'AO / SP',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Montée en compétences de Lorenzo (Optimax goulotte) et Guillaume.',
      },
      {
        id: 'be-2',
        code: 'BE 2',
        group: 'BE',
        title: 'Fluidifier le flux lancement (FR ↔ CN)',
        owner: 'AO / SP',
        status: 'at_risk',
        startMonth: 2,
        endMonth: 10,
        cleanNote: 'Objectif : réduire de 2 jours le délai global de lancement.',
        linkedRoute: 'operations',
      },
      {
        id: 'be-3',
        code: 'BE 3',
        group: 'BE',
        title: 'Mettre à jour la bible BE',
        owner: 'SF',
        status: 'on_track',
        startMonth: 1,
        endMonth: 11,
        cleanNote: 'Centralisation des règles de conception pour éviter la perte de savoir.',
      },
      {
        id: 'be-4',
        code: 'BE 4',
        group: 'BE',
        title: 'Développer la polyvalence tâches lancement SAV',
        owner: 'SP',
        status: 'on_track',
        startMonth: 3,
        endMonth: 12,
        cleanNote: 'Sécuriser les remplacements sur l’activité SAV urgente.',
      },
      {
        id: 'be-5',
        code: 'BE 5',
        group: 'BE',
        title: 'Finaliser le tutoriel lancement',
        owner: 'GG',
        status: 'planned',
        startMonth: 6,
        endMonth: 10,
        cleanNote: 'Non encore lancé auprès de GG — à planifier.',
      },
      {
        id: 'be-6',
        code: 'BE 6',
        group: 'BE',
        title: 'Améliorer fiabilité & concordance doc. CN',
        owner: 'AO / SP',
        status: 'late',
        startMonth: 1,
        endMonth: 9,
        cleanNote: 'Alerte qualité : aucune vérification systématique des systèmes étudiés/fabriqués en Chine pour l’Europe.',
      },
      {
        id: 'be-d1',
        code: 'Daily 1',
        group: 'BE Daily',
        title: 'Renforcer la supervision / vérification études FR & CN',
        owner: 'SP',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Contrôle continu des dossiers avant envoi fabrication.',
      },
    ],
    highlights: [
      'Productivité de référence : 350 pts/designer EU/an et 700 pts/(1 EU + 2 CN)/an.',
      '10 % des études dépassent l’indice C (impact direct sur la charge BE).',
      'Point critique documentaire : zéro vérification formelle des plans CN destinés à l’Europe.',
    ],
    swot: {
      strengthsOrOpportunities: [
        'Opportunité d’un nouveau logiciel de maillage (CAD Doctor) pour accélérer les études rhéo.',
        'Appui externe sécurisé via IPC France (Martial & Claire).',
      ],
      risksOrThreats: [
        'Départ Yann (CN) et reconstruction totale du pôle rhéologie.',
        'Non-concordance des dossiers Chine → source directe de FNC au montage.',
      ],
    },
    extraTables: [
      {
        title: 'Historique charge & effectifs BE (2019–2022)',
        headers: ['Année', 'Volume', 'Contexte / Productivité'],
        rows: [
          ['2019', '2 700 pts', '5 designers EU + 3 CN · 5,0 h/pt Méry'],
          ['2020', '2 050 pts', '4,9 h/pt Chine · baisse COVID'],
          ['2021', '1 800 pts', 'Repli d’activité'],
          ['2022', '3 000 pts', 'Pic historique (350 pts/EU · 700 pts/1 EU+2 CN)'],
        ],
      },
    ],
    isoLinks: ['ISO 9001 §7.2 (Compétences & formation)', 'ISO 9001 §7.5 (Documentation maîtrisée)', 'IATF 16949 §8.3 (Vérification conception)'],
    vaeLinks: ['Bloc B/C (BE & Industrialisation)', 'Situation Optimisation Flux CN/EU'],
    crossLinks: [
      { label: 'Simulateur Rhéologie Moldflow 2D', route: 'rheology', reason: 'Appui pédagogique & pré-analyse remplissage', badge: 'Rhéo' },
      { label: 'Ordo & Jumeau CN/EU', route: 'operations', reason: 'Fluidifier le délai client → lancement (−2 j)', badge: 'Flux' },
      { label: 'Calculs RDM (ThermoBar / L/Z)', route: 'lz-bending', reason: 'Contrôles rapides intégrables à la bible BE', badge: 'RDM' },
    ],
  },
  {
    id: 'a3-purchasing',
    tabName: 'Purchasing',
    shortLabel: '4. Achats & Log.',
    title: 'A3 : Purchasing & Logistic',
    year: 2025,
    pilot: 'A. OTTAVIANI',
    cadence: 'Bimensuel (mois 2/4/6/8/10/12)',
    accentColor: '#EA580C',
    originalImagePath: '/assets/aistudio/A3-4_48df25f4.png',
    context:
      'Suite à la délocalisation des systèmes en Chine, il faut stabiliser le circuit d’approvisionnement CN et les derniers fournisseurs locaux tout en garantissant un stock suffisant pour servir les clients.',
    objectives: [
      'Ramener le transport CN → FR à 10 jours (1,5 semaine).',
      'Ramener la fabrication systèmes CN à 21 jours (3 semaines).',
      'Mettre sous contrôle les stocks déportés PT & IT et les coûts de transport.',
      'Sécuriser la suppléance et les prévisions fournisseurs clés.',
    ],
    kpis: [
      {
        label: 'Transport CN → FR',
        unit: 'sem.',
        y2023: '—',
        y2024: '2,88 sem.',
        target2025: '1,5 sem. (10 j)',
        monthly: ['2,7', '1,5', '1,6', '1,3', '1,4', '1,4', null, null, null, null, null, null],
        totalOrNote: 'Objectif atteint depuis avril ! (1,3 → 1,4 sem.)',
        health: 'good',
      },
      {
        label: 'Fabrication systèmes CN',
        unit: 'sem.',
        y2023: '—',
        y2024: '—',
        target2025: '3,0 sem. (21 j)',
        monthly: ['4,3', '3,7', '3,1', '4,9', '5,7', '6,0', null, null, null, null, null, null],
        totalOrNote: 'Dérive critique ×2 par rapport à l’objectif (3,1 → 6,0 sem. en juin)',
        health: 'bad',
      },
      {
        label: 'Coût transport CN → FR / point',
        unit: '€/pt',
        y2023: '—',
        y2024: '—',
        target2025: 'À réduire',
        monthly: ['190 €', '117 €', '148 €', '167 €', '181 €', '180 €', null, null, null, null, null, null],
        totalOrNote: 'Rebond à 180 €/pt en mai–juin (creux à 117 € en février)',
        health: 'warn',
      },
      {
        label: 'Délai lancement → commande CN',
        unit: 'jrs',
        y2023: '—',
        y2024: '—',
        target2025: 'À suivre',
        monthly: [null, null, null, null, null, null, null, null, null, null, null, null],
        totalOrNote: 'Calcul prévu : date mise à dispo CN − date commande (non renseigné)',
        health: 'neutral',
      },
    ],
    actions: [
      {
        id: 'pu-1',
        code: 'Act. 1',
        group: 'Logistique',
        title: 'Réduire les coûts de transport CN → FR',
        owner: 'GV / JL',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Recontacter le transporteur CN avec JL pour lisser les pics à 180–190 €/pt.',
      },
      {
        id: 'pu-2',
        code: 'Act. 2',
        group: 'Stock',
        title: 'Mettre à jour la BDD et définir les stocks mini',
        owner: 'GV',
        status: 'on_track',
        startMonth: 1,
        endMonth: 9,
        cleanNote: 'En cours — lien direct avec le calculateur Stock de sécurité client.',
        linkedRoute: 'safety-stock',
      },
      {
        id: 'pu-3',
        code: 'Act. 3',
        group: 'Achats',
        title: 'Prévisions CN + Pépin + FPHydraulique + QUIRI + Euroheat/ZRE + SMC',
        owner: 'GV',
        status: 'late',
        startMonth: 2,
        endMonth: 9,
        cleanNote: 'En retard : établir les prévisions 2025 comparées aux volumes réels 2024.',
      },
      {
        id: 'pu-4',
        code: 'Act. 4',
        group: 'Process',
        title: 'Définir le processus de suppléance achats (QQOQCCP)',
        owner: 'GV',
        status: 'at_risk',
        startMonth: 3,
        endMonth: 9,
        cleanNote: 'En risque : garantir la continuité approvisionnement en cas d’absence.',
        linkedRoute: 'methodology',
      },
      {
        id: 'pu-5',
        code: 'Act. 5',
        group: 'SI / ERP',
        title: 'Organiser gestion info & réappro stocks déportés PT / IT',
        owner: 'GV',
        status: 'late',
        startMonth: 2,
        endMonth: 10,
        cleanNote: 'En retard : déploiement douchette + paramétrage Cegid à finaliser.',
      },
      {
        id: 'pu-d1',
        code: 'Daily 1',
        group: 'Site',
        title: 'Énergie, gaz, eau, entretien, levage, bâtiment, clim, bleus, nettoyage',
        owner: 'JL / FR / GV',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Gestion courante site Méry — renégociation contrats énergie identifiée dans le SWOT.',
      },
    ],
    highlights: [
      'Succès transport : temps CN → FR divisé par 2 (2,88 sem. en 2024 → 1,4 sem. en juin 2025).',
      'Point noir majeur : fabrication Chine doublée (3,1 sem. en mars → 6,0 sem. en juin).',
      'Flux PROFORMA identifié comme facteur d’allongement des délais administratifs.',
    ],
    swot: {
      strengthsOrOpportunities: [
        'Partage de prévisions fermes & élargissement du panel fournisseurs.',
        'Meilleure maîtrise des flux d’information Yudo + BDD stocks + suppléance.',
      ],
      risksOrThreats: [
        'Conflits avec certains fournisseurs historiques FR.',
        'Flux PROFORMA allongeant les délais & contrat énergie à renégocier.',
      ],
    },
    isoLinks: ['ISO 9001 §8.4 (Prestataires externes)', 'ISO 14001 §8.1 (Transport / Énergie)', 'ISO 45001 (Levage & bâtiment)'],
    vaeLinks: ['Bloc D (Supply chain & achats)', 'Matrice Kraljic'],
    crossLinks: [
      { label: 'Stock Sécurité Client', route: 'safety-stock', reason: 'Dimensionner stocks mini & réservoir tampon', badge: 'Stock' },
      { label: 'Méthodologie · Kraljic & QQOQCCP', route: 'methodology', reason: 'Segmentation panel fournisseurs & suppléance', badge: 'Achats' },
      { label: 'Groupe & Énergie', route: 'company', reason: 'Renégociation énergie & ROI site', badge: 'Énergie' },
    ],
  },
  {
    id: 'a3-assembly',
    tabName: 'ASS+Wareh',
    shortLabel: '5. Montage PT/IT',
    title: 'A3 : Assembly & Warehouse (PT / IT)',
    year: 2025,
    pilot: 'C. FLEBUS / A. OTTAVIANI',
    cadence: 'Bimensuel (mois 2/4/6/8/10/12)',
    accentColor: '#7C3AED',
    originalImagePath: '/assets/aistudio/A3-5_2a2d9814.png',
    context:
      'Créer un atelier déporté en Italie et renforcer les capacités de montage au Portugal tout en maintenant le niveau de qualité et la maîtrise du magasin.',
    objectives: [
      'Stabiliser le temps de montage hydraulique PT sous 1,00 h/point.',
      'Amener l’Italie à 1,75 h/point dès son démarrage opérationnel (sept. 2025).',
      'Traduire et déployer les instructions de montage manquantes en EN / IT.',
      'Structurer le retour qualité et le magasin déporté Cegid.',
    ],
    kpis: [
      {
        label: 'Heures / point PT (montage hydraulique)',
        unit: 'h/pt',
        y2023: '—',
        y2024: '1,14',
        target2025: '1,00',
        monthly: ['0,84', null, null, null, null, null, null, null, null, null, null, null],
        totalOrNote: '2024 : 557 h / 487 pts. Janvier 2025 à 0,84 h/pt (en avance sur l’objectif !)',
        health: 'good',
      },
      {
        label: 'Heures / point IT (montage hydraulique)',
        unit: 'h/pt',
        y2023: '—',
        y2024: '—',
        target2025: '1,75',
        monthly: [null, null, null, null, null, null, null, null, null, null, null, null],
        totalOrNote: 'En phase de formation (démarrage IT prévu sept. 2025)',
        health: 'neutral',
      },
      {
        label: 'Instructions disponibles en IT',
        unit: 'nb',
        y2023: '—',
        y2024: '0',
        target2025: 'Complet',
        monthly: ['0', '0', '0', '0', '0', '0', '1', null, null, null, null, null],
        totalOrNote: 'Manquantes : modulaire, poste prépa, prépa plaque MF, découpe tubes',
        health: 'bad',
      },
    ],
    actions: [
      {
        id: 'as-1',
        code: 'Act. 1',
        group: 'RH',
        title: 'Formation des monteurs PT et IT',
        owner: 'CF',
        status: 'on_track',
        startMonth: 1,
        endMonth: 9,
        cleanNote: 'Davide en formation avec Michel début juillet 2025. SF pas encore déployé au PT.',
      },
      {
        id: 'as-2',
        code: 'Act. 2',
        group: 'Atelier',
        title: 'Aménagement atelier PT (magasin)',
        owner: 'CF',
        status: 'late',
        startMonth: 1,
        endMonth: 7,
        cleanNote: 'En retard sur le magasin, mais premiers blocs BI simples assemblés au PT ; STEPFLOW bientôt.',
      },
      {
        id: 'as-3',
        code: 'Act. 3',
        group: 'Atelier',
        title: 'Aménagement atelier IT',
        owner: 'CF',
        status: 'at_risk',
        startMonth: 2,
        endMonth: 9,
        cleanNote: 'Manque d’espace de stockage identifié ; recrutement en cours de finalisation.',
      },
      {
        id: 'as-4',
        code: 'Act. 4',
        group: 'Stock',
        title: 'Définir le fonctionnement des stocks déportés IT & PT',
        owner: 'CF / GV',
        status: 'late',
        startMonth: 2,
        endMonth: 10,
        cleanNote: 'En retard : stock SAV déporté au PT à intégrer dans le magasin Cegid.',
        linkedRoute: 'safety-stock',
      },
      {
        id: 'as-5',
        code: 'Act. 5',
        group: 'Qualité',
        title: 'Définir le retour qualité systèmes assemblés PT & IT',
        owner: 'CF / MG',
        status: 'on_track',
        startMonth: 2,
        endMonth: 9,
        cleanNote: 'Interface directe avec le plan de contrôle A3 QC.',
      },
      {
        id: 'as-6',
        code: 'Act. 6',
        group: 'Org.',
        title: 'Organiser la suppléance magasin',
        owner: 'CF',
        status: 'on_track',
        startMonth: 3,
        endMonth: 8,
        cleanNote: 'Continuité assurée (filtre à Méry si BC en congés).',
      },
      {
        id: 'as-7',
        code: 'Act. 7',
        group: 'Doc.',
        title: 'Traduire les instructions de montage en anglais (EN)',
        owner: 'CF',
        status: 'late',
        startMonth: 1,
        endMonth: 8,
        cleanNote: 'En retard : demander l’appui de la Chine pour traduire les gammes manquantes.',
      },
    ],
    highlights: [
      'Performance encourageante Portugal : 0,84 h/pt (cible 1,00 h/pt, vs 1,14 h/pt en 2024).',
      '4 instructions critiques à créer/traduire : modulaire, poste prépa, prépa plaque MF, découpe tubes.',
      'Forte interdépendance avec l’action SI/douchette Cegid de l’A3 Achats.',
    ],
    swot: {
      strengthsOrOpportunities: [
        'Productivité montage hydraulique au Portugal supérieure aux attentes.',
        'Formation croisée terrain (Davide ↔ Michel) sécurisant le démarrage IT.',
      ],
      risksOrThreats: [
        'Manque de surface de stockage en Italie et instructions standard incomplètes.',
        'Écart de visibilité des stocks SAV si la bascule Cegid n’est pas terminée.',
      ],
    },
    isoLinks: ['ISO 9001 §7.2 (Formation montage)', 'ISO 9001 §8.5 (Instructions & traçabilité)', 'ISO 45001 (Ergonomie & aménagement)'],
    vaeLinks: ['Bloc C (Industrialisation & déploiement multi-sites)', 'Situation Déploiement PT/IT'],
    crossLinks: [
      { label: 'Ordo & Jumeau CN/EU', route: 'operations', reason: 'Charge & transfert assemblage Europe', badge: 'Flux' },
      { label: 'Stock Sécurité Client', route: 'safety-stock', reason: 'Modèle de stock tampon PT / IT / SAV', badge: 'Stock' },
    ],
  },
  {
    id: 'a3-qc',
    tabName: 'QC',
    shortLabel: '6. QC / FNC',
    title: 'A3 : Qualité & Non-Conformités (QC)',
    year: 2025,
    pilot: 'M. GEISSERT / A. OTTAVIANI',
    cadence: 'Mensuel',
    accentColor: '#059669',
    originalImagePath: '/assets/aistudio/A3-6_c2117193.png',
    context:
      'Dans le cadre de la recherche de performance de l’entreprise, réduire durablement le nombre, le coût et le temps de reprise des non-conformités (FNC) sur les systèmes livrés.',
    objectives: [
      'Stabiliser et faire baisser les FNC Chine (28 en 2024 ; pics à 18–22 au S1 2025).',
      'Standardiser les solutions de reprise & réparation pour éviter les coûts improvisés.',
      'Mettre à jour le SMQ (processus, procédures, instructions, polyvalence).',
      'Relancer le programme d’audits internes (Sales, R&D, Finances, Technique).',
    ],
    kpis: [
      {
        label: 'Nombre de FNC CN',
        unit: 'nb',
        y2023: '—',
        y2024: '28',
        target2025: 'Baisse continue',
        monthly: ['4', '18', '22', null, null, '13', null, null, null, null, null, null],
        totalOrNote: 'S1 partiel : déjà 57 FNC relevées (dont 11 assemblage, 5 fab, 2 design en juin)',
        health: 'bad',
      },
      {
        label: 'Coûts composants retravail FNC CN',
        unit: '€',
        y2023: '—',
        y2024: '—',
        target2025: 'Réduire',
        monthly: ['5 585 €', '260 €', '1 044 €', null, null, '567 €', null, null, null, null, null, null],
        totalOrNote: 'Cumul relevé : 7 456 € (pic janv. lié à 4 interventions SAV + transport + hôtel)',
        health: 'bad',
      },
      {
        label: 'Temps passé retravail FNC CN',
        unit: 'h',
        y2023: '—',
        y2024: '—',
        target2025: 'Réduire',
        monthly: ['87 h', '30 h', '14,8 h', null, null, '9 h', null, null, null, null, null, null],
        totalOrNote: 'Cumul relevé : 140,8 h — tendance horaire en nette baisse (87 h → 9 h)',
        health: 'warn',
      },
    ],
    actions: [
      {
        id: 'qc-1',
        code: 'Act. 1',
        group: 'Qualité CN',
        title: 'Suivre la qualité des systèmes CN',
        owner: 'MG',
        status: 'on_track',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Suivi mensuel actif des FNC, temps de reprise et coûts pièces.',
      },
      {
        id: 'qc-2',
        code: 'Act. 2',
        group: 'Contrôle',
        title: 'Définir les modalités de contrôle et validation PT & IT',
        owner: 'MG / CF',
        status: 'on_track',
        startMonth: 1,
        endMonth: 9,
        cleanNote: 'Portugal opérationnel (OK) ; Italie en cours de mise en place par Davide.',
      },
      {
        id: 'qc-3',
        code: 'Act. 3',
        group: 'Reprises',
        title: 'Définir des solutions standards de réparations / reprises + CDC',
        owner: 'MG',
        status: 'on_track',
        startMonth: 1,
        endMonth: 7,
        cleanNote: 'Procédures 5/2 : logement GP8 avec insert, cales compensation DI/VER (0,2 et 0,3 mm reçues 6/3), passage M8 au lieu de M6 fixation DI.',
      },
      {
        id: 'qc-4',
        code: 'Act. 4',
        group: 'SMQ',
        title: 'Mettre à jour le SMQ (processus, procédures, instructions, polyvalence)',
        owner: 'MG',
        status: 'late',
        startMonth: 3,
        endMonth: 12,
        cleanNote: 'Non démarré ! Lien prioritaire avec la nouvelle section Qualité & Normes ISO 9001.',
        linkedRoute: 'quality-iso',
      },
      {
        id: 'qc-5',
        code: 'Act. 5',
        group: 'Client',
        title: 'Définir le flux de retour d’informations clients',
        owner: 'MG / JB / PHD',
        status: 'on_track',
        startMonth: 2,
        endMonth: 10,
        cleanNote: 'Outils JL démarrés avec JB pour fiabiliser la boucle voix du client.',
      },
      {
        id: 'qc-d1',
        code: 'Daily 1',
        group: 'Audits',
        title: 'Internal audits (Sales, Développement, Finances, Technique)',
        owner: 'MG',
        status: 'late',
        startMonth: 1,
        endMonth: 12,
        cleanNote: 'Non démarré / en retard : planifier selon ISO 19011 en priorité par risques.',
        linkedRoute: 'quality-iso',
      },
    ],
    highlights: [
      'Typologie récurrente : usinage tête fraisée manquant, dégraissage CE non demandé / absence FIFO (8 lots), filetage COLFIX oublié, résistances DI non bloquées, écrous non serrés, erreurs câblage prises, n° buses non gravés.',
      'Reprise la plus coûteuse : 310410 & 310420 (déplacement client 900 € + 200 € pièces) et 310500 (6 h PT × 35 € = 210 €).',
      'Baisse forte du temps de reprise mensuel (87 h en janv. → 9 h en juin), mais volume FNC encore élevé.',
    ],
    swot: {
      strengthsOrOpportunities: [
        'Cales de compensation 0,2 et 0,3 mm déjà réceptionnées + standard M8 / insert GP8 actés.',
        'Traçabilité chiffrée (€ et h) permettant un vrai Pareto des défauts CN.',
      ],
      risksOrThreats: [
        'SMQ non mis à jour et audits internes non démarrés → risque client & certification.',
        'Absence de FIFO (8 lots) et contrôle insuffisant en sortie Chine.',
      ],
    },
    extraTables: [
      {
        title: 'Chiffrage des dossiers types de reprises FNC (Pareto coûts)',
        subtitle: 'Transcrit depuis les notes A3 QC — trié par impact financier décroissant',
        headers: ['Dossier / Affaire', 'Détail / Intervention', 'Coût estimé (€)'],
        barsColumn: 2,
        rows: [
          ['310410 & 310420', '4 h + 4 h + déplacement client + 200 € pièces', '1100'],
          ['310500', '6 h Portugal × 35 €/h', '210'],
          ['311940 (cas A)', 'Reprise + composants (90 € + 60 €)', '150'],
          ['312040 (cas A)', 'Intervention reprise atelier', '70'],
          ['312520 (cas A)', 'Reprise assemblage / contrôle', '45'],
          ['310410', 'Reprise unitaire', '45'],
          ['310420', 'Reprise unitaire', '45'],
          ['C37620', 'Reprise atelier', '45'],
          ['312040 (cas B)', 'Reprise mineure', '30'],
          ['311780', 'Reprise mineure', '30'],
          ['312520 (cas B)', 'Reprise mineure', '25'],
          ['311950 (cas B)', 'Reprise rapide', '20'],
          ['311940 (cas B)', 'Ajustement mineur', '15'],
          ['311950 (cas A)', 'Petite fourniture', '5'],
        ],
      },
      {
        title: 'Synthèse des causes FNC relevées',
        headers: ['Famille de défaut', 'Exemples terrain', 'Parallèle méthode / ISO'],
        rows: [
          ['Assemblage', '2 erreurs câblage prises, 2 écrous non serrés, résistances DI non bloquées, sensor FD mal monté', 'Poka-Yoke, checklist fin montage, IATF §8.5.1'],
          ['Fabrication', 'Usinage tête fraisée manquant, filetage COLFIX oublié, 4 longueurs froides trop longues, n° buses non gravés', 'Contrôle libératoire CN, gamme, ISO 9001 §8.4'],
          ['Propreté / Flux', 'Dégraissage non demandé sur CE, absence FIFO sur 8 lots', 'ISO 9001 §8.5.4, ISO 13485 traçabilité'],
          ['Design / Doc.', 'Conception & fiches reprises (inserts GP8, vis M8 vs M6)', 'AMDEC / 8D D7, ISO 9001 §8.3'],
        ],
      },
    ],
    isoLinks: ['ISO 9001 §8.7 (Sorties non conformes)', 'ISO 9001 §10.2 (Actions correctives)', 'ISO 19011 (Audits internes)', 'IATF 16949 (8D / Poka-Yoke)'],
    vaeLinks: ['Bloc A/C (Qualité & amélioration continue)', 'Situation Reçu 2P & FNC'],
    crossLinks: [
      { label: 'Qualité & Normes ISO', route: 'quality-iso', reason: 'Checklist SMQ ISO 9001 & audits ISO 19011', badge: 'ISO' },
      { label: 'Méthodologie · 8D, Pareto & 5P', route: 'methodology', reason: 'Transformer les 57 FNC en actions racines', badge: '8D' },
      { label: 'CV & VAE UTT (8 Situations)', route: 'cv-profile', reason: 'Preuves terrain de réduction non-qualité', badge: 'VAE' },
    ],
  },
];

export const ACTION_STATUS_META: Record<
  A3ActionStatus,
  { label: string; barClass: string; badgeClass: string; dotClass: string }
> = {
  done: {
    label: 'Fait',
    barClass: 'bg-emerald-600 border-emerald-700',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    dotClass: 'bg-emerald-600',
  },
  on_track: {
    label: 'En cours (à l’heure)',
    barClass: 'bg-emerald-500/80 border-emerald-600 border-dashed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  at_risk: {
    label: 'À risque',
    barClass: 'bg-amber-400/90 border-amber-600 border-dashed',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
  },
  late: {
    label: 'En retard / Critique',
    barClass: 'bg-rose-500/90 border-rose-700 border-dashed',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300',
    dotClass: 'bg-rose-600',
  },
  planned: {
    label: 'Planifié',
    barClass: 'bg-slate-400/80 border-slate-500',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-400',
  },
};

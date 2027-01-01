export type BuiltinRouteId =
  | 'launcher'
  | 'interactive-product'
  | 'hotrunner-ranges'
  | 'hotrunner-glossary'
  | 'dilatation'
  | 'thermobar'
  | 'torque'
  | 'bending'
  | 'lz-bending'
  | 'nozzle-heating-bench'
  | 'safety-stock'
  | 'modeler-3d'
  | 'injection-3d'
  | 'rheology'
  | 'planner'
  | 'operations'
  | 'my-scope'
  | 'methodology'
  | 'quality-iso'
  | 'a3-management'
  | 'company'
  | 'company-finance'
  | 'industry-40'
  | 'cv-profile'
  | 'job-tracker'
  | 'unified-calendar'
  | 'custom-app';

export type AppCategory = 'Ingénierie' | 'Calcul' | '3D & CAO' | 'Gestion' | 'Mes ajouts';

export type AppIconName =
  | 'layers'
  | 'flame'
  | 'box'
  | 'calendar'
  | 'calculator'
  | 'wrench'
  | 'gauge'
  | 'cpu'
  | 'globe'
  | 'activity'
  | 'compass'
  | 'trending-up'
  | 'book-open';

export interface CustomFormulaVariable {
  id: string;
  key: string;
  label: string;
  unit: string;
  defaultValue: number;
}

export interface CustomFormulaConfig {
  variables: CustomFormulaVariable[];
  expression: string;
  resultLabel: string;
  resultUnit: string;
  precision: number;
  notes?: string;
}

export interface LauncherAppItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: AppCategory;
  icon: AppIconName;
  accentColor: string;
  isBuiltin: boolean;
  builtinRoute?: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
  pinned?: boolean;
  kind?: 'builtin' | 'formula' | 'link';
  externalUrl?: string;
  openInEmbed?: boolean;
  formulaConfig?: CustomFormulaConfig;
  createdAt: string;
}

export type NozzleLetter = 'A' | 'B' | 'C' | 'D' | '!!';
export type NozzleClass = '1' | '2' | '!!';
export type ViscosityLevel = 'LOW' | 'HIGH';
export type EnergyKey = 'hydraulic_hp' | 'hydraulic_lp' | 'pneumatic' | 'no_energy';
export type RegulationKey = 'monozone' | 'multizone';

export interface SavedProductStudy {
  id: string;
  projectName: string;
  material: string;
  tipFamily: 'EASYTIP' | 'TECHTIP';
  viscosity: ViscosityLevel;
  mode: 'total' | 'unit';
  totalVolume?: number;
  nozzleCount: number;
  unitVolume: number;
  energyKey: EnergyKey;
  regulationKey: RegulationKey;
  nozzleLetter: NozzleLetter;
  nozzleClass: NozzleClass;
  selectedRangeId: string;
  selectedOptions: string[];
  createdAt: string;
}

export type DilatationGeometryType = 'length' | 'bore' | 'shaft' | 'fit';

export interface SavedDilatationRecord {
  id: string;
  label: string;
  metalId: string;
  metalName: string;
  alpha: number;
  lengthMm: number;
  tempInitialC: number;
  tempFinalC: number;
  deltaLCm: number;
  deltaLMm: number;
  finalLengthMm: number;
  geometryType?: DilatationGeometryType;
  clearanceFinalMm?: number;
  createdAt: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'cad_review' | 'done';
export type TaskPriority = 'high' | 'normal' | 'low';

export interface PlannerTask {
  id: string;
  title: string;
  clientOrProject: string;
  phase: 'Dimensionnement' | 'Thermique' | 'CAO 3D' | 'Devis Client';
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  estimatedHours: number;
  linkedStudyId?: string;
  notes?: string;
  createdAt: string;
}

export interface ModelerPreset {
  nozzleLetter: 'A' | 'B' | 'C' | 'D';
  drops: 1 | 2 | 4 | 8;
  energyKey: EnergyKey;
  materialName?: string;
}

export type OpsProductFamilyKey =
  | 'optimax'
  | 'modulflow'
  | 'stepflow'
  | 'lateral_nozzle'
  | 'bi_material';

export interface OpsBoardColumn {
  id: string;
  title: string;
  accentHex: string;
  stageKind: 'quote' | 'engineering' | 'cad' | 'manufacturing' | 'assembly' | 'delivery';
}

export interface OpsMilestone {
  id: string;
  title: string;
  dueDate: string;
  owner: string;
  status: 'pending' | 'in_progress' | 'done' | 'late';
}

export interface OpsDataFlowDocs {
  quoteStatus: 'draft' | 'sent' | 'approved';
  studyStatus: 'pending' | 'done';
  cadStatus: 'pending' | 'review' | 'released';
  bomStatus: 'pending' | 'released';
  deliveryStatus: 'pending' | 'shipped' | 'delivered';
}

export interface OpsProjectCard {
  id: string;
  refCode: string;
  title: string;
  client: string;
  productFamily: OpsProductFamilyKey;
  columnId: string;
  priority: 'high' | 'normal' | 'low';
  startDate: string;
  dueDate: string;
  valueEur: number;
  nozzleCount: number;
  nozzleSeries: 'A' | 'B' | 'C' | 'D';
  resin: string;
  targetTempC: number;
  injectionBar: number;
  owner: string;
  milestones: OpsMilestone[];
  dataFlow: OpsDataFlowDocs;
  notes?: string;
}

export type PartStage =
  | 'to_machine'
  | 'cnc'
  | 'treatment'
  | 'metrology'
  | 'ready_assembly'
  | 'assembled';

export interface OpsPartOrder {
  id: string;
  partRef: string;
  name: string;
  projectId: string;
  material: string;
  qty: number;
  machine: string;
  stage: PartStage;
  dueDate: string;
}

export interface OpsStockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  qty: number;
  minQty: number;
  unit: string;
  location: string;
}

export interface OpsShipment {
  id: string;
  trackingRef: string;
  projectId: string;
  direction: 'inbound' | 'outbound';
  carrier: string;
  destination: string;
  weightKg: number;
  eta: string;
  status: 'preparing' | 'in_transit' | 'delivered';
}

export interface OpsKpiConfig {
  id: string;
  label: string;
  category?: 'Commerce' | 'BE & Études' | 'Supply Chain' | 'Production & OTD';
  unit: string;
  target: number;
  higherIsBetter: boolean;
  customValue?: number;
  isAutoComputed: boolean;
  autoKey?:
    | 'otd'
    | 'lead_time'
    | 'stock_ok'
    | 'parts_ready'
    | 'pipeline_eur'
    | 'milestones_done'
    | 'points_study'
    | 'points_launched'
    | 'points_to_ship'
    | 'be_study_hours_avg'
    | 'be_load_pct'
    | 'client_indices_avg'
    | 'prebom_rate_pct'
    | 'shortage_rate_pct'
    | 'china_mix_pct'
    | 'fnc_rate_pct';
}

export interface OpsWorkspaceState {
  columns: OpsBoardColumn[];
  projects: OpsProjectCard[];
  parts: OpsPartOrder[];
  stock: OpsStockItem[];
  shipments: OpsShipment[];
  kpis: OpsKpiConfig[];
}

export type MachineZone = 'Usinage CNC' | 'Bancs & Tests' | 'Utilitaires';
export type MachineStatus = 'running' | 'warning' | 'idle' | 'maintenance';
export type SensorProtocol = 'OPC-UA' | 'MQTT' | 'Modbus TCP' | 'MTConnect';

export interface SensorReading {
  id: string;
  label: string;
  unit: string;
  protocol: SensorProtocol;
  address: string;
  value: number;
  nominal: number;
  minLimit: number;
  maxLimit: number;
  history: number[];
}

export interface MachineTelemetryNode {
  id: string;
  code: string;
  name: string;
  zone: MachineZone;
  status: MachineStatus;
  oeePct: number;
  powerKw: number;
  cycleCount: number;
  operatorOrNote: string;
  imageUrl?: string;
  sensors: SensorReading[];
}

export interface TelemetryAlert {
  id: string;
  machineId: string;
  machineName: string;
  sensorLabel: string;
  message: string;
  severity: 'warning' | 'critical';
  timestamp: string;
  acknowledged: boolean;
}

export interface Industry40State {
  machines: MachineTelemetryNode[];
  alerts: TelemetryAlert[];
  liveEnabled: boolean;
  pollIntervalSec: number;
}

export type JobApplicationStatus =
  | 'À analyser'
  | 'À postuler'
  | 'Standby'
  | 'Envoyée'
  | 'À relancer'
  | 'Entretien'
  | 'Offre reçue'
  | 'En pause / Plus tard'
  | 'Pas intéressé'
  | 'NÉGATIF'
  | 'Poste pourvu'
  | 'Hors sujet';

export interface JobScoreBreakdown {
  methodesIndus: number; // 0..10
  caoErpStd: number; // 0..10
  managementTerrain: number; // 0..10
  supplyChainAchats: number; // 0..10
  proximiteProfil: number; // 0..10
}

export type JobInterviewMode = 'Visio' | 'Téléphone' | 'Présentiel' | 'À confirmer';
export type JobInterviewStatus = 'Planifié' | 'Effectué' | 'Attente retour' | 'Annulé';

export interface JobInterviewRound {
  id: string;
  round: number; // 1, 2, 3...
  date: string; // YYYY-MM-DD or ''
  time: string; // HH:mm or ''
  mode: JobInterviewMode;
  locationOrLink: string; // Visio URL or address or ''
  contacts: string; // Interlocuteurs (RH, Manager, DG...)
  status: JobInterviewStatus;
  notes: string; // Préparation ou compte-rendu
}

export interface JobApplicationRecord {
  id: string;
  excelOrder: number;
  scoreSur10: number; // 0..10 (e.g. 9.5, 8.5, 8, 4)
  compatibilitePct: number; // 0..100
  dateAjout: string; // YYYY-MM-DD or raw display
  dateParution?: string; // YYYY-MM-DD (date de publication de l'annonce)
  dateRappelStandby?: string; // YYYY-MM-DD (date de rappel si offre mise en Standby)
  entreprise: string;
  adresse: string;
  descriptionRapide: string;
  distanceTemps: string;
  poste: string;
  descriptionPoste: string;
  tailleEntreprise: string;
  profilRequis: string;
  deplacements: string;
  autreInfo: string;
  refAnnonce: string;
  lienAnnonce: string;
  canal?: string; // APEC, HelloWork, Indeed, LinkedIn, France Travail, etc.
  contrat: string;
  salaire: string;
  experienceRequise: string;
  contact: string;
  dateEnvoi: string; // YYYY-MM-DD
  dateRelance: string; // YYYY-MM-DD
  relanceDetails?: string; // Comment a été faite la relance (LinkedIn, tél., email...)
  dateEntretien: string; // YYYY-MM-DD
  entretiens?: JobInterviewRound[];
  dateRemerciement: string; // YYYY-MM-DD
  prochaineEtapeDate: string; // YYYY-MM-DD
  prochaineEtapeLabel: string;
  notes: string;
  statut: JobApplicationStatus;
  breakdown: JobScoreBreakdown;
  matchingSkills: string[];
  matchedSituationIds: string[];
  gaps: string[];
  pitchConseille: string;
  source?: 'excel_initial' | 'classement_maj' | 'ia_url' | 'manuel';
}

export interface TargetCompanyWatch {
  id: string;
  name: string;
  sector: string;
  locations: string;
  careerUrl: string;
  lastCheckedDate: string; // YYYY-MM-DD
  checkFrequencyDays: number; // e.g., 7, 14, 21, 30, 60
  whyGoodFit: string;
  notes: string;
  favorite?: boolean;
}

export type CalendarEventCategory = 'emploi' | 'jardin' | 'ingenierie' | 'perso_vae';

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  category: CalendarEventCategory;
  done: boolean;
  description?: string;
  sourceUrl?: string;
  linkedJobId?: string;
  linkedTaskId?: string;
  isSystemSynced?: boolean;
  priority?: 'high' | 'normal' | 'low';
}

export interface TodoNoteItem {
  id: string;
  title: string;
  category: CalendarEventCategory;
  priority: 'high' | 'normal' | 'low';
  dueDate?: string;
  done: boolean;
  notes?: string;
  createdAt: string;
}

export interface QuickMemoNote {
  id: string;
  title: string;
  content: string;
  category: CalendarEventCategory;
  pinned: boolean;
  updatedAt: string;
}


import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_INDUSTRY40_STATE } from '../data/defaultIndustry40';
import { DEFAULT_OPERATIONS_STATE } from '../data/defaultOperations';
import { DEFAULT_APPS } from '../data/defaultWorkspace';
import { normalizeJobRelanceDates } from '../data/jobSearchData';
import type {
  CalendarEventItem,
  Industry40State,
  JobApplicationRecord,
  JobApplicationStatus,
  JobInterviewMode,
  JobInterviewRound,
  JobInterviewStatus,
  LauncherAppItem,
  OpsWorkspaceState,
  PlannerTask,
  QuickMemoNote,
  SavedDilatationRecord,
  SavedProductStudy,
  TargetCompanyWatch,
  TodoNoteItem,
} from '../types/app';

export interface WorkspaceSnapshot {
  apps: LauncherAppItem[];
  studies: SavedProductStudy[];
  dilatationRecords: SavedDilatationRecord[];
  tasks: PlannerTask[];
  opsState: OpsWorkspaceState;
  industry40State: Industry40State;
  jobOffers: JobApplicationRecord[];
  targetCompanies: TargetCompanyWatch[];
  calendarEvents: CalendarEventItem[];
  todos: TodoNoteItem[];
  memos: QuickMemoNote[];
}

export interface KnownCloudIds {
  jobs: Set<string>;
  targetCompanies: Set<string>;
  calendarEvents: Set<string>;
  todos: Set<string>;
  memos: Set<string>;
  plannerTasks: Set<string>;
  studies: Set<string>;
  dilatationRecords: Set<string>;
  customApps: Set<string>;
  hasSettings: boolean;
}

export interface SyncHashMap {
  jobs: Map<string, string>;
  targetCompanies: Map<string, string>;
  calendarEvents: Map<string, string>;
  todos: Map<string, string>;
  memos: Map<string, string>;
  plannerTasks: Map<string, string>;
  studies: Map<string, string>;
  dilatationRecords: Map<string, string>;
  customApps: Map<string, string>;
  settingsHash: string;
}

const VALID_JOB_STATUSES = new Set<JobApplicationStatus>([
  'À analyser',
  'À postuler',
  'Standby',
  'Envoyée',
  'À relancer',
  'Entretien',
  'Offre reçue',
  'En pause / Plus tard',
  'Pas intéressé',
  'NÉGATIF',
  'Poste pourvu',
  'Hors sujet',
]);

export function createEmptyKnownIds(): KnownCloudIds {
  return {
    jobs: new Set(),
    targetCompanies: new Set(),
    calendarEvents: new Set(),
    todos: new Set(),
    memos: new Set(),
    plannerTasks: new Set(),
    studies: new Set(),
    dilatationRecords: new Set(),
    customApps: new Set(),
    hasSettings: false,
  };
}

export function createEmptySyncHashes(): SyncHashMap {
  return {
    jobs: new Map(),
    targetCompanies: new Map(),
    calendarEvents: new Map(),
    todos: new Map(),
    memos: new Map(),
    plannerTasks: new Map(),
    studies: new Map(),
    dilatationRecords: new Map(),
    customApps: new Map(),
    settingsHash: '',
  };
}

const utf8Encoder = new TextEncoder();

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : fallback;
  if (maxLen <= 0) return '';
  let out = s.length > maxLen ? s.slice(0, maxLen) : s;
  if (utf8Encoder.encode(out).length <= maxLen) {
    return out;
  }
  while (out.length > 0 && utf8Encoder.encode(out).length > maxLen) {
    out = out.slice(0, Math.max(0, out.length - Math.ceil((utf8Encoder.encode(out).length - maxLen) / 2)));
  }
  return out;
}

function clampStrList(val: unknown, maxCount: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const item of val) {
    if (out.length >= maxCount) break;
    if (typeof item === 'string') {
      out.push(clampStr(item, maxItemLen));
    }
  }
  return out;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function toFirestoreDocId(rawId: string, prefix = 'item'): string {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  if (cleaned.length >= 1) return cleaned;
  return `${prefix}_${Date.now()}`;
}

const VALID_INTERVIEW_MODES = new Set<JobInterviewMode>([
  'Visio',
  'Téléphone',
  'Présentiel',
  'À confirmer',
]);

const VALID_INTERVIEW_STATUSES = new Set<JobInterviewStatus>([
  'Planifié',
  'Effectué',
  'Attente retour',
  'Annulé',
]);

function sanitizeInterviewRounds(raw: unknown): JobInterviewRound[] {
  if (!Array.isArray(raw)) return [];
  const out: JobInterviewRound[] = [];
  for (let i = 0; i < raw.length && out.length < 10; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const id = clampStr(r.id, 80).trim() || `ent-${out.length + 1}`;
    const round = Math.round(clampNum(r.round, 1, 10, out.length + 1));
    const mode: JobInterviewMode = VALID_INTERVIEW_MODES.has(r.mode as JobInterviewMode)
      ? (r.mode as JobInterviewMode)
      : 'À confirmer';
    const status: JobInterviewStatus = VALID_INTERVIEW_STATUSES.has(
      r.status as JobInterviewStatus
    )
      ? (r.status as JobInterviewStatus)
      : 'Planifié';
    out.push({
      id,
      round,
      date: clampStr(r.date, 32),
      time: clampStr(r.time, 16),
      mode,
      locationOrLink: clampStr(r.locationOrLink, 1000),
      contacts: clampStr(r.contacts, 400),
      status,
      notes: clampStr(r.notes, 2000),
    });
  }
  return out;
}

const SYS_ENTRETIENS_MEMO_ID = 'sys_job_entretiens_v1';
const SYS_JOB_META_MEMO_ID = 'sys_job_meta_v1';

interface SysJobMetaEntry {
  relanceDetails?: string;
  canal?: string;
}

function serializeEntretiensMapSafely(
  map: Record<string, JobInterviewRound[]>,
  maxBytes = 7800
): string {
  const rawJson = JSON.stringify(map);
  if (utf8Encoder.encode(rawJson).length <= maxBytes) {
    return rawJson;
  }
  const compact: Record<string, JobInterviewRound[]> = {};
  for (const [jobId, rounds] of Object.entries(map)) {
    compact[jobId] = rounds.map((r) => ({
      ...r,
      locationOrLink: clampStr(r.locationOrLink, 180),
      contacts: clampStr(r.contacts, 100),
      notes: clampStr(r.notes, 180),
    }));
  }
  const compactJson = JSON.stringify(compact);
  if (utf8Encoder.encode(compactJson).length <= maxBytes) {
    return compactJson;
  }
  const minimal: Record<string, JobInterviewRound[]> = {};
  for (const [jobId, rounds] of Object.entries(map)) {
    const candidate = {
      ...minimal,
      [jobId]: rounds.map((r) => ({
        ...r,
        locationOrLink: clampStr(r.locationOrLink, 80),
        contacts: clampStr(r.contacts, 60),
        notes: '',
      })),
    };
    if (utf8Encoder.encode(JSON.stringify(candidate)).length > maxBytes) {
      break;
    }
    minimal[jobId] = candidate[jobId];
  }
  return JSON.stringify(minimal);
}

function serializeJobMetaMapSafely(
  map: Record<string, SysJobMetaEntry>,
  maxBytes = 7800
): string {
  const rawJson = JSON.stringify(map);
  if (utf8Encoder.encode(rawJson).length <= maxBytes) {
    return rawJson;
  }
  const compact: Record<string, SysJobMetaEntry> = {};
  for (const [jobId, meta] of Object.entries(map)) {
    const rd = meta.relanceDetails ? clampStr(meta.relanceDetails, 180) : undefined;
    const cn = meta.canal ? clampStr(meta.canal, 60) : undefined;
    if (!rd && !cn) continue;
    const entry: SysJobMetaEntry = {};
    if (rd) entry.relanceDetails = rd;
    if (cn) entry.canal = cn;
    const candidate = { ...compact, [jobId]: entry };
    if (utf8Encoder.encode(JSON.stringify(candidate)).length > maxBytes) {
      break;
    }
    compact[jobId] = candidate[jobId];
  }
  return JSON.stringify(compact);
}

function buildCloudMemosWithEntretiens(
  memos: QuickMemoNote[],
  jobOffers: JobApplicationRecord[]
): QuickMemoNote[] {
  const userMemos = memos.filter((m) => {
    const docId = toFirestoreDocId(m.id, 'memo');
    return docId !== SYS_ENTRETIENS_MEMO_ID && docId !== SYS_JOB_META_MEMO_ID;
  });
  const entretiensMap: Record<string, JobInterviewRound[]> = {};
  const jobMetaMap: Record<string, SysJobMetaEntry> = {};
  for (const job of jobOffers) {
    const docId = toFirestoreDocId(job.id, 'job');
    const cleanRounds = sanitizeInterviewRounds(job.entretiens);
    if (cleanRounds.length > 0) {
      entretiensMap[docId] = cleanRounds;
    }
    const relanceDetails = clampStr(job.relanceDetails, 400).trim();
    const canal = clampStr(job.canal, 60).trim();
    if (relanceDetails || canal) {
      const entry: SysJobMetaEntry = {};
      if (relanceDetails) entry.relanceDetails = relanceDetails;
      if (canal) entry.canal = canal;
      jobMetaMap[docId] = entry;
    }
  }
  const result = [...userMemos];
  if (Object.keys(entretiensMap).length > 0) {
    result.push({
      id: SYS_ENTRETIENS_MEMO_ID,
      title: '__sys_job_entretiens_v1__',
      content: serializeEntretiensMapSafely(entretiensMap),
      category: 'emploi',
      pinned: false,
      updatedAt: '2026-12-16T00:00:00.000Z',
    });
  }
  if (Object.keys(jobMetaMap).length > 0) {
    result.push({
      id: SYS_JOB_META_MEMO_ID,
      title: '__sys_job_meta_v1__',
      content: serializeJobMetaMapSafely(jobMetaMap),
      category: 'emploi',
      pinned: false,
      updatedAt: '2026-12-17T00:00:00.000Z',
    });
  }
  return result;
}

function sanitizeJobPayload(job: JobApplicationRecord, uid: string) {
  const docId = toFirestoreDocId(job.id, 'job');
  const statut: JobApplicationStatus = VALID_JOB_STATUSES.has(job.statut)
    ? job.statut
    : 'À analyser';
  const source =
    job.source === 'excel_initial' ||
    job.source === 'classement_maj' ||
    job.source === 'ia_url' ||
    job.source === 'manuel'
      ? job.source
      : 'manuel';

  const b = job.breakdown || {
    methodesIndus: 5,
    caoErpStd: 5,
    managementTerrain: 5,
    supplyChainAchats: 5,
    proximiteProfil: 5,
  };

  const entretiens = sanitizeInterviewRounds(job.entretiens);
  const basePayload = {
    id: docId,
    ownerId: uid,
    excelOrder: clampNum(job.excelOrder, 0, 100000, 1),
    scoreSur10: clampNum(job.scoreSur10, 0, 10, 5),
    compatibilitePct: clampNum(job.compatibilitePct, 0, 100, 50),
    dateAjout: clampStr(job.dateAjout, 32),
    dateParution: clampStr(job.dateParution, 32),
    dateRappelStandby: clampStr(job.dateRappelStandby, 32),
    entreprise: clampStr(job.entreprise, 200).trim() || 'Entreprise à préciser',
    adresse: clampStr(job.adresse, 300),
    descriptionRapide: clampStr(job.descriptionRapide, 2000),
    distanceTemps: clampStr(job.distanceTemps, 120),
    poste: clampStr(job.poste, 250).trim() || 'Poste à préciser',
    descriptionPoste: clampStr(job.descriptionPoste, 12000),
    tailleEntreprise: clampStr(job.tailleEntreprise, 200),
    profilRequis: clampStr(job.profilRequis, 4000),
    deplacements: clampStr(job.deplacements, 300),
    autreInfo: clampStr(job.autreInfo, 3000),
    refAnnonce: clampStr(job.refAnnonce, 160),
    lienAnnonce: clampStr(job.lienAnnonce, 2500),
    contrat: clampStr(job.contrat, 100),
    salaire: clampStr(job.salaire, 150),
    experienceRequise: clampStr(job.experienceRequise, 200),
    contact: clampStr(job.contact, 400),
    dateEnvoi: clampStr(job.dateEnvoi, 32),
    dateRelance: clampStr(job.dateRelance, 32),
    dateEntretien: clampStr(job.dateEntretien, 32),
    dateRemerciement: clampStr(job.dateRemerciement, 32),
    prochaineEtapeDate: clampStr(job.prochaineEtapeDate, 32),
    prochaineEtapeLabel: clampStr(job.prochaineEtapeLabel, 300),
    notes: clampStr(job.notes, 6000),
    statut,
    breakdown: {
      methodesIndus: clampNum(b.methodesIndus, 0, 10, 5),
      caoErpStd: clampNum(b.caoErpStd, 0, 10, 5),
      managementTerrain: clampNum(b.managementTerrain, 0, 10, 5),
      supplyChainAchats: clampNum(b.supplyChainAchats, 0, 10, 5),
      proximiteProfil: clampNum(b.proximiteProfil, 0, 10, 5),
    },
    matchingSkills: clampStrList(job.matchingSkills, 40, 250),
    matchedSituationIds: clampStrList(job.matchedSituationIds, 30, 80),
    gaps: clampStrList(job.gaps, 40, 250),
    pitchConseille: clampStr(job.pitchConseille, 3000),
    source,
  };
  return entretiens.length > 0 ? { ...basePayload, entretiens } : basePayload;
}

function sanitizeCompanyPayload(c: TargetCompanyWatch, uid: string) {
  const docId = toFirestoreDocId(c.id, 'comp');
  return {
    id: docId,
    ownerId: uid,
    name: clampStr(c.name, 200).trim() || 'Entreprise',
    sector: clampStr(c.sector, 300),
    locations: clampStr(c.locations, 400),
    careerUrl: clampStr(c.careerUrl, 2000),
    lastCheckedDate: clampStr(c.lastCheckedDate, 32),
    checkFrequencyDays: clampNum(c.checkFrequencyDays, 1, 365, 14),
    whyGoodFit: clampStr(c.whyGoodFit, 2000),
    notes: clampStr(c.notes, 2000),
    favorite: Boolean(c.favorite),
  };
}

function sanitizeCalendarPayload(ev: CalendarEventItem, uid: string) {
  const docId = toFirestoreDocId(ev.id, 'cal');
  const category =
    ev.category === 'emploi' ||
    ev.category === 'jardin' ||
    ev.category === 'ingenierie' ||
    ev.category === 'perso_vae'
      ? ev.category
      : 'perso_vae';
  const priority =
    ev.priority === 'high' || ev.priority === 'low' || ev.priority === 'normal'
      ? ev.priority
      : 'normal';

  return {
    id: docId,
    ownerId: uid,
    title: clampStr(ev.title, 300).trim() || 'Événement',
    date: clampStr(ev.date, 32) || new Date().toISOString().slice(0, 10),
    time: clampStr(ev.time, 16),
    category,
    done: Boolean(ev.done),
    description: clampStr(ev.description, 3000),
    sourceUrl: clampStr(ev.sourceUrl, 2000),
    linkedJobId: clampStr(ev.linkedJobId, 128),
    linkedTaskId: clampStr(ev.linkedTaskId, 128),
    isSystemSynced: Boolean(ev.isSystemSynced),
    priority,
  };
}

function sanitizeTodoPayload(todo: TodoNoteItem, uid: string) {
  const docId = toFirestoreDocId(todo.id, 'todo');
  const category =
    todo.category === 'emploi' ||
    todo.category === 'jardin' ||
    todo.category === 'ingenierie' ||
    todo.category === 'perso_vae'
      ? todo.category
      : 'emploi';
  const priority =
    todo.priority === 'high' || todo.priority === 'low' || todo.priority === 'normal'
      ? todo.priority
      : 'normal';

  return {
    id: docId,
    ownerId: uid,
    title: clampStr(todo.title, 300).trim() || 'Tâche',
    category,
    priority,
    dueDate: clampStr(todo.dueDate, 32),
    done: Boolean(todo.done),
    notes: clampStr(todo.notes, 2000),
    todoCreatedAt: clampStr(todo.createdAt, 64),
  };
}

function sanitizeMemoPayload(memo: QuickMemoNote, uid: string) {
  const docId = toFirestoreDocId(memo.id, 'memo');
  const category =
    memo.category === 'emploi' ||
    memo.category === 'jardin' ||
    memo.category === 'ingenierie' ||
    memo.category === 'perso_vae'
      ? memo.category
      : 'emploi';

  return {
    id: docId,
    ownerId: uid,
    title: clampStr(memo.title, 250).trim() || 'Mémo',
    content: clampStr(memo.content, 8000),
    category,
    pinned: Boolean(memo.pinned),
    memoUpdatedAt: clampStr(memo.updatedAt, 64),
  };
}

function sanitizePlannerTaskPayload(task: PlannerTask, uid: string) {
  const docId = toFirestoreDocId(task.id, 'task');
  const phase =
    task.phase === 'Dimensionnement' ||
    task.phase === 'Thermique' ||
    task.phase === 'CAO 3D' ||
    task.phase === 'Devis Client'
      ? task.phase
      : 'Dimensionnement';
  const status =
    task.status === 'todo' ||
    task.status === 'in_progress' ||
    task.status === 'cad_review' ||
    task.status === 'done'
      ? task.status
      : 'todo';
  const priority =
    task.priority === 'high' || task.priority === 'low' || task.priority === 'normal'
      ? task.priority
      : 'normal';

  return {
    id: docId,
    ownerId: uid,
    title: clampStr(task.title, 300).trim() || 'Tâche ingénierie',
    clientOrProject: clampStr(task.clientOrProject, 200),
    phase,
    status,
    priority,
    dueDate: clampStr(task.dueDate, 32),
    estimatedHours: clampNum(task.estimatedHours, 0, 10000, 1),
    linkedStudyId: clampStr(task.linkedStudyId, 128),
    notes: clampStr(task.notes, 3000),
    taskCreatedAt: clampStr(task.createdAt, 64),
  };
}

function sanitizeStudyPayload(study: SavedProductStudy, uid: string) {
  const docId = toFirestoreDocId(study.id, 'study');
  return {
    id: docId,
    ownerId: uid,
    projectName: clampStr(study.projectName, 200).trim() || 'Étude produit',
    material: clampStr(study.material, 120).trim() || 'PP',
    tipFamily: study.tipFamily === 'TECHTIP' ? 'TECHTIP' : 'EASYTIP',
    viscosity: study.viscosity === 'HIGH' ? 'HIGH' : 'LOW',
    mode: study.mode === 'unit' ? 'unit' : 'total',
    totalVolume: clampNum(study.totalVolume ?? 0, 0, 1000000, 0),
    nozzleCount: clampNum(study.nozzleCount, 1, 512, 1),
    unitVolume: clampNum(study.unitVolume, 0, 1000000, 0),
    energyKey: clampStr(study.energyKey, 32) || 'no_energy',
    regulationKey: clampStr(study.regulationKey, 32) || 'monozone',
    nozzleLetter: clampStr(study.nozzleLetter, 8) || 'A',
    nozzleClass: clampStr(study.nozzleClass, 8) || '1',
    selectedRangeId: clampStr(study.selectedRangeId, 128) || 'default',
    selectedOptions: clampStrList(study.selectedOptions, 30, 80),
    studyCreatedAt: clampStr(study.createdAt, 64),
  };
}

function sanitizeDilatationPayload(rec: SavedDilatationRecord, uid: string) {
  const docId = toFirestoreDocId(rec.id, 'dil');
  return {
    id: docId,
    ownerId: uid,
    label: clampStr(rec.label, 200).trim() || 'Calcul dilatation',
    metalId: clampStr(rec.metalId, 80) || '1.2344',
    metalName: clampStr(rec.metalName, 120) || 'Acier 1.2344',
    alpha: clampNum(rec.alpha, -1, 1, 0.0000115),
    lengthMm: clampNum(rec.lengthMm, -1000000, 1000000, 100),
    tempInitialC: clampNum(rec.tempInitialC, -273, 3000, 20),
    tempFinalC: clampNum(rec.tempFinalC, -273, 3000, 260),
    deltaLCm: clampNum(rec.deltaLCm, -100000, 100000, 0),
    deltaLMm: clampNum(rec.deltaLMm, -100000, 100000, 0),
    finalLengthMm: clampNum(rec.finalLengthMm, -1000000, 1000000, 100),
    geometryType: clampStr(rec.geometryType, 32) || 'length',
    clearanceFinalMm: clampNum(rec.clearanceFinalMm ?? 0, -10000, 10000, 0),
    recordCreatedAt: clampStr(rec.createdAt, 64),
  };
}

function stripUndefinedDeep<T>(val: T): T {
  if (val === undefined || val === null) return val;
  if (Array.isArray(val)) {
    return val
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function sanitizeCustomAppPayload(app: LauncherAppItem, uid: string) {
  const docId = toFirestoreDocId(app.id, 'app');
  const cfg = app.formulaConfig ?? {
    variables: [],
    expression: '0',
    resultLabel: 'Résultat',
    resultUnit: '',
    precision: 2,
    notes: '',
  };
  const safeVars = Array.isArray(cfg.variables)
    ? stripUndefinedDeep(cfg.variables.slice(0, 20))
    : [];
  return {
    id: docId,
    ownerId: uid,
    title: clampStr(app.title, 150).trim() || 'Module',
    subtitle: clampStr(app.subtitle, 250),
    description: clampStr(app.description, 2000),
    category: clampStr(app.category, 50) || 'Mes ajouts',
    icon: clampStr(app.icon, 40) || 'calculator',
    accentColor: clampStr(app.accentColor, 32) || '#0369A1',
    isBuiltin: false as const,
    pinned: Boolean(app.pinned),
    kind: app.kind === 'link' ? ('link' as const) : ('formula' as const),
    externalUrl: clampStr(app.externalUrl, 2000),
    openInEmbed: Boolean(app.openInEmbed),
    formulaConfig: {
      variables: safeVars,
      expression: clampStr(cfg.expression, 500),
      resultLabel: clampStr(cfg.resultLabel, 120),
      resultUnit: clampStr(cfg.resultUnit, 40),
      precision: clampNum(cfg.precision, 0, 10, 2),
      notes: clampStr(cfg.notes, 1000),
    },
    appCreatedAt: clampStr(app.createdAt, 64),
  };
}

function sanitizeSettingsPayload(snapshot: WorkspaceSnapshot, uid: string) {
  const pinnedAppIds = clampStrList(
    snapshot.apps.filter((a) => a.pinned).map((a) => a.id),
    60,
    128
  );
  const ops = snapshot.opsState || DEFAULT_OPERATIONS_STATE;
  const i40 = snapshot.industry40State || DEFAULT_INDUSTRY40_STATE;

  return {
    ownerId: uid,
    pinnedAppIds,
    opsState: {
      columns: stripUndefinedDeep(Array.isArray(ops.columns) ? ops.columns.slice(0, 30) : []),
      projects: stripUndefinedDeep(Array.isArray(ops.projects) ? ops.projects.slice(0, 100) : []),
      parts: stripUndefinedDeep(Array.isArray(ops.parts) ? ops.parts.slice(0, 150) : []),
      stock: stripUndefinedDeep(Array.isArray(ops.stock) ? ops.stock.slice(0, 150) : []),
      shipments: stripUndefinedDeep(Array.isArray(ops.shipments) ? ops.shipments.slice(0, 100) : []),
      kpis: stripUndefinedDeep(Array.isArray(ops.kpis) ? ops.kpis.slice(0, 50) : []),
    },
    industry40State: {
      machines: stripUndefinedDeep(Array.isArray(i40.machines) ? i40.machines.slice(0, 40) : []),
      alerts: stripUndefinedDeep(Array.isArray(i40.alerts) ? i40.alerts.slice(0, 40) : []),
      liveEnabled: Boolean(i40.liveEnabled),
      pollIntervalSec: clampNum(i40.pollIntervalSec, 1, 300, 3),
    },
  };
}

function computeSettingsSyncHash(snapshot: WorkspaceSnapshot): string {
  const pinnedIds = Array.from(
    new Set(snapshot.apps.filter((a) => a.pinned).map((a) => a.id))
  ).sort();
  const i40Structure = {
    liveEnabled: snapshot.industry40State.liveEnabled,
    pollIntervalSec: snapshot.industry40State.pollIntervalSec,
    machines: snapshot.industry40State.machines.map((m) => ({
      id: m.id,
      code: m.code,
      name: m.name,
      zone: m.zone,
      status: m.status,
      sensors: m.sensors.map((s) => `${s.id}:${s.label}:${s.minLimit}:${s.maxLimit}`),
    })),
    alertsCount: snapshot.industry40State.alerts.filter((a) => !a.acknowledged).length,
  };
  return JSON.stringify({
    pinnedIds,
    opsState: snapshot.opsState,
    i40Structure,
  });
}

function stripCloudFields<T extends Record<string, unknown>>(
  raw: T
): Omit<T, 'ownerId' | 'createdAt' | 'updatedAt'> {
  const copy = { ...raw };
  delete copy.ownerId;
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy;
}

export async function ensureCloudUserProfile(uid: string, displayName: string): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const safeName = clampStr(displayName, 120).trim() || 'Utilisateur';
  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid,
        displayName: safeName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }
}

async function listUserSubcollection(uid: string, subName: string) {
  const colPath = `users/${uid}/${subName}`;
  try {
    const q = query(collection(db, 'users', uid, subName), where('ownerId', '==', uid), limit(250));
    return await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

interface BatchWriteOp {
  ref: ReturnType<typeof doc>;
  kind: 'create' | 'update' | 'delete';
  data?: Record<string, unknown>;
  onSuccess?: () => void;
}

function buildUpdatePayload(data: Record<string, unknown>): Record<string, unknown> {
  const updateData = { ...data };
  delete updateData.id;
  delete updateData.ownerId;
  delete updateData.createdAt;
  return updateData;
}

type OpResult =
  | { ok: true; op: BatchWriteOp }
  | { ok: false; error: unknown; opType: OperationType; path: string };

function isFirestoreTimestampLike(val: unknown): boolean {
  if (val instanceof Timestamp) return true;
  return (
    typeof val === 'object' &&
    val !== null &&
    'seconds' in val &&
    typeof (val as { seconds?: unknown }).seconds === 'number' &&
    typeof (val as { toDate?: unknown }).toDate === 'function'
  );
}

async function healExistingSubdoc(
  ref: ReturnType<typeof doc>,
  payload: Record<string, unknown>,
  existingData: Record<string, unknown>,
  preferSetDoc = false
): Promise<void> {
  const hasValidCreatedAt = isFirestoreTimestampLike(existingData.createdAt);
  const hasMatchingIdentity =
    (!('id' in payload) || existingData.id === payload.id) &&
    existingData.ownerId === payload.ownerId;
  const hasOnlyKnownKeys = Object.keys(existingData).every(
    (k) => k === 'createdAt' || k === 'updatedAt' || k in payload
  );

  if (!preferSetDoc && hasValidCreatedAt && hasMatchingIdentity && hasOnlyKnownKeys) {
    const updateData = buildUpdatePayload(payload);
    await updateDoc(ref, {
      ...updateData,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  await setDoc(ref, {
    ...payload,
    createdAt: hasValidCreatedAt ? existingData.createdAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

function diagnoseJobRuleViolation(
  payload: Record<string, unknown>,
  docId: string,
  existingData: Record<string, unknown>
): string[] {
  const issues: string[] = [];
  if (payload.id !== docId) issues.push(`payloadId!=${docId}`);
  if (existingData.id !== docId) issues.push(`existId=${String(existingData.id)}!=${docId}`);
  if (existingData.ownerId !== payload.ownerId) issues.push('ownerMismatch');
  if (!isFirestoreTimestampLike(existingData.createdAt)) issues.push('existCreatedAtNotTs');

  const checkStr = (k: string, minLen: number, maxLen: number) => {
    const v = payload[k];
    if (typeof v !== 'string') issues.push(`${k}:notStr`);
    else if (v.length < minLen || v.length > maxLen) issues.push(`${k}:len(${v.length})`);
  };
  const checkNum = (k: string, minVal: number, maxVal: number) => {
    const v = payload[k];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < minVal || v > maxVal) {
      issues.push(`${k}:num(${String(v)})`);
    }
  };

  checkNum('excelOrder', 0, 100000);
  checkNum('scoreSur10', 0, 10);
  checkNum('compatibilitePct', 0, 100);
  checkStr('entreprise', 1, 200);
  checkStr('poste', 1, 250);
  checkStr('statut', 1, 40);
  checkStr('lienAnnonce', 0, 2500);
  checkStr('notes', 0, 6000);

  const validSources = ['excel_initial', 'classement_maj', 'ia_url', 'manuel'];
  if (!validSources.includes(String(payload.source))) {
    issues.push(`source:${String(payload.source)}`);
  }

  const b = payload.breakdown as Record<string, unknown> | undefined;
  if (!b || typeof b !== 'object') {
    issues.push('breakdown:notObj');
  } else {
    for (const bk of [
      'methodesIndus',
      'caoErpStd',
      'managementTerrain',
      'supplyChainAchats',
      'proximiteProfil',
    ]) {
      const bv = b[bk];
      if (typeof bv !== 'number' || !Number.isFinite(bv) || bv < 0 || bv > 10) {
        issues.push(`breakdown.${bk}:${String(bv)}`);
      }
    }
  }

  if ('entretiens' in payload) {
    const arr = payload.entretiens;
    if (!Array.isArray(arr) || arr.length > 10) {
      issues.push('entretiens:list');
    } else if (arr.length > 0) {
      const r0 = arr[0] as Record<string, unknown>;
      if (!r0 || typeof r0 !== 'object') {
        issues.push('entretiens[0]:notObj');
      } else {
        if (typeof r0.id !== 'string' || r0.id.length < 1 || r0.id.length > 80) {
          issues.push('ent[0].id');
        }
        if (typeof r0.round !== 'number' || r0.round < 1 || r0.round > 10) {
          issues.push('ent[0].round');
        }
        if (typeof r0.mode !== 'string' || r0.mode.length < 1 || r0.mode.length > 32) {
          issues.push('ent[0].mode');
        }
        if (typeof r0.status !== 'string' || r0.status.length < 1 || r0.status.length > 32) {
          issues.push('ent[0].status');
        }
      }
    }
  }

  return issues;
}

async function tryJobWriteWithoutEntretiens(
  op: BatchWriteOp,
  existingData?: Record<string, unknown>
): Promise<boolean> {
  if (!op.data || !op.ref.path.includes('/jobs/') || !('entretiens' in op.data)) {
    return false;
  }
  const strippedPayload = { ...op.data };
  delete strippedPayload.entretiens;
  try {
    if (existingData) {
      try {
        await healExistingSubdoc(op.ref, strippedPayload, existingData, false);
      } catch {
        await healExistingSubdoc(op.ref, strippedPayload, existingData, true);
      }
    } else {
      await setDoc(op.ref, {
        ...strippedPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch {
    return false;
  }
}

async function executeSingleOp(op: BatchWriteOp): Promise<OpResult> {
  if (op.kind === 'delete') {
    try {
      await deleteDoc(op.ref);
      return { ok: true, op };
    } catch (error) {
      return { ok: false, error, opType: OperationType.DELETE, path: op.ref.path };
    }
  }
  if (op.kind === 'update' && op.data) {
    const updateData = buildUpdatePayload(op.data);
    try {
      await updateDoc(op.ref, {
        ...updateData,
        updatedAt: serverTimestamp(),
      });
      return { ok: true, op };
    } catch (error) {
      try {
        const existingSnap = await getDoc(op.ref);
        if (!existingSnap.exists()) {
          if (await tryJobWriteWithoutEntretiens(op)) {
            return { ok: true, op };
          }
          await setDoc(op.ref, {
            ...op.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return { ok: true, op };
        }
        const existingData = (existingSnap.data() ?? {}) as Record<string, unknown>;
        try {
          await healExistingSubdoc(op.ref, op.data, existingData, true);
          return { ok: true, op };
        } catch (healErr) {
          if (await tryJobWriteWithoutEntretiens(op, existingData)) {
            return { ok: true, op };
          }
          const firstMsg = error instanceof Error ? error.message : String(error);
          const baseMsg = healErr instanceof Error ? healErr.message : String(healErr);
          const payloadKeys = Object.keys(op.data);
          const existingKeys = Object.keys(existingData);
          const missingInExisting = payloadKeys.filter((k) => !(k in existingData));
          const extraInExisting = existingKeys.filter(
            (k) => k !== 'createdAt' && k !== 'updatedAt' && !(k in op.data!)
          );
          const violations = op.ref.path.includes('/jobs/')
            ? diagnoseJobRuleViolation(op.data, op.ref.id, existingData)
            : [];
          const diag = `[keys=${existingKeys.length}->${payloadKeys.length + 2}, ts=${isFirestoreTimestampLike(existingData.createdAt)}, docOk=${op.data.id === op.ref.id}, idOk=${existingData.id === op.data.id}, ownerOk=${existingData.ownerId === op.data.ownerId}, miss=${missingInExisting.join(',') || '-'}, extra=${extraInExisting.join(',') || '-'}, viol=${violations.join('|') || 'none'}, err1=${firstMsg}]`;
          return {
            ok: false,
            error: new Error(`${baseMsg} ${diag}`),
            opType: OperationType.UPDATE,
            path: op.ref.path,
          };
        }
      } catch (fallbackErr) {
        return {
          ok: false,
          error: fallbackErr ?? error,
          opType: OperationType.UPDATE,
          path: op.ref.path,
        };
      }
    }
  }
  if (op.kind === 'create' && op.data) {
    try {
      await setDoc(op.ref, {
        ...op.data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ok: true, op };
    } catch (error) {
      try {
        const existingSnap = await getDoc(op.ref);
        if (existingSnap.exists()) {
          const existingData = (existingSnap.data() ?? {}) as Record<string, unknown>;
          try {
            await healExistingSubdoc(op.ref, op.data, existingData);
            return { ok: true, op };
          } catch {
            if (await tryJobWriteWithoutEntretiens(op, existingData)) {
              return { ok: true, op };
            }
          }
        } else if (await tryJobWriteWithoutEntretiens(op)) {
          return { ok: true, op };
        }
      } catch (fallbackErr) {
        return {
          ok: false,
          error: fallbackErr,
          opType: OperationType.UPDATE,
          path: op.ref.path,
        };
      }
      return { ok: false, error, opType: OperationType.CREATE, path: op.ref.path };
    }
  }
  return { ok: true, op };
}

async function commitChunkedOps(ops: BatchWriteOp[], _pathLabel: string): Promise<void> {
  if (ops.length === 0) return;

  // Exécute la première écriture seule pour valider les règles sans spamer la console en parallèle.
  const firstRes = await executeSingleOp(ops[0]);
  if (firstRes.ok === true) {
    firstRes.op.onSuccess?.();
  } else {
    handleFirestoreError(firstRes.error, firstRes.opType, firstRes.path);
  }

  const CONCURRENCY = 6;
  for (let i = 1; i < ops.length; i += CONCURRENCY) {
    const chunk = ops.slice(i, i + CONCURRENCY);
    const results = await Promise.all(chunk.map((op) => executeSingleOp(op)));
    let firstFailure: Extract<OpResult, { ok: false }> | null = null;
    for (const res of results) {
      if (res.ok === true) {
        res.op.onSuccess?.();
      } else if (!firstFailure) {
        firstFailure = res;
      }
    }
    if (firstFailure) {
      handleFirestoreError(firstFailure.error, firstFailure.opType, firstFailure.path);
    }
  }
}

export async function uploadFullWorkspaceToCloud(
  uid: string,
  displayName: string,
  snapshot: WorkspaceSnapshot,
  knownIds: KnownCloudIds,
  hashes: SyncHashMap
): Promise<void> {
  await ensureCloudUserProfile(uid, displayName);
  const ops: BatchWriteOp[] = [];

  const settingsPayload = sanitizeSettingsPayload(snapshot, uid);
  const nextSettingsHash = computeSettingsSyncHash(snapshot);
  ops.push({
    ref: doc(db, 'users', uid, 'settings', 'workspace'),
    kind: knownIds.hasSettings ? 'update' : 'create',
    data: settingsPayload,
    onSuccess: () => {
      knownIds.hasSettings = true;
      hashes.settingsHash = nextSettingsHash;
    },
  });

  const queueCollection = <T extends { id: string }>(
    items: T[],
    subName: string,
    knownSet: Set<string>,
    hashMap: Map<string, string>,
    sanitizer: (item: T, ownerUid: string) => Record<string, unknown> & { id: string }
  ) => {
    const deduped = new Map<string, { payload: Record<string, unknown> & { id: string }; sig: string }>();
    for (const item of items) {
      const payload = sanitizer(item, uid);
      if (!deduped.has(payload.id)) {
        deduped.set(payload.id, { payload, sig: JSON.stringify(payload) });
      }
    }

    const nextIds = new Set<string>();
    for (const [docId, { payload, sig }] of deduped.entries()) {
      nextIds.add(docId);
      const isExisting = knownSet.has(docId);
      ops.push({
        ref: doc(db, 'users', uid, subName, docId),
        kind: isExisting ? 'update' : 'create',
        data: payload,
        onSuccess: () => {
          knownSet.add(docId);
          hashMap.set(docId, sig);
        },
      });
    }
    for (const oldId of Array.from(knownSet)) {
      if (!nextIds.has(oldId)) {
        ops.push({
          ref: doc(db, 'users', uid, subName, oldId),
          kind: 'delete',
          onSuccess: () => {
            knownSet.delete(oldId);
            hashMap.delete(oldId);
          },
        });
      }
    }
  };

  queueCollection(snapshot.jobOffers, 'jobs', knownIds.jobs, hashes.jobs, sanitizeJobPayload);
  queueCollection(
    snapshot.targetCompanies,
    'targetCompanies',
    knownIds.targetCompanies,
    hashes.targetCompanies,
    sanitizeCompanyPayload
  );
  queueCollection(
    snapshot.calendarEvents,
    'calendarEvents',
    knownIds.calendarEvents,
    hashes.calendarEvents,
    sanitizeCalendarPayload
  );
  queueCollection(snapshot.todos, 'todos', knownIds.todos, hashes.todos, sanitizeTodoPayload);
  queueCollection(
    buildCloudMemosWithEntretiens(snapshot.memos, snapshot.jobOffers),
    'memos',
    knownIds.memos,
    hashes.memos,
    sanitizeMemoPayload
  );
  queueCollection(
    snapshot.tasks,
    'plannerTasks',
    knownIds.plannerTasks,
    hashes.plannerTasks,
    sanitizePlannerTaskPayload
  );
  queueCollection(snapshot.studies, 'studies', knownIds.studies, hashes.studies, sanitizeStudyPayload);
  queueCollection(
    snapshot.dilatationRecords,
    'dilatationRecords',
    knownIds.dilatationRecords,
    hashes.dilatationRecords,
    sanitizeDilatationPayload
  );
  const customApps = snapshot.apps.filter((a) => !a.isBuiltin);
  queueCollection(
    customApps,
    'customApps',
    knownIds.customApps,
    hashes.customApps,
    sanitizeCustomAppPayload
  );

  await commitChunkedOps(ops, `users/${uid}`);
}

export async function pushLocalWorkspaceToCloud(
  uid: string,
  displayName: string,
  snapshot: WorkspaceSnapshot,
  knownIds: KnownCloudIds,
  hashes: SyncHashMap
): Promise<void> {
  await ensureCloudUserProfile(uid, displayName);

  const settingsPath = `users/${uid}/settings/workspace`;
  let settingsSnap;
  try {
    settingsSnap = await getDoc(doc(db, 'users', uid, 'settings', 'workspace'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }

  const [
    jobsSnap,
    compSnap,
    calSnap,
    todosSnap,
    memosSnap,
    tasksSnap,
    studiesSnap,
    dilSnap,
    appsSnap,
  ] = await Promise.all([
    listUserSubcollection(uid, 'jobs'),
    listUserSubcollection(uid, 'targetCompanies'),
    listUserSubcollection(uid, 'calendarEvents'),
    listUserSubcollection(uid, 'todos'),
    listUserSubcollection(uid, 'memos'),
    listUserSubcollection(uid, 'plannerTasks'),
    listUserSubcollection(uid, 'studies'),
    listUserSubcollection(uid, 'dilatationRecords'),
    listUserSubcollection(uid, 'customApps'),
  ]);

  knownIds.hasSettings = settingsSnap.exists();
  knownIds.jobs = new Set(jobsSnap.docs.map((d) => d.id));
  knownIds.targetCompanies = new Set(compSnap.docs.map((d) => d.id));
  knownIds.calendarEvents = new Set(calSnap.docs.map((d) => d.id));
  knownIds.todos = new Set(todosSnap.docs.map((d) => d.id));
  knownIds.memos = new Set(memosSnap.docs.map((d) => d.id));
  knownIds.plannerTasks = new Set(tasksSnap.docs.map((d) => d.id));
  knownIds.studies = new Set(studiesSnap.docs.map((d) => d.id));
  knownIds.dilatationRecords = new Set(dilSnap.docs.map((d) => d.id));
  knownIds.customApps = new Set(appsSnap.docs.map((d) => d.id));

  await uploadFullWorkspaceToCloud(uid, displayName, snapshot, knownIds, hashes);
  try {
    localStorage.setItem(`hotrunner_cloud_v14_merged_${uid}`, '1');
  } catch {
    // ignore
  }
}

export async function syncWorkspaceDiffToCloud(
  uid: string,
  snapshot: WorkspaceSnapshot,
  knownIds: KnownCloudIds,
  hashes: SyncHashMap
): Promise<number> {
  const ops: BatchWriteOp[] = [];

  const diffCollection = <T extends { id: string }>(
    items: T[],
    subName: string,
    knownSet: Set<string>,
    hashMap: Map<string, string>,
    sanitizer: (item: T, ownerUid: string) => Record<string, unknown> & { id: string }
  ) => {
    const deduped = new Map<string, { payload: Record<string, unknown> & { id: string }; sig: string }>();
    for (const item of items) {
      const payload = sanitizer(item, uid);
      if (!deduped.has(payload.id)) {
        deduped.set(payload.id, { payload, sig: JSON.stringify(payload) });
      }
    }

    const nextIds = new Set<string>();
    for (const [docId, { payload, sig }] of deduped.entries()) {
      nextIds.add(docId);
      if (hashMap.get(docId) !== sig) {
        const isExisting = knownSet.has(docId);
        ops.push({
          ref: doc(db, 'users', uid, subName, docId),
          kind: isExisting ? 'update' : 'create',
          data: payload,
          onSuccess: () => {
            knownSet.add(docId);
            hashMap.set(docId, sig);
          },
        });
      }
    }
    for (const oldId of Array.from(knownSet)) {
      if (!nextIds.has(oldId)) {
        ops.push({
          ref: doc(db, 'users', uid, subName, oldId),
          kind: 'delete',
          onSuccess: () => {
            knownSet.delete(oldId);
            hashMap.delete(oldId);
          },
        });
      }
    }
  };

  diffCollection(snapshot.jobOffers, 'jobs', knownIds.jobs, hashes.jobs, sanitizeJobPayload);
  diffCollection(
    snapshot.targetCompanies,
    'targetCompanies',
    knownIds.targetCompanies,
    hashes.targetCompanies,
    sanitizeCompanyPayload
  );
  diffCollection(
    snapshot.calendarEvents,
    'calendarEvents',
    knownIds.calendarEvents,
    hashes.calendarEvents,
    sanitizeCalendarPayload
  );
  diffCollection(snapshot.todos, 'todos', knownIds.todos, hashes.todos, sanitizeTodoPayload);
  diffCollection(
    buildCloudMemosWithEntretiens(snapshot.memos, snapshot.jobOffers),
    'memos',
    knownIds.memos,
    hashes.memos,
    sanitizeMemoPayload
  );
  diffCollection(
    snapshot.tasks,
    'plannerTasks',
    knownIds.plannerTasks,
    hashes.plannerTasks,
    sanitizePlannerTaskPayload
  );
  diffCollection(snapshot.studies, 'studies', knownIds.studies, hashes.studies, sanitizeStudyPayload);
  diffCollection(
    snapshot.dilatationRecords,
    'dilatationRecords',
    knownIds.dilatationRecords,
    hashes.dilatationRecords,
    sanitizeDilatationPayload
  );
  const customApps = snapshot.apps.filter((a) => !a.isBuiltin);
  diffCollection(
    customApps,
    'customApps',
    knownIds.customApps,
    hashes.customApps,
    sanitizeCustomAppPayload
  );

  const nextSettingsHash = computeSettingsSyncHash(snapshot);
  if (nextSettingsHash !== hashes.settingsHash) {
    const settingsPayload = sanitizeSettingsPayload(snapshot, uid);
    ops.push({
      ref: doc(db, 'users', uid, 'settings', 'workspace'),
      kind: knownIds.hasSettings ? 'update' : 'create',
      data: settingsPayload,
      onSuccess: () => {
        knownIds.hasSettings = true;
        hashes.settingsHash = nextSettingsHash;
      },
    });
  }

  if (ops.length === 0) return 0;
  await commitChunkedOps(ops, `users/${uid}`);
  return ops.length;
}

export async function loadOrSeedCloudWorkspace(
  uid: string,
  displayName: string,
  localSnapshot: WorkspaceSnapshot
): Promise<{
  source: 'loaded_from_cloud' | 'seeded_from_local';
  snapshot: WorkspaceSnapshot;
  knownIds: KnownCloudIds;
  hashes: SyncHashMap;
  pendingV14MergeKey?: string;
}> {
  await ensureCloudUserProfile(uid, displayName);

  const settingsPath = `users/${uid}/settings/workspace`;
  let settingsSnap;
  try {
    settingsSnap = await getDoc(doc(db, 'users', uid, 'settings', 'workspace'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }

  const [
    jobsSnap,
    compSnap,
    calSnap,
    todosSnap,
    memosSnap,
    tasksSnap,
    studiesSnap,
    dilSnap,
    appsSnap,
  ] = await Promise.all([
    listUserSubcollection(uid, 'jobs'),
    listUserSubcollection(uid, 'targetCompanies'),
    listUserSubcollection(uid, 'calendarEvents'),
    listUserSubcollection(uid, 'todos'),
    listUserSubcollection(uid, 'memos'),
    listUserSubcollection(uid, 'plannerTasks'),
    listUserSubcollection(uid, 'studies'),
    listUserSubcollection(uid, 'dilatationRecords'),
    listUserSubcollection(uid, 'customApps'),
  ]);

  const knownIds = createEmptyKnownIds();
  const hashes = createEmptySyncHashes();

  const hasCloudData =
    settingsSnap.exists() ||
    !jobsSnap.empty ||
    !compSnap.empty ||
    !calSnap.empty ||
    !todosSnap.empty ||
    !memosSnap.empty ||
    !tasksSnap.empty ||
    !studiesSnap.empty ||
    !dilSnap.empty ||
    !appsSnap.empty;

  if (!hasCloudData) {
    await uploadFullWorkspaceToCloud(uid, displayName, localSnapshot, knownIds, hashes);
    try {
      localStorage.setItem(`hotrunner_cloud_v14_merged_${uid}`, '1');
    } catch {
      // ignore
    }
    return {
      source: 'seeded_from_local',
      snapshot: localSnapshot,
      knownIds,
      hashes,
    };
  }

  const sysEntretiensMap: Record<string, JobInterviewRound[]> = {};
  const sysJobMetaMap: Record<string, SysJobMetaEntry> = {};
  const loadedMemos: QuickMemoNote[] = [];
  for (const d of memosSnap.docs) {
    const raw = d.data();
    knownIds.memos.add(d.id);
    const base = stripCloudFields(raw);
    const clean: QuickMemoNote = {
      ...(base as unknown as QuickMemoNote),
      updatedAt:
        typeof raw.memoUpdatedAt === 'string' && raw.memoUpdatedAt
          ? raw.memoUpdatedAt
          : new Date().toISOString(),
    };
    hashes.memos.set(d.id, JSON.stringify(sanitizeMemoPayload(clean, uid)));
    if (d.id === SYS_ENTRETIENS_MEMO_ID && typeof raw.content === 'string') {
      try {
        const parsed = JSON.parse(raw.content) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          for (const [jobDocId, rounds] of Object.entries(parsed)) {
            const safeRounds = sanitizeInterviewRounds(rounds);
            if (safeRounds.length > 0) {
              sysEntretiensMap[jobDocId] = safeRounds;
            }
          }
        }
      } catch {
        // ignore malformed fallback memo payload
      }
      continue;
    }
    if (d.id === SYS_JOB_META_MEMO_ID && typeof raw.content === 'string') {
      try {
        const parsed = JSON.parse(raw.content) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          for (const [jobDocId, metaVal] of Object.entries(parsed)) {
            if (metaVal && typeof metaVal === 'object') {
              const obj = metaVal as Record<string, unknown>;
              const rd = clampStr(obj.relanceDetails, 400).trim();
              const cn = clampStr(obj.canal, 60).trim();
              if (rd || cn) {
                const entry: SysJobMetaEntry = {};
                if (rd) entry.relanceDetails = rd;
                if (cn) entry.canal = cn;
                sysJobMetaMap[jobDocId] = entry;
              }
            }
          }
        }
      } catch {
        // ignore malformed meta payload
      }
      continue;
    }
    loadedMemos.push(clean);
  }

  const loadedJobs: JobApplicationRecord[] = jobsSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.jobs.add(d.id);
    const stripped = stripCloudFields(raw) as unknown as JobApplicationRecord;
    const rawRounds = Array.isArray(raw.entretiens)
      ? sanitizeInterviewRounds(raw.entretiens)
      : [];
    const mergedRounds = rawRounds.length > 0 ? rawRounds : sysEntretiensMap[d.id] ?? [];
    const metaRelanceDetails = sysJobMetaMap[d.id]?.relanceDetails;
    const metaCanal = sysJobMetaMap[d.id]?.canal;
    const clean: JobApplicationRecord = {
      ...stripped,
      entretiens: mergedRounds.length > 0 ? mergedRounds : undefined,
      relanceDetails: metaRelanceDetails || stripped.relanceDetails || undefined,
      canal: metaCanal || stripped.canal || undefined,
    };
    hashes.jobs.set(d.id, JSON.stringify(sanitizeJobPayload(clean, uid)));
    return clean;
  });

  const loadedCompanies: TargetCompanyWatch[] = compSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.targetCompanies.add(d.id);
    const clean = stripCloudFields(raw) as unknown as TargetCompanyWatch;
    hashes.targetCompanies.set(d.id, JSON.stringify(sanitizeCompanyPayload(clean, uid)));
    return clean;
  });

  const loadedCal: CalendarEventItem[] = calSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.calendarEvents.add(d.id);
    const clean = stripCloudFields(raw) as unknown as CalendarEventItem;
    hashes.calendarEvents.set(d.id, JSON.stringify(sanitizeCalendarPayload(clean, uid)));
    return clean;
  });

  const loadedTodos: TodoNoteItem[] = todosSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.todos.add(d.id);
    const base = stripCloudFields(raw);
    const clean: TodoNoteItem = {
      ...(base as unknown as TodoNoteItem),
      createdAt:
        typeof raw.todoCreatedAt === 'string' && raw.todoCreatedAt
          ? raw.todoCreatedAt
          : new Date().toISOString(),
    };
    hashes.todos.set(d.id, JSON.stringify(sanitizeTodoPayload(clean, uid)));
    return clean;
  });

  const loadedTasks: PlannerTask[] = tasksSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.plannerTasks.add(d.id);
    const base = stripCloudFields(raw);
    const clean: PlannerTask = {
      ...(base as unknown as PlannerTask),
      createdAt:
        typeof raw.taskCreatedAt === 'string' && raw.taskCreatedAt
          ? raw.taskCreatedAt
          : new Date().toISOString(),
    };
    hashes.plannerTasks.set(d.id, JSON.stringify(sanitizePlannerTaskPayload(clean, uid)));
    return clean;
  });

  const loadedStudies: SavedProductStudy[] = studiesSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.studies.add(d.id);
    const base = stripCloudFields(raw);
    const clean: SavedProductStudy = {
      ...(base as unknown as SavedProductStudy),
      createdAt:
        typeof raw.studyCreatedAt === 'string' && raw.studyCreatedAt
          ? raw.studyCreatedAt
          : new Date().toISOString(),
    };
    hashes.studies.set(d.id, JSON.stringify(sanitizeStudyPayload(clean, uid)));
    return clean;
  });

  const loadedDilatation: SavedDilatationRecord[] = dilSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.dilatationRecords.add(d.id);
    const base = stripCloudFields(raw);
    const clean: SavedDilatationRecord = {
      ...(base as unknown as SavedDilatationRecord),
      createdAt:
        typeof raw.recordCreatedAt === 'string' && raw.recordCreatedAt
          ? raw.recordCreatedAt
          : new Date().toISOString(),
    };
    hashes.dilatationRecords.set(d.id, JSON.stringify(sanitizeDilatationPayload(clean, uid)));
    return clean;
  });

  const loadedCustomApps: LauncherAppItem[] = appsSnap.docs.map((d) => {
    const raw = d.data();
    knownIds.customApps.add(d.id);
    const base = stripCloudFields(raw);
    const clean: LauncherAppItem = {
      ...(base as unknown as LauncherAppItem),
      createdAt:
        typeof raw.appCreatedAt === 'string' && raw.appCreatedAt
          ? raw.appCreatedAt
          : new Date().toISOString(),
    };
    hashes.customApps.set(d.id, JSON.stringify(sanitizeCustomAppPayload(clean, uid)));
    return clean;
  });

  const settingsData = settingsSnap.exists() ? settingsSnap.data() : null;
  if (settingsSnap.exists()) {
    knownIds.hasSettings = true;
  }
  const pinnedSet = new Set<string>(
    Array.isArray(settingsData?.pinnedAppIds) ? settingsData.pinnedAppIds : []
  );

  const defaultIds = new Set(DEFAULT_APPS.map((a) => a.id));
  const customMap = new Map(loadedCustomApps.map((a) => [a.id, a]));
  const syncedDefaults = DEFAULT_APPS.map((def) => {
    const fromCustom = customMap.get(def.id);
    const base = fromCustom ?? def;
    return settingsData ? { ...base, pinned: pinnedSet.has(base.id) } : base;
  });
  const extraCustom = loadedCustomApps
    .filter((a) => !defaultIds.has(a.id))
    .map((a) => (settingsData ? { ...a, pinned: pinnedSet.has(a.id) } : a));

  let resolvedJobs = jobsSnap.empty
    ? localSnapshot.jobOffers
    : normalizeJobRelanceDates(loadedJobs).sort((a, b) => a.excelOrder - b.excelOrder);

  // Protection v1.4 : si des offres/modifications locales existent avant la 1re synchro Cloud réussie,
  // ne pas perdre les nouvelles offres ni le statut "Poste pourvu" / dates locales lors du premier chargement.
  const cloudV14MergeKey = `hotrunner_cloud_v14_merged_${uid}`;
  let alreadyMergedV14 = false;
  try {
    alreadyMergedV14 = localStorage.getItem(cloudV14MergeKey) === '1';
  } catch {
    alreadyMergedV14 = false;
  }
  if (!jobsSnap.empty && !alreadyMergedV14 && localSnapshot.jobOffers.length > 0) {
    const cloudById = new Map(resolvedJobs.map((j) => [toFirestoreDocId(j.id, 'job'), j]));
    const mergedList = resolvedJobs.map((cloudJob) => {
      const docId = toFirestoreDocId(cloudJob.id, 'job');
      const localMatch = localSnapshot.jobOffers.find((l) => toFirestoreDocId(l.id, 'job') === docId);
      if (!localMatch) return cloudJob;
      return {
        ...cloudJob,
        dateParution: cloudJob.dateParution || localMatch.dateParution,
        dateEnvoi: cloudJob.dateEnvoi || localMatch.dateEnvoi,
        dateRelance: cloudJob.dateRelance || localMatch.dateRelance,
        relanceDetails: cloudJob.relanceDetails || localMatch.relanceDetails,
        dateEntretien: cloudJob.dateEntretien || localMatch.dateEntretien,
        entretiens:
          cloudJob.entretiens && cloudJob.entretiens.length > 0
            ? cloudJob.entretiens
            : localMatch.entretiens,
        lienAnnonce: cloudJob.lienAnnonce || localMatch.lienAnnonce,
        salaire: cloudJob.salaire || localMatch.salaire,
        statut: localMatch.statut === 'Poste pourvu' ? 'Poste pourvu' : cloudJob.statut,
      };
    });
    for (const localJob of localSnapshot.jobOffers) {
      const docId = toFirestoreDocId(localJob.id, 'job');
      if (!cloudById.has(docId)) {
        mergedList.push(localJob);
      }
    }
    resolvedJobs = normalizeJobRelanceDates(mergedList).sort((a, b) => a.excelOrder - b.excelOrder);
  }

  const nextSnapshot: WorkspaceSnapshot = {
    apps: [...syncedDefaults, ...extraCustom],
    studies: studiesSnap.empty ? localSnapshot.studies : loadedStudies,
    dilatationRecords: dilSnap.empty ? localSnapshot.dilatationRecords : loadedDilatation,
    tasks: tasksSnap.empty ? localSnapshot.tasks : loadedTasks,
    opsState: (settingsData?.opsState as OpsWorkspaceState) || localSnapshot.opsState,
    industry40State:
      (settingsData?.industry40State as Industry40State) || localSnapshot.industry40State,
    jobOffers: resolvedJobs,
    targetCompanies: compSnap.empty ? localSnapshot.targetCompanies : loadedCompanies,
    calendarEvents: calSnap.empty ? localSnapshot.calendarEvents : loadedCal,
    todos: todosSnap.empty ? localSnapshot.todos : loadedTodos,
    memos:
      memosSnap.empty ||
      (!alreadyMergedV14 &&
        memosSnap.docs.every(
          (d) => d.id === SYS_ENTRETIENS_MEMO_ID || d.id === SYS_JOB_META_MEMO_ID
        ))
        ? localSnapshot.memos
        : loadedMemos,
  };

  if (settingsData) {
    hashes.settingsHash = computeSettingsSyncHash(nextSnapshot);
  }

  return {
    source: 'loaded_from_cloud',
    snapshot: nextSnapshot,
    knownIds,
    hashes,
    pendingV14MergeKey: cloudV14MergeKey,
  };
}

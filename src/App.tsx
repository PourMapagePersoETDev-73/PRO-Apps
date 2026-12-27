/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  createEmptyKnownIds,
  createEmptySyncHashes,
  loadOrSeedCloudWorkspace,
  pushLocalWorkspaceToCloud,
  syncWorkspaceDiffToCloud,
  type KnownCloudIds,
  type SyncHashMap,
  type WorkspaceSnapshot,
} from './services/workspaceCloudSync';
import { AddAppModal } from './components/AddAppModal';
import { CompanyAndEnergyView, type CompanyTabId } from './components/CompanyAndEnergyView';
import { CompanyManagementView } from './components/CompanyManagementView';
import { CustomAppView } from './components/CustomAppView';
import { DilatationView } from './components/DilatationView';
import { HotRunnerGlossaryView } from './components/HotRunnerGlossaryView';
import { HotRunnerRangesView } from './components/HotRunnerRangesView';
import { Industry40View } from './components/Industry40View';
import { InteractiveProductView } from './components/InteractiveProductView';
import { BumperInjection3DView } from './components/BumperInjection3DView';
import { RheologySimulatorView } from './components/RheologySimulatorView';
import { JobSearchView, type JobTrackerTabId } from './components/JobSearchView';
import { LauncherView } from './components/LauncherView';
import { Modeler3DView } from './components/Modeler3DView';
import { MyRolePerimeterView } from './components/MyRolePerimeterView';
import { OperationsHubView, type HubTab } from './components/OperationsHubView';
import { PersonalCvView, type PersonalCvTabId } from './components/PersonalCvView';
import { PlannerView } from './components/PlannerView';
import {
  UnifiedCalendarView,
  type UnifiedCalendarTabId,
} from './components/UnifiedCalendarView';
import { ThermoBarView } from './components/thermobar/ThermoBarView';
import { TorqueCalcView } from './components/calculators/TorqueCalcView';
import { TubeBendingView } from './components/calculators/TubeBendingView';
import { LzBendingSimView } from './components/calculators/LzBendingSimView';
import {
  NozzleHeatingBenchView,
  type BenchTabId,
} from './components/calculators/NozzleHeatingBenchView';
import { SafetyStockView } from './components/calculators/SafetyStockView';
import { MethodologyView } from './components/MethodologyView';
import { QualityIsoView, type QualityIsoTabId } from './components/QualityIsoView';
import { A3ManagementView, type A3TabId } from './components/A3ManagementView';
import { TopNav, type CloudSyncStatus } from './components/TopNav';
import type { DeepSearchTarget } from './utils/globalSearchIndex';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  checkAndApplyAppUpdate,
  getNeedRefresh,
  subscribeNeedRefresh,
} from './utils/appUpdate';
import {
  DEFAULT_CALENDAR_EVENTS,
  DEFAULT_QUICK_MEMOS,
  DEFAULT_TODO_ITEMS,
} from './data/calendarGardenData';
import { DEFAULT_INDUSTRY40_STATE } from './data/defaultIndustry40';
import { DEFAULT_OPERATIONS_STATE } from './data/defaultOperations';
import {
  DEFAULT_APPS,
  DEFAULT_DILATATION_RECORDS,
  DEFAULT_PLANNER_TASKS,
  DEFAULT_STUDIES,
} from './data/defaultWorkspace';
import {
  INITIAL_JOB_OFFERS,
  INITIAL_TARGET_COMPANIES,
  mergeV14JobBaseline,
  normalizeJobRelanceDates,
} from './data/jobSearchData';
import type {
  BuiltinRouteId,
  CalendarEventItem,
  Industry40State,
  JobApplicationRecord,
  LauncherAppItem,
  ModelerPreset,
  OpsWorkspaceState,
  PlannerTask,
  QuickMemoNote,
  SavedDilatationRecord,
  SavedProductStudy,
  TargetCompanyWatch,
  TodoNoteItem,
} from './types/app';

const STORAGE_KEYS = {
  apps: 'hotrunner_apps_v1',
  studies: 'hotrunner_studies_v1',
  dilatation: 'hotrunner_dilatation_v1',
  tasks: 'hotrunner_tasks_v1',
  ops: 'hotrunner_ops_v1',
  industry40: 'hotrunner_i40_v1',
  jobs: 'hotrunner_jobs_v2',
  targetCompanies: 'hotrunner_target_companies_v1',
  calendarEvents: 'hotrunner_cal_events_v1',
  todos: 'hotrunner_todos_v1',
  memos: 'hotrunner_memos_v1',
} as const;

const RECENT_USED_APPS_KEY = 'hotrunner_recent_used_apps_v1';
const DEFAULT_RECENT_USED_IDS = [
  'app-job-tracker',
  'app-cv-profile',
  'app-unified-calendar',
  'app-methodology',
];

const PENDING_LOCAL_SYNC_KEY = 'hotrunner_pending_cloud_sync_v1';
const CLOUD_SYNC_OK_V14_KEY = 'hotrunner_cloud_sync_ok_v14';
const PRE_CLOUD_BACKUP_KEY = 'hotrunner_pre_cloud_backup_v1';

function hasAnyStoredWorkspace(): boolean {
  try {
    return Boolean(
      localStorage.getItem(STORAGE_KEYS.jobs) ||
        localStorage.getItem(STORAGE_KEYS.studies) ||
        localStorage.getItem(STORAGE_KEYS.tasks) ||
        localStorage.getItem(STORAGE_KEYS.calendarEvents)
    );
  } catch {
    return false;
  }
}

function savePreCloudBackup(snapshot: WorkspaceSnapshot): void {
  try {
    localStorage.setItem(
      PRE_CLOUD_BACKUP_KEY,
      JSON.stringify({
        backedUpAt: new Date().toISOString(),
        ...snapshot,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseUrlState(): {
  route: BuiltinRouteId;
  customAppId: string | null;
  standalone: boolean;
  widget: boolean;
} {
  if (typeof window === 'undefined') {
    return { route: 'launcher', customAppId: null, standalone: false, widget: false };
  }
  const params = new URLSearchParams(window.location.search);
  const appParam = params.get('app');
  const idParam = params.get('id');
  const standalone = params.get('standalone') === '1';
  const widget = params.get('widget') === '1';

  if (
    appParam === 'interactive-product' ||
    appParam === 'hotrunner-ranges' ||
    appParam === 'hotrunner-glossary' ||
    appParam === 'dilatation' ||
    appParam === 'thermobar' ||
    appParam === 'torque' ||
    appParam === 'bending' ||
    appParam === 'lz-bending' ||
    appParam === 'nozzle-heating-bench' ||
    appParam === 'safety-stock' ||
    appParam === 'modeler-3d' ||
    appParam === 'injection-3d' ||
    appParam === 'rheology' ||
    appParam === 'planner' ||
    appParam === 'operations' ||
    appParam === 'my-scope' ||
    appParam === 'methodology' ||
    appParam === 'quality-iso' ||
    appParam === 'a3-management' ||
    appParam === 'company' ||
    appParam === 'company-finance' ||
    appParam === 'industry-40' ||
    appParam === 'cv-profile' ||
    appParam === 'job-tracker' ||
    appParam === 'unified-calendar'
  ) {
    return { route: appParam, customAppId: null, standalone, widget };
  }
  if (appParam === 'custom' && idParam) {
    return { route: 'custom-app', customAppId: idParam, standalone, widget };
  }
  return { route: 'launcher', customAppId: null, standalone: false, widget: false };
}

export function buildAppUrl(
  app: Pick<LauncherAppItem, 'id' | 'isBuiltin' | 'builtinRoute'>,
  standalone: boolean
): string {
  const params = new URLSearchParams();
  if (app.isBuiltin && app.builtinRoute) {
    params.set('app', app.builtinRoute);
  } else {
    params.set('app', 'custom');
    params.set('id', app.id);
  }
  if (standalone) {
    params.set('standalone', '1');
  }
  return `?${params.toString()}`;
}

function mergeWorkspaceApps(incoming: LauncherAppItem[]): LauncherAppItem[] {
  const defaultIds = new Set(DEFAULT_APPS.map((d) => d.id));
  const incomingById = new Map(incoming.map((a) => [a.id, a]));
  const syncedDefaults = DEFAULT_APPS.map((def) => {
    const existing = incomingById.get(def.id);
    return existing ? { ...def, pinned: existing.pinned } : def;
  });
  const seenCustom = new Set<string>();
  const uniqueCustom = incoming.filter((a) => {
    if (a.isBuiltin || defaultIds.has(a.id) || seenCustom.has(a.id)) return false;
    seenCustom.add(a.id);
    return true;
  });
  return [...syncedDefaults, ...uniqueCustom];
}

export default function App() {
  const isOnline = useOnlineStatus();
  const initialUrl = parseUrlState();
  const [activeRoute, setActiveRoute] = useState<BuiltinRouteId>(initialUrl.route);
  const [isStandalone, setIsStandalone] = useState<boolean>(initialUrl.standalone);
  const [apps, setApps] = useState<LauncherAppItem[]>(() =>
    mergeWorkspaceApps(loadStored(STORAGE_KEYS.apps, DEFAULT_APPS))
  );
  const [studies, setStudies] = useState<SavedProductStudy[]>(() =>
    loadStored(STORAGE_KEYS.studies, DEFAULT_STUDIES)
  );
  const [dilatationRecords, setDilatationRecords] = useState<SavedDilatationRecord[]>(() =>
    loadStored(STORAGE_KEYS.dilatation, DEFAULT_DILATATION_RECORDS)
  );
  const [tasks, setTasks] = useState<PlannerTask[]>(() =>
    loadStored(STORAGE_KEYS.tasks, DEFAULT_PLANNER_TASKS)
  );
  const [opsState, setOpsState] = useState<OpsWorkspaceState>(() => {
    const stored = loadStored(STORAGE_KEYS.ops, DEFAULT_OPERATIONS_STATE);
    const missingKpis = DEFAULT_OPERATIONS_STATE.kpis.filter(
      (defKpi) => !stored.kpis.some((k) => k.id === defKpi.id)
    );
    return missingKpis.length > 0
      ? { ...stored, kpis: [...stored.kpis, ...missingKpis] }
      : stored;
  });
  const [industry40State, setIndustry40State] = useState<Industry40State>(() =>
    loadStored(STORAGE_KEYS.industry40, DEFAULT_INDUSTRY40_STATE)
  );
  const [jobOffers, setJobOffers] = useState<JobApplicationRecord[]>(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.jobs);
    if (!raw) {
      try {
        localStorage.setItem('hotrunner_jobs_merge_v14', '1');
      } catch {
        // ignore
      }
      return normalizeJobRelanceDates(INITIAL_JOB_OFFERS);
    }
    const stored = loadStored(STORAGE_KEYS.jobs, INITIAL_JOB_OFFERS);
    let merged = stored;
    try {
      if (localStorage.getItem('hotrunner_jobs_merge_v14') !== '1') {
        merged = mergeV14JobBaseline(stored);
        localStorage.setItem('hotrunner_jobs_merge_v14', '1');
      }
    } catch {
      merged = mergeV14JobBaseline(stored);
    }
    return normalizeJobRelanceDates(merged);
  });
  const [targetCompanies, setTargetCompanies] = useState<TargetCompanyWatch[]>(() =>
    loadStored(STORAGE_KEYS.targetCompanies, INITIAL_TARGET_COMPANIES)
  );
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>(() =>
    loadStored(STORAGE_KEYS.calendarEvents, DEFAULT_CALENDAR_EVENTS)
  );
  const [todos, setTodos] = useState<TodoNoteItem[]>(() =>
    loadStored(STORAGE_KEYS.todos, DEFAULT_TODO_ITEMS)
  );
  const [memos, setMemos] = useState<QuickMemoNote[]>(() =>
    loadStored(STORAGE_KEYS.memos, DEFAULT_QUICK_MEMOS)
  );
  const [recentUsedAppIds, setRecentUsedAppIds] = useState<string[]>(() =>
    loadStored(RECENT_USED_APPS_KEY, DEFAULT_RECENT_USED_IDS)
  );

  // Cross-app handoff state
  const [activeCustomAppId, setActiveCustomAppId] = useState<string | null>(
    initialUrl.customAppId
  );
  const [studyToLoad, setStudyToLoad] = useState<SavedProductStudy | null>(null);
  const [modelerPreset, setModelerPreset] = useState<ModelerPreset | null>(null);
  const [dilatationPreset, setDilatationPreset] = useState<{
    tempFinalC: number;
    label: string;
    lengthMm?: number;
  } | null>(null);
  const [companyInitialTab, setCompanyInitialTab] = useState<CompanyTabId>('energy');
  const [companyTabNonce, setCompanyTabNonce] = useState(0);
  const [benchInitialTab, setBenchInitialTab] = useState<BenchTabId>('bench');
  const [benchTabNonce, setBenchTabNonce] = useState(0);
  const [opsInitialTab, setOpsInitialTab] = useState<HubTab>('board');
  const [opsTabNonce, setOpsTabNonce] = useState(0);
  const [methodologyInitialNav, setMethodologyInitialNav] = useState<{
    tab?: 'flow' | 'library' | 'indicators';
    conceptId?: string;
    scenarioId?: string;
    nonce?: number;
  }>({});
  const [qualityInitialNav, setQualityInitialNav] = useState<{
    tab?: QualityIsoTabId;
    standardId?: string;
    nonce?: number;
  }>({});
  const [a3InitialNav, setA3InitialNav] = useState<{
    tab?: A3TabId;
    sheetId?: string;
    nonce?: number;
  }>({});
  const [cvInitialNav, setCvInitialNav] = useState<{
    tab?: PersonalCvTabId;
    situationId?: string;
    nonce?: number;
  }>({});
  const [jobInitialTab, setJobInitialTab] = useState<JobTrackerTabId>('ranking');
  const [jobTabNonce, setJobTabNonce] = useState(0);
  const [calendarInitialTab, setCalendarInitialTab] =
    useState<UnifiedCalendarTabId>('calendar');
  const [calendarTabNonce, setCalendarTabNonce] = useState(0);

  // Add/Edit app modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<LauncherAppItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [hasUpdateReady, setHasUpdateReady] = useState(() => getNeedRefresh());

  // Firebase Auth & Automatic Non-Blocking Cloud Sync State
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudHydratedUid, setCloudHydratedUid] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('signed_out');
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);

  const knownCloudIdsRef = useRef<KnownCloudIds>(createEmptyKnownIds());
  const syncHashesRef = useRef<SyncHashMap>(createEmptySyncHashes());
  const isCloudHydratingRef = useRef(false);
  const hasMountedWorkspaceRef = useRef(false);
  const hadStoredLocalWorkspaceRef = useRef<boolean>(hasAnyStoredWorkspace());

  const currentSnapshot: WorkspaceSnapshot = {
    apps,
    studies,
    dilatationRecords,
    tasks,
    opsState,
    industry40State,
    jobOffers,
    targetCompanies,
    calendarEvents,
    todos,
    memos,
  };
  const latestSnapshotRef = useRef<WorkspaceSnapshot>(currentSnapshot);
  latestSnapshotRef.current = currentSnapshot;

  useEffect(() => {
    return subscribeNeedRefresh((ready) => setHasUpdateReady(ready));
  }, []);

  const formatSyncError = (error: unknown): string => {
    const raw = error instanceof Error ? error.message : String(error);
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        return `${parsed.operationType ?? 'db'} · ${parsed.path ?? ''} : ${parsed.error}`;
      }
    } catch {
      // plain string
    }
    return raw;
  };

  const hydrateFromCloud = async (
    user: User,
    showSuccessToast = false,
    forcePullFromCloud = false
  ) => {
    setCloudSyncStatus('syncing');
    isCloudHydratingRef.current = true;
    try {
      let hasPendingLocal = false;
      let needsLocalFirstProtection = false;
      try {
        hasPendingLocal = localStorage.getItem(PENDING_LOCAL_SYNC_KEY) === '1';
        needsLocalFirstProtection =
          hadStoredLocalWorkspaceRef.current &&
          localStorage.getItem(CLOUD_SYNC_OK_V14_KEY) !== '1';
      } catch {
        hasPendingLocal = false;
        needsLocalFirstProtection = false;
      }

      if (!forcePullFromCloud && (hasPendingLocal || needsLocalFirstProtection)) {
        savePreCloudBackup(latestSnapshotRef.current);
        await pushLocalWorkspaceToCloud(
          user.uid,
          user.displayName || 'Utilisateur',
          latestSnapshotRef.current,
          knownCloudIdsRef.current,
          syncHashesRef.current
        );
        try {
          localStorage.removeItem(PENDING_LOCAL_SYNC_KEY);
          localStorage.setItem(CLOUD_SYNC_OK_V14_KEY, '1');
        } catch {
          // ignore
        }
        setCloudHydratedUid(user.uid);
        setCloudSyncStatus('synced');
        setSyncErrorMsg(null);
        if (showSuccessToast) {
          showToast('Modifications locales conservées et envoyées vers Firebase ✓');
        }
        return;
      }

      const result = await loadOrSeedCloudWorkspace(
        user.uid,
        user.displayName || 'Utilisateur',
        latestSnapshotRef.current
      );
      knownCloudIdsRef.current = result.knownIds;
      syncHashesRef.current = result.hashes;
      if (result.source === 'loaded_from_cloud') {
        savePreCloudBackup(latestSnapshotRef.current);
        await syncWorkspaceDiffToCloud(
          user.uid,
          result.snapshot,
          knownCloudIdsRef.current,
          syncHashesRef.current
        );
        if (result.pendingV14MergeKey) {
          try {
            localStorage.setItem(result.pendingV14MergeKey, '1');
          } catch {
            // ignore
          }
        }
        setApps(mergeWorkspaceApps(result.snapshot.apps));
        setStudies(result.snapshot.studies);
        setDilatationRecords(result.snapshot.dilatationRecords);
        setTasks(result.snapshot.tasks);
        setOpsState(result.snapshot.opsState);
        setIndustry40State(result.snapshot.industry40State);
        setJobOffers(result.snapshot.jobOffers);
        setTargetCompanies(result.snapshot.targetCompanies);
        setCalendarEvents(result.snapshot.calendarEvents);
        setTodos(result.snapshot.todos);
        setMemos(result.snapshot.memos);
      }
      try {
        localStorage.removeItem(PENDING_LOCAL_SYNC_KEY);
        localStorage.setItem(CLOUD_SYNC_OK_V14_KEY, '1');
      } catch {
        // ignore
      }
      setCloudHydratedUid(user.uid);
      setCloudSyncStatus('synced');
      setSyncErrorMsg(null);
      if (showSuccessToast) {
        showToast(
          result.source === 'seeded_from_local'
            ? 'Cloud vide — données locales envoyées vers Firebase ✓'
            : 'Données synchronisées depuis Firebase Cloud ✓'
        );
      }
    } catch (error) {
      setCloudSyncStatus('error');
      setSyncErrorMsg(formatSyncError(error));
      if (showSuccessToast) {
        showToast('Synchronisation Cloud impossible — données locales intactes.');
      }
    } finally {
      window.setTimeout(() => {
        isCloudHydratingRef.current = false;
      }, 150);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (user) {
        void hydrateFromCloud(user, false, false);
      } else {
        setCloudHydratedUid(null);
        setCloudSyncStatus('signed_out');
        setSyncErrorMsg(null);
        knownCloudIdsRef.current = createEmptyKnownIds();
        syncHashesRef.current = createEmptySyncHashes();
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!hasMountedWorkspaceRef.current) {
      hasMountedWorkspaceRef.current = true;
      return;
    }
    if (isCloudHydratingRef.current) return;

    try {
      localStorage.setItem(PENDING_LOCAL_SYNC_KEY, '1');
    } catch {
      // ignore
    }

    if (!authReady || !cloudUser || cloudHydratedUid !== cloudUser.uid) return;
    if (!isOnline) return;

    const timer = window.setTimeout(async () => {
      if (isCloudHydratingRef.current) return;
      try {
        setCloudSyncStatus('syncing');
        await syncWorkspaceDiffToCloud(
          cloudUser.uid,
          latestSnapshotRef.current,
          knownCloudIdsRef.current,
          syncHashesRef.current
        );
        try {
          localStorage.removeItem(PENDING_LOCAL_SYNC_KEY);
          localStorage.setItem(CLOUD_SYNC_OK_V14_KEY, '1');
        } catch {
          // ignore
        }
        setCloudSyncStatus('synced');
        setSyncErrorMsg(null);
      } catch (error) {
        setCloudSyncStatus('error');
        setSyncErrorMsg(formatSyncError(error));
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    cloudUser,
    cloudHydratedUid,
    isOnline,
    apps,
    studies,
    dilatationRecords,
    tasks,
    opsState,
    industry40State,
    jobOffers,
    targetCompanies,
    calendarEvents,
    todos,
    memos,
  ]);

  const recordAppUsage = (route: BuiltinRouteId, customId: string | null) => {
    if (route === 'launcher') return;
    const matchedId =
      route === 'custom-app'
        ? customId
        : apps.find((a) => a.isBuiltin && a.builtinRoute === route)?.id ?? null;
    if (!matchedId) return;
    setRecentUsedAppIds((prev) => {
      const next = [matchedId, ...prev.filter((id) => id !== matchedId)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_USED_APPS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const navigateTo = (
    route: BuiltinRouteId,
    customId: string | null = null,
    standalone = isStandalone
  ) => {
    recordAppUsage(route, customId);
    setActiveRoute(route);
    setActiveCustomAppId(customId);
    setIsStandalone(route === 'launcher' ? false : standalone);

    const params = new URLSearchParams();
    if (route === 'custom-app' && customId) {
      params.set('app', 'custom');
      params.set('id', customId);
    } else if (route !== 'launcher') {
      params.set('app', route);
    }
    if (standalone && route !== 'launcher') {
      params.set('standalone', '1');
    }
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.pushState(null, '', nextUrl);
  };

  useEffect(() => {
    const onPopState = () => {
      const state = parseUrlState();
      setActiveRoute(state.route);
      setActiveCustomAppId(state.customAppId);
      setIsStandalone(state.standalone);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.apps, JSON.stringify(apps));
    } catch {
      // ignore storage quota errors
    }
  }, [apps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.studies, JSON.stringify(studies));
    } catch {
      // ignore
    }
  }, [studies]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dilatation, JSON.stringify(dilatationRecords));
    } catch {
      // ignore
    }
  }, [dilatationRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ops, JSON.stringify(opsState));
    } catch {
      // ignore
    }
  }, [opsState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.industry40, JSON.stringify(industry40State));
    } catch {
      // ignore
    }
  }, [industry40State]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.jobs, JSON.stringify(jobOffers));
    } catch {
      // ignore
    }
  }, [jobOffers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.targetCompanies,
        JSON.stringify(targetCompanies)
      );
    } catch {
      // ignore
    }
  }, [targetCompanies]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.calendarEvents, JSON.stringify(calendarEvents));
    } catch {
      // ignore
    }
  }, [calendarEvents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.todos, JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.memos, JSON.stringify(memos));
    } catch {
      // ignore
    }
  }, [memos]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3500);
  };

  const handleCheckUpdate = async () => {
    if (isCheckingUpdate) return;
    setIsCheckingUpdate(true);
    try {
      const res = await checkAndApplyAppUpdate();
      showToast(res.message);
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleCloudSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Connecté à Google — synchronisation automatique activée.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        showToast('Connexion Google impossible pour le moment.');
      }
    }
  };

  const handleCloudSignOut = async () => {
    await signOut(auth);
    showToast('Déconnecté de Firebase Cloud (mode local actif).');
  };

  const handleCloudPull = async () => {
    if (!cloudUser) return;
    await hydrateFromCloud(cloudUser, true, true);
  };

  const handleCloudPush = async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    try {
      await pushLocalWorkspaceToCloud(
        cloudUser.uid,
        cloudUser.displayName || 'Utilisateur',
        latestSnapshotRef.current,
        knownCloudIdsRef.current,
        syncHashesRef.current
      );
      try {
        localStorage.removeItem(PENDING_LOCAL_SYNC_KEY);
        localStorage.setItem(CLOUD_SYNC_OK_V14_KEY, '1');
      } catch {
        // ignore
      }
      setCloudHydratedUid(cloudUser.uid);
      setCloudSyncStatus('synced');
      setSyncErrorMsg(null);
      showToast('Sauvegarde locale envoyée vers Firebase Cloud ✓');
    } catch (error) {
      setCloudSyncStatus('error');
      setSyncErrorMsg(formatSyncError(error));
      showToast('Envoi Cloud impossible — données locales intactes.');
    }
  };

  const handleLaunchApp = (app: LauncherAppItem) => {
    if (app.isBuiltin && app.builtinRoute) {
      navigateTo(app.builtinRoute, null, false);
      return;
    }
    navigateTo('custom-app', app.id, false);
  };

  const handleDeepNavigate = (target: DeepSearchTarget) => {
    if (target.route === 'methodology') {
      setMethodologyInitialNav({
        tab: target.methodologyTab,
        conceptId: target.conceptId,
        scenarioId: target.scenarioId,
        nonce: Date.now() + Math.random(),
      });
    } else if (target.route === 'quality-iso') {
      setQualityInitialNav({
        tab: target.qualityTab,
        standardId: target.standardId,
        nonce: Date.now() + Math.random(),
      });
    } else if (target.route === 'a3-management') {
      setA3InitialNav({
        tab: target.a3Tab,
        sheetId: target.a3SheetId,
        nonce: Date.now() + Math.random(),
      });
    } else if (target.route === 'nozzle-heating-bench' && target.benchTab) {
      setBenchInitialTab(target.benchTab);
      setBenchTabNonce((n) => n + 1);
    } else if (target.route === 'operations' && target.opsTab) {
      setOpsInitialTab(target.opsTab);
      setOpsTabNonce((n) => n + 1);
    } else if (target.route === 'company' && target.companyTab) {
      setCompanyInitialTab(target.companyTab);
      setCompanyTabNonce((n) => n + 1);
    } else if (target.route === 'cv-profile') {
      setCvInitialNav({
        tab: target.cvTab ?? 'cv',
        situationId: target.situationId,
        nonce: Date.now() + Math.random(),
      });
    } else if (target.route === 'job-tracker' && target.jobTab) {
      setJobInitialTab(target.jobTab);
      setJobTabNonce((n) => n + 1);
    } else if (target.route === 'unified-calendar' && target.calendarTab) {
      setCalendarInitialTab(target.calendarTab);
      setCalendarTabNonce((n) => n + 1);
    }
    navigateTo(target.route, null, false);
  };

  const handleSaveApp = (saved: LauncherAppItem) => {
    setApps((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      if (exists) {
        return prev.map((a) => (a.id === saved.id ? saved : a));
      }
      return [saved, ...prev];
    });
    showToast(`Application "${saved.title}" enregistrée.`);
  };

  const handleDeleteApp = (id: string) => {
    setApps((prev) => prev.filter((a) => a.id !== id || a.isBuiltin));
    if (activeCustomAppId === id) {
      navigateTo('launcher', null, false);
    }
  };

  const handleTogglePin = (id: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a))
    );
  };

  const handleSaveStudy = (study: SavedProductStudy) => {
    setStudies((prev) => [study, ...prev]);
  };

  const handleSaveDilatation = (rec: SavedDilatationRecord) => {
    setDilatationRecords((prev) => [rec, ...prev]);
  };

  const handleDeleteDilatation = (id: string) => {
    setDilatationRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleExportWorkspace = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      apps,
      studies,
      dilatationRecords,
      tasks,
      opsState,
      industry40State,
      jobOffers,
      targetCompanies,
      calendarEvents,
      todos,
      memos,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hotrunner-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Espace de travail complet exporté en JSON.');
  };

  const handleImportWorkspace = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.apps)) {
        setApps(mergeWorkspaceApps(parsed.apps));
      }
      if (Array.isArray(parsed.studies)) setStudies(parsed.studies);
      if (Array.isArray(parsed.dilatationRecords)) {
        setDilatationRecords(parsed.dilatationRecords);
      }
      if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks);
      if (parsed.opsState && typeof parsed.opsState === 'object') {
        setOpsState(parsed.opsState);
      }
      if (parsed.industry40State && typeof parsed.industry40State === 'object') {
        setIndustry40State(parsed.industry40State);
      }
      if (Array.isArray(parsed.jobOffers)) {
        setJobOffers(normalizeJobRelanceDates(parsed.jobOffers));
      }
      if (Array.isArray(parsed.targetCompanies)) {
        setTargetCompanies(parsed.targetCompanies);
      }
      if (Array.isArray(parsed.calendarEvents)) setCalendarEvents(parsed.calendarEvents);
      if (Array.isArray(parsed.todos)) setTodos(parsed.todos);
      if (Array.isArray(parsed.memos)) setMemos(parsed.memos);
      showToast('Espace de travail importé avec succès (candidatures, planning, études).');
    } catch {
      showToast('Fichier JSON invalide ou incompatible.');
    }
  };

  const handleShareWorkspaceUrl = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'PRO Apps',
          text: 'PRO Apps — Suite d’ingénierie plasturgie (buse, dilatation, 3D, planification, candidatures)',
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported in iframe -> fallback to clipboard
      }
    }
    try {
      await navigator.clipboard?.writeText(shareUrl);
      showToast('Lien de l’application copié — envoyez-le sur votre smartphone !');
    } catch {
      showToast('Copiez l’URL du navigateur pour l’ouvrir sur smartphone.');
    }
  };

  const activeCustomApp = apps.find((a) => a.id === activeCustomAppId) ?? null;

  const standaloneTitle =
    activeRoute === 'interactive-product'
      ? 'Interactive Product Possibility'
      : activeRoute === 'hotrunner-ranges'
      ? 'Gammes HotRunner'
      : activeRoute === 'hotrunner-glossary'
      ? 'Lexique Bloc Chaud & Éclatés'
      : activeRoute === 'dilatation'
      ? 'Dilatation Thermique'
      : activeRoute === 'thermobar'
      ? 'ThermoBar · Pression & Température'
      : activeRoute === 'torque'
      ? 'Couple de Serrage Filetages'
      : activeRoute === 'bending'
      ? 'Flexion Barre & Tube Øi/Øe'
      : activeRoute === 'lz-bending'
      ? 'L/Z & Flexion par Dilatation'
      : activeRoute === 'nozzle-heating-bench'
      ? 'Banc d’Essai Chauffe Buse'
      : activeRoute === 'safety-stock'
      ? 'Stock de Sécurité Client'
      : activeRoute === 'modeler-3d'
      ? 'Modélisateur 3D Bloc Chaud'
      : activeRoute === 'injection-3d'
      ? 'Simulation presse 3D'
      : activeRoute === 'rheology'
      ? 'Simulateur Rhéologie'
      : activeRoute === 'operations'
      ? 'Ordonnancement, Jumeau & Flux'
      : activeRoute === 'my-scope'
      ? 'Mon Flux & Périmètre'
      : activeRoute === 'methodology'
      ? 'Méthodologie & Outils'
      : activeRoute === 'quality-iso'
      ? 'Qualité & Normes ISO'
      : activeRoute === 'a3-management'
      ? 'Démarche A3 & Planches 2025'
      : activeRoute === 'company'
      ? 'Groupe HotRunner, Atelier & Énergie'
      : activeRoute === 'company-finance'
      ? 'Gestion d’Entreprise & Rentabilité'
      : activeRoute === 'industry-40'
      ? 'Industrie 4.0 · Capteurs & Machines'
      : activeRoute === 'cv-profile'
      ? 'CV Interactif & Compétences (Entretien)'
      : activeRoute === 'job-tracker'
      ? 'Suivi Candidatures & Analyse CV'
      : activeRoute === 'unified-calendar'
      ? 'Planning Unifié, Jardin & Widget PC'
      : activeRoute === 'planner'
      ? 'Planificateur Ingénierie'
      : activeCustomApp?.title ?? 'Application';

  return (
    <div className="min-h-screen flex flex-col bg-[#E6ECF4] text-slate-950">
      {!isStandalone ? (
        <TopNav
          activeRoute={activeRoute}
          apps={apps}
          onNavigate={(route) => navigateTo(route, null, false)}
          onLaunchApp={handleLaunchApp}
          onDeepNavigate={handleDeepNavigate}
          onOpenAddApp={() => {
            setEditingApp(null);
            setAddModalOpen(true);
          }}
          onCheckUpdate={handleCheckUpdate}
          isCheckingUpdate={isCheckingUpdate}
          hasUpdateReady={hasUpdateReady}
          cloudUserEmail={cloudUser?.email ?? null}
          cloudSyncStatus={cloudSyncStatus}
          onCloudSignIn={handleCloudSignIn}
          onCloudSignOut={handleCloudSignOut}
          onCloudPush={handleCloudPush}
          onCloudPull={handleCloudPull}
        />
      ) : (
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 h-11 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800 truncate">
            PRO Apps · {standaloneTitle}
          </span>
          <button
            type="button"
            onClick={() => navigateTo('launcher', null, false)}
            className="text-sky-700 hover:text-sky-900 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ouvrir le lanceur complet
          </button>
        </div>
      )}

      {!isOnline && (
        <div className="fixed bottom-5 left-5 z-50 bg-amber-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-lg border border-amber-600">
          Mode hors-ligne actif — données locales & outils disponibles
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-lg border border-slate-700">
          {toastMsg}
        </div>
      )}

      {syncErrorMsg && (
        <div className="fixed bottom-5 left-5 right-5 sm:left-auto sm:max-w-lg z-50 bg-white text-slate-900 border border-amber-400 rounded-xl shadow-xl p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-extrabold text-amber-800">
              Synchro Cloud en erreur (vos modifications locales restent protégées)
            </p>
            <p className="text-[11px] text-slate-600 break-words">{syncErrorMsg}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportWorkspace}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
            >
              Sauvegarde JSON
            </button>
            {cloudUser && (
              <button
                type="button"
                onClick={handleCloudPush}
                disabled={cloudSyncStatus === 'syncing'}
                className="text-xs font-bold text-sky-700 hover:text-sky-900 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                Réessayer
              </button>
            )}
            <button
              type="button"
              onClick={() => setSyncErrorMsg(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeRoute === 'launcher' && (
          <LauncherView
            apps={apps}
            recentUsedAppIds={recentUsedAppIds}
            onLaunchApp={handleLaunchApp}
            onDeepNavigate={handleDeepNavigate}
            onOpenMethodology={() => navigateTo('methodology', null, false)}
            onOpenCompany={(tab) => {
              if (tab) {
                setCompanyInitialTab(tab);
                setCompanyTabNonce((n) => n + 1);
              }
              navigateTo('company', null, false);
            }}
            onOpenNozzleBench={() => navigateTo('nozzle-heating-bench', null, false)}
            onOpenAddApp={() => {
              setEditingApp(null);
              setAddModalOpen(true);
            }}
            onEditApp={(app) => {
              setEditingApp(app);
              setAddModalOpen(true);
            }}
            onDeleteApp={handleDeleteApp}
            onTogglePin={handleTogglePin}
            onCopyStandaloneLink={(app) => {
              const fullUrl = `${window.location.origin}${window.location.pathname}${buildAppUrl(app, true)}`;
              navigator.clipboard?.writeText(fullUrl);
              showToast(`Lien autonome copié pour "${app.title}".`);
            }}
            onExportWorkspace={handleExportWorkspace}
            onImportWorkspace={handleImportWorkspace}
            onShareWorkspaceUrl={handleShareWorkspaceUrl}
          />
        )}

        {activeRoute === 'interactive-product' && (
          <InteractiveProductView
            initialStudy={studyToLoad}
            savedStudies={studies}
            onSaveStudy={handleSaveStudy}
            onSendToModeler={(preset) => {
              setModelerPreset(preset);
              navigateTo('modeler-3d');
            }}
            onSendToDilatation={(tempFinalC, label) => {
              setDilatationPreset({ tempFinalC, label });
              navigateTo('dilatation');
            }}
          />
        )}

        {activeRoute === 'hotrunner-ranges' && (
          <HotRunnerRangesView
            onOpenInteractiveProduct={() => navigateTo('interactive-product', null, false)}
            onSendPlateToDilatation={(lengthMm, label) => {
              setDilatationPreset({ tempFinalC: 260, lengthMm, label });
              navigateTo('dilatation');
            }}
          />
        )}

        {activeRoute === 'hotrunner-glossary' && (
          <HotRunnerGlossaryView
            onOpenRanges={() => navigateTo('hotrunner-ranges', null, false)}
            onOpenInteractiveProduct={() => navigateTo('interactive-product', null, false)}
            onOpenCompanyMachines={() => {
              setCompanyInitialTab('machines');
              setCompanyTabNonce((n) => n + 1);
              navigateTo('company', null, false);
            }}
          />
        )}

        {activeRoute === 'dilatation' && (
          <DilatationView
            initialPreset={dilatationPreset}
            records={dilatationRecords}
            onSaveRecord={handleSaveDilatation}
            onDeleteRecord={handleDeleteDilatation}
          />
        )}

        {activeRoute === 'thermobar' && (
          <ThermoBarView
            onSendToDilatation={(tempFinalC, lengthMm, label) => {
              setDilatationPreset({ tempFinalC, lengthMm, label });
              navigateTo('dilatation');
            }}
            onOpenTorque={() => navigateTo('torque', null, false)}
            onOpenBending={() => navigateTo('bending', null, false)}
          />
        )}

        {activeRoute === 'torque' && (
          <TorqueCalcView
            onSendToDilatation={(tempFinalC, lengthMm, label) => {
              setDilatationPreset({ tempFinalC, lengthMm, label });
              navigateTo('dilatation');
            }}
            onOpenThermoBar={() => navigateTo('thermobar', null, false)}
            onOpenBending={() => navigateTo('bending', null, false)}
          />
        )}

        {activeRoute === 'bending' && (
          <TubeBendingView
            onSendToDilatation={(tempFinalC, lengthMm, label) => {
              setDilatationPreset({ tempFinalC, lengthMm, label });
              navigateTo('dilatation');
            }}
            onOpenThermoBar={() => navigateTo('thermobar', null, false)}
            onOpenTorque={() => navigateTo('torque', null, false)}
            onOpenLzBending={() => navigateTo('lz-bending', null, false)}
          />
        )}

        {activeRoute === 'lz-bending' && (
          <LzBendingSimView
            onSendToDilatation={(tempFinalC, lengthMm, label) => {
              setDilatationPreset({ tempFinalC, lengthMm, label });
              navigateTo('dilatation');
            }}
            onOpenThermoBar={() => navigateTo('thermobar', null, false)}
            onOpenTorque={() => navigateTo('torque', null, false)}
            onOpenBending={() => navigateTo('bending', null, false)}
          />
        )}

        {activeRoute === 'nozzle-heating-bench' && (
          <NozzleHeatingBenchView
            initialTab={benchInitialTab}
            tabNonce={benchTabNonce}
            onSendToDilatation={(tempFinalC, lengthMm, label) => {
              setDilatationPreset({ tempFinalC, lengthMm, label });
              navigateTo('dilatation');
            }}
            onOpenLzBending={() => navigateTo('lz-bending', null, false)}
            onOpenInteractiveProduct={() => navigateTo('interactive-product', null, false)}
          />
        )}

        {activeRoute === 'safety-stock' && (
          <SafetyStockView
            onOpenOperations={() => navigateTo('operations', null, false)}
            onOpenInteractiveProduct={() => navigateTo('interactive-product', null, false)}
          />
        )}

        {activeRoute === 'modeler-3d' && (
          <Modeler3DView
            initialPreset={modelerPreset}
            onSendLengthToDilatation={(lengthMm, label) => {
              setDilatationPreset({ tempFinalC: 260, lengthMm, label: `${label} (${lengthMm} mm)` });
              navigateTo('dilatation');
            }}
            onOpenBumperInjection={() => navigateTo('injection-3d', null, false)}
          />
        )}

        {activeRoute === 'injection-3d' && <BumperInjection3DView />}

        {activeRoute === 'rheology' && <RheologySimulatorView />}

        {activeRoute === 'operations' && (
          <OperationsHubView
            initialTab={opsInitialTab}
            tabNonce={opsTabNonce}
            state={opsState}
            studies={studies}
            onChangeState={setOpsState}
            onResetState={() => {
              setOpsState(DEFAULT_OPERATIONS_STATE);
              showToast('Données Ordonnancement & Logistique réinitialisées.');
            }}
          />
        )}

        {activeRoute === 'my-scope' && (
          <MyRolePerimeterView
            onNavigate={(route) => navigateTo(route, null, false)}
          />
        )}

        {activeRoute === 'cv-profile' && (
          <PersonalCvView
            initialTab={cvInitialNav.tab}
            initialSituationId={cvInitialNav.situationId}
            tabNonce={cvInitialNav.nonce}
            onNavigate={(route) => navigateTo(route, null, false)}
            onOpenCompanyTab={(tab) => {
              setCompanyInitialTab(tab);
              setCompanyTabNonce((n) => n + 1);
              navigateTo('company', null, false);
            }}
          />
        )}

        {activeRoute === 'job-tracker' && (
          <JobSearchView
            key={`${jobInitialTab}-${jobTabNonce}`}
            jobs={jobOffers}
            onChangeJobs={setJobOffers}
            companies={targetCompanies}
            onChangeCompanies={setTargetCompanies}
            onResetCompanies={() => {
              setTargetCompanies(INITIAL_TARGET_COMPANIES);
              showToast('Liste des entreprises à suivre réinitialisée.');
            }}
            initialTab={jobInitialTab}
            onOpenSituation={(situationId) => {
              setCvInitialNav({
                tab: 'situations',
                situationId,
                nonce: Date.now() + Math.random(),
              });
              navigateTo('cv-profile', null, false);
            }}
            onOpenCalendar={() => navigateTo('unified-calendar', null, false)}
            onResetJobs={() => {
              setJobOffers(normalizeJobRelanceDates(INITIAL_JOB_OFFERS));
              showToast('Tableau de candidatures restauré (base à jour).');
            }}
            onExportWorkspace={handleExportWorkspace}
            onImportWorkspace={handleImportWorkspace}
          />
        )}

        {activeRoute === 'unified-calendar' && (
          <UnifiedCalendarView
            key={`${calendarInitialTab}-${calendarTabNonce}`}
            jobs={jobOffers}
            watchedCompanies={targetCompanies}
            plannerTasks={tasks}
            customEvents={calendarEvents}
            onChangeCustomEvents={setCalendarEvents}
            todos={todos}
            onChangeTodos={setTodos}
            memos={memos}
            onChangeMemos={setMemos}
            initialTab={calendarInitialTab}
            initialWidgetMode={initialUrl.widget}
            onOpenJobTracker={() => navigateTo('job-tracker', null, false)}
            onExportWorkspace={handleExportWorkspace}
            onImportWorkspace={handleImportWorkspace}
          />
        )}

        {activeRoute === 'methodology' && (
          <MethodologyView
            initialNav={methodologyInitialNav}
            onNavigate={(route) => navigateTo(route, null, false)}
          />
        )}

        {activeRoute === 'quality-iso' && (
          <QualityIsoView
            initialTab={qualityInitialNav.tab}
            initialStandardId={qualityInitialNav.standardId}
            tabNonce={qualityInitialNav.nonce}
            onNavigate={(route) => navigateTo(route, null, false)}
          />
        )}

        {activeRoute === 'a3-management' && (
          <A3ManagementView
            initialTab={a3InitialNav.tab}
            initialSheetId={a3InitialNav.sheetId}
            tabNonce={a3InitialNav.nonce}
            onNavigate={(route) => navigateTo(route, null, false)}
          />
        )}

        {activeRoute === 'company' && (
          <CompanyAndEnergyView
            initialTab={companyInitialTab}
            tabNonce={companyTabNonce}
            onOpenInteractiveProduct={() => navigateTo('interactive-product')}
            onOpenDilatation={() => navigateTo('dilatation')}
          />
        )}

        {activeRoute === 'company-finance' && <CompanyManagementView />}

        {activeRoute === 'industry-40' && (
          <Industry40View
            state={industry40State}
            onChangeState={setIndustry40State}
            onResetState={() => {
              setIndustry40State(DEFAULT_INDUSTRY40_STATE);
              showToast('Capteurs & machines Industrie 4.0 réinitialisés.');
            }}
          />
        )}

        {activeRoute === 'planner' && (
          <PlannerView
            tasks={tasks}
            studies={studies}
            onAddTask={(task) => setTasks((prev) => [task, ...prev])}
            onUpdateTask={(task) =>
              setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)))
            }
            onDeleteTask={(id) =>
              setTasks((prev) => prev.filter((t) => t.id !== id))
            }
          />
        )}

        {activeRoute === 'custom-app' && activeCustomApp && (
          <CustomAppView
            app={activeCustomApp}
            onBack={() => navigateTo('launcher', null, false)}
            onEdit={(app) => {
              setEditingApp(app);
              setAddModalOpen(true);
            }}
          />
        )}
      </main>

      <AddAppModal
        isOpen={addModalOpen}
        editingApp={editingApp}
        onClose={() => {
          setAddModalOpen(false);
          setEditingApp(null);
        }}
        onSave={handleSaveApp}
      />
    </div>
  );
}

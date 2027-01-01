import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Globe,
  Hourglass,
  Link2,
  Loader2,
  Mail,
  MapPin,
  MessageSquareText,
  PauseCircle,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  Video,
  X,
  XCircle,
  Phone,
} from 'lucide-react';
import handBallActionImg from '../assets/hand-ball-action.png?inline';
import { ENGINEERING_SITUATIONS } from '../data/cvProfileData';
import {
  addDaysIso,
  clampToRelanceWorkday,
  computeAutoRelanceDate,
  computePrimaryInterviewDate,
  diffDaysIso,
  exportJobsToCsv,
  formatFrDate,
  getCompanyWatchStatus,
  getEffectiveInterviews,
  getEffectiveNextStep,
  getIsoWeekday,
  getJobFollowUpAlert,
  getJobTurnState,
  getNextActiveInterview,
  getRelanceTimeSlot,
  isJobClosedStatus,
  isJobFilledStatus,
  isJobIgnoredStatus,
  isJobNegativeStatus,
  isJobRelanceDone,
  isJobSentOrInProgressStatus,
  isJobSnoozedOrIgnoredStatus,
  isJobStandbyStatus,
  JOB_INTERVIEW_MODE_OPTIONS,
  JOB_INTERVIEW_STATUS_OPTIONS,
  JOB_STATUS_OPTIONS,
  parseJobsFromCsv,
} from '../data/jobSearchData';
import {
  analyzeJobAdTextLocally,
  reanalyzeJobFromStoredFields,
  type AnalyzedJobPayload,
} from '../utils/localJobAnalyzer';
import { JobChannelsWatchPanel } from './JobChannelsWatchPanel';
import {
  type JobChannelConfig,
  computeChannelWatchList,
  detectJobChannelFromUrl,
  getChannelBadgeClasses,
  getEffectiveJobChannel,
  loadJobChannelsFromStorage,
  saveJobChannelsToStorage,
} from '../data/jobChannelsData';
import type {
  JobApplicationRecord,
  JobApplicationStatus,
  JobInterviewMode,
  JobInterviewRound,
  JobInterviewStatus,
  TargetCompanyWatch,
} from '../types/app';

export type JobTrackerTabId =
  | 'ranking'
  | 'excel'
  | 'stats'
  | 'companies'
  | 'channels'
  | 'submit'
  | 'planning';
type ApplicationBucketFilter = 'all' | 'to_apply' | 'sent' | 'standby';
type CompanyBucketFilter = 'all' | 'due' | 'favorites';

interface JobSearchViewProps {
  jobs: JobApplicationRecord[];
  onChangeJobs: (jobs: JobApplicationRecord[]) => void;
  companies: TargetCompanyWatch[];
  onChangeCompanies: (companies: TargetCompanyWatch[]) => void;
  onResetCompanies?: () => void;
  onOpenSituation: (situationId: string) => void;
  onOpenCalendar?: () => void;
  onResetJobs?: () => void;
  onExportWorkspace?: () => void;
  onImportWorkspace?: (file: File) => void;
  initialTab?: JobTrackerTabId;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1).replace('.', ',');
}

function formatShortDate(iso: string): string {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function formatCardNextStepCompact(
  label: string,
  detail: string,
  entreprise: string
): string {
  const escapedCompany = entreprise.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripCompany = (text: string) =>
    escapedCompany
      ? text
          .replace(new RegExp(`\\s*\\(?${escapedCompany}\\)?`, 'gi'), '')
          .replace(/\s{2,}/g, ' ')
          .trim()
      : text.trim();

  const shortLabel = stripCompany(label)
    .replace(/^Préparer\s*&\s*envoyer candidature$/i, 'À préparer & envoyer')
    .replace(/^Relancer$/i, 'Relance');

  const shortDetail = stripCompany(detail)
    .replace(/^Prévues?\s+/i, '')
    .replace(/\s+(?:apr\.-midi|matin)\b/gi, '')
    .replace(/(\d{2}\/\d{2})\/\d{4}/g, '$1')
    .replace(/\s*—\s*à passer en Attente retour/gi, ' · à valider');

  if (!shortDetail) return shortLabel;
  return `${shortLabel} · ${shortDetail}`;
}

function sanitizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getStatusTextClass(status: JobApplicationStatus): string {
  switch (status) {
    case 'Entretien':
    case 'Offre reçue':
      return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    case 'À relancer':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'Envoyée':
      return 'text-sky-800 bg-sky-50 border-sky-200';
    case 'À postuler':
      return 'text-indigo-800 bg-indigo-50 border-indigo-200';
    case 'Standby':
    case 'En pause / Plus tard':
      return 'text-violet-800 bg-violet-50 border-violet-200';
    case 'Pas intéressé':
    case 'NÉGATIF':
    case 'Poste pourvu':
    case 'Hors sujet':
      return 'text-slate-500 bg-slate-100 border-slate-200';
    default:
      return 'text-slate-700 bg-slate-50 border-slate-200';
  }
}

function getApplicationPhaseSummary(
  job: JobApplicationRecord,
  todayIso?: string
): {
  isSent: boolean;
  label: string;
  subLabel: string;
  toneClass: string;
} {
  const effectiveRounds = getEffectiveInterviews(job, todayIso).filter(
    (r) => r.status !== 'Annulé'
  );
  const nextInt = getNextActiveInterview(job, todayIso);
  if (job.statut === 'Offre reçue') {
    return {
      isSent: true,
      label: 'Offre reçue',
      subLabel: job.dateEntretien
        ? `Suite entretien ${formatShortDate(job.dateEntretien)}`
        : 'Proposition en cours',
      toneClass: 'text-emerald-700',
    };
  }
  if (job.statut === 'Entretien' || effectiveRounds.length > 0 || job.dateEntretien) {
    const countLabel =
      effectiveRounds.length > 1 ? `Entretiens (${effectiveRounds.length} tours)` : 'Entretien';
    const lastCompletedOrAwaiting = [...effectiveRounds]
      .reverse()
      .find((r) => r.status === 'Attente retour' || r.status === 'Effectué');
    const subParts: string[] = [];
    if (nextInt) {
      subParts.push(
        nextInt.date ? `Tour ${nextInt.round} le ${formatShortDate(nextInt.date)}` : `Tour ${nextInt.round} (date à conf.)`
      );
      if (nextInt.time) subParts.push(nextInt.time);
      if (nextInt.mode && nextInt.mode !== 'À confirmer') subParts.push(nextInt.mode);
    } else if (lastCompletedOrAwaiting) {
      const dateStr = lastCompletedOrAwaiting.date
        ? ` (${formatShortDate(lastCompletedOrAwaiting.date)})`
        : '';
      subParts.push(
        lastCompletedOrAwaiting.status === 'Attente retour'
          ? `Tour ${lastCompletedOrAwaiting.round} fait${dateStr} · en attente de retour`
          : `Tour ${lastCompletedOrAwaiting.round} effectué${dateStr}`
      );
    } else if (job.dateEntretien) {
      subParts.push(`Prévu le ${formatShortDate(job.dateEntretien)}`);
    } else {
      subParts.push('Déjà postulé');
    }
    return {
      isSent: true,
      label: countLabel,
      subLabel: subParts.join(' · '),
      toneClass: 'text-emerald-700',
    };
  }
  if (job.statut === 'À relancer') {
    return {
      isSent: true,
      label: 'Déjà postulé · À relancer',
      subLabel: job.dateEnvoi ? `Envoyée le ${job.dateEnvoi}` : 'Relance à faire',
      toneClass: 'text-amber-700',
    };
  }
  if (job.statut === 'Envoyée') {
    return {
      isSent: true,
      label: 'Déjà postulé',
      subLabel: job.dateEnvoi ? `Envoyée le ${job.dateEnvoi}` : 'Date d’envoi à préciser',
      toneClass: 'text-sky-700',
    };
  }
  if (isJobStandbyStatus(job.statut)) {
    const rDate = job.dateRappelStandby || job.prochaineEtapeDate;
    return {
      isSent: false,
      label: 'Standby (temporisée)',
      subLabel: rDate ? `Rappel le ${formatFrDate(rDate)}` : 'Date de rappel à fixer',
      toneClass: 'text-violet-700',
    };
  }
  if (job.statut === 'Pas intéressé') {
    return {
      isSent: false,
      label: 'Pas intéressé',
      subLabel: 'Écartée du suivi actif',
      toneClass: 'text-slate-500',
    };
  }
  if (isJobClosedStatus(job.statut)) {
    return {
      isSent: Boolean(job.dateEnvoi),
      label: job.statut,
      subLabel: job.dateEnvoi ? `Envoyée le ${job.dateEnvoi}` : 'Dossier clos',
      toneClass: 'text-slate-500',
    };
  }
  return {
    isSent: false,
    label: job.statut === 'À postuler' ? 'À postuler (pas envoyé)' : 'À analyser (pas envoyé)',
    subLabel: 'Candidature non envoyée',
    toneClass: 'text-indigo-700',
  };
}

export function JobSearchView({
  jobs,
  onChangeJobs,
  companies,
  onChangeCompanies,
  onResetCompanies,
  onOpenSituation,
  onOpenCalendar,
  onResetJobs,
  onExportWorkspace,
  onImportWorkspace,
  initialTab = 'ranking',
}: JobSearchViewProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const jsonBackupInputRef = useRef<HTMLInputElement>(null);
  const csvImportInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<JobTrackerTabId>(initialTab);
  const [hideClosed, setHideClosed] = useState(true);
  const [hideIgnored, setHideIgnored] = useState(true);
  const [bucketFilter, setBucketFilter] = useState<ApplicationBucketFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [channelFilter, setChannelFilter] = useState<string>('ALL');
  const [jobChannels, setJobChannels] = useState<JobChannelConfig[]>(() =>
    loadJobChannelsFromStorage()
  );
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id ?? '');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [hasUnsavedEdit, setHasUnsavedEdit] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Selected job AI rescan (URL or pasted text fallback)
  const [showRescanBox, setShowRescanBox] = useState(false);
  const [rescanText, setRescanText] = useState('');
  const [isRescanning, setIsRescanning] = useState(false);
  const [rescanError, setRescanError] = useState<string | null>(null);
  const [rescanNeedsManualText, setRescanNeedsManualText] = useState(false);
  const [rescanSuccess, setRescanSuccess] = useState<string | null>(null);

  // Target companies watch state
  const [companyFilter, setCompanyFilter] = useState<CompanyBucketFilter>('all');
  const [companySearch, setCompanySearch] = useState('');
  const [showAddCompanyForm, setShowAddCompanyForm] = useState(false);
  const [confirmClearCompanies, setConfirmClearCompanies] = useState(false);
  const [cName, setCName] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cLocations, setCLocations] = useState('');
  const [cSector, setCSector] = useState('');
  const [cFreq, setCFreq] = useState('14');
  const [cLastChecked, setCLastChecked] = useState('');
  const [cWhyGoodFit, setCWhyGoodFit] = useState('');

  // AI Submit state
  const [submitUrl, setSubmitUrl] = useState('');
  const [submitText, setSubmitText] = useState('');
  const [autoPlanRelance, setAutoPlanRelance] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeWarning, setAnalyzeWarning] = useState<string | null>(null);
  const [submitNeedsManualText, setSubmitNeedsManualText] = useState(false);
  const [lastCreatedJobId, setLastCreatedJobId] = useState<string | null>(null);
  const [lastAnalysisMode, setLastAnalysisMode] = useState<'gemini' | 'local' | null>(null);

  // Manual entry state
  const [manualOpen, setManualOpen] = useState(true);
  const [mEntreprise, setMEntreprise] = useState('');
  const [mPoste, setMPoste] = useState('');
  const [mAdresse, setMAdresse] = useState('');
  const [mDistance, setMDistance] = useState('');
  const [mContrat, setMContrat] = useState('CDI');
  const [mSalaire, setMSalaire] = useState('');
  const [mLien, setMLien] = useState('');
  const [mCanal, setMCanal] = useState('');
  const [mScore, setMScore] = useState('7.5');
  const [mStatut, setMStatut] = useState<JobApplicationStatus>('À postuler');
  const [mDateEnvoi, setMDateEnvoi] = useState('');
  const [mNotes, setMNotes] = useState('');

  const updateJobChannels = (next: JobChannelConfig[]) => {
    setJobChannels(next);
    saveJobChannelsToStorage(next);
  };

  const channelWatchList = useMemo(
    () => computeChannelWatchList(jobChannels, jobs, todayIso),
    [jobChannels, jobs, todayIso]
  );

  const overdueChannels = useMemo(
    () =>
      channelWatchList
        .filter((c) => c.status === 'due')
        .sort((a, b) => (b.daysSince ?? 0) - (a.daysSince ?? 0)),
    [channelWatchList]
  );

  const channelNameOptions = useMemo(() => {
    const names = jobChannels.map((c) => c.name);
    for (const j of jobs) {
      const eff = getEffectiveJobChannel(j);
      if (eff && !names.includes(eff)) names.push(eff);
    }
    return names;
  }, [jobChannels, jobs]);

  const handleMarkChannelCheckedToday = (channelId: string) => {
    const next = jobChannels.map((c) =>
      c.id === channelId ? { ...c, manualLastCheckedDate: todayIso } : c
    );
    updateJobChannels(next);
    const label = jobChannels.find((c) => c.id === channelId)?.name ?? 'Site';
    setSavedNotice(`${label} marqué comme vérifié aujourd'hui ✓`);
  };

  const handleUpdateChannel = (
    channelId: string,
    patch: Partial<JobChannelConfig>
  ) => {
    const next = jobChannels.map((c) => (c.id === channelId ? { ...c, ...patch } : c));
    updateJobChannels(next);
  };

  const handleAddChannel = (entry: {
    name: string;
    url: string;
    checkFrequencyDays: number;
  }) => {
    const cleanName = entry.name.trim();
    if (!cleanName) return;
    if (
      jobChannels.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())
    ) {
      setSavedNotice(`Le site « ${cleanName} » existe déjà dans votre suivi.`);
      return;
    }
    const created: JobChannelConfig = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      url: entry.url.trim(),
      checkFrequencyDays: Math.max(1, Math.min(90, entry.checkFrequencyDays || 7)),
      manualLastCheckedDate: '',
      isCustom: true,
    };
    updateJobChannels([...jobChannels, created]);
    setSavedNotice(`Site « ${cleanName} » ajouté au suivi ✓`);
  };

  const handleDeleteChannel = (channelId: string) => {
    updateJobChannels(jobChannels.filter((c) => c.id !== channelId));
  };

  const situationsById = useMemo(
    () => new Map(ENGINEERING_SITUATIONS.map((s) => [s.id, s])),
    []
  );

  // Statistics & upcoming next steps for top actionable recap
  const stats = useMemo(() => {
    const closed = jobs.filter((j) => isJobClosedStatus(j.statut));
    const standby = jobs.filter((j) => isJobStandbyStatus(j.statut));
    const ignored = jobs.filter((j) => isJobIgnoredStatus(j.statut));
    const snoozedOrIgnored = jobs.filter((j) => isJobSnoozedOrIgnoredStatus(j.statut));
    const active = jobs.filter(
      (j) => !isJobClosedStatus(j.statut) && !isJobSnoozedOrIgnoredStatus(j.statut)
    );
    const toApply = active
      .filter((j) => !isJobSentOrInProgressStatus(j.statut))
      .sort((a, b) => b.scoreSur10 - a.scoreSur10);
    const sent = active.filter((j) => isJobSentOrInProgressStatus(j.statut));
    const best = active.reduce((max, j) => (j.scoreSur10 > max ? j.scoreSur10 : max), 0);
    const avgScore =
      active.length > 0
        ? active.reduce((sum, j) => sum + j.scoreSur10, 0) / active.length
        : 0;
    const actionPool = [...active, ...standby];
    const alerts = actionPool
      .map((j) => ({ job: j, alert: getJobFollowUpAlert(j, todayIso) }))
      .filter((x) => x.alert.level !== 'none');
    const nextActionItems = actionPool
      .map((j) => ({ job: j, step: getEffectiveNextStep(j, todayIso) }))
      .filter(
        (x): x is { job: JobApplicationRecord; step: NonNullable<ReturnType<typeof getEffectiveNextStep>> } =>
          Boolean(
            x.step &&
              (x.step.kind === 'relance' ||
                x.step.kind === 'interview' ||
                (x.step.kind === 'standby' && x.step.date) ||
                x.step.date)
          )
      )
      .sort((a, b) => {
        const da = a.step.date || '9999-12-31';
        const db = b.step.date || '9999-12-31';
        return da.localeCompare(db);
      });
    const missingParuCount = active.filter((j) => !j.dateParution).length;
    const interviews = active.filter(
      (j) =>
        j.statut === 'Entretien' ||
        Boolean(j.dateEntretien) ||
        getEffectiveInterviews(j, todayIso).some((r) => r.status !== 'Annulé')
    ).length;
    const sentWaiting = active.filter(
      (j) => j.statut === 'Envoyée' || j.statut === 'À relancer'
    );
    const sentRelanceDoneCount = sentWaiting.filter((j) =>
      isJobRelanceDone(j, todayIso)
    ).length;
    const sentRelanceTodoCount = sentWaiting.length - sentRelanceDoneCount;
    const interviewsEver = jobs.filter(
      (j) =>
        Boolean(j.dateEntretien) ||
        j.statut === 'Entretien' ||
        j.statut === 'Offre reçue' ||
        getEffectiveInterviews(j, todayIso).some((r) => r.status !== 'Annulé')
    );
    const filled = jobs.filter((j) => isJobFilledStatus(j.statut));
    const filledAfterApplyCount = filled.filter((j) => Boolean(j.dateEnvoi)).length;
    const filledBeforeApplyCount = filled.length - filledAfterApplyCount;
    const negative = jobs.filter((j) => isJobNegativeStatus(j.statut));
    const offTopic = jobs.filter((j) => j.statut === 'Hors sujet');
    const totalSentEverList = jobs.filter(
      (j) =>
        j.statut !== 'Pas intéressé' &&
        j.statut !== 'Hors sujet' &&
        (Boolean(j.dateEnvoi) ||
          isJobSentOrInProgressStatus(j.statut) ||
          isJobNegativeStatus(j.statut))
    );
    const evaluatedSentList = totalSentEverList.filter(
      (j) => !isJobFilledStatus(j.statut)
    );
    const totalSentEverCount = totalSentEverList.length;
    const evaluatedSentCount = evaluatedSentList.length;
    const negativeRatePct =
      evaluatedSentCount > 0 ? Math.round((negative.length / evaluatedSentCount) * 100) : 0;
    const interviewRatePct =
      evaluatedSentCount > 0
        ? Math.round((interviewsEver.length / evaluatedSentCount) * 100)
        : 0;
    const pendingRatePct =
      evaluatedSentCount > 0
        ? Math.round((sentWaiting.length / evaluatedSentCount) * 100)
        : 0;
    return {
      total: jobs.length,
      activeCount: active.length,
      toApplyCount: toApply.length,
      topToApply: toApply[0] ?? null,
      sentCount: sent.length,
      sentWaitingCount: sentWaiting.length,
      sentRelanceDoneCount,
      sentRelanceTodoCount,
      interviewsEverCount: interviewsEver.length,
      interviewRatePct,
      pendingRatePct,
      standbyCount: standby.length,
      ignoredCount: ignored.length,
      snoozedOrIgnoredCount: snoozedOrIgnored.length,
      closedCount: closed.length,
      filledCount: filled.length,
      filledAfterApplyCount,
      filledBeforeApplyCount,
      negativeCount: negative.length,
      offTopicCount: offTopic.length,
      totalSentEverCount,
      evaluatedSentCount,
      negativeRatePct,
      bestScore: best,
      avgScore,
      alerts,
      nextActionItems,
      missingParuCount,
      urgentCount: alerts.filter((a) => a.alert.level === 'urgent').length,
      interviews,
    };
  }, [jobs, todayIso]);

  // Filtered & Ranked jobs for Classement tab
  const rankedJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...jobs]
      .filter((j) => {
        if (bucketFilter === 'standby') {
          if (!isJobStandbyStatus(j.statut)) return false;
        } else {
          if (hideClosed && isJobClosedStatus(j.statut)) return false;
          if (hideIgnored && isJobSnoozedOrIgnoredStatus(j.statut)) return false;
        }
        if (bucketFilter === 'to_apply') {
          if (
            isJobClosedStatus(j.statut) ||
            isJobSnoozedOrIgnoredStatus(j.statut) ||
            isJobSentOrInProgressStatus(j.statut)
          ) {
            return false;
          }
        }
        if (bucketFilter === 'sent') {
          if (!isJobSentOrInProgressStatus(j.statut)) return false;
        }
        if (q) {
          const blob = `${j.entreprise} ${j.poste} ${j.adresse} ${j.descriptionRapide} ${j.notes} ${j.matchingSkills.join(' ')}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.scoreSur10 !== a.scoreSur10) return b.scoreSur10 - a.scoreSur10;
        return a.excelOrder - b.excelOrder;
      });
  }, [jobs, hideClosed, hideIgnored, bucketFilter, searchQuery]);

  // Filtered jobs for Excel tab
  const excelJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const hasExplicitStatusFilter = statusFilter !== 'ALL';
    return [...jobs]
      .filter((j) => {
        if (hasExplicitStatusFilter) {
          if (j.statut !== statusFilter) return false;
        } else if (bucketFilter === 'standby') {
          if (!isJobStandbyStatus(j.statut)) return false;
        } else {
          if (hideClosed && isJobClosedStatus(j.statut)) return false;
          if (hideIgnored && isJobSnoozedOrIgnoredStatus(j.statut)) return false;
        }
        if (bucketFilter === 'to_apply' && isJobSentOrInProgressStatus(j.statut)) return false;
        if (bucketFilter === 'sent' && !isJobSentOrInProgressStatus(j.statut)) return false;
        if (channelFilter !== 'ALL') {
          if (getEffectiveJobChannel(j) !== channelFilter) return false;
        }
        if (q) {
          const blob = `${j.entreprise} ${j.poste} ${j.adresse} ${j.descriptionPoste} ${j.contact} ${j.notes} ${getEffectiveJobChannel(j)}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.excelOrder - b.excelOrder);
  }, [jobs, hideClosed, hideIgnored, bucketFilter, statusFilter, channelFilter, searchQuery]);

  const selectedJob = useMemo(() => {
    return (
      jobs.find((j) => j.id === selectedJobId) ??
      rankedJobs[0] ??
      jobs[0] ??
      null
    );
  }, [jobs, rankedJobs, selectedJobId]);

  const selectJob = (id: string) => {
    setSelectedJobId(id);
    setShowRescanBox(false);
    setRescanText('');
    setRescanError(null);
    setRescanNeedsManualText(false);
    setRescanSuccess(null);
  };

  const openCleanSubmitForm = () => {
    setLastCreatedJobId(null);
    setLastAnalysisMode(null);
    setAnalyzeError(null);
    setAnalyzeWarning(null);
    setSubmitNeedsManualText(false);
    setSubmitUrl('');
    setSubmitText('');
    setMEntreprise('');
    setMPoste('');
    setMAdresse('');
    setMDistance('');
    setMContrat('CDI');
    setMSalaire('');
    setMLien('');
    setMCanal('');
    setMScore('7.5');
    setMStatut('À postuler');
    setMDateEnvoi('');
    setMNotes('');
    setActiveTab('submit');
  };

  const handleSaveExplicit = (contextLabel?: string) => {
    onChangeJobs([...jobs]);
    onChangeCompanies([...companies]);
    const nowTime = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setHasUnsavedEdit(false);
    if (showRescanBox && rescanText.trim().length >= 15) {
      setSavedNotice(
        `Modifications enregistrées à ${nowTime}. Pensez à cliquer sur « Analyser ce texte » ci-dessous pour extraire salaire et lieu du texte collé.`
      );
      return;
    }
    setSavedNotice(
      contextLabel
        ? `${contextLabel} enregistré à ${nowTime}`
        : `Modifications enregistrées à ${nowTime}`
    );
  };

  const updateJob = (id: string, patch: Partial<JobApplicationRecord>) => {
    onChangeJobs(jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)));
    setHasUnsavedEdit(true);
    setSavedNotice(null);
  };

  const deleteJob = (id: string) => {
    onChangeJobs(jobs.filter((j) => j.id !== id));
    if (selectedJobId === id) {
      selectJob('');
    }
    setHasUnsavedEdit(false);
    setSavedNotice('Offre supprimée');
  };

  const handleToggleIgnoreJob = (job: JobApplicationRecord) => {
    const currentlyIgnored = isJobIgnoredStatus(job.statut);
    if (currentlyIgnored) {
      const restoredStatus: JobApplicationStatus = job.dateEnvoi ? 'Envoyée' : 'À postuler';
      updateJob(job.id, { statut: restoredStatus });
    } else {
      updateJob(job.id, { statut: 'Pas intéressé' });
    }
  };

  const handleToggleFilledJob = (job: JobApplicationRecord) => {
    const currentlyFilled = isJobFilledStatus(job.statut);
    if (currentlyFilled) {
      const restoredStatus: JobApplicationStatus = job.dateEnvoi ? 'Envoyée' : 'À postuler';
      updateJob(job.id, { statut: restoredStatus });
      setSavedNotice(`Offre ${job.entreprise} réactivée (${restoredStatus}).`);
    } else {
      const dateTag = formatFrDate(todayIso);
      const marker = `Annonce retirée / poste pourvu (${dateTag})`;
      const nextNotes = job.notes?.toLowerCase().includes('poste pourvu')
        ? job.notes
        : job.notes
        ? `${job.notes} · ${marker}`
        : marker;
      updateJob(job.id, {
        statut: 'Poste pourvu',
        prochaineEtapeDate: job.prochaineEtapeDate || todayIso,
        prochaineEtapeLabel: 'Poste pourvu',
        notes: nextNotes,
      });
      if (activeTab === 'ranking' && !hideClosed) {
        setHideClosed(true);
      }
      setSavedNotice(
        `« ${job.entreprise} » classée Poste pourvu / annonce retirée (retirée de la liste active, comptée hors refus profil).`
      );
    }
  };

  const handleToggleNegativeJob = (job: JobApplicationRecord) => {
    const currentlyNegative = isJobNegativeStatus(job.statut);
    if (currentlyNegative) {
      const restoredStatus: JobApplicationStatus = job.dateEnvoi ? 'Envoyée' : 'À postuler';
      updateJob(job.id, { statut: restoredStatus });
      setSavedNotice(`Offre ${job.entreprise} réactivée (${restoredStatus}).`);
    } else {
      const dateTag = formatFrDate(todayIso);
      const marker = `NÉGATIF (retour du ${dateTag} · hors poste pourvu)`;
      const nextNotes = job.notes?.toUpperCase().includes('NÉGATIF')
        ? job.notes
        : job.notes
        ? `${job.notes} · ${marker}`
        : marker;
      updateJob(job.id, {
        statut: 'NÉGATIF',
        prochaineEtapeDate:
          job.prochaineEtapeDate && job.prochaineEtapeDate <= todayIso
            ? job.prochaineEtapeDate
            : todayIso,
        prochaineEtapeLabel: 'Réponse négative',
        notes: nextNotes,
      });
      if (activeTab === 'ranking' && !hideClosed) {
        setHideClosed(true);
      }
      setSavedNotice(
        `« ${job.entreprise} » classée NÉGATIF (non retenu hors poste pourvu, comptée dans vos stats).`
      );
    }
  };

  const handleToggleStandbyJob = (job: JobApplicationRecord, reminderDate?: string) => {
    const currentlyStandby = isJobStandbyStatus(job.statut);
    if (currentlyStandby && !reminderDate) {
      const restoredStatus: JobApplicationStatus = job.dateEnvoi ? 'Envoyée' : 'À postuler';
      updateJob(job.id, { statut: restoredStatus });
    } else {
      const targetDate = reminderDate
        ? clampToRelanceWorkday(reminderDate)
        : job.dateRappelStandby
        ? clampToRelanceWorkday(job.dateRappelStandby)
        : computeAutoRelanceDate(todayIso, 7);
      updateJob(job.id, {
        statut: 'Standby',
        dateRappelStandby: targetDate,
        prochaineEtapeDate: targetDate,
        prochaineEtapeLabel: `Rappel Standby ${job.entreprise}`,
      });
    }
  };

  const handleClearDateEnvoi = (job: JobApplicationRecord) => {
    const patch: Partial<JobApplicationRecord> = { dateEnvoi: '' };
    if (job.statut === 'Envoyée' || job.statut === 'À relancer') {
      patch.statut = 'À postuler';
    }
    updateJob(job.id, patch);
  };

  const handleMarkSentToday = (job: JobApplicationRecord) => {
    const relance = computeAutoRelanceDate(todayIso, 7);
    const existingRelance = job.dateRelance ? clampToRelanceWorkday(job.dateRelance) : '';
    updateJob(job.id, {
      statut: 'Envoyée',
      dateEnvoi: todayIso,
      dateRelance: existingRelance || relance,
      prochaineEtapeDate: existingRelance || relance,
      prochaineEtapeLabel: `Relancer ${job.entreprise}`,
    });
  };

  const handleRecalculateSkills = (job: JobApplicationRecord) => {
    const res = reanalyzeJobFromStoredFields(job);
    updateJob(job.id, {
      scoreSur10: res.scoreSur10,
      compatibilitePct: res.compatibilitePct,
      breakdown: res.breakdown,
      matchingSkills: res.matchingSkills,
      matchedSituationIds: res.matchedSituationIds,
      gaps: res.gaps,
      pitchConseille: res.pitchConseille,
    });
    setHasUnsavedEdit(false);
    setSavedNotice(
      `Compétences analysées pour ${job.entreprise} : ${res.matchingSkills.length} correspondances CV détectées (${formatScore(res.scoreSur10)}/10)`
    );
  };

  const handleMarkRelanceDoneOnDate = (
    job: JobApplicationRecord,
    targetDate: string
  ) => {
    const sentDate = targetDate || todayIso;
    const nextCheck = computeAutoRelanceDate(sentDate, 7);
    const noteTag = `Relancée le ${sentDate}`;
    updateJob(job.id, {
      statut: 'Envoyée',
      dateRelance: sentDate,
      prochaineEtapeDate: nextCheck,
      prochaineEtapeLabel: `Suivi relance ${job.entreprise}`,
      notes: job.notes?.includes(noteTag)
        ? job.notes
        : job.notes
        ? `${job.notes} · ${noteTag}`
        : noteTag,
    });
  };

  const handleUnmarkRelanceDone = (job: JobApplicationRecord) => {
    updateJob(job.id, {
      prochaineEtapeDate: job.dateRelance || job.prochaineEtapeDate,
      prochaineEtapeLabel: job.dateRelance
        ? `Relancer ${job.entreprise}`
        : job.prochaineEtapeLabel,
    });
  };

  const handleMarkFollowedUpToday = (job: JobApplicationRecord) => {
    handleMarkRelanceDoneOnDate(job, todayIso);
  };

  const handleCommitInterviews = (
    job: JobApplicationRecord,
    rawRounds: JobInterviewRound[]
  ) => {
    const normalizedRounds = rawRounds.map((r, idx) => ({
      ...r,
      round: idx + 1,
    }));
    const primaryDate = computePrimaryInterviewDate(normalizedRounds);
    const hasActiveRound = normalizedRounds.some((r) => r.status !== 'Annulé');
    const keepStatus =
      isJobClosedStatus(job.statut) ||
      isJobIgnoredStatus(job.statut) ||
      job.statut === 'Offre reçue';
    const nextStatut: JobApplicationStatus = keepStatus
      ? job.statut
      : hasActiveRound
      ? 'Entretien'
      : job.statut === 'Entretien'
      ? job.dateEnvoi
        ? 'Envoyée'
        : 'À postuler'
      : job.statut;
    const hasPlannedRound = normalizedRounds.some((r) => r.status === 'Planifié');
    const hasCompletedOrAwaiting = normalizedRounds.some(
      (r) => r.status === 'Effectué' || r.status === 'Attente retour'
    );
    const clearStaleRelanceStep =
      !hasPlannedRound &&
      hasCompletedOrAwaiting &&
      /^(relancer|suivi\s+relance)\b/i.test(job.prochaineEtapeLabel || '');
    updateJob(job.id, {
      entretiens: normalizedRounds,
      dateEntretien: primaryDate,
      statut: nextStatut,
      ...(clearStaleRelanceStep
        ? { prochaineEtapeDate: '', prochaineEtapeLabel: '' }
        : {}),
    });
  };

  const handleAddInterviewRound = (
    job: JobApplicationRecord,
    defaultDate = ''
  ) => {
    const existing = getEffectiveInterviews(job, todayIso);
    const nextRoundNum = existing.length + 1;
    const lastRound = existing[existing.length - 1];
    const newRound: JobInterviewRound = {
      id: `ent-${nextRoundNum}-${Date.now().toString(36).slice(-4)}`,
      round: nextRoundNum,
      date: defaultDate,
      time: '',
      mode: lastRound?.mode || 'Visio',
      locationOrLink: '',
      contacts: lastRound?.contacts || job.contact || '',
      status: 'Planifié',
      notes: '',
    };
    handleCommitInterviews(job, [...existing, newRound]);
  };

  const handleUpdateInterviewRound = (
    job: JobApplicationRecord,
    roundId: string,
    patch: Partial<JobInterviewRound>
  ) => {
    const existing = getEffectiveInterviews(job, todayIso);
    const next = existing.map((r) => (r.id === roundId ? { ...r, ...patch } : r));
    handleCommitInterviews(job, next);
  };

  const handleRemoveInterviewRound = (
    job: JobApplicationRecord,
    roundId: string
  ) => {
    const existing = getEffectiveInterviews(job, todayIso);
    const next = existing.filter((r) => r.id !== roundId);
    handleCommitInterviews(job, next);
  };

  const handleDownloadCsv = () => {
    const csv = exportJobsToCsv(jobs, getEffectiveJobChannel);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suivi-candidatures-alberto-${todayIso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsvFile = async (file: File) => {
    try {
      const text = await file.text();
      const res = parseJobsFromCsv(text, jobs);
      onChangeJobs(res.mergedJobs);
      setSavedNotice(
        `CSV Excel importé : ${res.updatedCount} offre(s) mise(s) à jour, ${res.addedCount} ajoutée(s) ✓`
      );
    } catch (err) {
      setSavedNotice(
        err instanceof Error ? err.message : 'Impossible de lire ce fichier CSV Excel.'
      );
    }
  };

  const handleClearAllConfirmed = () => {
    onChangeJobs([]);
    setSelectedJobId('');
    setConfirmClearAll(false);
  };

  const handleRescanSelectedJob = async (
    job: JobApplicationRecord,
    overrideText?: string
  ) => {
    const urlToScan = job.lienAnnonce.trim();
    const textToScan = (overrideText ?? rescanText).trim();
    setRescanError(null);
    setRescanSuccess(null);

    if (!urlToScan && !textToScan) {
      setShowRescanBox(true);
      setRescanNeedsManualText(true);
      setRescanError(
        'Ajoutez un lien internet d’annonce ci-dessus ou collez directement le texte de l’annonce ci-dessous.'
      );
      return;
    }

    setIsRescanning(true);
    try {
      const apiEndpoint = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/jobs/analyze`;
      let analysisResult: AnalyzedJobPayload | null = null;
      let usedMode: 'gemini' | 'local' = 'gemini';

      try {
        const res = await fetch(apiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: urlToScan,
            rawText: textToScan,
          }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 404 || res.status === 405) {
            if (textToScan.length >= 20) {
              analysisResult = analyzeJobAdTextLocally(textToScan, urlToScan);
              usedMode = 'local';
            } else {
              setShowRescanBox(true);
              setRescanNeedsManualText(true);
              setRescanError(null);
              return;
            }
          } else if (res.status === 422 || payload.needsManualText) {
            setShowRescanBox(true);
            setRescanNeedsManualText(true);
            setRescanError(null);
            return;
          } else {
            setRescanNeedsManualText(false);
            if (textToScan) {
              setShowRescanBox(true);
            }
            setRescanError(
              payload.error ||
                `Erreur serveur (${res.status}) lors de l'analyse IA. Réessayez dans un instant.`
            );
            return;
          }
        } else {
          const a = payload.analysis;
          if (!a || typeof a.poste !== 'string') {
            setRescanNeedsManualText(false);
            setRescanError("Réponse d'analyse invalide reçue du serveur.");
            return;
          }
          analysisResult = a;
        }
      } catch {
        if (textToScan.length >= 20) {
          analysisResult = analyzeJobAdTextLocally(textToScan, urlToScan);
          usedMode = 'local';
        } else {
          setShowRescanBox(true);
          setRescanNeedsManualText(false);
          setRescanError(
            "Serveur d'analyse inaccessible depuis cet hébergement. Collez le texte de l'annonce ci-dessous pour l'analyser localement."
          );
          return;
        }
      }

      if (!analysisResult) return;
      const a = analysisResult;

      const scoreNum = Math.max(0, Math.min(10, Number(a.scoreSur10) || job.scoreSur10));
      const pctNum = Math.max(
        0,
        Math.min(100, Math.round(Number(a.compatibilitePct) || scoreNum * 10))
      );

      const rawSalaire = typeof a.salaire === 'string' ? a.salaire.trim() : '';
      const isSalaryPlaceholder =
        !rawSalaire ||
        /^(à négocier|non précisé|non renseigné|non mentionné|non spécifié|n\/a|-)$/i.test(
          rawSalaire
        );
      const nextSalaire = !isSalaryPlaceholder ? rawSalaire : job.salaire;
      const nextAdresse = a.adresse?.trim() || job.adresse;
      const nextDistance = a.distanceTemps?.trim() || job.distanceTemps;

      updateJob(job.id, {
        entreprise: a.entreprise?.trim() || job.entreprise,
        poste: a.poste?.trim() || job.poste,
        adresse: nextAdresse,
        distanceTemps: nextDistance,
        dateParution: a.dateParution?.trim() || job.dateParution || '',
        dateAjout: job.dateAjout || todayIso,
        descriptionRapide: a.descriptionRapide || job.descriptionRapide,
        descriptionPoste: a.descriptionPoste || job.descriptionPoste,
        tailleEntreprise: a.tailleEntreprise || job.tailleEntreprise,
        profilRequis: a.profilRequis || job.profilRequis,
        deplacements: a.deplacements || job.deplacements,
        autreInfo: a.autreInfo || job.autreInfo,
        refAnnonce: a.refAnnonce || job.refAnnonce,
        contrat: a.contrat?.trim() || job.contrat,
        salaire: nextSalaire,
        experienceRequise: a.experienceRequise || job.experienceRequise,
        contact: a.contact || job.contact,
        scoreSur10: scoreNum,
        compatibilitePct: pctNum,
        breakdown: {
          methodesIndus: Number(a.breakdown?.methodesIndus) || job.breakdown.methodesIndus,
          caoErpStd: Number(a.breakdown?.caoErpStd) || job.breakdown.caoErpStd,
          managementTerrain:
            Number(a.breakdown?.managementTerrain) || job.breakdown.managementTerrain,
          supplyChainAchats:
            Number(a.breakdown?.supplyChainAchats) || job.breakdown.supplyChainAchats,
          proximiteProfil:
            Number(a.breakdown?.proximiteProfil) || job.breakdown.proximiteProfil,
        },
        matchingSkills: Array.isArray(a.matchingSkills)
          ? a.matchingSkills
          : job.matchingSkills,
        matchedSituationIds: Array.isArray(a.matchedSituationIds)
          ? a.matchedSituationIds
          : job.matchedSituationIds,
        gaps: Array.isArray(a.gaps) ? a.gaps : job.gaps,
        pitchConseille: a.pitchConseille || job.pitchConseille,
      });

      setHasUnsavedEdit(false);
      setShowRescanBox(false);
      setRescanNeedsManualText(false);
      setRescanError(null);
      setRescanText('');
      const updatedSummary = [
        !isSalaryPlaceholder ? `Salaire : ${nextSalaire}` : null,
        a.adresse?.trim() ? `Lieu : ${nextAdresse}` : null,
        `Score : ${formatScore(scoreNum)}/10`,
      ]
        .filter(Boolean)
        .join(' · ');
      const engineLabel = usedMode === 'gemini' ? 'Analyse IA Gemini' : 'Analyse locale CV/VAE';
      setRescanSuccess(
        `${engineLabel} terminée (${updatedSummary}). Fiche et classement enregistrés.`
      );
      setSavedNotice(`${engineLabel} enregistrée (${updatedSummary})`);
    } finally {
      setIsRescanning(false);
    }
  };

  const handleAnalyzeWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzeError(null);
    setAnalyzeWarning(null);
    setSubmitNeedsManualText(false);

    const urlToScan = submitUrl.trim();
    const textToScan = submitText.trim();

    if (!urlToScan && !textToScan) {
      setAnalyzeError("Collez un lien d'annonce ou le texte complet de l'offre.");
      return;
    }

    setIsAnalyzing(true);
    try {
      const apiEndpoint = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/jobs/analyze`;
      let analysisResult: AnalyzedJobPayload | null = null;
      let usedMode: 'gemini' | 'local' = 'gemini';

      try {
        const res = await fetch(apiEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: urlToScan,
            rawText: textToScan,
          }),
        });
        const payload = await res.json().catch(() => ({}));

        if (!res.ok) {
          if (res.status === 404 || res.status === 405) {
            if (textToScan.length >= 20) {
              analysisResult = analyzeJobAdTextLocally(textToScan, urlToScan);
              usedMode = 'local';
              setAnalyzeWarning(
                'Hébergement statique (sans serveur Gemini) : analyse automatique effectuée localement depuis le texte collé face à votre CV/VAE.'
              );
            } else {
              setSubmitNeedsManualText(true);
              setAnalyzeWarning(
                "Lecture directe d'URL indisponible sur cet hébergement statique (GitHub Pages / hors serveur). Copiez-collez le texte de l'annonce dans le cadre 2 ci-dessous : l'analyse CV/VAE s'exécutera aussitôt."
              );
              return;
            }
          } else if (res.status === 422 || payload.needsManualText) {
            setSubmitNeedsManualText(true);
            return;
          } else {
            setAnalyzeError(
              payload.error || `Erreur serveur HTTP ${res.status} lors de l'analyse.`
            );
            return;
          }
        } else {
          const a = payload.analysis;
          if (!a || typeof a.poste !== 'string') {
            setAnalyzeError("Réponse d'analyse invalide reçue du serveur.");
            return;
          }
          if (payload.urlWarning) {
            setAnalyzeWarning(payload.urlWarning);
          }
          analysisResult = a;
        }
      } catch {
        if (textToScan.length >= 20) {
          analysisResult = analyzeJobAdTextLocally(textToScan, urlToScan);
          usedMode = 'local';
          setAnalyzeWarning(
            "Serveur Gemini hors ligne : analyse effectuée localement sur le texte collé face à votre CV/VAE."
          );
        } else {
          setSubmitNeedsManualText(true);
          setAnalyzeError(
            "Serveur d'analyse injoignable. Collez le texte de l'annonce dans le cadre 2 ci-dessous pour l'analyser localement."
          );
          return;
        }
      }

      if (!analysisResult) return;
      const a = analysisResult;

      const nextOrder =
        jobs.reduce((m, j) => (j.excelOrder > m ? j.excelOrder : m), 0) + 1;
      const newId = `job-ai-${Date.now()}`;
      const scoreNum = Math.max(0, Math.min(10, Number(a.scoreSur10) || 6));
      const pctNum = Math.max(
        0,
        Math.min(100, Math.round(Number(a.compatibilitePct) || scoreNum * 10))
      );

      const created: JobApplicationRecord = {
        id: newId,
        excelOrder: nextOrder,
        scoreSur10: scoreNum,
        compatibilitePct: pctNum,
        dateAjout: todayIso,
        dateParution: a.dateParution?.trim() || '',
        entreprise: a.entreprise || 'Entreprise à préciser',
        adresse: a.adresse || 'Savoie / Haute-Savoie',
        descriptionRapide: a.descriptionRapide || '',
        distanceTemps: a.distanceTemps || '',
        poste: a.poste,
        descriptionPoste: a.descriptionPoste || '',
        tailleEntreprise: a.tailleEntreprise || '',
        profilRequis: a.profilRequis || '',
        deplacements: a.deplacements || '',
        autreInfo: a.autreInfo || '',
        refAnnonce: a.refAnnonce || '',
        lienAnnonce: urlToScan,
        canal: urlToScan ? detectJobChannelFromUrl(urlToScan) : undefined,
        contrat: a.contrat || 'CDI',
        salaire:
          a.salaire &&
          !/^(à négocier|non précisé|non renseigné|non mentionné|non spécifié|n\/a|-)$/i.test(
            a.salaire.trim()
          )
            ? a.salaire.trim()
            : '',
        experienceRequise: a.experienceRequise || '',
        contact: a.contact || '',
        dateEnvoi: '',
        dateRelance: '',
        dateEntretien: '',
        dateRemerciement: '',
        prochaineEtapeDate: autoPlanRelance ? computeAutoRelanceDate(todayIso, 2) : '',
        prochaineEtapeLabel: autoPlanRelance
          ? `Préparer & envoyer candidature ${a.entreprise || ''}`.trim()
          : '',
        notes:
          usedMode === 'gemini'
            ? `Analysée par IA Gemini le ${todayIso}.`
            : `Analysée localement (CV/VAE) le ${todayIso}.`,
        statut: scoreNum >= 6 ? 'À postuler' : 'À analyser',
        breakdown: {
          methodesIndus: Number(a.breakdown?.methodesIndus) || 6,
          caoErpStd: Number(a.breakdown?.caoErpStd) || 6,
          managementTerrain: Number(a.breakdown?.managementTerrain) || 6,
          supplyChainAchats: Number(a.breakdown?.supplyChainAchats) || 6,
          proximiteProfil: Number(a.breakdown?.proximiteProfil) || 6,
        },
        matchingSkills: Array.isArray(a.matchingSkills) ? a.matchingSkills : [],
        matchedSituationIds: Array.isArray(a.matchedSituationIds)
          ? a.matchedSituationIds
          : [],
        gaps: Array.isArray(a.gaps) ? a.gaps : [],
        pitchConseille: a.pitchConseille || '',
        source: 'ia_url',
      };

      onChangeJobs([created, ...jobs]);
      setSelectedJobId(newId);
      setLastCreatedJobId(newId);
      setLastAnalysisMode(usedMode);
      setSubmitUrl('');
      setSubmitText('');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddManualJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mEntreprise.trim() || !mPoste.trim()) return;
    const score = Math.max(0, Math.min(10, Number(mScore.replace(',', '.')) || 7));
    const nextOrder =
      jobs.reduce((m, j) => (j.excelOrder > m ? j.excelOrder : m), 0) + 1;
    const newId = `job-man-${Date.now()}`;
    const relance = mDateEnvoi ? computeAutoRelanceDate(mDateEnvoi, 7) : '';

    const created: JobApplicationRecord = {
      id: newId,
      excelOrder: nextOrder,
      scoreSur10: score,
      compatibilitePct: Math.round(score * 10),
      dateAjout: todayIso,
      entreprise: mEntreprise.trim(),
      adresse: mAdresse.trim(),
      descriptionRapide: '',
      distanceTemps: mDistance.trim(),
      poste: mPoste.trim(),
      descriptionPoste: '',
      tailleEntreprise: '',
      profilRequis: '',
      deplacements: '',
      autreInfo: '',
      refAnnonce: '',
      lienAnnonce: mLien.trim(),
      canal: mCanal.trim() || (mLien.trim() ? detectJobChannelFromUrl(mLien.trim()) : undefined),
      contrat: mContrat.trim() || 'CDI',
      salaire: mSalaire.trim(),
      experienceRequise: '',
      contact: '',
      dateEnvoi: mDateEnvoi,
      dateRelance: relance,
      dateEntretien: '',
      dateRemerciement: '',
      prochaineEtapeDate: relance || '',
      prochaineEtapeLabel: mDateEnvoi ? `Relancer ${mEntreprise.trim()}` : '',
      notes: mNotes.trim(),
      statut: mDateEnvoi && mStatut === 'À postuler' ? 'Envoyée' : mStatut,
      breakdown: {
        methodesIndus: score,
        caoErpStd: score,
        managementTerrain: score,
        supplyChainAchats: Math.max(4, score - 0.5),
        proximiteProfil: score,
      },
      matchingSkills: ['Saisie manuelle · lien CV / VAE à affiner'],
      matchedSituationIds: ['sit-4', 'sit-5'],
      gaps: [],
      pitchConseille:
        'Appuyer sur 17 ans SolidWorks/Méthodes et les gains chiffrés (-45% goulottes, ÷2 reçu buse).',
      source: 'manuel',
    };

    onChangeJobs([created, ...jobs]);
    setSelectedJobId(newId);
    setLastCreatedJobId(null);
    setLastAnalysisMode(null);
    setMEntreprise('');
    setMPoste('');
    setMAdresse('');
    setMDistance('');
    setMContrat('CDI');
    setMSalaire('');
    setMLien('');
    setMCanal('');
    setMScore('7.5');
    setMStatut('À postuler');
    setMDateEnvoi('');
    setMNotes('');
    setSavedNotice(`Nouvelle offre « ${created.entreprise} » ajoutée au classement ✓`);
    setActiveTab('ranking');
  };

  const planningRows = useMemo(() => {
    return jobs
      .filter(
        (j) =>
          !isJobClosedStatus(j.statut) &&
          !isJobIgnoredStatus(j.statut) &&
          (!isJobStandbyStatus(j.statut) ||
            Boolean(j.dateRappelStandby || j.prochaineEtapeDate))
      )
      .map((j) => ({
        job: j,
        alert: getJobFollowUpAlert(j, todayIso),
      }))
      .sort((a, b) => {
        const rank = (lvl: 'urgent' | 'soon' | 'none') =>
          lvl === 'urgent' ? 0 : lvl === 'soon' ? 1 : 2;
        const diff = rank(a.alert.level) - rank(b.alert.level);
        if (diff !== 0) return diff;
        const da = a.alert.dueDate || a.job.prochaineEtapeDate || '9999-12-31';
        const db = b.alert.dueDate || b.job.prochaineEtapeDate || '9999-12-31';
        if (da !== db) return da.localeCompare(db);
        return b.job.scoreSur10 - a.job.scoreSur10;
      });
  }, [jobs, todayIso]);

  // Target companies stats & filtered list
  const companyStats = useMemo(() => {
    let dueCount = 0;
    let favCount = 0;
    for (const c of companies) {
      const st = getCompanyWatchStatus(c, todayIso);
      if (st.state === 'never' || st.state === 'due') dueCount++;
      if (c.favorite) favCount++;
    }
    return {
      total: companies.length,
      dueCount,
      favCount,
    };
  }, [companies, todayIso]);

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    return [...companies]
      .filter((c) => {
        const st = getCompanyWatchStatus(c, todayIso);
        if (companyFilter === 'due' && st.state === 'fresh') return false;
        if (companyFilter === 'favorites' && !c.favorite) return false;
        if (q) {
          const blob = `${c.name} ${c.sector} ${c.locations} ${c.whyGoodFit} ${c.notes}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Favorites first, then due/never-checked, then alphabetical
        if (Boolean(a.favorite) !== Boolean(b.favorite)) {
          return a.favorite ? -1 : 1;
        }
        const sa = getCompanyWatchStatus(a, todayIso).state;
        const sb = getCompanyWatchStatus(b, todayIso).state;
        const order = { due: 0, never: 1, fresh: 2 } as const;
        if (order[sa] !== order[sb]) return order[sa] - order[sb];
        return a.name.localeCompare(b.name, 'fr');
      });
  }, [companies, companyFilter, companySearch, todayIso]);

  const updateCompany = (id: string, patch: Partial<TargetCompanyWatch>) => {
    onChangeCompanies(companies.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    setHasUnsavedEdit(true);
    setSavedNotice(null);
  };

  const deleteCompany = (id: string) => {
    onChangeCompanies(companies.filter((c) => c.id !== id));
    setSavedNotice('Entreprise retirée et liste enregistrée');
  };

  const handleAddCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    const newComp: TargetCompanyWatch = {
      id: `comp-${Date.now()}`,
      name: cName.trim(),
      sector: cSector.trim(),
      locations: cLocations.trim(),
      careerUrl: cUrl.trim(),
      lastCheckedDate: cLastChecked,
      checkFrequencyDays: Math.max(1, Number(cFreq) || 14),
      whyGoodFit: cWhyGoodFit.trim(),
      notes: '',
      favorite: true,
    };
    onChangeCompanies([newComp, ...companies]);
    setCName('');
    setCUrl('');
    setCLocations('');
    setCSector('');
    setCFreq('14');
    setCLastChecked('');
    setCWhyGoodFit('');
    setShowAddCompanyForm(false);
  };

  const handleCreateJobFromCompany = (company: TargetCompanyWatch) => {
    const nextOrder =
      jobs.reduce((m, j) => (j.excelOrder > m ? j.excelOrder : m), 0) + 1;
    const newId = `job-comp-${Date.now()}`;
    const created: JobApplicationRecord = {
      id: newId,
      excelOrder: nextOrder,
      scoreSur10: 8.0,
      compatibilitePct: 80,
      dateAjout: todayIso,
      entreprise: company.name,
      adresse: company.locations || 'À préciser',
      descriptionRapide: company.sector,
      distanceTemps: '',
      poste: 'Offre repérée sur site carrières (à préciser)',
      descriptionPoste: '',
      tailleEntreprise: '',
      profilRequis: '',
      deplacements: '',
      autreInfo: '',
      refAnnonce: '',
      lienAnnonce: company.careerUrl,
      contrat: 'CDI',
      salaire: '',
      experienceRequise: '',
      contact: '',
      dateEnvoi: '',
      dateRelance: '',
      dateEntretien: '',
      dateRemerciement: '',
      prochaineEtapeDate: '',
      prochaineEtapeLabel: '',
      notes: company.whyGoodFit ? `Veille entreprise : ${company.whyGoodFit}` : '',
      statut: 'À postuler',
      breakdown: {
        methodesIndus: 8,
        caoErpStd: 8,
        managementTerrain: 8,
        supplyChainAchats: 7.5,
        proximiteProfil: 8,
      },
      matchingSkills: ['Entreprise cible sélectionnée dans votre veille'],
      matchedSituationIds: ['sit-1', 'sit-4'],
      gaps: [],
      pitchConseille: company.whyGoodFit || '',
      source: 'manuel',
    };
    onChangeJobs([created, ...jobs]);
    updateCompany(company.id, { lastCheckedDate: todayIso });
    setSelectedJobId(newId);
    setActiveTab('ranking');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Compact Action-First Header + High-Contrast Operational Recap */}
      <section className="bg-[#0B192C] text-white rounded-xl border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
              Suivi Candidatures & Relances
            </h1>
            <span className="text-xs font-mono text-sky-300 tabular-nums">
              {stats.activeCount} actives · {stats.toApplyCount} à envoyer · {stats.sentCount} envoyées
              {stats.standbyCount > 0 ? ` · ${stats.standbyCount} standby` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-300" />
                Calendrier ({stats.alerts.length} alerte{stats.alerts.length > 1 ? 's' : ''})
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-emerald-300" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => csvImportInputRef.current?.click()}
              title="Importer et fusionner un fichier CSV Excel (récupération d'anciennes dates/statuts)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
              Importer CSV
            </button>
            <input
              ref={csvImportInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleImportCsvFile(file);
                  e.target.value = '';
                }
              }}
            />
            {onExportWorkspace && (
              <button
                type="button"
                onClick={onExportWorkspace}
                title="Sauvegarder toutes les données (candidatures, dates, planning) en fichier JSON"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5 text-amber-300" />
                Sauvegarde JSON
              </button>
            )}
            {onImportWorkspace && (
              <>
                <button
                  type="button"
                  onClick={() => jsonBackupInputRef.current?.click()}
                  title="Importer une sauvegarde JSON (exportée depuis GitHub Pages ou cet appareil)"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-300" />
                  Importer JSON
                </button>
                <input
                  ref={jsonBackupInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportWorkspace(file);
                      e.target.value = '';
                    }
                  }}
                />
              </>
            )}
            <button
              type="button"
              onClick={openCleanSubmitForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Soumettre une offre
            </button>
          </div>
        </div>

        {/* High-Contrast Light Operational Cards (State 1, 2, 3) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {/* 1. À postuler */}
          <button
            type="button"
            onClick={() => {
              setBucketFilter('to_apply');
              setActiveTab('ranking');
            }}
            className={`text-left bg-white hover:bg-indigo-50/90 text-slate-950 border-2 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer ${
              bucketFilter === 'to_apply' ? 'border-indigo-500 ring-2 ring-indigo-300' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-indigo-800 tracking-wide">
                1. À postuler
              </span>
              <span className="text-xl font-extrabold tabular-nums text-slate-950">
                {stats.toApplyCount}
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-700 truncate mt-1">
              {stats.topToApply
                ? `Priorité : ${stats.topToApply.entreprise} (${formatScore(stats.topToApply.scoreSur10)}/10)`
                : 'Aucune candidature en attente'}
            </p>
          </button>

          {/* 2. Prochaines étapes, Relances & Standby */}
          <div className="sm:col-span-2 bg-sky-50/70 text-slate-950 border-2 border-sky-200 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-extrabold text-sky-950 tracking-wide flex items-center gap-1.5">
                <Bell
                  className={`w-3.5 h-3.5 ${
                    stats.alerts.length > 0 ? 'text-amber-600' : 'text-sky-700'
                  }`}
                />
                2. Prochaines étapes & Relances (lun. apr.-midi → ven. matin)
              </span>
              <span
                className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded tabular-nums ${
                  stats.alerts.length > 0
                    ? 'text-amber-950 bg-amber-100 border border-amber-300'
                    : 'text-sky-900 bg-sky-100 border border-sky-200'
                }`}
              >
                {stats.alerts.length} alarme{stats.alerts.length > 1 ? 's' : ''} · {stats.interviews} entretien(s)
              </span>
            </div>
            {stats.nextActionItems.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {stats.nextActionItems.slice(0, 3).map(({ job, step }) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => {
                      if (isJobStandbyStatus(job.statut)) {
                        setBucketFilter('standby');
                      } else {
                        setBucketFilter('all');
                      }
                      selectJob(job.id);
                      setActiveTab('ranking');
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      step.level === 'urgent'
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-[#0B192C] hover:bg-slate-800 text-white'
                    }`}
                  >
                    <span className="truncate max-w-[190px]">{step.label}</span>
                    <span className="font-mono text-sky-200 tabular-nums">
                      {step.date ? formatShortDate(step.date) : 'À fixer'}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[11px] font-medium text-slate-600">
                Aucune relance ou échéance planifiée pour le moment.
              </p>
            )}
          </div>

          {/* 3. Déjà postulées & Standby */}
          <div className="bg-white text-slate-950 border-2 border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-col justify-between">
            <button
              type="button"
              onClick={() => {
                setBucketFilter('sent');
                setActiveTab('ranking');
              }}
              className="text-left w-full cursor-pointer hover:opacity-85"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-sky-800 tracking-wide">
                  3. Déjà postulées
                </span>
                <span className="text-xl font-extrabold tabular-nums text-slate-950">
                  {stats.sentCount}
                </span>
              </div>
            </button>
            <div className="flex items-center justify-between gap-2 mt-1 text-[11px]">
              <span className="truncate font-semibold text-slate-600">
                {stats.missingParuCount > 0
                  ? `${stats.missingParuCount} sans date publiée`
                  : 'Dates publiées à jour'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setBucketFilter('standby');
                  setActiveTab('ranking');
                }}
                className="font-bold text-violet-800 hover:underline shrink-0 cursor-pointer tabular-nums"
              >
                Standby ({stats.standbyCount})
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Single-Row Navigation Tabs + High-Signal Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: 'ranking' as const, label: 'Classement & Fiche', icon: Award },
              { id: 'excel' as const, label: 'Tableau Excel', icon: FileSpreadsheet },
              {
                id: 'stats' as const,
                label: `Statistiques (${stats.totalSentEverCount})`,
                icon: BarChart3,
              },
              {
                id: 'companies' as const,
                label:
                  companyStats.dueCount > 0
                    ? `Entreprises (${companyStats.dueCount} à voir)`
                    : `Entreprises (${companies.length})`,
                icon: Building2,
              },
              {
                id: 'channels' as const,
                label:
                  overdueChannels.length > 0
                    ? `Sites emploi (${overdueChannels.length} à voir)`
                    : `Sites emploi (${jobChannels.length})`,
                icon: Globe,
              },
              { id: 'submit' as const, label: 'Soumettre / IA', icon: Sparkles },
              {
                id: 'planning' as const,
                label: `Planning (${stats.alerts.length})`,
                icon: Bell,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    tab.id === 'submit' ? openCleanSubmitForm() : setActiveTab(tab.id)
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'bg-[#0B192C] text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Base Management Buttons */}
          {(activeTab === 'ranking' || activeTab === 'excel') && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onResetJobs && (
                <button
                  type="button"
                  onClick={() => {
                    onResetJobs();
                    setConfirmClearAll(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurer base
                </button>
              )}

              {jobs.length > 0 && !confirmClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Vider tout
                </button>
              )}

              {confirmClearAll && (
                <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                  <span className="text-xs font-bold text-red-800">Tout effacer ?</span>
                  <button
                    type="button"
                    onClick={handleClearAllConfirmed}
                    className="px-2 py-1 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer whitespace-nowrap"
                  >
                    Confirmer (0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white rounded cursor-pointer whitespace-nowrap"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {overdueChannels.length > 0 && activeTab !== 'channels' && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-rose-50 border border-rose-200 rounded-lg text-xs">
            <div className="flex flex-wrap items-center gap-1.5 text-rose-900">
              <Globe className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span className="font-bold">Sites emploi à consulter :</span>
              <span className="text-rose-800">
                {overdueChannels
                  .slice(0, 4)
                  .map((c) => `${c.config.name} (${c.daysSince} j)`)
                  .join(' · ')}
                {overdueChannels.length > 4
                  ? ` +${overdueChannels.length - 4} autre(s)`
                  : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('channels')}
              className="px-2.5 py-1 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-md cursor-pointer shrink-0 whitespace-nowrap"
            >
              Ouvrir suivi des dates
            </button>
          </div>
        )}

        {(activeTab === 'ranking' || activeTab === 'excel') && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100">
            {/* Segmented Bucket Filter + Standby Tab */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[
                { id: 'all' as const, label: `Actives (${stats.activeCount})` },
                { id: 'to_apply' as const, label: `À postuler (${stats.toApplyCount})` },
                { id: 'sent' as const, label: `Postulées (${stats.sentCount})` },
                { id: 'standby' as const, label: `Standby (${stats.standbyCount})` },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBucketFilter(b.id)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    bucketFilter === b.id
                      ? b.id === 'standby'
                        ? 'bg-violet-700 text-white shadow-sm'
                        : 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden 2xl:inline-flex items-center gap-2 text-[11px] font-mono text-slate-600 tabular-nums pr-2 border-r border-slate-200">
                <span>Moy. {formatScore(Number(stats.avgScore.toFixed(1)))}/10</span>
                <span>·</span>
                <span>Top {formatScore(stats.bestScore)}/10</span>
                {stats.missingParuCount > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-slate-600 font-semibold">
                      {stats.missingParuCount} sans publiée
                    </span>
                  </>
                )}
              </span>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher entreprise, poste, ville..."
                  className="pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 w-52"
                />
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideIgnored}
                  onChange={(e) => setHideIgnored(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Masquer écartées / standby ({stats.snoozedOrIgnoredCount})
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideClosed}
                  onChange={(e) => setHideClosed(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Masquer clos ({stats.closedCount})
              </label>
            </div>
          </div>
        )}

        {/* Suivi statistique : distinction Poste pourvu / annonce retirée vs Refus réel (NÉGATIF) */}
        {(activeTab === 'ranking' || activeTab === 'excel' || activeTab === 'planning') && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5 text-slate-600 font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('stats')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B192C] hover:bg-slate-800 text-white font-bold cursor-pointer"
                title="Ouvrir le tableau de bord complet des statistiques et retours"
              >
                <BarChart3 className="w-3 h-3 text-sky-300 shrink-0" />
                <span>Stats détaillées</span>
              </button>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono tabular-nums">
                {stats.totalSentEverCount} envoyée(s) ({stats.evaluatedSentCount} évaluées hors pourvus)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold tabular-nums">
                Entretiens : {stats.interviewsEverCount} ({stats.interviewRatePct}%)
              </span>
              <button
                type="button"
                onClick={() => {
                  setBucketFilter('all');
                  setStatusFilter('Poste pourvu');
                  setActiveTab('excel');
                }}
                title="Afficher toutes les annonces retirées / postes déjà pourvus dans le tableau Excel"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold cursor-pointer tabular-nums"
              >
                <Archive className="w-3 h-3" />
                <span>
                  Poste pourvu : {stats.filledCount}
                  {stats.filledAfterApplyCount > 0
                    ? ` (${stats.filledAfterApplyCount} après envoi)`
                    : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBucketFilter('all');
                  setStatusFilter('NÉGATIF');
                  setActiveTab('excel');
                }}
                title="Afficher les candidatures non retenues (hors postes déjà pourvus) dans le tableau Excel"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200 font-bold cursor-pointer tabular-nums"
              >
                <XCircle className="w-3 h-3" />
                <span>
                  Non retenue (Négatif) : {stats.negativeCount}
                  {stats.evaluatedSentCount > 0 ? ` · ${stats.negativeRatePct}% réel` : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBucketFilter('all');
                  setStatusFilter('Pas intéressé');
                  setActiveTab('excel');
                }}
                title="Afficher les offres écartées manuellement dans le tableau Excel"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold cursor-pointer tabular-nums"
              >
                Pas intéressé : {stats.ignoredCount}
              </button>
              {stats.offTopicCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setBucketFilter('all');
                    setStatusFilter('Hors sujet');
                    setActiveTab('excel');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 font-semibold cursor-pointer tabular-nums"
                >
                  Hors sujet : {stats.offTopicCount}
                </button>
              )}
            </div>
            {statusFilter !== 'ALL' && activeTab === 'excel' && (
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
              >
                Réinitialiser filtre statut ({statusFilter})
              </button>
            )}
          </div>
        )}
      </div>

      {/* GLOBAL EMPTY STATE WHEN USER EMPTIED EVERYTHING */}
      {jobs.length === 0 && (activeTab === 'ranking' || activeTab === 'excel' || activeTab === 'planning') && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <Briefcase className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-extrabold text-slate-900">
              Votre base de candidatures est vide (0 offre)
            </h2>
            <p className="text-xs text-slate-600">
              Vous pouvez ajouter vos offres propres une par une par lien internet ou copier-coller, ou restaurer la base nettoyée à tout moment.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openCleanSubmitForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Soumettre ma première offre (Lien / Texte)
            </button>
            {onResetJobs && (
              <button
                type="button"
                onClick={onResetJobs}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restaurer la base nettoyée
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: CLASSEMENT & FICHE ÉDITABLE */}
      {activeTab === 'ranking' && jobs.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* High-Contrast Ranked List */}
          <div className="xl:col-span-7 bg-slate-200/80 border border-slate-300 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-white border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="text-sm font-extrabold text-slate-950">
                  Liste triée par compatibilité ({rankedJobs.length} affichée(s))
                </h2>
                <span className="text-[11px] text-slate-500">
                  Cliquez sur une offre pour l’éditer à droite
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 tabular-nums">
                <span>Moy. {formatScore(Number(stats.avgScore.toFixed(1)))}/10</span>
                <span>·</span>
                <span>{stats.sentCount} envoyée(s)</span>
              </div>
            </div>

            <div className="p-3 space-y-3">
              {rankedJobs.map((job, idx) => {
                const rankNum = idx + 1;
                const isSelected = selectedJob?.id === job.id;
                const nextStep = getEffectiveNextStep(job, todayIso);
                const turnState = getJobTurnState(job, todayIso);
                const phase = getApplicationPhaseSummary(job, todayIso);
                const isIgnored = isJobIgnoredStatus(job.statut);
                const isStandby = isJobStandbyStatus(job.statut);
                const isFilled = isJobFilledStatus(job.statut);
                const paruDate = job.dateParution || '';
                const standbyReminder = job.dateRappelStandby || job.prochaineEtapeDate || '';
                const effectiveRelance = job.dateRelance
                  ? job.dateRelance > todayIso
                    ? clampToRelanceWorkday(job.dateRelance)
                    : job.dateRelance
                  : job.dateEnvoi
                  ? computeAutoRelanceDate(job.dateEnvoi, 7)
                  : '';

                const effectiveInterviews = getEffectiveInterviews(job, todayIso).filter(
                  (r) => r.status !== 'Annulé'
                );
                const nextActiveInt = getNextActiveInterview(job, todayIso);
                const relanceDone = isJobRelanceDone(job, todayIso);
                const paruDone = Boolean(paruDate) && paruDate <= todayIso;
                const envoiDone = Boolean(job.dateEnvoi) && job.dateEnvoi <= todayIso;
                const entretienDone =
                  effectiveInterviews.length > 0 &&
                  !nextActiveInt &&
                  effectiveInterviews.some(
                    (r) => r.status === 'Effectué' || r.status === 'Attente retour'
                  );
                const merciDone =
                  Boolean(job.dateRemerciement) && job.dateRemerciement <= todayIso;

                const relanceIsUrgent =
                  !relanceDone &&
                  Boolean(effectiveRelance) &&
                  (job.statut === 'À relancer' ||
                    (nextStep?.kind === 'relance' && nextStep?.level === 'urgent') ||
                    effectiveRelance <= todayIso);

                const primaryIntDate =
                  nextActiveInt?.date ||
                  job.dateEntretien ||
                  effectiveInterviews[effectiveInterviews.length - 1]?.date ||
                  '';

                const milestones: Array<{
                  key: string;
                  date: string;
                  customText?: string;
                  state: 'done' | 'planned' | 'alert' | 'empty';
                  auto: boolean;
                  missing: boolean;
                }> = [
                  {
                    key: 'Publiée',
                    date: paruDate,
                    state: paruDone ? 'done' : 'empty',
                    auto: false,
                    missing: !paruDate,
                  },
                  {
                    key: 'Envoi',
                    date: job.dateEnvoi,
                    state: envoiDone ? 'done' : job.dateEnvoi ? 'planned' : 'empty',
                    auto: false,
                    missing: false,
                  },
                  {
                    key: 'Relance',
                    date: effectiveRelance,
                    state: !effectiveRelance
                      ? 'empty'
                      : relanceDone
                      ? 'done'
                      : 'alert',
                    auto: !job.dateRelance && Boolean(job.dateEnvoi),
                    missing: false,
                  },
                  {
                    key:
                      effectiveInterviews.length > 1
                        ? `Entretien (${effectiveInterviews.length})`
                        : 'Entretien',
                    date: primaryIntDate,
                    customText:
                      effectiveInterviews.length === 0
                        ? undefined
                        : nextActiveInt
                        ? `${nextActiveInt.date ? formatShortDate(nextActiveInt.date) : 'Date ?'}${
                            nextActiveInt.mode !== 'À confirmer'
                              ? ` · ${nextActiveInt.mode}`
                              : ''
                          }`
                        : primaryIntDate
                        ? formatShortDate(primaryIntDate)
                        : `${effectiveInterviews.length} tour(s)`,
                    state:
                      effectiveInterviews.length === 0 && !job.dateEntretien
                        ? 'empty'
                        : entretienDone
                        ? 'done'
                        : 'planned',
                    auto: false,
                    missing: false,
                  },
                  {
                    key: 'Merci',
                    date: job.dateRemerciement,
                    state: !job.dateRemerciement
                      ? 'empty'
                      : merciDone
                      ? 'done'
                      : 'planned',
                    auto: false,
                    missing: false,
                  },
                ];

                const accentLeftBorder = isSelected
                  ? 'border-l-sky-700'
                  : nextStep?.level === 'urgent'
                  ? 'border-l-amber-500'
                  : isStandby
                  ? 'border-l-violet-600'
                  : job.statut === 'Entretien' ||
                    job.statut === 'Offre reçue' ||
                    job.scoreSur10 >= 8.5
                  ? 'border-l-emerald-600'
                  : phase.isSent || job.scoreSur10 >= 7
                  ? 'border-l-sky-500'
                  : 'border-l-slate-400';

                return (
                  <div
                    key={job.id}
                    onClick={() => selectJob(job.id)}
                    className={`rounded-xl border border-l-[6px] ${accentLeftBorder} p-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-200 shadow-md'
                        : isStandby
                        ? 'bg-violet-50/70 border-violet-300 shadow-sm hover:border-violet-400'
                        : isIgnored
                        ? 'bg-slate-200/70 border-slate-300 opacity-70 hover:opacity-100'
                        : idx % 2 === 1
                        ? 'bg-slate-100 border-slate-300 shadow-sm hover:border-slate-400'
                        : 'bg-white border-slate-300 shadow-sm hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className="pt-0.5 shrink-0 flex flex-col items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isIgnored}
                            onChange={() => handleToggleIgnoreJob(job)}
                            title={
                              isIgnored
                                ? 'Réactiver cette offre'
                                : 'Cocher : pas intéressé (écarter)'
                            }
                            className="w-4 h-4 rounded border-slate-300 text-slate-700 focus:ring-sky-500 cursor-pointer"
                          />
                        </div>
                        <span
                          className={`w-6 h-6 rounded-md text-xs font-extrabold tabular-nums inline-flex items-center justify-center shrink-0 mt-0.5 ${
                            rankNum <= 3
                              ? 'bg-[#0B192C] text-white'
                              : 'bg-slate-200 text-slate-800'
                          }`}
                        >
                          {rankNum}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-extrabold text-slate-950 leading-snug">
                            {job.entreprise} — {job.poste}
                          </p>
                          <p className="text-xs text-slate-600">
                            {[
                              job.adresse,
                              job.distanceTemps,
                              job.contrat,
                              job.salaire || 'Salaire non précisé',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                            <span
                              className={`font-mono ${
                                paruDate ? 'text-slate-700 font-semibold' : 'font-medium text-slate-500'
                              }`}
                            >
                              {paruDate
                                ? `Publiée le ${formatFrDate(paruDate)}`
                                : 'Date publiée manquante'}
                            </span>
                            {job.matchingSkills.length > 0 && (
                              <span className="text-emerald-700 font-semibold">
                                · {job.matchingSkills.length} comp. CV
                              </span>
                            )}
                            {job.lienAnnonce ? (
                              <a
                                href={sanitizeExternalUrl(job.lienAnnonce)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Ouvrir l’annonce
                              </a>
                            ) : (
                              <span className="text-slate-400">Aucun lien</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {turnState.turn === 'waiting' && (
                          <span
                            title={turnState.label}
                            aria-label={turnState.label}
                            className="w-10 h-10 rounded-full border-2 border-amber-500 bg-white inline-flex items-center justify-center shadow-xs shrink-0"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="w-5 h-5 text-amber-600"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M5 3h14" />
                              <path d="M5 21h14" />
                              <path d="M7 3v3.5c0 2.2 2 4 5 5.5-3 1.5-5 3.3-5 5.5V21" />
                              <path d="M17 3v3.5c0 2.2-2 4-5 5.5 3 1.5 5 3.3 5 5.5V21" />
                              <path d="M9.5 18.5h5L12 16l-2.5 2.5z" fill="currentColor" stroke="none" />
                            </svg>
                          </span>
                        )}
                        {turnState.turn === 'user' && (
                          <span
                            title={turnState.label}
                            aria-label={turnState.label}
                            className="w-10 h-10 rounded-full border-2 border-sky-600 bg-white overflow-hidden inline-flex items-center justify-center shadow-xs shrink-0"
                          >
                            <img
                              src={handBallActionImg}
                              alt="À moi de jouer"
                              className="w-full h-full object-contain p-0.5"
                            />
                          </span>
                        )}
                        <div className="text-right shrink-0 space-y-1">
                          <span
                            className={`text-base font-extrabold tabular-nums ${
                              job.scoreSur10 >= 8.5
                                ? 'text-emerald-700'
                                : job.scoreSur10 >= 7
                                ? 'text-sky-700'
                                : job.scoreSur10 >= 5
                                ? 'text-indigo-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {formatScore(job.scoreSur10)}
                            <span className="text-[11px] font-semibold text-slate-400"> /10</span>
                          </span>
                          <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden ml-auto">
                            <div
                              className={`h-full rounded-full ${
                                job.scoreSur10 >= 8.5
                                  ? 'bg-emerald-600'
                                  : job.scoreSur10 >= 7
                                  ? 'bg-sky-600'
                                  : job.scoreSur10 >= 5
                                  ? 'bg-indigo-500'
                                  : 'bg-slate-400'
                              }`}
                              style={{ width: `${Math.min(100, job.scoreSur10 * 10)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Row 1: Phase + Standby Checkbox/Date + Next Step Alarm (No Overlap) */}
                    <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                          <div
                            className={`text-xs font-extrabold inline-flex items-center gap-1 ${phase.toneClass}`}
                          >
                            {phase.isSent ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : isStandby ? (
                              <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{phase.label}</span>
                            {job.dateEnvoi && (
                              <span className="font-normal text-slate-500">
                                ({formatShortDate(job.dateEnvoi)})
                              </span>
                            )}
                          </div>

                          {/* Case Standby directe avec date de rappel */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 text-[11px]"
                          >
                            <label className="inline-flex items-center gap-1 font-bold text-violet-800 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={isStandby}
                                onChange={() => handleToggleStandbyJob(job)}
                                className="w-3.5 h-3.5 rounded border-violet-300 text-violet-700 focus:ring-violet-500 cursor-pointer"
                              />
                              Standby
                            </label>
                            {isStandby && (
                              <input
                                type="date"
                                value={standbyReminder}
                                onChange={(e) =>
                                  updateJob(job.id, {
                                    statut: 'Standby',
                                    dateRappelStandby: e.target.value,
                                    prochaineEtapeDate: e.target.value,
                                    prochaineEtapeLabel: `Rappel Standby ${job.entreprise}`,
                                  })
                                }
                                title="Date de rappel Standby (synchronisée Calendrier)"
                                className="px-1.5 py-0.5 text-[11px] font-mono border border-violet-300 rounded bg-white text-violet-950"
                              />
                            )}
                          </div>

                          {/* Case Poste pourvu / annonce retirée */}
                          <label
                            onClick={(e) => e.stopPropagation()}
                            title="Cocher si l’annonce a été retirée ou le poste pourvu (retiré de la liste active, compté à part des refus profil)"
                            className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer select-none ${
                              isFilled ? 'text-amber-800' : 'text-slate-600 hover:text-amber-800'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isFilled}
                              onChange={() => handleToggleFilledJob(job)}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                            />
                            Poste pourvu
                          </label>

                          {/* Case Non retenu (NÉGATIF réel, hors poste pourvu) */}
                          <label
                            onClick={(e) => e.stopPropagation()}
                            title="Cocher en cas de refus réel de l’entreprise (pas pris, hors poste déjà pourvu)"
                            className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer select-none ${
                              isJobNegativeStatus(job.statut)
                                ? 'text-rose-800'
                                : 'text-slate-600 hover:text-rose-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isJobNegativeStatus(job.statut)}
                              onChange={() => handleToggleNegativeJob(job)}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                            />
                            Non retenu
                          </label>
                        </div>

                        {nextStep && (
                          <div className="ml-auto shrink-0 max-w-[46%] sm:max-w-[300px] flex justify-end">
                            <div
                              title={`${nextStep.label} · ${nextStep.detail}`}
                              className={`inline-flex items-start gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md leading-snug text-left ${
                                nextStep.level === 'urgent' || nextStep.kind === 'relance'
                                  ? 'bg-amber-100 text-amber-950 border border-amber-400'
                                  : nextStep.kind === 'standby'
                                  ? 'bg-violet-100 text-violet-950 border border-violet-300'
                                  : nextStep.kind === 'waiting'
                                  ? 'bg-amber-50/70 text-amber-900 border border-amber-200'
                                  : nextStep.level === 'soon' ||
                                    nextStep.level === 'planned'
                                  ? 'bg-sky-100 text-sky-950 border border-sky-300'
                                  : /relance effectuée/i.test(nextStep.label)
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                              }`}
                            >
                              {nextStep.kind === 'waiting' ? (
                                <Hourglass className="w-3 h-3 shrink-0 mt-0.5 text-amber-600" />
                              ) : (
                                <Bell className="w-3 h-3 shrink-0 mt-0.5" />
                              )}
                              <span className="line-clamp-2">
                                {formatCardNextStepCompact(
                                  nextStep.label,
                                  nextStep.detail,
                                  job.entreprise
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Footer Row 2: Full-Width 5-Step Jalons Bar (Publiée -> Envoi -> Relance -> Entretien -> Merci) */}
                      <div className="grid grid-cols-5 gap-2 pt-1.5 border-t border-slate-200/80">
                        {milestones.map((m) => {
                          const filled = Boolean(m.date);
                          return (
                            <div key={m.key} className="text-left min-w-0">
                              <div
                                className={`h-1.5 rounded-full mb-1 ${
                                  m.state === 'done'
                                    ? 'bg-emerald-600'
                                    : m.state === 'alert'
                                    ? 'bg-amber-500'
                                    : m.state === 'planned'
                                    ? 'bg-sky-500'
                                    : m.missing
                                    ? 'bg-slate-300'
                                    : 'bg-slate-200'
                                }`}
                              />
                              <div
                                className={`text-[10px] leading-tight truncate ${
                                  m.state === 'done'
                                    ? 'font-bold text-emerald-800'
                                    : m.state === 'alert'
                                    ? 'font-bold text-amber-800'
                                    : m.state === 'planned'
                                    ? 'font-bold text-sky-800'
                                    : m.missing
                                    ? 'font-semibold text-slate-600'
                                    : 'text-slate-400'
                                }`}
                              >
                                {m.key}
                              </div>
                              <div
                                className={`text-[10px] font-mono tabular-nums truncate ${
                                  m.state === 'alert'
                                    ? 'font-bold text-amber-900'
                                    : m.state === 'planned'
                                    ? 'font-bold text-sky-900'
                                    : m.state === 'done'
                                    ? 'font-semibold text-slate-800'
                                    : m.missing
                                    ? 'text-slate-500'
                                    : 'text-slate-400'
                                }`}
                              >
                                {m.customText
                                  ? m.customText
                                  : filled
                                  ? `${
                                      m.key === 'Relance'
                                        ? `${getRelanceTimeSlot(m.date).shortDay} ${formatShortDate(m.date)}`
                                        : formatShortDate(m.date)
                                    }${m.auto ? '*' : ''}`
                                  : m.missing
                                  ? 'Manque'
                                  : '—'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}

              {rankedJobs.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-600 bg-white rounded-xl border border-slate-200">
                  Aucune offre ne correspond aux filtres actuels. Décochez « Masquer écartées / standby » ou passez sur « Actives ».
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Editable Fiche + Jalons + CV/VAE Analysis */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5 xl:sticky xl:top-20">
            {selectedJob ? (
              <>
                {/* Top Summary */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-mono font-bold text-slate-500 truncate">
                      {selectedJob.entreprise}
                      {selectedJob.refAnnonce ? ` · ${selectedJob.refAnnonce}` : ''}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 leading-snug">
                      {selectedJob.poste}
                    </h3>
                    <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {selectedJob.adresse || 'Localisation à préciser'}
                      </span>
                      {selectedJob.distanceTemps && <span>· {selectedJob.distanceTemps}</span>}
                      <span>· {selectedJob.salaire || 'Salaire non renseigné'}</span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-2xl font-extrabold tabular-nums text-[#0B192C]">
                      {formatScore(selectedJob.scoreSur10)}
                      <span className="text-xs font-bold text-slate-400">/10</span>
                    </div>
                    <p className="text-[11px] font-mono font-bold text-sky-700 tabular-nums">
                      {selectedJob.compatibilitePct}% match CV
                    </p>
                  </div>
                </div>

                {/* Clear Triage & Quick Action Strip + Standby Reminder */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedJob.statut}
                      onChange={(e) => {
                        const nextStatus = e.target.value as JobApplicationStatus;
                        if (nextStatus === 'Envoyée' && !selectedJob.dateEnvoi) {
                          const rel = computeAutoRelanceDate(todayIso, 7);
                          const existingRel = selectedJob.dateRelance
                            ? clampToRelanceWorkday(selectedJob.dateRelance)
                            : '';
                          updateJob(selectedJob.id, {
                            statut: nextStatus,
                            dateEnvoi: todayIso,
                            dateRelance: existingRel || rel,
                            prochaineEtapeDate: existingRel || rel,
                            prochaineEtapeLabel: `Relancer ${selectedJob.entreprise}`,
                          });
                        } else if (isJobStandbyStatus(nextStatus)) {
                          const rDate = selectedJob.dateRappelStandby
                            ? clampToRelanceWorkday(selectedJob.dateRappelStandby)
                            : computeAutoRelanceDate(todayIso, 7);
                          updateJob(selectedJob.id, {
                            statut: nextStatus,
                            dateRappelStandby: rDate,
                            prochaineEtapeDate: rDate,
                            prochaineEtapeLabel: `Rappel Standby ${selectedJob.entreprise}`,
                          });
                        } else {
                          updateJob(selectedJob.id, { statut: nextStatus });
                        }
                      }}
                      className={`text-xs font-bold border rounded-lg px-2.5 py-1.5 ${getStatusTextClass(
                        selectedJob.statut
                      )}`}
                    >
                      {JOB_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleMarkSentToday(selectedJob)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Postulé Auj. (+J+7)
                    </button>

                    <label
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold border rounded-lg cursor-pointer whitespace-nowrap select-none ${
                        isJobStandbyStatus(selectedJob.statut)
                          ? 'bg-violet-700 text-white border-violet-700'
                          : 'border-slate-300 hover:bg-violet-50 text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isJobStandbyStatus(selectedJob.statut)}
                        onChange={() => handleToggleStandbyJob(selectedJob)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-violet-700 focus:ring-violet-500 cursor-pointer"
                      />
                      <span>Standby (temporiser)</span>
                    </label>

                    <label
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold border rounded-lg cursor-pointer whitespace-nowrap select-none ${
                        isJobFilledStatus(selectedJob.statut)
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'border-slate-300 hover:bg-amber-50 text-slate-700 hover:text-amber-900'
                      }`}
                      title="Annonce retirée ou poste déjà pourvu (retiré de la liste active, compté à part des refus profil)"
                    >
                      <input
                        type="checkbox"
                        checked={isJobFilledStatus(selectedJob.statut)}
                        onChange={() => handleToggleFilledJob(selectedJob)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                      <span>Poste pourvu / retirée</span>
                    </label>

                    <label
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold border rounded-lg cursor-pointer whitespace-nowrap select-none ${
                        isJobNegativeStatus(selectedJob.statut)
                          ? 'bg-rose-700 text-white border-rose-700'
                          : 'border-slate-300 hover:bg-rose-50 text-slate-700 hover:text-rose-900'
                      }`}
                      title="Retour négatif : candidature non retenue (hors poste déjà pourvu)"
                    >
                      <input
                        type="checkbox"
                        checked={isJobNegativeStatus(selectedJob.statut)}
                        onChange={() => handleToggleNegativeJob(selectedJob)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                      />
                      <span>Non retenu (Négatif)</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => updateJob(selectedJob.id, { statut: 'Pas intéressé' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Pas intéressé
                    </button>
                  </div>

                  {/* Case Standby : saisie rapide de la date de rappel */}
                  {isJobStandbyStatus(selectedJob.statut) && (
                    <div className="rounded-lg bg-violet-50 border border-violet-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <PauseCircle className="w-4 h-4 text-violet-700 shrink-0" />
                        <span className="font-bold text-violet-950">Rappel Standby :</span>
                        <input
                          type="date"
                          value={
                            selectedJob.dateRappelStandby ||
                            selectedJob.prochaineEtapeDate ||
                            ''
                          }
                          onChange={(e) => {
                            const rawVal = e.target.value;
                            const val = rawVal ? clampToRelanceWorkday(rawVal) : '';
                            if (rawVal && val !== rawVal) {
                              setSavedNotice(
                                'Rappel week-end décalé au lundi après-midi (créneau ouvré lun. apr.-midi → ven. matin).'
                              );
                            }
                            updateJob(selectedJob.id, {
                              statut: 'Standby',
                              dateRappelStandby: val,
                              prochaineEtapeDate: val,
                              prochaineEtapeLabel: `Rappel Standby ${selectedJob.entreprise}`,
                            });
                          }}
                          className="px-2 py-1 font-mono text-xs border border-violet-300 rounded bg-white text-violet-950"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleStandbyJob(
                              selectedJob,
                              computeAutoRelanceDate(todayIso, 7)
                            )
                          }
                          className="px-2 py-1 text-[11px] font-bold bg-white border border-violet-300 hover:bg-violet-100 text-violet-900 rounded cursor-pointer"
                        >
                          +7j
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleStandbyJob(
                              selectedJob,
                              computeAutoRelanceDate(todayIso, 14)
                            )
                          }
                          className="px-2 py-1 text-[11px] font-bold bg-white border border-violet-300 hover:bg-violet-100 text-violet-900 rounded cursor-pointer"
                        >
                          +14j
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Prochaine étape & Alarme (synchro Calendrier) */}
                {(() => {
                  const step = getEffectiveNextStep(selectedJob, todayIso);
                  if (!step) return null;
                  const activeRoundForBtn =
                    step.kind === 'interview'
                      ? getNextActiveInterview(selectedJob, todayIso)
                      : null;
                  return (
                    <div
                      className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                        step.level === 'urgent' || step.kind === 'relance'
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : step.kind === 'standby'
                          ? 'bg-violet-50 border-violet-200 text-violet-950'
                          : step.kind === 'waiting'
                          ? 'bg-amber-50/50 border-amber-200 text-amber-950'
                          : step.level === 'soon'
                          ? 'bg-sky-50 border-sky-300 text-sky-950'
                          : step.level === 'none' && /relance effectuée/i.test(step.label)
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-extrabold flex items-center gap-1.5">
                          {step.kind === 'waiting' ? (
                            <Hourglass className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                          ) : (
                            <Bell className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>Prochaine étape : {step.label}</span>
                        </p>
                        <p className="text-[11px] font-medium opacity-90">
                          {step.detail} · synchronisé dans le Calendrier Unifié
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {activeRoundForBtn && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateInterviewRound(
                                selectedJob,
                                activeRoundForBtn.id,
                                { status: 'Attente retour' }
                              )
                            }
                            title="Passer cet entretien en « Attente retour » et retirer l’alerte d’entretien"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-emerald-700 hover:bg-emerald-600 text-white rounded-md cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Fait · Attente retour
                          </button>
                        )}
                        {step.kind === 'relance' && step.isSuggestedDate && step.date && (
                          <button
                            type="button"
                            onClick={() =>
                              updateJob(selectedJob.id, {
                                dateRelance: step.date,
                                prochaineEtapeDate: step.date,
                                prochaineEtapeLabel: `Relancer ${selectedJob.entreprise}`,
                              })
                            }
                            className="px-2.5 py-1 text-[11px] font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-md cursor-pointer"
                          >
                            Fixer relance {formatShortDate(step.date)}
                          </button>
                        )}
                        {step.kind === 'relance' &&
                          selectedJob.dateRelance &&
                          selectedJob.dateRelance < todayIso && (
                            <button
                              type="button"
                              onClick={() =>
                                handleMarkRelanceDoneOnDate(
                                  selectedJob,
                                  selectedJob.dateRelance
                                )
                              }
                              title="Valider la relance avec la date déjà saisie sans la remplacer par aujourd'hui"
                              className="px-2.5 py-1 text-[11px] font-bold bg-emerald-700 hover:bg-emerald-600 text-white rounded-md cursor-pointer"
                            >
                              Faite le {formatShortDate(selectedJob.dateRelance)} ✓
                            </button>
                          )}
                        {step.kind === 'relance' && (
                          <button
                            type="button"
                            onClick={() => handleMarkFollowedUpToday(selectedJob)}
                            className={`px-2.5 py-1 text-[11px] font-bold text-white rounded-md cursor-pointer ${
                              step.level === 'urgent'
                                ? 'bg-amber-600 hover:bg-amber-500'
                                : 'bg-sky-700 hover:bg-sky-600'
                            }`}
                          >
                            Relancée Auj.
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Inline Editor: Offer Details, Link & Salary */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                      Modifier l’offre, le salaire & le lien internet
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveExplicit('Fiche')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                          hasUnsavedEdit
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-[#0B192C] hover:bg-slate-800 text-white'
                        }`}
                      >
                        <Save className="w-3.5 h-3.5" />
                        {hasUnsavedEdit ? 'Enregistrer les modifs' : 'Enregistrer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteJob(selectedJob.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Supprimer
                      </button>
                    </div>
                  </div>

                  {savedNotice && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{savedNotice}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Entreprise / Cabinet
                      </label>
                      <input
                        type="text"
                        value={selectedJob.entreprise}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { entreprise: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Intitulé du poste
                      </label>
                      <input
                        type="text"
                        value={selectedJob.poste}
                        onChange={(e) => updateJob(selectedJob.id, { poste: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Salaire (réel / annoncé)
                      </label>
                      <input
                        type="text"
                        value={selectedJob.salaire}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { salaire: e.target.value })
                        }
                        placeholder="Ex: 48 - 55 k€ (ou laisser vide)"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Contrat & Score (/10)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={selectedJob.contrat}
                          onChange={(e) =>
                            updateJob(selectedJob.id, { contrat: e.target.value })
                          }
                          placeholder="CDI"
                          className="w-1/2 px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                        />
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="10"
                          value={selectedJob.scoreSur10}
                          onChange={(e) => {
                            const val = Math.max(
                              0,
                              Math.min(10, Number(e.target.value) || 0)
                            );
                            updateJob(selectedJob.id, {
                              scoreSur10: val,
                              compatibilitePct: Math.round(val * 10),
                            });
                          }}
                          className="w-1/2 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Adresse / Ville
                      </label>
                      <input
                        type="text"
                        value={selectedJob.adresse}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { adresse: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">
                        Distance / Trajet
                      </label>
                      <input
                        type="text"
                        value={selectedJob.distanceTemps}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { distanceTemps: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>

                  {/* Job URL Field + Open Link + AI Scan Button + Inaccessible Fallback */}
                  <div className="text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block font-semibold text-slate-600">
                        Lien internet de l’annonce (URL)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowRescanBox((v) => !v);
                          setRescanError(null);
                        }}
                        className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                      >
                        {showRescanBox
                          ? 'Masquer zone texte'
                          : 'Coller le texte de l’annonce (IA)'}
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[200px]">
                        <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="url"
                          value={selectedJob.lienAnnonce}
                          onChange={(e) =>
                            updateJob(selectedJob.id, { lienAnnonce: e.target.value })
                          }
                          placeholder="https://www.hellowork.com/... ou LinkedIn / France Travail"
                          className="w-full pl-8 pr-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isRescanning}
                        onClick={() => handleRescanSelectedJob(selectedJob)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white rounded-lg shrink-0 whitespace-nowrap cursor-pointer"
                      >
                        {isRescanning ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Scan IA...
                          </>
                        ) : showRescanBox && rescanText.trim().length >= 15 ? (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Analyser texte (IA)
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Scanner le lien (IA)
                          </>
                        )}
                      </button>
                      {selectedJob.lienAnnonce.trim() && (
                        <a
                          href={sanitizeExternalUrl(selectedJob.lienAnnonce)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-sky-50 text-sky-700 border border-slate-300 rounded-lg shrink-0 whitespace-nowrap"
                        >
                          Ouvrir <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Canal / site :
                      </span>
                      <select
                        value={getEffectiveJobChannel(selectedJob)}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { canal: e.target.value })
                        }
                        aria-label="Canal ou site de l'annonce"
                        className={`px-2 py-1 text-[11px] font-bold rounded-md border cursor-pointer ${getChannelBadgeClasses(
                          getEffectiveJobChannel(selectedJob)
                        )}`}
                      >
                        {channelNameOptions.map((name) => (
                          <option key={name} value={name} className="bg-white text-slate-900">
                            {name}
                          </option>
                        ))}
                      </select>
                      {!selectedJob.canal && selectedJob.lienAnnonce.trim() && (
                        <span className="text-[10px] text-slate-400">
                          (détecté automatiquement via le lien)
                        </span>
                      )}
                      {selectedJob.dateParution && (
                        <span className="text-[10px] text-slate-500">
                          · Met à jour la veille au {formatFrDate(selectedJob.dateParution)}
                        </span>
                      )}
                    </div>

                    {rescanSuccess && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{rescanSuccess}</span>
                      </div>
                    )}

                    {rescanError && (
                      <div className="p-2.5 bg-red-50 border border-red-300 rounded-lg text-xs text-red-800 font-bold flex items-start gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                        <span>{rescanError}</span>
                      </div>
                    )}

                    {(showRescanBox || rescanNeedsManualText) && (
                      <div
                        className={`p-3 rounded-lg border space-y-2 ${
                          rescanNeedsManualText
                            ? 'bg-amber-50/80 border-amber-300'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        {rescanNeedsManualText && (
                          <p className="text-xs font-bold text-amber-900">
                            Page inaccessible automatiquement. Copiez-collez le texte de l’annonce ci-dessous puis cliquez sur « Analyser ce texte & Mettre à jour classement ».
                          </p>
                        )}
                        <p className="text-[11px] text-slate-700">
                          {rescanNeedsManualText
                            ? 'Ouvrez l’annonce (bouton Ouvrir), sélectionnez le texte (Ctrl+A puis Ctrl+C) et collez-le ici :'
                            : 'Collez le texte de l’annonce ci-dessous pour extraire salaire, lieu, contrat et recalculer la compatibilité CV/VAE :'}
                        </p>
                        <textarea
                          rows={5}
                          value={rescanText}
                          onChange={(e) => setRescanText(e.target.value)}
                          placeholder="Collez ici le descriptif complet du poste, missions, lieu, salaire, profil requis..."
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowRescanBox(false);
                              setRescanError(null);
                              setRescanNeedsManualText(false);
                            }}
                            className="text-[11px] font-bold text-slate-600 hover:underline cursor-pointer"
                          >
                            Fermer
                          </button>
                          <button
                            type="button"
                            disabled={isRescanning || !rescanText.trim()}
                            onClick={() => handleRescanSelectedJob(selectedJob)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:opacity-50 text-white rounded-lg cursor-pointer transition-colors ${
                              rescanText.trim().length >= 15
                                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-sm'
                                : 'bg-[#0B192C] hover:bg-slate-800'
                            }`}
                          >
                            {isRescanning ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Analyse en cours...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                Analyser ce texte & Mettre à jour classement
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Editable Jalons Timeline */}
                <div className="border-t border-slate-200 pt-4 space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                    Jalons de suivi (corrigibles ou effaçables en 1 clic)
                  </h4>

                  <div className="space-y-2 text-xs">
                    {/* 0. Premier jalon : Publiée (date de parution de l'annonce) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 py-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">0. Publiée (annonce)</span>
                        {!selectedJob.dateParution && (
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-200/80 px-1.5 py-0.5 rounded">
                            À renseigner
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="date"
                          value={selectedJob.dateParution || ''}
                          onChange={(e) =>
                            updateJob(selectedJob.id, {
                              dateParution: e.target.value,
                            })
                          }
                          className="px-2 py-1 font-mono border border-slate-300 rounded-md bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateJob(selectedJob.id, { dateParution: todayIso })
                          }
                          className="px-2 py-1 text-[11px] font-bold bg-white border border-slate-300 hover:bg-sky-100 text-slate-700 rounded cursor-pointer"
                        >
                          Auj.
                        </button>
                        {selectedJob.dateParution && (
                          <button
                            type="button"
                            onClick={() =>
                              updateJob(selectedJob.id, { dateParution: '' })
                            }
                            title="Effacer la date de parution"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 1. Envoi */}
                    <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                      <span className="font-bold text-slate-700 w-28 shrink-0">
                        1. Envoi CV
                      </span>
                      <div className="flex items-center gap-1.5 flex-1 justify-end">
                        <input
                          type="date"
                          value={selectedJob.dateEnvoi}
                          onChange={(e) => {
                            const val = e.target.value;
                            const autoRelance = val
                              ? selectedJob.dateRelance
                                ? clampToRelanceWorkday(selectedJob.dateRelance)
                                : computeAutoRelanceDate(val, 7)
                              : selectedJob.dateRelance;
                            const wasPreSend = /préparer\s*&\s*envoyer/i.test(
                              selectedJob.prochaineEtapeLabel || ''
                            );
                            updateJob(selectedJob.id, {
                              dateEnvoi: val,
                              dateRelance: autoRelance,
                              prochaineEtapeDate: val
                                ? autoRelance
                                : selectedJob.prochaineEtapeDate,
                              prochaineEtapeLabel: val
                                ? wasPreSend || !selectedJob.prochaineEtapeLabel
                                  ? `Relancer ${selectedJob.entreprise}`
                                  : selectedJob.prochaineEtapeLabel
                                : selectedJob.prochaineEtapeLabel,
                              statut:
                                val && selectedJob.statut === 'À postuler'
                                  ? 'Envoyée'
                                  : !val && selectedJob.statut === 'Envoyée'
                                  ? 'À postuler'
                                  : selectedJob.statut,
                            });
                          }}
                          className="px-2 py-1 font-mono border border-slate-300 rounded-md bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleMarkSentToday(selectedJob)}
                          className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-700 rounded cursor-pointer"
                        >
                          Auj.
                        </button>
                        {selectedJob.dateEnvoi && (
                          <button
                            type="button"
                            onClick={() => handleClearDateEnvoi(selectedJob)}
                            title="Effacer la date d’envoi et repasser en À postuler"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 2. Relance */}
                    <div className="py-1.5 border-t border-slate-100 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-700 shrink-0">
                            2. Relance
                          </span>
                          {selectedJob.dateRelance && (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                isJobRelanceDone(selectedJob, todayIso)
                                  ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                                  : 'text-amber-900 bg-amber-50 border-amber-300'
                              }`}
                            >
                              {isJobRelanceDone(selectedJob, todayIso)
                                ? 'Effectuée'
                                : selectedJob.dateRelance < todayIso
                                ? 'En retard'
                                : `${getRelanceTimeSlot(selectedJob.dateRelance).shortDay} ${getRelanceTimeSlot(selectedJob.dateRelance).slotLabel}`.trim()}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 flex-1 justify-end">
                          <input
                            type="date"
                            value={selectedJob.dateRelance}
                            onChange={(e) => {
                              const rawVal = e.target.value;
                              const wd = rawVal ? getIsoWeekday(rawVal) : null;
                              const shouldClampWeekend = Boolean(
                                rawVal && rawVal > todayIso && (wd === 0 || wd === 6)
                              );
                              const val = shouldClampWeekend
                                ? clampToRelanceWorkday(rawVal)
                                : rawVal;
                              if (shouldClampWeekend) {
                                setSavedNotice(
                                  'Week-end décalé au lundi après-midi (relances uniquement du lundi après-midi au vendredi matin).'
                                );
                              }
                              const wasDone = isJobRelanceDone(selectedJob, todayIso);
                              updateJob(selectedJob.id, {
                                dateRelance: val,
                                prochaineEtapeDate: val
                                  ? wasDone
                                    ? computeAutoRelanceDate(val, 7)
                                    : val
                                  : selectedJob.prochaineEtapeDate,
                                prochaineEtapeLabel: val
                                  ? wasDone
                                    ? `Suivi relance ${selectedJob.entreprise}`
                                    : `Relancer ${selectedJob.entreprise}`
                                  : selectedJob.prochaineEtapeLabel,
                              });
                            }}
                            className="px-2 py-1 font-mono border border-slate-300 rounded-md bg-white"
                          />
                          {selectedJob.dateRelance && (
                            <label
                              title="Cocher si la relance a bien été envoyée à cette date (conserve la date saisie et passe le jalon au vert)"
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded border cursor-pointer select-none ${
                                isJobRelanceDone(selectedJob, todayIso)
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                  : 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50 hover:border-emerald-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isJobRelanceDone(selectedJob, todayIso)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    handleMarkRelanceDoneOnDate(
                                      selectedJob,
                                      selectedJob.dateRelance
                                    );
                                  } else {
                                    handleUnmarkRelanceDone(selectedJob);
                                  }
                                }}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              Faite
                            </label>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const target = computeAutoRelanceDate(
                                selectedJob.dateEnvoi || todayIso,
                                7
                              );
                              updateJob(selectedJob.id, {
                                dateRelance: target,
                                prochaineEtapeDate: target,
                                prochaineEtapeLabel: `Relancer ${selectedJob.entreprise}`,
                              });
                            }}
                            title="Calculer +7j ouvrés (lundi après-midi → vendredi matin)"
                            className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-700 rounded cursor-pointer"
                          >
                            +7j ouvré
                          </button>
                          {selectedJob.dateRelance && (
                            <button
                              type="button"
                              onClick={() => updateJob(selectedJob.id, { dateRelance: '' })}
                              title="Effacer la date de relance"
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Zone commentaire relance (visible uniquement dans le développé à droite) */}
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                            <MessageSquareText className="w-3.5 h-3.5 text-sky-600" />
                            Comment j’ai relancé (canal & résumé)
                          </label>
                          <div className="flex flex-wrap items-center gap-1">
                            {['LinkedIn', 'Téléphone', 'Email', 'Sur place'].map((canal) => (
                              <button
                                key={canal}
                                type="button"
                                onClick={() => {
                                  const current = (selectedJob.relanceDetails || '').trim();
                                  const nextVal = !current
                                    ? `${canal} : `
                                    : current.toLowerCase().includes(canal.toLowerCase())
                                    ? current
                                    : `${canal} · ${current}`;
                                  updateJob(selectedJob.id, { relanceDetails: nextVal });
                                }}
                                className="px-1.5 py-0.5 text-[10px] font-bold bg-white hover:bg-sky-50 text-slate-700 border border-slate-300 rounded cursor-pointer"
                              >
                                + {canal}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          value={selectedJob.relanceDetails || ''}
                          onChange={(e) =>
                            updateJob(selectedJob.id, { relanceDetails: e.target.value })
                          }
                          placeholder="Ex: Message LinkedIn au responsable prod, appel accueil à 10h, email de suivi..."
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>

                    {/* 3. Entretiens (multi-tours : 1, 2, 3...) */}
                    {(() => {
                      const rounds = getEffectiveInterviews(selectedJob, todayIso);
                      return (
                        <div className="py-2 border-t border-slate-100 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-700">
                                3. Entretiens
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {rounds.length === 0
                                  ? 'Aucun tour'
                                  : `${rounds.length} tour${rounds.length > 1 ? 's' : ''}`}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleAddInterviewRound(
                                  selectedJob,
                                  rounds.length === 0 ? '' : ''
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-md cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              {rounds.length === 0
                                ? 'Planifier entretien 1'
                                : `Ajouter entretien ${rounds.length + 1}`}
                            </button>
                          </div>

                          {rounds.length === 0 ? (
                            <div className="text-[11px] text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg px-3 py-2">
                              Suivez ici vos 1, 2 ou 3 tours d’entretien (Visio, Téléphone ou Présentiel), même si l’heure ou le lien ne sont pas encore confirmés.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {rounds.map((r) => {
                                const locTrimmed = r.locationOrLink.trim();
                                const isUrl = /^https?:\/\//i.test(locTrimmed);
                                const isMissingDetails =
                                  r.status === 'Planifié' &&
                                  (!r.time || !locTrimmed || !r.date);
                                return (
                                  <div
                                    key={r.id}
                                    className={`rounded-lg border p-2.5 space-y-2 ${
                                      r.status === 'Annulé'
                                        ? 'bg-slate-100/80 border-slate-200 opacity-65'
                                        : r.status === 'Attente retour'
                                        ? 'bg-amber-50/60 border-amber-200'
                                        : r.status === 'Effectué'
                                        ? 'bg-emerald-50/50 border-emerald-200'
                                        : 'bg-sky-50/50 border-sky-200'
                                    }`}
                                  >
                                    {/* Row 1: Tour + Mode + Statut + 1-click Attente retour + Delete */}
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-white">
                                          {r.mode === 'Visio' ? (
                                            <Video className="w-3 h-3" />
                                          ) : r.mode === 'Téléphone' ? (
                                            <Phone className="w-3 h-3" />
                                          ) : (
                                            <MapPin className="w-3 h-3" />
                                          )}
                                          Tour {r.round}
                                        </span>
                                        <select
                                          value={r.mode}
                                          onChange={(e) =>
                                            handleUpdateInterviewRound(selectedJob, r.id, {
                                              mode: e.target.value as JobInterviewMode,
                                            })
                                          }
                                          className="px-2 py-1 text-[11px] font-bold border border-slate-300 rounded bg-white text-slate-800"
                                        >
                                          {JOB_INTERVIEW_MODE_OPTIONS.map((m) => (
                                            <option key={m} value={m}>
                                              {m}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={r.status}
                                          onChange={(e) =>
                                            handleUpdateInterviewRound(selectedJob, r.id, {
                                              status: e.target.value as JobInterviewStatus,
                                            })
                                          }
                                          className={`px-2 py-1 text-[11px] font-bold border rounded ${
                                            r.status === 'Attente retour'
                                              ? 'bg-amber-50 border-amber-300 text-amber-900'
                                              : r.status === 'Effectué'
                                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                              : r.status === 'Annulé'
                                              ? 'bg-slate-100 border-slate-300 text-slate-600'
                                              : 'bg-white border-sky-300 text-sky-900'
                                          }`}
                                        >
                                          {JOB_INTERVIEW_STATUS_OPTIONS.map((s) => (
                                            <option key={s} value={s}>
                                              {s}
                                            </option>
                                          ))}
                                        </select>
                                        {r.status === 'Planifié' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleUpdateInterviewRound(selectedJob, r.id, {
                                                status: 'Attente retour',
                                              })
                                            }
                                            title="Passer cet entretien en « Attente retour » sans avoir à créer un Tour 2"
                                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded cursor-pointer"
                                          >
                                            <Hourglass className="w-3 h-3" />
                                            Fait · Attente retour
                                          </button>
                                        )}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveInterviewRound(selectedJob, r.id)
                                        }
                                        title={`Supprimer l’entretien ${r.round}`}
                                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {r.status === 'Attente retour' && (
                                      <div className="text-[11px] font-medium text-amber-900 bg-amber-100/70 border border-amber-200 rounded px-2 py-1 flex items-center gap-1.5">
                                        <Hourglass className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                        <span>
                                          Entretien effectué · en attente de retour entreprise (aucune alerte entretien active ; ajoutez un Tour {rounds.length + 1} uniquement si un suivant est confirmé).
                                        </span>
                                      </div>
                                    )}

                                    {/* Row 2: Date + Heure (facultative) */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="date"
                                          value={r.date}
                                          onChange={(e) =>
                                            handleUpdateInterviewRound(selectedJob, r.id, {
                                              date: e.target.value,
                                            })
                                          }
                                          className="flex-1 min-w-0 px-2 py-1 font-mono text-xs border border-slate-300 rounded-md bg-white"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleUpdateInterviewRound(selectedJob, r.id, {
                                              date: todayIso,
                                            })
                                          }
                                          className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-700 rounded cursor-pointer shrink-0"
                                        >
                                          Auj.
                                        </button>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <input
                                          type="time"
                                          value={r.time}
                                          onChange={(e) =>
                                            handleUpdateInterviewRound(selectedJob, r.id, {
                                              time: e.target.value,
                                            })
                                          }
                                          title="Heure (laisser vide si pas encore fixée)"
                                          className="flex-1 min-w-0 px-2 py-1 font-mono text-xs border border-slate-300 rounded-md bg-white"
                                        />
                                        {!r.time && (
                                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded shrink-0">
                                            Heure ?
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Row 3: Lieu ou lien visio */}
                                    <div className="flex items-center gap-1.5">
                                      <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      <input
                                        type="text"
                                        value={r.locationOrLink}
                                        onChange={(e) =>
                                          handleUpdateInterviewRound(selectedJob, r.id, {
                                            locationOrLink: e.target.value,
                                          })
                                        }
                                        placeholder={
                                          r.mode === 'Visio'
                                            ? 'Lien Visio (Teams / Meet / Zoom) — laisser vide si à recevoir'
                                            : r.mode === 'Téléphone'
                                            ? 'N° téléphone ou qui appelle (laisser vide si à confirmer)'
                                            : 'Lieu / adresse / salle — laisser vide si à préciser'
                                        }
                                        className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                                      />
                                      {isUrl && (
                                        <a
                                          href={sanitizeExternalUrl(locTrimmed)}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-sky-600 hover:bg-sky-500 text-white rounded shrink-0"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          Rejoindre
                                        </a>
                                      )}
                                    </div>

                                    {/* Row 4: Interlocuteurs & Notes */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <input
                                          type="text"
                                          value={r.contacts}
                                          onChange={(e) =>
                                            handleUpdateInterviewRound(selectedJob, r.id, {
                                              contacts: e.target.value,
                                            })
                                          }
                                          placeholder="Interlocuteurs (RH, Directeur...)"
                                          className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                                        />
                                      </div>
                                      <input
                                        type="text"
                                        value={r.notes}
                                        onChange={(e) =>
                                          handleUpdateInterviewRound(selectedJob, r.id, {
                                            notes: e.target.value,
                                          })
                                        }
                                        placeholder="Notes préparation / compte-rendu tour..."
                                        className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white"
                                      />
                                    </div>

                                    {isMissingDetails && (
                                      <div className="text-[10px] font-medium text-amber-800 flex items-center gap-1">
                                        <AlertTriangle className="w-3 h-3 shrink-0" />
                                        Infos en attente :{' '}
                                        {[
                                          !r.date ? 'date' : '',
                                          !r.time ? 'heure' : '',
                                          !locTrimmed
                                            ? r.mode === 'Visio'
                                              ? 'lien visio'
                                              : 'lieu / contact'
                                            : '',
                                        ]
                                          .filter(Boolean)
                                          .join(', ')}{' '}
                                        à compléter dès réception.
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* 4. Remerciement */}
                    <div className="flex flex-wrap items-center justify-between gap-2 py-1 border-t border-slate-100">
                      <span className="font-bold text-slate-700 w-28 shrink-0">
                        4. Remerciement
                      </span>
                      <div className="flex items-center gap-1.5 flex-1 justify-end">
                        <input
                          type="date"
                          value={selectedJob.dateRemerciement}
                          onChange={(e) =>
                            updateJob(selectedJob.id, { dateRemerciement: e.target.value })
                          }
                          className="px-2 py-1 font-mono border border-slate-300 rounded-md bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateJob(selectedJob.id, { dateRemerciement: todayIso })
                          }
                          className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-sky-100 text-slate-700 rounded cursor-pointer"
                        >
                          Auj.
                        </button>
                        {selectedJob.dateRemerciement && (
                          <button
                            type="button"
                            onClick={() =>
                              updateJob(selectedJob.id, { dateRemerciement: '' })
                            }
                            title="Effacer"
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 5. Prochain jalon libre */}
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-700">Prochain jalon</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="date"
                            value={selectedJob.prochaineEtapeDate}
                            onChange={(e) =>
                              updateJob(selectedJob.id, {
                                prochaineEtapeDate: e.target.value,
                              })
                            }
                            className="px-2 py-1 font-mono border border-slate-300 rounded-md bg-white"
                          />
                          {(selectedJob.prochaineEtapeDate ||
                            selectedJob.prochaineEtapeLabel) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateJob(selectedJob.id, {
                                  prochaineEtapeDate: '',
                                  prochaineEtapeLabel: '',
                                })
                              }
                              title="Effacer le prochain jalon"
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={selectedJob.prochaineEtapeLabel}
                        onChange={(e) =>
                          updateJob(selectedJob.id, {
                            prochaineEtapeLabel: e.target.value,
                          })
                        }
                        placeholder="Ex: Appeler RH / Adapter CV..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    {/* Contact + Notes */}
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <input
                        type="text"
                        value={selectedJob.contact}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { contact: e.target.value })
                        }
                        placeholder="Contact (Nom, téléphone ou email recruteur)"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                      <textarea
                        rows={2}
                        value={selectedJob.notes}
                        onChange={(e) =>
                          updateJob(selectedJob.id, { notes: e.target.value })
                        }
                        placeholder="Notes personnelles..."
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        {hasUnsavedEdit
                          ? 'Modifications en attente de validation'
                          : savedNotice || 'Sauvegarde locale active'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSaveExplicit('Fiche & jalons')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                          hasUnsavedEdit
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-[#0B192C] hover:bg-slate-800 text-white'
                        }`}
                      >
                        <Save className="w-3.5 h-3.5" />
                        Enregistrer
                      </button>
                    </div>
                  </div>
                </div>

                {/* 5-Axis Breakdown */}
                <div className="border-t border-slate-200 pt-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                      Analyse Compétences & Compatibilité CV
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleRecalculateSkills(selectedJob)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Recalculer compétences
                    </button>
                  </div>
                  {[
                    {
                      label: 'Méthodes & Industrialisation',
                      val: selectedJob.breakdown.methodesIndus,
                    },
                    {
                      label: 'CAO SolidWorks · Access · ERP Cegid',
                      val: selectedJob.breakdown.caoErpStd,
                    },
                    {
                      label: 'Management & Culture Terrain',
                      val: selectedJob.breakdown.managementTerrain,
                    },
                    {
                      label: 'Supply Chain & Achats (2,4 M€)',
                      val: selectedJob.breakdown.supplyChainAchats,
                    },
                    {
                      label: 'Proximité Profil & Trajet La Biolle',
                      val: selectedJob.breakdown.proximiteProfil,
                    },
                  ].map((axis) => (
                    <div key={axis.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{axis.label}</span>
                        <span className="font-mono font-bold tabular-nums text-slate-900">
                          {formatScore(axis.val)} / 10
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sky-600 rounded-full transition-all"
                          style={{ width: `${Math.min(100, axis.val * 10)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Matching CV Skills */}
                {selectedJob.matchingSkills.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Points forts CV détectés sur cette annonce
                    </h4>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {selectedJob.matchingSkills.map((sk, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{sk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Linked VAE Situations */}
                {selectedJob.matchedSituationIds.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                      Preuves VAE UTT à montrer en entretien
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedJob.matchedSituationIds.map((sitId) => {
                        const sit = situationsById.get(sitId);
                        if (!sit) return null;
                        return (
                          <button
                            key={sitId}
                            type="button"
                            onClick={() => onOpenSituation(sitId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-sky-50 text-slate-800 hover:text-sky-800 border border-slate-200 hover:border-sky-300 rounded-lg transition-colors cursor-pointer"
                          >
                            <span>
                              Sit. {sit.number} · {sit.shortTitle}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Gaps & Pitch */}
                {selectedJob.gaps.length > 0 && (
                  <div className="space-y-1 bg-amber-50/70 border border-amber-200 rounded-lg p-3">
                    <h4 className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Points de vigilance / Écarts
                    </h4>
                    <ul className="space-y-0.5 text-xs text-amber-900">
                      {selectedJob.gaps.map((g, i) => (
                        <li key={i}>• {g}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedJob.pitchConseille && (
                  <div className="space-y-1 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <h4 className="text-xs font-extrabold text-slate-900">
                      Pitch & angle d’attaque conseillé
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {selectedJob.pitchConseille}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Sélectionnez une offre dans le tableau pour la modifier et consulter l’analyse CV/VAE.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TABLEAU SUIVI EXCEL (TOUS CHAMPS ÉDITABLES EN LIGNE) */}
      {activeTab === 'excel' && jobs.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-bold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="ALL">Tous les statuts ({jobs.length})</option>
                {JOB_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="text-xs font-bold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="ALL">Tous les canaux</option>
                {channelNameOptions.map((name) => {
                  const count = jobs.filter(
                    (j) => getEffectiveJobChannel(j) === name
                  ).length;
                  return (
                    <option key={name} value={name}>
                      {name} ({count})
                    </option>
                  );
                })}
              </select>
              {channelFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setChannelFilter('ALL')}
                  className="text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                >
                  Réinitialiser canal
                </button>
              )}
              <span className="text-xs text-slate-500 tabular-nums">
                {excelJobs.length} ligne(s) affichée(s)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {savedNotice && (
                <span className="text-xs font-bold text-emerald-700 px-2">
                  {savedNotice}
                </span>
              )}
              <button
                type="button"
                onClick={() => handleSaveExplicit('Tableau Excel')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  hasUnsavedEdit
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'border border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                Enregistrer
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0B192C] text-white hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exporter CSV (Excel FR)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                  <th className="py-2.5 px-2 text-center">Écarter</th>
                  <th className="py-2.5 px-2 text-center" title="Poste déjà pourvu / annonce retirée">Pourvu</th>
                  <th className="py-2.5 px-2">Score</th>
                  <th className="py-2.5 px-2.5">Entreprise</th>
                  <th className="py-2.5 px-2.5">Adresse & Dist.</th>
                  <th className="py-2.5 px-2.5 min-w-[210px]">Poste & Lien annonce</th>
                  <th className="py-2.5 px-2.5">Contrat / Salaire</th>
                  <th className="py-2.5 px-2.5">Contact</th>
                  <th className="py-2.5 px-2.5">Publiée</th>
                  <th className="py-2.5 px-2.5">Date envoi</th>
                  <th className="py-2.5 px-2.5">Date relance</th>
                  <th className="py-2.5 px-2.5">Date entretien</th>
                  <th className="py-2.5 px-2.5">Remerciement</th>
                  <th className="py-2.5 px-2.5">Prochain jalon</th>
                  <th className="py-2.5 px-2.5 min-w-[170px]">Notes</th>
                  <th className="py-2.5 px-2.5">Statut</th>
                  <th className="py-2.5 px-2 text-center">Suppr.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {excelJobs.map((job) => {
                  const isIgnored = isJobIgnoredStatus(job.statut);
                  const isFilled = isJobFilledStatus(job.statut);
                  return (
                    <tr
                      key={job.id}
                      className={`align-top ${
                        isIgnored || isFilled ? 'bg-slate-50/70 opacity-75' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={isIgnored}
                          onChange={() => handleToggleIgnoreJob(job)}
                          title="Cocher : pas intéressé"
                          className="w-4 h-4 rounded border-slate-300 text-slate-700 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="checkbox"
                          checked={isFilled}
                          onChange={() => handleToggleFilledJob(job)}
                          title="Cocher : annonce retirée / poste déjà pourvu"
                          className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="10"
                          value={job.scoreSur10}
                          onChange={(e) => {
                            const val = Math.max(
                              0,
                              Math.min(10, Number(e.target.value) || 0)
                            );
                            updateJob(job.id, {
                              scoreSur10: val,
                              compatibilitePct: Math.round(val * 10),
                            });
                          }}
                          className="w-14 px-1.5 py-1 font-mono font-bold tabular-nums border border-slate-200 rounded bg-white"
                        />
                      </td>
                      <td className="py-2 px-2.5">
                        <input
                          type="text"
                          value={job.entreprise}
                          onChange={(e) =>
                            updateJob(job.id, { entreprise: e.target.value })
                          }
                          className="w-32 px-1.5 py-1 font-bold text-slate-900 border border-slate-200 rounded bg-white"
                        />
                      </td>
                      <td className="py-2 px-2.5 space-y-1">
                        <input
                          type="text"
                          value={job.adresse}
                          onChange={(e) => updateJob(job.id, { adresse: e.target.value })}
                          placeholder="Ville"
                          className="w-32 px-1.5 py-1 border border-slate-200 rounded bg-white block"
                        />
                        <input
                          type="text"
                          value={job.distanceTemps}
                          onChange={(e) =>
                            updateJob(job.id, { distanceTemps: e.target.value })
                          }
                          placeholder="km / min"
                          className="w-32 px-1.5 py-1 text-[11px] text-slate-600 border border-slate-200 rounded bg-white block"
                        />
                      </td>
                      <td className="py-2 px-2.5 space-y-1">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={job.poste}
                            onChange={(e) => updateJob(job.id, { poste: e.target.value })}
                            className="w-48 px-1.5 py-1 font-bold text-slate-900 border border-slate-200 rounded bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedJobId(job.id);
                              setActiveTab('ranking');
                            }}
                            title="Voir fiche CV/VAE"
                            className="p-1 text-sky-700 hover:bg-sky-50 rounded cursor-pointer"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <input
                            type="url"
                            value={job.lienAnnonce}
                            onChange={(e) =>
                              updateJob(job.id, { lienAnnonce: e.target.value })
                            }
                            placeholder="https://lien-annonce..."
                            className="w-48 px-1.5 py-1 text-[11px] border border-slate-200 rounded bg-white"
                          />
                          {job.lienAnnonce.trim() && (
                            <a
                              href={sanitizeExternalUrl(job.lienAnnonce)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Ouvrir l’annonce"
                              className="p-1 text-sky-700 hover:bg-sky-50 rounded"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <select
                            value={getEffectiveJobChannel(job)}
                            onChange={(e) =>
                              updateJob(job.id, { canal: e.target.value })
                            }
                            aria-label={`Canal ${job.entreprise}`}
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded border cursor-pointer ${getChannelBadgeClasses(
                              getEffectiveJobChannel(job)
                            )}`}
                          >
                            {channelNameOptions.map((name) => (
                              <option
                                key={name}
                                value={name}
                                className="bg-white text-slate-900"
                              >
                                {name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-2 px-2.5 space-y-1">
                        <input
                          type="text"
                          value={job.contrat}
                          onChange={(e) => updateJob(job.id, { contrat: e.target.value })}
                          placeholder="CDI"
                          className="w-28 px-1.5 py-1 border border-slate-200 rounded bg-white block"
                        />
                        <input
                          type="text"
                          value={job.salaire}
                          onChange={(e) => updateJob(job.id, { salaire: e.target.value })}
                          placeholder="Salaire..."
                          className="w-28 px-1.5 py-1 text-[11px] border border-slate-200 rounded bg-white block"
                        />
                      </td>
                      <td className="py-2 px-2.5">
                        <input
                          type="text"
                          value={job.contact}
                          onChange={(e) => updateJob(job.id, { contact: e.target.value })}
                          placeholder="Nom / email"
                          className="w-28 px-1.5 py-1 text-xs border border-slate-200 rounded bg-white"
                        />
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={job.dateParution || ''}
                            onChange={(e) =>
                              updateJob(job.id, { dateParution: e.target.value })
                            }
                            className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                          {job.dateParution && (
                            <button
                              type="button"
                              onClick={() => updateJob(job.id, { dateParution: '' })}
                              title="Effacer date publiée"
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={job.dateEnvoi}
                            onChange={(e) => {
                              const val = e.target.value;
                              const autoRel = val
                                ? job.dateRelance
                                  ? clampToRelanceWorkday(job.dateRelance)
                                  : computeAutoRelanceDate(val, 7)
                                : job.dateRelance;
                              updateJob(job.id, {
                                dateEnvoi: val,
                                dateRelance: autoRel,
                                prochaineEtapeDate: val ? autoRel : job.prochaineEtapeDate,
                                prochaineEtapeLabel: val
                                  ? `Relancer ${job.entreprise}`
                                  : job.prochaineEtapeLabel,
                                statut:
                                  val && job.statut === 'À postuler'
                                    ? 'Envoyée'
                                    : !val && job.statut === 'Envoyée'
                                    ? 'À postuler'
                                    : job.statut,
                              });
                            }}
                            className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                          {job.dateEnvoi && (
                            <button
                              type="button"
                              onClick={() => handleClearDateEnvoi(job)}
                              title="Effacer date envoi"
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={job.dateRelance}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const wd = raw ? getIsoWeekday(raw) : null;
                              const shouldClampWeekend = Boolean(
                                raw && raw > todayIso && (wd === 0 || wd === 6)
                              );
                              const val = shouldClampWeekend
                                ? clampToRelanceWorkday(raw)
                                : raw;
                              if (shouldClampWeekend) {
                                setSavedNotice(
                                  'Week-end décalé au lundi après-midi (fenêtre lun. apr.-midi → ven. matin).'
                                );
                              }
                              const wasDone = isJobRelanceDone(job, todayIso);
                              updateJob(job.id, {
                                dateRelance: val,
                                prochaineEtapeDate: val
                                  ? wasDone
                                    ? computeAutoRelanceDate(val, 7)
                                    : val
                                  : job.prochaineEtapeDate,
                                prochaineEtapeLabel: val
                                  ? wasDone
                                    ? `Suivi relance ${job.entreprise}`
                                    : `Relancer ${job.entreprise}`
                                  : job.prochaineEtapeLabel,
                              });
                            }}
                            className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                          {job.dateRelance && (
                            <input
                              type="checkbox"
                              checked={isJobRelanceDone(job, todayIso)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  handleMarkRelanceDoneOnDate(job, job.dateRelance);
                                } else {
                                  handleUnmarkRelanceDone(job);
                                }
                              }}
                              title="Cocher si la relance a été effectuée à cette date"
                              className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 cursor-pointer"
                            />
                          )}
                          {job.dateRelance && (
                            <button
                              type="button"
                              onClick={() => updateJob(job.id, { dateRelance: '' })}
                              title="Effacer"
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={job.dateEntretien}
                            onChange={(e) => {
                              const nextDate = e.target.value;
                              const existing = getEffectiveInterviews(job, todayIso);
                              if (existing.length === 0 && nextDate) {
                                handleAddInterviewRound(job, nextDate);
                              } else if (existing.length > 0) {
                                const target = getNextActiveInterview(job, todayIso) || existing[0];
                                handleUpdateInterviewRound(job, target.id, { date: nextDate });
                              } else {
                                updateJob(job.id, { dateEntretien: nextDate });
                              }
                            }}
                            className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                          {job.dateEntretien && (
                            <button
                              type="button"
                              onClick={() => {
                                const existing = getEffectiveInterviews(job, todayIso);
                                if (existing.length > 0) {
                                  const target = getNextActiveInterview(job, todayIso) || existing[0];
                                  handleUpdateInterviewRound(job, target.id, { date: '' });
                                } else {
                                  updateJob(job.id, { dateEntretien: '' });
                                }
                              }}
                              title="Effacer"
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={job.dateRemerciement}
                            onChange={(e) =>
                              updateJob(job.id, { dateRemerciement: e.target.value })
                            }
                            className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                          {job.dateRemerciement && (
                            <button
                              type="button"
                              onClick={() => updateJob(job.id, { dateRemerciement: '' })}
                              title="Effacer"
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 space-y-1">
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={job.prochaineEtapeDate}
                            onChange={(e) =>
                              updateJob(job.id, { prochaineEtapeDate: e.target.value })
                            }
                            className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                          />
                          {(job.prochaineEtapeDate || job.prochaineEtapeLabel) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateJob(job.id, {
                                  prochaineEtapeDate: '',
                                  prochaineEtapeLabel: '',
                                })
                              }
                              title="Effacer"
                              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={job.prochaineEtapeLabel}
                          onChange={(e) =>
                            updateJob(job.id, { prochaineEtapeLabel: e.target.value })
                          }
                          placeholder="Action..."
                          className="w-36 px-1.5 py-1 text-[11px] border border-slate-200 rounded bg-white"
                        />
                      </td>
                      <td className="py-2 px-2.5">
                        <input
                          type="text"
                          value={job.notes}
                          onChange={(e) => updateJob(job.id, { notes: e.target.value })}
                          className="w-44 px-1.5 py-1 text-xs border border-slate-200 rounded bg-white"
                        />
                      </td>
                      <td className="py-2 px-2.5">
                        <select
                          value={job.statut}
                          onChange={(e) =>
                            updateJob(job.id, {
                              statut: e.target.value as JobApplicationStatus,
                            })
                          }
                          className={`px-2 py-1 text-xs font-bold border rounded ${getStatusTextClass(
                            job.statut
                          )}`}
                        >
                          {JOB_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => deleteJob(job.id)}
                          title="Supprimer cette ligne"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SOUMETTRE UNE NOUVELLE OFFRE (URL / TEXTE + IA + MANUEL) */}
      {activeTab === 'submit' && (() => {
        const lastCreatedJob = lastCreatedJobId
          ? jobs.find((j) => j.id === lastCreatedJobId) ?? null
          : null;
        return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAnalyzeWithAi}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  Nouvelle offre par lien internet ou copier-coller (IA + CV/VAE)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Cet ajout crée une <strong>nouvelle fiche séparée</strong> sans jamais écraser vos offres déjà enregistrées.
                </p>
              </div>
              {(submitUrl || submitText || lastCreatedJob) && (
                <button
                  type="button"
                  onClick={openCleanSubmitForm}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer shrink-0"
                >
                  Vider / Nouveau formulaire
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                1. Lien internet de l’annonce (URL) — scan IA automatique
              </label>
              <input
                type="url"
                value={submitUrl}
                onChange={(e) => {
                  setSubmitUrl(e.target.value);
                  setSubmitNeedsManualText(false);
                }}
                placeholder="https://www.hellowork.com/... ou https://candidat.francetravail.fr/..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>

            {submitNeedsManualText && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 space-y-1">
                <p className="font-extrabold">
                  Page inaccessible automatiquement (protection anti-robot ou hébergement statique sans serveur)
                </p>
                <p>
                  Ouvrez le lien dans votre navigateur, faites <strong>Ctrl+A</strong> puis{' '}
                  <strong>Ctrl+C</strong>, collez le texte dans le cadre 2 ci-dessous et cliquez sur{' '}
                  <strong>« Analyser le texte collé, enregistrer & classer »</strong>. Le lien URL sera conservé.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                2. Texte complet de l’annonce (à coller pour analyse IA / CV-VAE directe)
              </label>
              <textarea
                rows={8}
                value={submitText}
                onChange={(e) => setSubmitText(e.target.value)}
                placeholder="Collez ici l’intitulé du poste, l’entreprise, le lieu, les missions, le profil recherché et le salaire..."
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:border-sky-500 ${
                  submitNeedsManualText
                    ? 'border-amber-400 bg-amber-50/30 ring-2 ring-amber-200'
                    : 'border-slate-300'
                }`}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPlanRelance}
                onChange={(e) => setAutoPlanRelance(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              Planifier automatiquement une échéance d’envoi à J+2 dans le planning
            </label>

            {analyzeError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 font-medium">
                {analyzeError}
              </div>
            )}
            {analyzeWarning && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 font-medium">
                {analyzeWarning}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={isAnalyzing}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold disabled:opacity-60 text-white rounded-lg cursor-pointer transition-colors ${
                  submitText.trim().length >= 20
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-sky-600 hover:bg-sky-500'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyse IA & calcul compatibilité en cours...
                  </>
                ) : submitNeedsManualText || submitText.trim() ? (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyser le texte collé, enregistrer & classer
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Scanner le lien, remplir le tableau & classer
                  </>
                )}
              </button>
            </div>

            {lastCreatedJob && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Offre ajoutée au classement (
                      {lastAnalysisMode === 'gemini'
                        ? 'Analyse IA Gemini ✓'
                        : 'Analyse locale CV/VAE ✓'}
                      )
                    </span>
                  </div>
                  <span className="text-xs font-extrabold font-mono text-emerald-800 bg-white border border-emerald-300 px-2 py-0.5 rounded-md">
                    {formatScore(lastCreatedJob.scoreSur10)}/10 · {lastCreatedJob.compatibilitePct}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-800">
                  <div>
                    <strong>Poste :</strong> {lastCreatedJob.poste}
                  </div>
                  <div>
                    <strong>Entreprise :</strong> {lastCreatedJob.entreprise}
                  </div>
                  <div>
                    <strong>Lieu :</strong> {lastCreatedJob.adresse}{' '}
                    {lastCreatedJob.distanceTemps ? `(${lastCreatedJob.distanceTemps})` : ''}
                  </div>
                  <div>
                    <strong>Salaire :</strong> {lastCreatedJob.salaire || 'Non précisé'} ·{' '}
                    {lastCreatedJob.contrat}
                  </div>
                </div>

                {lastCreatedJob.matchingSkills.length > 0 && (
                  <p className="text-[11px] text-emerald-900">
                    <strong>Points forts CV :</strong>{' '}
                    {lastCreatedJob.matchingSkills.slice(0, 3).join(' · ')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      selectJob(lastCreatedJob.id);
                      setActiveTab('ranking');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                  >
                    Voir & modifier la fiche dans le classement
                  </button>
                  <button
                    type="button"
                    onClick={openCleanSubmitForm}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Soumettre une autre offre
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Manual Quick Entry Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-slate-700" />
                  Saisie manuelle rapide (hors-ligne)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ajoutez une offre manuellement à tout moment avec votre lien et votre salaire exact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualOpen((v) => !v)}
                className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
              >
                {manualOpen ? 'Réduire' : 'Déplier'}
              </button>
            </div>

            {manualOpen && (
              <form onSubmit={handleAddManualJob} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Entreprise / Cabinet *
                    </label>
                    <input
                      required
                      type="text"
                      value={mEntreprise}
                      onChange={(e) => setMEntreprise(e.target.value)}
                      placeholder="Ex: ALPEE, NTN SNR..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Poste à pourvoir *
                    </label>
                    <input
                      required
                      type="text"
                      value={mPoste}
                      onChange={(e) => setMPoste(e.target.value)}
                      placeholder="Ex: Ingénieur Industrialisation"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Adresse / Ville</label>
                    <input
                      type="text"
                      value={mAdresse}
                      onChange={(e) => setMAdresse(e.target.value)}
                      placeholder="Ex: Annecy (74)"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Distance / Temps
                    </label>
                    <input
                      type="text"
                      value={mDistance}
                      onChange={(e) => setMDistance(e.target.value)}
                      placeholder="Ex: 25 km / 25 min"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Contrat</label>
                    <input
                      type="text"
                      value={mContrat}
                      onChange={(e) => setMContrat(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Salaire</label>
                    <input
                      type="text"
                      value={mSalaire}
                      onChange={(e) => setMSalaire(e.target.value)}
                      placeholder="Ex: 48 - 55 k€"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Score estimé (/10)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="10"
                      value={mScore}
                      onChange={(e) => setMScore(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Statut</label>
                    <select
                      value={mStatut}
                      onChange={(e) => setMStatut(e.target.value as JobApplicationStatus)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                    >
                      {JOB_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Date d’envoi (si déjà envoyée)
                    </label>
                    <input
                      type="date"
                      value={mDateEnvoi}
                      onChange={(e) => setMDateEnvoi(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Lien internet annonce
                    </label>
                    <input
                      type="url"
                      value={mLien}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMLien(val);
                        if (val.trim()) {
                          setMCanal(detectJobChannelFromUrl(val));
                        }
                      }}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Canal / site source
                    </label>
                    <select
                      value={mCanal || (mLien.trim() ? detectJobChannelFromUrl(mLien) : 'Autre')}
                      onChange={(e) => setMCanal(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                    >
                      {channelNameOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <input
                    type="text"
                    value={mNotes}
                    onChange={(e) => setMNotes(e.target.value)}
                    placeholder="Commentaire rapide..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
                >
                  Ajouter manuellement au suivi & classement
                </button>
              </form>
            )}
          </div>
        </div>
        );
      })()}

      {/* TAB 4: PLANNING ENVOIS, RELANCES & ALERTES */}
      {activeTab === 'planning' && jobs.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-950">
                File de suivi : jalons d’envoi, alertes de relance & entretiens
              </h2>
              <p className="text-xs text-slate-600">
                Les offres écartées (« Pas intéressé » / « En pause ») et closes sont masquées ici. Chaque date remonte dans le{' '}
                <strong>Planning Unifié, Mon Jardin & Widget PC</strong>.
              </p>
            </div>
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#0B192C] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Voir tout sur le Calendrier Unifié
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {planningRows.map(({ job, alert }) => {
              const phase = getApplicationPhaseSummary(job, todayIso);
              const rounds = getEffectiveInterviews(job, todayIso).filter(
                (r) => r.status !== 'Annulé'
              );
              const nextRound = getNextActiveInterview(job, todayIso);
              const entSummary = nextRound
                ? `T${nextRound.round} (${nextRound.mode}) ${nextRound.date || 'Date ?'}${
                    nextRound.time ? ` ${nextRound.time}` : ' (heure ?)'
                  }`
                : rounds.length > 0
                ? `${rounds.length} tour(s) (${rounds[rounds.length - 1].date || '—'})`
                : job.dateEntretien || '—';
              return (
                <div
                  key={job.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold tabular-nums text-sky-700">
                        {formatScore(job.scoreSur10)}/10
                      </span>
                      <span className="text-sm font-extrabold text-slate-950">
                        {job.entreprise} — {job.poste}
                      </span>
                      <span className={`text-xs font-bold ${phase.toneClass}`}>
                        · {phase.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      {alert.level !== 'none' && (
                        <span
                          className={`font-bold inline-flex items-center gap-1 ${
                            alert.level === 'urgent' ? 'text-amber-700' : 'text-sky-700'
                          }`}
                        >
                          <Bell className="w-3.5 h-3.5" />
                          {alert.label}
                        </span>
                      )}
                      <span className="font-mono tabular-nums">
                        1. Envoi : <strong>{job.dateEnvoi || 'Non envoyée'}</strong>
                      </span>
                      <span className="font-mono tabular-nums">
                        2. Relance : <strong>{job.dateRelance || '—'}</strong>
                      </span>
                      <span className="font-mono tabular-nums">
                        3. Entretien : <strong>{entSummary}</strong>
                      </span>
                      <span className="font-mono tabular-nums">
                        4. Merci : <strong>{job.dateRemerciement || '—'}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMarkSentToday(job)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Postulé Auj. (+J+7)
                    </button>
                    {job.dateRelance &&
                      job.dateRelance < todayIso &&
                      !isJobRelanceDone(job, todayIso) && (
                        <button
                          type="button"
                          onClick={() =>
                            handleMarkRelanceDoneOnDate(job, job.dateRelance)
                          }
                          title="Valider la relance à la date déjà saisie sans la remplacer par aujourd'hui"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Faite le {formatShortDate(job.dateRelance)}
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => handleMarkFollowedUpToday(job)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-lg cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Relancée Auj.
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFilledJob(job)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-lg cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      Poste pourvu
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateJob(job.id, { statut: 'Pas intéressé' })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                    >
                      Pas intéressé
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedJobId(job.id);
                        setActiveTab('ranking');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                    >
                      Modifier fiche
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: SITES EMPLOI / CANAUX DE SOURCING */}
      {activeTab === 'channels' && (
        <JobChannelsWatchPanel
          summaries={channelWatchList}
          todayIso={todayIso}
          onMarkCheckedToday={handleMarkChannelCheckedToday}
          onUpdateChannel={handleUpdateChannel}
          onAddChannel={handleAddChannel}
          onDeleteChannel={handleDeleteChannel}
          onFilterByChannel={(channelName) => {
            setChannelFilter(channelName);
            setStatusFilter('ALL');
            setBucketFilter('all');
            setHideClosed(false);
            setHideIgnored(false);
            setActiveTab('excel');
          }}
          onOpenOffer={(jobId) => {
            setSelectedJobId(jobId);
            setActiveTab('ranking');
          }}
          sanitizeUrl={sanitizeExternalUrl}
        />
      )}

      {/* TAB 5: ENTREPRISES À SUIVRE (VEILLE SITES CARRIÈRES) */}
      {activeTab === 'companies' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  Entreprises qui valent le coup — Veille sites carrières
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Gardez sous la main les liens des groupes ou PME intéressants (ex. Veolia multi-sites) et notez la date de votre dernière visite pour y revenir régulièrement.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {savedNotice && (
                  <span className="text-xs font-bold text-emerald-700 px-1">
                    {savedNotice}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleSaveExplicit('Entreprises à suivre')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap ${
                    hasUnsavedEdit
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'border border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  Enregistrer
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCompanyForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAddCompanyForm ? 'Fermer le formulaire' : 'Ajouter une entreprise'}
                </button>
                {onResetCompanies && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetCompanies();
                      setConfirmClearCompanies(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurer suggestions
                  </button>
                )}
                {companies.length > 0 && !confirmClearCompanies && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearCompanies(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Vider liste
                  </button>
                )}
                {confirmClearCompanies && (
                  <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeCompanies([]);
                        setConfirmClearCompanies(false);
                      }}
                      className="px-2 py-1 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer whitespace-nowrap"
                    >
                      Confirmer (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearCompanies(false)}
                      className="px-2 py-1 text-xs font-bold text-slate-700 hover:bg-white rounded cursor-pointer whitespace-nowrap"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {[
                  { id: 'all' as const, label: `Toutes (${companyStats.total})` },
                  { id: 'due' as const, label: `À regarder (${companyStats.dueCount})` },
                  { id: 'favorites' as const, label: `Favorites (${companyStats.favCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCompanyFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      companyFilter === f.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Filtrer entreprise, ville, secteur..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 w-64"
                />
              </div>
            </div>
          </div>

          {/* Add Company Form */}
          {showAddCompanyForm && (
            <form
              onSubmit={handleAddCompany}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs"
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                Nouvelle entreprise à surveiller
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nom de l’entreprise *
                  </label>
                  <input
                    required
                    type="text"
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Ex: Veolia, Eiffage, Schneider..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lien internet (page carrières / offres)
                  </label>
                  <input
                    type="url"
                    value={cUrl}
                    onChange={(e) => setCUrl(e.target.value)}
                    placeholder="https://recrutement.veolia.fr"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Bureaux / Implantations
                  </label>
                  <input
                    type="text"
                    value={cLocations}
                    onChange={(e) => setCLocations(e.target.value)}
                    placeholder="Ex: Chambéry, Annecy, France..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Secteur / Activité
                  </label>
                  <input
                    type="text"
                    value={cSector}
                    onChange={(e) => setCSector(e.target.value)}
                    placeholder="Ex: Eau, Énergie, Industrie..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Dernière fois regardé
                  </label>
                  <input
                    type="date"
                    value={cLastChecked}
                    onChange={(e) => setCLastChecked(e.target.value)}
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Fréquence de rappel
                  </label>
                  <select
                    value={cFreq}
                    onChange={(e) => setCFreq(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="7">Tous les 7 jours</option>
                    <option value="14">Tous les 14 jours</option>
                    <option value="21">Tous les 21 jours</option>
                    <option value="30">Tous les 30 jours</option>
                    <option value="60">Tous les 60 jours</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Pourquoi cette entreprise vaut le coup / Postes à surveiller
                  </label>
                  <input
                    type="text"
                    value={cWhyGoodFit}
                    onChange={(e) => setCWhyGoodFit(e.target.value)}
                    placeholder="Ex: Des bureaux partout, postes méthodes/exploitation/projets..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCompanyForm(false)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
                >
                  Enregistrer l’entreprise
                </button>
              </div>
            </form>
          )}

          {/* Companies Empty State */}
          {companies.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-extrabold text-slate-900">
                Aucune entreprise dans votre liste de veille
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Ajoutez vos entreprises préférées (Veolia, GE Vernova, NTN, PME locales…) pour garder leur page carrières à portée de clic et suivre la date de votre dernier passage.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddCompanyForm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter une entreprise
                </button>
                {onResetCompanies && (
                  <button
                    type="button"
                    onClick={onResetCompanies}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurer suggestions (Veolia, GE…)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th className="py-2.5 px-2.5 w-10 text-center">Fav.</th>
                      <th className="py-2.5 px-3 min-w-[260px]">Entreprise, Bureaux & Intérêt</th>
                      <th className="py-2.5 px-3 min-w-[240px]">Site Carrières (Lien internet)</th>
                      <th className="py-2.5 px-3 min-w-[240px]">Dernière visite & État</th>
                      <th className="py-2.5 px-2.5 w-32">Fréquence</th>
                      <th className="py-2.5 px-3 w-40 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCompanies.map((company) => {
                      const watch = getCompanyWatchStatus(company, todayIso);
                      return (
                        <tr key={company.id} className="hover:bg-slate-50/70 align-top">
                          <td className="py-3 px-2.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                updateCompany(company.id, { favorite: !company.favorite })
                              }
                              title={
                                company.favorite
                                  ? 'Retirer des favorites'
                                  : 'Mettre en entreprise prioritaire'
                              }
                              className={`p-1 rounded cursor-pointer ${
                                company.favorite
                                  ? 'text-amber-500 hover:text-amber-600'
                                  : 'text-slate-300 hover:text-slate-500'
                              }`}
                            >
                              <Star
                                className="w-4 h-4"
                                fill={company.favorite ? 'currentColor' : 'none'}
                              />
                            </button>
                          </td>

                          <td className="py-3 px-3 space-y-1.5">
                            <input
                              type="text"
                              value={company.name}
                              onChange={(e) =>
                                updateCompany(company.id, { name: e.target.value })
                              }
                              className="w-full font-extrabold text-sm text-slate-950 bg-transparent border border-transparent hover:border-slate-200 focus:border-sky-500 focus:bg-white rounded px-1.5 py-0.5 -mx-1.5"
                            />
                            <input
                              type="text"
                              value={company.locations}
                              onChange={(e) =>
                                updateCompany(company.id, { locations: e.target.value })
                              }
                              placeholder="Bureaux / implantations..."
                              className="w-full text-[11px] text-slate-600 bg-transparent border border-transparent hover:border-slate-200 focus:border-sky-500 focus:bg-white rounded px-1.5 py-0.5 -mx-1.5"
                            />
                            <input
                              type="text"
                              value={company.whyGoodFit}
                              onChange={(e) =>
                                updateCompany(company.id, { whyGoodFit: e.target.value })
                              }
                              placeholder="Pourquoi cette entreprise / postes à guetter..."
                              className="w-full text-[11px] text-slate-500 bg-transparent border border-transparent hover:border-slate-200 focus:border-sky-500 focus:bg-white rounded px-1.5 py-0.5 -mx-1.5"
                            />
                          </td>

                          <td className="py-3 px-3 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="url"
                                value={company.careerUrl}
                                onChange={(e) =>
                                  updateCompany(company.id, { careerUrl: e.target.value })
                                }
                                placeholder="https://..."
                                className="w-full px-2 py-1 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:border-sky-500"
                              />
                            </div>
                            {company.careerUrl.trim() ? (
                              <a
                                href={sanitizeExternalUrl(company.careerUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Ouvrir la page offres
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                Collez le lien carrières ci-dessus
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="date"
                                value={company.lastCheckedDate}
                                onChange={(e) =>
                                  updateCompany(company.id, {
                                    lastCheckedDate: e.target.value,
                                  })
                                }
                                className="px-2 py-1 text-xs font-mono tabular-nums border border-slate-200 rounded-md bg-white"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateCompany(company.id, { lastCheckedDate: todayIso })
                                }
                                className="px-2 py-1 text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md cursor-pointer whitespace-nowrap"
                              >
                                Vérifié Auj.
                              </button>
                              {company.lastCheckedDate && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCompany(company.id, { lastCheckedDate: '' })
                                  }
                                  title="Effacer la date"
                                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                              <span
                                className={`font-bold ${
                                  watch.state === 'fresh'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {watch.label}
                              </span>
                              {company.lastCheckedDate && (
                                <span className="text-slate-400">
                                  · Prochaine : {watch.nextDueDate}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-2.5">
                            <select
                              value={company.checkFrequencyDays}
                              onChange={(e) =>
                                updateCompany(company.id, {
                                  checkFrequencyDays: Number(e.target.value) || 14,
                                })
                              }
                              className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white"
                            >
                              <option value={7}>Tous les 7 j</option>
                              <option value={14}>Tous les 14 j</option>
                              <option value={21}>Tous les 21 j</option>
                              <option value={30}>Tous les 30 j</option>
                              <option value={60}>Tous les 60 j</option>
                            </select>
                          </td>

                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCreateJobFromCompany(company)}
                                title="J’ai trouvé une offre sur leur site : l’ajouter dans mes candidatures"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-md cursor-pointer whitespace-nowrap"
                              >
                                <Plus className="w-3 h-3" />
                                Offre trouvée
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteCompany(company.id)}
                                title="Supprimer cette entreprise"
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredCompanies.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                          Aucune entreprise ne correspond à votre filtre actuel.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: STATISTIQUES & SUIVI DES RETOURS */}
      {activeTab === 'stats' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-700" />
                  Statistiques des candidatures & retours (hors postes pourvus)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Distinction claire entre les <strong>refus réels (NÉGATIF)</strong>, les{' '}
                  <strong>postes déjà pourvus / annonces retirées</strong>, les{' '}
                  <strong>relances en cours</strong> et les <strong>entretiens</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('ranking')}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer"
                >
                  Retour Classement
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setActiveTab('excel');
                  }}
                  className="px-3 py-1.5 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
                >
                  Ouvrir Tableau Excel
                </button>
              </div>
            </div>

            {/* 5 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-600">
                  Total envoyées
                </div>
                <div className="text-2xl font-extrabold text-slate-950 tabular-nums mt-1">
                  {stats.totalSentEverCount}
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  dont <strong>{stats.evaluatedSentCount}</strong> évaluée(s) hors pourvus
                </p>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-sky-800">
                  En attente / Relances
                </div>
                <div className="text-2xl font-extrabold text-sky-950 tabular-nums mt-1">
                  {stats.sentWaitingCount}
                  <span className="text-xs font-bold text-sky-700 ml-1.5">
                    ({stats.pendingRatePct}%)
                  </span>
                </div>
                <p className="text-[11px] text-sky-900 mt-1">
                  {stats.sentRelanceDoneCount} relancée(s) ·{' '}
                  <strong>{stats.sentRelanceTodoCount} à relancer</strong>
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">
                  Entretiens & Offres
                </div>
                <div className="text-2xl font-extrabold text-emerald-950 tabular-nums mt-1">
                  {stats.interviewsEverCount}
                  <span className="text-xs font-bold text-emerald-700 ml-1.5">
                    ({stats.interviewRatePct}%)
                  </span>
                </div>
                <p className="text-[11px] text-emerald-900 mt-1">
                  {stats.interviews} actif(s) en cours
                </p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-rose-800">
                  Non retenues (Négatif)
                </div>
                <div className="text-2xl font-extrabold text-rose-950 tabular-nums mt-1">
                  {stats.negativeCount}
                  <span className="text-xs font-bold text-rose-700 ml-1.5">
                    ({stats.negativeRatePct}% réel)
                  </span>
                </div>
                <p className="text-[11px] text-rose-900 mt-1">
                  Refus profil · hors postes déjà pourvus
                </p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-amber-900">
                  Postes pourvus / retirées
                </div>
                <div className="text-2xl font-extrabold text-amber-950 tabular-nums mt-1">
                  {stats.filledCount}
                </div>
                <p className="text-[11px] text-amber-900 mt-1">
                  {stats.filledAfterApplyCount} après envoi · {stats.filledBeforeApplyCount} avant
                </p>
              </div>
            </div>

            {/* Entonnoir visuel sur les candidatures envoyées */}
            {stats.totalSentEverCount > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
                  <span>Répartition des {stats.totalSentEverCount} candidatures envoyées</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    Base réelle d’évaluation : {stats.evaluatedSentCount} candidature(s) (hors {stats.filledAfterApplyCount} poste(s) pourvu(s) après envoi)
                  </span>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden bg-slate-100 flex">
                  {stats.interviewsEverCount > 0 && (
                    <div
                      className="bg-emerald-600 h-full"
                      style={{
                        width: `${(stats.interviewsEverCount / stats.totalSentEverCount) * 100}%`,
                      }}
                      title={`Entretiens / Offres : ${stats.interviewsEverCount}`}
                    />
                  )}
                  {stats.sentWaitingCount > 0 && (
                    <div
                      className="bg-sky-500 h-full"
                      style={{
                        width: `${(stats.sentWaitingCount / stats.totalSentEverCount) * 100}%`,
                      }}
                      title={`En attente / Relances : ${stats.sentWaitingCount}`}
                    />
                  )}
                  {stats.negativeCount > 0 && (
                    <div
                      className="bg-rose-500 h-full"
                      style={{
                        width: `${(stats.negativeCount / stats.totalSentEverCount) * 100}%`,
                      }}
                      title={`Non retenues (Négatif réel) : ${stats.negativeCount}`}
                    />
                  )}
                  {stats.filledAfterApplyCount > 0 && (
                    <div
                      className="bg-amber-500 h-full"
                      style={{
                        width: `${(stats.filledAfterApplyCount / stats.totalSentEverCount) * 100}%`,
                      }}
                      title={`Postes pourvus après envoi : ${stats.filledAfterApplyCount}`}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
                    Entretiens / Offres ({stats.interviewsEverCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                    En attente / Relances ({stats.sentWaitingCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                    Non retenues hors pourvus ({stats.negativeCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                    Postes pourvus après envoi ({stats.filledAfterApplyCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    · À postuler : {stats.toApplyCount} · Standby : {stats.standbyCount} · Pas intéressé : {stats.ignoredCount}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Répartition par tranche de score & Historique des retours */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                Performance par tranche de score /10
              </h3>
              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: 'Top cibles (≥ 8,5 /10)',
                    items: jobs.filter((j) => j.scoreSur10 >= 8.5),
                    tone: 'border-emerald-200 bg-emerald-50/40',
                  },
                  {
                    label: 'Bonnes cibles (7,0 – 8,4 /10)',
                    items: jobs.filter((j) => j.scoreSur10 >= 7 && j.scoreSur10 < 8.5),
                    tone: 'border-sky-200 bg-sky-50/40',
                  },
                  {
                    label: 'Secondaires / Historique (< 7,0 /10)',
                    items: jobs.filter((j) => j.scoreSur10 < 7),
                    tone: 'border-slate-200 bg-slate-50',
                  },
                ].map((tier) => {
                  const sentInTier = tier.items.filter(
                    (j) =>
                      j.statut !== 'Pas intéressé' &&
                      j.statut !== 'Hors sujet' &&
                      (Boolean(j.dateEnvoi) ||
                        isJobSentOrInProgressStatus(j.statut) ||
                        isJobNegativeStatus(j.statut))
                  );
                  const intInTier = tier.items.filter(
                    (j) =>
                      Boolean(j.dateEntretien) ||
                      j.statut === 'Entretien' ||
                      j.statut === 'Offre reçue' ||
                      getEffectiveInterviews(j, todayIso).some((r) => r.status !== 'Annulé')
                  );
                  const negInTier = tier.items.filter((j) => isJobNegativeStatus(j.statut));
                  const fillInTier = tier.items.filter((j) => isJobFilledStatus(j.statut));
                  return (
                    <div
                      key={tier.label}
                      className={`rounded-lg border p-3 space-y-1.5 ${tier.tone}`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>{tier.label}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {tier.items.length} offre(s)
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-700 tabular-nums">
                        <span>Envoyées : {sentInTier.length}</span>
                        <span className="text-emerald-800">Entretiens : {intInTier.length}</span>
                        <span className="text-rose-800">Négatifs : {negInTier.length}</span>
                        <span className="text-amber-800">Pourvus : {fillInTier.length}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                    Journal des retours & clôtures (Négatif réel vs Poste pourvu vs Entretien)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Corrigez directement le classement d’une offre (ex. Mecalac) sans l’effacer ni passer par « Pas intéressé ».
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                {jobs
                  .filter(
                    (j) =>
                      isJobNegativeStatus(j.statut) ||
                      isJobFilledStatus(j.statut) ||
                      j.statut === 'Entretien' ||
                      j.statut === 'Offre reçue' ||
                      Boolean(j.dateEntretien) ||
                      getEffectiveInterviews(j, todayIso).some((r) => r.status !== 'Annulé') ||
                      (isJobIgnoredStatus(j.statut) && Boolean(j.dateEnvoi))
                  )
                  .sort((a, b) => {
                    const da = a.prochaineEtapeDate || a.dateEntretien || a.dateEnvoi || '';
                    const db = b.prochaineEtapeDate || b.dateEntretien || b.dateEnvoi || '';
                    return db.localeCompare(da);
                  })
                  .map((job) => {
                    const returnDate =
                      job.dateEntretien || job.prochaineEtapeDate || '';
                    const delayDays =
                      job.dateEnvoi && returnDate
                        ? diffDaysIso(job.dateEnvoi, returnDate)
                        : null;
                    return (
                      <div
                        key={job.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-extrabold px-2 py-0.5 rounded border ${getStatusTextClass(
                                job.statut
                              )}`}
                            >
                              {job.statut}
                            </span>
                            <span className="text-sm font-extrabold text-slate-950 truncate">
                              {job.entreprise} — {job.poste}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600 font-mono tabular-nums">
                            <span>
                              Envoi : <strong>{job.dateEnvoi ? formatFrDate(job.dateEnvoi) : 'Non envoyée'}</strong>
                            </span>
                            {returnDate && (
                              <span>
                                Retour : <strong>{formatFrDate(returnDate)}</strong>
                              </span>
                            )}
                            {delayDays !== null && delayDays >= 0 && (
                              <span className="text-slate-700 font-sans font-semibold">
                                ({delayDays} j après envoi)
                              </span>
                            )}
                          </div>
                          {job.notes && (
                            <p className="text-[11px] text-slate-600 line-clamp-2">{job.notes}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isJobNegativeStatus(job.statut)) {
                                handleToggleNegativeJob(job);
                              }
                            }}
                            className={`px-2 py-1 text-[11px] font-bold rounded border cursor-pointer ${
                              isJobNegativeStatus(job.statut)
                                ? 'bg-rose-700 text-white border-rose-700'
                                : 'bg-white hover:bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            Négatif réel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isJobFilledStatus(job.statut)) {
                                handleToggleFilledJob(job);
                              }
                            }}
                            className={`px-2 py-1 text-[11px] font-bold rounded border cursor-pointer ${
                              isJobFilledStatus(job.statut)
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white hover:bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            Poste pourvu
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateJob(job.id, {
                                statut: job.dateEnvoi ? 'Envoyée' : 'À postuler',
                              });
                              setSavedNotice(`Offre ${job.entreprise} réactivée.`);
                            }}
                            className="px-2 py-1 text-[11px] font-bold rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                          >
                            Réactiver
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedJobId(job.id);
                              setHideClosed(false);
                              setActiveTab('ranking');
                            }}
                            className="px-2 py-1 text-[11px] font-bold rounded border border-slate-200 bg-white hover:bg-sky-50 text-sky-700 cursor-pointer"
                          >
                            Fiche
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

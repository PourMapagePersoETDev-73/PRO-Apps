import { JobApplicationRecord } from '../types/app';
import { diffDaysIso, isJobClosedStatus } from './jobSearchData';

export interface JobChannelConfig {
  id: string;
  name: string;
  url: string;
  checkFrequencyDays: number;
  manualLastCheckedDate: string; // YYYY-MM-DD or ''
  isCustom?: boolean;
}

export type ChannelWatchStatus = 'fresh' | 'soon' | 'due' | 'never';

export interface ChannelLatestOfferRef {
  jobId: string;
  entreprise: string;
  poste: string;
  date: string; // YYYY-MM-DD
  dateField: 'dateParution' | 'dateAjout';
}

export interface ChannelWatchSummary {
  config: JobChannelConfig;
  offerCount: number;
  activeOfferCount: number;
  latestOffer: ChannelLatestOfferRef | null;
  effectiveLastCheckedDate: string; // YYYY-MM-DD or ''
  effectiveOrigin: 'manual' | 'offer' | 'both' | 'none';
  daysSince: number | null;
  status: ChannelWatchStatus;
}

export const JOB_CHANNELS_STORAGE_KEY = 'hotrunner_job_channels_watch_v1';

export const DEFAULT_JOB_CHANNELS: JobChannelConfig[] = [
  {
    id: 'apec',
    name: 'APEC',
    url: 'https://www.apec.fr/candidat/recherche-emploi.html/emploi',
    checkFrequencyDays: 7,
    manualLastCheckedDate: '',
  },
  {
    id: 'hellowork',
    name: 'HelloWork',
    url: 'https://www.hellowork.com/fr-fr/emploi.html',
    checkFrequencyDays: 5,
    manualLastCheckedDate: '',
  },
  {
    id: 'indeed',
    name: 'Indeed',
    url: 'https://fr.indeed.com/',
    checkFrequencyDays: 5,
    manualLastCheckedDate: '',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/jobs/',
    checkFrequencyDays: 5,
    manualLastCheckedDate: '',
  },
  {
    id: 'france-travail',
    name: 'France Travail',
    url: 'https://candidat.francetravail.fr/offres/recherche',
    checkFrequencyDays: 7,
    manualLastCheckedDate: '',
  },
  {
    id: 'wttj',
    name: 'Welcome to the Jungle',
    url: 'https://www.welcometothejungle.com/fr/jobs',
    checkFrequencyDays: 10,
    manualLastCheckedDate: '',
  },
  {
    id: 'cadremploi',
    name: 'Cadremploi',
    url: 'https://www.cadremploi.fr/emploi/liste_offres',
    checkFrequencyDays: 7,
    manualLastCheckedDate: '',
  },
  {
    id: 'meteojob',
    name: 'Meteojob',
    url: 'https://www.meteojob.com/',
    checkFrequencyDays: 7,
    manualLastCheckedDate: '',
  },
  {
    id: 'site-entreprise',
    name: 'Site entreprise',
    url: '',
    checkFrequencyDays: 14,
    manualLastCheckedDate: '',
  },
  {
    id: 'cabinet-reseau',
    name: 'Cabinet / Réseau',
    url: '',
    checkFrequencyDays: 14,
    manualLastCheckedDate: '',
  },
  {
    id: 'autre',
    name: 'Autre',
    url: '',
    checkFrequencyDays: 14,
    manualLastCheckedDate: '',
  },
];

export const CHANNEL_FREQUENCY_OPTIONS = [3, 5, 7, 10, 14, 21, 30];

const URL_MATCH_RULES: Array<{ channel: string; pattern: RegExp }> = [
  { channel: 'APEC', pattern: /(^|\.)apec\.fr/i },
  { channel: 'HelloWork', pattern: /(^|\.)(hellowork|regionsjob|parisjob|rhonealpesjob|ouestjob|nordjob|sudouestjob|estjob)\.com/i },
  { channel: 'Indeed', pattern: /(^|\.)indeed\./i },
  { channel: 'LinkedIn', pattern: /(^|\.)linkedin\./i },
  { channel: 'France Travail', pattern: /(^|\.)(francetravail|pole-emploi)\.fr/i },
  { channel: 'Welcome to the Jungle', pattern: /(^|\.)(welcometothejungle|wttj)\./i },
  { channel: 'Cadremploi', pattern: /(^|\.)cadremploi\.fr/i },
  { channel: 'Meteojob', pattern: /(^|\.)meteojob\.com/i },
  {
    channel: 'Cabinet / Réseau',
    pattern:
      /(michaelpage|pagepersonnel|hays\.fr|fed(engineering|supply|finance|group)|expectra|adecco|manpower|randstad|robert-?half|walters|springfrance|kellyservices|synergie|proman|crit-job|supplay|lynx-?rh|ccld|alphea|approche-?rh|cab-?rh)/i,
  },
];

const TEXT_MATCH_RULES: Array<{ channel: string; pattern: RegExp }> = [
  { channel: 'APEC', pattern: /\bapec\b/i },
  { channel: 'HelloWork', pattern: /\bhello\s?work\b/i },
  { channel: 'Indeed', pattern: /\bindeed\b/i },
  { channel: 'LinkedIn', pattern: /\blinkedin\b/i },
  { channel: 'France Travail', pattern: /\b(france\s?travail|p[oô]le\s?emploi)\b/i },
  { channel: 'Welcome to the Jungle', pattern: /\b(welcome\s+to\s+the\s+jungle|wttj)\b/i },
  { channel: 'Cadremploi', pattern: /\bcadremploi\b/i },
  { channel: 'Meteojob', pattern: /\bmeteojob\b/i },
];

export function detectJobChannelFromUrl(url: string | undefined): string {
  const raw = (url ?? '').trim();
  if (!raw) return 'Autre';

  let host = raw;
  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    host = new URL(normalized).hostname;
  } catch {
    host = raw;
  }

  for (const rule of URL_MATCH_RULES) {
    if (rule.pattern.test(host) || rule.pattern.test(raw)) {
      return rule.channel;
    }
  }

  if (/^https?:\/\//i.test(raw) || raw.includes('.')) {
    return 'Site entreprise';
  }
  return 'Autre';
}

export function getEffectiveJobChannel(job: JobApplicationRecord): string {
  const explicit = job.canal?.trim();
  if (explicit) return explicit;

  if (job.lienAnnonce?.trim()) {
    const detected = detectJobChannelFromUrl(job.lienAnnonce);
    if (detected !== 'Autre') return detected;
  }

  const hintBlob = `${job.refAnnonce ?? ''} ${job.notes ?? ''} ${job.contact ?? ''} ${job.autreInfo ?? ''}`;
  for (const rule of TEXT_MATCH_RULES) {
    if (rule.pattern.test(hintBlob)) {
      return rule.channel;
    }
  }

  return 'Autre';
}

/**
 * Parse YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY or DD/MM into YYYY-MM-DD.
 * For year-less DD/MM strings, picks the reference year or previous year if the
 * resulting date would sit more than 14 days in the future (e.g. "18/12" on 01/01/2027 -> 2026-12-18).
 */
export function parseFlexibleDateToIso(
  raw: string | undefined,
  refIso: string
): string | null {
  const s = (raw ?? '').trim();
  if (!s) return null;

  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const candidate = `${y}-${m}-${d}`;
    return isValidIsoDate(candidate) ? candidate : null;
  }

  const frFull = s.match(/\b(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})\b/);
  if (frFull) {
    const d = frFull[1].padStart(2, '0');
    const m = frFull[2].padStart(2, '0');
    const y = frFull[3];
    const candidate = `${y}-${m}-${d}`;
    return isValidIsoDate(candidate) ? candidate : null;
  }

  const frShortYear = s.match(/\b(\d{1,2})[/. -](\d{1,2})[/. -](\d{2})\b/);
  if (frShortYear) {
    const d = frShortYear[1].padStart(2, '0');
    const m = frShortYear[2].padStart(2, '0');
    const y = `20${frShortYear[3]}`;
    const candidate = `${y}-${m}-${d}`;
    return isValidIsoDate(candidate) ? candidate : null;
  }

  const frDayMonth = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (frDayMonth) {
    const d = frDayMonth[1].padStart(2, '0');
    const m = frDayMonth[2].padStart(2, '0');
    const refYear = Number(refIso.slice(0, 4)) || new Date().getFullYear();
    let candidate = `${refYear}-${m}-${d}`;
    if (!isValidIsoDate(candidate)) return null;
    const futureDelta = diffDaysIso(refIso, candidate);
    if (futureDelta !== null && futureDelta > 14) {
      candidate = `${refYear - 1}-${m}-${d}`;
    }
    return isValidIsoDate(candidate) ? candidate : null;
  }

  return null;
}

function isValidIsoDate(iso: string): boolean {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

export function loadJobChannelsFromStorage(): JobChannelConfig[] {
  try {
    const raw = window.localStorage.getItem(JOB_CHANNELS_STORAGE_KEY);
    if (!raw) return DEFAULT_JOB_CHANNELS.map((c) => ({ ...c }));
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_JOB_CHANNELS.map((c) => ({ ...c }));

    const savedMap = new Map<string, JobChannelConfig>();
    const customList: JobChannelConfig[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<JobChannelConfig>;
      const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
      const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '';
      if (!id || !name) continue;
      const clean: JobChannelConfig = {
        id,
        name,
        url: typeof obj.url === 'string' ? obj.url.trim() : '',
        checkFrequencyDays:
          typeof obj.checkFrequencyDays === 'number' && Number.isFinite(obj.checkFrequencyDays)
            ? Math.max(1, Math.min(90, Math.round(obj.checkFrequencyDays)))
            : 7,
        manualLastCheckedDate:
          typeof obj.manualLastCheckedDate === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(obj.manualLastCheckedDate.trim())
            ? obj.manualLastCheckedDate.trim()
            : '',
        isCustom: Boolean(obj.isCustom),
      };
      if (clean.isCustom) {
        customList.push(clean);
      } else {
        savedMap.set(id, clean);
      }
    }

    const mergedDefaults = DEFAULT_JOB_CHANNELS.map((def) => {
      const saved = savedMap.get(def.id);
      if (!saved) return { ...def };
      return {
        ...def,
        url: saved.url || def.url,
        checkFrequencyDays: saved.checkFrequencyDays,
        manualLastCheckedDate: saved.manualLastCheckedDate,
      };
    });

    return [...mergedDefaults, ...customList];
  } catch {
    return DEFAULT_JOB_CHANNELS.map((c) => ({ ...c }));
  }
}

export function saveJobChannelsToStorage(channels: JobChannelConfig[]): void {
  try {
    window.localStorage.setItem(JOB_CHANNELS_STORAGE_KEY, JSON.stringify(channels));
  } catch {
    // ignore storage quota errors
  }
}

export function computeChannelWatchList(
  channels: JobChannelConfig[],
  jobs: JobApplicationRecord[],
  todayIso: string
): ChannelWatchSummary[] {
  const byName = new Map<string, JobApplicationRecord[]>();

  for (const job of jobs) {
    const channelName = getEffectiveJobChannel(job);
    const list = byName.get(channelName) ?? [];
    list.push(job);
    byName.set(channelName, list);
  }

  return channels.map((config) => {
    const matchedJobs = byName.get(config.name) ?? [];
    const activeOfferCount = matchedJobs.filter((j) => !isJobClosedStatus(j.statut)).length;

    let latestOffer: ChannelLatestOfferRef | null = null;
    for (const job of matchedJobs) {
      const paruIso = parseFlexibleDateToIso(job.dateParution, todayIso);
      const ajoutIso = parseFlexibleDateToIso(job.dateAjout, todayIso);

      const candidates: Array<{ date: string; field: 'dateParution' | 'dateAjout' }> = [];
      if (paruIso) candidates.push({ date: paruIso, field: 'dateParution' });
      if (ajoutIso) candidates.push({ date: ajoutIso, field: 'dateAjout' });

      for (const c of candidates) {
        if (!latestOffer || c.date > latestOffer.date) {
          latestOffer = {
            jobId: job.id,
            entreprise: job.entreprise || 'Entreprise',
            poste: job.poste || 'Poste',
            date: c.date,
            dateField: c.field,
          };
        }
      }
    }

    const manualDate = /^\d{4}-\d{2}-\d{2}$/.test(config.manualLastCheckedDate)
      ? config.manualLastCheckedDate
      : '';
    const offerDate = latestOffer?.date ?? '';

    let effectiveLastCheckedDate = '';
    let effectiveOrigin: 'manual' | 'offer' | 'both' | 'none' = 'none';

    if (manualDate && offerDate) {
      if (manualDate > offerDate) {
        effectiveLastCheckedDate = manualDate;
        effectiveOrigin = 'manual';
      } else if (offerDate > manualDate) {
        effectiveLastCheckedDate = offerDate;
        effectiveOrigin = 'offer';
      } else {
        effectiveLastCheckedDate = manualDate;
        effectiveOrigin = 'both';
      }
    } else if (manualDate) {
      effectiveLastCheckedDate = manualDate;
      effectiveOrigin = 'manual';
    } else if (offerDate) {
      effectiveLastCheckedDate = offerDate;
      effectiveOrigin = 'offer';
    }

    if (!effectiveLastCheckedDate) {
      return {
        config,
        offerCount: matchedJobs.length,
        activeOfferCount,
        latestOffer,
        effectiveLastCheckedDate: '',
        effectiveOrigin: 'none',
        daysSince: null,
        status: 'never',
      };
    }

    const rawDays = diffDaysIso(effectiveLastCheckedDate, todayIso);
    const daysSince = rawDays === null ? 0 : Math.max(0, rawDays);
    const freq = Math.max(1, config.checkFrequencyDays);
    let status: ChannelWatchStatus = 'fresh';
    if (daysSince >= freq) {
      status = 'due';
    } else if (daysSince >= Math.max(1, Math.floor(freq * 0.7))) {
      status = 'soon';
    }

    return {
      config,
      offerCount: matchedJobs.length,
      activeOfferCount,
      latestOffer,
      effectiveLastCheckedDate,
      effectiveOrigin,
      daysSince,
      status,
    };
  });
}

export function getChannelBadgeClasses(channelName: string): string {
  switch (channelName) {
    case 'APEC':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'HelloWork':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'Indeed':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'LinkedIn':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'France Travail':
      return 'bg-violet-50 text-violet-800 border-violet-200';
    case 'Welcome to the Jungle':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Cadremploi':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Meteojob':
      return 'bg-cyan-50 text-cyan-800 border-cyan-200';
    case 'Site entreprise':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'Cabinet / Réseau':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getChannelWatchStatusMeta(
  status: ChannelWatchStatus
): { label: string; badgeClass: string; rowClass: string } {
  switch (status) {
    case 'due':
      return {
        label: 'À consulter',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
        rowClass: 'bg-rose-50/30',
      };
    case 'soon':
      return {
        label: 'Bientôt',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        rowClass: 'bg-amber-50/20',
      };
    case 'fresh':
      return {
        label: 'À jour',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        rowClass: '',
      };
    case 'never':
      return {
        label: 'Non vérifié',
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
        rowClass: 'bg-slate-50/40',
      };
  }
}

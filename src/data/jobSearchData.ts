import type {
  JobApplicationRecord,
  JobApplicationStatus,
  JobInterviewMode,
  JobInterviewRound,
  JobInterviewStatus,
  TargetCompanyWatch,
} from '../types/app';

export const JOB_INTERVIEW_MODE_OPTIONS: JobInterviewMode[] = [
  'Visio',
  'Téléphone',
  'Présentiel',
  'À confirmer',
];

export const JOB_INTERVIEW_STATUS_OPTIONS: JobInterviewStatus[] = [
  'Planifié',
  'Attente retour',
  'Effectué',
  'Annulé',
];

export const JOB_STATUS_OPTIONS: JobApplicationStatus[] = [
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
];

export function isJobClosedStatus(status: JobApplicationStatus): boolean {
  return status === 'NÉGATIF' || status === 'Poste pourvu' || status === 'Hors sujet';
}

export function isJobFilledStatus(status: JobApplicationStatus): boolean {
  return status === 'Poste pourvu';
}

export function isJobNegativeStatus(status: JobApplicationStatus): boolean {
  return status === 'NÉGATIF';
}

export function isJobStandbyStatus(status: JobApplicationStatus): boolean {
  return status === 'Standby' || status === 'En pause / Plus tard';
}

export function isJobIgnoredStatus(status: JobApplicationStatus): boolean {
  return status === 'Pas intéressé';
}

export function isJobSnoozedOrIgnoredStatus(status: JobApplicationStatus): boolean {
  return status === 'Standby' || status === 'En pause / Plus tard' || status === 'Pas intéressé';
}

export function isJobSentOrInProgressStatus(status: JobApplicationStatus): boolean {
  return (
    status === 'Envoyée' ||
    status === 'À relancer' ||
    status === 'Entretien' ||
    status === 'Offre reçue'
  );
}

export interface JobFollowUpAlert {
  level: 'urgent' | 'soon' | 'none';
  label: string;
  dueDate?: string;
}

export interface EffectiveNextStep {
  kind: 'interview' | 'relance' | 'standby' | 'apply' | 'waiting' | 'custom';
  date: string;
  label: string;
  detail: string;
  isSuggestedDate: boolean;
  daysDiff: number | null;
  level: 'urgent' | 'soon' | 'planned' | 'none';
}

export interface JobTurnState {
  turn: 'user' | 'waiting' | 'none';
  label: string;
}

export function addDaysIso(isoDate: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return dt.toISOString().slice(0, 10);
}

export function getIsoWeekday(isoDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
}

/**
 * Fenêtre autorisée pour les relances / rappels : du lundi après-midi au vendredi matin.
 * Samedi (6) -> Lundi (+2j), Dimanche (0) -> Lundi (+1j).
 */
export function clampToRelanceWorkday(isoDate: string): string {
  const wd = getIsoWeekday(isoDate);
  if (wd === 6) return addDaysIso(isoDate, 2);
  if (wd === 0) return addDaysIso(isoDate, 1);
  return isoDate;
}

export function computeAutoRelanceDate(baseIso: string, daysOffset = 7): string {
  if (!baseIso) return '';
  return clampToRelanceWorkday(addDaysIso(baseIso, daysOffset));
}

export function getRelanceTimeSlot(isoDate: string): {
  shortDay: string;
  slotLabel: string;
  time: string;
  isWeekend: boolean;
} {
  const wd = getIsoWeekday(isoDate);
  switch (wd) {
    case 1:
      return { shortDay: 'Lun.', slotLabel: 'apr.-midi', time: '14:00', isWeekend: false };
    case 2:
      return { shortDay: 'Mar.', slotLabel: '', time: '10:00', isWeekend: false };
    case 3:
      return { shortDay: 'Mer.', slotLabel: '', time: '10:00', isWeekend: false };
    case 4:
      return { shortDay: 'Jeu.', slotLabel: '', time: '10:00', isWeekend: false };
    case 5:
      return { shortDay: 'Ven.', slotLabel: 'matin', time: '09:30', isWeekend: false };
    case 6:
      return { shortDay: 'Sam.', slotLabel: 'décalé lun.', time: '14:00', isWeekend: true };
    case 0:
      return { shortDay: 'Dim.', slotLabel: 'décalé lun.', time: '14:00', isWeekend: true };
    default:
      return { shortDay: '', slotLabel: '', time: '10:00', isWeekend: false };
  }
}

export function formatRelanceWindowDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const [, m, d] = isoDate.split('-');
  const slot = getRelanceTimeSlot(isoDate);
  return `${slot.shortDay} ${d}/${m}${slot.slotLabel ? ` ${slot.slotLabel}` : ''}`.trim();
}

export function normalizeJobRelanceDates(
  jobs: JobApplicationRecord[]
): JobApplicationRecord[] {
  return jobs.map((job) => {
    let next = job;
    if (job.dateRelance && !job.dateEntretien) {
      const wd = getIsoWeekday(job.dateRelance);
      if (wd === 0 || wd === 6) {
        const clamped = clampToRelanceWorkday(job.dateRelance);
        const updateNextStep =
          job.prochaineEtapeDate === job.dateRelance ||
          /relancer/i.test(job.prochaineEtapeLabel || '');
        next = {
          ...next,
          dateRelance: clamped,
          prochaineEtapeDate: updateNextStep ? clamped : next.prochaineEtapeDate,
        };
      }
    }
    if (next.dateRappelStandby) {
      const wd = getIsoWeekday(next.dateRappelStandby);
      if (wd === 0 || wd === 6) {
        const clamped = clampToRelanceWorkday(next.dateRappelStandby);
        next = {
          ...next,
          dateRappelStandby: clamped,
          prochaineEtapeDate:
            next.prochaineEtapeDate === job.dateRappelStandby
              ? clamped
              : next.prochaineEtapeDate,
        };
      }
    }
    return next;
  });
}

export function diffDaysIso(fromIso: string, toIso: string): number | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromIso);
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toIso);
  if (!a || !b) return null;
  const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((msB - msA) / 86400000);
}

export function formatFrDate(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function getEffectiveInterviews(
  job: JobApplicationRecord,
  todayIso?: string
): JobInterviewRound[] {
  if (Array.isArray(job.entretiens) && job.entretiens.length > 0) {
    return [...job.entretiens]
      .sort((a, b) => (a.round || 1) - (b.round || 1))
      .map((r, idx) => ({
        id: r.id || `ent-${idx + 1}`,
        round: r.round || idx + 1,
        date: r.date || '',
        time: r.time || '',
        mode: r.mode || 'À confirmer',
        locationOrLink: r.locationOrLink || '',
        contacts: r.contacts || '',
        status: r.status || 'Planifié',
        notes: r.notes || '',
      }));
  }
  if (job.dateEntretien) {
    return [
      {
        id: 'ent-1',
        round: 1,
        date: job.dateEntretien,
        time: '',
        mode: 'À confirmer',
        locationOrLink: '',
        contacts: job.contact || '',
        status: todayIso && job.dateEntretien < todayIso ? 'Effectué' : 'Planifié',
        notes: '',
      },
    ];
  }
  return [];
}

export function computePrimaryInterviewDate(rounds: JobInterviewRound[]): string {
  const nonCancelled = rounds.filter((r) => r.status !== 'Annulé' && Boolean(r.date));
  if (nonCancelled.length === 0) return '';
  const planned = nonCancelled.filter((r) => r.status === 'Planifié');
  if (planned.length > 0) {
    return planned
      .map((r) => r.date)
      .sort((a, b) => a.localeCompare(b))[0];
  }
  return nonCancelled
    .map((r) => r.date)
    .sort((a, b) => b.localeCompare(a))[0];
}

export function getNextActiveInterview(
  job: JobApplicationRecord,
  todayIso?: string
): JobInterviewRound | null {
  const rounds = getEffectiveInterviews(job, todayIso).filter(
    (r) => r.status === 'Planifié'
  );
  if (rounds.length === 0) return null;
  const sorted = [...rounds].sort((a, b) => {
    if (a.date && b.date) {
      const cmp = a.date.localeCompare(b.date);
      if (cmp !== 0) return cmp;
    } else if (a.date && !b.date) {
      return -1;
    } else if (!a.date && b.date) {
      return 1;
    }
    return a.round - b.round;
  });
  return sorted[0];
}

export function isJobRelanceDone(
  job: JobApplicationRecord,
  todayIso: string
): boolean {
  if (
    job.dateEntretien ||
    getEffectiveInterviews(job, todayIso).some((r) => r.status !== 'Annulé')
  ) {
    return true;
  }
  if (!job.dateRelance) return false;
  if (job.statut === 'À relancer') return false;
  const label = (job.prochaineEtapeLabel || '').trim();
  if (/^suivi\s+relance\b/i.test(label)) return true;
  const isPlannedRelance =
    job.dateRelance > todayIso ||
    (job.dateRelance === job.prochaineEtapeDate && /relancer/i.test(label));
  if (
    !isPlannedRelance &&
    Boolean(job.prochaineEtapeDate) &&
    job.prochaineEtapeDate > job.dateRelance &&
    !/relancer/i.test(label)
  ) {
    return true;
  }
  return false;
}

export function getEffectiveNextStep(
  job: JobApplicationRecord,
  todayIso: string
): EffectiveNextStep | null {
  if (isJobClosedStatus(job.statut) || isJobIgnoredStatus(job.statut)) {
    return null;
  }

  // 0. Standby / Temporisée -> surface reminder date if provided
  if (isJobStandbyStatus(job.statut)) {
    const rawReminder = job.dateRappelStandby || job.prochaineEtapeDate || '';
    const reminderDate = rawReminder ? clampToRelanceWorkday(rawReminder) : '';
    if (!reminderDate) {
      return {
        kind: 'standby',
        date: '',
        label: `Standby ${job.entreprise}`,
        detail: 'En attente · date de rappel à définir',
        isSuggestedDate: false,
        daysDiff: null,
        level: 'none',
      };
    }
    const days = diffDaysIso(todayIso, reminderDate);
    const windowDate = formatRelanceWindowDate(reminderDate);
    let detail = `Rappel ${windowDate}`;
    let level: EffectiveNextStep['level'] = 'planned';
    if (days !== null) {
      if (days < 0) {
        detail = `Rappel dépassé de ${Math.abs(days)} j (${windowDate})`;
        level = 'urgent';
      } else if (days === 0) {
        detail = `Rappel Standby AUJOURD’HUI (${windowDate})`;
        level = 'urgent';
      } else if (days <= 3) {
        detail = `Rappel ${windowDate} (dans ${days} j)`;
        level = 'soon';
      } else {
        detail = `Rappel ${windowDate} (dans ${days} j)`;
        level = 'planned';
      }
    }
    return {
      kind: 'standby',
      date: reminderDate,
      label: `Rappel Standby ${job.entreprise}`,
      detail,
      isSuggestedDate: false,
      daysDiff: days,
      level,
    };
  }

  // 1. Interview upcoming, today, or planned (multi-round support: Tour 1, 2, 3...)
  const allRounds = getEffectiveInterviews(job, todayIso).filter(
    (r) => r.status !== 'Annulé'
  );
  const activeInterview = getNextActiveInterview(job, todayIso);
  if (activeInterview) {
    const modeBadge =
      activeInterview.mode && activeInterview.mode !== 'À confirmer'
        ? ` (${activeInterview.mode})`
        : '';
    const roundBadge =
      allRounds.length > 1
        ? ` ${activeInterview.round}/${allRounds.length}`
        : activeInterview.round > 1
        ? ` ${activeInterview.round}`
        : '';
    const timePart = activeInterview.time
      ? ` à ${activeInterview.time}`
      : ' · heure à préciser';
    const locTrimmed = activeInterview.locationOrLink.trim();
    const hasLoc =
      Boolean(locTrimmed) &&
      locTrimmed.toLowerCase() !== activeInterview.mode.toLowerCase();
    const locIsUrl = /^https?:\/\//i.test(locTrimmed);
    const locPart = hasLoc
      ? locIsUrl
        ? ' · lien visio OK'
        : ` · ${locTrimmed}`
      : !locTrimmed && activeInterview.mode === 'Visio'
      ? ' · lien visio à préciser'
      : !locTrimmed && activeInterview.mode === 'Présentiel'
      ? ' · lieu à préciser'
      : !locTrimmed && activeInterview.mode === 'À confirmer'
      ? ' · lieu/lien à préciser'
      : '';

    if (activeInterview.date) {
      const days = diffDaysIso(todayIso, activeInterview.date);
      const datePart =
        days === 0
          ? `Aujourd’hui (${formatFrDate(activeInterview.date)})`
          : days === 1
          ? `Demain (${formatFrDate(activeInterview.date)})`
          : days !== null && days < 0
          ? `Passé (${formatFrDate(activeInterview.date)}) — à passer en Attente retour`
          : `Le ${formatFrDate(activeInterview.date)} (dans ${days} j)`;
      return {
        kind: 'interview',
        date: activeInterview.date,
        label: `Entretien${roundBadge} ${job.entreprise}${modeBadge}`,
        detail: `${datePart}${timePart}${locPart}`,
        isSuggestedDate: false,
        daysDiff: days,
        level: days !== null && days <= 3 ? 'urgent' : 'soon',
      };
    }

    return {
      kind: 'interview',
      date: '',
      label: `Entretien${roundBadge} ${job.entreprise}${modeBadge}`,
      detail: `Date à confirmer${timePart}${locPart}`,
      isSuggestedDate: false,
      daysDiff: null,
      level: 'soon',
    };
  }

  // 1b. Entretien(s) effectué(s) ou en attente de retour (sans nouveau tour Planifié)
  const completedOrAwaitingRounds = allRounds.filter(
    (r) => r.status === 'Effectué' || r.status === 'Attente retour'
  );
  if (
    completedOrAwaitingRounds.length > 0 ||
    (job.statut === 'Entretien' && !activeInterview)
  ) {
    const latestRound =
      completedOrAwaitingRounds[completedOrAwaitingRounds.length - 1];
    const hasAwaiting = completedOrAwaitingRounds.some(
      (r) => r.status === 'Attente retour'
    );
    const customLabel = (job.prochaineEtapeLabel || '').trim();
    const isStalePreInterviewRelance = /^(relancer|suivi\s+relance)\b/i.test(
      customLabel
    );
    if (job.prochaineEtapeDate && !isStalePreInterviewRelance) {
      const days = diffDaysIso(todayIso, job.prochaineEtapeDate);
      const windowDate = formatRelanceWindowDate(job.prochaineEtapeDate);
      const isDue = days !== null && days <= 0;
      return {
        kind: isDue ? 'custom' : 'waiting',
        date: job.prochaineEtapeDate,
        label: customLabel || `Suivi post-entretien ${job.entreprise}`,
        detail:
          days !== null && days < 0
            ? `Échéance dépassée de ${Math.abs(days)} j (${windowDate})`
            : days === 0
            ? `À faire AUJOURD’HUI (${windowDate})`
            : days !== null && days <= 3
            ? `Prévu ${windowDate} (dans ${days} j)`
            : `Attente jusqu’au ${windowDate} (dans ${days} j)`,
        isSuggestedDate: false,
        daysDiff: days,
        level:
          days !== null && days <= 0
            ? 'urgent'
            : days !== null && days <= 3
            ? 'soon'
            : 'planned',
      };
    }
    const roundNum = latestRound?.round || 1;
    const roundDate = latestRound?.date || job.dateEntretien;
    return {
      kind: 'waiting',
      date: '',
      label: hasAwaiting
        ? `Attente retour suite entretien ${roundNum}`
        : job.dateRemerciement
        ? `Entretien${
            completedOrAwaitingRounds.length > 1
              ? `s (${completedOrAwaitingRounds.length})`
              : ` ${roundNum}`
          } & merci faits`
        : `Entretien ${roundNum} effectué`,
      detail: roundDate
        ? `Passé le ${formatFrDate(roundDate)} · en attente de retour entreprise`
        : 'En attente de retour entreprise',
      isSuggestedDate: false,
      daysDiff: null,
      level: 'none',
    };
  }

  // 2. Sent application -> Relance target (explicit or auto J+7 ouvré, lun. apr.-midi → ven. matin)
  const isSent =
    job.statut === 'Envoyée' ||
    job.statut === 'À relancer' ||
    job.statut === 'Entretien' ||
    Boolean(job.dateEnvoi);
  if (isSent) {
    if (isJobRelanceDone(job, todayIso)) {
      if (job.prochaineEtapeDate && job.prochaineEtapeDate > todayIso) {
        const days = diffDaysIso(todayIso, job.prochaineEtapeDate);
        const windowDate = formatRelanceWindowDate(job.prochaineEtapeDate);
        return {
          kind: 'waiting',
          date: job.prochaineEtapeDate,
          label: job.prochaineEtapeLabel || `Suivi ${job.entreprise}`,
          detail:
            days !== null && days <= 3
              ? `${windowDate} (dans ${days} j)`
              : `Prévu ${windowDate} (dans ${days} j)`,
          isSuggestedDate: false,
          daysDiff: days,
          level: days !== null && days <= 3 ? 'soon' : 'planned',
        };
      }
      return {
        kind: 'waiting',
        date: '',
        label: `Relance effectuée (${formatFrDate(job.dateRelance)})`,
        detail: 'En attente de retour entreprise',
        isSuggestedDate: false,
        daysDiff: null,
        level: 'none',
      };
    }

    const explicitRelance = job.dateRelance;
    const rawTarget =
      explicitRelance || (job.dateEnvoi ? computeAutoRelanceDate(job.dateEnvoi, 7) : '');
    const targetRelance = rawTarget
      ? rawTarget > todayIso
        ? clampToRelanceWorkday(rawTarget)
        : rawTarget
      : '';
    if (targetRelance) {
      const days = diffDaysIso(todayIso, targetRelance);
      const isSuggested = !explicitRelance;
      const windowDate = formatRelanceWindowDate(targetRelance);
      let detail = windowDate;
      let level: EffectiveNextStep['level'] = 'planned';
      if (days !== null) {
        if (days < 0) {
          detail = `En retard de ${Math.abs(days)} j (${windowDate})`;
          level = 'urgent';
        } else if (days === 0) {
          detail = `À relancer AUJOURD’HUI (${windowDate})`;
          level = 'urgent';
        } else if (days <= 3) {
          detail = `${windowDate} (dans ${days} j${isSuggested ? ' · J+7 ouvré' : ''})`;
          level = 'soon';
        } else {
          detail = `Prévue ${windowDate} (dans ${days} j${isSuggested ? ' · J+7 ouvré' : ''})`;
          level = 'planned';
        }
      }
      return {
        kind: 'relance',
        date: targetRelance,
        label: `Relancer ${job.entreprise}`,
        detail,
        isSuggestedDate: isSuggested,
        daysDiff: days,
        level,
      };
    }
    return {
      kind: 'relance',
      date: '',
      label: `Fixer date de relance (${job.entreprise})`,
      detail: 'Candidature envoyée · date de relance à planifier',
      isSuggestedDate: true,
      daysDiff: null,
      level: 'soon',
    };
  }

  // 3. Not sent yet -> Custom prochaine étape or "À postuler"
  if (job.prochaineEtapeDate) {
    const days = diffDaysIso(todayIso, job.prochaineEtapeDate);
    const level: EffectiveNextStep['level'] =
      days !== null && days <= 0
        ? 'urgent'
        : days !== null && days <= 3
        ? 'soon'
        : 'planned';
    return {
      kind: 'apply',
      date: job.prochaineEtapeDate,
      label: job.prochaineEtapeLabel || `Envoyer candidature ${job.entreprise}`,
      detail:
        days === 0
          ? `Aujourd’hui (${formatFrDate(job.prochaineEtapeDate)})`
          : days !== null && days < 0
          ? `En retard de ${Math.abs(days)} j (${formatFrDate(job.prochaineEtapeDate)})`
          : `Pour le ${formatFrDate(job.prochaineEtapeDate)} (dans ${days} j)`,
      isSuggestedDate: false,
      daysDiff: days,
      level,
    };
  }

  return {
    kind: 'apply',
    date: '',
    label: `Postuler chez ${job.entreprise}`,
    detail: 'CV & message à envoyer (aucune date fixée)',
    isSuggestedDate: false,
    daysDiff: null,
    level: 'none',
  };
}

export function getJobFollowUpAlert(
  job: JobApplicationRecord,
  todayIso: string
): JobFollowUpAlert {
  const step = getEffectiveNextStep(job, todayIso);
  if (!step || step.level === 'none' || step.level === 'planned') {
    if (
      step &&
      (step.kind === 'relance' || step.kind === 'standby') &&
      step.date &&
      step.daysDiff !== null &&
      step.daysDiff <= 4
    ) {
      return {
        level: step.daysDiff <= 0 ? 'urgent' : 'soon',
        label: `${step.label} · ${step.detail}`,
        dueDate: step.date,
      };
    }
    return { level: 'none', label: '' };
  }

  return {
    level: step.level,
    label: `${step.label} · ${step.detail}`,
    dueDate: step.date || undefined,
  };
}

export function getJobTurnState(
  job: JobApplicationRecord,
  todayIso: string
): JobTurnState {
  if (isJobClosedStatus(job.statut) || isJobIgnoredStatus(job.statut)) {
    return { turn: 'none', label: '' };
  }

  if (job.statut === 'Offre reçue') {
    return {
      turn: 'user',
      label: 'À vous de jouer · Offre reçue à étudier / répondre',
    };
  }

  if (isJobStandbyStatus(job.statut)) {
    const rawReminder = job.dateRappelStandby || job.prochaineEtapeDate || '';
    const reminderDate = rawReminder ? clampToRelanceWorkday(rawReminder) : '';
    if (reminderDate && reminderDate <= todayIso) {
      return {
        turn: 'user',
        label: `À vous de jouer · Rappel Standby arrivé (${formatFrDate(reminderDate)})`,
      };
    }
    return {
      turn: 'waiting',
      label: reminderDate
        ? `En attente · Standby jusqu’au ${formatFrDate(reminderDate)}`
        : 'En attente · Candidature mise en Standby',
    };
  }

  const allRounds = getEffectiveInterviews(job, todayIso).filter(
    (r) => r.status !== 'Annulé'
  );
  const activeInterview = getNextActiveInterview(job, todayIso);
  if (activeInterview) {
    if (activeInterview.date && activeInterview.date < todayIso) {
      return {
        turn: 'user',
        label: `À vous de jouer · Entretien ${activeInterview.round} passé à passer en Attente retour ou Effectué`,
      };
    }
    if (activeInterview.date === todayIso) {
      return {
        turn: 'user',
        label: `À vous de jouer · Entretien ${activeInterview.round} aujourd’hui`,
      };
    }
    return {
      turn: 'waiting',
      label: activeInterview.date
        ? `En attente · Entretien ${activeInterview.round} prévu le ${formatFrDate(activeInterview.date)}`
        : `En attente · Date de l’entretien ${activeInterview.round} à confirmer`,
    };
  }

  const completedOrAwaitingRounds = allRounds.filter(
    (r) => r.status === 'Effectué' || r.status === 'Attente retour'
  );
  if (completedOrAwaitingRounds.length > 0 || job.statut === 'Entretien') {
    const customLabel = (job.prochaineEtapeLabel || '').trim();
    const isStalePreInterviewRelance = /^(relancer|suivi\s+relance)\b/i.test(
      customLabel
    );
    if (
      job.prochaineEtapeDate &&
      !isStalePreInterviewRelance &&
      job.prochaineEtapeDate <= todayIso
    ) {
      return {
        turn: 'user',
        label: `À vous de jouer · ${customLabel || 'Relance post-entretien à effectuer'}`,
      };
    }
    return {
      turn: 'waiting',
      label:
        job.prochaineEtapeDate && !isStalePreInterviewRelance
          ? `En attente de retour entreprise · suivi prévu le ${formatFrDate(job.prochaineEtapeDate)}`
          : 'En attente de retour entreprise suite à l’entretien',
    };
  }

  const isSent =
    job.statut === 'Envoyée' ||
    job.statut === 'À relancer' ||
    Boolean(job.dateEnvoi);
  if (isSent) {
    if (job.statut === 'À relancer') {
      return {
        turn: 'user',
        label: 'À vous de jouer · Candidature à relancer',
      };
    }
    if (isJobRelanceDone(job, todayIso)) {
      if (job.prochaineEtapeDate && job.prochaineEtapeDate <= todayIso) {
        return {
          turn: 'user',
          label: `À vous de jouer · ${job.prochaineEtapeLabel || 'Suivi relance arrivé à échéance'}`,
        };
      }
      return {
        turn: 'waiting',
        label: 'En attente de réponse suite à votre candidature / relance',
      };
    }
    const rawTarget =
      job.dateRelance || (job.dateEnvoi ? computeAutoRelanceDate(job.dateEnvoi, 7) : '');
    const targetRelance = rawTarget
      ? rawTarget > todayIso
        ? clampToRelanceWorkday(rawTarget)
        : rawTarget
      : '';
    if (!targetRelance || targetRelance <= todayIso) {
      return {
        turn: 'user',
        label: targetRelance
          ? `À vous de jouer · Relance prévue (${formatFrDate(targetRelance)})`
          : 'À vous de jouer · Date de relance à fixer',
      };
    }
    return {
      turn: 'waiting',
      label: `En attente · Relance prévue le ${formatFrDate(targetRelance)}`,
    };
  }

  return {
    turn: 'user',
    label: 'À vous de jouer · Candidature à préparer / envoyer',
  };
}

export const INITIAL_JOB_OFFERS: JobApplicationRecord[] = [
  // --- OFFRES AJOUTÉES & MISES À JOUR (avec dates publiée, envoi, relance, liens & salaires) ---
  {
    id: 'job-ai-1796916820478',
    excelOrder: 38,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '2026-12-10',
    dateParution: '2026-11-25',
    entreprise: 'Initial - ProdWays',
    adresse: 'Annecy Ouest / Chavanod (74)',
    descriptionRapide:
      'Responsable Assemblage et Finitions H/F chez Initial (Annecy Ouest / Chavanod (74)).',
    distanceTemps: '27 km / 27 min',
    poste: 'Responsable Assemblage et Finitions H/F',
    descriptionPoste:
      'Responsable Assemblage et Finitions H/F Initial CDI Annecy (74) France Teleworking possible Entre 45 et 50k euros Envie de façonner le futur avec un acteur de la high-tech ? Rejoignez Prodways Group, spécialiste de l’impression 3D industrielle.',
    tailleEntreprise: '',
    profilRequis: 'Profil technique / ingénierie industrielle',
    deplacements: 'À préciser',
    autreInfo: 'Analyse locale CV/VAE effectuée depuis le texte collé (mode sans serveur IA).',
    refAnnonce: '',
    lienAnnonce:
      'https://www.prodways-group.com/nos-offres/responsable-assemblage-et-finitions-h-f',
    contrat: 'CDI',
    salaire: '45-50 k€',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '2026-12-10',
    dateRelance: '2026-12-17',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-17',
    prochaineEtapeLabel: 'Relancer Initial - ProdWays',
    notes: 'Analysée localement (CV/VAE) le 2026-12-10.',
    statut: 'Envoyée',
    breakdown: {
      methodesIndus: 9.5,
      caoErpStd: 6,
      managementTerrain: 9,
      supplyChainAchats: 9.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      '17 ans Bureau d’Études, Méthodes & Industrialisation',
      'Management opérationnel terrain & gestion de projets multisites',
      'Pilotage Achats / Supply Chain (périmètre 2,4 M€)',
      'Proximité directe depuis La Biolle : 27 km / 27 min',
    ],
    matchedSituationIds: ['sit-1', 'sit-2', 'sit-3', 'sit-4'],
    gaps: ['Vérifier les outils métier spécifiques à l’entreprise lors de l’entretien.'],
    pitchConseille:
      "Mettre en avant 17 ans d'expérience en industrialisation, standardisation SolidWorks/ERP et pilotage projets (sit-1, sit-2, sit-3) ainsi que votre ancrage immédiat à 27 km / 27 min depuis La Biolle.",
    source: 'ia_url',
  },
  {
    id: 'job-ai-1796916605732',
    excelOrder: 37,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '2026-12-10',
    entreprise: 'Expertises',
    adresse: 'Annecy / Bassin Annécien (74)',
    descriptionRapide: 'Groupe chez Expertises (Annecy / Bassin Annécien (74)).',
    distanceTemps: '33 km / 32 min',
    poste: 'Groupe',
    descriptionPoste:
      'Groupe Expertises Domaines Carrières Actus Un projet ? Chef de projet développement produit - Outdoor H/F Cdic Auvergne-Rhône-Alpes / Annecy',
    tailleEntreprise: '',
    profilRequis: 'Expérience : 3 à 5 ans',
    deplacements: 'déplacement',
    autreInfo: 'Analyse locale CV/VAE effectuée depuis le texte collé (mode sans serveur IA).',
    refAnnonce: '',
    lienAnnonce:
      'https://www.ameg-group.fr/offres-emploi/chef-de-projet-industriel-h-f-146392/',
    contrat: 'Cadre',
    salaire: '',
    experienceRequise: '3 à 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-11',
    prochaineEtapeLabel: 'Préparer & envoyer candidature Expertises',
    notes: 'Analysée localement (CV/VAE) le 2026-12-10.',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 9.5,
      caoErpStd: 7,
      managementTerrain: 9,
      supplyChainAchats: 9.5,
      proximiteProfil: 8,
    },
    matchingSkills: [
      '17 ans Bureau d’Études, Méthodes & Industrialisation',
      'Management opérationnel terrain & gestion de projets multisites',
      'Pilotage Achats / Supply Chain (périmètre 2,4 M€)',
      'Proximité directe depuis La Biolle : 33 km / 32 min',
    ],
    matchedSituationIds: ['sit-1', 'sit-2', 'sit-3', 'sit-4'],
    gaps: ['Vérifier les outils métier spécifiques à l’entreprise lors de l’entretien.'],
    pitchConseille:
      "Mettre en avant 17 ans d'expérience en industrialisation, standardisation SolidWorks/ERP et pilotage projets (sit-1, sit-2, sit-3) ainsi que votre ancrage immédiat à 33 km / 32 min depuis La Biolle.",
    source: 'ia_url',
  },
  {
    id: 'job-ai-1796916303363',
    excelOrder: 36,
    scoreSur10: 8,
    compatibilitePct: 80,
    dateAjout: '2026-12-10',
    entreprise: 'BLISS (Polyair?)',
    adresse: 'Aix-les-Bains (73)',
    descriptionRapide:
      'Dessinateur tôlerie/chaudronnerie F/H chez BLISS RECRUTEMENT (Aix-les-Bains (73)).',
    distanceTemps: '12 km / 15 min',
    poste: 'Dessinateur tôlerie/chaudronnerie F/H',
    descriptionPoste:
      'Dessinateur tôlerie/chaudronnerie F/H BLISS RECRUTEMENT Aix-les-Bains - 73 · Publiée le 30/11/2026 · Qualifiée Apec',
    tailleEntreprise: '',
    profilRequis: 'Profil technique / ingénierie industrielle',
    deplacements: 'déplacements chez les clients ;',
    autreInfo: 'Analyse locale CV/VAE effectuée depuis le texte collé (mode sans serveur IA).',
    refAnnonce: '',
    lienAnnonce:
      'https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/179903395W?q=conception&tc=alternance&tc=interim&tc=cdd&tc=cdi&statutPoste=143688&typeConvention=143687&typeConvention=143684&typeConvention=143685&typeConvention=143686&l=la-biolle-73&salaireMin=48&salaireMax=200&distance=25&sortsType=DATE&selectedIndex=8&page=0',
    contrat: 'CDI',
    salaire: '50 k€/an',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-11',
    prochaineEtapeLabel: 'Préparer & envoyer candidature BLISS RECRUTEMENT',
    notes: 'Analysée localement (CV/VAE) le 2026-12-10.',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 7,
      caoErpStd: 8.5,
      managementTerrain: 9,
      supplyChainAchats: 9.5,
      proximiteProfil: 9.5,
    },
    matchingSkills: [
      'Référent CAO SolidWorks/PDM & flux Access -> ERP Cegid',
      'Management opérationnel terrain & gestion de projets multisites',
      'Pilotage Achats / Supply Chain (périmètre 2,4 M€)',
      'Proximité directe depuis La Biolle : 12 km / 15 min',
    ],
    matchedSituationIds: ['sit-1', 'sit-2', 'sit-3', 'sit-4'],
    gaps: ['Vérifier les outils métier spécifiques à l’entreprise lors de l’entretien.'],
    pitchConseille:
      "Mettre en avant 17 ans d'expérience en industrialisation, standardisation SolidWorks/ERP et pilotage projets (sit-1, sit-2, sit-3) ainsi que votre ancrage immédiat à 12 km / 15 min depuis La Biolle.",
    source: 'ia_url',
  },
  {
    id: 'job-ai-1796916107849',
    excelOrder: 35,
    scoreSur10: 7.5,
    compatibilitePct: 75,
    dateAjout: '2026-12-10',
    dateRappelStandby: '2026-12-18',
    entreprise: 'FED SUPPLY',
    adresse: 'Annecy  (74)',
    descriptionRapide:
      'Directeur Supply Chain F/H chez FED SUPPLY (Annecy / Bassin Annécien (74)).',
    distanceTemps: '33 km / 32 min',
    poste: 'Directeur Supply Chain F/H',
    descriptionPoste:
      "Directeur Supply Chain F/H FED SUPPLY Annecy - 74 · Publiée le 02/12/2026 · Qualifiée Apec · Prenez les commandes d'une Supply Chain globale.",
    tailleEntreprise: '',
    profilRequis: 'Profil technique / ingénierie industrielle',
    deplacements: 'À préciser',
    autreInfo: 'Analyse locale CV/VAE effectuée depuis le texte collé (mode sans serveur IA).',
    refAnnonce: '',
    lienAnnonce:
      'https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/179913999W?q=supply%20chain&tc=alternance&tc=interim&tc=cdd&tc=cdi&statutPoste=143688&typeConvention=143687&typeConvention=143684&typeConvention=143685&typeConvention=143686&l=la-biolle-73&salaireMin=50&salaireMax=200&distance=25&sortsType=DATE&selectedIndex=1&page=0',
    contrat: 'CDI',
    salaire: '60 - 80 k€/an',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-18',
    prochaineEtapeLabel: 'Rappel Standby FED SUPPLY',
    notes: 'Analysée localement (CV/VAE) le 2026-12-10.',
    statut: 'Standby',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 7,
      managementTerrain: 9,
      supplyChainAchats: 9.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      '17 ans Bureau d’Études, Méthodes & Industrialisation',
      'Management opérationnel terrain & gestion de projets multisites',
      'Pilotage Achats / Supply Chain (périmètre 2,4 M€)',
      'Proximité directe depuis La Biolle : 33 km / 32 min',
    ],
    matchedSituationIds: ['sit-1', 'sit-2', 'sit-3', 'sit-4'],
    gaps: ['Vérifier les outils métier spécifiques à l’entreprise lors de l’entretien.'],
    pitchConseille:
      "Mettre en avant 17 ans d'expérience en industrialisation, standardisation SolidWorks/ERP et pilotage projets (sit-1, sit-2, sit-3) ainsi que votre ancrage immédiat à 33 km / 32 min depuis La Biolle.",
    source: 'ia_url',
  },
  {
    id: 'job-man-1796915019840',
    excelOrder: 34,
    scoreSur10: 9,
    compatibilitePct: 90,
    dateAjout: '2026-12-10',
    dateParution: '2026-12-09',
    entreprise: 'ANTAES',
    adresse: 'Annecy - 74',
    descriptionRapide: '',
    distanceTemps: '35 km / 40 min',
    poste: 'Chiffrage Temps, Data & Performance Industrielle',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce:
      'https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/179796740W?q=ing%C3%A9nieur%20industrialisation&tc=alternance&tc=interim&tc=cdd&tc=cdi&statutPoste=143688&typeConvention=143687&typeConvention=143684&typeConvention=143685&typeConvention=143686&l=la-biolle-73&salaireMin=50&salaireMax=200&distance=25&sortsType=DATE&selectedIndex=0&page=0',
    contrat: 'CDI',
    salaire: '50-70 k€',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '2026-12-10',
    dateRelance: '2026-12-17',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-17',
    prochaineEtapeLabel: 'Relancer ANTAES',
    notes: '',
    statut: 'Envoyée',
    breakdown: {
      methodesIndus: 7.5,
      caoErpStd: 7.5,
      managementTerrain: 7.5,
      supplyChainAchats: 7,
      proximiteProfil: 7.5,
    },
    matchingSkills: ['Saisie manuelle · lien CV / VAE à affiner'],
    matchedSituationIds: ['sit-4', 'sit-5'],
    gaps: [],
    pitchConseille:
      'Appuyer sur 17 ans SolidWorks/Méthodes et les gains chiffrés (-45% goulottes, ÷2 reçu buse).',
    source: 'manuel',
  },
  // --- TOP CLASSEMENT (mis à jour avec dates publiée, envoi, relance & liens) ---
  {
    id: 'job-alpee-indus',
    excelOrder: 4,
    scoreSur10: 9.5,
    compatibilitePct: 95,
    dateAjout: '',
    dateParution: '2026-11-24',
    entreprise: 'ALPEE',
    adresse: 'Chambéry (73)',
    descriptionRapide: "Fabrication d'autres machines spécialisées",
    distanceTemps: '25 km / 25 min',
    poste: 'Ingénieur Méthodes Production / Industrialisation',
    descriptionPoste:
      "Accompagner les équipes de production dans l'amélioration des procédés, des gammes et des postes ; culture terrain ; fédérer les différents métiers.",
    tailleEntreprise: 'PME industrielle',
    profilRequis: 'Bac+2/3 à Ingénieur (VAE)',
    deplacements: 'Locaux / Atelier',
    autreInfo: 'Culture terrain & fédération métiers',
    refAnnonce: 'ALPEE-INDUS-73',
    lienAnnonce:
      'https://www.apec.fr/candidat/recherche-emploi.html/emploi/detail-offre/179867939W?q=conception&tc=alternance&tc=interim&tc=cdd&tc=cdi&statutPoste=143688&typeConvention=143687&typeConvention=143684&typeConvention=143685&typeConvention=143686&l=la-biolle-73&salaireMin=48&salaireMax=200&distance=25&sortsType=DATE&page=2&selectedIndex=11',
    contrat: 'CDI',
    salaire: '40-55 k€',
    experienceRequise: '> 1 an',
    contact: '',
    dateEnvoi: '2026-12-06',
    dateRelance: '2026-12-14',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-14',
    prochaineEtapeLabel: 'Relancer ALPEE',
    notes: 'N°1 du classement · À vérifier et compléter (lien, salaire réel, date envoi).',
    statut: 'Envoyée',
    breakdown: {
      methodesIndus: 10,
      caoErpStd: 9.5,
      managementTerrain: 9.5,
      supplyChainAchats: 8.5,
      proximiteProfil: 10,
    },
    matchingSkills: [
      '17 ans BE / Méthodes / Industrialisation en machines & systèmes spéciaux à Méry (73)',
      'Standardisation gammes, études de temps, flux CAO SolidWorks → Access → ERP Cegid PMI',
      'Culture terrain forte : animation atelier, sécurité/ergonomie, formation monteurs & tourneurs',
      'Proximité idéale : 25 km / 25 min de La Biolle',
    ],
    matchedSituationIds: ['sit-5', 'sit-4', 'sit-7', 'sit-8'],
    gaps: ['Formaliser la transition sur équipements multi-secteurs hors plasturgie'],
    pitchConseille:
      'Mettre en avant le Reçu de buse 2P (temps ÷3 de 150→50 min sur NTJ, coût ÷2, +18,3 k€/an) et le flux continu SolidWorks→ERP sans ressaisie.',
    source: 'classement_maj',
  },
  {
    id: 'job-etudin-3d',
    excelOrder: 28,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '',
    dateParution: '2026-12-04',
    entreprise: "ETUD'IN 3D",
    adresse: 'Haute-Savoie / Savoie (74/73)',
    descriptionRapide: 'Bureau d’études & projets industriels 3D',
    distanceTemps: '~15 km / 15 min',
    poste: 'Responsable de projets industriels',
    descriptionPoste:
      'Pilotage complet de projets industriels de conception 3D jusqu’à l’industrialisation, coordination technique et relation client.',
    tailleEntreprise: 'PME ingénierie',
    profilRequis: 'Bac+3 à +5 / Ingénieur',
    deplacements: 'Régionaux',
    autreInfo: 'Maîtrise SolidWorks / CAO clé',
    refAnnonce: 'ETUDIN-3D',
    lienAnnonce:
      'https://fr.indeed.com/viewjob?jk=16ea49d8d78bb4fe&q=projet+industriel&l=La+Biolle+%2873%29&tk=1k97pgrqrhn76802&from=web&advn=2017348760102090&adid=472016571&ad=-6NYlbfkN0Cosx8qJw8x68gzAqj1W4zSRwOmePJMh9czI8WArVff0V4I6LoyHY_yA40BW4XujbXmw2DBYqo2M3rGdg_RnkO_eD-FklCYRKDZVt00fU63QXbCsy2CQu4WmxlNzMzuz7XV5lmhZrzaOqOtoTcJjej9uV9Zf9LQqkUdMkonlwYOy9-PWdaZAXdd21b3VYXsUXYIEl9OPFnCsXDJAFGWTxDvgmAHvt7nHI886s4geSxVpzjzoWZ_noUUFOBBApApBEYksIuicytj8j2fsjfc630AmBVvdxzSJKoIIV-KuLc0Cs90i3ukoVMtf7lD-VBoMGqUGqwJwrzXkMz9VurZNx1uLKnLN3zuBBggY4aoyuNJcx-7DKujfe4CIxTWkV2Nz4akCBGUE9EwOgUed5YEOZ45LmcpR7XNp_ePqWRty_NlihIxIxOmaFTkKDSveUVFrxcoxQp_3tCWE9K-rJoXecOYqhF4PsJV1WPNJEkCSr_wgzxBwyWOrwCINcr-qCw6vrVRY2nyvrudGr5Mx6pmrpio0CJdpVVDBRBwZFSfeh7P3mSY7576V-LHaHzRGbfWpJ2lOn2Lzmj9_HijdRY8Bk7DazgYpI6IYio%3D&pub=4a1b367933fd867b19b072952f68dceb&camk=aMELOn-zddNBrVQF-PItjQ%3D%3D&xkcb=SoBw6_M2bn7MWwTNdp0LbzkdCdPP&xpse=SoBr6_I2bn7LY_TF0R0IbzkdCdPP&xfps=3b895a3e-6ea9-4a74-bd4f-400fcb467b83&vjs=3',
    contrat: 'CDI',
    salaire: '45-50 k€',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '2026-12-07',
    dateRelance: '2026-12-14',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-14',
    prochaineEtapeLabel: "Relancer ETUD'IN 3D",
    notes: '',
    statut: 'Envoyée',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 9.5,
      managementTerrain: 8.5,
      supplyChainAchats: 7.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      '17 ans SolidWorks (référent CAO/PDM, ensembles complexes, simulations statiques/thermiques)',
      'Pilotage projets multi-pays du cahier des charges (CDCF) à la mise en série (Salon K2025)',
      'Interlocuteur technique principal clients/moulistes & résolution SAV complexe',
    ],
    matchedSituationIds: ['sit-1', 'sit-8', 'sit-3'],
    gaps: ['Vérifier périmètre exact fabrication interne vs bureau d’études pur'],
    pitchConseille:
      'Souligner la double casquette concepteur SolidWorks + pilote d’industrialisation capable de chiffrer, concevoir et faire fabriquer.',
    source: 'classement_maj',
  },
  {
    id: 'job-alpee-log',
    excelOrder: 24,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '',
    entreprise: 'ALPEE',
    adresse: 'Chambéry (73)',
    descriptionRapide: 'Machines spécialisées & flux industriels',
    distanceTemps: '25 km / 25 min',
    poste: 'Ingénieur Méthodes Logistiques',
    descriptionPoste:
      'Optimisation des flux internes, approvisionnement, implantation, ordonnancement et standardisation logistique.',
    tailleEntreprise: 'PME industrielle',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Locaux',
    autreInfo: 'Proche La Biolle',
    refAnnonce: 'ALPEE-LOG-73',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 8.5,
      managementTerrain: 8.5,
      supplyChainAchats: 9.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      'Gestion crise supply chain 40% composants + pilotage achats/transport 2,4 M€',
      'Ordonnancement multisite Europe (FR, IT, PT) / Chine et stock tampon SAV 12 000 pcs',
      'Nomenclatures, flux ERP Cegid PMI et regroupement logistique expéditions',
    ],
    matchedSituationIds: ['sit-2', 'sit-4', 'sit-7'],
    gaps: ['Préciser les outils d’implantation physique / WMS / Kanban terrain'],
    pitchConseille:
      'Démontrer la maîtrise complète du triptyque flux physiques (stock tampon, multi-atelier) + flux ERP (Cegid PMI) + achats (2,4 M€).',
    source: 'classement_maj',
  },
  {
    id: 'job-techniwood',
    excelOrder: 25,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '',
    dateParution: '2026-11-26',
    entreprise: 'Techniwood (Léon Grosse)',
    adresse: 'Rumilly (74)',
    descriptionRapide: 'Industrialisation & construction bois modulaire',
    distanceTemps: '19 km / 22 min',
    poste: "Chef d'équipe Production",
    descriptionPoste:
      'Encadrement direct des équipes atelier, sécurité, ergonomie, tenue des cadences et amélioration continue 5S.',
    tailleEntreprise: 'Groupe Léon Grosse',
    profilRequis: 'Manager terrain / Indus.',
    deplacements: 'Site Rumilly',
    autreInfo: 'Proximité immédiate Rumilly',
    refAnnonce: 'TECHNIWOOD-74',
    lienAnnonce:
      'https://recrutement.leongrosse.fr/jobs/8667412-chef-d-equipe-production-industrielle-h-f',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '2026-12-06',
    dateRelance: '2026-12-14',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-12-14',
    prochaineEtapeLabel: 'Relancer Techniwood (Léon Grosse)',
    notes: '',
    statut: 'Envoyée',
    breakdown: {
      methodesIndus: 8.0,
      caoErpStd: 7.5,
      managementTerrain: 9.5,
      supplyChainAchats: 8.0,
      proximiteProfil: 9.5,
    },
    matchingSkills: [
      'Encadrement opérationnel quotidien des monteurs & équipe de 7 personnes',
      'Sécurité, ergonomie des postes, standards visuels A3/5S et audits ISO 9001',
      'Arbitrage BE ↔ Production pour fiabiliser la fabricabilité',
    ],
    matchedSituationIds: ['sit-4', 'sit-5', 'sit-8'],
    gaps: ['Secteur construction bois vs métallurgie/plasturgie (compétences flux transférables)'],
    pitchConseille:
      'Valoriser le management de proximité, la réduction des aléas de montage et l’expérience terrain atelier.',
    source: 'classement_maj',
  },
  {
    id: 'job-initial-prodways',
    excelOrder: 20,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'Initial / Prodways (Wink)',
    adresse: 'Chavanod (74)',
    descriptionRapide: 'Fabrication additive industrielle & prototypage',
    distanceTemps: '26 km / 30 min',
    poste: 'Responsable Assemblage & Finitions',
    descriptionPoste:
      'Planifier, encadrer, former les équipes assemblage et finitions, assurer qualité et délais (CDQ).',
    tailleEntreprise: '100 / 300',
    profilRequis: 'Bac+2/3',
    deplacements: 'Sur site',
    autreInfo: 'Wink cabinet',
    refAnnonce: 'PRODWAYS-74',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Indiqué poste pourvu le 12/11 dans suivi Excel.',
    statut: 'Poste pourvu',
    breakdown: {
      methodesIndus: 8.0,
      caoErpStd: 7.5,
      managementTerrain: 9.0,
      supplyChainAchats: 7.5,
      proximiteProfil: 8.0,
    },
    matchingSkills: [
      'Pilotage montage 3 ateliers (FR, IT, PT) & formation monteurs aux nouveaux standards',
      'Qualité, gestion FNC/A3 et culture fabrication additive / polymères',
      'Proximité Chavanod (30 min)',
    ],
    matchedSituationIds: ['sit-4', 'sit-5'],
    gaps: ['Poste pourvu'],
    pitchConseille:
      'Mettre en avant la capacité à structurer un atelier de finition et à réduire les temps de cycle.',
    source: 'classement_maj',
  },
  {
    id: 'job-rumilly-ms',
    excelOrder: 30,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'Cabinet / Rumilly Industrie',
    adresse: 'Rumilly (74)',
    descriptionRapide: 'Conception & réalisation de machines spéciales',
    distanceTemps: '20 km / 25 min',
    poste: "Chargé d'affaires Machines Spéciales Rumilly",
    descriptionPoste:
      'Chiffrage, cahier des charges, suivi technique et coordination client/atelier jusqu’à réception.',
    tailleEntreprise: 'PME',
    profilRequis: 'Bac+3 à Ingénieur',
    deplacements: 'Clients régionaux',
    autreInfo: '',
    refAnnonce: 'MS-RUMILLY',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 8.0,
      caoErpStd: 8.5,
      managementTerrain: 7.5,
      supplyChainAchats: 7.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      'Référent cahiers des charges clients pendant 8 ans en BE + chiffrage projets',
      'SolidWorks ensembles complexes, arbitrage BE/atelier et relation client SAV',
      '20 km de La Biolle',
    ],
    matchedSituationIds: ['sit-1', 'sit-3', 'sit-5'],
    gaps: ['Dimension commerciale directe à illustrer via les projets moulistes & Salon K2025'],
    pitchConseille:
      'Insister sur la double compétence technique CAO + accompagnement client du CDC à la mise en service.',
    source: 'classement_maj',
  },
  {
    id: 'job-ge-appro',
    excelOrder: 31,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'GE Vernova',
    adresse: 'Aix-les-Bains (73)',
    descriptionRapide: 'Équipements haute tension / énergie',
    distanceTemps: '11 km / 20 min',
    poste: 'Responsable Approvisionnement',
    descriptionPoste:
      'Pilotage des approvisionnements, sécurisation fournisseurs, gestion des pénuries et performance OTD.',
    tailleEntreprise: '900+ (Grand groupe)',
    profilRequis: 'Bac+3 à +5 · Anglais B2+',
    deplacements: 'Ponctuels',
    autreInfo: 'À 15 min de la maison',
    refAnnonce: 'GE-APPRO-AIX',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 6.5,
      caoErpStd: 7.5,
      managementTerrain: 8.0,
      supplyChainAchats: 9.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      'Crise fournisseur unique 40% gérée sans rupture majeure (ABC/Pareto, matrice risques)',
      'Périmètre achats/transport 2,4 M€ & contrat acier 2,1 M€ / 3 ans',
      'Anglais courant B2+ (C1 écrit) dans un contexte international multi-sites',
    ],
    matchedSituationIds: ['sit-2', 'sit-4'],
    gaps: ['Environnement ERP SAP / grand groupe vs Cegid PMI (logique MRP/OTD identique)'],
    pitchConseille:
      'Mettre en avant les 40% de flux sécurisés en crise, l’encadrement de l’acheteur et la maîtrise technique qui permet de qualifier vite des équivalents.',
    source: 'classement_maj',
  },
  {
    id: 'job-coris-indus',
    excelOrder: 6,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'Coris Innov.',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Ingénierie, études techniques',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de Projet Industrialisation',
    descriptionPoste:
      'Forte dimension technique avec le pilotage de projets, la coordination des métiers et l’industrialisation.',
    tailleEntreprise: 'ESN Ingénierie',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Clients 74/73',
    autreInfo: 'Autocad / CAO',
    refAnnonce: 'CORIS-INDUS',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 3 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 8.5,
      managementTerrain: 8.0,
      supplyChainAchats: 7.0,
      proximiteProfil: 8.0,
    },
    matchingSkills: [
      'Pilotage complet Salon K2025 en 5 mois + goulottes (-45%) + reçu buse 2P',
      'SolidWorks expert + coordination multi-équipes',
    ],
    matchedSituationIds: ['sit-1', 'sit-5', 'sit-8'],
    gaps: ['Modèle société de conseil (missions chez clients) vs poste interne'],
    pitchConseille:
      'Valoriser l’adaptabilité multi-cultures (FR, IT, PT, CN) et la prise en main autonome de projets critiques.',
    source: 'classement_maj',
  },
  {
    id: 'job-alpha3i',
    excelOrder: 19,
    scoreSur10: 7.5,
    compatibilitePct: 75,
    dateAjout: '',
    entreprise: 'Alpha-3i',
    adresse: 'Annecy / Savoie',
    descriptionRapide: 'Solutions industrielles MES & matériel',
    distanceTemps: '35 km / 40 min',
    poste: 'Directeur de projets matériel',
    descriptionPoste:
      'Direction de projets techniques et déploiement matériel/industriel chez clients industriels.',
    tailleEntreprise: 'PME',
    profilRequis: 'Ingénieur / Expérimenté',
    deplacements: 'Fréquents',
    autreInfo: '',
    refAnnonce: 'ALPHA3I-DPM',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 10 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 7.5,
      caoErpStd: 7.5,
      managementTerrain: 8.5,
      supplyChainAchats: 7.0,
      proximiteProfil: 7.0,
    },
    matchingSkills: [
      'Direction opérationnelle de pôle multi-métiers et coordination clients internationaux',
      'Passerelles données atelier ↔ ERP (Cegid PMI / Access)',
    ],
    matchedSituationIds: ['sit-1', 'sit-4', 'sit-7'],
    gaps: ['Composante logiciels MES/IT à approfondir si dominante informatique'],
    pitchConseille:
      'Mettre en avant la double culture matériel industriel + structuration des systèmes d’information techniques.',
    source: 'classement_maj',
  },
  {
    id: 'job-dir-sc',
    excelOrder: 32,
    scoreSur10: 7.0,
    compatibilitePct: 70,
    dateAjout: '',
    entreprise: 'Confidentiel / Cabinet',
    adresse: 'Savoie / Haute-Savoie',
    descriptionRapide: 'Industrie manufacturière',
    distanceTemps: '30 - 45 min',
    poste: 'Directeur Supply Chain',
    descriptionPoste:
      'Stratégie achats, S&OP, planification multi-sites, logistique et pilotage des équipes supply.',
    tailleEntreprise: 'ETI / PME',
    profilRequis: 'Bac+5 · Expérience direction',
    deplacements: 'Multi-sites',
    autreInfo: '',
    refAnnonce: 'DIR-SC-7374',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 10 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 6.5,
      caoErpStd: 7.0,
      managementTerrain: 7.5,
      supplyChainAchats: 8.5,
      proximiteProfil: 5.5,
    },
    matchingSkills: [
      'Pilotage achats/logistique 2,4 M€, gestion crise 40% et ouverture atelier Italie',
      'Tableaux KPI OTD, stocks et S&OP hebdomadaire',
    ],
    matchedSituationIds: ['sit-2', 'sit-4'],
    gaps: ['Dimension stratégique "Directeur" pure vs profil hybride Produit/Indus/Supply'],
    pitchConseille:
      'Positionner les résultats concrets : 0 rupture majeure sur crise 40% et contrat acier 2,1 M€.',
    source: 'classement_maj',
  },
  {
    id: 'job-cp-outdoor',
    excelOrder: 33,
    scoreSur10: 6.5,
    compatibilitePct: 65,
    dateAjout: '',
    entreprise: 'Entreprise Secteur Outdoor',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Équipement sportif / Outdoor',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de projet développement produit Outdoor',
    descriptionPoste:
      'Développement nouveaux produits techniques, prototypage, essais, sourcing Asie/Europe et industrialisation.',
    tailleEntreprise: 'PME / ETI',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Fournisseurs',
    autreInfo: '',
    refAnnonce: 'OUTDOOR-74',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 7.0,
      caoErpStd: 7.5,
      managementTerrain: 6.5,
      supplyChainAchats: 6.5,
      proximiteProfil: 5.5,
    },
    matchingSkills: [
      'Développement produit complet (de la R&D aux brevets/CIR), essais banc & plasturgie/matériaux (DUT SGM)',
      'Sourcing et coordination usines Chine/Europe',
    ],
    matchedSituationIds: ['sit-1', 'sit-6', 'sit-8'],
    gaps: ['Codes spécifiques textile/sport outdoor vs mécanique/plasturgie industrielle'],
    pitchConseille:
      'Appuyer sur la connaissance polymères/matériaux (DUT SGM) et l’expérience développement produit de série avec l’Asie.',
    source: 'classement_maj',
  },
  {
    id: 'job-atral',
    excelOrder: 30,
    scoreSur10: 4.0,
    compatibilitePct: 40,
    dateAjout: '',
    entreprise: 'Atral',
    adresse: 'Crolles (38)',
    descriptionRapide: 'Électronique sécurité / alarme',
    distanceTemps: '58 km / 50 min',
    poste: 'Ingénieur Industrialisation PCB(A)',
    descriptionPoste:
      'Industrialisation cartes électroniques CMS/PCB(A), tests ICT/fonctionnels et procédés de soudure électronique.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Ingénieur Électronique',
    deplacements: 'Sur site',
    autreInfo: 'Spécialité PCB(A) éloignée',
    refAnnonce: 'ATRAL-PCBA',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 3 ans PCB(A)',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Cœur de métier électronique PCB(A) éloigné.',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 5.5,
      caoErpStd: 4.0,
      managementTerrain: 5.0,
      supplyChainAchats: 4.0,
      proximiteProfil: 1.5,
    },
    matchingSkills: [
      'Méthodologie d’industrialisation, bancs d’essai et normes qualité ISO 9001',
    ],
    matchedSituationIds: ['sit-4', 'sit-7'],
    gaps: [
      'Expertise électronique PCB(A) / CMS / brasage absente du parcours',
      'Distance 58 km / 50 min vers Crolles',
    ],
    pitchConseille: 'À conserver uniquement si ouverture sur l’intégration mécanique/plasturgie des boîtiers.',
    source: 'classement_maj',
  },

  // --- AUTRES LIGNES DU EXCEL SUIVI DEMARCHES ---
  {
    id: 'job-antaes-data',
    excelOrder: 23,
    scoreSur10: 9.0,
    compatibilitePct: 90,
    dateAjout: '',
    entreprise: 'Antaes',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Consultant industrie & performance',
    distanceTemps: '35 km / 40 min',
    poste: 'Expert Chiffrage Temps, Data & Perf Industrielle',
    descriptionPoste:
      'Analyse temps de cycle, chiffrage gammes, structuration données techniques et performance industrielle.',
    tailleEntreprise: 'Cabinet conseil',
    profilRequis: 'Expert indus.',
    deplacements: 'Sans',
    autreInfo: '',
    refAnnonce: 'ANTAES-DATA',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 9.5,
      caoErpStd: 9.5,
      managementTerrain: 8.0,
      supplyChainAchats: 8.5,
      proximiteProfil: 9.5,
    },
    matchingSkills: [
      'Études de temps & gains chiffrés (Reçu ÷3 150→50 min, Goulottes −45%)',
      'Base Access 52 tables / 7 555 entrées & automatisation gammes ERP',
      'Analyses DoE 2 078 lignes et tableaux KPI PDCA',
    ],
    matchedSituationIds: ['sit-5', 'sit-6', 'sit-7'],
    gaps: ['Statut consultant ESN vs poste en entreprise industrielle'],
    pitchConseille:
      'Mettre en avant la capacité rare à relier réalité chronométrée d’usinage et architecture base de données / ERP.',
    source: 'excel_initial',
  },
  {
    id: 'job-aktid-1',
    excelOrder: 1,
    scoreSur10: 5.5,
    compatibilitePct: 20,
    dateAjout: '2026-10-02',
    entreprise: 'Aktid',
    adresse: "Route de l'Épine - Chambéry",
    descriptionRapide: 'Centre de tri déchets (lignes mécanisées)',
    distanceTemps: '25 km / 30 min',
    poste: 'Acheteur industriel',
    descriptionPoste: 'Achats familles mécaniques et sous-traitance industrielle.',
    tailleEntreprise: '250 (170 fr.)',
    profilRequis: 'Bac+5',
    deplacements: 'Occasionnels',
    autreInfo: '',
    refAnnonce: 'AKTID-ACH',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '40 à 60 k€',
    experienceRequise: '> 3 ans',
    contact: 'Jordan L.',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '20% dans Excel initial (profil très axé achats purs).',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 4, caoErpStd: 5, managementTerrain: 6, supplyChainAchats: 8.5, proximiteProfil: 5 },
    matchingSkills: ['Périmètre achats 2,4 M€ & contrat acier 2,1 M€', 'Proximité Chambéry 25 km'],
    matchedSituationIds: ['sit-2'],
    gaps: ['Profil acheteur pur vs ingénieur méthodes/produit'],
    pitchConseille: 'Double expertise acheteur + lecture plans SolidWorks.',
    source: 'excel_initial',
  },
  {
    id: 'job-aktid-2',
    excelOrder: 2,
    scoreSur10: 6.5,
    compatibilitePct: 20,
    dateAjout: '2026-10-02',
    entreprise: 'Aktid',
    adresse: "Route de l'Épine - Chambéry",
    descriptionRapide: 'Centre de tri déchets',
    distanceTemps: '25 km / 30 min',
    poste: 'Ingénieur Référent Technique Machines Industrielles',
    descriptionPoste: 'Référent technique conception et fiabilité machines industrielles.',
    tailleEntreprise: '250 (170 fr.)',
    profilRequis: 'Bac +3',
    deplacements: 'Ponctuels Fr et intern. Anglais B2',
    autreInfo: '',
    refAnnonce: 'AKTID-REF',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '38 à 48 k€',
    experienceRequise: '> 3 ans',
    contact: 'Jordan L.',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Offre Aktid cohérente avec niveau Bac+3 + Anglais B2+.',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 7, caoErpStd: 8, managementTerrain: 7, supplyChainAchats: 5, proximiteProfil: 7 },
    matchingSkills: ['Référent CAO/technique 17 ans', 'Anglais B2+ international & SAV'],
    matchedSituationIds: ['sit-3', 'sit-7'],
    gaps: ['Salaire affiché (38–48 k€) en bas de fourchette'],
    pitchConseille: 'Référent technique capable de traiter BE, SAV et standardisation.',
    source: 'excel_initial',
  },
  {
    id: 'job-aktid-3',
    excelOrder: 3,
    scoreSur10: 5.0,
    compatibilitePct: 20,
    dateAjout: '2026-10-02',
    entreprise: 'Aktid',
    adresse: "Route de l'Épine - Chambéry",
    descriptionRapide: 'Centre de tri déchets',
    distanceTemps: '25 km / 30 min',
    poste: 'Chargé de Mise en Service Industrielle Fr.',
    descriptionPoste: 'Mise en service sur sites clients France.',
    tailleEntreprise: '250 (170 fr.)',
    profilRequis: 'Bac+2/3',
    deplacements: 'Voiture de fonction',
    autreInfo: '',
    refAnnonce: 'AKTID-MES',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '39 à 45 k€',
    experienceRequise: '> 3 ans',
    contact: 'Jordan L.',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Beaucoup de déplacements France.',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 5, caoErpStd: 5, managementTerrain: 6, supplyChainAchats: 4, proximiteProfil: 5 },
    matchingSkills: ['SAV terrain autonome (Pologne), diagnostic mécanique'],
    matchedSituationIds: ['sit-3'],
    gaps: ['Déplacements France fréquents'],
    pitchConseille: 'Expérience terrain & résolution 8D sur site client.',
    source: 'excel_initial',
  },
  {
    id: 'job-mnd',
    excelOrder: 5,
    scoreSur10: 6.0,
    compatibilitePct: 40,
    dateAjout: '2026-10-05',
    entreprise: 'MND',
    adresse: 'Ste-Hélène-du-Lac (73)',
    descriptionRapide: 'Transport par câble & enneigement',
    distanceTemps: '50 km / 45 min',
    poste: 'Chef de Projet Sénior',
    descriptionPoste: 'Pilotage grands projets équipements montagne / câble.',
    tailleEntreprise: '300',
    profilRequis: 'Bac+5',
    deplacements: 'Occasionnels',
    autreInfo: '',
    refAnnonce: 'MND-CPS',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '60 à 90 k€',
    experienceRequise: '> 15 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '40% dans Excel initial (distance 45 min + Bac+5).',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 6.5, caoErpStd: 6, managementTerrain: 7, supplyChainAchats: 6, proximiteProfil: 5 },
    matchingSkills: ['17 ans expérience industrielle & projets complexes multi-pays'],
    matchedSituationIds: ['sit-1', 'sit-4'],
    gaps: ['Trajet 50 km / 45 min + exigence Bac+5 / secteur câble'],
    pitchConseille: 'Expérience >15 ans et gestion projets à fort enjeu délai.',
    source: 'excel_initial',
  },
  {
    id: 'job-cts',
    excelOrder: 7,
    scoreSur10: 5.5,
    compatibilitePct: 30,
    dateAjout: '2026-10-06',
    entreprise: 'CTS',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Ingénierie, études techniques',
    distanceTemps: '35 km / 40 min',
    poste: "Chargé d'affaires achats - Bancs d'essai",
    descriptionPoste: "Achats & affaires techniques autour de bancs d'essai.",
    tailleEntreprise: 'PME',
    profilRequis: 'Bac+5',
    deplacements: 'Ponctuels',
    autreInfo: '',
    refAnnonce: 'CTS-BANCS',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: 'À négocier',
    experienceRequise: '> 2 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '30% dans Excel.',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 5.5, caoErpStd: 6, managementTerrain: 5, supplyChainAchats: 7, proximiteProfil: 5 },
    matchingSkills: ['Responsable banc essai moteur Rectimo + conception banc thermique 135 essais'],
    matchedSituationIds: ['sit-6', 'sit-2'],
    gaps: ['Double profil achats + bancs'],
    pitchConseille: 'Rare combinaison : 9 ans banc essai moteur + 2,4 M€ achats.',
    source: 'excel_initial',
  },
  {
    id: 'job-kali',
    excelOrder: 8,
    scoreSur10: 7.0,
    compatibilitePct: 60,
    dateAjout: '2026-10-06',
    entreprise: 'Kali (ClydeUnion Pumps)',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Conseil affaires & gestion / Pompes industrielles',
    distanceTemps: '35 km / 40 min',
    poste: 'Ingénieur Méthodes Industrialisation',
    descriptionPoste: 'Méthodes usinage / montage sur pompes haute pression.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Site Annecy',
    autreInfo: '',
    refAnnonce: 'KALI-CLYDE',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '> 45 k€',
    experienceRequise: '> 3 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '60% dans Excel initial (note : Celeros/ClydeUnion indiqué poste pourvu sur une autre annonce).',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 8, caoErpStd: 7.5, managementTerrain: 7, supplyChainAchats: 6, proximiteProfil: 6.5 },
    matchingSkills: ['Méthodes usinage/tournage NTJ + haute pression 1000 bar', 'Nomenclatures & gammes ERP'],
    matchedSituationIds: ['sit-5', 'sit-7'],
    gaps: ['Vérifier si poste identique à Celeros pourvu'],
    pitchConseille: 'Maîtrise mécanique haute pression, étanchéité et usinage.',
    source: 'excel_initial',
  },
  {
    id: 'job-antaes-process',
    excelOrder: 9,
    scoreSur10: 6.5,
    compatibilitePct: 50,
    dateAjout: '2026-10-06',
    entreprise: 'Antaes',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Conseil ingénierie',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de Projet Indus. Process Investissement',
    descriptionPoste: 'Investissements machines, capex, lignes industrielles.',
    tailleEntreprise: 'Cabinet conseil',
    profilRequis: 'Ingénieur',
    deplacements: 'Clients',
    autreInfo: '',
    refAnnonce: 'ANTAES-INV',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '70 à 90 k€',
    experienceRequise: '> 7 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '50% dans Excel.',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 7, caoErpStd: 6, managementTerrain: 7, supplyChainAchats: 6.5, proximiteProfil: 6 },
    matchingSkills: ['Ouverture atelier Italie 2025, ROI outillage, projets multi-pays'],
    matchedSituationIds: ['sit-4', 'sit-1'],
    gaps: ['Expérience capex lourd / pharma-horlogerie souvent attendue à 70-90 k€'],
    pitchConseille: 'Chiffrage ROI concret et conduite de projets d’implantation.',
    source: 'excel_initial',
  },
  {
    id: 'job-mecalac-sup',
    excelOrder: 10,
    scoreSur10: 7.5,
    compatibilitePct: 82,
    dateAjout: '2026-10-08',
    entreprise: 'Mecalac',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Engins de chantier compacts',
    distanceTemps: '35 km / 40 min',
    poste: 'Superviseur de production',
    descriptionPoste: 'Supervision ligne montage / production engins.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Bac+2 à +5',
    deplacements: 'Site Annecy',
    autreInfo: '82% dans Excel',
    refAnnonce: 'MECALAC-SUP',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '45 - 55 k€',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '82% dans Excel initial (poste #3 du 1er classement).',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 7.5, caoErpStd: 7, managementTerrain: 9, supplyChainAchats: 7, proximiteProfil: 7.5 },
    matchingSkills: ['Encadrement monteurs, sécurité/ergonomie, KPIs cadence OTD'],
    matchedSituationIds: ['sit-4', 'sit-8'],
    gaps: ['Horaires équipe / cadence grande série assemblage engins'],
    pitchConseille: 'Proximité terrain avec les monteurs et gestion A3/5S.',
    source: 'excel_initial',
  },
  {
    id: 'job-pfeiffer',
    excelOrder: 18,
    scoreSur10: 6.5,
    compatibilitePct: 65,
    dateAjout: '2026-10-13',
    entreprise: 'Pfeiffer Vacuum',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Pompes à vide & instrumentation',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de produit',
    descriptionPoste: 'Gestion de gamme produit technique, roadmap, support commercial/usine.',
    tailleEntreprise: 'Grand groupe',
    profilRequis: 'Ingénieur / Expérience produit',
    deplacements: 'Internationaux ponctuels',
    autreInfo: '65% dans Excel',
    refAnnonce: 'PFEIFFER-CP',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '50 - 60 k€',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '65% dans Excel.',
    statut: 'Pas intéressé',
    breakdown: { methodesIndus: 6.5, caoErpStd: 7, managementTerrain: 6, supplyChainAchats: 6, proximiteProfil: 7 },
    matchingSkills: ['Chef de projets produit 2019–2021 + Responsable produit 2024–2026', 'Salon K2025, Anglais B2+'],
    matchedSituationIds: ['sit-1', 'sit-8'],
    gaps: ['Technologie vide / semi-conducteurs vs canaux chauds'],
    pitchConseille: 'Capacité à baisser le coût d’une gamme tout en pilotant l’interface BE–Commerce.',
    source: 'excel_initial',
  },

  // --- POSTES CLOS / NEGATIFS / HORS SUJET (conservés pour historique Excel) ---
  {
    id: 'job-mecalac-ac',
    excelOrder: 11,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-08',
    entreprise: 'Mecalac',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Engins de chantier',
    distanceTemps: '35 km / 40 min',
    poste: 'Ingénieur Méthodes et Amélioration continue',
    descriptionPoste: 'Méthodes et Lean atelier.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Ingénieur',
    deplacements: '',
    autreInfo: '',
    refAnnonce: 'MECALAC-AC',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '2026-10-18',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-10-29',
    prochaineEtapeLabel: 'Réponse reçue',
    notes: 'NÉGATIF (retour du 29/10/2026).',
    statut: 'NÉGATIF',
    breakdown: { methodesIndus: 8, caoErpStd: 7, managementTerrain: 8, supplyChainAchats: 6, proximiteProfil: 7 },
    matchingSkills: ['Amélioration continue A3/5S/Value Analysis'],
    matchedSituationIds: ['sit-8', 'sit-5'],
    gaps: ['Candidature clôturée négativement'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-ge-gamme',
    excelOrder: 15,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-12',
    entreprise: 'GE',
    adresse: 'Aix-les-Bains (73)',
    descriptionRapide: 'Distribution énergie',
    distanceTemps: '11 km / 20 min',
    poste: 'Responsable technique gestion de gamme',
    descriptionPoste:
      'Garantir durablement la performance, la fiabilité, la compétitivité et la robustesse.',
    tailleEntreprise: '900',
    profilRequis: 'Ingénieur',
    deplacements: '',
    autreInfo: '',
    refAnnonce: 'réf. R5045867',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '',
    contact: 'RH GE',
    dateEnvoi: '2026-10-15',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-10-29',
    prochaineEtapeLabel: 'Poste pourvu',
    notes: 'NÉGATIF · poste pourvu le 29/10/2026.',
    statut: 'Poste pourvu',
    breakdown: { methodesIndus: 8, caoErpStd: 8, managementTerrain: 7, supplyChainAchats: 7, proximiteProfil: 8 },
    matchingSkills: ['Gestion de gamme, standardisation et fiabilité'],
    matchedSituationIds: ['sit-1', 'sit-7'],
    gaps: ['Poste pourvu'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-celeros',
    excelOrder: 17,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-13',
    entreprise: 'Celeros',
    adresse: 'Annecy (74)',
    descriptionRapide: 'ClydeUnion Pumps',
    distanceTemps: '35 km / 40 min',
    poste: 'Méthodes / Projets pompes',
    descriptionPoste: '',
    tailleEntreprise: 'ETI',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-11-12',
    prochaineEtapeLabel: 'Clos',
    notes: 'Poste pourvu le 12/11/2026.',
    statut: 'Poste pourvu',
    breakdown: { methodesIndus: 7, caoErpStd: 7, managementTerrain: 6, supplyChainAchats: 6, proximiteProfil: 6 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Poste pourvu'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-linkaccomp',
    excelOrder: 21,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-20',
    entreprise: 'LIN Kaccomp',
    adresse: 'Rumilly (74)',
    descriptionRapide: '',
    distanceTemps: '20 km / 25 min',
    poste: 'Poste suivi Rumilly',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: '',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-11-12',
    prochaineEtapeLabel: 'Clos',
    notes: 'Poste pourvu le 12/11/2026.',
    statut: 'Poste pourvu',
    breakdown: { methodesIndus: 6, caoErpStd: 6, managementTerrain: 6, supplyChainAchats: 5, proximiteProfil: 6 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Poste pourvu'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-elis',
    excelOrder: 12,
    scoreSur10: 1.0,
    compatibilitePct: 10,
    dateAjout: '2026-10-04',
    entreprise: 'Elis',
    adresse: 'Savoie',
    descriptionRapide: 'Blanchisserie / location linge',
    distanceTemps: '',
    poste: 'Offre écartée',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: '',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Hors sujet (noté dans Excel).',
    statut: 'Hors sujet',
    breakdown: { methodesIndus: 2, caoErpStd: 0, managementTerrain: 3, supplyChainAchats: 2, proximiteProfil: 1 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Activité hors sujet par rapport au profil ingénieur industriel'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-seab',
    excelOrder: 13,
    scoreSur10: 1.0,
    compatibilitePct: 10,
    dateAjout: '2026-10-04',
    entreprise: 'SEAB',
    adresse: '',
    descriptionRapide: '',
    distanceTemps: '',
    poste: 'Direction / Poste trop élevé',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: '',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Noté "Poste trop haut pour moi" dans Excel.',
    statut: 'Hors sujet',
    breakdown: { methodesIndus: 3, caoErpStd: 2, managementTerrain: 3, supplyChainAchats: 2, proximiteProfil: 1 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Dimensionnement de poste supérieur au périmètre visé'],
    pitchConseille: '',
    source: 'excel_initial',
  },
];

export function exportJobsToCsv(
  jobs: JobApplicationRecord[],
  channelResolver?: (job: JobApplicationRecord) => string
): string {
  const headers = [
    'Score /10',
    'Compatibilite %',
    'Date',
    'Date parution',
    'Rappel standby',
    'Entreprise / Cabinet',
    'Adresse',
    'Description rapide',
    'Distance / Temps',
    'Poste a pourvoir',
    'Description poste',
    'Taille entreprise',
    'Profil',
    'Deplacements',
    'Autre',
    'Ref annonce',
    'Canal / Site',
    'Lien annonce',
    'Contrat',
    'Salaire',
    'Experience',
    'Contact',
    'Date envoi',
    'Date relance',
    'Date entretien',
    'Date remerciement',
    'Prochaine etape',
    'Notes',
    'Statut',
  ];

  const esc = (v: string | number | undefined) => {
    const s = String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = jobs.map((j) =>
    [
      j.scoreSur10.toFixed(1).replace('.', ','),
      `${j.compatibilitePct}%`,
      j.dateAjout,
      j.dateParution || '',
      j.dateRappelStandby || '',
      j.entreprise,
      j.adresse,
      j.descriptionRapide,
      j.distanceTemps,
      j.poste,
      j.descriptionPoste,
      j.tailleEntreprise,
      j.profilRequis,
      j.deplacements,
      j.autreInfo,
      j.refAnnonce,
      channelResolver ? channelResolver(j) : j.canal || '',
      j.lienAnnonce,
      j.contrat,
      j.salaire,
      j.experienceRequise,
      j.contact,
      j.dateEnvoi,
      j.dateRelance,
      j.dateEntretien,
      j.dateRemerciement,
      j.prochaineEtapeDate
        ? `${j.prochaineEtapeDate}${j.prochaineEtapeLabel ? ` (${j.prochaineEtapeLabel})` : ''}`
        : j.prochaineEtapeLabel,
      j.notes,
      j.statut,
    ]
      .map(esc)
      .join(';')
  );

  return `\uFEFF${headers.map(esc).join(';')}\r\n${rows.join('\r\n')}`;
}

function normalizeCsvDate(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const fr = /^(\d{2})[/.-](\d{2})[/.-](\d{4})$/.exec(s);
  if (fr) return `${fr[3]}-${fr[2]}-${fr[1]}`;
  return '';
}

function parseCsvRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normalizeCsvKey(header: string): string {
  return header
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function parseJobsFromCsv(
  csvText: string,
  existingJobs: JobApplicationRecord[]
): {
  mergedJobs: JobApplicationRecord[];
  updatedCount: number;
  addedCount: number;
} {
  const firstLine = csvText.split(/\r?\n/, 1)[0] ?? '';
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0)
      ? ';'
      : ',';
  const rows = parseCsvRows(csvText, delimiter);
  if (rows.length < 2) {
    return { mergedJobs: existingJobs, updatedCount: 0, addedCount: 0 };
  }

  const headerKeys = rows[0].map(normalizeCsvKey);
  const idx = (...candidates: string[]) =>
    headerKeys.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const colEntreprise = idx('entreprise', 'cabinet');
  const colPoste = idx('poste');
  if (colEntreprise === -1 && colPoste === -1) {
    throw new Error('Colonnes Entreprise / Poste introuvables dans ce CSV.');
  }

  const colScore = idx('score');
  const colPct = idx('compatibilite');
  const colDate = headerKeys.findIndex((h) => h === 'date' || h === 'date ajout');
  const colParution = idx('date parution', 'publiee le', 'date publication');
  const colStandby = idx('rappel standby', 'standby');
  const colAdresse = idx('adresse', 'lieu');
  const colDescRapide = idx('description rapide');
  const colDist = idx('distance');
  const colDescPoste = idx('description poste');
  const colTaille = idx('taille entreprise');
  const colProfil = idx('profil');
  const colDepl = idx('deplacements');
  const colAutre = idx('autre');
  const colRef = idx('ref annonce');
  const colLien = idx('lien annonce', 'url');
  const colContrat = idx('contrat');
  const colSalaire = idx('salaire');
  const colExp = idx('experience');
  const colContact = idx('contact');
  const colEnvoi = idx('date envoi', 'envoi le');
  const colRelance = idx('date relance', 'relance');
  const colEntretien = idx('date entretien', 'entretien');
  const colMerci = idx('date remerciement', 'remerciement');
  const colEtape = idx('prochaine etape');
  const colNotes = idx('notes');
  const colStatut = idx('statut');

  const working = [...existingJobs];
  let updatedCount = 0;
  let addedCount = 0;
  let maxOrder = working.reduce((m, j) => (j.excelOrder > m ? j.excelOrder : m), 0);

  const getVal = (r: string[], col: number) => (col >= 0 ? (r[col] ?? '').trim() : '');
  const normCmp = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

  for (const r of rows.slice(1)) {
    const entreprise = getVal(r, colEntreprise);
    const poste = getVal(r, colPoste);
    if (!entreprise && !poste) continue;

    const lien = getVal(r, colLien);
    const ref = getVal(r, colRef);
    const matchIndex = working.findIndex((j) => {
      if (lien && j.lienAnnonce && normCmp(j.lienAnnonce) === normCmp(lien)) return true;
      if (ref && j.refAnnonce && normCmp(j.refAnnonce) === normCmp(ref)) return true;
      return (
        normCmp(j.entreprise) === normCmp(entreprise) &&
        normCmp(j.poste) === normCmp(poste)
      );
    });

    const rawScore = Number(getVal(r, colScore).replace(',', '.'));
    const rawPct = Number(getVal(r, colPct).replace('%', '').trim());
    const dateAjout = normalizeCsvDate(getVal(r, colDate));
    const dateParution = normalizeCsvDate(getVal(r, colParution));
    const dateRappelStandby = normalizeCsvDate(getVal(r, colStandby));
    const dateEnvoi = normalizeCsvDate(getVal(r, colEnvoi));
    const dateRelance = normalizeCsvDate(getVal(r, colRelance));
    const dateEntretien = normalizeCsvDate(getVal(r, colEntretien));
    const dateRemerciement = normalizeCsvDate(getVal(r, colMerci));
    const rawEtape = getVal(r, colEtape);
    const etapeMatch = /^(\d{4}-\d{2}-\d{2})(?:\s*\((.+)\))?$/.exec(rawEtape);
    const rawStatut = getVal(r, colStatut);
    const matchedStatus = JOB_STATUS_OPTIONS.find(
      (opt) => opt.toLowerCase() === rawStatut.toLowerCase()
    );

    if (matchIndex >= 0) {
      const prev = working[matchIndex];
      working[matchIndex] = {
        ...prev,
        scoreSur10: Number.isFinite(rawScore) && rawScore > 0 ? rawScore : prev.scoreSur10,
        compatibilitePct:
          Number.isFinite(rawPct) && rawPct > 0 ? rawPct : prev.compatibilitePct,
        dateAjout: dateAjout || prev.dateAjout,
        dateParution: dateParution || prev.dateParution || '',
        dateRappelStandby: dateRappelStandby || prev.dateRappelStandby || '',
        adresse: getVal(r, colAdresse) || prev.adresse,
        descriptionRapide: getVal(r, colDescRapide) || prev.descriptionRapide,
        distanceTemps: getVal(r, colDist) || prev.distanceTemps,
        descriptionPoste: getVal(r, colDescPoste) || prev.descriptionPoste,
        tailleEntreprise: getVal(r, colTaille) || prev.tailleEntreprise,
        profilRequis: getVal(r, colProfil) || prev.profilRequis,
        deplacements: getVal(r, colDepl) || prev.deplacements,
        autreInfo: getVal(r, colAutre) || prev.autreInfo,
        refAnnonce: ref || prev.refAnnonce,
        lienAnnonce: lien || prev.lienAnnonce,
        contrat: getVal(r, colContrat) || prev.contrat,
        salaire: getVal(r, colSalaire) || prev.salaire,
        experienceRequise: getVal(r, colExp) || prev.experienceRequise,
        contact: getVal(r, colContact) || prev.contact,
        dateEnvoi: dateEnvoi || prev.dateEnvoi,
        dateRelance: dateRelance || prev.dateRelance,
        dateEntretien: dateEntretien || prev.dateEntretien,
        dateRemerciement: dateRemerciement || prev.dateRemerciement,
        prochaineEtapeDate: etapeMatch?.[1] || prev.prochaineEtapeDate,
        prochaineEtapeLabel: etapeMatch?.[2] || prev.prochaineEtapeLabel,
        notes: getVal(r, colNotes) || prev.notes,
        statut: matchedStatus || prev.statut,
      };
      updatedCount++;
    } else {
      maxOrder += 1;
      const score = Number.isFinite(rawScore) && rawScore > 0 ? rawScore : 7;
      const pct = Number.isFinite(rawPct) && rawPct > 0 ? rawPct : Math.round(score * 10);
      working.unshift({
        id: `job-csv-${Date.now()}-${addedCount}`,
        excelOrder: maxOrder,
        scoreSur10: score,
        compatibilitePct: pct,
        dateAjout: dateAjout || new Date().toISOString().slice(0, 10),
        dateParution: dateParution || '',
        dateRappelStandby: dateRappelStandby || '',
        entreprise: entreprise || 'Entreprise',
        adresse: getVal(r, colAdresse),
        descriptionRapide: getVal(r, colDescRapide),
        distanceTemps: getVal(r, colDist),
        poste: poste || 'Poste',
        descriptionPoste: getVal(r, colDescPoste),
        tailleEntreprise: getVal(r, colTaille),
        profilRequis: getVal(r, colProfil),
        deplacements: getVal(r, colDepl),
        autreInfo: getVal(r, colAutre),
        refAnnonce: ref,
        lienAnnonce: lien,
        contrat: getVal(r, colContrat) || 'CDI',
        salaire: getVal(r, colSalaire),
        experienceRequise: getVal(r, colExp),
        contact: getVal(r, colContact),
        dateEnvoi,
        dateRelance,
        dateEntretien,
        dateRemerciement,
        prochaineEtapeDate: etapeMatch?.[1] || '',
        prochaineEtapeLabel: etapeMatch?.[2] || (!etapeMatch ? rawEtape : ''),
        notes: getVal(r, colNotes),
        statut: matchedStatus || (dateEnvoi ? 'Envoyée' : 'À analyser'),
        breakdown: {
          methodesIndus: score,
          caoErpStd: score,
          managementTerrain: score,
          supplyChainAchats: score,
          proximiteProfil: score,
        },
        matchingSkills: [],
        matchedSituationIds: [],
        gaps: [],
        pitchConseille: '',
        source: 'excel_initial',
      });
      addedCount++;
    }
  }

  return {
    mergedJobs: normalizeJobRelanceDates(working),
    updatedCount,
    addedCount,
  };
}

export const INITIAL_TARGET_COMPANIES: TargetCompanyWatch[] = [
  {
    id: 'comp-veolia',
    name: 'Veolia',
    sector: 'Eau, Énergie, Déchets & Services Industriels',
    locations: 'Bureaux & sites partout (Chambéry, Aix-les-Bains, Annecy, Rhône-Alpes & France)',
    careerUrl: 'https://recrutement.veolia.fr',
    lastCheckedDate: '',
    checkFrequencyDays: 14,
    whyGoodFit:
      'Grand groupe multi-sites très implanté localement : postes Responsable Exploitation / Maintenance, Chef de Projet Travaux / Industrialisation, Méthodes & Achats Techniques.',
    notes: 'Filtrer sur Savoie (73) / Haute-Savoie (74) ou mobilité Rhône-Alpes.',
    favorite: true,
  },
  {
    id: 'comp-ge-vernova',
    name: 'GE Vernova (Grid Solutions)',
    sector: 'Énergie & Équipements Haute Tension',
    locations: 'Aix-les-Bains (73) — à 15 min de La Biolle',
    careerUrl: 'https://careers.gevernova.com',
    lastCheckedDate: '',
    checkFrequencyDays: 14,
    whyGoodFit:
      'Proximité immédiate, environnement international (Anglais B2+), postes Méthodes, Industrialisation, Supply Chain & Qualité.',
    notes: 'Rechercher "Aix-les-Bains" sur le portail carrières.',
    favorite: true,
  },
  {
    id: 'comp-ntn-europe',
    name: 'NTN Europe',
    sector: 'Mécanique de précision, Roulements & Industrie',
    locations: 'Annecy, Argonay, Seynod (74) · Chambéry',
    careerUrl: 'https://careers.ntn-europe.com',
    lastCheckedDate: '',
    checkFrequencyDays: 21,
    whyGoodFit:
      'Gros bassin industriel à 35 min : Méthodes usinage/assemblage, Bureau d’Études, Achats industriels et Amélioration continue.',
    notes: '',
    favorite: true,
  },
  {
    id: 'comp-mecalac',
    name: 'Mecalac',
    sector: 'Engins de chantier compacts',
    locations: 'Annecy-le-Vieux / Cran-Gevrier (74)',
    careerUrl: 'https://www.mecalac.com/fr/carrieres.html',
    lastCheckedDate: '',
    checkFrequencyDays: 21,
    whyGoodFit:
      'Assemblage mécanique, supervision production, méthodes industrielles et chiffrage/ERP.',
    notes: '',
    favorite: false,
  },
  {
    id: 'comp-pfeiffer',
    name: 'Pfeiffer Vacuum',
    sector: 'Pompes à vide & Instrumentation industrielle',
    locations: 'Annecy (74)',
    careerUrl: 'https://www.pfeiffer-vacuum.com/fr/carrieres/',
    lastCheckedDate: '',
    checkFrequencyDays: 30,
    whyGoodFit:
      'Chef de produit technique, Industrialisation mécanique, BE & Supply Chain.',
    notes: '',
    favorite: false,
  },
  {
    id: 'comp-somfy',
    name: 'Somfy',
    sector: 'Équipements mécatroniques & Habitat connecté',
    locations: 'Cluses (74) · Sites Haute-Savoie / Rhône-Alpes',
    careerUrl: 'https://careers.somfygroup.com',
    lastCheckedDate: '',
    checkFrequencyDays: 30,
    whyGoodFit:
      'Forte culture plasturgie, injection, industrialisation produit et coordination fournisseurs Asie/Europe.',
    notes: '',
    favorite: false,
  },
];

export interface CompanyWatchStatus {
  state: 'never' | 'due' | 'fresh';
  daysSince: number | null;
  nextDueDate: string;
  label: string;
}

export function getCompanyWatchStatus(
  company: TargetCompanyWatch,
  todayIso: string
): CompanyWatchStatus {
  if (!company.lastCheckedDate) {
    return {
      state: 'never',
      daysSince: null,
      nextDueDate: todayIso,
      label: 'Jamais vérifié',
    };
  }
  const last = new Date(`${company.lastCheckedDate}T00:00:00`);
  const today = new Date(`${todayIso}T00:00:00`);
  if (Number.isNaN(last.getTime()) || Number.isNaN(today.getTime())) {
    return {
      state: 'never',
      daysSince: null,
      nextDueDate: todayIso,
      label: 'Date à vérifier',
    };
  }
  const diffDays = Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  const freq = Math.max(1, company.checkFrequencyDays || 14);
  const nextDueDate = addDaysIso(company.lastCheckedDate, freq);

  if (diffDays >= freq) {
    return {
      state: 'due',
      daysSince: diffDays,
      nextDueDate,
      label: `À revoir · il y a ${diffDays} j`,
    };
  }
  if (diffDays === 0) {
    return {
      state: 'fresh',
      daysSince: 0,
      nextDueDate,
      label: 'Vérifié aujourd’hui',
    };
  }
  if (diffDays < 0) {
    return {
      state: 'fresh',
      daysSince: diffDays,
      nextDueDate,
      label: `Planifié le ${company.lastCheckedDate}`,
    };
  }
  return {
    state: 'fresh',
    daysSince: diffDays,
    nextDueDate,
    label: `À jour · vu il y a ${diffDays} j`,
  };
}

/**
 * Fusion non-destructive pour récupérer les dates (publiée, envoi, relance),
 * liens, salaires et nouvelles offres du socle v1.4 sans écraser les modifs locales récentes.
 */
export function mergeV14JobBaseline(
  stored: JobApplicationRecord[]
): JobApplicationRecord[] {
  if (!Array.isArray(stored) || stored.length === 0) {
    return stored;
  }

  const baseById = new Map(INITIAL_JOB_OFFERS.map((j) => [j.id, j]));
  const storedIds = new Set(stored.map((j) => j.id));

  const mergedExisting = stored.map((cur) => {
    const base = baseById.get(cur.id);
    if (!base) return cur;

    const next = { ...cur };
    if (!next.dateParution && base.dateParution) {
      next.dateParution = base.dateParution;
    }
    if (!next.lienAnnonce && base.lienAnnonce) {
      next.lienAnnonce = base.lienAnnonce;
    }
    if (!next.salaire && base.salaire) {
      next.salaire = base.salaire;
    }
    if (
      !next.dateEnvoi &&
      (next.statut === 'À postuler' || next.statut === 'À analyser') &&
      (base.dateEnvoi || base.statut === 'Envoyée' || base.statut === 'Standby')
    ) {
      next.dateEnvoi = base.dateEnvoi;
      next.dateRelance = next.dateRelance || base.dateRelance;
      next.dateRappelStandby = next.dateRappelStandby || base.dateRappelStandby;
      next.prochaineEtapeDate = next.prochaineEtapeDate || base.prochaineEtapeDate;
      next.prochaineEtapeLabel = next.prochaineEtapeLabel || base.prochaineEtapeLabel;
      next.statut = base.statut;
    } else if (
      next.statut === 'À analyser' &&
      !next.dateEnvoi &&
      !next.dateRelance &&
      base.statut === 'Pas intéressé'
    ) {
      next.statut = 'Pas intéressé';
    }
    return next;
  });

  const missingFromBase = INITIAL_JOB_OFFERS.filter((j) => !storedIds.has(j.id));
  return normalizeJobRelanceDates([...missingFromBase, ...mergedExisting]);
}


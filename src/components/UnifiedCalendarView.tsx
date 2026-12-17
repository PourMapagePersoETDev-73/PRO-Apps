import { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Laptop,
  LayoutGrid,
  Loader2,
  Pin,
  Plus,
  RefreshCw,
  Square,
  StickyNote,
  Trash2,
  Trees,
  Upload,
} from 'lucide-react';
import {
  CALENDAR_CATEGORY_META,
  generateOfflineDesktopWidgetHta,
  generatePcWidgetLauncherCmd,
  MON_JARDIN_URL,
} from '../data/calendarGardenData';
import {
  addDaysIso,
  clampToRelanceWorkday,
  computeAutoRelanceDate,
  getEffectiveInterviews,
  getRelanceTimeSlot,
  isJobClosedStatus,
  isJobIgnoredStatus,
  isJobRelanceDone,
  isJobStandbyStatus,
} from '../data/jobSearchData';
import type {
  CalendarEventCategory,
  CalendarEventItem,
  JobApplicationRecord,
  PlannerTask,
  QuickMemoNote,
  TargetCompanyWatch,
  TodoNoteItem,
} from '../types/app';

export type UnifiedCalendarTabId = 'calendar' | 'garden' | 'todos' | 'widget';

interface UnifiedCalendarViewProps {
  jobs: JobApplicationRecord[];
  watchedCompanies?: TargetCompanyWatch[];
  plannerTasks: PlannerTask[];
  customEvents: CalendarEventItem[];
  onChangeCustomEvents: (events: CalendarEventItem[]) => void;
  todos: TodoNoteItem[];
  onChangeTodos: (todos: TodoNoteItem[]) => void;
  memos: QuickMemoNote[];
  onChangeMemos: (memos: QuickMemoNote[]) => void;
  onOpenJobTracker: () => void;
  onExportWorkspace?: () => void;
  onImportWorkspace?: (file: File) => void;
  initialTab?: UnifiedCalendarTabId;
  initialWidgetMode?: boolean;
}

const MONTH_NAMES_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

const WEEKDAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toIsoDate(year: number, monthIndex0: number, day: number): string {
  const m = String(monthIndex0 + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseIcsOrJsonEvents(rawText: string): Array<{
  title: string;
  date: string;
  description?: string;
}> {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  // 1. Try JSON
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.events)
        ? parsed.events
        : Array.isArray(parsed.tasks)
        ? parsed.tasks
        : [];
      const results: Array<{ title: string; date: string; description?: string }> = [];
      for (const item of arr) {
        if (!item || typeof item !== 'object') continue;
        const title = item.title || item.titre || item.nom || item.summary;
        const date = item.date || item.dueDate || item.echeance || getTodayIso();
        if (title && typeof date === 'string') {
          results.push({
            title: String(title),
            date: date.slice(0, 10),
            description:
              typeof item.description === 'string'
                ? item.description
                : typeof item.notes === 'string'
                ? item.notes
                : undefined,
          });
        }
      }
      return results;
    } catch {
      return [];
    }
  }

  // 2. Try .ICS VEVENT
  const blocks = trimmed.split(/BEGIN:VEVENT/i).slice(1);
  const events: Array<{ title: string; date: string; description?: string }> = [];
  for (const b of blocks) {
    const summaryMatch = b.match(/SUMMARY[^:]*:([^\r\n]+)/i);
    const dtMatch = b.match(/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/i);
    const descMatch = b.match(/DESCRIPTION[^:]*:([^\r\n]+)/i);
    if (summaryMatch && dtMatch) {
      events.push({
        title: summaryMatch[1].trim(),
        date: `${dtMatch[1]}-${dtMatch[2]}-${dtMatch[3]}`,
        description: descMatch ? descMatch[1].replace(/\\n/g, ' ').trim() : undefined,
      });
    }
  }
  return events;
}

export function UnifiedCalendarView({
  jobs,
  watchedCompanies = [],
  plannerTasks,
  customEvents,
  onChangeCustomEvents,
  todos,
  onChangeTodos,
  memos,
  onChangeMemos,
  onOpenJobTracker,
  onExportWorkspace,
  onImportWorkspace,
  initialTab = 'calendar',
  initialWidgetMode = false,
}: UnifiedCalendarViewProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const workspaceJsonRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<UnifiedCalendarTabId>(initialTab);
  const [compactWidgetMode, setCompactWidgetMode] = useState<boolean>(initialWidgetMode);

  // Calendar navigation (default to today's month or Dec 2026 if today is close)
  const initialDate = useMemo(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, []);
  const [viewYear, setViewYear] = useState<number>(initialDate.year);
  const [viewMonth, setViewMonth] = useState<number>(initialDate.month);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const [enabledCats, setEnabledCats] = useState<Record<CalendarEventCategory, boolean>>({
    emploi: true,
    jardin: true,
    ingenierie: true,
    perso_vae: true,
  });

  // Add new calendar event state
  const [newEvTitle, setNewEvTitle] = useState('');
  const [newEvDate, setNewEvDate] = useState(todayIso);
  const [newEvTime, setNewEvTime] = useState('09:00');
  const [newEvCat, setNewEvCat] = useState<CalendarEventCategory>('jardin');
  const [newEvDesc, setNewEvDesc] = useState('');

  // Garden sync state
  const [isSyncingGarden, setIsSyncingGarden] = useState(false);
  const [gardenSyncMsg, setGardenSyncMsg] = useState<string | null>(null);
  const [gardenSyncOk, setGardenSyncOk] = useState<boolean | null>(null);
  const gardenFileRef = useRef<HTMLInputElement>(null);

  // Quick To-Do state
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoCat, setNewTodoCat] = useState<CalendarEventCategory>('emploi');
  const [newTodoPriority, setNewTodoPriority] = useState<'high' | 'normal' | 'low'>('normal');
  const [newTodoDue, setNewTodoDue] = useState('');

  // Quick Memo state
  const [newMemoTitle, setNewMemoTitle] = useState('');
  const [newMemoContent, setNewMemoContent] = useState('');
  const [newMemoCat, setNewMemoCat] = useState<CalendarEventCategory>('emploi');

  // 1. Live synced events from Job Search + Engineering Planner + Custom/Garden/VAE
  const allEvents = useMemo<CalendarEventItem[]>(() => {
    const merged: CalendarEventItem[] = [...customEvents];

    // Derive Job Search mailing, follow-up, standby & interview dates
    for (const j of jobs) {
      if (isJobClosedStatus(j.statut) || isJobIgnoredStatus(j.statut)) continue;
      if (isJobStandbyStatus(j.statut)) {
        const standbyDate = j.dateRappelStandby || j.prochaineEtapeDate;
        if (standbyDate) {
          merged.push({
            id: `job-standby-${j.id}`,
            title: `Rappel Standby · ${j.entreprise} (${j.poste})`,
            date: standbyDate,
            category: 'emploi',
            done: false,
            linkedJobId: j.id,
            isSystemSynced: true,
            priority: 'normal',
            description: j.notes || 'Offre temporisée (Standby) à réévaluer',
          });
        }
        continue;
      }
      if (j.dateEnvoi) {
        merged.push({
          id: `job-sent-${j.id}`,
          title: `Candidature envoyée · ${j.entreprise} (${j.poste})`,
          date: j.dateEnvoi,
          category: 'emploi',
          done: true,
          linkedJobId: j.id,
          isSystemSynced: true,
          description: `Statut : ${j.statut}`,
        });
      }
      const effectiveInterviews = getEffectiveInterviews(j, todayIso).filter(
        (r) => r.status !== 'Annulé'
      );
      const effectiveRelanceDate = j.dateRelance
        ? j.dateRelance > todayIso
          ? clampToRelanceWorkday(j.dateRelance)
          : j.dateRelance
        : j.dateEnvoi && !j.dateEntretien && effectiveInterviews.length === 0
        ? computeAutoRelanceDate(j.dateEnvoi, 7)
        : '';
      if (effectiveRelanceDate) {
        const slot = getRelanceTimeSlot(effectiveRelanceDate);
        const relanceDone = isJobRelanceDone(j, todayIso);
        merged.push({
          id: `job-rel-${j.id}`,
          title: relanceDone
            ? `Relance effectuée · ${j.entreprise}`
            : `Relance candidature · ${j.entreprise}${!j.dateRelance ? ' (J+7 ouvré)' : ''}`,
          date: effectiveRelanceDate,
          time: slot.time,
          category: 'emploi',
          done: relanceDone,
          linkedJobId: j.id,
          isSystemSynced: true,
          priority: relanceDone ? 'low' : 'high',
          description: `${slot.shortDay}${slot.slotLabel ? ` ${slot.slotLabel}` : ''} · ${j.poste} · Score ${j.scoreSur10}/10${j.dateEnvoi ? ` · Envoyée le ${j.dateEnvoi}` : ''}`,
        });
      }
      for (const r of effectiveInterviews) {
        if (!r.date) continue;
        const locTrimmed = r.locationOrLink.trim();
        const isVisioUrl = /^https?:\/\//i.test(locTrimmed);
        const modeText = r.mode !== 'À confirmer' ? ` · ${r.mode}` : ' · Mode à confirmer';
        const timeText = r.time ? r.time : 'Heure à préciser';
        const locText = locTrimmed
          ? isVisioUrl
            ? 'Lien visio prêt'
            : locTrimmed
          : r.mode === 'Visio'
          ? 'Lien visio à préciser'
          : 'Lieu / lien à préciser';
        const descParts = [
          `${j.poste}`,
          `${timeText} · ${locText}`,
          r.contacts ? `Avec : ${r.contacts}` : '',
          r.notes || '',
        ].filter(Boolean);
        const isRoundDone = r.status === 'Effectué' || r.status === 'Attente retour';
        merged.push({
          id: `job-int-${j.id}-${r.id}`,
          title: `Entretien ${r.round}${effectiveInterviews.length > 1 ? `/${effectiveInterviews.length}` : ''} (${r.mode}) · ${j.entreprise}`,
          date: r.date,
          time: r.time || undefined,
          category: 'emploi',
          done: isRoundDone,
          sourceUrl: isVisioUrl ? locTrimmed : undefined,
          linkedJobId: j.id,
          isSystemSynced: true,
          priority: isRoundDone ? 'low' : 'high',
          description: `${modeText.replace(/^ · /, '')} · ${descParts.join(' · ')}`,
        });
      }
      const isStalePreSendStep =
        Boolean(j.dateEnvoi) &&
        /préparer\s*&\s*envoyer/i.test(j.prochaineEtapeLabel || '');
      const isStalePreInterviewRelance =
        effectiveInterviews.length > 0 &&
        /^(relancer|suivi\s+relance)\b/i.test(j.prochaineEtapeLabel || '');
      if (
        j.prochaineEtapeDate &&
        j.prochaineEtapeDate !== effectiveRelanceDate &&
        !isStalePreSendStep &&
        !isStalePreInterviewRelance
      ) {
        merged.push({
          id: `job-step-${j.id}`,
          title: `${j.prochaineEtapeLabel || 'Action'} · ${j.entreprise}`,
          date: j.prochaineEtapeDate,
          category: 'emploi',
          done: false,
          linkedJobId: j.id,
          isSystemSynced: true,
          priority: 'normal',
          description: j.poste,
        });
      }
    }

    // Derive Engineering Planner tasks
    for (const t of plannerTasks) {
      if (!t.dueDate) continue;
      merged.push({
        id: `eng-task-${t.id}`,
        title: `${t.title}`,
        date: t.dueDate,
        category: 'ingenierie',
        done: t.status === 'done',
        linkedTaskId: t.id,
        isSystemSynced: true,
        priority: t.priority,
        description: `${t.clientOrProject} · ${t.phase}`,
      });
    }

    // Derive Target Company career-page check reminders
    for (const c of watchedCompanies) {
      if (!c.lastCheckedDate || !c.checkFrequencyDays) continue;
      const nextCheck = addDaysIso(c.lastCheckedDate, c.checkFrequencyDays);
      merged.push({
        id: `comp-watch-${c.id}`,
        title: `Veille offres carrières · ${c.name}`,
        date: nextCheck,
        category: 'emploi',
        done: false,
        sourceUrl: c.careerUrl || undefined,
        isSystemSynced: true,
        priority: c.favorite ? 'high' : 'normal',
        description: `Dernière visite : ${c.lastCheckedDate} · ${c.locations || c.sector}`,
      });
    }

    return merged.sort((a, b) => a.date.localeCompare(b.date));
  }, [customEvents, jobs, plannerTasks, watchedCompanies]);

  const filteredEvents = useMemo(
    () => allEvents.filter((ev) => enabledCats[ev.category]),
    [allEvents, enabledCats]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [filteredEvents]);

  const upcomingAlerts = useMemo(() => {
    const horizon = addDaysIso(todayIso, 14);
    return filteredEvents.filter((ev) => !ev.done && ev.date <= horizon);
  }, [filteredEvents, todayIso]);

  const gardenEvents = useMemo(
    () => allEvents.filter((ev) => ev.category === 'jardin'),
    [allEvents]
  );

  // Month grid cells (Monday-first 6 rows or dynamic rows)
  const monthCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, d), dayNum: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, dayNum: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvTitle.trim() || !newEvDate) return;
    const created: CalendarEventItem = {
      id: `ev-${Date.now()}`,
      title: newEvTitle.trim(),
      date: newEvDate,
      time: newEvTime || undefined,
      category: newEvCat,
      done: false,
      description: newEvDesc.trim() || undefined,
      sourceUrl: newEvCat === 'jardin' ? MON_JARDIN_URL : undefined,
      priority: 'normal',
    };
    onChangeCustomEvents([...customEvents, created]);
    setSelectedDate(newEvDate);
    setNewEvTitle('');
    setNewEvDesc('');
  };

  const toggleCustomEventDone = (id: string) => {
    onChangeCustomEvents(
      customEvents.map((ev) => (ev.id === id ? { ...ev, done: !ev.done } : ev))
    );
  };

  const deleteCustomEvent = (id: string) => {
    onChangeCustomEvents(customEvents.filter((ev) => ev.id !== id));
  };

  const handleSyncGarden = async () => {
    setIsSyncingGarden(true);
    setGardenSyncMsg(null);
    setGardenSyncOk(null);
    try {
      const res = await fetch('/api/calendar/sync-garden');
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setGardenSyncOk(false);
        setGardenSyncMsg(
          data.message || `Synchronisation impossible (HTTP ${res.status}).`
        );
        return;
      }

      const incoming: Array<{ title: string; date?: string; description?: string }> =
        Array.isArray(data.discoveredEvents) ? data.discoveredEvents : [];

      if (incoming.length > 0) {
        const existingKeys = new Set(
          customEvents.map((e) => `${e.date}::${e.title.toLowerCase()}`)
        );
        const toAdd: CalendarEventItem[] = [];
        for (const item of incoming) {
          const d = (item.date || todayIso).slice(0, 10);
          const key = `${d}::${item.title.toLowerCase()}`;
          if (!existingKeys.has(key)) {
            toAdd.push({
              id: `gar-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: item.title,
              date: d,
              category: 'jardin',
              done: false,
              description: item.description,
              sourceUrl: MON_JARDIN_URL,
            });
          }
        }
        if (toAdd.length > 0) {
          onChangeCustomEvents([...customEvents, ...toAdd]);
        }
      }
      setGardenSyncOk(true);
      setGardenSyncMsg(data.message);
    } catch {
      setGardenSyncOk(false);
      setGardenSyncMsg(
        'Serveur local non joignable pour la synchronisation distante. Vous pouvez importer un JSON/ICS manuellement.'
      );
    } finally {
      setIsSyncingGarden(false);
    }
  };

  const handleImportGardenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseIcsOrJsonEvents(text);
      if (parsed.length === 0) {
        setGardenSyncOk(false);
        setGardenSyncMsg('Aucun événement reconnu dans ce fichier JSON ou ICS.');
        return;
      }
      const existingKeys = new Set(
        customEvents.map((ev) => `${ev.date}::${ev.title.toLowerCase()}`)
      );
      const added: CalendarEventItem[] = [];
      for (const p of parsed) {
        const key = `${p.date}::${p.title.toLowerCase()}`;
        if (!existingKeys.has(key)) {
          added.push({
            id: `gar-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: p.title,
            date: p.date,
            category: 'jardin',
            done: false,
            description: p.description,
            sourceUrl: MON_JARDIN_URL,
          });
        }
      }
      onChangeCustomEvents([...customEvents, ...added]);
      setGardenSyncOk(true);
      setGardenSyncMsg(`${added.length} tâche(s) Mon Jardin importée(s) avec succès.`);
    } finally {
      e.target.value = '';
    }
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;
    const item: TodoNoteItem = {
      id: `todo-${Date.now()}`,
      title: newTodoTitle.trim(),
      category: newTodoCat,
      priority: newTodoPriority,
      dueDate: newTodoDue || undefined,
      done: false,
      createdAt: new Date().toISOString(),
    };
    onChangeTodos([item, ...todos]);
    setNewTodoTitle('');
    setNewTodoDue('');
  };

  const handlePromoteTodoToCalendar = (todo: TodoNoteItem) => {
    const targetDate = todo.dueDate || selectedDate || todayIso;
    const ev: CalendarEventItem = {
      id: `ev-todo-${Date.now()}`,
      title: todo.title,
      date: targetDate,
      category: todo.category,
      done: todo.done,
      description: todo.notes || 'Planifié depuis la To-Do List',
      priority: todo.priority,
    };
    onChangeCustomEvents([...customEvents, ev]);
    setSelectedDate(targetDate);
    setActiveTab('calendar');
  };

  const handleAddMemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoTitle.trim() && !newMemoContent.trim()) return;
    const memo: QuickMemoNote = {
      id: `memo-${Date.now()}`,
      title: newMemoTitle.trim() || 'Mémo rapide',
      content: newMemoContent.trim(),
      category: newMemoCat,
      pinned: true,
      updatedAt: new Date().toISOString(),
    };
    onChangeMemos([memo, ...memos]);
    setNewMemoTitle('');
    setNewMemoContent('');
  };

  const handleDownloadWidgetCmd = () => {
    const widgetUrl = `${window.location.origin}${window.location.pathname}?app=unified-calendar&standalone=1&widget=1`;
    const cmd = generatePcWidgetLauncherCmd(widgetUrl);
    const blob = new Blob([cmd], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Widget_Planning_Alberto.cmd';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadOfflineHta = () => {
    const hta = generateOfflineDesktopWidgetHta({
      events: allEvents,
      todos,
      memos,
    });
    const blob = new Blob([hta], { type: 'application/hta;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Widget_Notes_ToDo_Bureau.hta';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportIcs = () => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Alberto Ottaviani//Planning Unifie//FR',
    ];
    for (const ev of allEvents) {
      const ymd = ev.date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ev.id}@alberto-planning`);
      lines.push(`DTSTART;VALUE=DATE:${ymd}`);
      lines.push(`SUMMARY:${ev.title.replace(/\r?\n/g, ' ')}`);
      if (ev.description) {
        lines.push(`DESCRIPTION:${ev.description.replace(/\r?\n/g, ' ')}`);
      }
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planning-unifie-alberto-${todayIso}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // COMPACT PC WIDGET MODE
  if (compactWidgetMode) {
    const openTodos = todos.filter((t) => !t.done);
    return (
      <div className="max-w-md mx-auto my-4 bg-[#0B192C] text-slate-100 border border-slate-700 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
              Widget Bureau · {todayIso}
            </p>
            <h1 className="text-sm font-extrabold text-white">
              Planning, Jardin & To-Do · Alberto
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setCompactWidgetMode(false)}
            className="px-2.5 py-1 text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg cursor-pointer"
          >
            Vue complète
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Mini Visual Calendar (Live-synced) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mois précédent"
                className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-extrabold text-white">
                {MONTH_NAMES_FR[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Mois suivant"
                className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-500">
              {WEEKDAYS_FR.map((w) => (
                <div key={`w-${w}`}>{w[0]}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell, idx) => {
                if (!cell.iso || !cell.dayNum) {
                  return <div key={`wm-empty-${idx}`} className="h-7" />;
                }
                const dayEvs = eventsByDate.get(cell.iso) ?? [];
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === todayIso;
                return (
                  <button
                    key={`wm-${cell.iso}`}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso!)}
                    className={`h-7 rounded flex flex-col items-center justify-center text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-600 text-white'
                        : isToday
                        ? 'bg-slate-800 text-sky-300 border border-sky-500/60'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="leading-none">{cell.dayNum}</span>
                    {dayEvs.length > 0 && (
                      <span className="flex gap-0.5 mt-0.5">
                        {dayEvs.slice(0, 3).map((ev) => (
                          <span
                            key={`dot-${ev.id}`}
                            className="w-1 h-1 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? '#FFFFFF'
                                : CALENDAR_CATEGORY_META[ev.category].colorHex,
                            }}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected day items inside mini widget */}
            <div className="pt-2 border-t border-slate-800 space-y-1">
              <p className="text-[10px] font-mono font-bold text-sky-400">
                {selectedDate} · {selectedDayEvents.length} événement(s)
              </p>
              {selectedDayEvents.slice(0, 3).map((ev) => (
                <p key={`wd-${ev.id}`} className="text-[11px] text-slate-200 truncate">
                  • {ev.title}
                </p>
              ))}
              {selectedDayEvents.length === 0 && (
                <p className="text-[11px] text-slate-500">Rien de planifié ce jour.</p>
              )}
            </div>
          </div>

          {/* Urgent & Upcoming */}
          <div className="space-y-2">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              Alertes & Prochains jours ({upcomingAlerts.length})
            </h2>
            <div className="space-y-1.5">
              {upcomingAlerts.slice(0, 6).map((ev) => {
                const meta = CALENDAR_CATEGORY_META[ev.category];
                return (
                  <div
                    key={ev.id}
                    className="px-3 py-2 bg-slate-900/80 border border-slate-800 rounded-lg flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white leading-snug truncate">
                        {ev.title}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        {ev.date} · {meta.label}
                      </p>
                    </div>
                    {ev.date <= todayIso && (
                      <span className="text-[10px] font-bold text-amber-400 shrink-0">
                        Échu
                      </span>
                    )}
                  </div>
                );
              })}
              {upcomingAlerts.length === 0 && (
                <p className="text-xs text-slate-400">Aucune échéance urgente sur 14 jours.</p>
              )}
            </div>
          </div>

          {/* Quick To-Do */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              To-Do rapide ({openTodos.length})
            </h2>
            <form onSubmit={handleAddTodo} className="flex gap-1.5">
              <input
                type="text"
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                placeholder="Ajouter une tâche..."
                className="flex-1 px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <div className="space-y-1.5">
              {openTodos.slice(0, 6).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    onChangeTodos(
                      todos.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                    )
                  }
                  className="w-full px-2.5 py-1.5 bg-slate-900/70 hover:bg-slate-800 border border-slate-800 rounded-lg text-left flex items-start gap-2 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 text-sky-400 mt-0.5 shrink-0" />
                  <span className="text-xs text-slate-100 leading-snug">{t.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Pinned Memos */}
          {memos.filter((m) => m.pinned).length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Mémos épinglés
              </h2>
              {memos
                .filter((m) => m.pinned)
                .slice(0, 2)
                .map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg space-y-1"
                  >
                    <p className="text-xs font-bold text-sky-300">{m.title}</p>
                    <p className="text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {m.content}
                    </p>
                  </div>
                ))}
            </div>
          )}

          {/* Quick links */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800 text-[11px]">
            <a
              href={MON_JARDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-900/50 border border-emerald-700 text-emerald-300 rounded-lg font-bold"
            >
              <Trees className="w-3.5 h-3.5" />
              Mon Jardin
            </a>
            <button
              type="button"
              onClick={onOpenJobTracker}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 border border-slate-700 text-sky-300 rounded-lg font-bold cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Candidatures
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Band */}
      <section className="bg-[#0B192C] text-white rounded-xl border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400">
              Hub Agenda Personnel · La Biolle (73410)
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Planning Unifié, Mon Jardin (Taille Arbres) & To-Do / Widget PC
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Synchronisé en temps réel avec vos candidatures & relances emploi, le calendrier
              arboricole Mon Jardin, vos études d’ingénierie, vos notes rapides et un lanceur Widget
              Bureau Windows.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompactWidgetMode(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
            >
              <Laptop className="w-3.5 h-3.5" />
              Mode Widget PC
            </button>
            <button
              type="button"
              onClick={handleExportIcs}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Export .ICS
            </button>
            {onExportWorkspace && (
              <button
                type="button"
                onClick={onExportWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-300" />
                Sauvegarde JSON
              </button>
            )}
            {onImportWorkspace && (
              <>
                <button
                  type="button"
                  onClick={() => workspaceJsonRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-300" />
                  Importer JSON
                </button>
                <input
                  ref={workspaceJsonRef}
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
              onClick={onOpenJobTracker}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-sky-400" />
              Suivi Candidatures
            </button>
          </div>
        </div>

        {/* Source Filters */}
        <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-slate-800">
          <span className="text-[11px] font-bold text-slate-400 mr-1">Sources actives :</span>
          {(Object.keys(CALENDAR_CATEGORY_META) as CalendarEventCategory[]).map((cat) => {
            const meta = CALENDAR_CATEGORY_META[cat];
            const active = enabledCats[cat];
            const count = allEvents.filter((e) => e.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  setEnabledCats((prev) => ({ ...prev, [cat]: !prev[cat] }))
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white border-slate-600'
                    : 'bg-slate-900/50 text-slate-500 border-slate-800'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? meta.colorHex : '#475569' }}
                />
                <span>{meta.label}</span>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tabs Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center gap-1">
        {[
          { id: 'calendar' as const, label: 'Calendrier Unifié & Agenda', icon: CalendarIcon },
          { id: 'garden' as const, label: 'Mon Jardin · Taille Arbres', icon: Trees },
          {
            id: 'todos' as const,
            label: `To-Do List & Mémos (${todos.filter((t) => !t.done).length})`,
            icon: CheckSquare,
          },
          { id: 'widget' as const, label: 'Widgets Bureau Windows', icon: LayoutGrid },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                active ? 'bg-[#0B192C] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CALENDRIER UNIFIE */}
      {activeTab === 'calendar' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Month Grid */}
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-extrabold text-slate-950 min-w-[150px] text-center">
                  {MONTH_NAMES_FR[viewMonth]} {viewYear}
                </h2>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-100 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDate(todayIso);
                }}
                className="px-2.5 py-1.5 text-xs font-bold border border-slate-200 rounded-lg bg-white hover:bg-slate-100 cursor-pointer"
              >
                Aujourd’hui
              </button>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 text-center">
              {WEEKDAYS_FR.map((w) => (
                <div key={w} className="py-2">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
              {monthCells.map((cell, idx) => {
                if (!cell.iso || !cell.dayNum) {
                  return <div key={`empty-${idx}`} className="min-h-[96px] bg-slate-50/40" />;
                }
                const dayEvents = eventsByDate.get(cell.iso) ?? [];
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === todayIso;
                return (
                  <div
                    key={cell.iso}
                    onClick={() => {
                      setSelectedDate(cell.iso!);
                      setNewEvDate(cell.iso!);
                    }}
                    className={`min-h-[96px] p-1.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-sky-50/80 ring-2 ring-inset ring-sky-500'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs font-extrabold tabular-nums px-1.5 py-0.5 rounded ${
                          isToday
                            ? 'bg-[#0B192C] text-white'
                            : 'text-slate-700'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const meta = CALENDAR_CATEGORY_META[ev.category];
                        return (
                          <div
                            key={ev.id}
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded border truncate ${
                              ev.done ? 'opacity-50 line-through' : ''
                            } ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                            title={ev.title}
                          >
                            {ev.title}
                          </div>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <div className="text-[10px] font-bold text-slate-500 px-1">
                          +{dayEvents.length - 3} autre(s)
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Day Detail + Add Event + Quick To-Do */}
          <div className="xl:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div>
                  <p className="text-[11px] font-mono font-bold text-sky-700">{selectedDate}</p>
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Événements du jour ({selectedDayEvents.length})
                  </h3>
                </div>
              </div>

              <div className="space-y-2">
                {selectedDayEvents.map((ev) => {
                  const meta = CALENDAR_CATEGORY_META[ev.category];
                  return (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`inline-block px-1.5 py-0.5 text-[10px] font-bold rounded border mb-1 ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                          >
                            {meta.label}
                          </span>
                          <p
                            className={`text-xs font-extrabold text-slate-900 ${
                              ev.done ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {ev.title}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!ev.isSystemSynced ? (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleCustomEventDone(ev.id)}
                                title="Marquer terminé"
                                className="p-1 text-slate-500 hover:text-emerald-600 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteCustomEvent(ev.id)}
                                title="Supprimer"
                                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : ev.linkedJobId ? (
                            <button
                              type="button"
                              onClick={onOpenJobTracker}
                              className="text-[10px] font-bold text-sky-700 hover:underline cursor-pointer"
                            >
                              Ouvrir
                            </button>
                          ) : null}
                        </div>
                      </div>
                      {ev.description && (
                        <p className="text-[11px] text-slate-600">{ev.description}</p>
                      )}
                    </div>
                  );
                })}
                {selectedDayEvents.length === 0 && (
                  <p className="text-xs text-slate-500">Aucun événement prévu à cette date.</p>
                )}
              </div>
            </div>

            {/* Add Custom Event Form */}
            <form
              onSubmit={handleAddEvent}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs"
            >
              <h3 className="text-sm font-extrabold text-slate-950">Ajouter un événement</h3>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Titre *</label>
                <input
                  required
                  type="text"
                  value={newEvTitle}
                  onChange={(e) => setNewEvTitle(e.target.value)}
                  placeholder="Ex: Taille cerisiers, Relance ALPEE..."
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    required
                    type="date"
                    value={newEvDate}
                    onChange={(e) => setNewEvDate(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Catégorie</label>
                  <select
                    value={newEvCat}
                    onChange={(e) => setNewEvCat(e.target.value as CalendarEventCategory)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="jardin">Jardin & Taille Arbres</option>
                    <option value="emploi">Emploi & Relances</option>
                    <option value="perso_vae">Perso & VAE UTT</option>
                    <option value="ingenierie">Études & Ingénierie</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Heure</label>
                  <input
                    type="time"
                    value={newEvTime}
                    onChange={(e) => setNewEvTime(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Note (optionnel)</label>
                  <input
                    type="text"
                    value={newEvDesc}
                    onChange={(e) => setNewEvDesc(e.target.value)}
                    placeholder="Détails..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2 font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
              >
                Ajouter au planning
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: MON JARDIN & TAILLE DES ARBRES */}
      {activeTab === 'garden' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                <Trees className="w-4 h-4 text-emerald-600" />
                Connecteur Mon Jardin (Taille & Verger Savoie)
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connectez directement votre site{' '}
                <span className="font-mono text-emerald-700">
                  pourmapagepersoetdev-73.github.io/mon-jardin/
                </span>{' '}
                et regroupez vos interventions de taille d’arbres avec votre planning emploi.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={MON_JARDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg"
              >
                Ouvrir Mon Jardin <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={handleSyncGarden}
                disabled={isSyncingGarden}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer disabled:opacity-60"
              >
                {isSyncingGarden ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                )}
                Synchroniser Mon Jardin
              </button>
              <button
                type="button"
                onClick={() => gardenFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-lg cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Importer .JSON / .ICS
              </button>
              <input
                ref={gardenFileRef}
                type="file"
                accept=".json,.ics"
                onChange={handleImportGardenFile}
                className="hidden"
              />
            </div>

            {gardenSyncMsg && (
              <div
                className={`p-3 rounded-lg border text-xs font-medium ${
                  gardenSyncOk
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {gardenSyncMsg}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-950">
                Calendrier arboricole & taille ({gardenEvents.length} tâches)
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {gardenEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCustomEventDone(ev.id)}
                      className="mt-0.5 text-emerald-600 cursor-pointer"
                    >
                      {ev.done ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                    <div>
                      <p
                        className={`text-xs font-extrabold ${
                          ev.done ? 'line-through text-slate-400' : 'text-slate-950'
                        }`}
                      >
                        {ev.title}
                      </p>
                      <p className="text-[11px] font-mono text-emerald-700 mt-0.5">
                        {ev.date} {ev.time ? `· ${ev.time}` : ''}
                      </p>
                      {ev.description && (
                        <p className="text-xs text-slate-600 mt-1">{ev.description}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCustomEvent(ev.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TO-DO LIST & NOTES RAPIDES */}
      {activeTab === 'todos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* To-Do List */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-sky-600" />
              To-Do List Multi-Domaines
            </h2>

            <form onSubmit={handleAddTodo} className="space-y-2.5 text-xs">
              <div className="flex gap-2">
                <input
                  required
                  type="text"
                  value={newTodoTitle}
                  onChange={(e) => setNewTodoTitle(e.target.value)}
                  placeholder="Nouvelle tâche à faire..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
                >
                  Ajouter
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={newTodoCat}
                  onChange={(e) => setNewTodoCat(e.target.value as CalendarEventCategory)}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="emploi">Emploi & Relances</option>
                  <option value="jardin">Jardin & Arbres</option>
                  <option value="perso_vae">Perso & VAE UTT</option>
                  <option value="ingenierie">Ingénierie</option>
                </select>
                <select
                  value={newTodoPriority}
                  onChange={(e) =>
                    setNewTodoPriority(e.target.value as 'high' | 'normal' | 'low')
                  }
                  className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="high">Priorité Haute</option>
                  <option value="normal">Priorité Normale</option>
                  <option value="low">Priorité Basse</option>
                </select>
                <input
                  type="date"
                  value={newTodoDue}
                  onChange={(e) => setNewTodoDue(e.target.value)}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </form>

            <div className="divide-y divide-slate-100">
              {todos.map((t) => {
                const meta = CALENDAR_CATEGORY_META[t.category];
                return (
                  <div
                    key={t.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTodos(
                            todos.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                          )
                        }
                        className="mt-0.5 text-sky-600 cursor-pointer shrink-0"
                      >
                        {t.done ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-extrabold ${
                            t.done ? 'line-through text-slate-400' : 'text-slate-950'
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          <span className={`font-bold ${meta.textClass}`}>{meta.label}</span>
                          {t.dueDate ? ` · Échéance ${t.dueDate}` : ''}
                          {t.priority === 'high' ? ' · Prioritaire' : ''}
                        </p>
                        {t.notes && (
                          <p className="text-[11px] text-slate-600 mt-0.5">{t.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePromoteTodoToCalendar(t)}
                        title="Envoyer sur le Calendrier Unifié"
                        className="px-2 py-1 text-[10px] font-bold bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 rounded cursor-pointer"
                      >
                        Planifier
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeTodos(todos.filter((x) => x.id !== t.id))}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Memos */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-amber-600" />
              Notes rapides & Mémos épinglés (Widget PC)
            </h2>

            <form onSubmit={handleAddMemo} className="space-y-2 text-xs">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMemoTitle}
                  onChange={(e) => setNewMemoTitle(e.target.value)}
                  placeholder="Titre du mémo..."
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg"
                />
                <select
                  value={newMemoCat}
                  onChange={(e) => setNewMemoCat(e.target.value as CalendarEventCategory)}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="emploi">Emploi</option>
                  <option value="jardin">Jardin</option>
                  <option value="perso_vae">Perso / VAE</option>
                  <option value="ingenierie">Ingénierie</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={newMemoContent}
                onChange={(e) => setNewMemoContent(e.target.value)}
                placeholder="Contenu de la note (arguments entretien, dimensions, idées)..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-3.5 py-2 font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
              >
                Enregistrer la note
              </button>
            </form>

            <div className="space-y-3">
              {memos.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold text-slate-950">{m.title}</h3>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeMemos(
                            memos.map((x) =>
                              x.id === m.id ? { ...x, pinned: !x.pinned } : x
                            )
                          )
                        }
                        title={m.pinned ? 'Désépingler du widget' : 'Épingler sur widget'}
                        className={`p-1 rounded cursor-pointer ${
                          m.pinned ? 'text-amber-600 bg-amber-50' : 'text-slate-400'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeMemos(memos.filter((x) => x.id !== m.id))}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {m.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: WIDGETS BUREAU WINDOWS / PC */}
      {activeTab === 'widget' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h2 className="text-sm font-extrabold text-slate-950">
              3 formats au choix (une seule option suffit)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Les options <strong>A</strong> et <strong>B</strong> affichent le mini-calendrier
              visuel, les alertes 14 jours, la To-Do list et vos mémos en{' '}
              <strong>synchronisation temps réel</strong> avec Emploi, Mon Jardin et Ingénierie.
              L’option <strong>C</strong> sert uniquement de copie figée hors connexion.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-[11px] font-mono font-bold text-sky-700">
                  Option A · Synchronisé en direct
                </p>
                <h3 className="text-sm font-extrabold text-slate-950">
                  Mode Widget Web Compact (dans le navigateur)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Réduit cette page au format mini-widget (420 px) avec le{' '}
                  <strong>mini-calendrier cliquable</strong>, les alertes, la To-Do rapide et vos
                  mémos épinglés.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompactWidgetMode(true)}
                className="w-full py-2.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
              >
                Activer la vue Widget Compact
              </button>
            </div>

            <div className="bg-white border border-sky-300 rounded-xl p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-[11px] font-mono font-bold text-emerald-700">
                  Option B (Recommandée) · Synchronisé en direct
                </p>
                <h3 className="text-sm font-extrabold text-slate-950">
                  Raccourci Fenêtre Widget Windows (.CMD)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Télécharge un raccourci à poser sur le Bureau Windows : un double-clic ouvre le
                  mini-widget (mini-calendrier + alertes + To-Do + mémos) dans sa propre fenêtre
                  flottante Edge/Chrome, reliée en direct à tous vos calendriers.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadWidgetCmd}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                Télécharger Widget_Planning_Alberto.cmd
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-[11px] font-mono font-bold text-slate-500">
                  Option C · Instantané hors-ligne (non synchronisé après export)
                </p>
                <h3 className="text-sm font-extrabold text-slate-950">
                  Widget Bureau Autonome (.HTA)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Exporte une fenêtre Windows autonome sans navigateur avec une photo de vos
                  échéances, To-Do et mémos du jour. Utile hors connexion, mais ne se met pas à
                  jour automatiquement si vous modifiez vos offres ensuite.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadOfflineHta}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold border border-slate-300 hover:bg-slate-50 text-slate-900 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                Télécharger Widget_Notes_ToDo_Bureau.hta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

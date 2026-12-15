import type { CalendarEventCategory, CalendarEventItem, QuickMemoNote, TodoNoteItem } from '../types/app';

export const MON_JARDIN_URL = 'https://pourmapagepersoetdev-73.github.io/mon-jardin/';

export const CALENDAR_CATEGORY_META: Record<
  CalendarEventCategory,
  { label: string; colorHex: string; bgClass: string; textClass: string; borderClass: string }
> = {
  emploi: {
    label: 'Emploi & Relances',
    colorHex: '#0284C7',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-800',
    borderClass: 'border-sky-200',
  },
  jardin: {
    label: 'Jardin & Taille Arbres',
    colorHex: '#059669',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
  },
  ingenierie: {
    label: 'Études & Ingénierie',
    colorHex: '#4338CA',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-800',
    borderClass: 'border-indigo-200',
  },
  perso_vae: {
    label: 'Perso & VAE UTT',
    colorHex: '#B45309',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
  },
};

export const DEFAULT_CALENDAR_EVENTS: CalendarEventItem[] = [
  // Mon Jardin & Taille des arbres (Savoie 73410)
  {
    id: 'gar-1',
    title: 'Taille d’hiver pommiers & poiriers (hors gel)',
    date: '2026-12-12',
    time: '09:30',
    category: 'jardin',
    done: false,
    description:
      'Synchronisé Mon Jardin (Savoie 73) : éclaircir le cœur en gobelet, supprimer bois mort et gourmands verticaux hors période de gel.',
    sourceUrl: MON_JARDIN_URL,
    priority: 'high',
  },
  {
    id: 'gar-2',
    title: 'Traitement pré-hiver bouillie bordelaise (chute feuilles)',
    date: '2026-12-14',
    time: '14:00',
    category: 'jardin',
    done: false,
    description:
      'Protection tavelure & cloque sur pêchers/fruitiers par temps sec sans vent.',
    sourceUrl: MON_JARDIN_URL,
    priority: 'normal',
  },
  {
    id: 'gar-3',
    title: 'Taille sanitaire arbustes & vérification paillage / tuteurs',
    date: '2026-12-19',
    time: '10:00',
    category: 'jardin',
    done: false,
    description:
      'Contrôler colliers tuteurs et protéger pieds jeunes arbres contre gel Savoie.',
    sourceUrl: MON_JARDIN_URL,
    priority: 'normal',
  },
  {
    id: 'gar-4',
    title: 'Taille de formation & bois mort haies / groseilliers',
    date: '2027-01-16',
    time: '10:00',
    category: 'jardin',
    done: false,
    description: 'Taille de rajeunissement petits fruits avant remontée de sève.',
    sourceUrl: MON_JARDIN_URL,
    priority: 'normal',
  },
  {
    id: 'gar-5',
    title: 'Fin taille fruitiers à pépins avant débourrement',
    date: '2027-02-20',
    time: '09:30',
    category: 'jardin',
    done: false,
    description: 'Dernière fenêtre de taille sèche avant gonflement des bourgeons.',
    sourceUrl: MON_JARDIN_URL,
    priority: 'high',
  },
  // Perso & VAE UTT
  {
    id: 'vae-1',
    title: 'Relecture Livret 2 VAE UTT (8 situations RNCP 37743)',
    date: '2026-12-11',
    time: '17:00',
    category: 'perso_vae',
    done: false,
    description: 'Vérifier les 6 étapes + preuves chiffrées avant point accompagnateur UTT.',
    priority: 'high',
  },
  {
    id: 'vae-2',
    title: 'Actualisation mensuelle France Travail & bilan démarches',
    date: '2026-12-28',
    time: '09:00',
    category: 'perso_vae',
    done: false,
    description: 'Exporter le tableau CSV candidatures du mois.',
    priority: 'normal',
  },
];

export const DEFAULT_TODO_ITEMS: TodoNoteItem[] = [
  {
    id: 'todo-1',
    title: 'Relancer ETUD’IN 3D, ALPEE Logistique & Techniwood (échéances 06–07/12)',
    category: 'emploi',
    priority: 'high',
    dueDate: '2026-12-10',
    done: false,
    notes: 'Appuyer avec résultats chiffrés (Reçu ÷2/÷3, Goulottes -45%, Flux SolidWorks→ERP).',
    createdAt: '2026-12-08T09:00:00.000Z',
  },
  {
    id: 'todo-2',
    title: 'Adapter CV 1 page pour GE Vernova Aix (Responsable Approvisionnement)',
    category: 'emploi',
    priority: 'high',
    dueDate: '2026-12-10',
    done: false,
    notes: 'Mettre en avant crise 40% supply chain, 2,4 M€ achats & anglais B2+.',
    createdAt: '2026-12-08T09:30:00.000Z',
  },
  {
    id: 'todo-3',
    title: 'Désinfecter sécateur/scie avant taille des pommiers (Mon Jardin)',
    category: 'jardin',
    priority: 'normal',
    dueDate: '2026-12-12',
    done: false,
    notes: 'Alcool à 70° entre chaque arbre pour éviter propagation chancre.',
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'todo-4',
    title: 'Préparer pitch entretien 5 min sur le SAV Pologne 1 000 bar',
    category: 'perso_vae',
    priority: 'normal',
    dueDate: '2026-12-13',
    done: false,
    notes: 'Plan B préparé en amont + stock tampon 12 000 pcs + frettage en France.',
    createdAt: '2026-12-08T11:00:00.000Z',
  },
];

export const DEFAULT_QUICK_MEMOS: QuickMemoNote[] = [
  {
    id: 'memo-1',
    title: 'Arguments clés entretiens (chiffres à retenir)',
    content:
      '• Goulottes : −45 % coût (616 → 338,50 €), gain 24 750 €/an\n• Reçu buse 2P : temps ÷3 (150→50 min), coût ÷2, 18 360 €/an\n• Colliers chauffants : 135 essais, +11 343 €/an, 0 défaut depuis 2021\n• Supply chain : 40 % composants sécurisés, contrat acier 2,1 M€\n• Flux numérique : SolidWorks → Access (52 tables) → ERP Cegid PMI',
    category: 'emploi',
    pinned: true,
    updatedAt: '2026-12-09T09:00:00.000Z',
  },
  {
    id: 'memo-2',
    title: 'Mémo Taille Arbres Savoie (La Biolle)',
    content:
      '• Pommiers/Poiriers : taille d’hiver hors gel (déc.–fév.), couper au-dessus d’un œil extérieur.\n• Pruniers/Cerisiers : éviter taille sévère en hiver (risque gommose), privilégier fin d’été.\n• Mastiquer les coupes > 3 cm.',
    category: 'jardin',
    pinned: true,
    updatedAt: '2026-12-09T09:05:00.000Z',
  },
];

/**
 * Generates a 1-click Windows Desktop launcher (.cmd) that opens the unified
 * calendar/to-do widget in Microsoft Edge or Chrome standalone app-window mode
 * (frameless floating desktop widget window).
 */
export function generatePcWidgetLauncherCmd(widgetUrl: string): string {
  const safeUrl = widgetUrl.replace(/"/g, '');
  return [
    '@echo off',
    'setlocal',
    `set "WIDGET_URL=${safeUrl}"`,
    'set "EDGE=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "EDGE64=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"',
    'set "CHROME=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"',
    'if exist "%EDGE%" ( start "" "%EDGE%" --app="%WIDGET_URL%" --window-size=440,740 & exit /b 0 )',
    'if exist "%EDGE64%" ( start "" "%EDGE64%" --app="%WIDGET_URL%" --window-size=440,740 & exit /b 0 )',
    'if exist "%CHROME%" ( start "" "%CHROME%" --app="%WIDGET_URL%" --window-size=440,740 & exit /b 0 )',
    'start "" "%WIDGET_URL%"',
    'exit /b 0',
  ].join('\r\n');
}

/**
 * Generates a self-contained offline Windows .HTA Desktop Widget file
 * pre-loaded with Alberto's current alerts, calendar events, todos, and notes.
 */
export function generateOfflineDesktopWidgetHta(params: {
  events: CalendarEventItem[];
  todos: TodoNoteItem[];
  memos: QuickMemoNote[];
}): string {
  const escHtml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const upcoming = [...params.events]
    .filter((e) => !e.done)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  const openTodos = params.todos.filter((t) => !t.done).slice(0, 8);

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<title>Widget Planning &amp; Notes · Alberto</title>
<HTA:APPLICATION
  ID="HotRunnerWidget"
  APPLICATIONNAME="Widget Planning Alberto"
  BORDER="thin"
  CAPTION="yes"
  MAXIMIZEBUTTON="no"
  MINIMIZEBUTTON="yes"
  SCROLL="yes"
  SINGLEINSTANCE="yes"
  SYSMENU="yes"
/>
<style>
  body { font-family: 'Segoe UI', sans-serif; background: #0B192C; color: #F1F5F9; margin: 0; padding: 14px; font-size: 12px; }
  h1 { font-size: 14px; margin: 0 0 10px 0; color: #38BDF8; border-bottom: 1px solid #1E293B; padding-bottom: 6px; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #94A3B8; margin: 14px 0 6px 0; }
  .item { background: #13233B; border: 1px solid #1E293B; border-radius: 6px; padding: 7px 9px; margin-bottom: 6px; }
  .date { font-family: Consolas, monospace; font-size: 11px; color: #38BDF8; font-weight: bold; }
  .cat { font-size: 10px; color: #34D399; }
  .note { white-space: pre-wrap; color: #CBD5E1; font-size: 11px; line-height: 1.4; }
  button { background: #0284C7; color: #fff; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 11px; }
  input[type="text"] { width: 72%; padding: 5px; background: #0F172A; color: #fff; border: 1px solid #334155; border-radius: 4px; font-size: 11px; }
</style>
<script>
  window.resizeTo(420, 680);
  function addQuickTodo() {
    var inp = document.getElementById('newTodo');
    var val = inp.value.replace(/^\s+|\s+$/g, '');
    if (!val) return;
    var box = document.getElementById('todoList');
    var div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = '<label><input type="checkbox" /> <b>' + val.replace(/</g, '&lt;') + '</b></label>';
    box.insertBefore(div, box.firstChild);
    inp.value = '';
  }
</script>
</head>
<body>
  <h1>Planning, Relances &amp; Notes · Alberto</h1>

  <h2>Prochaines échéances (Emploi &amp; Jardin)</h2>
  <div>
    ${upcoming
      .map(
        (ev) =>
          `<div class="item"><span class="date">${escHtml(ev.date)}</span> <span class="cat">[${escHtml(
            ev.category
          )}]</span><div><b>${escHtml(ev.title)}</b></div></div>`
      )
      .join('')}
  </div>

  <h2>To-Do List rapide</h2>
  <div style="margin-bottom:8px;">
    <input id="newTodo" type="text" placeholder="Nouvelle tâche rapide..." />
    <button onclick="addQuickTodo()">Ajouter</button>
  </div>
  <div id="todoList">
    ${openTodos
      .map(
        (t) =>
          `<div class="item"><label><input type="checkbox" /> <b>${escHtml(t.title)}</b></label>${
            t.dueDate ? ` <span class="date">(${escHtml(t.dueDate)})</span>` : ''
          }</div>`
      )
      .join('')}
  </div>

  <h2>Mémos épinglés</h2>
  <div>
    ${params.memos
      .filter((m) => m.pinned)
      .slice(0, 3)
      .map(
        (m) =>
          `<div class="item"><b>${escHtml(m.title)}</b><div class="note">${escHtml(
            m.content
          )}</div></div>`
      )
      .join('')}
  </div>
</body>
</html>`;
}

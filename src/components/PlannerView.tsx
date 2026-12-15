import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Columns3,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  PlannerTask,
  SavedProductStudy,
  TaskPriority,
  TaskStatus,
} from '../types/app';

interface PlannerViewProps {
  tasks: PlannerTask[];
  studies: SavedProductStudy[];
  onAddTask: (task: PlannerTask) => void;
  onUpdateTask: (task: PlannerTask) => void;
  onDeleteTask: (id: string) => void;
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'À faire' },
  { id: 'in_progress', label: 'En étude' },
  { id: 'cad_review', label: 'Validation CAO' },
  { id: 'done', label: 'Terminé' },
];

const PHASES: PlannerTask['phase'][] = [
  'Dimensionnement',
  'Thermique',
  'CAO 3D',
  'Devis Client',
];

export function PlannerView({
  tasks,
  studies,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
}: PlannerViewProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'timeline'>('kanban');
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'Toutes' | PlannerTask['phase']>('Toutes');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);

  const [title, setTitle] = useState('');
  const [clientOrProject, setClientOrProject] = useState('');
  const [phase, setPhase] = useState<PlannerTask['phase']>('Dimensionnement');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [dueDate, setDueDate] = useState('2026-12-05');
  const [estimatedHours, setEstimatedHours] = useState('4');
  const [linkedStudyId, setLinkedStudyId] = useState('');
  const [notes, setNotes] = useState('');

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (phaseFilter !== 'Toutes' && t.phase !== phaseFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.clientOrProject.toLowerCase().includes(q) ||
        (t.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [tasks, search, phaseFilter]);

  const totalHoursRemaining = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done')
        .reduce((acc, t) => acc + (t.estimatedHours || 0), 0),
    [tasks]
  );

  const openCreateModal = (defaultStatus: TaskStatus = 'todo') => {
    setEditingTask(null);
    setTitle('');
    setClientOrProject('');
    setPhase('Dimensionnement');
    setStatus(defaultStatus);
    setPriority('normal');
    setDueDate('2026-12-05');
    setEstimatedHours('3');
    setLinkedStudyId('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (task: PlannerTask) => {
    setEditingTask(task);
    setTitle(task.title);
    setClientOrProject(task.clientOrProject);
    setPhase(task.phase);
    setStatus(task.status);
    setPriority(task.priority);
    setDueDate(task.dueDate);
    setEstimatedHours(String(task.estimatedHours));
    setLinkedStudyId(task.linkedStudyId ?? '');
    setNotes(task.notes ?? '');
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload: PlannerTask = {
      id: editingTask ? editingTask.id : `task-${Date.now()}`,
      title: title.trim(),
      clientOrProject: clientOrProject.trim() || 'Projet interne HotRunner',
      phase,
      status,
      priority,
      dueDate: dueDate || '2026-12-05',
      estimatedHours: Math.max(0.5, parseFloat(estimatedHours) || 2),
      linkedStudyId: linkedStudyId || undefined,
      notes: notes.trim() || undefined,
      createdAt: editingTask ? editingTask.createdAt : new Date().toISOString(),
    };
    if (editingTask) {
      onUpdateTask(payload);
    } else {
      onAddTask(payload);
    }
    setModalOpen(false);
  };

  const moveStatus = (task: PlannerTask, nextStatus: TaskStatus) => {
    onUpdateTask({ ...task, status: nextStatus });
  };

  const getStudyName = (id?: string) =>
    studies.find((s) => s.id === id)?.projectName;

  const sortedByDate = useMemo(
    () => [...filteredTasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [filteredTasks]
  );

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Planificateur d’Études & Projets Moules · Charge restante{' '}
            <span className="font-mono tabular-nums text-slate-800 font-semibold">
              {totalHoursRemaining.toFixed(1)} h
            </span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Planificateur Ingénierie
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal('todo')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle tâche</span>
        </button>
      </div>

      {/* Filters & View Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Tableau</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'timeline'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Échéancier</span>
            </button>
          </div>

          <select
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value as 'Toutes' | PlannerTask['phase'])}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800"
          >
            <option value="Toutes">Toutes les phases</option>
            {PHASES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par projet ou tâche..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
          />
        </div>
      </div>

      {/* KANBAN VIEW */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const colIdx = COLUMNS.findIndex((c) => c.id === col.id);
            const nextCol = COLUMNS[colIdx + 1];
            return (
              <div
                key={col.id}
                className="bg-slate-100/80 border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold text-slate-800">
                    {col.label} ·{' '}
                    <span className="font-mono tabular-nums text-slate-500">
                      {colTasks.length}
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => openCreateModal(col.id)}
                    aria-label={`Ajouter dans ${col.label}`}
                    className="p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  {colTasks.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Aucune tâche
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const studyTitle = getStudyName(task.linkedStudyId);
                      return (
                        <article
                          key={task.id}
                          className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-medium text-slate-500 truncate">
                              {task.phase} · {task.clientOrProject}
                            </span>
                            <span
                              className={`font-semibold shrink-0 ${
                                task.priority === 'high'
                                  ? 'text-red-600'
                                  : task.priority === 'normal'
                                  ? 'text-amber-700'
                                  : 'text-slate-400'
                              }`}
                            >
                              {task.priority === 'high'
                                ? 'Haute'
                                : task.priority === 'normal'
                                ? 'Normale'
                                : 'Basse'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="text-left text-sm font-bold text-slate-900 hover:text-sky-700 leading-snug cursor-pointer"
                          >
                            {task.title}
                          </button>

                          {studyTitle && (
                            <p className="text-[11px] text-sky-700 truncate">
                              Étude liée : {studyTitle}
                            </p>
                          )}

                          {task.notes && (
                            <p className="text-xs text-slate-500 line-clamp-2">
                              {task.notes}
                            </p>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="font-mono tabular-nums text-slate-500">
                              {task.dueDate} · {task.estimatedHours}h
                            </span>

                            <div className="flex items-center gap-1">
                              {nextCol && (
                                <button
                                  type="button"
                                  title={`Passer à ${nextCol.label}`}
                                  onClick={() => moveStatus(task, nextCol.id)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 rounded cursor-pointer"
                                >
                                  <span>{nextCol.label}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onDeleteTask(task.id)}
                                aria-label="Supprimer la tâche"
                                className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TABLE VIEW */}
      {viewMode === 'list' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Tâche</th>
                  <th className="py-3 px-3">Projet / Client</th>
                  <th className="py-3 px-3">Phase</th>
                  <th className="py-3 px-3">Statut</th>
                  <th className="py-3 px-3">Priorité</th>
                  <th className="py-3 px-3 text-right">Échéance</th>
                  <th className="py-3 px-3 text-right">Charge</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sortedByDate.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="hover:text-sky-700 text-left cursor-pointer"
                      >
                        {task.title}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{task.clientOrProject}</td>
                    <td className="py-3 px-3 text-slate-600">{task.phase}</td>
                    <td className="py-3 px-3">
                      <select
                        value={task.status}
                        onChange={(e) => moveStatus(task, e.target.value as TaskStatus)}
                        className="px-2 py-1 text-xs bg-white border border-slate-200 rounded"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td
                      className={`py-3 px-3 font-semibold ${
                        task.priority === 'high'
                          ? 'text-red-600'
                          : task.priority === 'normal'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {task.priority === 'high'
                        ? 'Haute'
                        : task.priority === 'normal'
                        ? 'Normale'
                        : 'Basse'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {task.dueDate}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {task.estimatedHours} h
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TIMELINE VIEW */}
      {viewMode === 'timeline' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Chronologie des échéances
          </h2>
          <div className="divide-y divide-slate-100">
            {sortedByDate.map((task) => {
              const colLabel =
                COLUMNS.find((c) => c.id === task.status)?.label ?? task.status;
              return (
                <div
                  key={task.id}
                  className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                >
                  <div className="sm:col-span-2 font-mono tabular-nums text-xs font-semibold text-slate-800">
                    {task.dueDate}
                  </div>
                  <div className="sm:col-span-6">
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      className="text-sm font-bold text-slate-900 hover:text-sky-700 text-left cursor-pointer"
                    >
                      {task.title}
                    </button>
                    <p className="text-xs text-slate-500">
                      {task.clientOrProject} · {task.phase}
                    </p>
                  </div>
                  <div className="sm:col-span-2 text-xs font-medium text-slate-600">
                    {colLabel}
                  </div>
                  <div className="sm:col-span-2 text-right font-mono tabular-nums text-xs text-slate-700">
                    {task.estimatedHours} h
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Task Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingTask ? 'Modifier la tâche' : 'Nouvelle tâche d’étude'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Intitulé *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Vérifier dilatation buse Série C..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client / Projet
                  </label>
                  <input
                    type="text"
                    value={clientOrProject}
                    onChange={(e) => setClientOrProject(e.target.value)}
                    placeholder="Ex: Moule Capot PA66"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phase
                  </label>
                  <select
                    value={phase}
                    onChange={(e) => setPhase(e.target.value as PlannerTask['phase'])}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {PHASES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Statut
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priorité
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="high">Haute</option>
                    <option value="normal">Normale</option>
                    <option value="low">Basse</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Charge (h)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date d’échéance
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Étude Interactive liée
                  </label>
                  <select
                    value={linkedStudyId}
                    onChange={(e) => setLinkedStudyId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Aucune</option>
                    {studies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.projectName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes techniques
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  {editingTask ? 'Enregistrer' : 'Créer la tâche'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

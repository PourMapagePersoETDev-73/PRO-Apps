import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  GitCompareArrows,
  RotateCw,
  Trash2,
  Upload,
} from 'lucide-react';

export interface SavedScenario<T> {
  id: string;
  name: string;
  savedAt: string;
  data: T;
}

export interface ScenarioCompareColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

interface SavedScenariosBarProps<T> {
  storageKey: string;
  currentState: T;
  onLoad: (data: T) => void;
  exportFilePrefix: string;
  compareColumns: ScenarioCompareColumn[];
  formatMetrics: (data: T) => Record<string, string>;
  placeholder?: string;
}

function loadScenarios<T>(storageKey: string): SavedScenario<T>[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedScenario<T>[]) : [];
  } catch {
    return [];
  }
}

function persistScenarios<T>(storageKey: string, list: SavedScenario<T>[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function SavedScenariosBar<T>({
  storageKey,
  currentState,
  onLoad,
  exportFilePrefix,
  compareColumns,
  formatMetrics,
  placeholder = 'Nom du scénario (ex. Hypothèse 180 pts · 9 voitures)',
}: SavedScenariosBarProps<T>) {
  const [scenarios, setScenarios] = useState<SavedScenario<T>[]>(() =>
    loadScenarios<T>(storageKey)
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const currentSerialized = useMemo(() => JSON.stringify(currentState), [currentState]);
  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeId) ?? null,
    [scenarios, activeId]
  );
  const isDirty = useMemo(() => {
    if (!activeScenario) return false;
    return JSON.stringify(activeScenario.data) !== currentSerialized;
  }, [activeScenario, currentSerialized]);

  const commit = (next: SavedScenario<T>[]) => {
    setScenarios(next);
    persistScenarios(storageKey, next);
  };

  const handleSaveNew = () => {
    const trimmed = draftName.trim();
    if (!trimmed) return;
    const cloned = JSON.parse(currentSerialized) as T;
    const entry: SavedScenario<T> = {
      id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      savedAt: new Date().toISOString(),
      data: cloned,
    };
    const next = [entry, ...scenarios];
    commit(next);
    setActiveId(entry.id);
    setDraftName('');
    setShowSaveInput(false);
    flash(`Scénario « ${entry.name} » enregistré`);
  };

  const handleOverwriteActive = () => {
    if (!activeScenario) return;
    const cloned = JSON.parse(currentSerialized) as T;
    const next = scenarios.map((s) =>
      s.id === activeScenario.id
        ? { ...s, data: cloned, savedAt: new Date().toISOString() }
        : s
    );
    commit(next);
    flash(`« ${activeScenario.name} » mis à jour`);
  };

  const handleLoad = (sc: SavedScenario<T>) => {
    const cloned = JSON.parse(JSON.stringify(sc.data)) as T;
    onLoad(cloned);
    setActiveId(sc.id);
    flash(`Scénario « ${sc.name} » chargé`);
  };

  const handleDuplicate = (sc: SavedScenario<T>) => {
    const copy: SavedScenario<T> = {
      id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${sc.name} (copie)`,
      savedAt: new Date().toISOString(),
      data: JSON.parse(JSON.stringify(sc.data)) as T,
    };
    commit([copy, ...scenarios]);
    setActiveId(copy.id);
    flash(`Copie créée`);
  };

  const handleDelete = (sc: SavedScenario<T>) => {
    const next = scenarios.filter((item) => item.id !== sc.id);
    commit(next);
    if (activeId === sc.id) setActiveId(null);
    flash(`Scénario supprimé`);
  };

  const handleExportJson = () => {
    if (scenarios.length === 0) return;
    const blob = new Blob([JSON.stringify(scenarios, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFilePrefix}-scenarios-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          flash('Format JSON invalide');
          return;
        }
        const valid = parsed.filter(
          (item): item is SavedScenario<T> =>
            Boolean(item) &&
            typeof item.name === 'string' &&
            item.data !== undefined &&
            typeof item.data === 'object'
        );
        if (valid.length === 0) {
          flash('Aucun scénario valide trouvé');
          return;
        }
        const merged: SavedScenario<T>[] = [
          ...valid.map((v) => ({
            id: v.id || `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: v.name,
            savedAt: v.savedAt || new Date().toISOString(),
            data: v.data,
          })),
          ...scenarios.filter((s) => !valid.some((v) => v.id === s.id)),
        ];
        commit(merged);
        flash(`${valid.length} scénario(s) importé(s)`);
      } catch {
        flash('Impossible de lire le fichier JSON');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
            Scénarios enregistrés ({scenarios.length})
          </span>

          {activeScenario && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-50 text-sky-900 border border-sky-200">
              <span>Actif : {activeScenario.name}</span>
              {isDirty && (
                <span className="text-amber-700 font-bold">· Modifié</span>
              )}
            </span>
          )}

          {feedback && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <Check className="w-3.5 h-3.5" />
              <span>{feedback}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeScenario && isDirty && (
            <button
              type="button"
              onClick={handleOverwriteActive}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Mettre à jour</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSaveInput((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B192C] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Enregistrer le scénario</span>
          </button>

          {scenarios.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowCompare((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  showCompare
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>Comparer</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                title="Exporter tous les scénarios en JSON"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">JSON</span>
              </button>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Importer des scénarios JSON"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Importer</span>
          </button>
        </div>
      </div>

      {/* Save new form */}
      {showSaveInput && (
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            autoFocus
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveNew();
              if (e.key === 'Escape') setShowSaveInput(false);
            }}
            placeholder={placeholder}
            className="flex-1 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveNew}
              disabled={!draftName.trim()}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
            >
              Sauvegarder
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSaveInput(false);
                setDraftName('');
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Saved chips strip */}
      {scenarios.length > 0 && (
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap gap-2">
          {scenarios.map((sc) => {
            const isSelected = sc.id === activeId;
            return (
              <div
                key={sc.id}
                className={`inline-flex items-center gap-1 rounded-lg border text-xs transition-colors ${
                  isSelected
                    ? 'bg-sky-50 border-sky-400 text-sky-950'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleLoad(sc)}
                  className="px-2.5 py-1.5 font-semibold text-left cursor-pointer"
                  title={`Charger le scénario enregistré le ${new Date(sc.savedAt).toLocaleString('fr-FR')}`}
                >
                  {sc.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(sc)}
                  aria-label={`Dupliquer ${sc.name}`}
                  title="Dupliquer"
                  className="p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(sc)}
                  aria-label={`Supprimer ${sc.name}`}
                  title="Supprimer"
                  className="p-1 pr-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-side comparison table */}
      {showCompare && scenarios.length > 0 && (
        <div className="border-t border-slate-200 overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[#0B192C] text-white text-left">
                <th className="py-2 px-3 font-semibold">Scénario</th>
                {compareColumns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-2 px-3 font-semibold whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
                <th className="py-2 px-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 tabular-nums font-mono">
              <tr className="bg-sky-50/70 font-semibold">
                <td className="py-2 px-3 font-sans text-sky-950">État actuel (en cours)</td>
                {compareColumns.map((col) => {
                  const vals = formatMetrics(currentState);
                  return (
                    <td
                      key={col.key}
                      className={`py-2 px-3 text-sky-950 whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {vals[col.key] ?? '—'}
                    </td>
                  );
                })}
                <td className="py-2 px-3 text-right font-sans text-[11px] text-sky-700">En cours</td>
              </tr>
              {scenarios.map((sc) => {
                const vals = formatMetrics(sc.data);
                const isSelected = sc.id === activeId;
                return (
                  <tr
                    key={sc.id}
                    className={isSelected ? 'bg-amber-50/50' : 'hover:bg-slate-50'}
                  >
                    <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                      <div>{sc.name}</div>
                      <div className="text-[10px] font-normal text-slate-500">
                        {new Date(sc.savedAt).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    {compareColumns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-2 px-3 text-slate-800 whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {vals[col.key] ?? '—'}
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right font-sans">
                      <button
                        type="button"
                        onClick={() => handleLoad(sc)}
                        className="px-2.5 py-1 text-[11px] font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded transition-colors cursor-pointer"
                      >
                        Charger
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

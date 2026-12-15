import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type {
  AppCategory,
  AppIconName,
  CustomFormulaVariable,
  LauncherAppItem,
} from '../types/app';
import { AppIcon } from './AppIcon';

interface AddAppModalProps {
  isOpen: boolean;
  editingApp: LauncherAppItem | null;
  onClose: () => void;
  onSave: (app: LauncherAppItem) => void;
}

const ICON_CHOICES: { id: AppIconName; label: string }[] = [
  { id: 'calculator', label: 'Calcul' },
  { id: 'gauge', label: 'Pression' },
  { id: 'wrench', label: 'Outillage' },
  { id: 'cpu', label: 'Régulation' },
  { id: 'layers', label: 'Système' },
  { id: 'flame', label: 'Thermique' },
  { id: 'box', label: '3D / CAO' },
  { id: 'globe', label: 'Web' },
];

const ACCENT_CHOICES = [
  '#0284C7',
  '#EA580C',
  '#0F766E',
  '#4338CA',
  '#15803D',
  '#B45309',
  '#334155',
];

export function evaluateFormulaPreview(
  expression: string,
  variables: CustomFormulaVariable[],
  values: Record<string, number>
): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { ok: false, error: 'Expression vide' };
  }
  try {
    const keys = variables.map((v) => v.key.trim()).filter(Boolean);
    const args = keys.map((k) => values[k] ?? 0);
    const mathHelpers = {
      PI: Math.PI,
      pow: Math.pow,
      sqrt: Math.sqrt,
      abs: Math.abs,
      min: Math.min,
      max: Math.max,
      round: Math.round,
      ceil: Math.ceil,
      floor: Math.floor,
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      log: Math.log,
    };
    const fn = new Function(
      ...keys,
      'M',
      `"use strict"; const { PI, pow, sqrt, abs, min, max, round, ceil, floor, sin, cos, tan, log } = M; return (${trimmed});`
    );
    const raw = fn(...args, mathHelpers);
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      return { ok: false, error: 'Résultat non numérique' };
    }
    return { ok: true, value: num };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur de syntaxe',
    };
  }
}

export function AddAppModal({ isOpen, editingApp, onClose, onSave }: AddAppModalProps) {
  const [kind, setKind] = useState<'formula' | 'link'>('formula');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AppCategory>('Mes ajouts');
  const [icon, setIcon] = useState<AppIconName>('calculator');
  const [accentColor, setAccentColor] = useState('#0284C7');

  // Link app fields
  const [externalUrl, setExternalUrl] = useState('');
  const [openInEmbed, setOpenInEmbed] = useState(true);

  // Formula app fields
  const [variables, setVariables] = useState<CustomFormulaVariable[]>([
    { id: 'v1', key: 'debit', label: 'Débit matière', unit: 'cm³/s', defaultValue: 45 },
    { id: 'v2', key: 'diametre', label: 'Diamètre canal', unit: 'mm', defaultValue: 8 },
  ]);
  const [expression, setExpression] = useState('(4 * debit * 1000) / (M.PI * pow(diametre / 2, 2))');
  const [resultLabel, setResultLabel] = useState('Vitesse d’écoulement');
  const [resultUnit, setResultUnit] = useState('mm/s');
  const [precision, setPrecision] = useState(2);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingApp) {
      setKind(editingApp.kind === 'link' ? 'link' : 'formula');
      setTitle(editingApp.title);
      setSubtitle(editingApp.subtitle);
      setDescription(editingApp.description);
      setCategory(editingApp.category);
      setIcon(editingApp.icon);
      setAccentColor(editingApp.accentColor);
      setExternalUrl(editingApp.externalUrl ?? '');
      setOpenInEmbed(editingApp.openInEmbed ?? true);
      if (editingApp.formulaConfig) {
        setVariables(editingApp.formulaConfig.variables);
        setExpression(editingApp.formulaConfig.expression);
        setResultLabel(editingApp.formulaConfig.resultLabel);
        setResultUnit(editingApp.formulaConfig.resultUnit);
        setPrecision(editingApp.formulaConfig.precision);
        setNotes(editingApp.formulaConfig.notes ?? '');
      }
    } else {
      setKind('formula');
      setTitle('');
      setSubtitle('');
      setDescription('');
      setCategory('Mes ajouts');
      setIcon('calculator');
      setAccentColor('#0284C7');
      setExternalUrl('');
      setOpenInEmbed(true);
      setVariables([
        { id: 'v1', key: 'longueur', label: 'Longueur nominale', unit: 'mm', defaultValue: 100 },
        { id: 'v2', key: 'facteur', label: 'Coefficient', unit: '', defaultValue: 1.05 },
      ]);
      setExpression('longueur * facteur');
      setResultLabel('Valeur calculée');
      setResultUnit('mm');
      setPrecision(2);
      setNotes('');
    }
  }, [isOpen, editingApp]);

  if (!isOpen) return null;

  const previewValues = Object.fromEntries(
    variables.map((v) => [v.key.trim(), Number(v.defaultValue) || 0])
  );
  const preview =
    kind === 'formula' ? evaluateFormulaPreview(expression, variables, previewValues) : null;

  const handleAddVar = () => {
    const idx = variables.length + 1;
    setVariables([
      ...variables,
      {
        id: `v-${Date.now()}`,
        key: `x${idx}`,
        label: `Paramètre ${idx}`,
        unit: 'mm',
        defaultValue: 10,
      },
    ]);
  };

  const handleRemoveVar = (id: string) => {
    if (variables.length <= 1) return;
    setVariables(variables.filter((v) => v.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Veuillez saisir un nom pour votre module.');
      return;
    }
    if (kind === 'link') {
      if (!externalUrl.trim()) {
        setErrorMsg('Veuillez indiquer une URL valide (https://...).');
        return;
      }
    } else {
      const invalidKey = variables.some((v) => !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(v.key.trim()));
      if (invalidKey) {
        setErrorMsg('Chaque clé de variable doit être alphanumérique sans espace (ex: debit, L0).');
        return;
      }
      if (preview && !preview.ok) {
        setErrorMsg(`Formule invalide : ${preview.error}`);
        return;
      }
    }

    const newApp: LauncherAppItem = {
      id: editingApp ? editingApp.id : `custom-${Date.now()}`,
      title: title.trim(),
      subtitle:
        subtitle.trim() ||
        (kind === 'formula' ? 'Calculateur paramétrique' : 'Outil web connecté'),
      description:
        description.trim() ||
        (kind === 'formula'
          ? `Calculateur personnalisé pour ${resultLabel.toLowerCase()}.`
          : `Raccourci intégré vers ${externalUrl.trim()}.`),
      category,
      icon,
      accentColor,
      isBuiltin: false,
      pinned: editingApp?.pinned ?? false,
      kind,
      externalUrl: kind === 'link' ? externalUrl.trim() : undefined,
      openInEmbed: kind === 'link' ? openInEmbed : undefined,
      formulaConfig:
        kind === 'formula'
          ? {
              variables: variables.map((v) => ({
                ...v,
                key: v.key.trim(),
                label: v.label.trim() || v.key.trim(),
              })),
              expression: expression.trim(),
              resultLabel: resultLabel.trim() || 'Résultat',
              resultUnit: resultUnit.trim(),
              precision,
              notes: notes.trim() || undefined,
            }
          : undefined,
      createdAt: editingApp ? editingApp.createdAt : new Date().toISOString(),
    };

    onSave(newApp);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-app-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="add-app-modal-title" className="text-lg font-bold text-slate-900">
              {editingApp ? 'Modifier le module' : 'Ajouter un module au lanceur'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Créez un calculateur métier paramétrique ou intégrez un outil web existant.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Type selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Type d’outil
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setKind('formula')}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                  kind === 'formula'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Calculateur à formule Python / JS
              </button>
              <button
                type="button"
                onClick={() => setKind('link')}
                className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                  kind === 'link'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lien / Application Web externe
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nom du module *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Calcul Perte de Charge"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sous-titre court
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Ex: Rhéologie & seuil d’injection"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez brièvement à quoi sert cet outil..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Catégorie
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AppCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
              >
                <option value="Mes ajouts">Mes ajouts</option>
                <option value="Ingénierie">Ingénierie</option>
                <option value="Calcul">Calcul</option>
                <option value="3D & CAO">3D & CAO</option>
                <option value="Gestion">Gestion</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Icône
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ICON_CHOICES.map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    title={ic.label}
                    onClick={() => setIcon(ic.id)}
                    className={`p-2 rounded-lg border transition-colors ${
                      icon === ic.id
                        ? 'border-sky-600 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <AppIcon name={ic.id} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Couleur repère
              </label>
              <div className="flex flex-wrap gap-2 pt-1">
                {ACCENT_CHOICES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Couleur ${c}`}
                    onClick={() => setAccentColor(c)}
                    className={`w-6 h-6 rounded-md transition-transform ${
                      accentColor === c ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {kind === 'link' ? (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  URL de l’application ou du document *
                </label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openInEmbed}
                  onChange={(e) => setOpenInEmbed(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>Ouvrir dans l’espace de travail intégré (iframe) avec option d’ouverture externe</span>
              </label>
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800">
                    Variables d’entrée
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Utilisez la clé (sans espace) dans la formule ci-dessous.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddVar}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-md transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter variable
                </button>
              </div>

              <div className="space-y-2">
                {variables.map((v, idx) => (
                  <div
                    key={v.id}
                    className="grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      value={v.key}
                      onChange={(e) => {
                        const next = [...variables];
                        next[idx] = { ...v, key: e.target.value };
                        setVariables(next);
                      }}
                      placeholder="clé"
                      className="col-span-3 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      value={v.label}
                      onChange={(e) => {
                        const next = [...variables];
                        next[idx] = { ...v, label: e.target.value };
                        setVariables(next);
                      }}
                      placeholder="Libellé"
                      className="col-span-4 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      value={v.unit}
                      onChange={(e) => {
                        const next = [...variables];
                        next[idx] = { ...v, unit: e.target.value };
                        setVariables(next);
                      }}
                      placeholder="Unité"
                      className="col-span-2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                    <input
                      type="number"
                      step="any"
                      value={v.defaultValue}
                      onChange={(e) => {
                        const next = [...variables];
                        next[idx] = { ...v, defaultValue: Number(e.target.value) };
                        setVariables(next);
                      }}
                      placeholder="Défaut"
                      className="col-span-2 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveVar(v.id)}
                      disabled={variables.length <= 1}
                      aria-label="Supprimer variable"
                      className="col-span-1 p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Formule mathématique (opérateurs +, -, *, /, pow, sqrt, PI)
                </label>
                <input
                  type="text"
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Libellé du résultat
                  </label>
                  <input
                    type="text"
                    value={resultLabel}
                    onChange={(e) => setResultLabel(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unité résultat
                  </label>
                  <input
                    type="text"
                    value={resultUnit}
                    onChange={(e) => setResultUnit(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Décimales
                  </label>
                  <select
                    value={precision}
                    onChange={(e) => setPrecision(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                  </select>
                </div>
              </div>

              {preview && (
                <div className="px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">
                    Aperçu test ({resultLabel}) :
                  </span>
                  {preview.ok ? (
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {preview.value.toFixed(precision)} {resultUnit}
                    </span>
                  ) : (
                    <span className="text-red-600 font-medium">{preview.error}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              {editingApp ? 'Enregistrer les modifications' : 'Ajouter au lanceur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

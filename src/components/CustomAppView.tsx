import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Pencil, RotateCcw } from 'lucide-react';
import type { LauncherAppItem } from '../types/app';
import { AppIcon } from './AppIcon';
import { evaluateFormulaPreview } from './AddAppModal';

interface CustomAppViewProps {
  app: LauncherAppItem;
  onBack: () => void;
  onEdit: (app: LauncherAppItem) => void;
}

export function CustomAppView({ app, onBack, onEdit }: CustomAppViewProps) {
  const [values, setValues] = useState<Record<string, number>>({});

  useEffect(() => {
    if (app.formulaConfig) {
      setValues(
        Object.fromEntries(
          app.formulaConfig.variables.map((v) => [v.key, v.defaultValue])
        )
      );
    }
  }, [app]);

  const handleReset = () => {
    if (app.formulaConfig) {
      setValues(
        Object.fromEntries(
          app.formulaConfig.variables.map((v) => [v.key, v.defaultValue])
        )
      );
    }
  };

  const formulaResult =
    app.kind === 'formula' && app.formulaConfig
      ? evaluateFormulaPreview(
          app.formulaConfig.expression,
          app.formulaConfig.variables,
          values
        )
      : null;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Lanceur
          </button>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: app.accentColor }}
            >
              <AppIcon name={app.icon} className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{app.title}</h1>
              <p className="text-xs text-slate-500">
                {app.category} · {app.subtitle}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEdit(app)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" />
          Configurer l’app
        </button>
      </div>

      {app.kind === 'formula' && app.formulaConfig ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Paramètres d’entrée
              </h2>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Valeurs par défaut
              </button>
            </div>

            <div className="space-y-4">
              {app.formulaConfig.variables.map((v) => (
                <div
                  key={v.id}
                  className="grid grid-cols-12 gap-3 items-center pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="col-span-7">
                    <label className="block text-sm font-medium text-slate-800">
                      {v.label}
                    </label>
                    <span className="text-xs font-mono text-slate-400">
                      Variable : {v.key}
                    </span>
                  </div>
                  <div className="col-span-5 flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      value={values[v.key] ?? v.defaultValue}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [v.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums text-right border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600"
                    />
                    {v.unit && (
                      <span className="text-xs font-mono text-slate-500 w-12 shrink-0">
                        {v.unit}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {app.formulaConfig.resultLabel}
              </p>
              <div className="mt-2 py-5 px-4 rounded-lg bg-slate-900 text-white">
                {formulaResult?.ok ? (
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono tabular-nums">
                      {formulaResult.value.toFixed(app.formulaConfig.precision)}
                    </span>
                    <span className="text-sm font-mono text-sky-400">
                      {app.formulaConfig.resultUnit}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-red-400 font-medium">
                    Erreur : {formulaResult && !formulaResult.ok ? formulaResult.error : 'Invalide'}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">Formule active</p>
              <code className="block p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 break-all">
                {app.formulaConfig.expression}
              </code>
              {app.formulaConfig.notes && (
                <p className="text-xs text-slate-500 leading-relaxed pt-1">
                  {app.formulaConfig.notes}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
            <span className="text-xs font-mono text-slate-600 truncate">
              {app.externalUrl}
            </span>
            <a
              href={app.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md shrink-0"
            >
              <span>Ouvrir dans un nouvel onglet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          {app.openInEmbed && app.externalUrl ? (
            <iframe
              src={app.externalUrl}
              title={app.title}
              className="w-full h-[640px] border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms"
            />
          ) : (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">{app.description}</p>
              <a
                href={app.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg"
              >
                <span>Lancer l’outil externe</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

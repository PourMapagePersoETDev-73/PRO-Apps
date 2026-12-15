import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        )}
        <span>{isInstallable ? 'Installer l’app' : 'Installer sur mobile'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  Mode Application Mobile (PWA)
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Installer PRO Apps sur smartphone
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fermer"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-700 list-decimal pl-5">
                <li>
                  Ouvrez cette page dans <strong>Safari</strong> sur iPhone ou iPad.
                </li>
                <li>
                  Appuyez sur le bouton <strong>Partager</strong> (carré avec flèche vers le haut) dans la barre Safari.
                </li>
                <li>
                  Faites défiler et touchez <strong>Sur l’écran d’accueil</strong> puis confirmez.
                </li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm text-slate-700">
                <p>
                  L’application est prête pour une installation hors-ligne sur smartphone ou tablette :
                </p>
                <ul className="space-y-2 list-disc pl-5 text-xs text-slate-600 leading-relaxed">
                  <li>
                    <strong>Android (Chrome / Edge)</strong> : ouvrez le lien partagé dans Chrome puis appuyez sur le menu <strong>⋮ → Installer l’application</strong> (ou « Ajouter à l’écran d’accueil »).
                  </li>
                  <li>
                    <strong>iPhone / iPad (Safari)</strong> : appuyez sur <strong>Partager → Sur l’écran d’accueil</strong>.
                  </li>
                  <li>
                    <strong>Astuce démo collègue</strong> : chaque outil dispose aussi d’un bouton <strong>Autonome</strong> pour l’ouvrir directement en plein écran sans barre de lanceur.
                  </li>
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail = this.state.message;
    let isQuotaError = false;
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        isQuotaError = parsed.error.toLowerCase().includes('quota exceeded');
        friendlyDetail = isQuotaError
          ? 'Le quota quotidien gratuit Firestore a été atteint (réinitialisation à minuit heure du Pacifique).'
          : `Erreur de synchronisation (${parsed.operationType ?? 'db'} · ${parsed.path ?? ''}) : ${parsed.error}`;
      }
    } catch {
      // plain string message
    }

    return (
      <div className="min-h-screen bg-[#E6ECF4] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-300 rounded-2xl shadow-lg p-6 space-y-4">
          <div className="flex items-center gap-3 text-amber-700">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-extrabold text-slate-900">
              Problème de synchronisation détecté
            </h1>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed break-words">
            {friendlyDetail}
          </p>
          <p className="text-xs text-slate-500">
            Vos données locales restent conservées dans votre navigateur. Rechargez la page pour continuer.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Recharger l’application
          </button>
        </div>
      </div>
    );
  }
}

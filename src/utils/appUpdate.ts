import { registerSW } from 'virtual:pwa-register';

export const APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'V1.4';

export const APP_BUILD_DATE =
  typeof __APP_BUILD_DATE__ !== 'undefined' ? __APP_BUILD_DATE__ : '14/12/2026';

type UpdateListener = (needRefresh: boolean) => void;

let needRefreshState = false;
let swRegistration: ServiceWorkerRegistration | undefined;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
const listeners = new Set<UpdateListener>();

export function initAppUpdates(): void {
  if (updateSWFn || typeof window === 'undefined') return;
  try {
    updateSWFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        needRefreshState = true;
        listeners.forEach((fn) => fn(true));
      },
      onRegisteredSW(_swUrl, registration) {
        swRegistration = registration;
      },
    });
  } catch {
    // Ignore registration errors in unsupported environments
  }
}

export function getNeedRefresh(): boolean {
  return needRefreshState;
}

export function subscribeNeedRefresh(listener: UpdateListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface UpdateCheckResult {
  status: 'updating' | 'uptodate' | 'offline';
  message: string;
}

export async function checkAndApplyAppUpdate(): Promise<UpdateCheckResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'offline',
      message: 'Hors-ligne : impossible de vérifier une mise à jour serveur.',
    };
  }

  try {
    if (needRefreshState && updateSWFn) {
      await updateSWFn(true);
      return {
        status: 'updating',
        message: 'Nouvelle version prête — application de la mise à jour…',
      };
    }

    if ('serviceWorker' in navigator) {
      const reg =
        swRegistration ?? (await navigator.serviceWorker.getRegistration());

      if (reg) {
        await reg.update();

        if (reg.waiting) {
          if (updateSWFn) {
            await updateSWFn(true);
          } else {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            window.location.reload();
          }
          return {
            status: 'updating',
            message: 'Nouvelle version détectée — rechargement…',
          };
        }

        if (reg.installing) {
          const installing = reg.installing;
          const becameWaiting = await new Promise<boolean>((resolve) => {
            const timer = window.setTimeout(() => resolve(false), 3000);
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed') {
                window.clearTimeout(timer);
                resolve(true);
              }
            });
          });
          if (becameWaiting) {
            if (updateSWFn) {
              await updateSWFn(true);
            } else {
              window.location.reload();
            }
            return {
              status: 'updating',
              message: 'Mise à jour téléchargée — rechargement…',
            };
          }
        }

        return {
          status: 'uptodate',
          message: `Application à jour (${APP_VERSION} · ${APP_BUILD_DATE}).`,
        };
      }
    }

    // Fallback when no service worker is active (e.g. dev mode): reload clean
    window.location.reload();
    return {
      status: 'updating',
      message: 'Actualisation de PRO Apps…',
    };
  } catch {
    return {
      status: 'uptodate',
      message: `Version actuelle : ${APP_VERSION} (${APP_BUILD_DATE}).`,
    };
  }
}

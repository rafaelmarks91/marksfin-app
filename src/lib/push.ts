/**
 * Push via OneSignal (Web SDK v16). O dispositivo é associado ao usuário com
 * `OneSignal.login(userId)` — o backend envia mirando esse `external_id`, e o futuro app
 * Android faz o mesmo login no SDK nativo, sem mudar nada no envio.
 *
 * O service worker do OneSignal fica num escopo próprio (/push/onesignal/) pra conviver com o
 * service worker do PWA, que ocupa a raiz.
 */

interface OneSignalApi {
  init(options: Record<string, unknown>): Promise<void>;
  login(externalId: string): Promise<void>;
  logout(): Promise<void>;
  Notifications: {
    permission: boolean;
    requestPermission(): Promise<void>;
  };
  User: {
    PushSubscription: {
      optedIn?: boolean;
      /** Pede a permissão se preciso e inscreve; também desfaz um opt-out anterior. */
      optIn(): Promise<void>;
    };
  };
}

declare global {
  interface Window {
    OneSignalDeferred?: Array<(oneSignal: OneSignalApi) => void | Promise<void>>;
  }
}

const APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID as string | undefined;
const SDK_URL = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";

let oneSignalReady: Promise<OneSignalApi> | null = null;

export type PushStatus = "not-configured" | "unsupported" | "denied" | "granted" | "default";

export function getPushStatus(): PushStatus {
  if (!APP_ID) return "not-configured";
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  return Notification.permission;
}

function loadOneSignal(): Promise<OneSignalApi> {
  if (oneSignalReady) return oneSignalReady;

  oneSignalReady = new Promise<OneSignalApi>((resolve, reject) => {
    window.OneSignalDeferred = window.OneSignalDeferred ?? [];
    window.OneSignalDeferred.push(async (oneSignal) => {
      try {
        await oneSignal.init({
          appId: APP_ID,
          serviceWorkerPath: "push/onesignal/OneSignalSDKWorker.js",
          serviceWorkerParam: { scope: "/push/onesignal/" },
          allowLocalhostAsSecureOrigin: true,
        });
        resolve(oneSignal);
      } catch (error) {
        reject(error);
      }
    });

    const script = document.createElement("script");
    script.src = SDK_URL;
    script.defer = true;
    script.onerror = () => reject(new Error("Não foi possível carregar o OneSignal."));
    document.head.appendChild(script);
  });

  // Uma falha (rede, bloqueador) não pode impedir uma nova tentativa depois.
  oneSignalReady.catch(() => {
    oneSignalReady = null;
  });

  return oneSignalReady;
}

/** Associa este dispositivo ao usuário logado. Silencioso se o push não estiver configurado. */
export async function linkPushUser(userId: string): Promise<void> {
  if (getPushStatus() === "not-configured" || getPushStatus() === "unsupported") return;
  const oneSignal = await loadOneSignal();
  await oneSignal.login(userId);
  // Permissão já concedida mas inscrição parada (sem token): reinscreve sem novo prompt.
  if (Notification.permission === "granted" && !oneSignal.User.PushSubscription.optedIn) {
    await oneSignal.User.PushSubscription.optIn();
  }
}

export async function unlinkPushUser(): Promise<void> {
  if (!oneSignalReady) return;
  const oneSignal = await oneSignalReady;
  await oneSignal.logout();
}

/** Pede permissão ao navegador e inscreve o dispositivo. Devolve o status final. */
export async function enablePush(): Promise<PushStatus> {
  const oneSignal = await loadOneSignal();
  // optIn (e não só requestPermission): garante a inscrição do dispositivo mesmo quando a
  // permissão já existia ou houve opt-out antes.
  await oneSignal.User.PushSubscription.optIn();
  return getPushStatus();
}

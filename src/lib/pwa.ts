/**
 * Install support. The browser's install offer (`beforeinstallprompt`, Chrome/Edge/Samsung on Android and
 * desktop) fires once, early, so it is caught at app start (ServiceWorkerSetup) and kept here until
 * Settings → Get the app asks for it. Safari (iPhone, iPad, Mac) has no such offer: people use Share → Add to
 * Home Screen, so Settings shows those steps instead.
 */

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export type InstallState = "installed" | "ready" | "ios" | "manual";

let deferred: InstallPrompt | null = null;
let installed = false;
let wired = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function subscribeInstall(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Inline in <head>, before React loads: the offer can fire before hydration, so park it on window until
 * captureInstallPrompt picks it up.
 */
export const installCaptureScript = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__cgInstall=e});`;

/** Wire the browser events once, at app start. */
export function captureInstallPrompt() {
  if (wired) return;
  wired = true;
  const early = (window as Window & { __cgInstall?: InstallPrompt }).__cgInstall;
  if (early) deferred = early;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep it for our button instead of the browser's mini bar
    deferred = e as InstallPrompt;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export function installState(): InstallState {
  if (installed || isStandalone()) return "installed";
  if (deferred) return "ready";
  if (isAppleTouch(navigator.userAgent, navigator.maxTouchPoints)) return "ios";
  return "manual";
}

/** Shows the browser's install dialog. True when the person accepted. */
export async function promptInstall(): Promise<boolean> {
  const p = deferred;
  if (!p) return false;
  deferred = null; // a prompt can be used once
  await p.prompt();
  const { outcome } = await p.userChoice;
  notify();
  return outcome === "accepted";
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone, iPad (which reports itself as a Mac but has touch), and iPod. */
export function isAppleTouch(ua: string, maxTouchPoints: number) {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
}

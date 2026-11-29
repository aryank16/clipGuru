"use client";

import { useEffect } from "react";
import { captureInstallPrompt } from "@/lib/pwa";

/** Registers the service worker (offline page only) and catches the browser's install offer. Renders nothing. */
export function ServiceWorkerSetup() {
  useEffect(() => {
    captureInstallPrompt();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Not fatal: the app works the same without it, just with the browser's own offline page.
    });
  }, []);
  return null;
}

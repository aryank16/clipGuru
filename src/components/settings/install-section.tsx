"use client";

import { Check, Share, SquarePlus } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card, SectionHeader } from "@/components/ui/card";
import { installState, promptInstall, subscribeInstall, type InstallState } from "@/lib/pwa";

/** Settings → Get the app: install ClipGuru to the home screen or desktop. */
export function InstallSection() {
  // Server render: null (unknown), then the browser's real answer after hydration.
  const state = useSyncExternalStore<InstallState | null>(subscribeInstall, installState, () => null);
  const [busy, setBusy] = useState(false);

  async function install() {
    setBusy(true);
    try {
      await promptInstall();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex flex-col gap-5 p-6 sm:p-8">
      <SectionHeader index="06" eyebrow="Get the app" title="Install ClipGuru" />
      {state === "installed" ? (
        <p className="flex items-center gap-2 text-muted">
          <Check className="size-4 shrink-0 text-success" aria-hidden />
          You&apos;re using the installed app.
        </p>
      ) : (
        <>
          <p className="text-muted">
            Add ClipGuru to your home screen or desktop. It opens full screen like any other app, with no browser bar.
          </p>
          {state === "ready" ? (
            <Button size="sm" className="self-start" loading={busy} onClick={install}>
              Install ClipGuru
            </Button>
          ) : state === "ios" ? (
            <ol className="flex flex-col gap-2 text-sm">
              <li className="flex items-center gap-2">
                <Step n={1} /> In Safari, tap <Share className="size-4 shrink-0" aria-hidden /> Share.
              </li>
              <li className="flex items-center gap-2">
                <Step n={2} /> Choose <SquarePlus className="size-4 shrink-0" aria-hidden /> Add to Home Screen.
              </li>
            </ol>
          ) : state === "manual" ? (
            <p className="text-sm">
              On Android, open the Chrome menu (⋮) and tap Install app. On a computer, click the install icon at the right
              end of the Chrome or Edge address bar, or in Safari on a Mac choose File → Add to Dock. On an iPhone or iPad,
              open ClipGuru in Safari and tap Share → Add to Home Screen.
            </p>
          ) : null}
        </>
      )}
    </Card>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-sunken font-mono text-xs" aria-hidden>
      {n}
    </span>
  );
}

import type { Metadata, Viewport } from "next";
import { Anybody, JetBrains_Mono, Public_Sans } from "next/font/google";
import { ServiceWorkerSetup } from "@/components/pwa/service-worker-setup";
import { SYSTEM_THEMES } from "@/design/tokens";
import { installCaptureScript } from "@/lib/pwa";
import { themeBootScript } from "@/lib/theme";
import "./globals.css";

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  weight: ["800", "900"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "ClipGuru", template: "%s · ClipGuru" },
  description: "Explain anything in 90 seconds. Idea to AI explainer video to Instagram.",
  applicationName: "ClipGuru",
  // Installed on an iPhone or iPad (Share → Add to Home Screen): open full screen with a normal status bar.
  appleWebApp: { capable: true, title: "ClipGuru", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Browser bar colour on phones: the default theme's page colour, light or dark with the device.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: SYSTEM_THEMES.light.colors.canvas },
    { media: "(prefers-color-scheme: dark)", color: SYSTEM_THEMES.dark.colors.canvas },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${publicSans.variable} ${anybody.variable} ${jetbrainsMono.variable} h-full antialiased`}
      // The boot script sets data-theme before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript + installCaptureScript }} />
      </head>
      <body className="min-h-full bg-canvas text-ink">
        {children}
        <ServiceWorkerSetup />
      </body>
    </html>
  );
}

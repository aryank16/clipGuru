import type { MetadataRoute } from "next";
import { DEFAULT_THEME } from "@/design/tokens";

/** Lets phones and desktops install ClipGuru as an app (home-screen icon, opens full screen). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ClipGuru",
    short_name: "ClipGuru",
    description: "Explain anything in 90 seconds. Idea to AI explainer video to Instagram.",
    start_url: "/videos",
    scope: "/",
    display: "standalone",
    background_color: DEFAULT_THEME.colors.canvas,
    theme_color: DEFAULT_THEME.colors.canvas,
    categories: ["productivity", "education", "photo"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New video", url: "/new", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Scheduled", url: "/scheduled", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}

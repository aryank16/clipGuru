import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { isAppleTouch } from "@/lib/pwa";
import { existsSync } from "node:fs";

describe("isAppleTouch", () => {
  it("spots iPhones and iPads, including iPads that report a Mac", () => {
    expect(isAppleTouch("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5)).toBe(true);
    expect(isAppleTouch("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", 5)).toBe(true);
    expect(isAppleTouch("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", 0)).toBe(false);
    expect(isAppleTouch("Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome", 5)).toBe(false);
  });
});

describe("manifest", () => {
  const m = manifest();
  it("is installable: name, standalone, start page, 192 and 512 icons", () => {
    expect(m.name).toBe("ClipGuru");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/videos");
    const sizes = m.icons?.map((i) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(m.icons?.some((i) => i.purpose === "maskable")).toBe(true);
  });
  it("points only at icon files that exist", () => {
    for (const icon of [...(m.icons ?? []), ...(m.shortcuts ?? []).flatMap((s) => s.icons ?? [])]) {
      expect(existsSync(`public${icon.src}`), icon.src).toBe(true);
    }
  });
});

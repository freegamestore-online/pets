/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const look = { display: "standalone", background_color: "#161a13", theme_color: "#2f8f83", orientation: "any", min_viewport_width: 320 };
const icons = (name: string) => [
  { src: `/${name}.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" },
  { src: `/${name}-192.png`, sizes: "192x192", type: "image/png", purpose: "any maskable" },
  { src: `/${name}-512.png`, sizes: "512x512", type: "image/png", purpose: "any maskable" },
];

/** One manifest per home screen copy and animal, so phones treat each copy as an app of its own. See src/game/copy.ts. */
const copies = (): Plugin => ({
  name: "pet-copies",
  apply: "build",
  generateBundle() {
    const kinds: [string, string][] = [["", "Pet"], ["dog", "Dog"], ["cat", "Cat"], ["rabbit", "Rabbit"], ["hamster", "Hamster"], ["fish", "Goldfish"], ["budgie", "Budgie"], ["guinea", "Guinea pig"], ["tortoise", "Tortoise"], ["parrot", "Parrot"], ["pony", "Pony"]];
    for (let n = 1; n <= 20; n++)
      for (const [kind, label] of kinds) {
        const scope = `/pet/${n}/`;
        const source = JSON.stringify({ id: scope, name: `My ${label}`, short_name: `My ${label}`, description: `Look after your pet ${label === "Pet" ? "" : label.toLowerCase()}`.trim() + ".", start_url: kind ? `${scope}?pet=${kind}` : scope, scope, ...look, icons: icons(kind || "icon") });
        this.emitFile({ type: "asset", fileName: "copies/" + n + (kind && "-" + kind) + ".webmanifest", source });
      }
  },
});

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    copies(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2,wasm,json}"],
        navigateFallbackDenylist: [/\.json$/],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-stylesheets",
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      // Every value is written out and no comment sits inside, because FreeGameStore reads this block as text.
      // min_viewport_width is a FreeGameStore field, so the type is widened to let it through.
      manifest: {
        name: "Pets",
        short_name: "Pets",
        description: "Choose one of ten pets and learn to look after her: feed her, change her water, play, train her and keep her well.",
        start_url: "/",
        display: "standalone",
        orientation: "any",
        min_viewport_width: 320,
        background_color: "#161a13",
        theme_color: "#2f8f83",
        icons: [
          { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      } as Record<string, unknown>,
    }),
  ],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
  },
});

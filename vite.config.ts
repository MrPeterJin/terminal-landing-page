/// <reference types="vitest" />
/// <reference types="vite/client" />

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // public/site.webmanifest is the one manifest
      manifest: false,
      workbox: {
        // The page itself is never served from the precache: a deploy shows on
        // the next visit, and the cached copy is only an offline fallback.
        globPatterns: [
          "**/*.{js,css}",
          "slides/*.jpg",
          "favicon-*.png",
          "avatar.jpg",
          "hkust-view.jpg",
          "papers/*.jpg",
          "site.webmanifest",
        ],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "pages", networkTimeoutSeconds: 4 },
          },
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        // sw-refresh.js claims the pages itself, after noting which were stale
        clientsClaim: false,
        importScripts: ["sw-refresh.js"],
      },
    }),
  ],
  test: {
    globals: true,
    environment: "jsdom",
    css: false,
    setupFiles: "./src/test/setup.ts",
  },
});

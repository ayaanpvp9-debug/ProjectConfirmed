import { defineConfig } from "vite";

/**
 * Identifies the exact deploy. Shows up as `window.__academiaBuild` in the
 * browser console, which is the quickest way to tell whether the page you are
 * looking at is the version you just deployed.
 */
const BUILD_ID =
  (process.env.RENDER_GIT_COMMIT ?? "").slice(0, 7) ||
  new Date().toISOString().slice(0, 16).replace("T", " ");

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    // Required so the proxied Arena preview host is accepted.
    allowedHosts: true,
    // The sandbox preview is proxied through HTTPS on another host, so the
    // default HMR socket cannot reliably attach. Disable it for clean consoles;
    // re-enable locally if you prefer hot reload.
    hmr: false,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    allowedHosts: true,
  },
  build: {
    // es2017 keeps optional chaining/`??` out of the output so an older phone
    // browser cannot fail to *parse* the bundle — a syntax error there produces
    // a completely blank page with no console message at all.
    target: "es2017",
    sourcemap: false,
  },
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
});

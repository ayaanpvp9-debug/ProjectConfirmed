/**
 * Ayaan Academia · application bootstrap
 *
 * Flow: public introduction page → authentication → workspace.
 * Visitors can read the landing page without an account; "Get Started" opens
 * the auth screen, or the workspace directly when a session already exists.
 */
import "./styles/base.css";
import "./styles/auth.css";
import "./styles/shell.css";
import "./styles/views.css";
import "./styles/landing.css";

import { supabase, fetchProfile } from "./lib/supabase.js";
import { renderAuth } from "./auth/authView.js";
import { renderLanding } from "./landing/landingView.js";
import { mountWorkspace } from "./app/shell.js";
import { gsap, prefersReduced, ambientBackground, applyMotionDataset } from "./lib/motion.js";
import { toast } from "./ui/toast.js";
import { setProfile, setSession } from "./lib/store.js";
import { brandMark } from "./ui/brand.js";
import { esc } from "./lib/dom.js";
import { APP } from "./lib/config.js";

const app = document.getElementById("app");
if (app) app.setAttribute("aria-busy", "true");

/**
 * Tells the inline watchdog in index.html that the bundle really started.
 * If it is still missing after a few seconds, the module never ran at all.
 */
window.__academiaBooted = true;
try {
  window.__academiaBuild = __BUILD_ID__;
} catch {
  window.__academiaBuild = "dev";
}

/**
 * The first screen needs a network round-trip for the session, so the page is
 * never left empty while that happens — a splash is painted immediately and the
 * landing page replaces it when it is ready.
 */
function renderSplash() {
  if (!app) return;
  app.innerHTML = `
    <div class="boot-splash" role="status" aria-live="polite">
      ${brandMark(52, { animated: true })}
      <p class="boot-splash__title">${esc(APP.name)}</p>
      <p class="boot-splash__hint">Loading your workspace…</p>
      <span class="boot-splash__bar skeleton" aria-hidden="true"></span>
    </div>`;
}

/** Resolves to `null` instead of hanging when the network stalls. */
function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    Promise.resolve(promise)
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

/** Last resort: explain the problem on the page instead of showing nothing. */
function showBootFailure(error) {
  if (!app) return;
  const message = error?.message ? String(error.message) : String(error ?? "Unknown error");
  app.setAttribute("aria-busy", "false");
  app.innerHTML = `
    <div class="boot-failure" role="alert">
      <p class="boot-failure__title">${esc(APP.name)} couldn’t start</p>
      <p class="boot-failure__text">
        Something interrupted the page while it was loading. Check your connection, then reload.
      </p>
      <pre class="boot-failure__detail">${esc(message)}</pre>
      <button class="btn btn--primary" type="button" id="boot-reload">Reload</button>
    </div>`;
  app.querySelector("#boot-reload")?.addEventListener("click", () => window.location.reload());
}

/** Shared SVG gradients referenced by rings, charts and the brand mark. */
function injectSvgDefs() {
  const holder = document.createElement("div");
  holder.setAttribute("aria-hidden", "true");
  holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  holder.innerHTML = `
    <svg width="0" height="0" focusable="false">
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#3861e8"/>
          <stop offset="0.55" stop-color="#6b52e8"/>
          <stop offset="1" stop-color="#8a5cf0"/>
        </linearGradient>
        <linearGradient id="mintGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0b7a5a"/>
          <stop offset="1" stop-color="#0f766e"/>
        </linearGradient>
        <linearGradient id="amberGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#d97706"/>
          <stop offset="1" stop-color="#b45309"/>
        </linearGradient>
        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="rgba(56,97,232,0.95)"/>
          <stop offset="1" stop-color="rgba(56,97,232,0.18)"/>
        </linearGradient>
      </defs>
    </svg>`;
  document.body.appendChild(holder);
}

let mode = "boot"; // boot → landing → auth → app
let workspaceHandle = null;
let landingHandle = null;

/* Public introduction page — always the first screen, signed in or not. */
async function showLanding() {
  mode = "landing";
  workspaceHandle?.destroy?.();
  workspaceHandle = null;
  landingHandle?.();
  landingHandle = null;

  app.setAttribute("aria-busy", "false");
  renderSplash();
  window.scrollTo(0, 0);

  // A stalled session check must not block the page: after 4 s we assume
  // "signed out" and show the landing page, which works without an account.
  const result = await withTimeout(supabase.auth.getSession(), 4000);
  const signedIn = Boolean(result?.data?.session?.user);

  landingHandle = renderLanding(app, {
    signedIn,
    onGetStarted: handleGetStarted,
    onSignIn: () => showAuth(),
    onCreateAccount: () => showAuth({ initial: "register" }),
  });
}

/**
 * "Get Started" — a returning, still-signed-in student skips the login form and
 * lands straight in the workspace; everyone else gets the auth screen.
 */
async function handleGetStarted() {
  const result = await withTimeout(supabase.auth.getSession(), 6000);
  const session = result?.data?.session ?? null;

  if (session?.user) {
    try {
      await startApp(session.user);
    } catch (error) {
      console.warn("[ayaan-academia] workspace restore failed", error);
      await supabase.auth.signOut().catch(() => {});
      await showAuth();
      return;
    }
    if (mode === "app" || mode === "auth") return;
  }

  await showAuth();
}

async function showAuth({ initial = "login" } = {}) {
  mode = "auth";
  landingHandle?.();
  landingHandle = null;
  workspaceHandle?.destroy?.();
  workspaceHandle = null;
  app.setAttribute("aria-busy", "false");
  app.innerHTML = "";
  window.scrollTo(0, 0);
  renderAuth(app, {
    initial,
    onAuthed: async (user) => {
      try {
        await startApp(user);
      } catch (error) {
        console.error(error);
        toast.error("Could not open your workspace", error.message);
      }
    },
  });
}

async function startApp(user) {
  const profile = await fetchProfile(user.id);
  if (!profile) {
    await supabase.auth.signOut();
    toast.error("Profile missing", "That account has no student profile. Please register again.");
    await showAuth();
    return;
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  setSession(session);
  setProfile(profile);
  mode = "app";
  landingHandle?.();
  landingHandle = null;

  app.setAttribute("aria-busy", "false");
  window.scrollTo(0, 0);
  app.innerHTML = "";
  workspaceHandle = await mountWorkspace(app, {
    profile,
    onSignOut: async () => {
      await supabase.auth.signOut();
      history.replaceState(null, "", location.pathname);
      workspaceHandle?.destroy?.();
      workspaceHandle = null;
      // the SIGNED_OUT listener may already have swapped to the auth screen
      if (mode !== "auth") await showAuth();
      toast.info("Signed out", "Your work is saved to your account.");
    },
  });

  if (!prefersReduced()) {
    gsap.fromTo(
      app.querySelector(".workspace"),
      { opacity: 0 },
      { opacity: 1, duration: 0.6, ease: "power2.out" },
    );
  }
}

async function boot() {
  renderSplash();
  injectSvgDefs();
  applyMotionDataset();
  ambientBackground();

  try {
    // Sessions no longer auto-open the workspace: the introduction page is the
    // first screen for everyone, and "Get Started" decides where to go.
    await showLanding();
  } catch (error) {
    console.error("[ayaan-academia] boot failed", error);
    try {
      await showAuth();
    } catch (authError) {
      console.error("[ayaan-academia] auth screen failed", authError);
      showBootFailure(authError ?? error);
    }
  }

  app.removeAttribute("aria-busy");
}

supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT" && mode === "app") {
    workspaceHandle?.destroy?.();
    workspaceHandle = null;
    showAuth();
  }
});

function reportFailure(error) {
  console.error("[ayaan-academia]", error);
  // Only take over the screen if nothing has been painted — a failed background
  // request must never wipe a working page.
  if (app && app.childElementCount === 0) showBootFailure(error);
}

window.addEventListener("error", (event) => reportFailure(event.error ?? event.message));

window.addEventListener("unhandledrejection", (event) => reportFailure(event.reason));

boot();

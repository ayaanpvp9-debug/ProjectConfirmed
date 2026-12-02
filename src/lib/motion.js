/**
 * Ayaan Academia motion engine.
 * Every animated moment in the app routes through here, which keeps the motion
 * language consistent and gives one place to change the timings.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { TextPlugin } from "gsap/TextPlugin";
gsap.registerPlugin(ScrollTrigger, Flip, TextPlugin);

/**
 * Motion is always full: the app no longer offers a "reduce motion" switch and
 * does not downgrade itself based on the operating-system preference.
 *
 * The helper is kept because every animation asks it first — that is the single
 * place to reintroduce an opt-out later without touching the rest of the system.
 */
export function prefersReduced() {
  return false;
}

export function applyMotionDataset() {
  document.documentElement.dataset.motion = "full";
  gsap.defaults({ ease: "power3.out" });
  gsap.ticker.lagSmoothing(320, 33);
}

applyMotionDataset();

/** Scale a duration to 0 when reduced motion is requested. */
export const dur = (value) => (prefersReduced() ? 0.001 : value);

export { gsap, ScrollTrigger, Flip };

/* ---------------------------------------------------------------- splitting */
/**
 * Split an element's text into per-character spans (keeps word grouping so
 * lines never break mid-word). Returns the character elements.
 */
export function splitChars(element, { words = true } = {}) {
  if (!element) return [];
  const text = element.textContent ?? "";
  element.textContent = "";
  const chars = [];
  const chunks = text.split(/(\s+)/);

  chunks.forEach((chunk) => {
    if (!chunk) return;
    if (!chunk.trim()) {
      element.appendChild(document.createTextNode(" "));
      return;
    }
    const host = document.createElement("span");
    host.className = words ? "word" : "char";
    if (!words) {
      host.textContent = chunk;
      element.appendChild(host);
      chars.push(host);
      return;
    }
    Array.from(chunk).forEach((character) => {
      const span = document.createElement("span");
      span.className = "char";
      span.textContent = character;
      host.appendChild(span);
      chars.push(span);
    });
    element.appendChild(host);
  });

  return chars;
}

/** Character-by-character reveal. */
export function revealChars(element, { delay = 0, stagger = 0.018, duration = 0.85, y = 26 } = {}) {
  const chars = splitChars(element);
  if (!chars.length) return gsap.timeline();
  if (prefersReduced()) {
    gsap.set(chars, { opacity: 1, y: 0 });
    return gsap.timeline();
  }
  return gsap.fromTo(
    chars,
    { yPercent: 118, opacity: 0, rotate: 3 },
    {
      yPercent: 0,
      opacity: 1,
      rotate: 0,
      duration,
      delay,
      stagger,
      ease: "expo.out",
    },
  );
}

export function revealLines(elements, { stagger = 0.09, y = 22, delay = 0, duration = 0.8 } = {}) {
  const list = Array.isArray(elements) ? elements : [elements];
  if (!list.length) return gsap.timeline();
  if (prefersReduced()) {
    gsap.set(list, { opacity: 1, y: 0 });
    return gsap.timeline();
  }
  return gsap.fromTo(
    list,
    { opacity: 0, y },
    { opacity: 1, y: 0, duration, delay, stagger, ease: "expo.out" },
  );
}

/* ---------------------------------------------------------------- numbers */
export function countTo(element, value, { duration = 1.1, decimals = 0, suffix = "", prefix = "" } = {}) {
  if (!element) return;
  const target = Number(value) || 0;
  const formatter = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (prefersReduced()) {
    element.textContent = `${prefix}${formatter.format(target)}${suffix}`;
    return;
  }

  const state = { value: 0 };
  gsap.to(state, {
    value: target,
    duration,
    ease: "power2.out",
    onUpdate: () => {
      element.textContent = `${prefix}${formatter.format(state.value)}${suffix}`;
    },
    onComplete: () => {
      element.textContent = `${prefix}${formatter.format(target)}${suffix}`;
    },
  });
}

/** Animate a horizontal progress bar (width %) plus an optional label. */
export function animateBar(fillEl, percent, { duration = 1.2, labelEl = null, from = 0 } = {}) {
  if (!fillEl) return gsap.timeline();
  const to = Math.max(0, Math.min(100, percent));
  const tl = gsap.timeline();

  if (prefersReduced()) {
    gsap.set(fillEl, { width: `${to}%` });
    if (labelEl) labelEl.textContent = `${Math.round(to)}%`;
    return tl;
  }

  tl.fromTo(
    fillEl,
    { width: `${from}%` },
    {
      width: `${to}%`,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        if (labelEl) {
          const current = Number.parseFloat(fillEl.style.width) || 0;
          labelEl.textContent = `${Math.round(current)}%`;
        }
      },
    },
  );

  tl.fromTo(
    fillEl,
    { boxShadow: "0 0 0 rgba(120,150,255,0)" },
    { boxShadow: "0 0 30px rgba(120,150,255,0.55)", duration: 0.4, yoyo: true, repeat: 1 },
    0,
  );

  return tl;
}

/* ---------------------------------------------------------------- magnetic */
/** Magnetic pointer-follow for premium buttons (desktop pointers only). */
export function magnetic(element, { strength = 0.32, scale = 1.02 } = {}) {
  if (!element) return () => {};
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (prefersReduced() || !fine.matches) return () => {};

  const label = element.querySelector(".btn__label") ?? element;
  const xTo = gsap.quickTo(element, "x", { duration: 0.5, ease: "power3.out" });
  const yTo = gsap.quickTo(element, "y", { duration: 0.5, ease: "power3.out" });
  const lxTo = gsap.quickTo(label, "x", { duration: 0.7, ease: "power3.out" });
  const lyTo = gsap.quickTo(label, "y", { duration: 0.7, ease: "power3.out" });

  const onMove = (event) => {
    const rect = element.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    xTo(dx * strength);
    yTo(dy * strength);
    lxTo(dx * strength * 0.35);
    lyTo(dy * strength * 0.35);
  };

  const onEnter = () => gsap.to(element, { scale, duration: 0.35, ease: "power3.out" });
  const onLeave = () => {
    xTo(0);
    yTo(0);
    lxTo(0);
    lyTo(0);
    gsap.to(element, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.6)" });
  };

  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerenter", onEnter);
  element.addEventListener("pointerleave", onLeave);

  return () => {
    element.removeEventListener("pointermove", onMove);
    element.removeEventListener("pointerenter", onEnter);
    element.removeEventListener("pointerleave", onLeave);
  };
}

export function magnetiseAll(root = document) {
  root.querySelectorAll("[data-magnetic]").forEach((el) => magnetic(el));
}

/* ---------------------------------------------------------------- svg */
/** Draw SVG strokes in sequence (brand marks, rings, charts). */
export function drawStrokes(targets, { duration = 1.4, stagger = 0.12, delay = 0.1 } = {}) {
  const list = Array.from(targets ?? []);
  if (!list.length) return gsap.timeline();
  if (prefersReduced()) return gsap.timeline();
  return gsap.fromTo(
    list,
    { strokeDasharray: 400, strokeDashoffset: 400, opacity: 0 },
    {
      strokeDashoffset: 0,
      opacity: 1,
      duration,
      delay,
      stagger,
      ease: "power2.inOut",
    },
  );
}

export function pulseOnce(element, { color = "rgba(123,241,197,0.35)" } = {}) {
  if (!element || prefersReduced()) return;
  gsap.fromTo(
    element,
    { boxShadow: `0 0 0 0 ${color}` },
    { boxShadow: "0 0 0 16px rgba(123,241,197,0)", duration: 0.9, ease: "power2.out" },
  );
}

/* ---------------------------------------------------------------- ambient */
export function ambientBackground() {
  if (prefersReduced()) return;
  const blobs = document.querySelectorAll(".aurora");
  blobs.forEach((blob, index) => {
    gsap.to(blob, {
      x: `random(-90, 90)`,
      y: `random(-70, 70)`,
      scale: `random(0.9, 1.15)`,
      duration: 22 + index * 5,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      delay: index * 1.5,
    });
  });
}

/* ---------------------------------------------------------------- scroll */
export function killScrollTriggers() {
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
}

/**
 * Reveal panels as they scroll into the workspace viewport.
 * Uses the inner scroll container so ScrollTrigger stays in sync.
 */
export function scrollReveal(targets, { y = 26, stagger = 0.07, start = "top 92%" } = {}) {
  const list = Array.from(targets ?? []);
  if (!list.length) return;

  if (prefersReduced()) {
    gsap.set(list, { opacity: 1, y: 0 });
    return;
  }

  const scroller = document.querySelector("#view-scroll");
  list.forEach((element) => {
    gsap.set(element, { opacity: 0, y });
    ScrollTrigger.create({
      trigger: element,
      scroller: scroller || undefined,
      start,
      once: true,
      onEnter: () =>
        gsap.to(element, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          delay: (list.indexOf(element) % 4) * stagger,
          ease: "expo.out",
          overwrite: "auto",
        }),
    });
  });
  ScrollTrigger.refresh();
}

/* ------------------------------------------------------------------ presence */
/**
 * Thin progress rail driven by the window scroll. Writes a transform only, so it
 * costs one compositor property per frame.
 */
export function scrollProgress(element) {
  if (!element) return () => {};
  const setScale = gsap.quickSetter(element, "scaleX");
  let frame = 0;

  const paint = () => {
    frame = 0;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    setScale(ratio || 0.001);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };

  paint();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/**
 * A soft light that trails the pointer. Desktop pointers only, and it never
 * intercepts clicks — it is a decorative layer sitting behind the content.
 */
export function cursorGlow(layer, { duration = 0.55, size = 360 } = {}) {
  if (!layer) return () => {};
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (prefersReduced() || !fine.matches) return () => {};

  layer.style.width = `${size}px`;
  layer.style.height = `${size}px`;
  const xTo = gsap.quickTo(layer, "x", { duration, ease: "power3.out" });
  const yTo = gsap.quickTo(layer, "y", { duration, ease: "power3.out" });
  let visible = false;

  const onMove = (event) => {
    if (!visible) {
      visible = true;
      gsap.to(layer, { opacity: 1, duration: 0.6, ease: "power2.out" });
    }
    xTo(event.clientX - size / 2);
    yTo(event.clientY - size / 2);
  };
  const onLeave = () => {
    visible = false;
    gsap.to(layer, { opacity: 0, duration: 0.4 });
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);

  return () => {
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    gsap.killTweensOf(layer);
  };
}

/* ------------------------------------------------------------------- 3D tilt */
/**
 * Pointer-reactive card tilt with a spotlight coordinate published as CSS
 * variables (--mx / --my) for the highlight gradient in the stylesheet.
 */
export function tilt(elements, { max = 6, lift = 6, scale = 1.012 } = {}) {
  const list = Array.from(elements ?? []);
  if (!list.length || prefersReduced()) return () => {};
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!fine.matches) return () => {};

  const teardowns = list.map((element) => {
    const rx = gsap.quickTo(element, "rotationX", { duration: 0.5, ease: "power3.out" });
    const ry = gsap.quickTo(element, "rotationY", { duration: 0.5, ease: "power3.out" });
    const mx = gsap.quickSetter(element, "--mx", "%");
    const my = gsap.quickSetter(element, "--my", "%");

    const onMove = (event) => {
      const rect = element.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      mx(px * 100);
      my(py * 100);
      ry((px - 0.5) * max * 2);
      rx((0.5 - py) * max * 2);
    };
    const onEnter = () => {
      element.dataset.pointer = "on";
      gsap.to(element, { scale, duration: 0.45, ease: "power3.out" });
    };
    const onLeave = () => {
      element.dataset.pointer = "off";
      rx(0);
      ry(0);
      gsap.to(element, { scale: 1, duration: 0.6, ease: "power3.out" });
    };

    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerenter", onEnter);
    element.addEventListener("pointerleave", onLeave);
    element.style.setProperty("--lift", `${lift}px`);

    return () => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerenter", onEnter);
      element.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(element);
    };
  });

  return () => teardowns.forEach((fn) => fn());
}

/* ---------------------------------------------------------------- parallax */
/** Runs `callback` once, as soon as the element is on screen (or right away). */
function whenInView(element, callback, { threshold = 0.08, margin = "-4% 0px" } = {}) {
  if (!element) return () => {};

  const inViewport = () => {
    const box = element.getBoundingClientRect();
    const viewport = window.innerHeight || 0;
    // Ignore a box with no size: nothing can intersect it, so waiting for an
    // observer would leave the element hidden forever.
    if (!box.width && !box.height) return false;
    return box.top < viewport * 0.94 && box.bottom > 0;
  };

  if (inViewport() || typeof IntersectionObserver !== "function") {
    callback();
    return () => {};
  }

  let settled = false;
  let frame = 0;
  let settleTimer = 0;

  const stopWatching = () => {
    observer.disconnect();
    window.removeEventListener("scroll", queueCheck);
    window.removeEventListener("resize", queueCheck);
    window.removeEventListener("load", queueCheck);
    if (settleTimer) window.clearTimeout(settleTimer);
    if (frame) window.cancelAnimationFrame(frame);
  };

  const fire = () => {
    if (settled) return;
    settled = true;
    stopWatching();
    callback();
  };

  const check = () => {
    frame = 0;
    if (!settled && inViewport()) fire();
  };

  function queueCheck() {
    if (frame || settled) return;
    frame = window.requestAnimationFrame(check);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) fire();
    },
    { threshold, rootMargin: margin },
  );
  observer.observe(element);

  // Belt and braces. An element whose own `clip-path` hides it can be reported
  // by the observer as never intersecting, and a page restored mid-scroll can
  // skip the event that would have revealed it. Geometry is the source of
  // truth, so re-check it on scroll, resize, load and once shortly after mount.
  window.addEventListener("scroll", queueCheck, { passive: true });
  window.addEventListener("resize", queueCheck, { passive: true });
  window.addEventListener("load", queueCheck, { passive: true });
  settleTimer = window.setTimeout(check, 900);

  return stopWatching;
}

/**
 * Gentle depth: the element drifts as its section crosses the viewport.
 * `distance` is the total travel in pixels across the full scroll range.
 *
 * A single rAF-throttled scroll handler drives every parallax element, which is
 * far cheaper than one scroll listener (or one ScrollTrigger) each.
 */
export function parallax(elements, { distance = 60 } = {}) {
  const list = Array.from(elements ?? []);
  if (!list.length || prefersReduced()) return () => {};

  const setters = list.map((element) => gsap.quickSetter(element, "y", "px"));
  let frame = 0;

  const paint = () => {
    frame = 0;
    const viewport = window.innerHeight || 1;
    list.forEach((element, index) => {
      const rect = element.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (viewport - rect.top) / (viewport + rect.height)));
      setters[index]((progress - 0.5) * -distance);
    });
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };

  paint();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    list.forEach((element) => gsap.killTweensOf(element));
  };
}

/* ------------------------------------------------------------- masked reveal */
/**
 * Editorial image reveal: the frame wipes open while the picture inside settles
 * back from a slight zoom. Used for the carousel and the photo strip.
 */
export function maskReveal(elements, { stagger = 0.12, duration = 1.1, zoom = 1.14 } = {}) {
  const list = Array.from(elements ?? []);
  if (!list.length) return () => {};

  if (prefersReduced()) {
    gsap.set(list, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)" });
    return () => {};
  }

  gsap.set(list, { clipPath: "inset(0% 0% 100% 0%)" });

  const stops = list.map((element, index) =>
    whenInView(element, () => {
      gsap
        .timeline({ delay: index * stagger * 0.3 })
        .to(element, { clipPath: "inset(0% 0% 0% 0%)", duration, ease: "expo.out" })
        .fromTo(
          element.querySelectorAll("img"),
          { scale: zoom },
          { scale: 1, duration: duration + 0.4, ease: "expo.out" },
          0,
        );
    }),
  );

  return () => stops.forEach((stop) => stop());
}

/* ------------------------------------------------------------ stagger groups */
/**
 * One choreographed entrance per section, played once when the group first
 * reaches the viewport. Each section passes its own timing so no two sections
 * move the same way.
 */
export function staggerReveal(
  elements,
  {
    y = 28,
    x = 0,
    scale = 1,
    rotateX = 0,
    stagger = 0.08,
    duration = 0.9,
    delay = 0,
    from = "start",
    start = "top 86%",
    trigger = null,
  } = {},
) {
  const list = Array.from(elements ?? []);
  if (!list.length) return () => {};

  if (prefersReduced()) {
    gsap.set(list, { opacity: 1, x: 0, y: 0, scale: 1, rotateX: 0, clearProps: "transform" });
    return () => {};
  }

  const host = trigger ?? list[0].parentElement ?? list[0];
  gsap.set(list, { opacity: 0, y, x, scale, rotateX });

  // `start: "top 86%"` maps onto an observer root margin of the same size.
  const offset = Number.parseFloat(String(start).split(" ")[1]) || 86;
  const margin = `0px 0px -${Math.max(0, 100 - offset)}% 0px`;

  const stop = whenInView(
    host,
    () => {
      gsap.to(list, {
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotateX: 0,
        duration,
        delay,
        stagger: { each: stagger, from },
        ease: "expo.out",
        clearProps: "transform",
        onComplete: () => gsap.set(list, { transformPerspective: "none" }),
      });
    },
    { threshold: 0.05, margin },
  );

  return stop;
}

/**
 * Grow a decorative connector/rail from nothing as its section arrives.
 * Uses an IntersectionObserver rather than a ScrollTrigger: the rail is pure
 * decoration, so it should never be able to disturb layout-linked triggers.
 */
export function drawRule(element, { axis = "y", duration = 1.1 } = {}) {
  if (!element) return () => {};
  const key = axis === "y" ? "scaleY" : "scaleX";

  if (prefersReduced()) {
    gsap.set(element, { [key]: 1 });
    return () => {};
  }

  gsap.set(element, { [key]: 0 });

  if (typeof IntersectionObserver !== "function") {
    gsap.set(element, { [key]: 1 });
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      gsap.to(element, { [key]: 1, duration, ease: "expo.out" });
    },
    { threshold: 0.15 },
  );
  observer.observe(element.parentElement ?? element);

  return () => observer.disconnect();
}

/** Swap a sticky header into its compact, elevated state once the page moves. */
export function observeScrolled(element, { threshold = 18, attribute = "data-scrolled" } = {}) {
  if (!element) return () => {};
  let frame = 0;
  const paint = () => {
    frame = 0;
    element.setAttribute(attribute, window.scrollY > threshold ? "true" : "false");
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };
  paint();
  window.addEventListener("scroll", schedule, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
  };
}

/* ---------------------------------------------------------------- transitions */
/** Entrance choreography used whenever a workspace view mounts. */
export function enterView(root) {
  if (!root) return gsap.timeline();
  const head = root.querySelectorAll(".page-head, .hw-progress, .panel, .kpi, .subject-card, .book-card, .session, .test-row");
  if (prefersReduced()) {
    gsap.set(head, { opacity: 1, y: 0 });
    return gsap.timeline();
  }

  const tl = gsap.timeline();
  tl.fromTo(
    root,
    { opacity: 0 },
    { opacity: 1, duration: 0.35, ease: "power2.out" },
  ).fromTo(
    head,
    { opacity: 0, y: 24, scale: 0.995 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.8,
      stagger: { each: 0.045, from: "start" },
      ease: "expo.out",
      clearProps: "transform",
    },
    "-=0.15",
  );

  return tl;
}

/** Fade a container out; returns a promise so routing can await it. */
export function exitView(element) {
  if (!element) return Promise.resolve();
  if (prefersReduced()) return Promise.resolve();
  return new Promise((resolve) => {
    gsap.to(element, {
      opacity: 0,
      y: -14,
      duration: 0.24,
      ease: "power2.in",
      onComplete: resolve,
    });
  });
}

/** FLIP a layout change (e.g. filtering assignment cards). */
export function flipLayout(container, mutate) {
  if (!container || prefersReduced()) {
    mutate();
    return;
  }
  const state = Flip.getState(container.children);
  mutate();
  Flip.from(state, {
    duration: 0.55,
    ease: "power3.out",
    stagger: 0.015,
    absolute: true,
    scale: true,
    onEnter: (els) =>
      gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.45 }),
    onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.25 }),
  });
}

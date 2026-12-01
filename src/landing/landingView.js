/**
 * Public landing page.
 *
 * The sales pitch for the workspace: one screen at a time, editorial layout,
 * real product surfaces rather than a wall of feature cards. Every control here
 * either navigates, scrolls, or changes what is on screen — nothing is
 * decorative-but-dead.
 *
 * Layout map:
 *   hero            headline + a working dashboard preview
 *   marquee         the subjects the workspace actually covers
 *   story           the problem it solves
 *   rows            five features, each with a small product surface
 *   tour            tabbed product walkthrough (tests / planner / notebooks)
 *   studio          notebook builder: covers, paper, highlights, word count
 *   inside          carousel of real study photography
 *   steps           login → study → track
 *   reasons         why it is built this way, with honest product facts
 *   close + footer
 */
import { icon } from "../lib/icons.js";
import { esc } from "../lib/dom.js";
import { brandBlock } from "../ui/brand.js";
import {
  gsap,
  prefersReduced,
  magnetic,
  revealChars,
  killScrollTriggers,
  scrollProgress,
  cursorGlow,
  observeScrolled,
  staggerReveal,
  maskReveal,
  drawRule,
  parallax,
  tilt,
  countTo,
  animateBar,
} from "../lib/motion.js";

const SUBJECTS = [
  "Mathematics",
  "Science",
  "English",
  "Social Science",
  "Hindi",
  "Sanskrit",
  "Computer Science",
];

const FEATURE_ROWS = [
  {
    id: "tests",
    kicker: "Practice",
    icon: "Target",
    title: "Mock tests that feel like the real paper",
    text: "Five subjects, a countdown that does not pause, a question palette for jumping around, and marking for review. Answers are graded on the server, and the solution for each question unlocks only after you submit.",
    points: ["Countdown + palette", "Server-side grading", "Solutions after submit"],
  },
  {
    id: "homework",
    kicker: "Homework",
    icon: "ClipboardCheck",
    title: "Every assignment, with a deadline you can see",
    text: "Log what the teacher set, tag the subject, set priority and a due date. The dashboard counts down what is due tomorrow, so nothing is discovered at 9pm the night before.",
    points: ["Subjects + priority", "Due-date countdown", "Completed history"],
  },
  {
    id: "planner",
    kicker: "The week",
    icon: "CalendarDays",
    title: "A study plan you actually finish",
    text: "Block out sessions for the week, tick them off as they happen, and watch the completion bar move. The planner is the difference between an intention and a timetable.",
    points: ["Weekly sessions", "Tick-off progress", "Adjust in seconds"],
  },
  {
    id: "progress",
    kicker: "Progress",
    icon: "ChartLine",
    title: "A record built only from your own work",
    text: "Scores, subject splits and accuracy come from the attempts you submit — not from invented streaks. When the picture is honest, it is useful: you can see which subject is actually behind.",
    points: ["Attempt history", "Subject breakdown", "No invented data"],
  },
  {
    id: "notebooks",
    kicker: "Notebooks",
    icon: "NotebookPen",
    title: "A notebook that saves every word as you type",
    text: "Unlimited notebooks with their own covers and icons, pages you can reorder, and a real rich-text canvas: headings, highlights, checklists, tables and formulas of working. Autosave runs behind the page, so a refresh is never a lost evening.",
    points: ["Autosave + save status", "Highlights & checklists", "Search inside pages"],
  },
];

const STEPS = [
  {
    icon: "KeyRound",
    title: "Sign in",
    text: "One username, one password. Your notebooks, homework and test history are already where you left them.",
    note: "Private to your account",
  },
  {
    icon: "BookOpen",
    title: "Study",
    text: "Open a notebook and write, add the week's homework, block out revision, and open an NCERT chapter without leaving the page.",
    note: "Everything in one workspace",
  },
  {
    icon: "ChartColumn",
    title: "Track it",
    text: "Take a mock test, then read the honest version of how it went: score, accuracy, and the subjects that need the next hour.",
    note: "Numbers from your own attempts",
  },
];

const REASONS = [
  {
    title: "One place, not six tabs",
    text: "Homework, notes, revision and practice sit in the same sidebar. The evening starts with work instead of a decision.",
  },
  {
    title: "Nothing is invented",
    text: "Every figure on the dashboard is computed from records you created. No placeholder streaks, no colourful fiction.",
  },
  {
    title: "Written for Indian classrooms",
    text: "Five exam subjects, NCERT chapters organised by class, and a planner that understands a school week.",
  },
  {
    title: "Yours alone",
    text: "Notebooks and answers live behind row-level security, so your notes are only ever readable by your own account.",
  },
];

const COVERS = [
  { id: "ink", name: "Ink" },
  { id: "ocean", name: "Ocean" },
  { id: "violet", name: "Violet" },
  { id: "mint", name: "Mint" },
  { id: "amber", name: "Amber" },
  { id: "rose", name: "Rose" },
];

const HIGHLIGHTS = [
  { id: "butter", name: "Butter" },
  { id: "mint", name: "Mint" },
  { id: "sky", name: "Sky" },
  { id: "rose", name: "Rose" },
  { id: "lilac", name: "Lilac" },
];

const PAPERS = [
  { id: "plain", name: "Plain" },
  { id: "ruled", name: "Ruled" },
  { id: "grid", name: "Grid" },
  { id: "dotted", name: "Dotted" },
];

const SLIDES = [
  {
    src: "/images/study-desk.jpg",
    alt: "A student in a cream sweater writing in a notebook at a white desk beside a sunlit window.",
    tag: "01 — Focused practice",
    title: "One subject, one hour, one clear next step.",
    text: "Homework, deadlines and revision sit in the same place, so the evening starts with work instead of decisions.",
    width: 1376,
    height: 768,
    position: "50% 50%",
  },
  {
    src: "/images/study-tablet.jpg",
    alt: "A hand drawing a geometry diagram with a stylus on a tablet, on a bright white desk.",
    tag: "02 — Practice on screen",
    title: "Draw it, solve it, then check the working.",
    text: "Five subjects of timed mock tests with solutions that unlock only after you submit.",
    width: 1376,
    height: 768,
    position: "50% 50%",
  },
  {
    src: "/images/study-library.jpg",
    alt: "Three school students in uniform studying together at a sunlit library table.",
    tag: "03 — Built around school",
    title: "Textbooks by class, plans by week.",
    text: "A class-wise NCERT library and a study planner that follow the syllabus you actually have.",
    width: 1376,
    height: 768,
    position: "50% 42%",
  },
  {
    src: "/images/study-planner.jpg",
    alt: "Hands filling a weekly planner on a white desk with tea, pastel sticky notes and a small plant.",
    tag: "04 — The week, mapped",
    title: "Sunday planning that survives Monday.",
    text: "Block out study sessions once and the planner keeps the week honest, one day at a time.",
    width: 1376,
    height: 768,
    position: "50% 50%",
  },
  {
    src: "/images/study-lab.jpg",
    alt: "Two students in white lab coats and safety glasses working with a microscope in a bright science lab.",
    tag: "05 — Science, hands on",
    title: "Curiosity has a paper to show for it.",
    text: "Science and Computer Science papers reward careful working, not guesswork — and every mark is explained.",
    width: 1376,
    height: 768,
    position: "50% 45%",
  },
  {
    src: "/images/study-classroom.jpg",
    alt: "A teacher explaining a diagram at a whiteboard while students take notes in a bright classroom.",
    tag: "06 — Ready for class",
    title: "Walk in knowing what was covered.",
    text: "Yesterday's homework, this week's chapters and the next test all line up before the bell rings.",
    width: 1376,
    height: 768,
    position: "55% 50%",
  },
];

const MOMENTS = [
  {
    src: "/images/moment-notes.jpg",
    alt: "Overhead view of a blank notebook, pastel highlighters, a pencil and paper clips on a white desk.",
    label: "Desk notes",
    text: "Highlighters, flashcards and one honest to-do list.",
    width: 1200,
    height: 896,
  },
  {
    src: "/images/moment-team.jpg",
    alt: "Two students laughing while they work through notebooks and a laptop at a bright table.",
    label: "Library table",
    text: "Two students stuck on the same question, working it out together.",
    width: 1200,
    height: 896,
  },
  {
    src: "/images/moment-reading.jpg",
    alt: "A student reading a textbook on the grass under a tree on a sunny campus lawn.",
    label: "Between classes",
    text: "A chapter on the grass before the next period starts.",
    width: 1200,
    height: 896,
  },
];

/* ------------------------------------------------------------------ markup */

const railRow = (name, label, active = false) => `
  <span class="mock__rail-row ${active ? "is-active" : ""}">
    ${icon(name, { size: 13 })}<em>${esc(label)}</em>
  </span>`;

/**
 * Hand-drawn margin doodles. Every glyph is a single-stroke line drawing in a
 * 48×48 box: no fills, rounded caps, so it reads as pencil on paper rather than
 * as an icon set. They sit behind the hero copy and drift very slowly.
 */
const SKETCH_ART = {
  pencil: `
    <path d="M11 37 33 15l5 5L16 42l-6 1z"/>
    <path d="M33 15l3-3a4.2 4.2 0 0 1 6 6l-3 3"/>
    <path d="M16 32l6 6"/>
    <path d="M11 37l1 6 6-1"/>`,
  pen: `
    <path d="M14 34 34 14l8 8-20 20-9 1z"/>
    <path d="M34 14l4-4 8 8-4 4"/>
    <path d="M25 23l8 8"/>`,
  notebook: `
    <rect x="14" y="8" width="24" height="32" rx="2.5"/>
    <path d="M20 8v32"/>
    <path d="M8 14h6M8 20h6M8 26h6M8 32h6"/>
    <path d="M26 18h8M26 24h8M26 30h8"/>`,
  laptop: `
    <rect x="11" y="12" width="26" height="18" rx="2"/>
    <path d="M7 33h34l-2.5 4H9.5z"/>
    <path d="M20 37h8"/>`,
  ruler: `
    <g transform="rotate(-14 24 24)">
      <rect x="7" y="19" width="34" height="10" rx="1.6"/>
      <path d="M13 19v4M18 19v5M23 19v4M28 19v5M33 19v4"/>
    </g>`,
  eraser: `
    <g transform="rotate(-16 24 24)">
      <rect x="12" y="20" width="26" height="12" rx="3"/>
      <path d="M21 20v12"/>
    </g>`,
  paperclip: `
    <path d="M30 13v18a6 6 0 0 1-12 0V17a4 4 0 0 1 8 0v16a2 2 0 0 1-4 0V19"/>`,
  calculator: `
    <rect x="12" y="7" width="24" height="34" rx="3"/>
    <rect x="16" y="11" width="16" height="6" rx="1.4"/>
    <circle cx="18" cy="23" r="1"/><circle cx="24" cy="23" r="1"/><circle cx="30" cy="23" r="1"/>
    <circle cx="18" cy="29" r="1"/><circle cx="24" cy="29" r="1"/><circle cx="30" cy="29" r="1"/>
    <circle cx="18" cy="35" r="1"/><circle cx="24" cy="35" r="1"/><circle cx="30" cy="35" r="1"/>`,
  book: `
    <path d="M24 14c-4-3-9-4-14-3v22c5-1 10 0 14 3 4-3 9-4 14-3V11c-5-1-10 0-14 3z"/>
    <path d="M24 14v22"/>`,
  sparkle: `
    <path d="M24 10v9M24 29v9M10 24h9M29 24h9M15 15l5 5M33 33l-5-5M33 15l-5 5M15 33l5-5"/>`,
};

const SKETCHES = [
  { id: "pencil", side: "left", at: "0.5%", top: "16%", size: 46, rot: -16 },
  { id: "book", side: "left", at: "22%", top: "-3%", size: 30, rot: -7, blue: true },
  { id: "paperclip", side: "left", at: "8%", top: "5%", size: 30, rot: 9, blue: true },
  { id: "notebook", side: "left", at: "4%", top: "54%", size: 44, rot: -8 },
  { id: "eraser", side: "left", at: "14%", top: "84%", size: 30, rot: 12, blue: true },
  { id: "laptop", side: "right", at: "2%", top: "8%", size: 48, rot: 6 },
  { id: "sparkle", side: "right", at: "22%", top: "-4%", size: 26, rot: 0, blue: true },
  { id: "pen", side: "right", at: "12%", top: "40%", size: 38, rot: 15, blue: true },
  { id: "ruler", side: "right", at: "3%", top: "62%", size: 42, rot: -10 },
  { id: "calculator", side: "right", at: "15%", top: "86%", size: 34, rot: 8 },
];

/**
 * The headline is written once per typeface and the copies are stacked in the
 * same grid cell, so changing voice is only a visibility toggle: no text is
 * re-shaped, nothing reflows, and the page cannot jitter while it happens.
 * The hidden copies are `visibility: hidden`, which also keeps them out of the
 * accessibility tree — exactly one copy of the heading is ever announced.
 */
const HERO_FACES = [
  "display",
  "serif",
  "mono",
  "light",
  "playfair",
  "dm",
  "hand",
  "grotesk",
  "garamond",
];

const heroLine = ({ text, base, accent = false }) => {
  const copies = HERO_FACES.map((face) => {
    const isBase = face === base;
    const classes = ["hero__face", accent ? "hero__accent" : "", isBase ? "is-on" : ""]
      .filter(Boolean)
      .join(" ");
    const marker = isBase
      ? accent
        ? " data-hero-accent data-hero-base"
        : " data-hero-line data-hero-base"
      : "";
    return `<span class="${classes}" data-hero-face="${face}"${marker}>${text}</span>`;
  }).join("");

  return `<span class="hero__line hero__line--stack">${copies}</span>`;
};

const heroSketches = () => `
  <span class="hero__sketches" aria-hidden="true">
    ${SKETCHES.map(
      (sketch) => `
      <span class="sketch ${sketch.blue ? "sketch--blue" : ""}" data-sketch
            style="${sketch.side}:${sketch.at};top:${sketch.top};width:${sketch.size}px;height:${sketch.size}px;--sketch-rot:${sketch.rot}deg">
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SKETCH_ART[sketch.id]}</svg>
      </span>`,
    ).join("")}
  </span>`;

/** The hero product shot: a working-looking dashboard, built in markup. */
const dashboardMock = () => `
  <div class="mock" data-mock data-tilt>
    <div class="mock__chrome">
      <span class="mock__dots" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="mock__addr mono">ayaan-academia · dashboard</span>
      <span class="mock__sync mono">${icon("Cloud", { size: 11 })} synced</span>
    </div>
    <div class="mock__inner">
      <aside class="mock__rail" aria-hidden="true">
        <span class="mock__brand">${icon("GraduationCap", { size: 14 })}</span>
        ${railRow("LayoutDashboard", "Overview", true)}
        ${railRow("ClipboardCheck", "Homework")}
        ${railRow("NotebookPen", "Notebooks")}
        ${railRow("CalendarDays", "Planner")}
        ${railRow("Target", "Mock tests")}
        ${railRow("ChartLine", "Progress")}
      </aside>

      <div class="mock__pane">
        <div class="mock__head">
          <div class="mock__hello">
            <span class="mock__hi">Good evening, Ayaan</span>
            <span class="mock__sub mono">Thursday · 6 November</span>
          </div>
          <span class="mock__streak">${icon("Flame", { size: 12 })}<span>12-day streak</span></span>
        </div>

        <div class="mock__stats">
          <div class="mock__stat">
            <span class="mock__stat-label">Due tomorrow</span>
            <strong data-count-to="2">2</strong>
            <span class="mock__stat-note">assignments</span>
          </div>
          <div class="mock__stat">
            <span class="mock__stat-label">Planned this week</span>
            <strong data-count-to="6">6</strong>
            <span class="mock__stat-note">study sessions</span>
          </div>
          <div class="mock__stat">
            <span class="mock__stat-label">Best mock</span>
            <strong data-count-to="84" data-suffix="%">84%</strong>
            <span class="mock__stat-note">Science · 21 of 25</span>
          </div>
        </div>

        <div class="mock__cols">
          <div class="mock__panel">
            <div class="mock__panel-head"><span>Last 7 mock scores</span><span class="mono">%</span></div>
            <div class="mock__bars" aria-hidden="true">
              ${[62, 71, 58, 80, 74, 88, 84]
                .map(
                  (value, index) => `
                <span class="mock__bar">
                  <i data-bar="${value}" style="height:${value}%"></i>
                  <em class="mono">${index === 6 ? "now" : `0${index + 1}`}</em>
                </span>`,
                )
                .join("")}
            </div>
          </div>

          <div class="mock__panel">
            <div class="mock__panel-head"><span>Today</span><span class="mono">3 items</span></div>
            <ul class="mock__list">
              <li><span class="mock__tick">${icon("Check", { size: 9 })}</span><span>Maths — exercise 4.2</span></li>
              <li><span class="mock__tick mock__tick--live"></span><span>Notebook — Light: reflection</span></li>
              <li><span class="mock__tick"></span><span>Science revision · 6:30 pm</span></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>`;

const noteFloat = () => `
  <div class="hero-float hero-float--note" data-hero-float>
    <span class="hero-float__tag mono">Physics notebook</span>
    <p class="hero-float__line">Angle of incidence <mark class="hl hl--butter">equals the angle of reflection</mark></p>
    <span class="hero-float__meta">${icon("CheckCircle2", { size: 11 })} saved just now</span>
  </div>`;

const testFloat = () => `
  <div class="hero-float hero-float--test" data-hero-float>
    <span class="hero-float__tag mono">Mock test · Science</span>
    <p class="hero-float__q">A ray hits a mirror at 30°. The reflected ray is…</p>
    <div class="hero-float__opts">
      <span data-pick="a">A · 15°</span>
      <span class="is-picked" data-pick="b">B · 30° ${icon("Check", { size: 10 })}</span>
      <span data-pick="c">C · 60°</span>
    </div>
  </div>`;

/** One feature row with a small product surface on the opposite side. */
const featureSurface = (id) => {
  if (id === "tests")
    return `
      <div class="surface surface--test">
        <div class="surface__bar">
          <span class="surface__pill">${icon("Timer", { size: 11 })} 09:41</span>
          <span class="surface__pill surface__pill--ghost">Q4 / 10</span>
        </div>
        <p class="surface__q">If 2x + 6 = 18, what is x?</p>
        <div class="surface__opts">
          <span>A · 4</span><span class="is-on">B · 6</span><span>C · 8</span><span>D · 12</span>
        </div>
        <div class="surface__palette" aria-hidden="true">
          ${Array.from({ length: 10 }, (_, i) => `<i data-state="${i < 3 ? "done" : i === 3 ? "live" : "idle"}"></i>`).join("")}
        </div>
      </div>`;

  if (id === "homework")
    return `
      <div class="surface surface--homework">
        <div class="surface__row is-due">
          <span class="surface__dot" data-tone="rose"></span>
          <div><strong>Science — Lab record</strong><em>due tomorrow · high</em></div>
          <span class="surface__chip">2d</span>
        </div>
        <div class="surface__row">
          <span class="surface__dot" data-tone="amber"></span>
          <div><strong>Maths — Exercise 4.2</strong><em>due Friday · medium</em></div>
          <span class="surface__chip">4d</span>
        </div>
        <div class="surface__row is-done">
          <span class="surface__dot" data-tone="mint"></span>
          <div><strong>English — Character sketch</strong><em>completed yesterday</em></div>
          <span class="surface__chip">${icon("Check", { size: 10 })}</span>
        </div>
      </div>`;

  if (id === "planner")
    return `
      <div class="surface surface--planner">
        <div class="surface__week">
          ${["M", "T", "W", "T", "F", "S", "S"]
            .map(
              (day, index) => `
            <span class="surface__day ${index < 4 ? "is-past" : ""}">
              <em>${day}</em>
              <i data-load="${index < 4 ? 1 : index < 6 ? 2 : 0}"></i>
            </span>`,
            )
            .join("")}
        </div>
        <div class="surface__progress">
          <span>4 of 6 sessions done</span>
          <span class="surface__track"><i data-fill="66"></i></span>
        </div>
      </div>`;

  if (id === "progress")
    return `
      <div class="surface surface--progress">
        <div class="surface__ring" data-ring="84">
          <svg viewBox="0 0 72 72" aria-hidden="true">
            <circle cx="36" cy="36" r="30" class="ring-bg" />
            <circle cx="36" cy="36" r="30" class="ring-fg" data-ring-fg />
          </svg>
          <strong>84%</strong>
        </div>
        <div class="surface__split">
          ${[
            ["Mathematics", 88],
            ["Science", 84],
            ["English", 71],
          ]
            .map(
              ([name, value]) => `
            <span class="surface__split-row"><em>${name}</em><i><b data-fill="${value}"></b></i><span class="mono">${value}</span></span>`,
            )
            .join("")}
        </div>
      </div>`;

  if (id === "notebooks")
    return `
      <div class="surface surface--book">
        <div class="surface__toolbar" aria-hidden="true">
          ${icon("Bold", { size: 11 })}${icon("Italic", { size: 11 })}${icon("Underline", { size: 11 })}
          <span class="surface__sep"></span>
          ${icon("Highlighter", { size: 11 })}${icon("ListChecks", { size: 11 })}${icon("Columns3", { size: 11 })}
          <span class="surface__save">${icon("Check", { size: 10 })} saved</span>
        </div>
        <div class="surface__paper" data-paper="ruled">
          <h4>Chapter 10 — Light</h4>
          <p><mark class="hl hl--butter">Reflection keeps the angle.</mark> A ray that arrives at 30° leaves at 30°.</p>
          <p class="surface__check"><span>${icon("Check", { size: 9 })}</span> draw the ray diagram</p>
          <p class="surface__check is-off"><span></span> label the normal</p>
        </div>
      </div>`;

  return "";
};

const featureRow = (feature, index) => `
  <article class="row ${index % 2 ? "row--flip" : ""}" data-row>
    <div class="row__copy">
      <span class="row__kicker mono" data-row-part><i>${String(index + 1).padStart(2, "0")}</i>${esc(feature.kicker)}</span>
      <h3 class="row__title" data-row-part>${esc(feature.title)}</h3>
      <p class="row__text" data-row-part>${esc(feature.text)}</p>
      <ul class="row__points" data-row-part>
        ${feature.points.map((point) => `<li>${icon("Check", { size: 11 })}<span>${esc(point)}</span></li>`).join("")}
      </ul>
    </div>
    <div class="row__art" data-row-art>${featureSurface(feature.id)}</div>
  </article>`;

/* ----------------------------------------------------------- interactions */

function setupCarousel(carousel) {
  if (!carousel) return () => {};
  const slides = Array.from(carousel.querySelectorAll("[data-slide]"));
  const dots = Array.from(carousel.querySelectorAll("[data-dot]"));
  const viewport = carousel.querySelector("[data-viewport]");
  const count = carousel.querySelector("[data-count]");
  const total = slides.length;
  if (!total) return () => {};

  const AUTOPLAY_MS = 6200;
  const pad = (value) => String(value).padStart(2, "0");
  let index = 0;
  let timer = null;
  let paused = false;
  let onScreen = true;
  let painted = -1;

  function paint() {
    const changed = painted !== index;
    painted = index;

    slides.forEach((slide, position) => {
      const active = position === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    dots.forEach((dot, position) => dot.setAttribute("aria-current", String(position === index)));
    if (count) count.textContent = `${pad(index + 1)} / ${pad(total)}`;

    if (changed && !prefersReduced()) {
      gsap.fromTo(
        slides[index].querySelectorAll(".carousel__caption > *"),
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, stagger: 0.07, ease: "expo.out", overwrite: true },
      );
    }
  }

  function stopTimer() {
    if (timer) window.clearInterval(timer);
    timer = null;
  }

  function startTimer() {
    stopTimer();
    if (prefersReduced()) return;
    timer = window.setInterval(() => {
      if (paused || !onScreen || document.hidden) return;
      index = (index + 1) % total;
      paint();
    }, AUTOPLAY_MS);
  }

  function show(next) {
    index = ((next % total) + total) % total;
    paint();
    startTimer();
  }

  carousel.querySelector("[data-prev]")?.addEventListener("click", () => show(index - 1));
  carousel.querySelector("[data-next]")?.addEventListener("click", () => show(index + 1));

  const onDot = (event) => show(Number(event.currentTarget.dataset.dot));
  dots.forEach((dot) => dot.addEventListener("click", onDot));

  const pauseForMouse = (event) => {
    if (event.pointerType === "mouse") paused = true;
  };
  const resumeForMouse = (event) => {
    if (event.pointerType === "mouse") paused = false;
  };
  carousel.addEventListener("pointerenter", pauseForMouse);
  carousel.addEventListener("pointerleave", resumeForMouse);
  carousel.addEventListener("focusin", () => {
    paused = true;
  });
  carousel.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) paused = false;
  });

  viewport?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      show(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(index - 1);
    }
  });

  let startX = null;
  viewport?.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") return;
    startX = event.clientX;
  });
  const endSwipe = (event) => {
    if (startX === null) return;
    const delta = event.clientX - startX;
    startX = null;
    if (Math.abs(delta) < 42) return;
    show(index + (delta < 0 ? 1 : -1));
  };
  viewport?.addEventListener("pointerup", endSwipe);
  viewport?.addEventListener("pointercancel", () => {
    startX = null;
  });

  const onVisibility = () => {
    if (!document.hidden) paused = false;
  };
  document.addEventListener("visibilitychange", onVisibility);

  let observer = null;
  if (typeof IntersectionObserver === "function" && viewport) {
    observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.15 },
    );
    observer.observe(viewport);
  }

  paint();
  startTimer();

  return () => {
    stopTimer();
    observer?.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/**
 * The accent line changes typeface every few seconds: the serif italic it starts
 * in, then the display face, the mono and a light grotesque. It crossfades
 * through 0 opacity for the swap so the re-centring is never seen as a jump.
 */
function setupAccentCycle(page) {
  // Every face is already on the page, stacked in the same grid cell. Switching
  // is a class toggle on two short spans — no re-shaping, no reflow, no jank.
  const faces = Array.from(page.querySelectorAll("[data-hero-face]"));
  if (faces.length < 2) return () => {};

  const names = HERO_FACES;
  const SWAP_MS = 500;

  let current = -1;
  let ticker = 0;
  let starter = 0;
  let alive = true;

  const paint = (name) => {
    faces.forEach((face) => {
      const on = face.dataset.heroFace === name;
      if (face.classList.contains("is-on") !== on) face.classList.toggle("is-on", on);
    });
  };

  const swap = () => {
    if (!alive || document.hidden) return;
    let next = current;
    while (next === current) next = Math.floor(Math.random() * names.length);
    current = next;
    paint(names[current]);
  };

  // Let the hero intro settle before the line starts changing.
  starter = window.setTimeout(() => {
    ticker = window.setInterval(swap, SWAP_MS);
  }, 2200);

  return () => {
    alive = false;
    window.clearTimeout(starter);
    window.clearInterval(ticker);
    faces.forEach((face) => {
      face.classList.toggle("is-on", face.hasAttribute("data-hero-base"));
    });
  };
}

/** Product tour: three tabs, each with a control that actually does something. */
function setupTour(page) {
  const tabs = Array.from(page.querySelectorAll("[data-tour-tab]"));
  const panels = Array.from(page.querySelectorAll("[data-tour-panel]"));
  const viewport = page.querySelector("[data-tour-view]");
  if (!tabs.length || !panels.length) return () => {};

  let current = 0;
  let timeline = null;

  function show(index, { first = false } = {}) {
    current = index;
    tabs.forEach((tab, position) => {
      const on = position === index;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach((panel, position) => {
      const on = position === index;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });

    if (prefersReduced() || first) return;
    timeline?.kill();
    const target = panels[index];
    timeline = gsap.fromTo(
      target.querySelectorAll("[data-panel-in]"),
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: "expo.out", overwrite: true },
    );
  }

  const onTabClick = (event) => {
    const index = Number(event.currentTarget.dataset.tourTab);
    if (Number.isNaN(index)) return;
    show(index);
    viewport?.setAttribute("data-tour-active", String(index));
  };
  tabs.forEach((tab) => tab.addEventListener("click", onTabClick));

  const onKey = (event) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    show(next);
    tabs[next].focus();
  };
  const tablist = page.querySelector("[data-tour-tabs]");
  tablist?.addEventListener("keydown", onKey);

  show(0, { first: true });
  return () => {
    timeline?.kill();
    tabs.forEach((tab) => tab.removeEventListener("click", onTabClick));
    tablist?.removeEventListener("keydown", onKey);
  };
}

/** Mock-test panel inside the tour: pick an answer, reveal the solution. */
function setupQuiz(page) {
  const panel = page.querySelector("[data-quiz]");
  if (!panel) return () => {};
  const options = Array.from(panel.querySelectorAll("[data-quiz-opt]"));
  const solution = panel.querySelector("[data-quiz-solution]");
  const feedback = panel.querySelector("[data-quiz-verdict]");
  const revealButton = panel.querySelector("[data-quiz-reveal]");

  const onPick = (event) => {
    const picked = event.currentTarget;
    if (panel.dataset.answered === "true") return;
    options.forEach((option) => {
      option.classList.toggle("is-picked", option === picked);
      option.setAttribute("aria-pressed", String(option === picked));
    });
    if (feedback) {
      feedback.hidden = false;
      feedback.textContent = "Answer selected — reveal the working when you're ready.";
    }
  };
  options.forEach((option) => option.addEventListener("click", onPick));

  const onReveal = () => {
    const correct = options.find((option) => option.dataset.correct === "true");
    panel.dataset.answered = "true";
    options.forEach((option) => {
      option.classList.toggle("is-correct", option === correct);
      option.classList.toggle("is-wrong", option.classList.contains("is-picked") && option !== correct);
    });
    if (solution) solution.hidden = false;
    if (feedback) feedback.textContent = "2x = 12, so x = 6. Answer B.";
    if (revealButton) revealButton.disabled = true;
    if (!prefersReduced() && solution) {
      gsap.fromTo(solution, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" });
    }
  };
  revealButton?.addEventListener("click", onReveal);

  return () => {
    options.forEach((option) => option.removeEventListener("click", onPick));
    revealButton?.removeEventListener("click", onReveal);
  };
}

/** Planner panel inside the tour: ticking a day updates the progress bar. */
function setupPlanner(page) {
  const planner = page.querySelector("[data-planner]");
  if (!planner) return () => {};
  const cells = Array.from(planner.querySelectorAll("[data-plan-cell]"));
  const track = planner.querySelector("[data-plan-fill]");
  const label = planner.querySelector("[data-plan-label]");

  const paint = () => {
    const done = cells.filter((cell) => cell.dataset.done === "true").length;
    const percent = Math.round((done / cells.length) * 100);
    if (track) track.style.width = `${percent}%`;
    if (label) label.textContent = `${done} of ${cells.length} sessions done`;
  };

  const onClick = (event) => {
    const cell = event.currentTarget;
    const done = cell.dataset.done === "true";
    cell.dataset.done = String(!done);
    cell.classList.toggle("is-done", !done);
    cell.setAttribute("aria-pressed", String(!done));
    paint();
  };
  cells.forEach((cell) => cell.addEventListener("click", onClick));
  paint();

  return () => cells.forEach((cell) => cell.removeEventListener("click", onClick));
}

/** Notebook studio: cover, paper, highlight and a live word count. */
function setupStudio(page) {
  const studio = page.querySelector("[data-studio]");
  if (!studio) return () => {};
  const book = studio.querySelector("[data-studio-book]");
  const title = studio.querySelector("[data-studio-title]");
  const iconSlot = studio.querySelector("[data-studio-icon]");
  const words = studio.querySelector("[data-studio-words]");
  const notes = studio.querySelector("[data-studio-notes]");
  const highlightText = studio.querySelector("[data-studio-highlight]");

  let cover = "ink";
  let glyph = "📘";

  const onCover = (event) => {
    cover = event.currentTarget.dataset.cover;
    studio.querySelectorAll("[data-cover]").forEach((button) => {
      const on = button.dataset.cover === cover;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-pressed", String(on));
    });
    if (book) book.dataset.cover = cover;
    if (!prefersReduced() && book) {
      gsap.fromTo(book, { y: -6, scale: 0.995 }, { y: 0, scale: 1, duration: 0.55, ease: "back.out(2)" });
    }
  };

  const onIcon = (event) => {
    glyph = event.currentTarget.dataset.glyph;
    studio.querySelectorAll("[data-glyph]").forEach((button) => {
      const on = button.dataset.glyph === glyph;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-pressed", String(on));
    });
    if (iconSlot) iconSlot.textContent = glyph;
    if (title) title.dataset.glyph = glyph;
    if (!prefersReduced() && iconSlot) {
      gsap.fromTo(iconSlot, { scale: 0.6, rotate: -8 }, { scale: 1, rotate: 0, duration: 0.45, ease: "back.out(3)" });
    }
  };

  const onPaper = (event) => {
    const paper = event.currentTarget.dataset.paper;
    studio.querySelectorAll("[data-paper]").forEach((button) => {
      const on = button.dataset.paper === paper;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-pressed", String(on));
    });
    if (book) book.dataset.paper = paper;
  };

  const onHighlight = (event) => {
    const colour = event.currentTarget.dataset.highlight;
    studio.querySelectorAll("[data-highlight]").forEach((button) => {
      const on = button.dataset.highlight === colour;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-pressed", String(on));
    });
    if (highlightText) {
      highlightText.className = `hl hl--${colour}`;
      if (!prefersReduced()) {
        gsap.fromTo(highlightText, { opacity: 0.3 }, { opacity: 1, duration: 0.5, ease: "power2.out" });
      }
    }
  };

  const onType = () => {
    const text = notes?.value.trim() ?? "";
    const count = text ? text.split(/\s+/).length : 0;
    if (words) words.textContent = `${count} ${count === 1 ? "word" : "words"}`;
  };

  studio.querySelectorAll("[data-cover]").forEach((button) => button.addEventListener("click", onCover));
  studio.querySelectorAll("[data-glyph]").forEach((button) => button.addEventListener("click", onIcon));
  studio.querySelectorAll("[data-paper]").forEach((button) => button.addEventListener("click", onPaper));
  studio.querySelectorAll("[data-highlight]").forEach((button) => button.addEventListener("click", onHighlight));
  notes?.addEventListener("input", onType);
  onType();

  return () => {
    studio.querySelectorAll("[data-cover]").forEach((button) => button.removeEventListener("click", onCover));
    studio.querySelectorAll("[data-glyph]").forEach((button) => button.removeEventListener("click", onIcon));
    studio.querySelectorAll("[data-paper]").forEach((button) => button.removeEventListener("click", onPaper));
    studio.querySelectorAll("[data-highlight]").forEach((button) => button.removeEventListener("click", onHighlight));
    notes?.removeEventListener("input", onType);
  };
}

/* ------------------------------------------------------------------ render */

export function renderLanding(root, { signedIn = false, onGetStarted, onSignIn, onCreateAccount } = {}) {
  const tweens = [];

  root.innerHTML = `
    <div class="landing" data-landing>
      <span class="scroll-progress" aria-hidden="true"><span class="scroll-progress__fill" data-scroll-progress></span></span>
      <span class="cursor-glow" data-cursor-glow aria-hidden="true"></span>

      <header class="landing-nav" data-nav>
        <div class="landing-shell landing-nav__inner">
          <a class="landing-brand" href="#top" aria-label="Ayaan Academia home">
            ${brandBlock({ tagline: "Student Workspace", size: 38 })}
          </a>
          <nav class="landing-nav__links" aria-label="Landing sections">
            <a href="#story">Story</a>
            <a href="#inside">Inside</a>
            <a href="#notebooks">Notebooks</a>
            <a href="#how">How it works</a>
          </nav>
          <div class="landing-nav__actions">
            ${
              signedIn
                ? `<span class="landing-chip">${icon("CheckCircle2", { size: 12 })} signed in</span>`
                : `<button class="landing-nav__signin" data-nav-signin>Sign in</button>`
            }
            <button class="btn btn--primary btn--sm" data-get-started>
              <span class="btn__spinner"></span>
              <span class="btn__label">Get Started</span>
              ${icon("ArrowRight", { size: 14 })}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section class="hero landing-shell" aria-labelledby="hero-title">
          <div class="hero__copy">
          ${heroSketches()}
          <span class="eyebrow hero__eyebrow" data-hero-fade>For school students · Class 1–12</span>
          <h1 class="hero__title" id="hero-title">
            ${heroLine({ text: "Your whole school year,", base: "display" })}
            ${heroLine({ text: "in one calm place.", base: "serif", accent: true })}
          </h1>
          <p class="hero__lede" data-hero-fade>
            Homework, the week's plan, NCERT chapters and five-subject mock tests — plus a notebook
            that saves every word as you type. Ayaan Academia is the study workspace that keeps the
            term in one honest picture.
          </p>
          <div class="hero__actions" data-hero-fade>
            <button class="btn btn--primary btn--lg" data-get-started data-magnetic>
              <span class="btn__spinner"></span>
              <span class="btn__label">Get Started</span>
              ${icon("ArrowRight", { size: 17 })}
            </button>
            <a class="btn btn--ghost btn--lg" href="#inside" data-scroll>
              ${icon("Play", { size: 15 })}<span class="btn__label">Take the tour</span>
            </a>
          </div>
          <ul class="hero__facts" data-hero-fade>
            <li>${icon("ShieldCheck", { size: 13 })}<span>Private by default</span></li>
            <li>${icon("Smartphone", { size: 13 })}<span>Phone · tablet · laptop</span></li>
            <li>${icon("Cloud", { size: 13 })}<span>Autosaved to your account</span></li>
          </ul>
          </div>

          <div class="hero__stage" data-hero-stage>
            <span class="hero__glow" aria-hidden="true" data-parallax></span>
            <span class="hero__ring" aria-hidden="true"></span>
            ${dashboardMock()}
            ${noteFloat()}
            ${testFloat()}
            <span class="hero__caption mono">${icon("Info", { size: 11 })} product preview</span>
          </div>
        </section>

        <div class="marquee" aria-hidden="true">
          <div class="marquee__track" data-marquee>
            ${[0, 1, 2, 3]
              .map(
                () => `
              <span class="marquee__set">
                ${SUBJECTS.map((subject) => `<span class="marquee__item">${esc(subject)}</span>`).join("")}
              </span>`,
              )
              .join("")}
          </div>
        </div>

        <section class="landing-section landing-shell" aria-labelledby="showcase-title">
          <div class="section-head">
            <span class="eyebrow" data-reveal>A look inside</span>
            <h2 class="landing-h2" id="showcase-title" data-reveal>Study sessions, on paper and on screen.</h2>
            <p class="landing-p section-head__note" data-reveal>
              Notebooks, tablets and library tables — the settings this workspace was designed around.
            </p>
          </div>

          <div class="carousel" data-carousel>
            <div class="carousel__frame" data-viewport tabindex="0" role="group" data-mask
                 aria-roledescription="carousel" aria-label="Images of students studying">
              <div class="carousel__track" data-track>
                ${SLIDES.map(
                  (slide, index) => `
                  <figure class="carousel__slide ${index === 0 ? "is-active" : ""}" data-slide
                          aria-roledescription="slide" aria-label="${index + 1} of ${SLIDES.length}"
                          aria-hidden="${index === 0 ? "false" : "true"}">
                    <div class="carousel__media">
                      <img src="${slide.src}" alt="${esc(slide.alt)}"
                           width="${slide.width}" height="${slide.height}"
                           loading="${index === 0 ? "eager" : "lazy"}" decoding="async"
                           style="object-position:${slide.position}" />
                    </div>
                    <figcaption class="carousel__caption">
                      <span class="carousel__tag mono">${esc(slide.tag)}</span>
                      <h3 class="carousel__title">${esc(slide.title)}</h3>
                      <p class="carousel__text">${esc(slide.text)}</p>
                    </figcaption>
                  </figure>`,
                ).join("")}
              </div>
              <span class="carousel__scrim" aria-hidden="true"></span>
              <button class="carousel__arrow carousel__arrow--prev" type="button" data-prev aria-label="Previous image">
                ${icon("ArrowLeft", { size: 18 })}
              </button>
              <button class="carousel__arrow carousel__arrow--next" type="button" data-next aria-label="Next image">
                ${icon("ArrowRight", { size: 18 })}
              </button>
            </div>

            <div class="carousel__controls">
              <span class="carousel__note mono">Illustrative imagery</span>
              <div class="carousel__dots" data-dots role="tablist" aria-label="Choose an image">
                ${SLIDES.map(
                  (slide, index) => `
                  <button class="carousel__dot" type="button" data-dot="${index}" role="tab"
                          aria-label="Image ${index + 1}: ${esc(slide.tag)}"
                          aria-current="${index === 0}"></button>`,
                ).join("")}
              </div>
              <span class="carousel__count mono" data-count aria-hidden="true">01 / ${String(SLIDES.length).padStart(2, "0")}</span>
            </div>
          </div>
        </section>

        <section class="landing-section landing-shell desk" aria-labelledby="desk-title">
          <figure class="desk__shot" data-mask>
            <img src="/images/moment-home-desk.jpg"
                 alt="A student writing in an open notebook at a wooden desk, with a stack of school notebooks and a pouch of pens beside him"
                 width="1000" height="1326" loading="lazy" decoding="async" />
            <figcaption class="desk__tag mono">A real Tuesday</figcaption>
          </figure>
          <div class="desk__copy">
            <span class="eyebrow" data-reveal>From a real desk</span>
            <h2 class="landing-h2" id="desk-title" data-reveal>The paper stays. The scrambling goes.</h2>
            <p class="landing-p" data-reveal>
              Seven subjects, one wooden table, and a pen pouch that has seen better days. Academia
              was built around exactly this desk: a notebook that keeps what you write, a homework
              list that already knows what is due tomorrow, and a week that does not need a second
              app to make sense.
            </p>
            <ul class="desk__points" data-reveal>
              <li>Notebooks that save every word as you type</li>
              <li>Homework with deadlines you can actually see</li>
              <li>Practice papers, marked honestly</li>
            </ul>
          </div>
        </section>

        <section class="landing-section landing-shell story" id="story" aria-labelledby="story-title">
          <div class="story__lead">
            <span class="eyebrow" data-reveal>The problem</span>
            <h2 class="landing-h2" id="story-title" data-reveal>
              Schoolwork is hard enough to keep track of.
            </h2>
            <p class="story__quote" data-reveal>
              Six tabs, a paper diary and a camera roll of homework photos is not a system.
            </p>
          </div>
          <div class="story__body">
            <p class="landing-p" data-reveal>
              A typical Tuesday lives in four different places: the homework was written in a diary,
              the revision plan is in a chat, the textbook is a PDF in the downloads folder, and the
              test marks are somewhere in a messages thread. Nothing talks to anything else, so every
              evening starts with the same question — what am I actually supposed to be doing?
            </p>
            <p class="landing-p" data-reveal>
              Ayaan Academia was built as one answer: notes, homework, the week's plan and practice
              papers in a single workspace, with one rule — <strong>every number on the screen comes
              from your own work</strong>. No invented streaks, no inflated progress. Just your
              assignments, your notes and your tests, arranged so the next hour is obvious.
            </p>
            <ul class="story__pairs" data-reveal>
              <li>
                <span class="story__bad">${icon("X", { size: 12 })} Scattered</span>
                <p>Diary · chat · PDF · photos</p>
              </li>
              <li>
                <span class="story__good">${icon("Check", { size: 12 })} One workspace</span>
                <p>Notebooks · homework · planner · tests</p>
              </li>
            </ul>
          </div>
        </section>

        <section class="landing-section landing-shell rows" id="features" aria-labelledby="features-title">
          <div class="section-head">
            <span class="eyebrow" data-reveal>What's inside</span>
            <h2 class="landing-h2" id="features-title" data-reveal>Five tools that share one evening.</h2>
            <p class="landing-p section-head__note" data-reveal>
              Not a bundle of unrelated apps — a single set of records, so a note written tonight is
              already the right place for tomorrow's revision.
            </p>
          </div>
          <div class="rows__list">
            ${FEATURE_ROWS.map((feature, index) => featureRow(feature, index)).join("")}
          </div>
        </section>

        <section class="landing-section landing-shell tour" id="inside" aria-labelledby="tour-title">
          <div class="section-head">
            <span class="eyebrow" data-reveal>Interactive</span>
            <h2 class="landing-h2" id="tour-title" data-reveal>Try the parts you'll use most.</h2>
            <p class="landing-p section-head__note" data-reveal>
              These are live: pick an answer, tick a session, change a cover. The real workspace
              behaves the same way, with your own data behind it.
            </p>
          </div>

          <div class="tour__frame" data-tour-view data-reveal>
            <div class="tour__tabs" role="tablist" aria-label="Product tour" data-tour-tabs>
              <button class="tour__tab is-active" type="button" role="tab" data-tour-tab="0"
                      aria-selected="true" aria-controls="tour-panel-0" id="tour-tab-0">
                ${icon("Target", { size: 14 })}<span>Mock test</span>
              </button>
              <button class="tour__tab" type="button" role="tab" data-tour-tab="1" tabindex="-1"
                      aria-selected="false" aria-controls="tour-panel-1" id="tour-tab-1">
                ${icon("CalendarDays", { size: 14 })}<span>Planner</span>
              </button>
              <button class="tour__tab" type="button" role="tab" data-tour-tab="2" tabindex="-1"
                      aria-selected="false" aria-controls="tour-panel-2" id="tour-tab-2">
                ${icon("NotebookPen", { size: 14 })}<span>Notebook</span>
              </button>
            </div>

            <div class="tour__body">
              <div class="tour__panel is-active" role="tabpanel" id="tour-panel-0" aria-labelledby="tour-tab-0" data-tour-panel>
                <div class="tour__copy">
                  <span class="tour__kicker mono" data-panel-in>Practice · 10 questions · 10 minutes</span>
                  <h3 class="tour__title" data-panel-in>A paper that behaves like the exam.</h3>
                  <p class="tour__text" data-panel-in>
                    Pick an option and it locks in, exactly like the real thing. The working is
                    revealed only after you commit — because a solution you can peek at is not practice.
                  </p>
                  <ul class="tour__points">
                    <li data-panel-in>${icon("Timer", { size: 12 })} Countdown that never pauses</li>
                    <li data-panel-in>${icon("ListChecks", { size: 12 })} Palette with mark-for-review</li>
                    <li data-panel-in>${icon("ShieldCheck", { size: 12 })} Graded on the server</li>
                  </ul>
                  <p class="tour__verdict" data-quiz-verdict hidden></p>
                </div>

                <div class="tour__demo" data-quiz>
                  <div class="quiz__head">
                    <span class="quiz__chip">${icon("Timer", { size: 11 })} 09:41</span>
                    <span class="quiz__chip quiz__chip--ghost">Question 4 of 10</span>
                    <span class="quiz__chip quiz__chip--soft mono">Science</span>
                  </div>
                  <p class="quiz__q" data-panel-in>If 2x + 6 = 18, what is x?</p>
                  <div class="quiz__opts">
                    <button class="quiz__opt" type="button" data-quiz-opt aria-pressed="false"><i>A</i><span>4</span></button>
                    <button class="quiz__opt" type="button" data-quiz-opt aria-pressed="false" data-correct="true"><i>B</i><span>6</span></button>
                    <button class="quiz__opt" type="button" data-quiz-opt aria-pressed="false"><i>C</i><span>8</span></button>
                    <button class="quiz__opt" type="button" data-quiz-opt aria-pressed="false"><i>D</i><span>12</span></button>
                  </div>
                  <div class="quiz__foot">
                    <button class="btn btn--sm btn--ghost" type="button" data-quiz-reveal>
                      ${icon("Eye", { size: 13 })}<span class="btn__label">Reveal the working</span>
                    </button>
                  </div>
                  <p class="quiz__solution" data-quiz-solution hidden>
                    <strong>2x + 6 = 18</strong> → 2x = 12 → x = 6. Answer B.
                  </p>
                </div>
              </div>

              <div class="tour__panel" role="tabpanel" id="tour-panel-1" aria-labelledby="tour-tab-1" data-tour-panel hidden>
                <div class="tour__copy">
                  <span class="tour__kicker mono" data-panel-in>Planner · week of 3 November</span>
                  <h3 class="tour__title" data-panel-in>Book the hour, then tick it off.</h3>
                  <p class="tour__text" data-panel-in>
                    Sessions are small and specific — "Science revision, 45 minutes" — not a vague
                    promise to study more. Tap any day to mark it done.
                  </p>
                  <ul class="tour__points">
                    <li data-panel-in>${icon("CalendarClock", { size: 12 })} Sessions with a real duration</li>
                    <li data-panel-in>${icon("ChartColumn", { size: 12 })} Completion you can see</li>
                    <li data-panel-in>${icon("RefreshCw", { size: 12 })} Re-plan mid-week</li>
                  </ul>
                </div>

                <div class="tour__demo" data-planner>
                  <div class="planner__week">
                    ${[
                      ["Mon", "Maths · 45 min"],
                      ["Tue", "Science · 40 min"],
                      ["Wed", "English · 30 min"],
                      ["Thu", "Notebook · 25 min"],
                      ["Fri", "Maths · 45 min"],
                      ["Sat", "Mock test · 60 min"],
                      ["Sun", "Revision · 30 min"],
                    ]
                      .map(
                        ([day, label], index) => `
                      <button class="planner__cell ${index < 4 ? "is-done" : ""}" type="button"
                              data-plan-cell data-done="${index < 4}" aria-pressed="${index < 4}">
                        <em class="mono">${day}</em>
                        <span>${label}</span>
                        <i class="planner__tick">${icon("Check", { size: 10 })}</i>
                      </button>`,
                      )
                      .join("")}
                  </div>
                  <div class="planner__foot">
                    <span class="planner__label" data-plan-label>4 of 7 sessions done</span>
                    <span class="planner__track"><i data-plan-fill style="width:57%"></i></span>
                  </div>
                </div>
              </div>

              <div class="tour__panel" role="tabpanel" id="tour-panel-2" aria-labelledby="tour-tab-2" data-tour-panel hidden>
                <div class="tour__copy">
                  <span class="tour__kicker mono" data-panel-in>Notebook · Physics</span>
                  <h3 class="tour__title" data-panel-in>Write without thinking about saving.</h3>
                  <p class="tour__text" data-panel-in>
                    Headings, highlights, checklists and tables — the toolbar stays out of the way,
                    and a quiet badge tells you the page is stored the moment you stop typing.
                  </p>
                  <ul class="tour__points">
                    <li data-panel-in>${icon("Save", { size: 12 })} Autosave with a visible state</li>
                    <li data-panel-in>${icon("Highlighter", { size: 12 })} Five highlight colours</li>
                    <li data-panel-in>${icon("Search", { size: 12 })} Search inside every page</li>
                  </ul>
                </div>

                <div class="tour__demo tour__demo--paper">
                  <div class="paper" data-paper="ruled">
                    <div class="paper__toolbar" aria-hidden="true">
                      ${icon("Bold", { size: 12 })}${icon("Italic", { size: 12 })}${icon("Underline", { size: 12 })}
                      <span class="paper__sep"></span>
                      ${icon("Highlighter", { size: 12 })}${icon("ListChecks", { size: 12 })}${icon("Columns3", { size: 12 })}
                      <span class="paper__save">${icon("Check", { size: 10 })} saved</span>
                    </div>
                    <h4>Chapter 10 — Light</h4>
                    <p><mark class="hl hl--butter">Reflection keeps the angle.</mark> A ray that arrives at 30° leaves at 30°.</p>
                    <p class="paper__check"><span>${icon("Check", { size: 9 })}</span> draw the ray diagram</p>
                    <p class="paper__check is-off"><span></span> label the normal and the mirror</p>
                    <p class="paper__note mono">1 rule · 2 tasks · 84 words</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="landing-section landing-shell studio" id="notebooks" aria-labelledby="studio-title">
          <div class="section-head">
            <span class="eyebrow" data-reveal>Notebooks</span>
            <h2 class="landing-h2" id="studio-title" data-reveal>Your notes, with a cover you chose.</h2>
            <p class="landing-p section-head__note" data-reveal>
              Unlimited notebooks, each with its own colour, icon and paper. Build one here — the
              controls below are the same ones waiting inside the workspace.
            </p>
          </div>

          <div class="studio__grid" data-studio>
            <div class="studio__controls" data-reveal>
              <div class="studio__group">
                <span class="studio__label mono">Cover</span>
                <div class="studio__swatches">
                  ${COVERS.map(
                    (cover, index) => `
                    <button class="cover-swatch ${index === 0 ? "is-active" : ""}" type="button"
                            data-cover="${cover.id}" style="--swatch:var(--nb-${cover.id})"
                            aria-label="${cover.name} cover" aria-pressed="${index === 0}">
                      <span></span>
                    </button>`,
                  ).join("")}
                </div>
              </div>

              <div class="studio__group">
                <span class="studio__label mono">Icon</span>
                <div class="studio__glyphs">
                  ${["📘", "📕", "📗", "🧪", "📐", "🌍", "🖋️", "⭐"]
                    .map(
                      (glyph, index) => `
                    <button class="glyph-btn ${index === 0 ? "is-active" : ""}" type="button" data-glyph="${glyph}"
                            aria-pressed="${index === 0}" aria-label="Use ${glyph}">${glyph}</button>`,
                    )
                    .join("")}
                </div>
              </div>

              <div class="studio__group">
                <span class="studio__label mono">Paper</span>
                <div class="studio__papers">
                  ${PAPERS.map(
                    (paper, index) => `
                    <button class="chip-btn ${index === 0 ? "is-active" : ""}" type="button" data-paper="${paper.id}"
                            aria-pressed="${index === 0}">${paper.name}</button>`,
                  ).join("")}
                </div>
              </div>

              <div class="studio__group">
                <span class="studio__label mono">Highlight</span>
                <div class="studio__highlights">
                  ${HIGHLIGHTS.map(
                    (colour, index) => `
                    <button class="hl-btn ${index === 0 ? "is-active" : ""}" type="button" data-highlight="${colour.id}"
                            style="--swatch:var(--hl-${colour.id})" aria-label="${colour.name} highlight"
                            aria-pressed="${index === 0}"><span></span></button>`,
                  ).join("")}
                </div>
              </div>

              <label class="studio__note">
                <span class="studio__label mono">Try a line (not saved — this is the preview)</span>
                <textarea data-studio-notes rows="3" spellcheck="false"
                          placeholder="Type a line from tonight's chapter…"></textarea>
                <span class="studio__count mono" data-studio-words>0 words</span>
              </label>
            </div>

            <div class="studio__preview" data-reveal>
              <div class="studio__book" data-studio-book data-cover="ink" data-paper="plain">
                <div class="studio__book-head">
                  <span class="studio__book-icon" data-studio-icon>📘</span>
                  <span class="studio__book-name" data-studio-title>Physics — Light</span>
                  <span class="studio__book-pill mono">2 pages</span>
                </div>
                <div class="studio__page">
                  <h4>Chapter 10 — Light</h4>
                  <p><span data-studio-highlight class="hl hl--butter">Reflection keeps the angle.</span></p>
                  <p>A ray that arrives at 30° leaves at 30°. The normal sits perpendicular to the mirror.</p>
                  <p class="studio__task"><span>${icon("Check", { size: 9 })}</span> draw the ray diagram</p>
                  <p class="studio__task is-off"><span></span> label the normal</p>
                </div>
                <div class="studio__book-foot mono">
                  <span>${icon("Cloud", { size: 10 })} autosaved</span>
                  <span>edited just now</span>
                </div>
              </div>
              <p class="studio__hint">${icon("Sparkles", { size: 12 })} Everything above exists in the real editor — this preview just skips the typing.</p>
            </div>
          </div>
        </section>

        <section class="landing-section landing-shell how" id="how" aria-labelledby="how-title">
          <div class="how__lead">
            <span class="eyebrow" data-reveal>How it works</span>
            <h2 class="landing-h2" id="how-title" data-reveal>Three moves, then you're studying.</h2>
            <p class="landing-p" data-reveal>
              No onboarding course, no empty dashboard with nothing to click. Sign in and the week is
              already there — add one assignment and the rest starts to arrange itself.
            </p>
          </div>
          <ol class="how__steps">
            <span class="how__rail" aria-hidden="true" data-how-rail></span>
            ${STEPS.map(
              (step, index) => `
              <li class="how__step" data-step>
                <span class="how__badge">${icon(step.icon, { size: 17 })}</span>
                <span class="how__num mono">0${index + 1}</span>
                <h3 class="how__title">${esc(step.title)}</h3>
                <p class="how__text">${esc(step.text)}</p>
                <span class="how__note mono">${esc(step.note)}</span>
              </li>`,
            ).join("")}
          </ol>
        </section>

        <section class="landing-section landing-shell reasons" aria-labelledby="reasons-title">
          <div class="reasons__grid">
            <div class="reasons__media">
              ${MOMENTS.map(
                (moment, index) => `
                <figure class="reasons__shot reasons__shot--${index + 1}" data-mask>
                  <img src="${moment.src}" alt="${esc(moment.alt)}"
                       width="${moment.width}" height="${moment.height}" loading="lazy" decoding="async" />
                </figure>`,
              ).join("")}
              <span class="reasons__seal">
                ${icon("GraduationCap", { size: 18 })}
                <span class="mono">Class 1–12</span>
              </span>
            </div>
            <div class="reasons__copy">
              <span class="eyebrow" data-reveal>Why Academia</span>
              <h2 class="landing-h2" id="reasons-title" data-reveal>Built to be trusted, not to be loud.</h2>
              <ul class="reasons__list">
                ${REASONS.map(
                  (reason, index) => `
                  <li data-reason>
                    <span class="reasons__num mono">0${index + 1}</span>
                    <div>
                      <strong>${esc(reason.title)}</strong>
                      <p>${esc(reason.text)}</p>
                    </div>
                  </li>`,
                ).join("")}
              </ul>
            </div>
          </div>
        </section>

        <section class="landing-section landing-shell" id="start">
          <div class="close-band" data-reveal>
            <span class="close-band__glow" aria-hidden="true"></span>
            <span class="eyebrow" data-close-part>Start tonight</span>
            <h2 class="close-band__title" data-close-part>
              Your next homework is already <span class="close-band__accent">waiting.</span>
            </h2>
            <p class="close-band__text" data-close-part>
              Create a workspace in under a minute, add one assignment, and see the week arrange
              itself. No installation, no card, nothing to uninstall later.
            </p>
            <div class="close-band__actions" data-close-part>
              <button class="btn btn--primary btn--lg" data-get-started data-magnetic>
                <span class="btn__spinner"></span>
                <span class="btn__label">Get Started</span>
                ${icon("ArrowRight", { size: 17 })}
              </button>
              <button class="btn btn--ghost btn--lg" data-create-account>Create an account</button>
            </div>
            <p class="close-band__foot" data-close-part>
              Already registered? <button class="link-btn" data-nav-signin>Sign in with your username</button>
            </p>
          </div>
        </section>
      </main>

      <footer class="landing-footer">
        <div class="landing-shell landing-footer__inner" data-footer>
          <div class="landing-footer__brand">
            ${brandBlock({ tagline: "Student Workspace", size: 30 })}
            <p class="landing-footer__note">
              Built with vanilla JavaScript, Supabase and GSAP · statistics are computed from each
              student's own records.
            </p>
          </div>
          <nav class="landing-footer__cols" aria-label="Footer">
            <div>
              <span class="landing-footer__head mono">Workspace</span>
              <a href="#features">Features</a>
              <a href="#notebooks">Notebooks</a>
              <a href="#inside">Product tour</a>
            </div>
            <div>
              <span class="landing-footer__head mono">Learn</span>
              <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noopener noreferrer">
                NCERT textbooks ${icon("ExternalLink", { size: 12 })}
              </a>
              <a href="#how">How it works</a>
            </div>
            <div>
              <span class="landing-footer__head mono">Account</span>
              <button class="link-btn" data-nav-signin>Sign in</button>
              <button class="link-btn" data-create-account>Create an account</button>
            </div>
          </nav>
        </div>
        <div class="landing-shell landing-footer__base">
          <span class="mono">© ${new Date().getFullYear()} Ayaan Academia</span>
          <span class="mono">Made for school students</span>
        </div>
      </footer>
    </div>
  `;

  const page = root.querySelector("[data-landing]");
  const heroLines = page.querySelectorAll("[data-hero-line]");
  const cleanups = [];

  /* ------------------------------------------------------------ actions */
  let leaving = false;

  async function leave(action) {
    if (leaving || typeof action !== "function") return;
    leaving = true;
    page.querySelectorAll("[data-get-started]").forEach((button) => button.setAttribute("aria-busy", "true"));
    try {
      if (!prefersReduced()) {
        await new Promise((resolve) => {
          gsap.to(page, { opacity: 0, y: -16, duration: 0.4, ease: "power2.inOut", onComplete: resolve });
        });
      }
      await action();
      // If the handler did not replace the page (e.g. it bailed out), bring the
      // landing back instead of leaving an invisible screen behind.
      if (page.isConnected) gsap.set(page, { opacity: 1, y: 0 });
    } catch (error) {
      console.error("[ayaan-academia] landing navigation failed", error);
      leaving = false;
      gsap.set(page, { opacity: 1, y: 0 });
      page.querySelectorAll("[data-get-started]").forEach((button) => {
        button.removeAttribute("aria-busy");
      });
    }
  }

  page.querySelectorAll("[data-get-started]").forEach((button) => {
    button.addEventListener("click", () => leave(onGetStarted));
  });
  page.querySelectorAll("[data-create-account]").forEach((button) => {
    button.addEventListener("click", () => leave(onCreateAccount));
  });
  page.querySelectorAll("[data-nav-signin]").forEach((button) => {
    button.addEventListener("click", () => leave(onSignIn));
  });

  // In-page anchors scroll smoothly without hijacking the hash router.
  page.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const target = page.querySelector(anchor.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" });
    });
  });

  /* --------------------------------------------------------- interactive */
  cleanups.push(
    setupTour(page),
    setupQuiz(page),
    setupPlanner(page),
    setupStudio(page),
    setupAccentCycle(page),
  );

  /* ----------------------------------------------------------- animation */
  const reduced = prefersReduced();

  cleanups.push(
    scrollProgress(page.querySelector("[data-scroll-progress]")),
    cursorGlow(page.querySelector("[data-cursor-glow]")),
    observeScrolled(page.querySelector("[data-nav]")),
  );

  if (!reduced) {
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.fromTo("[data-nav]", { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0);
    tl.fromTo(".hero__eyebrow", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6 }, 0.08);

    heroLines.forEach((line, index) => {
      revealChars(line, { delay: 0.16 + index * 0.1, stagger: 0.013, duration: 0.95 });
    });

    // The accent line is painted with `background-clip: text`. Splitting it into
    // per-character spans would break that clip (every character paints in its
    // own layer with a transparent fill), so it slides up as one line instead.
    const accentLine = page.querySelector("[data-hero-accent]");
    if (accentLine) {
      tl.fromTo(
        accentLine,
        { yPercent: 112, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 1.15, ease: "expo.out" },
        0.44,
      );
    }

    tl.fromTo(
      page.querySelectorAll("[data-hero-fade]"),
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.8, stagger: 0.09 },
      0.5,
    );

    // The product shot arrives like a laptop being opened on a desk.
    tl.fromTo(
      "[data-hero-stage] .mock",
      { opacity: 0, y: 46, rotateX: 18, scale: 0.96 },
      { opacity: 1, y: 0, rotateX: 0, scale: 1, duration: 1.25, transformPerspective: 1400 },
      0.6,
    );
    tl.fromTo(
      "[data-hero-float]",
      { opacity: 0, y: 22, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.14, ease: "back.out(1.5)" },
      1.05,
    );
    tl.fromTo(
      "[data-sketch]",
      { opacity: 0, scale: 0.72, y: 16 },
      { opacity: 1, scale: 1, y: 0, duration: 0.9, stagger: 0.06, ease: "back.out(1.7)" },
      0.5,
    );
    tl.fromTo(".hero__caption", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 1.5);

    // The doodles breathe at their own pace, out of step with each other.
    page.querySelectorAll("[data-sketch]").forEach((sketch, index) => {
      tweens.push(
        gsap.to(sketch, {
          y: index % 2 ? 10 : -10,
          rotate: index % 2 ? 4 : -4,
          duration: 5 + (index % 4),
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 1.6 + index * 0.18,
        }),
      );
    });

    // Small idle life: the two floating cards breathe against the dashboard.
    tweens.push(
      gsap.to(".hero-float--note", { y: -9, duration: 4.2, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 2 }),
      gsap.to(".hero-float--test", { y: 8, duration: 5, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 2.4 }),
    );
  } else {
    gsap.set(
      page.querySelectorAll(
        "[data-nav], [data-hero-fade], .mock, [data-hero-float], .hero__caption, [data-hero-accent], [data-sketch]",
      ),
      { opacity: 1, y: 0, yPercent: 0, scale: 1, rotateX: 0 },
    );
  }

  // The dashboard's own numbers grow once, when the hero is on screen.
  const statValues = Array.from(page.querySelectorAll(".mock__stat strong"));
  const bars = Array.from(page.querySelectorAll(".mock__bar i"));
  const startMock = () => {
    statValues.forEach((node) => {
      countTo(node, Number(node.dataset.countTo ?? node.textContent), {
        suffix: node.dataset.suffix ?? "",
        duration: 1.2,
      });
    });
  };
  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startMock();
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    const stage = page.querySelector("[data-hero-stage]");
    if (stage) observer.observe(stage);
    cleanups.push(() => observer.disconnect());
  } else {
    startMock();
  }

  if (!reduced && bars.length) {
    gsap.set(bars, { scaleY: 0, transformOrigin: "bottom" });
    const barObserver =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(
            (entries) => {
              if (!entries.some((entry) => entry.isIntersecting)) return;
              gsap.to(bars, { scaleY: 1, duration: 0.9, stagger: 0.06, ease: "expo.out" });
              barObserver.disconnect();
            },
            { threshold: 0.4 },
          )
        : null;
    const chart = page.querySelector(".mock__bars");
    if (barObserver && chart) barObserver.observe(chart);
    else gsap.set(bars, { scaleY: 1 });
    cleanups.push(() => barObserver?.disconnect());
  }

  // The subjects marquee is a pure CSS belt (.marquee__track) — nothing to
  // measure, nothing to kill, and it can never stall on a zero-width reading.

  /* Section-by-section entrances — different move for each band so scrolling
     never feels like one repeated animation. */

  cleanups.push(
    staggerReveal(page.querySelectorAll("[data-reveal]"), { y: 26, stagger: 0.08, start: "top 88%" }),
  );

  cleanups.push(maskReveal(page.querySelectorAll("[data-mask]"), { stagger: 0.14 }));

  // Feature rows: the copy stacks in, the surface lifts and settles.
  page.querySelectorAll("[data-row]").forEach((row) => {
    cleanups.push(staggerReveal(row.querySelectorAll("[data-row-part]"), { y: 24, stagger: 0.07 }));
    cleanups.push(
      staggerReveal([row.querySelector("[data-row-art]")], { y: 34, scale: 0.97, duration: 1, start: "top 90%" }),
    );
  });

  // Surfaces animate their own contents once the row is in view.
  const fillBars = page.querySelectorAll("[data-fill]");
  if (fillBars.length && !reduced) {
    const fillObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const element = entry.target;
          const target = Number(element.dataset.fill ?? 0);
          gsap.fromTo(element, { width: 0 }, { width: `${target}%`, duration: 1.1, ease: "expo.out" });
          fillObserver.unobserve(element);
        });
      },
      { threshold: 0.4 },
    );
    fillBars.forEach((bar) => fillObserver.observe(bar));
    cleanups.push(() => fillObserver.disconnect());
  }

  const rings = page.querySelectorAll("[data-ring]");
  rings.forEach((ring) => {
    const circle = ring.querySelector("[data-ring-fg]");
    if (!circle) return;
    const percent = Number(ring.dataset.ring ?? 0);
    const radius = Number(circle.getAttribute("r")) || 30;
    const circumference = 2 * Math.PI * radius;
    gsap.set(circle, { strokeDasharray: circumference, strokeDashoffset: circumference });
    const ringObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        gsap.to(circle, { strokeDashoffset: circumference * (1 - percent / 100), duration: 1.4, ease: "expo.out" });
        ringObserver.disconnect();
      },
      { threshold: 0.5 },
    );
    ringObserver.observe(ring);
    cleanups.push(() => ringObserver.disconnect());
  });

  // How it works: the rail draws down the list as the steps arrive.
  cleanups.push(drawRule(page.querySelector("[data-how-rail]"), { axis: "y", duration: 1.4 }));
  cleanups.push(staggerReveal(page.querySelectorAll("[data-step]"), { y: 30, stagger: 0.12 }));
  cleanups.push(staggerReveal(page.querySelectorAll("[data-reason]"), { x: -22, y: 0, stagger: 0.09 }));

  cleanups.push(staggerReveal(page.querySelectorAll("[data-close-part]"), { y: 22, stagger: 0.07 }));
  cleanups.push(staggerReveal(page.querySelectorAll("[data-footer] > *"), { y: 16, stagger: 0.08, start: "top 96%" }));

  // Depth: the hero glow and the reason collage drift at their own speeds.
  const travel = window.matchMedia("(max-width: 860px)").matches ? 30 : 64;
  cleanups.push(parallax(page.querySelectorAll("[data-parallax]"), { distance: travel }));

  cleanups.push(tilt(page.querySelectorAll("[data-tilt]"), { max: 5, lift: 6 }));

  const magneticStops = Array.from(page.querySelectorAll("[data-magnetic]")).map((element) => magnetic(element));
  const stopCarousel = setupCarousel(page.querySelector("[data-carousel]"));

  return () => {
    stopCarousel();
    magneticStops.forEach((stop) => stop?.());
    cleanups.forEach((stop) => stop?.());
    tweens.forEach((tween) => tween.kill());
    killScrollTriggers();
    gsap.killTweensOf(page);
  };
}

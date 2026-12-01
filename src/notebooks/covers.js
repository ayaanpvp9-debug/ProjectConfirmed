/**
 * Notebook palette: covers, paper styles, highlight pens and quick icons.
 *
 * Everything here is presentation data only — the database stores the *id*
 * (`cover: "midnight"`), so renaming a gradient later never touches saved rows.
 */

export const COVERS = [
  {
    id: "midnight",
    name: "Midnight ink",
    from: "#243457",
    to: "#101a33",
    accent: "#9db4ff",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.08)",
  },
  {
    id: "indigo",
    name: "Indigo",
    from: "#3b5bdb",
    to: "#22307a",
    accent: "#c7d2fe",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.12)",
  },
  {
    id: "violet",
    name: "Violet dusk",
    from: "#7b3ff2",
    to: "#4a1f9e",
    accent: "#e9d5ff",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.12)",
  },
  {
    id: "mint",
    name: "Mint",
    from: "#0f9d78",
    to: "#0a6b52",
    accent: "#c9f7e5",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.14)",
  },
  {
    id: "amber",
    name: "Amber",
    from: "#e8973a",
    to: "#b45309",
    accent: "#ffedd5",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.16)",
  },
  {
    id: "rose",
    name: "Rose",
    from: "#e0518c",
    to: "#a11a58",
    accent: "#ffe4ef",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.14)",
  },
  {
    id: "ocean",
    name: "Ocean",
    from: "#1f8fb3",
    to: "#0b5d7a",
    accent: "#cffafe",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.14)",
  },
  {
    id: "slate",
    name: "Warm slate",
    from: "#6b7280",
    to: "#374151",
    accent: "#e5e7eb",
    ink: "#ffffff",
    fabric: "rgba(255,255,255,0.14)",
  },
];

export const COVER_IDS = COVERS.map((cover) => cover.id);

export function coverOf(id) {
  return COVERS.find((cover) => cover.id === id) ?? COVERS[0];
}

/** Paper surfaces for the writing canvas. */
export const PAPERS = [
  { id: "plain", name: "Plain", icon: "Pilcrow" },
  { id: "ruled", name: "Ruled", icon: "Rows3" },
  { id: "grid", name: "Grid", icon: "Columns3" },
  { id: "dotted", name: "Dotted", icon: "Sparkles" },
];

export const PAPER_IDS = PAPERS.map((paper) => paper.id);

/** Highlight pens offered in the toolbar. */
export const HIGHLIGHTS = [
  { value: "#fff2a8", name: "Yellow" },
  { value: "#c9f7e5", name: "Mint" },
  { value: "#cfe0ff", name: "Blue" },
  { value: "#f9d7ec", name: "Rose" },
  { value: "#ffe0bd", name: "Peach" },
  { value: "#e6dcff", name: "Lilac" },
];

export const TEXT_COLORS = [
  "#0e1729",
  "#3861e8",
  "#7a3ff0",
  "#0f766e",
  "#b45309",
  "#c22f72",
  "#5b6780",
];

/** Quick-pick icons for a notebook cover. */
export const ICONS = [
  "📓",
  "📕",
  "📗",
  "📘",
  "📙",
  "🧪",
  "🧮",
  "📐",
  "🌍",
  "🖋️",
  "✏️",
  "🎯",
  "💡",
  "🌱",
  "🧠",
  "⭐",
];

export const NOTEBOOK_SUBJECTS = [
  "Mathematics",
  "Science",
  "English",
  "Social Science",
  "Hindi",
  "Sanskrit",
  "Computer Science",
  "Other",
];

/** page/heading fonts offered in the editor toolbar */
export const FONT_FAMILIES = [
  { label: "Sora", value: "Sora, sans-serif" },
  { label: "Inter", value: "Inter, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Iowan", value: "Iowan Old Style, Palatino, serif" },
  { label: "Mono", value: "JetBrains Mono, monospace" },
  { label: "Caveat", value: "'Segoe Script', cursive" },
];

export const FONT_SIZES = ["13px", "15px", "17px", "19px", "22px", "26px", "32px"];

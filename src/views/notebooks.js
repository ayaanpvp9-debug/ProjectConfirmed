/**
 * Notebooks — a library of notebooks with a rich-text page editor.
 *
 * Layout: the view paints one of two screens into the same root, either the
 * library (`paintLibrary`) or an open notebook (`openNotebook`). Both are plain
 * DOM built from strings; the editor itself lives in `notebooks/editor.js` and
 * all persistence in `notebooks/api.js`.
 *
 * Saving model: the editor marks itself dirty on every keystroke, a 900 ms
 * debounce writes the page, and switching pages / leaving the view flushes
 * whatever is still pending. Failures keep the page dirty so a retry cannot
 * lose text.
 */
import "../styles/notebooks.css";

import { icon } from "../lib/icons.js";
import { esc, fmtRelative, debounce, store } from "../lib/dom.js";
import { showToast } from "../ui/toast.js";
import { openModal, confirmDialog } from "../ui/modal.js";
import { gsap, prefersReduced } from "../lib/motion.js";
import { pageHead, emptyState, loadingBlock } from "./_shared.js";
import * as api from "../notebooks/api.js";
import { COVERS, ICONS, PAPERS, NOTEBOOK_SUBJECTS, coverOf } from "../notebooks/covers.js";
import {
  createNotebookEditor,
  toolbarMarkup,
  bindToolbar,
  syncToolbar,
  findMatches,
  replaceMatches,
  selectMatch,
  countsOf,
} from "../notebooks/editor.js";

const PREFS_KEY = "notebooks.prefs";
const SAVE_DEBOUNCE = 900;

/* ---------------------------------------------------------------- markup */

function coverStyle(coverId) {
  const cover = coverOf(coverId);
  return `background: linear-gradient(150deg, ${cover.from}, ${cover.to}); color: ${cover.ink};`;
}

function notebookCard(notebook, view) {
  const cover = coverOf(notebook.cover);
  const pages = notebook.notebook_pages ?? [];
  const match = view.matchIds?.has(notebook.id);

  return `
    <article class="nb-card" data-notebook="${notebook.id}" data-cover="${cover.id}">
      <div class="nb-card__cover" style="${coverStyle(cover.id)}">
        <span class="nb-card__fabric" aria-hidden="true"></span>
        <span class="nb-card__spine" aria-hidden="true"></span>
        <span class="nb-card__icon" aria-hidden="true">${esc(notebook.icon)}</span>
        <button class="nb-card__star ${notebook.is_favourite ? "is-on" : ""}" type="button"
                data-favourite="${notebook.id}" aria-pressed="${notebook.is_favourite}"
                aria-label="${notebook.is_favourite ? "Remove from favourites" : "Add to favourites"}">
          ${icon("Star", { size: 15 })}
        </button>
        <span class="nb-card__pages">${pages.length} ${pages.length === 1 ? "page" : "pages"}</span>
      </div>
      <div class="nb-card__body">
        <h3 class="nb-card__title">${esc(notebook.title)}</h3>
        <div class="nb-card__meta">
          <span class="nb-badge">${esc(notebook.subject)}</span>
          ${match ? `<span class="nb-badge nb-badge--hit">${icon("Search", { size: 10 })}match</span>` : ""}
          <span class="nb-card__time">${fmtRelative(notebook.updated_at)}</span>
        </div>
        <div class="nb-card__actions">
          <button class="nb-mini" type="button" data-rename="${notebook.id}" title="Rename">${icon("Pencil", { size: 13 })}</button>
          <button class="nb-mini" type="button" data-duplicate="${notebook.id}" title="Duplicate">${icon("Copy", { size: 13 })}</button>
          <button class="nb-mini nb-mini--danger" type="button" data-delete="${notebook.id}" title="Delete">${icon("Trash2", { size: 13 })}</button>
          <button class="nb-card__open" type="button" data-open-notebook="${notebook.id}">
            Open ${icon("ArrowRight", { size: 13 })}
          </button>
        </div>
      </div>
    </article>
  `;
}

/* ------------------------------------------------------------------ view */

export async function render(root, ctx) {
  const userId = ctx.profile.id;
  const prefs = { ...(store.get(PREFS_KEY, {}) ?? {}) };

  const state = {
    notebooks: [],
    loading: true,
    loadError: null,
    query: "",
    subject: "All",
    favouritesOnly: false,
    sort: "edited",
    matchIds: new Set(),
    notebook: null,
    pages: [],
    page: null,
    editor: null,
    dirty: false,
    saving: false,
    saveState: { kind: "idle", at: null, message: "" },
    focusMode: false,
    findOpen: false,
    findIndex: 0,
    destroyed: false,
  };

  let saveTimer = null;
  let pendingAgain = false;

  const savePrefs = () => store.set(PREFS_KEY, prefs);
  const prefsFor = (id) => prefs[id] ?? { paper: "ruled", width: "medium", font: "17px" };

  /* ------------------------------------------------------------ status */

  function statusLabel() {
    const { kind, at, message } = state.saveState;
    if (kind === "saving") return "Saving…";
    if (kind === "error") return "Save failed — retry";
    if (kind === "dirty") return "Unsaved changes";
    if (kind === "saved") return `Saved ${new Date(at ?? Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    return "All changes saved";
  }

  function paintStatus() {
    const pill = root.querySelector("[data-save]");
    if (!pill) return;
    pill.dataset.state = state.saveState.kind;
    pill.title = state.saveState.message || statusLabel();
    pill.innerHTML = `
      <span class="nb-save__dot" aria-hidden="true"></span>
      <span>${esc(statusLabel())}</span>
      ${state.saveState.kind === "error" ? icon("RefreshCw", { size: 12 }) : ""}
    `;
  }

  const setStatus = (kind, detail) => {
    state.saveState = {
      kind,
      at: kind === "saved" ? Date.now() : state.saveState.at,
      message: detail ?? "",
    };
    paintStatus();
  };

  /* ------------------------------------------------------------ saving */

  async function persist() {
    if (!state.editor || !state.page) return;
    if (state.saving) {
      pendingAgain = true;
      return;
    }
    if (!state.dirty) return;

    const pageId = state.page.id;
    const html = state.editor.getHTML();
    const title = nextTitle(state.page.title, html);

    state.saving = true;
    setStatus("saving");

    try {
      const row = await api.updatePage(pageId, { content: html, title });
      if (state.destroyed) return;

      if (state.page?.id === pageId) {
        state.page.title = row.title;
        state.page.updated_at = row.updated_at;
        state.dirty = false;
        setStatus("saved");
        const titleInput = root.querySelector("[data-page-title]");
        if (titleInput && document.activeElement !== titleInput) titleInput.value = row.title;
        paintPageList();
        touchNotebookTimestamp(pageId, row.updated_at);
      }
    } catch (error) {
      console.error("[ayaan-academia] page save failed", error);
      setStatus("error", error.message ?? "Could not reach the server");
    } finally {
      state.saving = false;
      if (pendingAgain) {
        pendingAgain = false;
        if (state.dirty) void persist();
      }
    }
  }

  async function flush() {
    window.clearTimeout(saveTimer);
    if (!state.dirty) return;
    await persist();
  }

  const scheduleSave = () => {
    state.dirty = true;
    setStatus("dirty");
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => void persist(), SAVE_DEBOUNCE);
  };

  const markDirtyNow = () => {
    if (!state.page) return;
    state.dirty = true;
    setStatus("dirty");
  };

  /** Use the first line of the page as its title while the title is untouched. */
  function nextTitle(currentTitle, html) {
    if (currentTitle && currentTitle !== "Untitled page") return currentTitle;
    const text = api.previewOf(html).slice(0, 70).trim();
    return text || "Untitled page";
  }

  function touchNotebookTimestamp(pageId, at) {
    const owner = state.notebooks.find((n) => (n.notebook_pages ?? []).some((p) => p.id === pageId));
    if (owner) owner.updated_at = at;
    if (state.notebook) state.notebook.updated_at = at;
  }

  /* ------------------------------------------------------------ library */

  function visibleNotebooks() {
    const query = state.query.trim().toLowerCase();
    let list = [...state.notebooks];

    if (state.favouritesOnly) list = list.filter((notebook) => notebook.is_favourite);
    if (state.subject !== "All") list = list.filter((notebook) => notebook.subject === state.subject);

    if (query) {
      list = list.filter((notebook) => {
        if (state.matchIds.has(notebook.id)) return true;
        if (notebook.title.toLowerCase().includes(query)) return true;
        if (notebook.subject.toLowerCase().includes(query)) return true;
        return (notebook.notebook_pages ?? []).some((page) => page.title.toLowerCase().includes(query));
      });
    }

    if (state.sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    else list.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

    return list;
  }

  function paintLibrary({ animate = true } = {}) {
    const list = visibleNotebooks();
    const totalPages = state.notebooks.reduce((sum, n) => sum + (n.notebook_pages?.length ?? 0), 0);
    const favouriteCount = state.notebooks.filter((n) => n.is_favourite).length;

    root.innerHTML = `
      <div class="view nb-library" data-library>
        ${pageHead({
          eyebrow: "Write",
          title: "Notebooks",
          subtitle:
            "A private shelf of notebooks — highlight a definition, structure an essay, or plan a project. Everything saves as you type.",
          actions: `
            <button class="btn btn--primary" type="button" data-new-notebook>
              <span class="btn__label">New notebook</span>${icon("Plus", { size: 15 })}
            </button>`,
        })}

        <div class="nb-summary">
          <div class="nb-summary__stat"><strong>${state.notebooks.length}</strong><span>notebooks</span></div>
          <div class="nb-summary__stat"><strong>${totalPages}</strong><span>pages</span></div>
          <div class="nb-summary__stat"><strong>${favouriteCount}</strong><span>favourites</span></div>
          <span class="nb-summary__hint">${icon("Cloud", { size: 13 })} Saved to your account</span>
        </div>

        <div class="nb-filters">
          <label class="nb-search">
            ${icon("Search", { size: 15 })}
            <input type="search" placeholder="Search notebooks and page text…" value="${esc(state.query)}"
                   data-search aria-label="Search notebooks" />
          </label>
          <div class="nb-chips" role="group" aria-label="Filter by subject">
            ${["All", ...NOTEBOOK_SUBJECTS.slice(0, 6)]
              .map(
                (subject) => `
              <button class="nb-chip ${state.subject === subject ? "is-active" : ""}" type="button"
                      data-subject="${esc(subject)}" aria-pressed="${state.subject === subject}">${esc(subject)}</button>`,
              )
              .join("")}
          </div>
          <div class="nb-filters__right">
            <button class="nb-toggle ${state.favouritesOnly ? "is-active" : ""}" type="button" data-favourites-only
                    aria-pressed="${state.favouritesOnly}">
              ${icon("Star", { size: 13 })} Favourites
            </button>
            <button class="nb-toggle" type="button" data-sort>
              ${icon("ArrowUpDown", { size: 13 })} ${state.sort === "title" ? "A–Z" : "Last edited"}
            </button>
          </div>
        </div>

        ${
          state.loading
            ? `<div class="nb-grid">${loadingBlock(4)}</div>`
            : state.loadError
              ? `<div class="nb-notice">
                   <span class="nb-notice__icon">${icon("AlertTriangle", { size: 20 })}</span>
                   <div>
                     <strong>Notebooks are not available yet</strong>
                     <p>${esc(state.loadError)}</p>
                     <p class="nb-notice__hint">Run <code>supabase/schema.sql</code> in the Supabase SQL editor to create the notebook tables, then reload.</p>
                   </div>
                 </div>`
              : list.length === 0
                ? emptyState({
                    iconName: "NotebookPen",
                    title: state.notebooks.length ? "Nothing matches that search" : "Your shelf is empty",
                    text: state.notebooks.length
                      ? "Try a different subject, or clear the search."
                      : "Create your first notebook — pick a cover, a subject and start writing.",
                    action: `<button class="btn btn--primary" type="button" data-new-notebook>${icon("Plus", { size: 15 })}<span class="btn__label">New notebook</span></button>`,
                  })
                : `<div class="nb-grid" data-grid>${list.map((notebook) => notebookCard(notebook, state)).join("")}</div>`
        }
      </div>
    `;

    if (animate && list.length && !prefersReduced()) {
      gsap.fromTo(
        root.querySelectorAll(".nb-card"),
        { opacity: 0, y: 22, rotateX: 8 },
        { opacity: 1, y: 0, rotateX: 0, duration: 0.7, stagger: 0.05, ease: "expo.out", clearProps: "transform" },
      );
    }
  }

  /* ------------------------------------------------------------ reader */

  function paperStyle(settings) {
    return settings.paper;
  }

  function paintPageList() {
    const list = root.querySelector("[data-page-list]");
    if (!list) return;
    list.innerHTML = state.pages
      .map(
        (page, index) => `
        <li class="nb-page ${page.id === state.page?.id ? "is-active" : ""}" data-page="${page.id}">
          <button class="nb-page__open" type="button" data-open-page="${page.id}">
            <span class="nb-page__index">${String(index + 1).padStart(2, "0")}</span>
            <span class="nb-page__title">${esc(page.title || "Untitled page")}</span>
          </button>
          <span class="nb-page__tools">
            <button class="nb-mini" type="button" data-page-up="${page.id}" aria-label="Move page up" ${index === 0 ? "disabled" : ""}>${icon("ChevronUp", { size: 13 })}</button>
            <button class="nb-mini" type="button" data-page-down="${page.id}" aria-label="Move page down" ${index === state.pages.length - 1 ? "disabled" : ""}>${icon("ChevronDown", { size: 13 })}</button>
            <button class="nb-mini" type="button" data-rename-page="${page.id}" aria-label="Rename page">${icon("Pencil", { size: 12 })}</button>
            <button class="nb-mini nb-mini--danger" type="button" data-delete-page="${page.id}" aria-label="Delete page">${icon("Trash2", { size: 12 })}</button>
          </span>
        </li>`,
      )
      .join("");
  }

  function paintCounts() {
    if (!state.editor) return;
    const { words, characters } = countsOf(state.editor);
    const wordsEl = root.querySelector("[data-count-words]");
    const charsEl = root.querySelector("[data-count-chars]");
    if (wordsEl) wordsEl.textContent = `${words} ${words === 1 ? "word" : "words"}`;
    if (charsEl) charsEl.textContent = `${characters} characters`;
  }

  async function openNotebook(notebookId) {
    await flush();
    const notebook = state.notebooks.find((n) => n.id === notebookId);
    if (!notebook) return;

    state.notebook = notebook;
    state.pages = (notebook.notebook_pages ?? []).slice().sort((a, b) => a.position - b.position);

    if (!state.pages.length) {
      const page = await api.createPage(userId, notebook.id, { position: 0 });
      state.pages = [page];
      notebook.notebook_pages = [page];
    }

    paintReader();
    await selectPage(state.pages[0].id, { animate: false });
    animateReaderIn();
  }

  function animateReaderIn() {
    if (prefersReduced()) return;
    gsap.fromTo(
      root.querySelectorAll(".nb-reader__bar, .nb-pages, .nb-canvas-wrap"),
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.65, stagger: 0.07, ease: "expo.out", clearProps: "transform" },
    );
  }

  function paintReader() {
    const notebook = state.notebook;
    const settings = prefsFor(notebook.id);

    root.innerHTML = `
      <div class="nb-reader" data-reader data-paper="${paperStyle(settings)}" data-width="${settings.width}">
        <header class="nb-reader__bar">
          <button class="nb-back" type="button" data-back>${icon("ArrowLeft", { size: 15 })}<span>Shelf</span></button>

          <div class="nb-reader__identity">
            <span class="nb-reader__icon">${esc(notebook.icon)}</span>
            <div>
              <input class="nb-reader__name" data-notebook-title value="${esc(notebook.title)}"
                     aria-label="Notebook name" maxlength="80" />
              <span class="nb-reader__meta">${esc(notebook.subject)} · ${state.pages.length} ${state.pages.length === 1 ? "page" : "pages"}</span>
            </div>
          </div>

          <div class="nb-reader__actions">
            <button class="nb-save" type="button" data-save data-state="saved" aria-live="polite">
              <span class="nb-save__dot" aria-hidden="true"></span><span>${esc(statusLabel())}</span>
            </button>
            <button class="nb-icon-btn" type="button" data-pages-toggle aria-label="Toggle page list" title="Pages">
              ${icon("Layers", { size: 16 })}
            </button>
            <div class="nb-tool__pop" data-pop="paper">
              <button class="nb-icon-btn" type="button" data-pop-trigger aria-label="Paper style" title="Paper style">
                ${icon("Pilcrow", { size: 16 })}
              </button>
              <div class="nb-pop nb-pop--right" data-pop-panel="paper">
                <div class="nb-pop__title">Paper</div>
                <div class="nb-pop__row">
                  ${PAPERS.map(
                    (paper) =>
                      `<button type="button" data-paper-set="${paper.id}" class="${settings.paper === paper.id ? "is-active" : ""}">${esc(paper.name)}</button>`,
                  ).join("")}
                </div>
                <div class="nb-pop__title">Writing width</div>
                <div class="nb-pop__row">
                  <button type="button" data-width-set="narrow" class="${settings.width === "narrow" ? "is-active" : ""}">Narrow</button>
                  <button type="button" data-width-set="medium" class="${settings.width === "medium" ? "is-active" : ""}">Medium</button>
                  <button type="button" data-width-set="wide" class="${settings.width === "wide" ? "is-active" : ""}">Wide</button>
                </div>
              </div>
            </div>
            <button class="nb-icon-btn" type="button" data-focus aria-label="Distraction-free mode" title="Distraction-free (Esc to exit)">
              ${icon("Maximize2", { size: 16 })}
            </button>
          </div>
        </header>

        <div class="nb-reader__body">
          <aside class="nb-pages" data-pages-panel aria-label="Pages">
            <div class="nb-pages__head">
              <span>Pages</span>
              <button class="nb-mini" type="button" data-add-page aria-label="Add page">${icon("Plus", { size: 14 })}</button>
            </div>
            <ul class="nb-pages__list" data-page-list></ul>
            <p class="nb-pages__hint">${icon("Cloud", { size: 12 })} Autosaves while you type</p>
          </aside>

          <section class="nb-canvas-wrap" data-canvas-wrap>
            <div class="nb-toolbar-host" data-toolbar-host>${toolbarMarkup()}</div>

            <div class="nb-canvas">
              <div class="nb-canvas__head">
                <input class="nb-page-title" data-page-title value="" aria-label="Page title" maxlength="90" placeholder="Page title" />
                <span class="nb-canvas__edited" data-page-edited></span>
              </div>
              <div class="nb-editor" data-editor></div>
            </div>

            <footer class="nb-status">
              <span data-count-words>0 words</span>
              <span data-count-chars>0 characters</span>
              <span class="nb-status__hint">Ctrl+B bold · Ctrl+F find · Ctrl+S save now</span>
            </footer>
          </section>
        </div>

        <div class="nb-find" data-find hidden>
          <label class="nb-find__field">
            ${icon("Search", { size: 14 })}
            <input type="text" placeholder="Find in page" data-find-input aria-label="Find in page" />
          </label>
          <label class="nb-find__field">
            ${icon("Replace", { size: 14 })}
            <input type="text" placeholder="Replace with" data-replace-input aria-label="Replace with" />
          </label>
          <span class="nb-find__count" data-find-count>0 matches</span>
          <div class="nb-find__actions">
            <button class="nb-mini" type="button" data-find-prev aria-label="Previous match">${icon("ChevronUp", { size: 14 })}</button>
            <button class="nb-mini" type="button" data-find-next aria-label="Next match">${icon("ChevronDown", { size: 14 })}</button>
            <button class="btn btn--sm" type="button" data-find-replace>Replace</button>
            <button class="btn btn--sm" type="button" data-find-replace-all>All</button>
            <button class="nb-mini" type="button" data-find-close aria-label="Close find">${icon("X", { size: 14 })}</button>
          </div>
        </div>
      </div>
    `;

    paintPageList();
    mountEditor(settings);
    setStatus(state.page?.id ? "saved" : "idle");
  }

  function mountEditor(settings) {
    const host = root.querySelector("[data-editor]");
    if (!host) return;
    state.editor?.destroy();

    state.editor = createNotebookEditor({
      element: host,
      content: state.page?.content ?? "<p></p>",
      placeholder: "Start writing. Paste a question, sketch an answer, highlight what matters.",
      onChange: () => {
        scheduleSave();
        paintCounts();
      },
      onSelection: () => {
        syncToolbar(root.querySelector("[data-toolbar]"), state.editor);
      },
    });

    const toolbar = root.querySelector("[data-toolbar]");
    if (toolbar) {
      bindToolbar(toolbar, state.editor, {
        find: () => toggleFind(true),
      });
      syncToolbar(toolbar, state.editor);
    }

    const canvasWrap = root.querySelector("[data-canvas-wrap]");
    if (canvasWrap) canvasWrap.style.setProperty("--nb-font-size", settings.font || "17px");

    paintCounts();
  }

  async function selectPage(pageId, { animate = true } = {}) {
    if (state.page?.id === pageId) return;
    await flush();

    const full = await api.getPage(pageId);
    state.page = full;
    state.dirty = false;

    const editorEl = root.querySelector("[data-editor]");
    if (!editorEl) return;

    state.editor?.commands.setContent(full.content || "<p></p>", false);
    paintPageList();

    const titleInput = root.querySelector("[data-page-title]");
    if (titleInput) titleInput.value = full.title;
    const edited = root.querySelector("[data-page-edited]");
    if (edited) edited.textContent = `Edited ${fmtRelative(full.updated_at)}`;

    paintCounts();
    setStatus("saved", full.updated_at);

    if (animate && !prefersReduced() && editorEl) {
      gsap.fromTo(editorEl, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" });
    }
  }

  async function addPage() {
    if (!state.notebook) return;
    const position = state.pages.length ? Math.max(...state.pages.map((p) => p.position)) + 1 : 0;
    let page;
    try {
      page = await api.createPage(userId, state.notebook.id, { position });
    } catch (error) {
      showToast({ type: "error", title: "Could not add a page", message: error.message });
      return;
    }
    state.pages.push(page);
    paintPageList();
    await selectPage(page.id);
    state.editor?.commands.focus("end");
    showToast({ type: "success", title: "Page added", message: `Page ${state.pages.length} in ${state.notebook.title}` });
  }

  async function removePage(pageId) {
    if (!state.notebook) return;
    const page = state.pages.find((p) => p.id === pageId);
    const ok = await confirmDialog({
      title: "Delete this page?",
      message: `“${page?.title ?? "Untitled page"}” and its writing will be removed. This cannot be undone.`,
      confirmLabel: "Delete page",
      danger: true,
    });
    if (!ok) return;

    try {
      await api.deletePage(pageId);
    } catch (error) {
      showToast({ type: "error", title: "Could not delete the page", message: error.message });
      return;
    }
    state.pages = state.pages.filter((p) => p.id !== pageId);
    state.notebook.notebook_pages = state.pages;

    if (!state.pages.length) {
      const replacement = await api.createPage(userId, state.notebook.id, { position: 0 });
      state.pages = [replacement];
      state.notebook.notebook_pages = state.pages;
    }
    if (state.page?.id === pageId) state.page = null;
    paintPageList();
    await selectPage(state.pages[0].id, { animate: false });
    showToast({ type: "info", title: "Page deleted" });
  }

  async function renamePage(pageId) {
    const page = state.pages.find((p) => p.id === pageId);
    if (!page) return;
    const next = await promptDialog({
      title: "Rename page",
      label: "Page title",
      value: page.title === "Untitled page" ? "" : page.title,
      confirmLabel: "Rename",
    });
    if (next === null) return;
    const title = next.trim() || "Untitled page";
    let row;
    try {
      row = await api.updatePage(pageId, { title });
    } catch (error) {
      showToast({ type: "error", title: "Could not rename the page", message: error.message });
      return;
    }
    page.title = row.title;
    if (state.page?.id === pageId) {
      state.page.title = row.title;
      const input = root.querySelector("[data-page-title]");
      if (input) input.value = row.title;
    }
    paintPageList();
  }

  async function movePage(pageId, direction) {
    const index = state.pages.findIndex((p) => p.id === pageId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= state.pages.length) return;

    const a = state.pages[index];
    const b = state.pages[target];
    await api.swapPagePositions(
      { ...a, notebook_id: state.notebook.id, user_id: userId },
      { ...b, notebook_id: state.notebook.id, user_id: userId },
    );
    const positionA = a.position;
    a.position = b.position;
    b.position = positionA;
    state.pages.sort((x, y) => x.position - y.position);
    paintPageList();
  }

  /* ------------------------------------------------------------ find */

  async function toggleFind(force) {
    const panel = root.querySelector("[data-find]");
    if (!panel) return;
    state.findOpen = force ?? !state.findOpen;
    panel.hidden = !state.findOpen;
    if (state.findOpen) {
      panel.querySelector("[data-find-input]")?.focus();
      runFind();
    }
  }

  function runFind() {
    const panel = root.querySelector("[data-find]");
    if (!panel || !state.editor) return;
    const term = panel.querySelector("[data-find-input]").value;
    const matches = findMatches(state.editor, term);
    state.matches = matches;
    state.findIndex = 0;
    const count = panel.querySelector("[data-find-count]");
    if (count) count.textContent = `${matches.length} ${matches.length === 1 ? "match" : "matches"}`;
    if (matches.length) selectMatch(state.editor, matches[0]);
  }

  function stepFind(direction) {
    if (!state.matches?.length) return;
    state.findIndex = (state.findIndex + direction + state.matches.length) % state.matches.length;
    selectMatch(state.editor, state.matches[state.findIndex]);
  }

  function replaceOne() {
    const panel = root.querySelector("[data-find]");
    if (!panel || !state.matches?.length) return;
    const replacement = panel.querySelector("[data-replace-input]").value;
    replaceMatches(state.editor, [state.matches[state.findIndex]], replacement);
    runFind();
  }

  function replaceAll() {
    const panel = root.querySelector("[data-find]");
    if (!panel || !state.matches?.length) return;
    const replacement = panel.querySelector("[data-replace-input]").value;
    const total = replaceMatches(state.editor, state.matches, replacement);
    runFind();
    showToast({ type: "success", title: `Replaced ${total} ${total === 1 ? "match" : "matches"}` });
  }

  /* ------------------------------------------------------------ library actions */

  function newNotebookDialog() {
    const body = `
      <form class="nb-form" data-new-form>
        <label class="field">
          <span class="field__label">Notebook name</span>
          <span class="input-shell"><input class="input" name="title" maxlength="80" required
                 placeholder="e.g. Physics — Light and Reflection" autocomplete="off" /></span>
        </label>
        <label class="field">
          <span class="field__label">Subject</span>
          <span class="input-shell">
            <select class="input" name="subject">
              ${NOTEBOOK_SUBJECTS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}
            </select>
          </span>
        </label>
        <div class="field">
          <span class="field__label">Cover</span>
          <div class="nb-covers" data-covers>
            ${COVERS.map(
              (cover, index) => `
              <button class="nb-cover-pick ${index === 0 ? "is-active" : ""}" type="button" data-cover-pick="${cover.id}"
                      aria-label="${esc(cover.name)}" aria-pressed="${index === 0}"
                      style="${coverStyle(cover.id)}"></button>`,
            ).join("")}
          </div>
        </div>
        <div class="field">
          <span class="field__label">Icon</span>
          <div class="nb-icons" data-icons>
            ${ICONS.map(
              (emoji, index) => `
              <button class="nb-icon-pick ${index === 0 ? "is-active" : ""}" type="button" data-icon-pick="${esc(emoji)}"
                      aria-pressed="${index === 0}">${emoji}</button>`,
            ).join("")}
          </div>
        </div>
        <p class="nb-form__error" data-form-error hidden></p>
      </form>
    `;

    const modal = openModal({
      title: "New notebook",
      subtitle: "Pick a cover and a subject — you can change everything later.",
      body,
      footer: `
        <button class="btn" type="button" data-close>Cancel</button>
        <button class="btn btn--primary" type="button" data-create>
          <span class="btn__spinner"></span><span class="btn__label">Create notebook</span>
        </button>`,
      onMount: ({ modal, close }) => {
        let cover = COVERS[0].id;
        let emoji = ICONS[0];

        modal.querySelector("[data-covers]").addEventListener("click", (event) => {
          const button = event.target.closest("[data-cover-pick]");
          if (!button) return;
          cover = button.dataset.coverPick;
          modal.querySelectorAll("[data-cover-pick]").forEach((el) => {
            const on = el === button;
            el.classList.toggle("is-active", on);
            el.setAttribute("aria-pressed", String(on));
          });
        });

        modal.querySelector("[data-icons]").addEventListener("click", (event) => {
          const button = event.target.closest("[data-icon-pick]");
          if (!button) return;
          emoji = button.dataset.iconPick;
          modal.querySelectorAll("[data-icon-pick]").forEach((el) => {
            const on = el === button;
            el.classList.toggle("is-active", on);
            el.setAttribute("aria-pressed", String(on));
          });
        });

        const create = async () => {
          const form = modal.querySelector("[data-new-form]");
          const titleInput = form.querySelector('[name="title"]');
          const subjectInput = form.querySelector('[name="subject"]');
          const title = titleInput.value.trim();
          const error = modal.querySelector("[data-form-error]");
          if (!title) {
            error.hidden = false;
            error.textContent = "Give your notebook a name.";
            titleInput.focus();
            return;
          }

          const button = modal.querySelector("[data-create]");
          button.setAttribute("aria-busy", "true");
          try {
            const notebook = await api.createNotebook(userId, {
              title,
              subject: subjectInput.value,
              cover,
              icon: emoji,
            });
            const page = await api.createPage(userId, notebook.id, { position: 0 });
            notebook.notebook_pages = [page];
            state.notebooks.unshift(notebook);
            close();
            showToast({ type: "success", title: "Notebook created", message: title });
            await openNotebook(notebook.id);
          } catch (failure) {
            error.hidden = false;
            error.textContent = failure.message ?? "Could not create the notebook.";
          } finally {
            button.removeAttribute("aria-busy");
          }
        };

        modal.querySelector("[data-create]").addEventListener("click", create);
        modal.querySelector("[data-new-form]").addEventListener("submit", (event) => {
          event.preventDefault();
          create();
        });
      },
    });
  }

  function promptDialog({ title, label, value = "", confirmLabel = "Save" }) {
    return new Promise((resolve) => {
      let settled = false;
      let handle = null;

      const finish = (result) => {
        if (settled) return;
        settled = true;
        document.removeEventListener("keydown", onKey, true);
        handle?.close();
        resolve(result);
      };

      const onKey = (event) => {
        if (event.key === "Escape") finish(null);
      };

      handle = openModal({
        title,
        body: `
          <label class="field">
            <span class="field__label">${esc(label)}</span>
            <span class="input-shell">
              <input class="input" data-prompt-input value="${esc(value)}" maxlength="90" autocomplete="off" />
            </span>
          </label>`,
        footer: `
          <button class="btn" type="button" data-prompt-cancel>Cancel</button>
          <button class="btn btn--primary" type="button" data-prompt-ok>${esc(confirmLabel)}</button>`,
        onMount: ({ modal }) => {
          const input = modal.querySelector("[data-prompt-input]");
          input.focus();
          input.select();
          modal.querySelector("[data-prompt-ok]").addEventListener("click", () => finish(input.value));
          modal.querySelector("[data-prompt-cancel]").addEventListener("click", () => finish(null));
          modal.querySelectorAll("[data-close]").forEach((button) =>
            button.addEventListener("click", () => finish(null)),
          );
          input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              finish(input.value);
            }
          });
        },
      });

      document.addEventListener("keydown", onKey, true);
    });
  }

  async function renameNotebook(notebookId) {
    const notebook = state.notebooks.find((n) => n.id === notebookId);
    if (!notebook) return;
    const next = await promptDialog({ title: "Rename notebook", label: "Notebook name", value: notebook.title, confirmLabel: "Rename" });
    if (next === null) return;
    const title = next.trim();
    if (!title) return;

    try {
      await api.updateNotebook(notebookId, { title });
    } catch (error) {
      showToast({ type: "error", title: "Could not rename", message: error.message });
      return;
    }
    notebook.title = title;
    if (state.notebook?.id === notebookId) {
      state.notebook.title = title;
      const input = root.querySelector("[data-notebook-title]");
      if (input) input.value = title;
    }
    if (root.querySelector("[data-library]")) paintLibrary({ animate: false });
    showToast({ type: "success", title: "Notebook renamed", message: title });
  }

  async function duplicateNotebook(notebookId) {
    const notebook = state.notebooks.find((n) => n.id === notebookId);
    if (!notebook) return;
    try {
      const copy = await api.duplicateNotebook(userId, notebookId, `${notebook.title} (copy)`.slice(0, 80));
      await refreshLibrary();
      showToast({ type: "success", title: "Notebook duplicated", message: copy.title });
    } catch (error) {
      showToast({ type: "error", title: "Could not duplicate", message: error.message });
    }
  }

  async function deleteNotebook(notebookId) {
    const notebook = state.notebooks.find((n) => n.id === notebookId);
    const ok = await confirmDialog({
      title: "Delete this notebook?",
      message: `“${notebook?.title ?? "This notebook"}” and all ${notebook?.notebook_pages?.length ?? 0} pages will be permanently removed.`,
      confirmLabel: "Delete notebook",
      danger: true,
    });
    if (!ok) return;

    try {
      await api.deleteNotebook(notebookId);
    } catch (error) {
      showToast({ type: "error", title: "Could not delete", message: error.message });
      return;
    }
    state.notebooks = state.notebooks.filter((n) => n.id !== notebookId);
    paintLibrary({ animate: false });
    showToast({ type: "info", title: "Notebook deleted" });
  }

  async function toggleFavourite(notebookId) {
    const notebook = state.notebooks.find((n) => n.id === notebookId);
    if (!notebook) return;
    const next = !notebook.is_favourite;
    notebook.is_favourite = next;
    const button = root.querySelector(`[data-favourite="${notebookId}"]`);
    if (button) {
      button.classList.toggle("is-on", next);
      button.setAttribute("aria-pressed", String(next));
    }
    try {
      await api.updateNotebook(notebookId, { is_favourite: next });
      showToast({ type: "info", title: next ? "Added to favourites" : "Removed from favourites" });
      if (state.favouritesOnly) paintLibrary({ animate: false });
    } catch (error) {
      notebook.is_favourite = !next;
      button?.classList.toggle("is-on", !next);
      showToast({ type: "error", title: "Could not update", message: error.message });
    }
  }

  async function refreshLibrary() {
    state.notebooks = await api.listNotebooks();
    state.loading = false;
    paintLibrary({ animate: false });
  }

  /* ------------------------------------------------------------ events */

  const search = debounce(async (value) => {
    state.query = value;
    if (value.trim().length > 1) {
      try {
        const rows = await api.searchNotebookContents(value.trim());
        state.matchIds = new Set(rows.map((row) => row.notebook_id));
      } catch {
        state.matchIds = new Set();
      }
    } else {
      state.matchIds = new Set();
    }
    const active = root.querySelector("[data-search]");
    const caret = active && document.activeElement === active ? (active.selectionStart ?? active.value.length) : null;
    paintLibrary({ animate: false });
    const input = root.querySelector("[data-search]");
    if (input && caret !== null) {
      input.focus();
      const at = Math.min(caret, input.value.length);
      input.setSelectionRange(at, at);
    }
  }, 260);

  const onClick = async (event) => {
    const target = event.target;

    if (target.closest("[data-new-notebook]")) return newNotebookDialog();

    const favourite = target.closest("[data-favourite]");
    if (favourite) {
      event.stopPropagation();
      return toggleFavourite(favourite.dataset.favourite);
    }

    const rename = target.closest("[data-rename]");
    if (rename) return renameNotebook(rename.dataset.rename);

    const duplicate = target.closest("[data-duplicate]");
    if (duplicate) return duplicateNotebook(duplicate.dataset.duplicate);

    const remove = target.closest("[data-delete]");
    if (remove) return deleteNotebook(remove.dataset.delete);

    const subject = target.closest("[data-subject]");
    if (subject) {
      state.subject = subject.dataset.subject;
      return paintLibrary({ animate: false });
    }

    if (target.closest("[data-favourites-only]")) {
      state.favouritesOnly = !state.favouritesOnly;
      return paintLibrary({ animate: false });
    }

    if (target.closest("[data-sort]")) {
      state.sort = state.sort === "edited" ? "title" : "edited";
      return paintLibrary({ animate: false });
    }

    const openButton = target.closest("[data-open-notebook]");
    if (openButton) return openNotebook(openButton.dataset.openNotebook);

    const card = target.closest("[data-notebook]");
    if (card) return openNotebook(card.dataset.notebook);

    /* ---- reader ---- */
    if (target.closest("[data-back]")) {
      await flush();
      state.notebook = null;
      state.page = null;
      state.editor?.destroy();
      state.editor = null;
      await refreshLibrary();
      return;
    }

    if (target.closest("[data-add-page]")) return addPage();

    const openPage = target.closest("[data-open-page]");
    if (openPage) return selectPage(openPage.dataset.openPage);

    const pageUp = target.closest("[data-page-up]");
    if (pageUp) return movePage(pageUp.dataset.pageUp, -1);
    const pageDown = target.closest("[data-page-down]");
    if (pageDown) return movePage(pageDown.dataset.pageDown, 1);
    const renamePageBtn = target.closest("[data-rename-page]");
    if (renamePageBtn) return renamePage(renamePageBtn.dataset.renamePage);
    const deletePageBtn = target.closest("[data-delete-page]");
    if (deletePageBtn) return removePage(deletePageBtn.dataset.deletePage);

    if (target.closest("[data-pages-toggle]")) {
      root.querySelector(".nb-pages")?.classList.toggle("is-open");
      return;
    }

    if (target.closest("[data-save]") && state.saveState.kind === "error") {
      state.dirty = true;
      return persist();
    }

    if (target.closest("[data-pop-trigger]")) {
      const host = target.closest("[data-pop]");
      host.classList.toggle("is-open");
      return;
    }

    const paper = target.closest("[data-paper-set]");
    if (paper) {
      const container = root.querySelector("[data-reader]");
      container.dataset.paper = paper.dataset.paperSet;
      prefs[state.notebook.id] = { ...prefsFor(state.notebook.id), paper: paper.dataset.paperSet };
      savePrefs();
      root.querySelectorAll("[data-paper-set]").forEach((el) => el.classList.toggle("is-active", el === paper));
      return;
    }

    const width = target.closest("[data-width-set]");
    if (width) {
      const container = root.querySelector("[data-reader]");
      container.dataset.width = width.dataset.widthSet;
      prefs[state.notebook.id] = { ...prefsFor(state.notebook.id), width: width.dataset.widthSet };
      savePrefs();
      root.querySelectorAll("[data-width-set]").forEach((el) => el.classList.toggle("is-active", el === width));
      return;
    }

    if (target.closest("[data-focus]")) {
      state.focusMode = !state.focusMode;
      root.querySelector("[data-reader]")?.classList.toggle("nb-reader--focus", state.focusMode);
      const button = root.querySelector("[data-focus]");
      if (button) button.innerHTML = icon(state.focusMode ? "Minimize2" : "Maximize2", { size: 16 });
      return;
    }

    if (target.closest("[data-find-close]")) return toggleFind(false);
    if (target.closest("[data-find-next]")) return stepFind(1);
    if (target.closest("[data-find-prev]")) return stepFind(-1);
    if (target.closest("[data-find-replace]")) return replaceOne();
    if (target.closest("[data-find-replace-all]")) return replaceAll();

    if (!target.closest("[data-pop]")) root.querySelector(".nb-pop.is-open")?.classList.remove("is-open");
  };

  const onInput = (event) => {
    const target = event.target;

    if (target.matches("[data-search]")) {
      state.query = target.value;
      return search(target.value);
    }

    if (target.matches("[data-find-input]")) return runFind();

    if (target.matches("[data-page-title]")) {
      if (!state.page) return;
      state.page.title = target.value || "Untitled page";
      markDirtyNow();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => void persist(), SAVE_DEBOUNCE);
      return;
    }

    if (target.matches("[data-notebook-title]")) {
      if (!state.notebook) return;
      state.notebook.title = target.value.trim() || state.notebook.title;
      window.clearTimeout(state.titleTimer);
      state.titleTimer = window.setTimeout(async () => {
        try {
          await api.updateNotebook(state.notebook.id, { title: state.notebook.title });
        } catch (error) {
          showToast({ type: "error", title: "Could not rename", message: error.message });
        }
      }, 700);
    }
  };

  const onKeydown = (event) => {
    if (!state.editor) return;
    const typing = event.target.matches("input, textarea, select");
    const mod = event.metaKey || event.ctrlKey;

    if (mod && event.key.toLowerCase() === "s") {
      event.preventDefault();
      window.clearTimeout(saveTimer);
      state.dirty = true;
      void persist();
      return;
    }

    if (mod && event.key.toLowerCase() === "f") {
      event.preventDefault();
      toggleFind(true);
      return;
    }

    if (event.key === "Escape") {
      if (state.findOpen) {
        toggleFind(false);
        return;
      }
      if (state.focusMode) {
        state.focusMode = false;
        root.querySelector("[data-reader]")?.classList.remove("nb-reader--focus");
        return;
      }
      if (typing) event.target.blur();
    }
  };

  const onBeforeUnload = (event) => {
    if (!state.dirty) return;
    event.preventDefault();
    event.returnValue = "";
  };

  const onVisibility = () => {
    if (document.visibilityState === "hidden" && state.dirty) void persist();
  };

  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKeydown);
  window.addEventListener("beforeunload", onBeforeUnload);
  document.addEventListener("visibilitychange", onVisibility);

  /* ------------------------------------------------------------ boot */

  paintLibrary({ animate: false });

  try {
    state.notebooks = await api.listNotebooks();
    state.loading = false;
    paintLibrary();
  } catch (error) {
    console.error("[ayaan-academia] notebooks failed to load", error);
    state.loading = false;
    state.loadError =
      error?.code === "42P01"
        ? "The notebook tables do not exist in this Supabase project yet."
        : error?.message ?? "Could not load your notebooks.";
    paintLibrary({ animate: false });
  }

  return () => {
    state.destroyed = true;
    window.clearTimeout(saveTimer);
    window.clearTimeout(state.titleTimer);
    root.removeEventListener("click", onClick);
    root.removeEventListener("input", onInput);
    root.removeEventListener("keydown", onKeydown);
    window.removeEventListener("beforeunload", onBeforeUnload);
    document.removeEventListener("visibilitychange", onVisibility);

    // Last-chance save: the view is going away, so send whatever is pending.
    if (state.dirty && state.editor && state.page) {
      const id = state.page.id;
      const html = state.editor.getHTML();
      api.updatePage(id, { content: html, title: nextTitle(state.page.title, html) }).catch(() => {});
    }
    state.editor?.destroy();
    state.editor = null;
  };
}

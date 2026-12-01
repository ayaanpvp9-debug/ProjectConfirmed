/**
 * The notebook editor.
 *
 * Built on TipTap (ProseMirror). This module owns the document schema, the
 * toolbar markup and the small amount of glue between the two — the view above
 * it owns notebooks, pages and saving.
 */
import { Editor, Extension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import FontFamily from "@tiptap/extension-font-family";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import CharacterCount from "@tiptap/extension-character-count";
import Placeholder from "@tiptap/extension-placeholder";
import { icon } from "../lib/icons.js";
import { esc } from "../lib/dom.js";
import { FONT_FAMILIES, FONT_SIZES, HIGHLIGHTS, TEXT_COLORS } from "./covers.js";

/* --------------------------------------------------------------- extensions */

/** `font-size` as a text-style attribute, so it nests with colour + highlight. */
const FontSize = Extension.create({
  name: "fontSize",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) =>
              attributes.fontSize ? { style: `font-size: ${attributes.fontSize}` } : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (size) =>
        ({ chain }) =>
          chain().setMark("textStyle", { fontSize: size }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark("textStyle", { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});

/** Line height + space-after for paragraphs and headings. */
const Spacing = Extension.create({
  name: "spacing",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) =>
              attributes.lineHeight ? { style: `line-height: ${attributes.lineHeight}` } : {},
          },
          spaceAfter: {
            default: null,
            parseHTML: (element) => element.style.marginBottom || null,
            renderHTML: (attributes) =>
              attributes.spaceAfter ? { style: `margin-bottom: ${attributes.spaceAfter}` } : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setLineHeight:
        (value) =>
        ({ commands }) => {
          commands.updateAttributes("paragraph", { lineHeight: value });
          commands.updateAttributes("heading", { lineHeight: value });
          return true;
        },
      setSpaceAfter:
        (value) =>
        ({ commands }) => {
          commands.updateAttributes("paragraph", { spaceAfter: value });
          commands.updateAttributes("heading", { spaceAfter: value });
          return true;
        },
    };
  },
});

function extensions(placeholder) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      codeBlock: { HTMLAttributes: { class: "nb-code" } },
    }),
    Underline,
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Spacing,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Table.configure({ resizable: false, allowTableNodeSelection: true }),
    TableRow,
    TableHeader,
    TableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    CharacterCount,
    Placeholder.configure({ placeholder }),
  ];
}

/* ------------------------------------------------------------------ factory */

export function createNotebookEditor({ element, content = "", placeholder = "Start writing…", onChange, onSelection }) {
  const editor = new Editor({
    element,
    extensions: extensions(placeholder),
    content: content || "<p></p>",
    editorProps: {
      attributes: {
        class: "nb-prose",
        spellcheck: "true",
        "aria-label": "Notebook page",
      },
    },
    onUpdate: ({ editor: instance }) => onChange?.(instance.getHTML()),
    onSelectionUpdate: ({ editor: instance }) => onSelection?.(instance),
    onTransaction: ({ editor: instance }) => onSelection?.(instance),
  });

  return editor;
}

/* ------------------------------------------------------------------ toolbar */

const group = (children, label) =>
  `<div class="nb-tool__group" role="group" aria-label="${label}">${children}</div>`;

const btn = (command, iconName, label, { extra = "" } = {}) => `
  <button class="nb-tool__btn" type="button" data-cmd="${command}" aria-label="${label}" title="${label}" ${extra}>
    ${icon(iconName, { size: 16 })}
  </button>`;

const select = (name, options, label) => `
  <label class="nb-tool__select" title="${label}">
    <span class="sr-only">${label}</span>
    <select data-select="${name}" aria-label="${label}">${options}</select>
    ${icon("ChevronDown", { size: 13 })}
  </label>`;

export function toolbarMarkup() {
  const headingOptions = `
    <option value="p">Body</option>
    <option value="1">Heading 1</option>
    <option value="2">Heading 2</option>
    <option value="3">Heading 3</option>`;

  const fontOptions = FONT_FAMILIES.map(
    (font) => `<option value="${esc(font.value)}">${esc(font.label)}</option>`,
  ).join("");

  const sizeOptions = FONT_SIZES.map((size) => `<option value="${size}">${size.replace("px", "")}</option>`).join("");

  const highlightSwatches = HIGHLIGHTS.map(
    (pen) =>
      `<button class="nb-swatch" type="button" data-highlight="${pen.value}" title="${pen.name}"
               aria-label="Highlight ${pen.name}" style="--swatch:${pen.value}"></button>`,
  ).join("");

  const colorSwatches = TEXT_COLORS.map(
    (color) =>
      `<button class="nb-swatch nb-swatch--dot" type="button" data-color="${color}" title="${color}"
               aria-label="Text colour ${color}" style="--swatch:${color}"></button>`,
  ).join("");

  return `
    <div class="nb-tool" data-toolbar>
      <div class="nb-tool__scroll">
        ${group(
          `${btn("undo", "Undo2", "Undo (Ctrl+Z)")}${btn("redo", "Redo2", "Redo (Ctrl+Shift+Z)")}`,
          "History",
        )}
        ${group(
          `${select("heading", headingOptions, "Text style")}${select("font", `<option value="">Font</option>${fontOptions}`, "Font family")}${select("size", `<option value="">Size</option>${sizeOptions}`, "Font size")}`,
          "Typography",
        )}
        ${group(
          `${btn("bold", "Bold", "Bold (Ctrl+B)")}${btn("italic", "Italic", "Italic (Ctrl+I)")}${btn(
            "underline",
            "Underline",
            "Underline (Ctrl+U)",
          )}${btn("strike", "Strikethrough", "Strikethrough")}`,
          "Emphasis",
        )}
        ${group(
          `<div class="nb-tool__pop" data-pop="color">
             ${btn("color", "Palette", "Text colour")}
             <div class="nb-pop" data-pop-panel="color">
               <div class="nb-pop__title">Text colour</div>
               <div class="nb-pop__swatches">${colorSwatches}</div>
               <button class="nb-pop__reset" type="button" data-cmd="unsetColor">Default colour</button>
             </div>
           </div>
           <div class="nb-tool__pop" data-pop="highlight">
             ${btn("highlight", "Highlighter", "Highlight")}
             <div class="nb-pop" data-pop-panel="highlight">
               <div class="nb-pop__title">Highlight</div>
               <div class="nb-pop__swatches">${highlightSwatches}</div>
               <button class="nb-pop__reset" type="button" data-cmd="unsetHighlight">Remove highlight</button>
             </div>
           </div>`,
          "Colour",
        )}
        ${group(
          `${btn("left", "AlignLeft", "Align left")}${btn("center", "AlignCenter", "Align centre")}${btn(
            "right",
            "AlignRight",
            "Align right",
          )}${btn("justify", "AlignJustify", "Justify")}`,
          "Alignment",
        )}
        ${group(
          `${btn("bulletList", "ListChecks", "Bullet list")}${btn("orderedList", "ListOrdered", "Numbered list")}${btn(
            "taskList",
            "CheckCheck",
            "Checklist",
          )}${btn("blockquote", "Quote", "Quote")}`,
          "Structure",
        )}
        ${group(
          `${btn("divider", "Minus", "Divider")}${btn("table", "Columns3", "Insert table")}${btn(
            "clear",
            "Eraser",
            "Clear formatting",
          )}`,
          "Insert",
        )}
        ${group(
          `<div class="nb-tool__pop" data-pop="spacing">
             ${btn("spacing", "Rows3", "Line spacing")}
             <div class="nb-pop" data-pop-panel="spacing">
               <div class="nb-pop__title">Line spacing</div>
               <div class="nb-pop__row">
                 <button type="button" data-lineheight="1.2">Tight</button>
                 <button type="button" data-lineheight="1.6">Normal</button>
                 <button type="button" data-lineheight="2">Airy</button>
               </div>
               <div class="nb-pop__title">Paragraph spacing</div>
               <div class="nb-pop__row">
                 <button type="button" data-spaceafter="0.4rem">Small</button>
                 <button type="button" data-spaceafter="0.9rem">Medium</button>
                 <button type="button" data-spaceafter="1.6rem">Large</button>
               </div>
             </div>
           </div>
           <button class="nb-tool__btn" type="button" data-cmd="find" aria-label="Find and replace" title="Find and replace (Ctrl+F)">
             ${icon("Search", { size: 16 })}
           </button>`,
          "More",
        )}
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------- wiring */

const ACTIVE_STATES = {
  bold: "bold",
  italic: "italic",
  underline: "underline",
  strike: "strike",
  bulletList: "bulletList",
  orderedList: "orderedList",
  taskList: "taskList",
  blockquote: "blockquote",
};

export function syncToolbar(toolbar, editor) {
  if (!toolbar || !editor) return;

  Object.entries(ACTIVE_STATES).forEach(([command, mark]) => {
    const button = toolbar.querySelector(`[data-cmd="${command}"]`);
    if (!button) return;
    const active = editor.isActive(mark);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  ["left", "center", "right", "justify"].forEach((align) => {
    const button = toolbar.querySelector(`[data-cmd="${align}"]`);
    if (!button) return;
    const active = editor.isActive({ textAlign: align });
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const headingSelect = toolbar.querySelector('[data-select="heading"]');
  if (headingSelect) {
    const level = [1, 2, 3].find((n) => editor.isActive("heading", { level: n }));
    headingSelect.value = level ? String(level) : "p";
  }

  const fontSelect = toolbar.querySelector('[data-select="font"]');
  if (fontSelect) fontSelect.value = editor.getAttributes("textStyle").fontFamily ?? "";

  const sizeSelect = toolbar.querySelector('[data-select="size"]');
  if (sizeSelect) sizeSelect.value = editor.getAttributes("textStyle").fontSize ?? "";

  // Undo/redo disabled states are useful feedback, not decoration.
  const undo = toolbar.querySelector('[data-cmd="undo"]');
  if (undo) undo.disabled = !editor.can().undo();
  const redo = toolbar.querySelector('[data-cmd="redo"]');
  if (redo) redo.disabled = !editor.can().redo();
}

/**
 * Wire the toolbar buttons to the editor.
 * `handlers.find` and `handlers.dismiss` are supplied by the view.
 */
export function bindToolbar(toolbar, editor, handlers = {}) {
  if (!toolbar || !editor) return () => {};

  const closePops = () => toolbar.querySelectorAll("[data-pop]").forEach((p) => p.classList.remove("is-open"));

  const run = (command) => {
    const chain = editor.chain().focus();
    switch (command) {
      case "undo":
        return chain.undo().run();
      case "redo":
        return chain.redo().run();
      case "bold":
        return chain.toggleBold().run();
      case "italic":
        return chain.toggleItalic().run();
      case "underline":
        return chain.toggleUnderline().run();
      case "strike":
        return chain.toggleStrike().run();
      case "left":
        return chain.setTextAlign("left").run();
      case "center":
        return chain.setTextAlign("center").run();
      case "right":
        return chain.setTextAlign("right").run();
      case "justify":
        return chain.setTextAlign("justify").run();
      case "bulletList":
        return chain.toggleBulletList().run();
      case "orderedList":
        return chain.toggleOrderedList().run();
      case "taskList":
        return chain.toggleTaskList().run();
      case "blockquote":
        return chain.toggleBlockquote().run();
      case "divider":
        return chain.setHorizontalRule().run();
      case "table":
        return chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
      case "clear":
        return chain.unsetAllMarks().clearNodes().run();
      case "unsetColor":
        return chain.unsetColor().run();
      case "unsetHighlight":
        return chain.unsetHighlight().run();
      case "find":
        handlers.find?.();
        return true;
      default:
        return false;
    }
  };

  const onClick = (event) => {
    const button = event.target.closest("[data-cmd]");
    if (button && toolbar.contains(button)) {
      event.preventDefault();
      run(button.dataset.cmd);
      closePops();
      return;
    }

    const swatch = event.target.closest("[data-highlight]");
    if (swatch) {
      event.preventDefault();
      editor.chain().focus().setHighlight({ color: swatch.dataset.highlight }).run();
      closePops();
      return;
    }

    const color = event.target.closest("[data-color]");
    if (color) {
      event.preventDefault();
      editor.chain().focus().setColor(color.dataset.color).run();
      closePops();
      return;
    }

    const lineHeight = event.target.closest("[data-lineheight]");
    if (lineHeight) {
      event.preventDefault();
      editor.chain().focus().setLineHeight(lineHeight.dataset.lineheight).run();
      closePops();
      return;
    }

    const spaceAfter = event.target.closest("[data-spaceafter]");
    if (spaceAfter) {
      event.preventDefault();
      editor.chain().focus().setSpaceAfter(spaceAfter.dataset.spaceafter).run();
      closePops();
      return;
    }

    // Toggle a popover when its trigger button is clicked.
    const trigger = event.target.closest("[data-pop] > .nb-tool__btn");
    if (trigger) {
      event.preventDefault();
      const host = trigger.parentElement;
      const open = host.classList.contains("is-open");
      closePops();
      host.classList.toggle("is-open", !open);
      return;
    }

    if (!event.target.closest("[data-pop]")) closePops();
  };

  const onChange = (event) => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const chain = editor.chain().focus();

    if (target.dataset.select === "heading") {
      if (target.value === "p") chain.setParagraph().run();
      else chain.toggleHeading({ level: Number(target.value) }).run();
    }
    if (target.dataset.select === "font") {
      if (!target.value) chain.unsetFontFamily().run();
      else chain.setFontFamily(target.value).run();
    }
    if (target.dataset.select === "size") {
      if (!target.value) chain.unsetFontSize().run();
      else chain.setFontSize(target.value).run();
    }
  };

  toolbar.addEventListener("click", onClick);
  toolbar.addEventListener("change", onChange);

  return () => {
    toolbar.removeEventListener("click", onClick);
    toolbar.removeEventListener("change", onChange);
  };
}

/* ---------------------------------------------------------- find & replace */

/** Every occurrence of `term` in the document, as ProseMirror ranges. */
export function findMatches(editor, term) {
  if (!editor || !term) return [];
  const needle = term.toLowerCase();
  const found = [];

  editor.state.doc.descendants((node, position) => {
    if (!node.isText || !node.text) return;
    const haystack = node.text.toLowerCase();
    let index = haystack.indexOf(needle);
    while (index !== -1) {
      found.push({ from: position + index, to: position + index + term.length });
      index = haystack.indexOf(needle, index + needle.length);
    }
  });

  return found;
}

/** Replace one match (the last one selected) or every match, in one transaction. */
export function replaceMatches(editor, matches, replacement) {
  if (!editor || !matches.length) return 0;
  const { tr } = editor.state;
  [...matches]
    .reverse()
    .forEach(({ from, to }) => {
      if (replacement) tr.replaceWith(from, to, editor.schema.text(replacement));
      else tr.delete(from, to);
    });
  editor.view.dispatch(tr);
  return matches.length;
}

export function selectMatch(editor, match) {
  if (!editor || !match) return;
  editor.chain().focus().setTextSelection({ from: match.from, to: match.to }).scrollIntoView().run();
}

/** Word/character counts for the status bar. */
export function countsOf(editor) {
  const storage = editor?.storage?.characterCount;
  return {
    words: storage?.words?.() ?? 0,
    characters: storage?.characters?.() ?? 0,
  };
}

/**
 * Official NCERT textbook links.
 *
 * NCERT no longer serves a per-book page: `textbook.php?<code>=0-14` (the old
 * deep link) now just lands on the NCERT home page, which is why "Open" used to
 * dump you on ncert.nic.in instead of the book. What still works — and what the
 * site's own "complete book" and chapter links point at — is the flat PDF
 * folder, so every link here is built from the book code:
 *
 *   https://ncert.nic.in/textbook/pdf/<code>ps.pdf   cover, contents, foreword
 *   https://ncert.nic.in/textbook/pdf/<code>01.pdf   chapter 1 (… <code>NN.pdf)
 *
 * The single-file "complete book" zip (`<code>dd.zip`) that older NCERT links
 * pointed at is gone — the server answers those paths with the home page — so
 * the library offers the chapters themselves, which are the only official
 * downloads left. Verified against ncert.nic.in for jemh1 (Class 10
 * Mathematics): `ps.pdf` and `01.pdf` both serve the real book.
 */

export const NCERT_PDF_BASE = "https://ncert.nic.in/textbook/pdf/";

/** The four-letter+digit code NCERT files a book under, e.g. `jemh1`. */
export function ncertCode(book = {}) {
  const stored = String(book.book_code ?? "").trim().toLowerCase();
  if (stored) return stored;

  const fromUrl = /textbook(?:\.php\?|pdf\/)([a-z]{3,4}\d)/i.exec(String(book.official_url ?? ""));
  return fromUrl ? fromUrl[1].toLowerCase() : "";
}

/** How many chapters the book has, from the `chapters` column or the old URL. */
export function ncertChapterCount(book = {}) {
  const fromColumn = Number(book.chapters);
  if (Number.isFinite(fromColumn) && fromColumn > 0) return Math.min(fromColumn, 60);

  const fromUrl = /=(\d+)-(\d+)\s*$/.exec(String(book.official_url ?? ""));
  const parsed = fromUrl ? Number(fromUrl[2]) : 0;
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 60) : 0;
}

/**
 * Every official link for one book. Falls back to whatever the row stored when
 * the code cannot be read, so a hand-added book is never left unclickable.
 */
export function ncertLinks(book = {}) {
  const code = ncertCode(book);
  const fallback = String(book.official_url ?? "");

  if (!code) {
    return {
      code: "",
      chapters: 0,
      cover: fallback,
      first: fallback,
      chapter: () => fallback,
    };
  }

  const pdf = (suffix) => `${NCERT_PDF_BASE}${code}${suffix}.pdf`;
  const chapter = (n) => pdf(String(n).padStart(2, "0"));
  const chapters = ncertChapterCount(book);

  return {
    code,
    chapters,
    cover: pdf("ps"),
    first: chapters > 0 ? chapter(1) : pdf("ps"),
    chapter,
  };
}

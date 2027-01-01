import {
  DifficultyTableViewModel,
  latestDifficultyTableTimestamp
} from "./difficultyTableDisplay";

export type DifficultyTableHtmlTheme = "white" | "default" | "dark";

export type DifficultyTableHtmlDefinition = {
  id: "rc-star" | "rc-double-star";
  name: string;
  symbol: string;
  levelOrder: string[];
};

type DifficultyTableHtmlInput = {
  request: Request;
  table: DifficultyTableHtmlDefinition;
  theme: DifficultyTableHtmlTheme;
  models: DifficultyTableViewModel[];
};

const BMS_IR_BASE_URL = "https://bms-ir.org/new/song?songmd5=";
export const PUBLIC_SITE_HOME_URL = "https://monsta-bms.github.io/bms-wip-charts/";

// Static enhancement only. Never interpolate chart data or the URL into executable code.
const COPY_SCRIPT = `(() => {
  const field = document.getElementById("table-import-url");
  const button = document.getElementById("table-copy");
  const status = document.getElementById("table-copy-status");
  field.addEventListener("click", () => field.select());
  button.hidden = false;
  button.addEventListener("click", async () => {
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = "コピーしました。";
    } catch {
      field.focus();
      field.select();
      status.textContent = "自動コピーできませんでした。選択したURLをコピーしてください。";
    }
  });
})();`;
const COPY_SCRIPT_HASH = "sha256-7WD5piA/9yyF5ky3Hd3/93sCRgqBpJl/Ma4iiP9Y0zM=";

const PAGE_STYLE = `
:root {
  color-scheme: light;
  --page-bg: #eff2f4;
  --header-bg: #343737;
  --surface: #f6f8f9;
  --table-head: #e7ecee;
  --row: var(--page-bg);
  --row-alt: #eaeeef;
  --row-hover: #e0eae7;
  --text: #292d2d;
  --muted: #5c6564;
  --border: #cfd8da;
  --edge: #bdcacc;
  --link: #04583d;
  --link-hover: #064b36;
  --focus: var(--link);
  --level-bg: #d8e7e3;
  --action: #086749;
  --gutter: clamp(22px, 3vw, 48px);
}
html[data-theme="white"] {
  --page-bg: #fff;
  --surface: #fff;
  --table-head: #f5f7f6;
  --row-alt: #f8f9f9;
  --row-hover: #eef5f2;
  --border: #dfe4e2;
  --edge: #cdd4d1;
  --level-bg: #e6f0eb;
}
html[data-theme="dark"] {
  color-scheme: dark;
  --page-bg: #14171c;
  --header-bg: #1b2027;
  --surface: #12151a;
  --table-head: #1b1f25;
  --row: #14171c;
  --row-alt: #191e24;
  --row-hover: #20252d;
  --text: #e9ecf1;
  --muted: #b4bdc9;
  --border: #343b44;
  --edge: #47525e;
  --link: #7dcfb0;
  --link-hover: #9be2c8;
  --level-bg: #2b343e;
  --action: #097354;
}
*, *::before, *::after { box-sizing: border-box; }
html { min-width: 0; background: var(--page-bg); }
body {
  margin: 0;
  min-width: 0;
  min-height: 100vh;
  background: var(--page-bg);
  color: var(--text);
  font-family: "Noto Sans", "Noto Sans JP", "Yu Gothic UI", "Meiryo", sans-serif;
  line-height: 1.5;
  overflow-wrap: anywhere;
  font-size: clamp(15px, 1.05vw, 16px);
}
a { color: var(--link); text-underline-offset: .18em; }
a:hover { color: var(--link-hover); }
a:focus-visible, summary:focus-visible, input:focus-visible, button:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 3px;
}
.skip-link {
  position: fixed;
  z-index: 10;
  top: .5rem;
  left: .5rem;
  padding: .55rem .75rem;
  background: var(--surface);
  border: 2px solid var(--focus);
  transform: translateY(-180%);
}
.skip-link:focus { transform: none; }
.page-header { position: sticky; top: 0; z-index: 5; background: var(--header-bg); }
.page-header-inner, .page-main, .page-footer {
  width: min(1500px, 100% - 2 * var(--gutter));
  margin-inline: auto;
}
.page-header-inner {
  position: relative;
  min-height: 56px;
  padding: 0 .5em .22em;
  display: flex;
  align-items: center;
  gap: clamp(20px,2vw,38px);
  font-size: clamp(13px, 1.076vw, 17px);
}
.page-header a, .page-header button {
  display: inline-flex;
  align-items: center;
  color: white;
  text-decoration: none;
  font-size: 15px;
  font-weight: 550;
  white-space: nowrap;
  min-height: 44px;
}
.page-header :is(a,button):focus-visible { outline-color: white; }
.page-header .home-link {
  margin-right: auto;
  gap: .56em;
  min-height: 44px;
  font-size: clamp(21px,1.58vw,24px);
  letter-spacing: -.035em;
  line-height: 1.25;
  font-weight: 650;
}
.home-link svg { width: 1.68em; height: .98em; transform: scaleX(1.3); }
.switches { display: flex; gap: clamp(14px,2.25vw,42px); align-items: center; }
.switches a:hover, .theme-options a:hover { text-decoration: underline; text-underline-offset: .3em; }
.page-header a[aria-current] { color: #b4e7d3; box-shadow: inset 0 -2px #99d9bf; }
.page-header .post-link {
  justify-content: center;
  background: #086a4a;
  min-width: 112px;
  min-height: 38px;
  border-radius: 6px;
  font-weight: 590;
}
.page-header .post-link:hover { background: #087c56; }
.page-header button {
  cursor: pointer;
  justify-content: center;
  font-family: inherit;
  padding: 0;
  border: 0;
  background: transparent;
  width: 36px;
}
.page-header button:hover { background: #ffffff14; }
.theme-options { display: flex; gap: 16px; align-items: center; }
.mobile-panel {
  inset: 56px max(var(--gutter), (100% - 1500px) / 2) auto auto;
  margin: 0;
  border: 0;
  padding: 6px 18px 14px;
  background: var(--header-bg);
  box-shadow: 0 8px 16px #0002;
  max-height: calc(100dvh - 70px);
  overflow: auto;
  overscroll-behavior: contain;
}
.mobile-panel .switches, .page-header .mobile-menu { display: none; }
@media (max-width: 1220px) {
  .page-header-inner { gap: 1.6vw; }
  .switches { gap: 1.8vw; }
}
@media (max-width: 1024px) {
  :root { --gutter: 20px; }
  .page-header-inner { min-height: 62px; padding: 0; gap: 12px; }
  .page-header-inner > .switches, .page-header .theme-menu { display: none; }
  .page-header .mobile-menu { display: inline-flex; font-size: 24px; width: 44px; }
  .mobile-panel { top: 62px; width: min(340px,100% - 2 * var(--gutter)); }
  .mobile-panel .switches { display: grid; grid-template-columns: repeat(2,1fr); gap: 0 16px; }
  .mobile-panel .switches a { border-top: 1px solid #53585a; justify-content: center; min-height: 48px; }
  .mobile-panel .theme-options {
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    padding: 6px 0 0;
    border-top: 1px solid #53585a;
  }
}
/* In older browsers keep the links inline so the table needs no menu script. */
@supports not selector(:popover-open) {
  .page-header { position: static; }
  .page-header-inner { flex-wrap: wrap; }
  .page-header .theme-menu, .page-header .mobile-menu { display: none; }
  .page-header .mobile-panel { width: 100%; padding: 0; max-height: none; box-shadow: none; }
  .theme-options { justify-content: end; }
}
@media (max-width: 769px) {
  :root { --gutter: 16px; }
  .page-header .home-link { font-size: 20px; gap: 9px; }
  .page-header .post-link { min-width: 100px; }
}
@media (max-width: 579px) {
  :root { --gutter: 14px; }
  .page-header-inner { min-height: 56px; gap: 4px; }
  .page-header .home-link { font-size: clamp(16px,4.9vw,21px); gap: 6px; }
  .home-link svg { width: 1.35em; }
  .page-header .post-link { font-size: 14px; min-width: 88px; min-height: 40px; }
  .page-header .mobile-menu { width: 36px; }
  .mobile-panel { top: 56px; }
}
@media (max-width: 375px) {
  :root { --gutter: 10px; }
  .page-header-inner { gap: 2px; }
  .page-header .home-link { font-size: clamp(15px,4.3vw,16px); gap: 4px; }
  .page-header .post-link { min-width: 73px; font-size: 13px; }
}
.page-main { padding-block: 24px; scroll-margin-top: 68px; }
.intro { margin-bottom: 24px; }
.intro p { margin: .6rem 0 .9rem; color: var(--muted); line-height: 1.7; font-size: .94rem; }
h1 { margin: 0; font-size: clamp(21px,2vw,25px); line-height: 1.35; font-weight: 650; }
.intro-title, .stats { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem 1rem; }
.stats { color: var(--muted); font-size: .9rem; }
.stats strong { color: var(--text); font-weight: 600; }
.table-import {
  display: flex;
  gap: .45rem .85rem;
  flex-wrap: wrap;
  align-items: center;
  padding: .75rem 1rem;
  font-size: .94rem;
  background: var(--table-head);
  border-block: 1px solid var(--edge);
}
.table-import label { font-weight: 600; }
.table-import input, .table-import button {
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--edge);
  border-radius: 5px;
  min-width: 0;
  min-height: 44px;
  padding: .45rem .7rem;
}
.table-import input { flex: 1 1 18rem; }
.table-import button {
  color: white;
  border-color: var(--action);
  background: var(--action);
  cursor: pointer;
  font-weight: 600;
}
.table-import button:hover, .cell-download .action-link:hover { background: #075b42; }
.table-import [role="status"]:not(:empty) { flex-basis: 100%; }
.table-import [role="status"]:empty { display: none; }
@media (max-width: 760px) {
  .page-main { padding-top: 18px; }
  .table-import { padding: .6rem; gap: .5rem; }
  .table-import input { order: 1; flex-basis: 100%; }
  .table-import button { margin-left: auto; font-size: .875rem; }
  .table-import [role="status"] { order: 2; }
}
.level-section { margin-top: 1.3rem; scroll-margin-top: 76px; }
.level-heading {
  margin: 0;
  padding: .35rem .65rem;
  background: var(--level-bg);
  border-block: 1px solid var(--edge);
  color: var(--link);
  font-size: 1rem;
  line-height: 1.5;
  font-weight: 650;
  scroll-margin-top: 76px;
}
.table-shell { min-width: 0; }
.difficulty-table { width: 100%; table-layout: fixed; border-collapse: collapse; }
.difficulty-table caption {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
}
.difficulty-table th, .difficulty-table td {
  min-width: 0;
  padding: .4375rem .5625rem;
  border-bottom: 1px solid var(--border);
  text-align: left;
  vertical-align: middle;
  overflow-wrap: anywhere;
  word-break: normal;
}
.difficulty-table tbody:last-of-type tr:last-child td { border-bottom-color: var(--edge); }
.difficulty-table th { padding-block: .5rem; background: var(--table-head); color: var(--muted); font-size: .875rem; font-weight: 550; }
.difficulty-table th:nth-last-child(-n+2) { text-align: center; }
.difficulty-table tbody:nth-of-type(odd) .chart-row { background: var(--row); }
.difficulty-table tbody:nth-of-type(even) .chart-row { background: var(--row-alt); }
@media (hover: hover) { .difficulty-table tbody .chart-row:hover { background: var(--row-hover); } }
.cell-difficulty { color: var(--link); font-weight: 650; white-space: nowrap; }
.title-link { color: var(--text); font-weight: 650; text-decoration: underline; text-decoration-color: var(--edge); }
.title-link:hover { text-decoration-color: currentColor; }
.cell-artist { color: var(--muted); }
.comment-summary { display: flex; flex-wrap: wrap; align-items: center; gap: .1rem .4rem; }
.original-difficulty { min-width: 0; color: var(--muted); font-size: .875rem; }
/* Each disclosure controls only the following row in its own row group.
   Browsers without :has show the text without an unusable toggle. */
.row-comment { display: none; }
.comment-row { background: var(--surface); }
@supports selector(:has(*)) {
  .row-comment { display: inline-block; }
  .difficulty-table .chart-row:not(:has(.row-comment[open])) + .comment-row { display: none; }
  .difficulty-table tbody .chart-row:has(.row-comment[open]) { background: var(--row-hover); }
}
.row-comment summary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  min-height: 40px;
  padding: .25rem .5rem;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: transparent;
  color: var(--link);
  cursor: pointer;
  font-size: 1.05rem;
  line-height: 1;
  list-style: none;
}
.row-comment summary::-webkit-details-marker { display: none; }
.row-comment summary:hover { background: var(--row-hover); border-color: var(--link); }
.row-comment summary:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.row-comment summary:active,
.row-comment[open] summary { background: var(--level-bg); border-color: var(--link); }
.comment-detail {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: .25rem 1rem;
  align-items: baseline;
  padding-block: .25rem;
}
.comment-label { color: var(--muted); font-size: .875rem; font-weight: 600; }
.comment-body {
  max-width: 64em;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.action-link {
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 40px;
  min-height: 40px;
  padding: .25rem .5rem;
  border: 0;
  background: none;
  font-size: .9rem;
  font-weight: 600;
}
.action-link:hover { text-decoration-thickness: 2px; }
.cell-download .action-link {
  background: var(--action);
  color: white;
  min-width: 54px;
  min-height: 36px;
  text-decoration: none;
  border-radius: 6px;
}
.missing { color: var(--muted); }
.mobile-label { display: none; color: var(--muted); font-size: .75rem; font-weight: 800; }
.empty-state, .error-state {
  padding: clamp(1.25rem, 5vw, 2.5rem);
  border: 1px solid var(--border);
  background: var(--surface);
  text-align: center;
}
.empty-state p, .error-state p { margin: .3rem 0; }
.resource-links { margin: 1.5rem 0 0; color: var(--muted); font-size: .875rem; }
.resource-links summary { cursor: pointer; font-weight: 650; min-height: 40px; padding-block: .45rem; }
.resource-link-list { display: flex; flex-wrap: wrap; gap: .5rem 1rem; margin: .25rem 0 0; }
.page-footer { padding-block: 0 2rem; color: var(--muted); font-size: .8rem; }
@media (min-width: 960px) {
  col.col-difficulty { width: 5.5rem; }
  col.col-artist { width: 18%; }
  col.col-authors { width: 15%; }
  col.col-comment { width: max(12rem, 16%); }
  col.col-origin, col.col-download { width: 4.5rem; }
  .difficulty-table :is(.cell-origin, .cell-download) { padding-inline: .25rem; text-align: center; }
  .difficulty-table th:nth-last-child(-n+2) { white-space: nowrap; padding-inline: .25rem; }
}
@media (max-width: 959px) {
  .difficulty-table, .difficulty-table tbody { display: block; width: 100%; }
  .difficulty-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
  .difficulty-table .chart-row {
    display: grid;
    grid-template-columns: minmax(6.5rem, .38fr) minmax(0, 1fr);
    grid-template-areas:
      "difficulty title"
      "artist authors"
      "comment comment"
      "origin download";
    min-width: 0;
    padding: .5rem;
    border-bottom: 1px solid var(--border);
    gap: .4rem .65rem;
  }
  .difficulty-table .comment-row {
    display: block;
    padding: .5rem;
    border-bottom: 1px solid var(--border);
  }
  .difficulty-table tbody:last-of-type tr:last-child { border-bottom-color: var(--edge); }
  .difficulty-table td {
    display: block;
    width: auto;
    padding: 0;
    border: 0;
  }
  .cell-difficulty { grid-area: difficulty; }
  .cell-title { grid-area: title; }
  .cell-artist { grid-area: artist; }
  .cell-authors { grid-area: authors; }
  .cell-comment { grid-area: comment; }
  .cell-comment .mobile-label { display: inline; margin: 0 .25rem 0 0; }
  .original-difficulty .short-label { display: none; }
  .comment-summary { justify-content: space-between; }
  .cell-origin { grid-area: origin; }
  .cell-download { grid-area: download; }
  .mobile-label { display: block; margin-bottom: .1rem; }
  .switch-link, .action-link, .row-comment summary { min-width: 44px; min-height: 44px; }
  .cell-download .action-link, .cell-origin .action-link { width: 100%; min-height: 44px; }
  .cell-origin .action-link { border: 1px solid var(--edge); border-radius: 6px; }
}
@media (max-width: 599px) {
  .difficulty-table .chart-row {
    grid-template-columns: minmax(5.2rem, .7fr) minmax(0, 1.3fr);
    gap: .65rem .6rem;
    padding: .8rem .35rem;
  }
  .cell-title .mobile-label, .cell-difficulty .mobile-label { display: none; }
  .cell-title { font-size: 1rem; }
  .comment-detail { grid-template-columns: minmax(0, 1fr); }
  .cell-origin .mobile-label, .cell-download .mobile-label { display: inline; margin-right: .35rem; }
}`;

export function getDifficultyTableHtmlTheme(request: Request): DifficultyTableHtmlTheme {
  const theme = new URL(request.url).searchParams.get("theme");
  return theme === "white" || theme === "dark" ? theme : "default";
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"'=]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
    "=": "&#61;"
  })[character] ?? character);
}

function absoluteUrl(request: Request, path: string): string {
  return new URL(path, request.url).toString();
}

function safeHttpUrl(value: string | null): string | null {
  if (!value) {
    return null;
  }
  try {
    const parsed = new URL(value);
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function safeDownloadUrl(value: string, request: Request): string | null {
  const safeValue = safeHttpUrl(value);
  if (!safeValue) {
    return null;
  }
  const parsed = new URL(safeValue);
  const requestUrl = new URL(request.url);
  if (parsed.origin !== requestUrl.origin || !/^\/api\/files\/[^/]+$/u.test(parsed.pathname)) {
    return null;
  }
  return parsed.toString();
}

function timestampValue(value: string): number | null {
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/u.test(value)
    ? `${value.replace(" ", "T")}Z`
    : value;
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatJstTimestamp(value: string | null): string {
  if (!value) {
    return "—";
  }
  const parsed = timestampValue(value);
  if (parsed === null) {
    return "—";
  }
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date(parsed));
  const values = new Map(parts.map((part) => [part.type, part.value]));
  return `${values.get("year")}/${values.get("month")}/${values.get("day")} ${values.get("hour")}:${values.get("minute")}`;
}

function levelSectionId(level: string): string {
  return /^\d+$/u.test(level) ? `level-${level}-heading` : "level-other-heading";
}

// The table must stay usable without site JavaScript, including on a 503 page.
function renderPageHeader(table: DifficultyTableHtmlDefinition, theme: DifficultyTableHtmlTheme): string {
  const tableLink = (id: DifficultyTableHtmlDefinition["id"], label: string) => {
    const current = id === table.id ? ' aria-current="page"' : "";
    return `<a class="switch-link" href="/difficulty-tables/${id}?theme=${theme}"${current}>${label}</a>`;
  };
  const themeLink = (value: DifficultyTableHtmlTheme, label: string) => {
    const current = value === theme ? ' aria-current="page"' : "";
    return `<a class="switch-link" href="/difficulty-tables/${table.id}?theme=${value}"${current}>${label}</a>`;
  };
  const navigation = `<nav class="switches" aria-label="共通ナビゲーション">
        ${tableLink("rc-star", "RC★")}
        ${tableLink("rc-double-star", "RC★★")}
        <a href="${PUBLIC_SITE_HOME_URL}guide.html?theme=${theme}">使い方</a>
        <a href="${PUBLIC_SITE_HOME_URL}list.html?theme=${theme}">投稿一覧</a>
        <a href="${PUBLIC_SITE_HOME_URL}changelog.html?theme=${theme}">更新履歴</a>
        <a href="${PUBLIC_SITE_HOME_URL}links.html?theme=${theme}">他サイト</a>
      </nav>`;
  const themes = `<nav class="theme-options" aria-label="テーマの切替">
        ${themeLink("white", "ホワイト")}
        ${themeLink("default", "デフォルト")}
        ${themeLink("dark", "ダーク")}
      </nav>`;
  return `<header class="page-header">
    <div class="page-header-inner">
      <a class="home-link" aria-label="リサイクルセンターへ戻る" href="${PUBLIC_SITE_HOME_URL}?theme=${theme}">
        <svg aria-hidden="true" viewBox="0 0 32 26" fill="currentColor"><path d="M0 21h4v5H0zm7-5h4v10H7zm7-5h4v15h-4zm7-5h4v20h-4zm7-6h4v26h-4z"/></svg>リサイクルセンター</a>
      ${navigation}
      <button type="button" class="theme-menu" popovertarget="table-menu" aria-label="テーマの切替" title="テーマの切替">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 1a11 11 0 0 0 0 22z" fill="currentColor"/></svg>
      </button>
      <a class="post-link" href="${PUBLIC_SITE_HOME_URL}index.html?theme=${theme}#post">差分を投稿</a>
      <button type="button" class="mobile-menu" popovertarget="table-menu" aria-label="メニュー">☰</button>
      <div class="mobile-panel" id="table-menu" popover="auto">${navigation}${themes}</div>
    </div>
  </header>`;
}

function renderMissing(): string {
  return '<span class="missing" aria-label="情報なし">—</span>';
}

function renderModelRow(model: DifficultyTableViewModel, request: Request, commentId: string): string {
  const displayTitle = model.displayTitle || "—";
  const escapedTitle = escapeHtml(displayTitle);
  const md5 = model.md5.toLowerCase();
  const titleContent = /^[0-9a-f]{32}$/u.test(md5)
    ? `<a class="title-link" href="${BMS_IR_BASE_URL}${md5}" target="_blank" rel="noopener noreferrer" title="BMS-IRで譜面情報を開く" aria-label="${escapeHtml(`${displayTitle}をBMS-IRで開く`)}">${escapedTitle}</a>`
    : escapedTitle;
  const originUrl = safeHttpUrl(model.originUrl);
  const originContent = originUrl
    ? `<a class="action-link" href="${escapeHtml(originUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(`${displayTitle}の原曲・本体配布ページを開く`)}">原曲</a>`
    : renderMissing();
  const downloadUrl = safeDownloadUrl(model.downloadUrl, request);
  const downloadContent = downloadUrl
    ? `<a class="action-link" href="${escapeHtml(downloadUrl)}" aria-label="${escapeHtml(`${displayTitle}の譜面ファイルをダウンロード`)}">DL</a>`
    : renderMissing();
  const hasComment = Boolean(model.postComment.trim());
  const commentToggle = hasComment
    ? `<details class="row-comment"><summary aria-label="${escapeHtml(`${displayTitle}の投稿者コメント`)}" aria-controls="${commentId}" title="投稿者コメントを開閉"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4.8 17A9 9 0 0 1 2 10.8C2 6 6.5 2.5 12 2.5s10 3.5 10 8.3-4.5 8.4-10 8.4a12 12 0 0 1-3-.4L3 22z"/></svg></summary></details>`
    : "";
  const commentRow = hasComment
    ? `<tr class="comment-row" role="row" id="${commentId}">
          <td role="cell" colspan="7">
            <div class="comment-detail"><span class="comment-label">投稿者コメント</span><div class="comment-body">${escapeHtml(model.postComment)}</div></div>
          </td>
        </tr>`
    : "";
  return `<tbody role="rowgroup">
        <tr class="chart-row" role="row">
          <td role="cell" class="cell-difficulty" data-label="難易度"><span class="mobile-label" aria-hidden="true">難易度</span>${escapeHtml(model.levelLabel)}</td>
          <td role="cell" class="cell-title" data-label="曲名"><span class="mobile-label" aria-hidden="true">曲名</span>${titleContent}</td>
          <td role="cell" class="cell-artist" data-label="アーティスト"><span class="mobile-label" aria-hidden="true">アーティスト</span>${model.displayArtist ? escapeHtml(model.displayArtist) : renderMissing()}</td>
          <td role="cell" class="cell-authors" data-label="差分作者一覧"><span class="mobile-label" aria-hidden="true">差分作者一覧</span>${model.authorsText ? escapeHtml(model.authorsText) : renderMissing()}</td>
          <td role="cell" class="cell-comment" data-label="元難易度・投稿者コメント"><div class="comment-summary"><span class="original-difficulty"><span class="mobile-label" aria-hidden="true">元難易度</span><span class="short-label" aria-hidden="true">元</span> ${escapeHtml(model.originalDifficulty)}</span>${commentToggle}</div></td>
          <td role="cell" class="cell-origin" data-label="原曲">${originUrl ? "" : '<span class="mobile-label" aria-hidden="true">原曲</span>'}${originContent}</td>
          <td role="cell" class="cell-download" data-label="DL">${downloadUrl ? "" : '<span class="mobile-label" aria-hidden="true">DL</span>'}${downloadContent}</td>
        </tr>${commentRow}
      </tbody>`;
}

function renderLevelSection(
  table: DifficultyTableHtmlDefinition,
  level: string,
  models: DifficultyTableViewModel[],
  request: Request
): string {
  const id = levelSectionId(level);
  const heading = `${table.symbol}${level}（${models.length}譜面）`;
  return `<section class="level-section" aria-labelledby="${id}">
      <h2 class="level-heading" id="${id}">${escapeHtml(heading)}</h2>
      <div class="table-shell">
        <table class="difficulty-table" role="table" aria-labelledby="${id}">
          <caption>${escapeHtml(heading)}の譜面一覧</caption>
          <colgroup>
            <col class="col-difficulty"><col class="col-title"><col class="col-artist"><col class="col-authors"><col class="col-comment"><col class="col-origin"><col class="col-download">
          </colgroup>
          <thead role="rowgroup"><tr role="row">
            <th role="columnheader" scope="col">難易度</th><th role="columnheader" scope="col">曲名</th><th role="columnheader" scope="col">アーティスト</th><th role="columnheader" scope="col">差分作者一覧</th><th role="columnheader" scope="col">元難易度・投稿者コメント</th><th role="columnheader" scope="col">原曲</th><th role="columnheader" scope="col">DL</th>
          </tr></thead>
          ${models.map((model, index) => renderModelRow(model, request, `${id}-comment-${index + 1}`)).join("\n          ")}
        </table>
      </div>
    </section>`;
}

function renderHead(
  request: Request,
  table: DifficultyTableHtmlDefinition,
  theme: DifficultyTableHtmlTheme
): string {
  const headerUrl = absoluteUrl(request, `/api/difficulty-tables/${table.id}/header.json`);
  return `<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="script-src '${COPY_SCRIPT_HASH}'; base-uri 'none'; object-src 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="bmstable" content="${escapeHtml(headerUrl)}">
  <title>${escapeHtml(table.name)}</title>
  <style>${PAGE_STYLE}</style>
</head>`;
}

function renderResourceLinks(request: Request, table: DifficultyTableHtmlDefinition): string {
  const headerUrl = absoluteUrl(request, `/api/difficulty-tables/${table.id}/header.json`);
  const dataUrl = absoluteUrl(request, `/api/difficulty-tables/${table.id}/data.json`);
  return `<details class="resource-links"><summary>難易度表の取込用リンク</summary><p class="resource-link-list"><a href="${escapeHtml(headerUrl)}">header.json</a><a href="${escapeHtml(dataUrl)}">data.json</a></p></details>`;
}

export function buildDifficultyTableHtml(input: DifficultyTableHtmlInput): string {
  let latestUpdatedAt: string | null = null;
  for (const model of input.models) {
    latestUpdatedAt = latestDifficultyTableTimestamp(latestUpdatedAt, model.updatedAt);
  }
  const sections = input.table.levelOrder.flatMap((level) => {
    const models = input.models.filter((model) => model.level === level);
    return models.length > 0 ? [renderLevelSection(input.table, level, models, input.request)] : [];
  });
  const content = sections.length > 0
    ? sections.join("\n    ")
    : `<div class="empty-state"><p>現在、この難易度に掲載されている譜面はありません。</p><p><a href="${PUBLIC_SITE_HOME_URL}list.html?theme=${input.theme}">投稿一覧を見る</a></p></div>`;
  return `<!doctype html>
<html lang="ja" data-theme="${input.theme}">
${renderHead(input.request, input.table, input.theme)}
<body>
  <a class="skip-link" href="#main-content">本文へ移動</a>
  ${renderPageHeader(input.table, input.theme)}
  <main class="page-main" id="main-content">
    <section class="intro" aria-labelledby="table-description-heading">
      <div class="intro-title">
        <h1 id="table-description-heading">${escapeHtml(input.table.symbol)} 難易度表</h1>
        <div class="stats" aria-label="掲載状況"><strong>全${input.models.length}譜面</strong><span>最終更新：${formatJstTimestamp(latestUpdatedAt)}</span></div>
      </div>
      <p>公開中でDLできる完成版（没譜面を含む）を掲載しています。曲名からBMS-IR、原曲から本体の配布先を開けます。吹き出しで投稿者コメントを表示し、DLで差分ファイルを保存できます。</p>
      <div class="table-import">
        <label for="table-import-url">${escapeHtml(input.table.symbol)} 登録URL</label>
        <input id="table-import-url" type="text" readonly value="${escapeHtml(absoluteUrl(input.request, `/difficulty-tables/${input.table.id}`))}">
        <button type="button" id="table-copy" hidden>登録URLをコピー</button>
        <span id="table-copy-status" role="status"></span>
      </div>
    </section>
    ${content}
    ${renderResourceLinks(input.request, input.table)}
  </main>
  <footer class="page-footer">本表は投稿時の自己申告難易度をRC難易度へ変換した一覧です。</footer>
  <script>${COPY_SCRIPT}</script>
</body>
</html>`;
}

export function buildDifficultyTableErrorHtml(
  request: Request,
  table: DifficultyTableHtmlDefinition,
  theme: DifficultyTableHtmlTheme
): string {
  return `<!doctype html>
<html lang="ja" data-theme="${theme}">
${renderHead(request, table, theme)}
<body>
  ${renderPageHeader(table, theme)}
  <main class="page-main" id="main-content">
    <div class="error-state" role="alert">
      <h1>難易度表を読み込めませんでした。</h1>
      <p>時間を置いて、<a href="${escapeHtml(request.url)}">このページを再読み込み</a>してください。</p>
    </div>
    ${renderResourceLinks(request, table)}
  </main>
</body>
</html>`;
}

"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { isVisible } = require("../docs/progress-map-drag-hint.js");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
let passed = 0;

function check(name, action) {
  action();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

const visibleState = {
  editable: true,
  mapAvailable: true,
  analysisComplete: true,
  paintedCount: 0,
  isDragging: false,
  isRejected: false,
  isCompletionLocked: false,
  hasFailure: false
};

check("hint is visible for an analyzed editable zero-block map", () => {
  assert.equal(isVisible(visibleState), true);
});
check("hint hides after one painted block", () => {
  assert.equal(isVisible({ ...visibleState, paintedCount: 1 }), false);
});
check("hint hides after multiple painted blocks", () => {
  assert.equal(isVisible({ ...visibleState, paintedCount: 20 }), false);
});
check("hint reappears when clearing back to zero", () => {
  assert.equal(isVisible({ ...visibleState, paintedCount: 1 }), false);
  assert.equal(isVisible({ ...visibleState, paintedCount: 0 }), true);
});
check("hint hides while dragging", () => {
  assert.equal(isVisible({ ...visibleState, isDragging: true }), false);
});
check("hint hides for rejected charts", () => {
  assert.equal(isVisible({ ...visibleState, isRejected: true }), false);
});
check("hint hides while completion fill is locked", () => {
  assert.equal(isVisible({ ...visibleState, isCompletionLocked: true }), false);
});
check("hint hides during analysis", () => {
  assert.equal(isVisible({ ...visibleState, analysisComplete: false }), false);
});
check("hint hides when map is unavailable", () => {
  assert.equal(isVisible({ ...visibleState, mapAvailable: false }), false);
});
check("hint hides after analysis failure", () => {
  assert.equal(isVisible({ ...visibleState, hasFailure: true }), false);
});
check("hint hides outside editable mode", () => {
  assert.equal(isVisible({ ...visibleState, editable: false }), false);
});

const index = read("docs/index.html");
const app = read("docs/app.js");
const append = read("docs/branch-append-ui.js");
const style = read("docs/style.css");
const commentUi = read("docs/version-comment-ui.js");
const commentCss = read("docs/version-comment-ui.css");
const tree = read("docs/branch-tree-list.js");
const compact = read("docs/list.js");
const compactHtml = read("docs/list.html");
const compactCss = read("docs/list.css");
const workerRoute = read("worker/src/routes/versionComments.ts");

check("initial and append forms share one hint element and decision helper", () => {
  assert.equal((index.match(/id="progressMapDragHint"/g) || []).length, 1);
  assert.match(app, /BmsProgressMapDragHint\?\.isVisible/);
  assert.match(append, /BmsProgressMapDragHint\?\.isVisible/);
});
check("hint overlay cannot intercept drag coordinates", () => {
  assert.match(style, /\.progress-map-drag-hint\s*\{[^}]*pointer-events:\s*none/s);
  assert.match(style, /\.progress-block-interaction\s*\{[^}]*position:\s*relative/s);
});
check("comment dialog uses native dialog semantics and one shared instance", () => {
  assert.match(commentUi, /createElement\("dialog", "version-comment-dialog"\)/);
  assert.match(commentUi, /aria-labelledby/);
  assert.match(commentUi, /state\.dialog\?\.isConnected/);
  assert.equal((index.match(/version-comment-ui\.js/g) || []).length, 1);
});
check("comment dialog supports Escape, backdrop, focus trap, and focus return", () => {
  assert.match(commentUi, /addEventListener\("cancel"/);
  assert.match(commentUi, /event\.target === dialog/);
  assert.match(commentUi, /trapFocus/);
  assert.match(commentUi, /source\?\.isConnected/);
});
check("comment form enforces 500 code points and blocks duplicate submit", () => {
  assert.match(commentUi, /MAX_BODY_CODE_POINTS = 500/);
  assert.match(commentUi, /if \(state\.submitting \|\| !state\.versionId\) return/);
  assert.match(commentUi, /points\.slice\(0, MAX_BODY_CODE_POINTS\)/);
  assert.match(commentUi, /submit\.disabled = state\.submitting/);
});
check("successful post updates list, count, and latest preview in place", () => {
  assert.match(commentUi, /state\.items\.push\(comment\)/);
  assert.match(commentUi, /updatePublicCommentSummaries\(versionId, comment, nextTotal\)/);
  assert.match(commentUi, /\.version-comment-count/);
  assert.match(commentUi, /\.version-comment-latest-preview/);
});
check("author comments preserve newlines and long words without HTML execution", () => {
  assert.match(commentCss, /white-space:\s*pre-wrap/);
  assert.match(commentCss, /overflow-wrap:\s*anywhere/);
  assert.match(commentUi, /text\.textContent = body/);
  assert.doesNotMatch(commentUi, /authorComment[^\n]*innerHTML/);
});
check("author comments clamp to two lines and latest previews to one", () => {
  assert.match(commentCss, /\.author-comment-preview-text[\s\S]*-webkit-line-clamp:\s*2/);
  assert.match(commentCss, /\.version-comment-latest-text[\s\S]*-webkit-line-clamp:\s*1/);
  assert.match(commentUi, /container\.hidden = !hasAuthorComment && !hasLatestComment/);
  assert.match(commentUi, /const empty = createElement\("span", "author-comment-empty", "—"\);[\s\S]*empty\.hidden = true/);
  assert.match(commentUi, /scrollHeight > text\.clientHeight/);
});
check("tree and compact rerenders remount the same author-comment component", () => {
  assert.match(tree, /commentUi\.mountAuthorComment/);
  assert.match(compact, /commentUi\.mountAuthorComment/);
  assert.match(tree, /createCommentControl/);
  assert.match(compact, /createCommentControl/);
});
check("compact list exposes the two-stage completed and rejected filters", () => {
  assert.match(compactHtml, /name="compactStatusGroup" value="finished"[^>]*><span>完成済み<\/span>/u);
  assert.match(compactHtml, /name="compactStatusGroup" value="incomplete"[^>]*><span data-copy-key="list-status-incomplete">制作途中（すべて）<\/span>/u);
  assert.match(compactHtml, /name="compactStatusGroup" value="no_completed_tree"[^>]*><span data-copy-key="list-status-no-completed-tree">完成版のない譜面<\/span>/u);
  assert.match(compactHtml, /name="compactFinishedStatus" value="finished"[^>]*><span data-copy-key="list-status-finished">完成＋没譜面<\/span>/u);
  assert.match(compactHtml, /name="compactFinishedStatus" value="complete"[^>]*><span data-copy-key="list-status-complete">通常完成<\/span>/u);
  assert.match(compactHtml, /name="compactFinishedStatus" value="rejected"[^>]*><span data-copy-key="list-status-rejected">没譜面<\/span>/u);
  assert.match(compact, /validStatuses = new Set\(\["all", "incomplete", "complete", "rejected", "finished", "no_completed_tree"\]\)/u);
});
check("compact list reserves enough desktop width for comment actions", () => {
  assert.match(compactCss, /grid-template-columns:[\s\S]*?64px\s+180px;/u);
  assert.match(commentCss, /\.author-comment-preview,[\s\S]*?max-width:\s*100%[\s\S]*?min-width:\s*0[\s\S]*?width:\s*100%/u);
});
check("comment API maps every required fixed error code", () => {
  for (const code of [
    "VERSION_COMMENT_INVALID_REQUEST",
    "VERSION_COMMENT_BODY_REQUIRED",
    "VERSION_COMMENT_BODY_TOO_LONG",
    "VERSION_COMMENT_VERSION_NOT_FOUND",
    "VERSION_COMMENT_VERSION_UNAVAILABLE",
    "VERSION_COMMENT_RATE_LIMITED",
    "VERSION_COMMENT_POSTING_BLOCKED",
    "VERSION_COMMENT_DB_FAILED"
  ]) assert.match(workerRoute, new RegExp(code));
});
check("comment API never returns fingerprint fields", () => {
  assert.doesNotMatch(workerRoute, /mapComment[\s\S]{0,300}(ipHash|uaHash|fingerprint)/);
  assert.match(workerRoute, /\{ id: string; body: string; createdAt: string \}/);
});
check("comment styling has no runtime style injection", () => {
  assert.doesNotMatch(commentUi, /createElement\(["']style["']\)|\.style\.|setAttribute\(["']style/);
  assert.equal((index.match(/version-comment-ui\.css/g) || []).length, 1);
});

check("both lists provide a public title and per-version chart name before withdrawal", () => {
  for (const source of [compact, tree]) {
    assert.match(source, /createManagementControl\(uiModel, \{[^}]*songTitle:[^}]*chartName:/);
  }
  for (const html of [index, compactHtml]) {
    assert.match(html, /id="versionManagementSongTitle"[\s\S]*id="versionManagementChartName"[\s\S]*id="versionManagementPassword"/);
  }
});

// Exercise the shipped dialog handlers against delayed local replies without a browser or storage.
function dialogFixture() {
  const nodes = new Map();
  const groups = new Map();
  function element(dataset = {}) {
    const events = new Map();
    return {
      dataset, value: "", textContent: "", children: [], isConnected: true,
      classList: { add() {}, remove() {}, toggle() {} },
      querySelector: get,
      querySelectorAll(selector) { return groups.get(selector) || []; },
      addEventListener(type, handler) { events.set(type, handler); },
      fire(type, target = this) {
        return events.get(type)({ currentTarget: this, target, preventDefault() {} });
      },
      setAttribute() {}, removeAttribute() {}, remove() {},
      append(...items) { this.children.push(...items); },
      prepend(item) { this.children.unshift(item); },
      replaceChildren() { this.children = []; },
      showModal() { this.open = true; },
      close() { this.open = false; },
      focus() { document.activeElement = this; }
    };
  }
  function get(selector) {
    if (!nodes.has(selector)) nodes.set(selector, element());
    return nodes.get(selector);
  }
  const document = Object.assign(element(), { body: element(), createElement: tag => tag === "dialog" ? get("dialog") : element() });
  const window = { location: { hostname: "localhost" } };
  const logs = [];
  const context = {
    document, window, URL, AbortController,
    console: { error: (...args) => logs.push(args), warn: (...args) => logs.push(args) }
  };
  return { context, get, groups, element, logs };
}

const flush = () => new Promise(resolve => setImmediate(resolve));
const reply = (body, ok = true) => ({ ok, text: async () => JSON.stringify(body) });

async function verifyDelayedComments() {
  const { context, get, element, groups, logs } = dialogFixture();
  const a = element({ versionId: "A", songTitle: "A", commentCount: "0" });
  const b = element({ versionId: "B", songTitle: "B", commentCount: "0" });
  groups.set(".version-comment-button", [a, b]);
  const comments = { A: [], B: [] };
  const requests = [];
  context.fetch = (url, options) => {
    const id = new URL(url).pathname.split("/")[3];
    if (options.method !== "POST") {
      return Promise.resolve(reply({ page: 1, total: comments[id].length, items: [...comments[id]] }));
    }
    return new Promise(resolve => requests.push({
      id,
      succeed() {
        const comment = { id: "c" + requests.length, body: JSON.parse(options.body).body };
        comments[id].push(comment);
        resolve(reply({ comment, total: comments[id].length }));
      },
      fail() { resolve(reply({ code: "VERSION_COMMENT_RATE_LIMITED" }, false)); }
    }));
  };
  vm.runInNewContext(commentUi, context);
  const ui = context.window.BmsVersionCommentUi;
  const open = async button => { ui.open(button); await flush(); };
  const field = get("textarea");
  const type = value => { field.value = value; field.fire("input"); };
  const send = () => get("[data-comment-form]").fire("submit");

  await open(a);
  type("Draft A");
  get("dialog").fire("cancel");
  await open(b);
  assert.equal(field.value, "");
  type("Draft B");
  ui.close();
  await open(a);
  assert.equal(field.value, "Draft A");
  const sendingA = send();
  ui.close();
  await open(a);
  assert.equal(field.readOnly, true);
  assert.equal(get("[data-comment-submit]").disabled, true);
  const duplicate = send();
  assert.equal(requests.length, 1);
  await duplicate;
  ui.close();
  await open(b);
  assert.equal(field.value, "Draft B");
  type("Edited B");
  const focused = context.document.activeElement;
  requests[0].succeed();
  await sendingA;
  check("A's late success changes only A's summary and leaves B's draft, count and focus intact", () => {
    assert.equal(requests[0].id, "A");
    assert.equal(field.value, "Edited B");
    assert.equal(get("[data-comment-total]").textContent, "0");
    assert.equal(get("[data-comment-counter]").textContent, "8 / 500");
    assert.equal(context.document.activeElement, focused);
    assert.equal(a.dataset.commentCount, "1");
    assert.equal(a.dataset.latestComment, "Draft A");
    assert.equal(b.dataset.commentCount, "0");
    assert.equal(b.dataset.latestComment, undefined);
  });
  const sendingB = send();
  ui.close();
  await open(a);
  assert.equal(field.value, "");
  assert.equal(get("[data-comment-total]").textContent, "1");
  requests[1].fail();
  await sendingB;
  assert.equal(get("[data-comment-error]").hidden, true);
  ui.close();
  await open(b);
  check("a delayed failure restores the right draft and message without logging private text", () => {
    assert.equal(field.value, "Edited B");
    assert.equal(field.readOnly, false);
    assert.match(get("[data-comment-error]").textContent, /VERSION_COMMENT_RATE_LIMITED/);
    assert.doesNotMatch(JSON.stringify(logs), /Edited B|Draft A/);
  });
  const retry = send();
  ui.close();
  await open(b);
  requests[2].succeed();
  await retry;
  await flush();
  check("reopening while retrying does not duplicate a post or leave a stale list", () => {
    assert.equal(field.value, "");
    assert.equal(field.readOnly, false);
    assert.equal(get("[data-comment-total]").textContent, "1");
    assert.equal(get("[data-comment-error]").hidden, true);
    assert.equal(comments.B.length, 1);
  });
  ui.close();
  // Finish a POST before the initial GET. A late reply must not revert the new count.
  const fetchNow = context.fetch;
  let finishOldRead;
  context.fetch = (url, options) => {
    if (options.method || finishOldRead) return fetchNow(url, options);
    return new Promise(resolve => {
      finishOldRead = () => resolve(reply({ page: 1, total: 0, items: [] }));
    });
  };
  await open(a);
  type("Second A");
  const sendingAgain = send();
  requests[3].succeed();
  await sendingAgain;
  await flush();
  finishOldRead();
  await flush();
  check("a stale initial read cannot undo a post completed during loading", () => {
    assert.equal(get("[data-comment-total]").textContent, "2");
    assert.equal(a.dataset.latestComment, "Second A");
    assert.equal(b.dataset.latestComment, "Edited B");
    assert.equal(field.value, "");
  });
  a.setAttribute = () => { throw new Error("mock rendering error"); };
  type("Third A");
  const accepted = send();
  requests[4].succeed();
  await accepted;
  check("display failure after acceptance does not prompt a duplicate post", () => {
    assert.match(get("[data-comment-error]").textContent, /投稿済み/);
    assert.equal(field.value, "");
    assert.equal(get("[data-comment-submit]").disabled, true);
    assert.doesNotMatch(JSON.stringify(logs), /Third A|mock rendering error/);
  });
  ui.close();
  await open(a);
  assert.equal(field.value, "");
  assert.equal(get("[data-comment-total]").textContent, "3");
}

async function verifyManagementTarget() {
  const { context, get, element, logs } = dialogFixture();
  let confirmation = "";
  let preview = "immediate_delete";
  const urls = [];
  context.window.confirm = message => { confirmation = message; return false; };
  context.fetch = async (url, options) => {
    urls.push([url, options.method || "GET"]);
    return reply({ lifecycleStatus: "active", requestPreview: preview, canRequestWithdrawal: true });
  };
  vm.runInNewContext(read("docs/version-management-ui.js"), context);
  const button = element({ versionId: "version-3", songTitle: "Song A", chartName: "<Test>", versionLabel: "3" });
  get("#list").fire("click", { closest: () => button });
  await flush();
  get("#versionManagementPassword").value = "test-input";
  await get("#versionWithdrawalActionButton").fire("click");
  get("#versionManagementDialog").fire("cancel");
  check("withdrawal preview and final confirmation name the target; cancellation sends nothing", () => {
    assert.equal(get("#versionManagementSongTitle").textContent, "Song A");
    assert.equal(get("#versionManagementChartName").textContent, "<Test>");
    assert.equal(get("#versionManagementState").children[0].textContent, "即時削除");
    assert.match(confirmation, /Song A[\s\S]*<Test>[\s\S]*版　3[\s\S]*元に戻せません/);
    assert.doesNotMatch(confirmation, /test-input/);
    assert.equal(get("#versionManagementPassword").value, "");
    assert.deepEqual(urls, [["http://localhost:8788/api/versions/version-3/lifecycle", "GET"]]);
  });
  for (const [mode, effect] of [
    ["grace_auto_delete", "DL停止・7日後に自動削除"],
    ["manual_review", "DL停止・管理者確認"]
  ]) {
    preview = mode;
    button.dataset.songTitle = "Song B";
    get("#list").fire("click", { closest: () => button });
    await flush();
    check("deferred withdrawal explains " + mode + " before requesting the password", () => {
      assert.equal(get("#versionManagementSongTitle").textContent, "Song B");
      assert.equal(get("#versionManagementState").children[0].textContent, effect);
      assert.equal(get("#versionWithdrawalReason").required, true);
      assert.equal(get("#versionManagementPassword").disabled, false);
    });
    get("#versionManagementDialog").fire("cancel");
  }
  preview = "unknown";
  get("#list").fire("click", { closest: () => button });
  await flush();
  check("an unknown preview cannot be mistaken for a valid withdrawal option", () => {
    assert.equal(get("#versionWithdrawalActionButton").hidden, true);
    assert.equal(get("#versionManagementPassword").disabled, true);
    assert.equal(urls.every(([, method]) => method === "GET"), true);
  });
  get("#versionManagementDialog").fire("cancel");
  context.fetch = async () => reply({ code: "unexpected private text" }, false);
  get("#list").fire("click", { closest: () => button });
  await flush();
  check("unexpected server details are withheld from management errors and logs", () => {
    assert.equal(get("#versionWithdrawalActionButton").hidden, true);
    assert.doesNotMatch(get("#versionManagementMessage").textContent, /unexpected private text/);
    assert.doesNotMatch(JSON.stringify(logs), /unexpected private text/);
  });
}

async function verifyDialogs() {
  await verifyDelayedComments();
  await verifyManagementTarget();
  assert.ok(passed >= 36, "expected all synchronous and dialog checks to run");
  console.log("version comment and progress hint tests: " + passed + " checks passed");
}
verifyDialogs().catch(error => {
  console.error("[test-version-comment-progress] dialog regression failed", error);
  process.exitCode = 1;
});

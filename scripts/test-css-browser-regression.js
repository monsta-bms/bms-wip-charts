"use strict";

const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const docsRoot = path.join(root, "docs");
const themes = ["white", "default", "dark"];
const widths = [390, 760, 1024, 1366, 1920];
const apiPort = 8788;
const tolerance = 0.25;
const startedAt = process.hrtime.bigint();
const progressFormFixture = fs.readFileSync(path.join(root, "scripts", "fixtures", "chart-metadata-extract-utf8.bms"), "utf8");
const appendCompletionFixture = `${progressFormFixture}\n#00411:01`;
const detailControlSelectors = {
  appendAvailable: '.version-row[data-version-id="version-active"] .append-version-button',
  appendStopped: ".append-policy-disabled-button",
  appendUnavailable: ".css-regression-append-unavailable",
  appendLegacy: ".css-regression-append-legacy",
  appendIntermediate: ".css-regression-append-intermediate",
  management: '.version-row[data-version-id="version-active"] .version-management-button',
  downloadUnavailable: '.version-row[data-version-id="version-download-blocked"] .download-blocked-control',
  genericSecondaryDisabled: ".css-regression-generic-secondary-disabled",
  withdrawalActionDisabled: ".css-regression-withdrawal-action-disabled"
};

function option(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

const writeSnapshotPath = option("--write-snapshot");
const compareSnapshotPath = option("--compare-snapshot");

function createProgressMap(progress = 50) {
  return {
    schemaVersion: 2,
    blockMode: "standardized_measure",
    progress,
    blocks: Array.from({ length: 8 }, (_, index) => ({
      startMeasure: index * 4,
      endMeasure: (index * 4) + 3,
      startTimeSec: index * 5,
      endTimeSec: (index + 1) * 5,
      playNotes: 20 + (index * 4)
    })),
    layers: [{ kind: "initial", versionId: "version-active", color: "#27896b", ranges: [[0, 3]] }]
  };
}

function appendMiniViewVarint(target, value) {
  let remaining = value;
  do {
    const next = remaining % 128;
    remaining = Math.floor(remaining / 128);
    target.push(next | (remaining > 0 ? 0x80 : 0));
  } while (remaining > 0);
}

function createMineMiniViewPayload() {
  const bytes = [];
  let previousMeasure = 0;
  for (const event of [
    { measure: 1, lane: 1, kind: 0, denominator: 4, numerator: 0 },
    { measure: 1, lane: 2, kind: 3, denominator: 4, numerator: 2 }
  ]) {
    appendMiniViewVarint(bytes, event.measure - previousMeasure);
    previousMeasure = event.measure;
    bytes.push((event.kind << 3) | event.lane);
    appendMiniViewVarint(bytes, event.denominator);
    appendMiniViewVarint(bytes, 1);
    appendMiniViewVarint(bytes, event.numerator);
  }
  return {
    schemaVersion: 3,
    mode: "7key-sp",
    laneOrder: ["scratch", "key1", "key2", "key3", "key4", "key5", "key6", "key7"],
    startMeasure: 1,
    endMeasure: 1,
    startPosition: 1,
    endPosition: 2,
    noteCount: 1,
    tapCount: 1,
    longNoteCount: 0,
    mineCount: 1,
    eventEncoding: "grouped-varint-v1",
    eventGroupCount: 2,
    eventData: Buffer.from(bytes).toString("base64"),
    measureLengths: [],
    initialBpm: 120,
    bpmEvents: []
  };
}

const mineMiniViewPayload = createMineMiniViewPayload();

function createAppendCompletionParentMap() {
  return {
    schemaVersion: 2,
    blockMode: "standardized_measure",
    firstMeasure: 1,
    lastMeasure: 4,
    targetBlockCount: 4,
    blocks: Array.from({ length: 4 }, (_, index) => ({
      index,
      startMeasure: index + 1,
      endMeasure: index + 1,
      startPosition: index + 1,
      endPosition: index + 2,
      startTimeSec: index * 2,
      endTimeSec: index === 3 ? 6 : (index + 1) * 2,
      playNotes: index === 0 || index === 3 ? 1 : 0
    })),
    layers: [{ kind: "initial", versionId: "version-active", color: "#27896b", ranges: [[0, 1]] }],
    progress: 50
  };
}

function createVersion(id, overrides = {}) {
  return {
    id,
    versionId: id,
    parentVersionId: id === "version-active" ? null : "version-active",
    displayVersion: id === "version-active" ? "ver1.0" : `ver1.${id.length}`,
    branchPath: id === "version-active" ? "1" : `1.${id.length}`,
    difficulty: "★12",
    author: "監査用譜面作者",
    progress: 50,
    comment: "CSS回帰監査用コメント",
    createdAt: "2026-07-25T01:00:00.000Z",
    commentCount: 0,
    latestComment: null,
    isRejected: false,
    hidden: false,
    publicDataRedacted: false,
    publicActionsHidden: false,
    canShowActions: true,
    lifecycleStatus: "active",
    handlingMode: null,
    scheduledAt: null,
    downloadBlocked: false,
    withdrawalDownloadBlocked: false,
    downloadAvailable: true,
    allowAppend: true,
    appendAvailable: true,
    managementAvailable: true,
    collapsedByCompletion: false,
    collapsedReason: "",
    originUrl: `https://example.com/${id}`,
    file: { downloadUrl: `http://localhost:${apiPort}/api/files/${id}` },
    progressMap: createProgressMap(50),
    ...overrides
  };
}

const versions = [
  createVersion("version-active", {
    comment: "Author line 1\nAuthor line 2\nAuthor line 3\nAuthor line 4 with an-extremely-long-unbroken-word-for-browser-overflow-regression",
    commentCount: 2,
    latestComment: {
      body: "Existing latest public comment",
      createdAt: "2026-07-25T02:30:00.000Z"
    },
    progressMap: createAppendCompletionParentMap(),
    miniView: {
      available: true,
      mode: "7key-sp",
      url: "/api/versions/version-active/mini-view"
    }
  }),
  createVersion("version-append-off", { allowAppend: false, appendAvailable: false, progress: 62 }),
  createVersion("version-download-blocked", {
    downloadBlocked: true,
    downloadAvailable: false,
    file: { downloadUrl: null },
    progress: 70
  }),
  ...Array.from({ length: 7 }, (_, index) => createVersion(`version-depth-${index + 1}`, {
    progress: index === 0 ? 99 : index === 1 || index === 2 ? 100 : 40 + index,
    completed: index === 1,
    completedAt: index === 1 ? "2026-07-25T03:00:00.000Z" : null,
    isRejected: index === 2
  })),
  createVersion("version-grace", {
    lifecycleStatus: "withdrawal_pending",
    handlingMode: "grace_auto_delete",
    scheduledAt: "2026-08-01T01:00:00.000Z",
    withdrawalDownloadBlocked: true,
    downloadAvailable: false,
    file: { downloadUrl: null },
    progress: 100,
    progressMap: createProgressMap(100)
  }),
  createVersion("version-manual", {
    lifecycleStatus: "withdrawal_pending",
    handlingMode: "manual_review",
    scheduledAt: null,
    withdrawalDownloadBlocked: true,
    downloadAvailable: false,
    file: { downloadUrl: null },
    isRejected: true,
    progress: 82
  }),
  createVersion("version-immediate", {
    lifecycleStatus: "withdrawal_pending",
    handlingMode: "immediate_delete",
    scheduledAt: null,
    withdrawalDownloadBlocked: true,
    downloadAvailable: false,
    file: { downloadUrl: null },
    progress: 88
  }),
  createVersion("version-processing", {
    lifecycleStatus: "processing",
    publicDataRedacted: true,
    publicActionsHidden: true,
    canShowActions: false,
    downloadBlocked: true,
    downloadAvailable: false,
    appendAvailable: false,
    managementAvailable: false,
    file: { downloadUrl: null },
    originUrl: null,
    progressMap: null
  }),
  createVersion("version-tombstoned", {
    lifecycleStatus: "tombstoned",
    publicDataRedacted: true,
    publicActionsHidden: true,
    canShowActions: false,
    downloadBlocked: true,
    downloadAvailable: false,
    appendAvailable: false,
    managementAvailable: false,
    file: { downloadUrl: null },
    originUrl: null,
    progressMap: null
  }),
  createVersion("version-deleted", {
    lifecycleStatus: "deleted",
    publicActionsHidden: true,
    canShowActions: false,
    downloadBlocked: true,
    downloadAvailable: false,
    appendAvailable: false,
    managementAvailable: false,
    file: { downloadUrl: null },
    originUrl: null,
    progressMap: null
  })
];

versions.forEach((version, index) => {
  version.parentVersionId = index === 0 ? null : versions[index - 1].id;
  version.branchPath = index === 0 ? "root" : `root/${Array.from({ length: index }, () => "a").join("/")}`;
  version.displayVersion = index === 0 ? "ver1.0" : `ver1.${index}`;
});
versions.find((version) => version.id === "version-immediate").displayVersion = "ver1.12-long-mobile-label";
const imageFixtureVersion = versions.find((version) => version.id === "version-depth-1");
imageFixtureVersion.progressMap = null;
imageFixtureVersion.progressImage = {
  url: `/api/progress-images/${imageFixtureVersion.id}`,
  mime: "image/png",
  size: 68,
  sha256: "fixture",
  createdAt: "2026-07-25T01:30:00.000Z"
};

const catalogScore = Buffer.from("#TITLE catalog depth 2");
const catalogScoreFile = {
  name: "catalog.bms", downloadUrl: "/api/files/version-depth-2", size: catalogScore.length,
  sha256: createHash("sha256").update(catalogScore).digest("hex")
};
const chartEntry = {
  song: { id: "song-audit", title: "CSS回帰監査用の長い曲名", artist: "監査用アーティスト" },
  chart: { id: "chart-audit", chartId: "chart-audit", name: "監査用差分" },
  versions
};

const compactItems = [
  {
    ...versions[0],
    chartId: "chart-audit",
    title: "CSS回帰監査用の長い曲名",
    subtitle: "SUBTITLE",
    chartName: "監査用差分",
    versionLabel: "BASE",
    hasComment: true,
    authorComment: versions[0].comment,
    commentPreview: "コンパクト一覧回帰確認",
    chartUpdatedAt: "2026-07-25T02:00:00.000Z",
    isNew: true,
    withdrawn: false,
    deleteRequested: false
  },
  {
    ...versions[3],
    chartId: "chart-audit",
    title: "DL停止中の曲",
    subtitle: "",
    chartName: "監査用差分2",
    versionLabel: "v2",
    hasComment: false,
    commentPreview: "",
    chartUpdatedAt: "2026-07-24T02:00:00.000Z",
    isNew: false,
    withdrawn: false,
    deleteRequested: true
  },
  {
    ...versions[4],
    chartId: "chart-audit",
    title: "投稿者コメントだけの完成版",
    subtitle: "",
    chartName: "完成差分",
    versionLabel: "v3",
    progress: 100,
    completedAt: "2026-07-25T03:00:00.000Z",
    hasComment: true,
    authorComment: "投稿者コメントだけを表示するfixtureです。",
    commentPreview: "投稿者コメントだけを表示するfixtureです。",
    commentCount: 12,
    latestComment: null,
    chartUpdatedAt: "2026-07-25T03:00:00.000Z",
    isNew: false,
    withdrawn: false,
    deleteRequested: false
  },
  {
    ...versions[5],
    chartId: "chart-audit",
    title: "最新コメントだけの没譜面",
    subtitle: "",
    chartName: "没譜面差分",
    versionLabel: "v4",
    progress: 100,
    hasComment: false,
    authorComment: "",
    commentPreview: "",
    commentCount: 1,
    latestComment: {
      body: "最新コメントだけを表示するfixtureです。",
      createdAt: "2026-07-25T03:30:00.000Z"
    },
    chartUpdatedAt: "2026-07-25T03:30:00.000Z",
    isNew: false,
    isRejected: true,
    originUrl: null,
    withdrawn: false,
    deleteRequested: false
  },
  {
    ...versions[6],
    chartId: "chart-audit",
    title: "非常に長い曲名を持つ投稿一覧の折り返しと高さを確認するためのfixture title",
    subtitle: "LONG SUBTITLE",
    chartName: "非常に長い差分名を持つfixture chart name",
    versionLabel: "v5-long",
    author: "非常に長い作者名を持つfixture author name",
    progress: 47,
    hasComment: false,
    authorComment: "",
    commentPreview: "",
    commentCount: 9,
    latestComment: null,
    chartUpdatedAt: "2026-07-25T04:00:00.000Z",
    isNew: true,
    allowAppend: false,
    appendAvailable: false,
    managementAvailable: false,
    withdrawn: false,
    deleteRequested: false
  }
];

const commentFixture = {
  postRequests: 0,
  items: [
    { id: "comment-fixture-1", body: "First public comment", createdAt: "2026-07-25T02:00:00.000Z" },
    { id: "comment-fixture-2", body: "Existing latest public comment", createdAt: "2026-07-25T02:30:00.000Z" }
  ]
};

function json(response, status, body) {
  response.statusCode = status;
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

function createApiServer(homeCharts, homeRequests) {
  return http.createServer((request, response) => {
    if (request.method === "OPTIONS") {
      response.statusCode = 204;
      response.setHeader("Access-Control-Allow-Origin", "*");
      response.setHeader("Access-Control-Allow-Headers", "Content-Type");
      response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
      response.end();
      return;
    }
    if (request.method === "GET" && request.url === "/api/charts/bundle-test") {
      json(response, 200, { charts: homeCharts.filter(entry => entry.chart.id === "bundle-test") });
      return;
    }
    if (request.method === "GET" && request.url === catalogScoreFile.downloadUrl) {
      response.setHeader("Access-Control-Allow-Origin", "*");
      response.setHeader("Content-Type", "application/octet-stream");
      response.end(catalogScore);
      return;
    }
    if (request.method === "GET" && request.url.startsWith("/api/files/mix-")) {
      const id = request.url.split("/").pop();
      bundleRequests.push(id);
      response.setHeader("Access-Control-Allow-Origin", "*");
      response.setHeader("Content-Type", "application/octet-stream");
      response.end("#TITLE " + id);
      return;
    }
    if (request.method === "GET" && request.url === "/api/charts/versions") {
      json(response, 200, { serverTime: "2026-07-25T03:00:00.000Z", charts: [recentHistoryFixtures()[0]] });
      return;
    }
    if (request.method === "GET" && request.url === "/api/charts/chart-audit") {
      const entries = chartEntry.versions.map(v => v.id === "version-depth-2" ? { ...v, file: catalogScoreFile } : v);
      json(response, 200, { serverTime: "2026-07-25T03:00:00.000Z", charts: [{ ...chartEntry, versions: entries }] });
      return;
    }
    if (request.method === "GET" && request.url === "/api/versions/version-active/lifecycle") {
      json(response, 200, {
        lifecycleStatus: "active", requestPreview: "manual_review", canRequestWithdrawal: true,
        canCancelWithdrawal: false, downloadAvailable: true, appendAvailable: true
      });
      return;
    }
    if (request.method === "GET" && request.url === "/api/versions/version-active/mini-view") {
      const miniView = homeCharts.length ? { ...mineMiniViewPayload, endMeasure: 4, endPosition: 5 } : mineMiniViewPayload;
      json(response, 200, { versionId: "version-active", miniView });
      return;
    }
    if (request.method === "GET" && request.url.startsWith("/api/versions/version-active/comments?")) {
      const url = new URL(request.url, `http://localhost:${apiPort}`);
      const page = Number(url.searchParams.get("page")) || 1;
      const pageSize = Number(url.searchParams.get("pageSize")) || 20;
      const offset = (page - 1) * pageSize;
      json(response, 200, {
        versionId: "version-active",
        items: commentFixture.items.slice(offset, offset + pageSize),
        page,
        pageSize,
        total: commentFixture.items.length
      });
      return;
    }
    if (request.method === "POST" && request.url === "/api/versions/version-active/comments") {
      let source = "";
      request.setEncoding("utf8");
      request.on("data", (chunk) => { source += chunk; });
      request.on("end", () => {
        commentFixture.postRequests += 1;
        const payload = JSON.parse(source);
        const comment = {
          id: `comment-fixture-${commentFixture.items.length + 1}`,
          body: String(payload.body || ""),
          createdAt: "2026-07-25T03:00:00.000Z"
        };
        commentFixture.items.push(comment);
        versions[0].commentCount = commentFixture.items.length;
        versions[0].latestComment = { body: comment.body, createdAt: comment.createdAt };
        compactItems[0].commentCount = commentFixture.items.length;
        compactItems[0].latestComment = { body: comment.body, createdAt: comment.createdAt };
        setTimeout(() => json(response, 201, {
          ok: true,
          comment,
          total: commentFixture.items.length
        }), 120);
      });
      return;
    }
    if (request.method === "GET" && request.url.startsWith(`/api/progress-images/${imageFixtureVersion.id}`)) {
      response.statusCode = 200;
      response.setHeader("Access-Control-Allow-Origin", "*");
      response.setHeader("Content-Type", "image/png");
      response.end(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+AvzW0QAAAABJRU5ErkJggg==", "base64"));
      return;
    }
    if (request.method === "GET" && request.url.startsWith("/api/progress-images/css-regression-slow")) {
      setTimeout(() => {
        response.statusCode = 200;
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Content-Type", "image/png");
        response.end(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+AvzW0QAAAABJRU5ErkJggg==", "base64"));
      }, 250);
      return;
    }
    if (request.method === "GET" && request.url === "/api/progress-images/css-regression-invalid") {
      response.statusCode = 200;
      response.setHeader("Access-Control-Allow-Origin", "*");
      response.setHeader("Content-Type", "image/png");
      response.end("not-a-valid-png");
      return;
    }
    if (request.method === "GET" && request.url.startsWith("/api/charts?")) {
      const params = new URL(request.url, "http://localhost").searchParams;
      const page = Number(params.get("page")) || 1;
      const pageSize = Number(params.get("pageSize")) || 100;
      homeRequests.push([page, pageSize]);
      const available = homeCharts.filter(entry => entry.chart.id !== params.get("excludeChartId"));
      const charts = available.slice((page - 1) * pageSize, page * pageSize);
      json(response, 200, {
        serverTime: "2026-07-25T03:00:00.000Z",
        charts,
        pagination: { page, pageSize, total: available.length, hasNext: page * pageSize < available.length }
      });
      return;
    }
    if ((request.method === "GET" && request.url.startsWith("/api/versions?"))
      || (request.method === "POST" && request.url === "/api/versions/query?preview=1")) {
      const params = new URL(request.url, "http://localhost").searchParams;
      const previews = params.get("preview") === "1" && params.get("q") !== "legacy";
      const items = compactItems.map((item, index) => {
        if (!previews) return item;
        const { progressMap, ...score } = item;
        const map = createAppendCompletionParentMap();
        if (index > 0) map.layers.push({ kind: "followup", ranges: [[2, 3]], color: "#E39D3C" });
        return {
          ...score, md5: "a".repeat(32), file: item.versionId === "version-depth-2"
            ? catalogScoreFile : { ...item.file, name: "chart.bms", sha256: "1".repeat(64) },
          playNotes: 1234, artist: "曲作者", progressPreview: index === 1 ? null : {
            blocks: map.blocks.map(b => [b.playNotes, b.startMeasure, b.endMeasure, b.startPosition, b.endPosition]),
            layers: map.layers
          }
        };
      });
      const respond = rows => json(response, 200, {
        serverTime: "2026-07-25T04:30:00.000Z",
        items: rows,
        pagination: { page: 1, pageSize: 20, total: rows.length, hasNext: false },
        unavailableFavoriteCount: 0
      });
      if (request.method === "POST") {
        let payload = "";
        request.on("data", chunk => { payload += chunk; });
        request.on("end", () => {
          const { favoriteVersionIds } = JSON.parse(payload);
          respond(items.filter(item => favoriteVersionIds.includes(item.versionId)));
        });
      } else respond(items);
      return;
    }
    console.warn("unhandled browser fixture API path", request.method, request.url.split("?")[0]);
    json(response, 404, { code: "NOT_FOUND", message: "fixture endpoint not found", detail: null });
  });
}

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"], [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"], [".json", "application/json; charset=utf-8"],
  [".png", "image/png"], [".svg", "image/svg+xml"], [".ico", "image/x-icon"]
]);

function createStaticServer() {
  return http.createServer((request, response) => {
    const requestPath = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    if (requestPath === "/favicon.ico") {
      response.statusCode = 204;
      response.end();
      return;
    }
    const relativePath = requestPath === "/" ? "index.html" : requestPath.replace(/^\/+/, "");
    const filePath = path.resolve(docsRoot, relativePath);
    if (filePath !== docsRoot && !filePath.startsWith(`${docsRoot}${path.sep}`)) {
      response.statusCode = 403;
      response.end("forbidden");
      return;
    }
    try {
      let body = fs.readFileSync(filePath);
      if (relativePath === "index.html") {
        const source = body.toString("utf8");
        const marker = '<div class="section-heading recent-chart-heading">';
        const favoriteFilterFixture = `
          <div class="list-toolbar" id="css-regression-favorite-toolbar">
            <button class="favorite-filter-toggle" id="favoriteFilterToggle" type="button" aria-pressed="false">☆ お気に入りのみ</button>
          </div>
        `;
        assert.ok(source.includes(marker), "favorite filter fixture marker is missing");
        body = Buffer.from(source.replace(marker, `${favoriteFilterFixture}${marker}`), "utf8");
      }
      response.statusCode = 200;
      response.setHeader("Cache-Control", "no-store");
      response.setHeader("Content-Type", contentTypes.get(path.extname(filePath).toLowerCase()) || "application/octet-stream");
      response.end(body);
    } catch {
      console.warn("missing browser fixture asset", relativePath);
      response.statusCode = 404;
      response.end("not found");
    }
  });
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve(server.address().port);
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

function availablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

function browserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    path.join(process.env.ProgramFiles || "", "Google", "Chrome", "Application", "chrome.exe"),
    path.join(process.env["ProgramFiles(x86)"] || "", "Microsoft", "Edge", "Application", "msedge.exe"),
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  ].filter(Boolean);
  const executable = candidates.find((candidate) => fs.existsSync(candidate));
  assert.ok(executable, "Chrome or Edge executable was not found; set CHROME_PATH");
  return executable;
}

class CdpConnection {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.sequence = 0;
    this.pending = new Map();
    this.listeners = new Set();
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(`${message.error.code}: ${message.error.message}`));
        else resolve(message.result || {});
        return;
      }
      this.listeners.forEach((listener) => listener(message));
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.sequence += 1;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify(payload));
    });
  }

  on(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close() {
    this.socket.close();
  }
}

async function waitForDebugger(port) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Chrome DevTools endpoint did not start");
}

async function evaluate(cdp, sessionId, expression) {
  const response = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true
  }, sessionId);
  if (response.exceptionDetails) {
    const detail = response.exceptionDetails.exception?.description
      || response.exceptionDetails.exception?.value
      || response.exceptionDetails.text
      || "browser evaluation failed";
    throw new Error(String(detail));
  }
  return response.result.value;
}

async function waitFor(cdp, sessionId, expression, label) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (await evaluate(cdp, sessionId, expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
  const diagnostic = await evaluate(cdp, sessionId, `({
    readyState: document.readyState,
    versionRows: document.querySelectorAll(".version-row").length,
    thumbnails: document.querySelectorAll(".thumbnail-cell .progress-thumbnail").length,
    compactRows: document.querySelectorAll(".compact-version-row").length,
    progressStyle: Boolean(document.querySelector("#progress-image-thumbnail-style")),
    favoriteRuntimeStyle: Boolean(document.querySelector("#favoriteListStyles")),
    favoriteStylesheet: [...document.styleSheets].some((sheet) => sheet.href && new URL(sheet.href).pathname.endsWith("/favorites-list.css")),
    progressStylesheet: [...document.styleSheets].some((sheet) => sheet.href && new URL(sheet.href).pathname.endsWith("/progress-thumbnail-list.css")),
    miniViewDebug: window.debugChartMiniViews?.() || null,
    miniViewButtons: [...document.querySelectorAll(".chart-miniview-button")].slice(0, 5).map((button) => ({
      versionId: button.dataset.versionId,
      state: button.dataset.state,
      label: button.getAttribute("aria-label")
    })),
    bodyText: document.body?.innerText?.slice(0, 500) || ""
  })`);
  throw new Error(`Timed out waiting for ${label}: ${JSON.stringify(diagnostic)}`);
}

async function installControlFixtures(cdp, sessionId) {
  await evaluate(cdp, sessionId, `(() => {
    const existing = document.querySelector("#css-regression-control-fixtures");
    if (existing) return true;
    const actionUi = window.BmsVersionActionUi;
    if (typeof actionUi?.createAppendControl !== "function") {
      throw new Error("version Action UI is unavailable for CSS control fixtures");
    }
    const host = document.createElement("div");
    host.id = "css-regression-control-fixtures";
    host.className = "version-actions";
    host.setAttribute("aria-label", "CSS regression controls");
    const fixtureModel = (reason, label, available = false) => ({
      canShowActions: true,
      versionId: "css-regression-fixture",
      append: {
        available,
        allowedByPolicy: reason !== "append_disabled",
        hasProgressMap: reason !== "legacy_progress_map",
        label,
        reason
      }
    });
    const appendUnavailable = actionUi.createAppendControl(
      fixtureModel("inconsistent_data", "\u8ffd\u8a18\u4e0d\u53ef")
    );
    appendUnavailable.classList.add("css-regression-append-unavailable");
    const appendLegacy = actionUi.createAppendControl(
      fixtureModel("legacy_progress_map", "\u65e7\u5f62\u5f0f")
    );
    appendLegacy.classList.add("css-regression-append-legacy");
    const appendIntermediate = actionUi.createAppendControl(
      fixtureModel("superseded_intermediate", "\u8ffd\u8a18\u4e0d\u53ef")
    );
    appendIntermediate.classList.add("css-regression-append-intermediate");
    const genericDisabled = document.createElement("button");
    genericDisabled.className = "secondary css-regression-generic-secondary-disabled";
    genericDisabled.type = "button";
    genericDisabled.disabled = true;
    genericDisabled.textContent = "Generic disabled";
    const withdrawalDisabled = document.createElement("button");
    withdrawalDisabled.className = "version-withdrawal-action-button css-regression-withdrawal-action-disabled";
    withdrawalDisabled.type = "button";
    withdrawalDisabled.disabled = true;
    withdrawalDisabled.textContent = "Withdrawal disabled";
    host.append(appendUnavailable, appendLegacy, appendIntermediate, genericDisabled, withdrawalDisabled);
    document.body.appendChild(host);
    const favoriteSource = document.querySelector('.version-row[data-version-id="version-active"] .favorite-version-button');
    const favoriteRoot = document.querySelector("#list");
    if (!favoriteSource || !favoriteRoot) {
      throw new Error("favorite duplicate fixture source is unavailable");
    }
    const favoriteDuplicateHost = document.createElement("div");
    favoriteDuplicateHost.id = "css-regression-favorite-duplicate-host";
    favoriteDuplicateHost.hidden = true;
    const favoriteDuplicate = favoriteSource.cloneNode(true);
    favoriteDuplicate.classList.add("css-regression-favorite-duplicate");
    favoriteDuplicateHost.appendChild(favoriteDuplicate);
    favoriteRoot.appendChild(favoriteDuplicateHost);
    return true;
  })()`);
}

function browserStyleExpression(selector) {
  return `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return null;
    const round = (value) => Number(Number(value || 0).toFixed(3));
    const colorChannels = (value) => {
      const channels = String(value || "").match(/[\\d.]+/g)?.map(Number) || [];
      return channels.length >= 3 ? channels : null;
    };
    const luminance = (channels) => {
      const linear = channels.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
    };
    const contrast = (first, second) => {
      const firstChannels = colorChannels(first);
      const secondChannels = colorChannels(second);
      if (!firstChannels || !secondChannels) return null;
      const firstLuminance = luminance(firstChannels);
      const secondLuminance = luminance(secondChannels);
      return round((Math.max(firstLuminance, secondLuminance) + 0.05)
        / (Math.min(firstLuminance, secondLuminance) + 0.05));
    };
    const effectiveBackground = (start) => {
      let current = start;
      while (current) {
        const value = getComputedStyle(current).backgroundColor;
        const channels = colorChannels(value);
        if (channels && (channels.length < 4 || channels[3] > 0)) return value;
        current = current.parentElement;
      }
      return "rgb(255, 255, 255)";
    };
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const backgroundColor = style.backgroundColor;
    const backgroundChannels = colorChannels(backgroundColor);
    const visibleBackgroundColor = backgroundChannels && backgroundChannels.length >= 4 && backgroundChannels[3] === 0
      ? effectiveBackground(element.parentElement)
      : backgroundColor;
    const surroundingBackgroundColor = effectiveBackground(element.parentElement);
    return {
      tagName: element.tagName,
      className: String(element.className || ""),
      text: String(element.textContent || "").trim(),
      ariaPressed: element.getAttribute("aria-pressed"),
      ariaLabel: element.getAttribute("aria-label"),
      title: element.getAttribute("title"),
      backgroundColor,
      visibleBackgroundColor,
      surroundingBackgroundColor,
      color: style.color,
      borderColor: style.borderColor,
      borderStyle: style.borderStyle,
      borderWidth: style.borderWidth,
      outlineColor: style.outlineColor,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineOffset: style.outlineOffset,
      opacity: style.opacity,
      cursor: style.cursor,
      display: style.display,
      width: style.width,
      height: style.height,
      contrastRatio: contrast(style.color, visibleBackgroundColor),
      borderContrastRatio: contrast(style.borderColor, surroundingBackgroundColor),
      outlineContrastRatio: contrast(style.outlineColor, surroundingBackgroundColor),
      rect: {
        left: round(rect.left), right: round(rect.right), top: round(rect.top), bottom: round(rect.bottom),
        width: round(rect.width), height: round(rect.height)
      },
      viewportClip: {
        left: round(Math.max(0, -rect.left)),
        right: round(Math.max(0, rect.right - document.documentElement.clientWidth)),
        top: round(Math.max(0, -rect.top)),
        bottom: round(Math.max(0, rect.bottom - innerHeight))
      }
    };
  })()`;
}

async function captureBrowserStyle(cdp, sessionId, selector) {
  return evaluate(cdp, sessionId, browserStyleExpression(selector));
}

async function captureForcedPseudoStyle(cdp, sessionId, selector, pseudoClass) {
  const { root: documentNode } = await cdp.send("DOM.getDocument", { depth: 0, pierce: true }, sessionId);
  const { nodeId } = await cdp.send("DOM.querySelector", {
    nodeId: documentNode.nodeId,
    selector
  }, sessionId);
  assert.ok(nodeId, `control fixture is missing for ${selector}`);
  await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [pseudoClass] }, sessionId);
  try {
    const style = await captureBrowserStyle(cdp, sessionId, selector);
    style.matches = await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(selector)}).matches(${JSON.stringify(`:${pseudoClass}`)})`);
    style.boxShadow = await evaluate(cdp, sessionId, `getComputedStyle(document.querySelector(${JSON.stringify(selector)})).boxShadow`);
    return style;
  } finally {
    await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] }, sessionId);
  }
}

async function clickAndSettle(cdp, sessionId, selector) {
  await evaluate(cdp, sessionId, `(async () => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error("interaction fixture is missing");
    element.click();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  })()`);
  await new Promise((resolve) => setTimeout(resolve, 30));
}

async function captureFavoriteInteractions(cdp, sessionId) {
  const filterSelector = "#favoriteFilterToggle";
  const starSelector = '.version-row[data-version-id="version-active"] .favorite-version-button';
  const duplicateSelector = ".css-regression-favorite-duplicate";
  const storageKey = "bms-wip-charts:favorites:v1";
  const resourceCount = () => evaluate(cdp, sessionId, `performance.getEntriesByType("resource")
    .filter((entry) => new URL(entry.name).pathname === "/api/charts").length`);

  if (await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(filterSelector)}).classList.contains("is-active")`)) {
    await clickAndSettle(cdp, sessionId, filterSelector);
  }
  if (await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(starSelector)}).classList.contains("is-favorite")`)) {
    await clickAndSettle(cdp, sessionId, starSelector);
  }

  const beforeResources = await resourceCount();
  const filterIdle = await captureBrowserStyle(cdp, sessionId, filterSelector);
  const filterHover = await captureForcedPseudoStyle(cdp, sessionId, filterSelector, "hover");
  const filterFocus = await captureForcedPseudoStyle(cdp, sessionId, filterSelector, "focus-visible");
  await clickAndSettle(cdp, sessionId, filterSelector);
  const filterActive = await captureBrowserStyle(cdp, sessionId, filterSelector);
  const filterActiveHover = await captureForcedPseudoStyle(cdp, sessionId, filterSelector, "hover");
  const filterActiveFocus = await captureForcedPseudoStyle(cdp, sessionId, filterSelector, "focus-visible");
  const filterOn = await evaluate(cdp, sessionId, `(() => {
    const button = document.querySelector(${JSON.stringify(filterSelector)});
    return { active: button.classList.contains("is-active"), ariaPressed: button.getAttribute("aria-pressed"), text: button.textContent, title: button.title };
  })()`);
  await clickAndSettle(cdp, sessionId, filterSelector);
  const filterOff = await evaluate(cdp, sessionId, `(() => {
    const button = document.querySelector(${JSON.stringify(filterSelector)});
    return { active: button.classList.contains("is-active"), ariaPressed: button.getAttribute("aria-pressed"), text: button.textContent, title: button.title };
  })()`);

  const starIdle = await captureBrowserStyle(cdp, sessionId, starSelector);
  const starHover = await captureForcedPseudoStyle(cdp, sessionId, starSelector, "hover");
  const starFocus = await captureForcedPseudoStyle(cdp, sessionId, starSelector, "focus-visible");
  await clickAndSettle(cdp, sessionId, starSelector);
  const starFavorite = await captureBrowserStyle(cdp, sessionId, starSelector);
  const starFavoriteHover = await captureForcedPseudoStyle(cdp, sessionId, starSelector, "hover");
  const starFavoriteFocus = await captureForcedPseudoStyle(cdp, sessionId, starSelector, "focus-visible");
  const storageAfterAdd = await evaluate(cdp, sessionId, `JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)}) || "{}")`);
  const favoriteOn = await evaluate(cdp, sessionId, `(() => {
    const button = document.querySelector(${JSON.stringify(starSelector)});
    const duplicate = document.querySelector(${JSON.stringify(duplicateSelector)});
    return {
      active: button.classList.contains("is-favorite"),
      rowActive: button.closest(".version-row").classList.contains("is-favorite-version"),
      ariaPressed: button.getAttribute("aria-pressed"), ariaLabel: button.getAttribute("aria-label"),
      text: button.textContent, title: button.title,
      duplicateActive: duplicate.classList.contains("is-favorite"), duplicateAriaPressed: duplicate.getAttribute("aria-pressed"), duplicateText: duplicate.textContent
    };
  })()`);
  await clickAndSettle(cdp, sessionId, starSelector);
  const storageAfterRemove = await evaluate(cdp, sessionId, `JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)}) || "{}")`);
  const favoriteOff = await evaluate(cdp, sessionId, `(() => {
    const button = document.querySelector(${JSON.stringify(starSelector)});
    const duplicate = document.querySelector(${JSON.stringify(duplicateSelector)});
    return {
      active: button.classList.contains("is-favorite"),
      rowActive: button.closest(".version-row").classList.contains("is-favorite-version"),
      ariaPressed: button.getAttribute("aria-pressed"), ariaLabel: button.getAttribute("aria-label"),
      text: button.textContent, title: button.title,
      duplicateActive: duplicate.classList.contains("is-favorite"), duplicateAriaPressed: duplicate.getAttribute("aria-pressed"), duplicateText: duplicate.textContent
    };
  })()`);
  const afterResources = await resourceCount();
  const toolbar = await captureBrowserStyle(cdp, sessionId, "#css-regression-favorite-toolbar");
  const runtimeStyles = await evaluate(cdp, sessionId, `({
    favorite: document.querySelectorAll("#favoriteListStyles").length,
    progress: document.querySelectorAll("#progress-image-thumbnail-style").length,
    total: document.querySelectorAll("style").length
  })`);
  return {
    filterIdle, filterHover, filterFocus, filterActive, filterActiveHover, filterActiveFocus,
    starIdle, starHover, starFocus, starFavorite, starFavoriteHover, starFavoriteFocus,
    behavior: { filterOn, filterOff, favoriteOn, favoriteOff, storageAfterAdd, storageAfterRemove, chartFetchDelta: afterResources - beforeResources },
    toolbar,
    runtimeStyles
  };
}

async function captureProgressThumbnailStates(cdp, sessionId) {
  return evaluate(cdp, sessionId, `(async () => {
    const existing = document.querySelector("#css-regression-progress-host");
    existing?.remove();
    const host = document.createElement("div");
    host.id = "css-regression-progress-host";
    document.body.appendChild(host);
    const originalWarn = console.warn;
    const warnings = [];
    console.warn = (...args) => {
      warnings.push({
        message: String(args[0] || ""),
        code: String(args[1]?.code || "")
      });
    };
    const wait = async (predicate, label) => {
      const deadline = Date.now() + 3000;
      while (Date.now() < deadline) {
        if (predicate()) return;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      throw new Error(\`progress fixture timed out: \${label}\`);
    };
    const round = (value) => Number(Number(value || 0).toFixed(3));
    const rectValue = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        left: round(rect.left),
        right: round(rect.right),
        width: round(rect.width),
        height: round(rect.height)
      };
    };
    const describe = (root) => {
      const thumbnail = root.querySelector(".progress-thumbnail");
      const wrap = root.querySelector(".progress-thumbnail-image-wrap");
      const image = root.querySelector("img.progress-thumbnail-image");
      const fallback = root.querySelector(".progress-thumbnail-fallback");
      const value = root.querySelector(".progress-thumbnail-value");
      const wrapStyle = wrap ? getComputedStyle(wrap) : null;
      const imageStyle = image ? getComputedStyle(image) : null;
      const valueStyle = value ? getComputedStyle(value) : null;
      const wrapRect = wrap?.getBoundingClientRect?.() || null;
      return {
        thumbnailCount: root.querySelectorAll(".progress-thumbnail").length,
        mapCount: root.querySelectorAll(".progress-thumbnail.has-progress-map").length,
        imageThumbnailCount: root.querySelectorAll(".progress-thumbnail.has-progress-image").length,
        wrapCount: root.querySelectorAll(".progress-thumbnail-image-wrap").length,
        imageCount: root.querySelectorAll("img.progress-thumbnail-image").length,
        fallbackCount: root.querySelectorAll(".progress-thumbnail-fallback").length,
        className: String(thumbnail?.className || ""),
        mounted: thumbnail?.dataset.progressImageMounted || "",
        source: thumbnail?.dataset.progressImageSrc || "",
        wrapHidden: wrap?.hidden ?? null,
        fallbackHidden: fallback?.hidden ?? null,
        fallbackText: String(fallback?.textContent || "").trim(),
        imageSrc: image?.getAttribute("src") || "",
        imageAlt: image?.alt || "",
        imageDecoding: image?.decoding || "",
        imageLoading: image?.loading || "",
        wrap: wrapStyle ? {
          alignItems: wrapStyle.alignItems,
          backgroundColor: wrapStyle.backgroundColor,
          borderColor: wrapStyle.borderColor,
          borderStyle: wrapStyle.borderStyle,
          borderWidth: wrapStyle.borderWidth,
          borderRadius: wrapStyle.borderRadius,
          display: wrapStyle.display,
          height: wrapStyle.height,
          justifyContent: wrapStyle.justifyContent,
          maxWidth: wrapStyle.maxWidth,
          minWidth: wrapStyle.minWidth,
          overflow: wrapStyle.overflow,
          width: wrapStyle.width,
          rect: rectValue(wrap),
          viewportClip: wrapRect ? {
            left: round(Math.max(0, -wrapRect.left)),
            right: round(Math.max(0, wrapRect.right - document.documentElement.clientWidth))
          } : null
        } : null,
        image: imageStyle ? {
          display: imageStyle.display,
          height: imageStyle.height,
          objectFit: imageStyle.objectFit,
          opacity: imageStyle.opacity,
          filter: imageStyle.filter,
          width: imageStyle.width,
          rect: rectValue(image)
        } : null,
        valueColor: valueStyle?.color || ""
      };
    };
    const version = (id, progressImage, progressMap = null) => ({
      id,
      versionId: id,
      progress: 50,
      progressImage,
      progressMap
    });
    const map = {
      schemaVersion: 2,
      blockMode: "standardized_measure",
      progress: 50,
      blocks: [{ startMeasure: 0, endMeasure: 3, startTimeSec: 0, endTimeSec: 5, playNotes: 24 }],
      layers: [{ kind: "initial", versionId: "css-progress-map", color: "#27896b", ranges: [[0, 0]] }]
    };
    const states = {};
    const slowImageSource = "/api/progress-images/css-regression-slow?fixture=" + Date.now() + "-" + Math.random();
    try {
      host.innerHTML = window.renderProgressThumbnail(version("css-progress-map", null, map));
      states.mapOnly = describe(host);

      host.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-map-image",
        { url: slowImageSource },
        map
      ));
      states.mapAndImageMetadata = describe(host);

      host.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-image",
        { url: slowImageSource }
      ));
      states.beforeMount = describe(host);
      const imageMountStartedAt = performance.now();
      window.mountProgressImageThumbnails(host);
      const firstImage = host.querySelector("img.progress-thumbnail-image");
      states.loading = describe(host);
      await wait(() => host.querySelector(".progress-thumbnail")?.classList.contains("is-image-loaded"), "image load");
      const imageMountMs = round(performance.now() - imageMountStartedAt);
      states.loaded = describe(host);

      window.mountProgressImageThumbnails(host);
      states.remount = {
        reusedImage: firstImage === host.querySelector("img.progress-thumbnail-image"),
        ...describe(host)
      };

      const changedSource = ${JSON.stringify(`http://localhost:${apiPort}/api/progress-images/${imageFixtureVersion.id}?changed=1`)};
      host.querySelector(".progress-thumbnail").dataset.progressImageSrc = changedSource;
      window.mountProgressImageThumbnails(host);
      const changedImage = host.querySelector("img.progress-thumbnail-image");
      await wait(() => changedImage?.complete && changedImage?.naturalWidth > 0, "changed image load");
      states.urlChanged = {
        replacedImage: changedImage !== firstImage,
        ...describe(host)
      };

      host.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-error",
        { url: "/api/progress-images/css-regression-invalid" }
      ));
      window.mountProgressImageThumbnails(host);
      await wait(() => host.querySelector(".progress-thumbnail")?.classList.contains("is-image-fallback"), "image error");
      states.errorEmpty = describe(host);

      host.innerHTML = '<div class="progress-thumbnail has-progress-image" data-version-id="css-progress-fallback" data-progress-image-src="http://localhost:${apiPort}/api/progress-images/css-regression-invalid">'
        + '<div class="progress-thumbnail-image-wrap"></div>'
        + '<div class="progress-thumbnail-fallback" hidden><span>map fallback</span></div>'
        + '<span class="progress-thumbnail-value">progress 50%</span>'
        + '</div>';
      window.mountProgressImageThumbnails(host);
      await wait(() => host.querySelector(".progress-thumbnail")?.classList.contains("is-image-fallback"), "fallback display");
      states.fallback = describe(host);

      host.innerHTML = window.renderProgressThumbnail(version("css-progress-missing", null));
      states.missingUrl = describe(host);

      host.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-invalid",
        { url: "httpx://[" }
      ));
      states.invalidUrl = describe(host);

      host.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-blob",
        { url: "blob:http://127.0.0.1/css-progress" }
      ));
      states.blobRejected = describe(host);

      host.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-standalone",
        { url: ${JSON.stringify(`/api/progress-images/${imageFixtureVersion.id}`)} }
      ));
      window.mountProgressImageThumbnails(host);
      await wait(() => host.querySelector(".progress-thumbnail")?.classList.contains("is-image-loaded"), "standalone image");
      states.standalone = describe(host);

      const cell = document.createElement("div");
      cell.className = "thumbnail-cell";
      cell.innerHTML = window.renderProgressThumbnail(version(
        "css-progress-cell",
        { url: ${JSON.stringify(`/api/progress-images/${imageFixtureVersion.id}`)} }
      ));
      host.replaceChildren(cell);
      window.mountProgressImageThumbnails(host);
      await wait(() => cell.querySelector(".progress-thumbnail")?.classList.contains("is-image-loaded"), "thumbnail cell image");
      states.thumbnailCell = describe(cell);

      await new Promise((resolve) => setTimeout(resolve, 100));
      const originalAnimationFrame = window.requestAnimationFrame;
      const originalCancelAnimationFrame = window.cancelAnimationFrame;
      let animationFrameCount = 0;
      let cancelAnimationFrameCount = 0;
      window.requestAnimationFrame = (callback) => {
        animationFrameCount += 1;
        return originalAnimationFrame.call(window, callback);
      };
      window.cancelAnimationFrame = (handle) => {
        cancelAnimationFrameCount += 1;
        return originalCancelAnimationFrame.call(window, handle);
      };
      window.scheduleProgressImageThumbnailMount(host);
      window.scheduleProgressImageThumbnailMount(host);
      const directSchedule = { animationFrameCount, cancelAnimationFrameCount };
      await new Promise((resolve) => setTimeout(resolve, 80));

      animationFrameCount = 0;
      cancelAnimationFrameCount = 0;
      const observerMarker = document.createElement("span");
      document.querySelector("#chartList")?.appendChild(observerMarker);
      await new Promise((resolve) => setTimeout(resolve, 80));
      const observerSchedule = { animationFrameCount, cancelAnimationFrameCount };
      window.requestAnimationFrame = originalAnimationFrame;
      window.cancelAnimationFrame = originalCancelAnimationFrame;
      observerMarker.remove();
      await new Promise((resolve) => setTimeout(resolve, 80));
      states.scheduler = { directSchedule, observerSchedule };

      const loadMoreTarget = document.createElement("div");
      document.body.appendChild(loadMoreTarget);
      const loadMoreVersion = {
        id: "css-progress-load-more",
        versionId: "css-progress-load-more",
        parentVersionId: null,
        displayVersion: "ver1.0",
        branchPath: "root",
        difficulty: "★1",
        author: "CSS fixture",
        progress: 50,
        comment: "load-more fixture",
        createdAt: "2026-07-25T01:00:00.000Z",
        isRejected: false,
        hidden: false,
        publicDataRedacted: false,
        publicActionsHidden: false,
        canShowActions: true,
        lifecycleStatus: "active",
        handlingMode: null,
        downloadBlocked: false,
        withdrawalDownloadBlocked: false,
        downloadAvailable: true,
        allowAppend: true,
        appendAvailable: true,
        managementAvailable: true,
        collapsedByCompletion: false,
        originUrl: "https://example.com/css-progress-load-more",
        file: { downloadUrl: "http://localhost:${apiPort}/api/files/css-progress-load-more" },
        progressMap: null,
        progressImage: { url: "/api/progress-images/${imageFixtureVersion.id}" }
      };
      const loadMoreMountStartedAt = performance.now();
      const loadMoreContext = window.BmsChartRenderPipeline.renderInto({
        charts: [{
          song: { id: "css-song-load-more", title: "Load more", artist: "CSS fixture" },
          chart: { id: "css-chart-load-more", chartId: "css-chart-load-more", name: "CSS fixture" },
          versions: [loadMoreVersion]
        }]
      }, loadMoreTarget, { mode: "append", source: "load-more", suppressFavorites: true });
      await wait(() => loadMoreTarget.querySelector(".progress-thumbnail")?.classList.contains("is-image-loaded"), "load-more image");
      states.loadMore = {
        mode: loadMoreContext.mode,
        source: loadMoreContext.source,
        renderedNodeCount: loadMoreContext.renderedNodes.length,
        stageNames: loadMoreContext.stageResults.map((result) => result.name),
        chartCount: loadMoreTarget.querySelectorAll(".chart-group").length,
        versionCount: loadMoreTarget.querySelectorAll(".version-row").length,
        thumbnail: describe(loadMoreTarget)
      };
      states.timings = {
        imageMountMs,
        loadMoreMountMs: round(performance.now() - loadMoreMountStartedAt)
      };
      loadMoreTarget.remove();

      states.runtimeStyles = {
        favorite: document.querySelectorAll("#favoriteListStyles").length,
        progress: document.querySelectorAll("#progress-image-thumbnail-style").length,
        total: document.querySelectorAll("style").length,
        staticStylesheet: [...document.styleSheets].filter((sheet) => (
          sheet.href && new URL(sheet.href).pathname.endsWith("/progress-thumbnail-list.css")
        )).length
      };
      states.pipeline = window.BmsChartRenderPipeline.getRegisteredStages();
      states.warnings = warnings;
      return states;
    } finally {
      console.warn = originalWarn;
      host.remove();
    }
  })()`);
}

async function captureDetailStatusStyle(cdp, sessionId, state) {
  const selector = "#selectedChartStatus";
  await evaluate(cdp, sessionId, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    element.classList.toggle("is-error", ${JSON.stringify(state)} === "error");
    element.classList.toggle("is-success", ${JSON.stringify(state)} === "success");
    return true;
  })()`);
  return captureBrowserStyle(cdp, sessionId, selector);
}

async function captureDetailTargetState(cdp, sessionId, versionId) {
  return evaluate(cdp, sessionId, `(() => {
    const round = (value) => Number(Number(value || 0).toFixed(3));
    const colorChannels = (value) => {
      const channels = String(value || "").match(/[\\d.]+/g)?.map(Number) || [];
      return channels.length >= 3 ? channels : null;
    };
    const luminance = (channels) => {
      const linear = channels.slice(0, 3).map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
    };
    const contrast = (first, second) => {
      const firstChannels = colorChannels(first);
      const secondChannels = colorChannels(second);
      if (!firstChannels || !secondChannels) return null;
      const firstLuminance = luminance(firstChannels);
      const secondLuminance = luminance(secondChannels);
      return round((Math.max(firstLuminance, secondLuminance) + 0.05)
        / (Math.min(firstLuminance, secondLuminance) + 0.05));
    };
    const rectValue = (rect) => ({
      left: round(rect.left), right: round(rect.right), top: round(rect.top), bottom: round(rect.bottom),
      width: round(rect.width), height: round(rect.height)
    });
    const clipAgainst = (inner, outer) => ({
      left: round(Math.max(0, outer.left - inner.left)),
      right: round(Math.max(0, inner.right - outer.right)),
      top: round(Math.max(0, outer.top - inner.top)),
      bottom: round(Math.max(0, inner.bottom - outer.bottom))
    });
    const overlaps = (first, second) => Boolean(first && second
      && first.left < second.right && first.right > second.left
      && first.top < second.bottom && first.bottom > second.top);
    const rows = [...document.querySelectorAll("#selectedChartCardSlot .version-row")];
    rows.forEach((candidate) => candidate.classList.remove("is-detail-target"));
    const row = rows.find((candidate) => candidate.dataset.versionId === ${JSON.stringify(versionId)});
    if (!row) throw new Error("detail target fixture row is missing");
    row.classList.add("is-detail-target");
    const style = getComputedStyle(row);
    const pseudo = getComputedStyle(row, "::after");
    const rowRect = row.getBoundingClientRect();
    const sectionRect = document.querySelector("#selectedChartSection").getBoundingClientRect();
    const shadowColors = [...style.boxShadow.matchAll(/rgba?\\([^)]*\\)/g)].map((match) => match[0]);
    const probe = document.createElement("span");
    probe.textContent = pseudo.content.replace(/^['\"]|['\"]$/g, "");
    Object.assign(probe.style, {
      position: "fixed",
      visibility: "hidden",
      padding: pseudo.padding,
      border: pseudo.border,
      borderRadius: pseudo.borderRadius,
      font: pseudo.font,
      fontSize: pseudo.fontSize,
      fontWeight: pseudo.fontWeight,
      lineHeight: pseudo.lineHeight,
      whiteSpace: pseudo.whiteSpace
    });
    document.body.appendChild(probe);
    const probeRect = probe.getBoundingClientRect();
    probe.remove();
    const badgeRight = rowRect.right - Number.parseFloat(pseudo.right || "0");
    const badgeTop = rowRect.top + Number.parseFloat(pseudo.top || "0");
    const badgeRect = {
      left: badgeRight - probeRect.width,
      right: badgeRight,
      top: badgeTop,
      bottom: badgeTop + probeRect.height,
      width: probeRect.width,
      height: probeRect.height
    };
    const lifecycleRect = row.querySelector(".withdrawal-pending-badge, .withdrawal-processing-badge, .withdrawal-tombstone-badge")?.getBoundingClientRect() || null;
    const favoriteRect = row.querySelector(".favorite-version-button")?.getBoundingClientRect() || null;
    const result = {
      versionId: row.dataset.versionId,
      classCount: document.querySelectorAll("#selectedChartCardSlot .version-row.is-detail-target").length,
      row: {
        backgroundColor: style.backgroundColor,
        color: style.color,
        boxShadow: style.boxShadow,
        outlineColor: style.outlineColor,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        rect: rectValue(rowRect),
        clientWidth: row.clientWidth,
        scrollWidth: row.scrollWidth,
        viewportClip: clipAgainst(rowRect, { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: innerHeight }),
        sectionClip: clipAgainst(rowRect, sectionRect)
      },
      accent: shadowColors[0] || null,
      border: shadowColors[1] || null,
      accentContrastRatio: contrast(shadowColors[0], style.backgroundColor),
      borderContrastRatio: contrast(shadowColors[1], style.backgroundColor),
      badge: {
        content: pseudo.content,
        display: pseudo.display,
        backgroundColor: pseudo.backgroundColor,
        color: pseudo.color,
        borderColor: pseudo.borderColor,
        borderStyle: pseudo.borderStyle,
        borderWidth: pseudo.borderWidth,
        fontSize: pseudo.fontSize,
        fontWeight: pseudo.fontWeight,
        padding: pseudo.padding,
        top: pseudo.top,
        right: pseudo.right,
        rect: rectValue(badgeRect),
        textContrastRatio: contrast(pseudo.color, pseudo.backgroundColor),
        borderContrastRatio: contrast(pseudo.borderColor, pseudo.backgroundColor),
        viewportClip: clipAgainst(badgeRect, { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: innerHeight }),
        rowClip: clipAgainst(badgeRect, rowRect),
        lifecycleRect: lifecycleRect ? rectValue(lifecycleRect) : null,
        favoriteRect: favoriteRect ? rectValue(favoriteRect) : null,
        lifecycleOverlap: overlaps(badgeRect, lifecycleRect),
        favoriteOverlap: overlaps(badgeRect, favoriteRect)
      }
    };
    row.classList.remove("is-detail-target");
    return result;
  })()`);
}

async function captureDetailPresentation(cdp, sessionId) {
  const section = await captureBrowserStyle(cdp, sessionId, "#selectedChartSection");
  const headingIdle = await captureBrowserStyle(cdp, sessionId, "#selectedChartBackLink");
  const headingHover = await captureForcedPseudoStyle(cdp, sessionId, "#selectedChartBackLink", "hover");
  const headingFocus = await captureForcedPseudoStyle(cdp, sessionId, "#selectedChartBackLink", "focus-visible");
  const recentIdle = await captureBrowserStyle(cdp, sessionId, ".recent-chart-all-link");
  const recentHover = await captureForcedPseudoStyle(cdp, sessionId, ".recent-chart-all-link", "hover");
  const recentFocus = await captureForcedPseudoStyle(cdp, sessionId, ".recent-chart-all-link", "focus-visible");
  const statusIdle = await captureDetailStatusStyle(cdp, sessionId, "idle");
  const statusError = await captureDetailStatusStyle(cdp, sessionId, "error");
  const statusSuccess = await captureDetailStatusStyle(cdp, sessionId, "success");
  await evaluate(cdp, sessionId, `document.querySelector("#selectedChartStatus").classList.remove("is-error", "is-success")`);
  const targets = {};
  for (const versionId of ["version-active", "version-grace", "version-processing", "version-deleted"]) {
    targets[versionId] = await captureDetailTargetState(cdp, sessionId, versionId);
  }
  await evaluate(cdp, sessionId, `document.querySelector('.version-row[data-version-id="version-active"]').classList.add("is-detail-target")`);
  const targetFocus = await captureForcedPseudoStyle(
    cdp,
    sessionId,
    '.version-row[data-version-id="version-active"]',
    "focus"
  );
  await evaluate(cdp, sessionId, `document.querySelector('.version-row[data-version-id="version-active"]').classList.remove("is-detail-target")`);
  const switchState = await evaluate(cdp, sessionId, `(() => {
    const rows = [...document.querySelectorAll("#selectedChartCardSlot .version-row")];
    rows.forEach((row) => row.classList.remove("is-detail-target"));
    const oldRow = rows.find((row) => row.dataset.versionId === "version-active");
    const nextRow = rows.find((row) => row.dataset.versionId === "version-grace");
    oldRow.classList.add("is-detail-target");
    const before = { count: rows.filter((row) => row.classList.contains("is-detail-target")).length, versionId: oldRow.dataset.versionId };
    oldRow.classList.remove("is-detail-target");
    nextRow.classList.add("is-detail-target");
    const after = {
      count: rows.filter((row) => row.classList.contains("is-detail-target")).length,
      versionId: nextRow.dataset.versionId,
      oldActive: oldRow.classList.contains("is-detail-target"),
      nextActive: nextRow.classList.contains("is-detail-target")
    };
    nextRow.classList.remove("is-detail-target");
    return { before, after, finalCount: rows.filter((row) => row.classList.contains("is-detail-target")).length };
  })()`);
  const selection = await evaluate(cdp, sessionId, `({
    api: window.BmsChartDetail?.getSelection?.() || null,
    chartId: new URL(location.href).searchParams.get("chartId"),
    versionId: new URL(location.href).searchParams.get("versionId"),
    sectionHidden: document.querySelector("#selectedChartSection").hidden,
    cardCount: document.querySelectorAll("#selectedChartCardSlot > .chart-group").length,
    versionCount: document.querySelectorAll("#selectedChartCardSlot .version-row").length
  })`);
  return {
    section,
    headingIdle, headingHover, headingFocus,
    recentIdle, recentHover, recentFocus,
    statusIdle, statusError, statusSuccess,
    targets, targetFocus, switchState, selection
  };
}

async function captureProgressDragHintInteractions(cdp, sessionId) {
  const helperStates = await evaluate(cdp, sessionId, `(() => {
    const visible = window.BmsProgressMapDragHint.isVisible;
    const base = {
      editable: true,
      mapAvailable: true,
      analysisComplete: true,
      paintedCount: 0,
      isDragging: false,
      isRejected: false,
      isCompletionLocked: false,
      hasFailure: false
    };
    return {
      initial: visible(base),
      painted: visible({ ...base, paintedCount: 1 }),
      dragging: visible({ ...base, isDragging: true }),
      rejected: visible({ ...base, isRejected: true }),
      completion: visible({ ...base, isCompletionLocked: true }),
      analyzing: visible({ ...base, analysisComplete: false }),
      failed: visible({ ...base, hasFailure: true }),
      cleared: visible({ ...base, paintedCount: 0 })
    };
  })()`);
  assert.deepEqual(helperStates, {
    initial: true,
    painted: false,
    dragging: false,
    rejected: false,
    completion: false,
    analyzing: false,
    failed: false,
    cleared: true
  });

  const matrix = [];
  for (const theme of themes) {
    await setTheme(cdp, sessionId, theme);
    for (const width of widths) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false
      }, sessionId);
      const entry = await evaluate(cdp, sessionId, `(() => {
        const hint = document.querySelector("#progressMapDragHint");
        const host = hint.closest(".progress-block-interaction");
        hint.hidden = false;
        const style = getComputedStyle(hint);
        const rect = hint.getBoundingClientRect();
        const hostRect = host.getBoundingClientRect();
        const result = {
          text: hint.textContent.trim(),
          hintCount: document.querySelectorAll("#progressMapDragHint").length,
          pointerEvents: style.pointerEvents,
          display: style.display,
          withinHost: rect.left >= hostRect.left - 1 && rect.right <= hostRect.right + 1
            && rect.top >= hostRect.top - 1 && rect.bottom <= hostRect.bottom + 1,
          horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
        hint.hidden = true;
        return result;
      })()`);
      assert.equal(entry.text, "ここをドラッグ");
      assert.equal(entry.hintCount, 1);
      assert.equal(entry.pointerEvents, "none");
      assert.equal(entry.display, "flex");
      assert.equal(entry.withinHost, true);
      assert.equal(entry.horizontalOverflow, false);
      matrix.push({ theme, width, ...entry });
    }
  }
  return { helperStates, matrix };
}

const bundleRequests = [];
async function checkRecentBundle(cdp, sessionId, staticPort, homeCharts) {
  const read = expression => evaluate(cdp, sessionId, expression);
  const make = (id, day, overrides = {}) => {
    const bytes = Buffer.from("#TITLE " + id);
    return createVersion(id, {
      parentVersionId: day > 1 ? "mix-base" : null,
      branchPath: day > 1 ? "root/" + day : "root",
      chartName: "[" + id + "]",
      createdAt: "2026-07-0" + day + "T02:00:00.000Z",
      file: { name: "score.bms", downloadUrl: "/api/files/" + id,
        size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") },
      ...overrides
    });
  };
  const versions = [
    make("mix-base", 1, { progress: 100 }),
    make("mix-rejected", 2, { isRejected: true, progress: 32 }),
    make("mix-blocked", 3, { progress: 100, downloadAvailable: false, downloadBlocked: true }),
    make("mix-hidden", 4, { progress: 100, hidden: true }),
    make("mix-wip", 5, { progress: 99 })
  ];
  homeCharts.splice(0, homeCharts.length, { chart: { id: "bundle-test", name: "まとめ" },
    song: { title: "まとめ", artist: "作曲者" }, versions });
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${staticPort}/index.html` }, sessionId);
  await waitFor(cdp, sessionId, 'document.querySelector("#chartList .rc-updates")', "mixed bundle fixture");
  const openBundle = () => read(`(() => {
    document.querySelector("#chartList .rc-title").click();
    const button = document.querySelector(".rc-bundle-download");
    const active = document.querySelector(".rc-pane:not([hidden]) .recent-summary") || document.querySelector(".recent-summary");
    window.testZipDownloads = [];
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download) return click.call(this);
      window.testZipDownloads.push({ name: this.download, href: this.href });
    };
    return [active.dataset.recentVersion, !active.querySelector(".rc-download-finished"),
      button.querySelector(".rc-bundle-count")?.textContent ?? null, !window.BmsZipReader.isLibraryLoaded(),
      button.querySelector("span").textContent, button.title];
  })()`);
  assert.deepEqual(await openBundle(), ["mix-wip", true, "2譜面", true, "完成版を一括DL",
    "完成版（✓付き）を一括でダウンロードできます。"], "latest is independent of finished score eligibility");
  const detailSelector = ".rc-bundle-download";
  const detailStyle = () => captureBrowserStyle(cdp, sessionId, detailSelector);
  const faceContrast = style => colorContrastRatio(style.visibleBackgroundColor, style.surroundingBackgroundColor);
  for (const theme of ["white", "default"]) {
    await setTheme(cdp, sessionId, theme);
    assert.equal(faceContrast(await detailStyle()), 1, theme + " keeps its outline download");
  }
  await setTheme(cdp, sessionId, "dark");
  const archiveStyle = await detailStyle();
  const archiveContrast = faceContrast(archiveStyle);
  assert.ok(archiveContrast >= 7 && archiveStyle.contrastRatio >= 7, "dark ZIP surface and text");
  assert.equal((await captureBrowserStyle(cdp, sessionId, ".rc-bundle-count")).color, archiveStyle.color);
  assert.equal(await read('getComputedStyle(document.querySelector(".rc-bundle-download img")).filter'), "brightness(0)");
  for (const state of ["hover", "active", "focus-visible"]) {
    const style = await captureForcedPseudoStyle(cdp, sessionId, detailSelector, state);
    assert.ok(style.matches && style.contrastRatio >= 4.5 && faceContrast(style) >= 4.5, "dark ZIP " + state);
    if (state === "focus-visible") {
      assert.ok(style.outlineStyle !== "none" && parseFloat(style.outlineOffset) >= 2 && style.outlineContrastRatio >= 3);
    } else {
      assert.notEqual(style.backgroundColor, archiveStyle.backgroundColor, state + " feedback");
    }
  }
  const marks = await read(`(() => {
    const tabs = [...document.querySelectorAll(".rc-choice")];
    const options = [...document.querySelectorAll(".rc-choice-select option")];
    return tabs.map((tab, i) => {
      const pane = document.getElementById(tab.getAttribute("aria-controls"));
      const check = tab.querySelector(".rc-choice-check");
      const option = options[i];
      const green = !!pane.querySelector(".rc-download-finished");
      return [option.value, !!check, green, option.textContent.startsWith("✓ "),
        tab.getAttribute("aria-label").includes("一括DL対象"), option.getAttribute("aria-label") === tab.getAttribute("aria-label")];
    }).sort(([a], [b]) => a.localeCompare(b));
  })()`);
  assert.deepEqual(marks, [
    ["mix-base", true, true, true, true, true],
    ["mix-blocked", false, false, false, false, true],
    ["mix-rejected", true, true, true, true, true],
    ["mix-wip", false, false, false, false, true]
  ], "tree and narrow selector mark exactly the public, green DL scores");
  assert.deepEqual(bundleRequests, [], "opening a picker must not download files");
  const start = () => read(`(() => {
    const button = document.querySelector(".rc-bundle-download");
    button.click();
    button.click();
    return button.disabled && button.getAttribute("aria-busy") === "true" &&
      getComputedStyle(button).backgroundColor === "rgba(0, 0, 0, 0)";
  })()`);
  const finished = () => waitFor(cdp, sessionId, 'document.querySelector(".rc-bundle-download:enabled")', "bundle ready");
  assert.ok(await start());
  await finished();
  assert.deepEqual(bundleRequests, ["mix-base", "mix-rejected"], "only the two green files, once each");
  assert.equal((await detailStyle()).backgroundColor, archiveStyle.backgroundColor, "ZIP action restored after download");
  const readSavedZip = () => read(`(async () => {
    const [saved] = window.testZipDownloads;
    const blob = await (await fetch(saved.href)).blob();
    const reader = new zip.ZipReader(new zip.BlobReader(blob), { useWebWorkers: false });
    try {
      const files = [];
      for (const entry of await reader.getEntries()) {
        files.push([entry.filename, await entry.getData(new zip.TextWriter(), { checkSignature: true })]);
      }
      return [window.testZipDownloads.length, saved.name, files];
    } finally { await reader.close(); }
  })()`);
  assert.deepEqual(await readSavedZip(), [1, "まとめ_完成版_2譜面.zip", [["01_score.bms", "#TITLE mix-base"], ["02_score.bms", "#TITLE mix-rejected"]]]);

  // Capture only expected download warnings and assert their stage, the
  // public error message and the absence of a second save together.
  const captureFailures = () => read(`(() => {
    window.bundleFailures = [];
    const warn = console.warn;
    console.warn = (message, details, ...rest) => {
      if (message === "[recent-posts/download] could not prepare download") window.bundleFailures.push(details.stage);
      else warn(message, details, ...rest);
    };
  })()`);
  await captureFailures();
  versions[1].downloadAvailable = false;
  assert.ok(await start());
  await finished();
  assert.match(await read('document.querySelector(".rc-bundle-status").innerText'), /再読み込み/);
  assert.equal(bundleRequests.length, 2, "stale eligibility must stop before fetching a score");
  versions[1].downloadAvailable = true;
  versions[1].file.size += 1;
  assert.ok(await start());
  await finished();
  assert.match(await read('document.querySelector(".rc-bundle-status").innerText'), /サイズが一致しません/);
  assert.deepEqual(await read("[window.testZipDownloads.length, window.bundleFailures]"), [1, ["versions", "file-2"]]);

  // A single update uses the same picker and can be the only green score.
  const offset = bundleRequests.length;
  homeCharts[0].versions = [make("mix-base", 1, { progress: 42 }), make("mix-only", 2, { progress: 100 })];
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${staticPort}/index.html` }, sessionId);
  await waitFor(cdp, sessionId, 'document.querySelector("#chartList .rc-updates")?.textContent === "更新版 1件"', "one update fixture");
  assert.deepEqual(await openBundle(), ["mix-only", false, "1譜面", true, "完成版をDL", "完成版（✓付き）を直接ダウンロードできます。"]);
  const singleStyle = await detailStyle();
  assert.ok(faceContrast(singleStyle) >= 4.5 && faceContrast(singleStyle) < archiveContrast && singleStyle.contrastRatio >= 4.5);
  assert.ok(faceContrast(await captureBrowserStyle(cdp, sessionId, ".rc-download-finished")) < faceContrast(singleStyle));
  await read('document.querySelector(".rc-choice").click()');
  assert.equal((await detailStyle()).backgroundColor, singleStyle.backgroundColor, "selection does not recolor the target");
  assert.ok(await start());
  await finished();
  const readSingle = () => read(`(async () => {
    const [saved] = window.testZipDownloads;
    return [window.testZipDownloads.length, saved.name, await (await fetch(saved.href)).text(),
      window.BmsZipReader.isLibraryLoaded(), document.querySelector(".rc-bundle-status").innerText];
  })()`);
  assert.deepEqual(bundleRequests.slice(offset), ["mix-only"], "selection must not change the direct download target");
  assert.deepEqual(await readSingle(), [1, "score.bms", "#TITLE mix-only", false, "譜面のダウンロードを開始しました。"]);
  await captureFailures();
  homeCharts[0].versions[1].progress = 99;
  assert.ok(await start());
  await finished();
  assert.match(await read('document.querySelector(".rc-bundle-status").innerText'), /再読み込み/);
  assert.deepEqual(bundleRequests.slice(offset), ["mix-only"], "no fallback to an unfinished version");
  assert.deepEqual(await read("[window.testZipDownloads.length, window.bundleFailures]"), [1, ["versions"]]);

  for (const [id, progress, stopped, label] of [
    ["mix-solo", 100, false, "完成版をDL"], ["mix-draft", 42, false, "この譜面をDL"], ["mix-stopped", 100, true, "DL不可"]
  ]) {
    homeCharts[0].versions = [make(id, 1, { progress, downloadAvailable: !stopped, downloadBlocked: stopped })];
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${staticPort}/index.html` }, sessionId);
    await waitFor(cdp, sessionId, `document.querySelector('[data-recent-version="${id}"]')`, "standalone score");
    const before = bundleRequests.length;
    assert.deepEqual(await openBundle(), [id, progress < 100 || stopped, null, true, label,
      stopped ? "この譜面は現在DLできません。" : "この譜面を直接ダウンロードできます。"]);
    const soloStyle = await detailStyle();
    if (progress < 100 || stopped) assert.equal(faceContrast(soloStyle), 1, "draft and unavailable stay unfilled");
    else assert.equal(soloStyle.backgroundColor, singleStyle.backgroundColor, "finished solo matches single");
    assert.equal(await read('!!document.querySelector(".rc-choice, .rc-choice-select, .rc-updates")'), false);
    const exclude = progress === 100 ? "without" : "with";
    const empty = await read(`(() => {
      const filter = document.getElementById("recentCompletionFilter");
      const notice = document.getElementById("recentCompletionNotice");
      filter.querySelector('input[value="${exclude}"]').click();
      const result = [document.getElementById("recentCount").textContent, !notice.hidden, notice.textContent,
        document.getElementById("recentColumns").hidden, !document.querySelector(".rc-entry").offsetHeight];
      filter.querySelector('input[value="all"]').click();
      return [...result, notice.hidden, document.getElementById("recentCount").textContent,
        !!document.querySelector(".rc-entry.rc-expanded").offsetHeight];
    })()`);
    assert.deepEqual(empty, ["0曲", true, "「完成版" + (progress === 100 ? "なし" : "あり") + "」に該当する曲はありません。",
      true, true, true, "1曲", true], "empty result, reset and completion independent of download availability");
    if (stopped) {
      assert.equal(await read('document.querySelector(".rc-bundle-download").disabled'), true);
      assert.equal(await start(), false);
      assert.deepEqual(bundleRequests.slice(before), []);
    } else {
      assert.ok(await start());
      await finished();
      assert.deepEqual(bundleRequests.slice(before), [id]);
      assert.deepEqual(await readSingle(), [1, "score.bms", "#TITLE " + id, false, "譜面のダウンロードを開始しました。"]);
      await captureFailures();
      homeCharts[0].versions[0].downloadAvailable = false;
      assert.ok(await start());
      await finished();
      assert.match(await read('document.querySelector(".rc-bundle-status").innerText'), /再読み込み/);
      assert.deepEqual(bundleRequests.slice(before), [id], "a stopped score must not be requested again");
      assert.deepEqual(await read("[window.testZipDownloads.length, window.bundleFailures]"), [1, ["versions"]]);
    }
  }
  await setTheme(cdp, sessionId, "default");
  console.log("css browser phase: dark download contrast and interactions, direct score and mixed ZIP, standalone finished / unfinished / stopped, duplicate click and partial failure passed");
}

function recentHistoryFixtures() {
  const group = (id, list) => ({
    song: { id: "song-" + id, title: "同名の楽曲", artist: "作曲者" },
    chart: { id, chartId: id, name: "[起点]" },
    versions: list
  });
  const update = (id, parentVersionId, branchPath, chartName, day) => createVersion(id, {
    parentVersionId, branchPath, chartName, md5: String(day).repeat(32),
    createdAt: `2026-07-0${day}T01:00:00.000Z`, progressMap: createAppendCompletionParentMap()
  });
  const base = update("original", null, "root", "[起点]", 1);
  const child = update("change", "original", "root/a", "[別の差分]", 2);
  const sibling = update("sibling", "original", "root/b", "[分岐]", 3);
  const next = update("next", "change", "root/a/a", "[さらに追記]", 4);
  const ancestor = update("ancestor", "unavailable", "root/a", "[更新]", 5);
  const derived = update("derived", "ancestor", "root/a/a", "[新しい版]", 6);
  base.playNotes = 3183;
  base.commentCount = 1;
  base.latestComment = { body: "公開コメント".repeat(30), createdAt: child.createdAt };
  next.progress = 100;
  next.progressMap.progress = 100;
  next.progressMap.blocks.forEach(block => { block.playNotes = 1; });
  next.progressMap.layers.push(
    { kind: "followup", versionId: "change", ranges: [[1, 1]] },
    { kind: "followup", versionId: "next", ranges: [[2, 2]] },
    { kind: "completion_fill", versionId: "next", color: "#8B6BD6", ranges: [[0, 3]] }
  );
  next.comment = "";
  next.originUrl = "";
  sibling.playNotes = 0;
  sibling.comment = "";
  sibling.latestComment = { body: "返信だけある版", createdAt: next.createdAt };
  sibling.commentCount = 1;
  ancestor.isRejected = true;
  derived.downloadAvailable = false;
  derived.progressMap = null;
  const singleBase = update("single-base", null, "root", "[四次元]", 1);
  const singleChild = update("single-child", singleBase.id, "root/a", "[地力]", 2);
  Object.assign(singleBase, { playNotes: 2096, comment: "初版のコメント" });
  Object.assign(singleChild, { playNotes: 4928, progress: 100, comment: "更新版のコメント" });
  const none = update("none", null, "root", "[途中]", 1);
  const grey = update("grey", none.id, "root/a", "[同じ差分名]", 2);
  const blocked = update("blocked", none.id, "root/b", "[同じ差分名]", 3);
  Object.assign(blocked, { downloadBlocked: true, downloadAvailable: false, progress: 100 });
  return [
    group("versions", [next, sibling, base, child]),
    group("no-base", [ancestor, derived]),
    group("removed", []),
    group("single", [singleBase, singleChild]),
    group("no-finished-download", [none, grey, blocked])
  ];
}

async function checkRecentProgressColors(cdp, sessionId) {
  for (const theme of themes) {
    await setTheme(cdp, sessionId, theme);
    const samples = await evaluate(cdp, sessionId, `(() => {
      function colors(scope) {
        const canvas = scope.querySelector("canvas.rc-density");
        const { width, height } = canvas;
        // Sample a copy so repeated assertions never switch the site's canvas to readback mode.
        const copy = document.createElement("canvas");
        copy.width = width;
        copy.height = height;
        const context = copy.getContext("2d", { willReadFrequently: true });
        context.drawImage(canvas, 0, 0);
        const pixels = context.getImageData(0, 0, width, height).data;
        const row = y => [1, 3, 5, 7].map(x => {
          const i = (Math.floor(width * x / 8) + y * width) * 4;
          return Array.from(pixels.slice(i, i + 4), n => n.toString(16).padStart(2, "0")).join("");
        });
        return [row(Math.floor(height / 2)), row(height - 1)];
      }
      const root = document.querySelector('[data-recent-version="original"]');
      const updated = document.querySelector('[data-recent-version="next"]');
      const style = getComputedStyle(root);
      const empty = name => style.getPropertyValue("--progress-unpainted-" + name).trim().slice(1).toLowerCase() + "ff";
      const result = { initial: colors(root), next: colors(updated), bar: empty("bar"), rail: empty("rail") };
      const picker = root.nextElementSibling.querySelector(".rc-picker");
      const tab = picker.querySelector(".rc-choice[aria-selected=true]");
      const check = tab.querySelector(".rc-choice-check");
      const badge = tab.querySelector(".rc-latest");
      result.latestFinished = check.getBoundingClientRect().left > badge.getBoundingClientRect().right &&
        getComputedStyle(check).color === getComputedStyle(tab.querySelector(".rc-choice-level")).color &&
        getComputedStyle(check, "::before").borderBottomWidth === "2px";
      const info = picker.querySelector(".rc-pane .rc-supplement");
      // Resolve color-mix() through the renderer to 8-bit sRGB values.
      const pixel = document.createElement("canvas").getContext("2d");
      pixel.fillStyle = getComputedStyle(tab).backgroundColor;
      pixel.fillRect(0, 0, 1, 1);
      result.surfaces = {
        canvas: getComputedStyle(document.body).backgroundColor,
        open: getComputedStyle(root).backgroundColor,
        comment: getComputedStyle(info).backgroundColor,
        text: getComputedStyle(info.querySelector(".rc-words")).color,
        selection: "rgb(" + Array.from(pixel.getImageData(0, 0, 1, 1).data).slice(0, 3).join(", ") + ")",
        selectedText: getComputedStyle(tab).color,
        check: getComputedStyle(check).color,
        utility: getComputedStyle(info.querySelector(".rc-copy")).color,
        title: getComputedStyle(updated.querySelector(".rc-chosen-name")).color,
        separator: getComputedStyle(picker.querySelector(".rc-choice-content")).borderLeftWidth
      };
      updated.querySelector(".rc-more").click();
      const dialog = document.querySelector("#recentDetails[open]");
      result.detail = colors(dialog);
      dialog.querySelector(".rc-close").click();
      return result;
    })()`);
    const green = "2e8b57ff";
    const mixed = [green, "e39d3cff", "4a90e2ff", "8b6bd6ff"];
    assert.deepEqual(samples.initial, [[green, "00000000", "00000000", samples.bar], [green, green, samples.rail, samples.rail]],
      "zero notes, painted and unpainted ranges in " + theme);
    assert.deepEqual(samples.next, [mixed, mixed], "initial, two followups and completion in " + theme);
    assert.deepEqual(samples.detail, samples.next, "enlarged and compact graphs in " + theme);
    const surface = samples.surfaces;
    assert.ok(samples.latestFinished, "latest and finished marks stay distinct in " + theme);
    assert.notEqual(surface.selection, surface.canvas, "distinct selected score in " + theme);
    assert.ok(colorContrastRatio(surface.selectedText, surface.selection) >= 4.5, "legible selection in " + theme);
    assert.equal(surface.separator, "2px");
    assert.ok(colorContrastRatio(surface.text, surface.comment) >= 4.5, "legible comments in " + theme);
    if (theme === "default") {
      assert.equal(surface.canvas, "rgb(239, 242, 244)");
      assert.equal(surface.comment, surface.canvas);
      assert.notEqual(surface.open, surface.canvas);
    } else if (theme === "white") {
      assert.equal(surface.canvas, "rgb(255, 255, 255)");
    } else if (theme === "dark") {
      assert.ok(colorContrastRatio(surface.selection, surface.canvas) >= 1.5, "selection tint against dark canvas");
      assert.ok(colorContrastRatio(surface.check, surface.selection) >= 4.5, "green check stays legible on selection");
      assert.ok(colorContrastRatio(surface.utility, surface.comment) >= 4.5, "secondary actions stay legible");
      assert.ok(colorContrastRatio(surface.title, surface.canvas) >= 7, "version title stays legible");
      assert.equal(new Set([surface.utility, surface.title, surface.check]).size, 3, "actions, title and check are distinct");
    }
  }
  await setTheme(cdp, sessionId, "default");
  console.log("css browser phase: recent progress bar and strip pixels for three themes, overlapping layers and enlarged view passed");
}

async function checkHomeUpdates(cdp, sessionId) {
  const read = expression => evaluate(cdp, sessionId, expression);
  // Headless defaults can already be narrow enough to use the mobile selector.
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1366, height: 900, deviceScaleFactor: 1, mobile: false
  }, sessionId);
  await read('document.querySelector(".rc-entry .rc-title").click()');
  await read('document.querySelector(".rc-supplement .version-comment-latest-preview").click()');
  await waitFor(cdp, sessionId, `document.querySelector("#versionCommentDialog")?.open &&
    document.querySelectorAll("#versionCommentDialog .version-comment-item").length >= 2`, "open comments from recent reply");
  await read('document.querySelector("#versionCommentDialog [data-version-comment-close]").click()');
  const initial = await read(`(() => {
    const first = document.querySelector(".rc-entry");
    const shown = selector => [...first.querySelectorAll(selector)].filter(el => el.getClientRects().length).length;
    const text = first.querySelector(".rc-words");
    const more = first.querySelector(".rc-read-more");
    const clipped = !more.hidden && text.scrollHeight > text.clientHeight;
    more.click();
    const full = text.scrollHeight === text.clientHeight;
    more.click();
    const collapsed = text.scrollHeight > text.clientHeight && more.getAttribute("aria-expanded") === "false";
    const summary = [shown(".chart-title-row, .version-list, .rc-finished, .rc-updates, .rc-joint"), shown(".rc-title"), shown(".rc-download"),
      shown(".rc-graph"), shown(".version-management-button"), shown(".rc-extra-actions .version-comment-button")];
    first.querySelector(".rc-title").click();
    document.querySelector('#recentCompletionFilter input[value="with"]').click();
    return [clipped, full, collapsed, summary];
  })()`);
  assert.deepEqual(initial, [true, true, true, [0, 1, 1, 1, 0, 1]], "single chart supplementary content must not repeat the summary");
  await waitFor(cdp, sessionId, 'document.querySelectorAll("#chartList > .rc-entry:not(.rc-filtered-out)").length === 4', "filtered groups");
  const result = await read(`(() => {
    const current = () => [...document.querySelectorAll("#chartList > .chart-group")].filter(el => el.offsetHeight > 0);
    const first = current().find(el => el.dataset.chartId === "versions");
    const orphan = current().find(el => el.dataset.chartId === "no-base");
    const count = document.querySelector("#recentCount");
    const before = [current().length, count.textContent, document.querySelector("#chartListFeedback").getClientRects().length];
    const countButton = first.querySelector(".rc-level .rc-edition + button.rc-updates");
    const title = first.querySelector(".rc-title");
    const sync = open => [countButton, title].every(b => b.getAttribute("aria-expanded") === String(open)
      && b.getAttribute("aria-controls") === title.getAttribute("aria-controls"));
    const badges = [first, orphan].map(el => el.querySelector(".rc-finished")?.textContent);
    const initial = sync(false) && countButton.getAttribute("aria-label").includes("[起点]")
      && !title.querySelector(".rc-updates") && first.querySelector(".rc-percent strong").textContent === "50%";
    countButton.click();
    const opened = sync(true);
    title.click();
    const closed = sync(false);
    title.click();
    const rows = [first.querySelector(":scope > .recent-summary"), ...first.querySelectorAll(".rc-pane .recent-summary")];
    const match = rows.every(row => {
      const id = row.dataset.recentVersion;
      const link = row.querySelector(".rc-download");
      return row.querySelector(".rc-graph button")?.dataset.versionId === id
        && row.querySelector(".rc-append")?.dataset.parentVersionId === id
        && row.querySelectorAll(".rc-ir-links a").length === 2 && link?.href.endsWith("/" + id);
    });
    const nested = rows.find(row => row.dataset.recentVersion === "next");
    const tabFor = id => first.querySelector('[aria-controls="' + rows.slice(1).find(row => row.dataset.recentVersion === id).parentElement.id + '"]');
    const active = () => first.querySelector(".rc-pane:not([hidden]) .recent-summary")?.dataset.recentVersion;
    const child = tabFor("change");
    const sibling = tabFor("sibling");
    const newest = tabFor("next");
    const parent = child.parentElement;
    const tree = [parent.classList.contains("rc-next"), newest.parentElement.parentElement === parent,
      sibling.parentElement.parentElement === parent.parentElement, !sibling.parentElement.classList.contains("rc-next"),
      newest.getBoundingClientRect().left > child.getBoundingClientRect().left,
      active() === "next" && newest.getAttribute("aria-selected") === "true",
      first.querySelectorAll(".rc-pane:not([hidden])").length === 1];
    child.click();
    const remains = active() === "change" && !nested.offsetHeight && newest.querySelector(".rc-latest")?.textContent === "最新";
    child.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    tree.push(active() === "next" && document.activeElement === newest);
    sibling.click();
    title.click();
    title.click();
    tree.push(active() === "next" && !!nested.offsetHeight);
    const detail = nested.parentElement;
    nested.querySelector(".rc-more").click();
    const dialog = document.querySelector("#recentDetails[open]");
    const full = dialog.querySelector('a[href*="versionId="]');
    const identity = [detail.querySelector(".version-comment-button").dataset.versionId,
      detail.querySelector(".favorite-version-button").dataset.versionId,
      new URL(full.href).searchParams.get("versionId"), full.target, full.textContent.trim()];
    dialog.querySelector(".rc-close").click();
    const dates = [...rows[0].querySelectorAll(".rc-date time")].map(el => el.textContent);
    const features = [first.querySelector(".rc-updates").textContent, rows[0].dataset.recentVersion, dates,
      rows[0].querySelector(".rc-title-text").innerText, newest.querySelector(".rc-latest")?.innerText,
      newest.getAttribute("aria-label").includes("更新版 1から"), orphan.querySelector(".rc-title").innerText.includes("更新版 1から")];
    child.click();
    const checked = current().every(el => el.querySelector(".rc-finished")?.textContent === "完成版あり");
    document.querySelector('#recentCompletionFilter input[value="without"]').click();
    const drafts = [current().length, count.textContent, current().every(el => !el.querySelector(".rc-finished"))];
    document.querySelector('#recentCompletionFilter input[value="all"]').click();
    const preserved = active();
    newest.click();
    return [before, checked, drafts, preserved, rows.length, match, identity, features, current().length, count.textContent, first.classList.contains("rc-expanded"),
      badges, [initial, opened, closed, sync(true), remains], tree];
  })()`);
  assert.deepEqual(result, [[4, "4曲", 0], true, [2, "2曲", true], "change", 5, true, ["next", "next", "next", "_blank", "個別ページ"],
    ["更新版 3件", "original", ["07/01", "07/04 更新"], "同名の楽曲 [起点]", "最新", true, true], 6, "6曲", true,
    ["完成版あり", "完成版あり"], [true, true, true, true, true], Array(9).fill(true)],
    "root, update relationships, visible counts and per-version actions");

  await checkRecentProgressColors(cdp, sessionId);

  const downloads = await read(`(() => {
    const orphan = document.querySelector('.rc-entry[data-chart-id="no-base"]');
    orphan.querySelector(".rc-title").click();
    const state = scope => {
      const link = scope.querySelector(".rc-download");
      if (!link) return scope.querySelector(".rc-disabled")?.textContent;
      const style = getComputedStyle(link);
      const filled = style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.color === "rgb(255, 255, 255)";
      return [link.classList.contains("rc-download-finished"), filled];
    };
    const results = ["original", "next", "ancestor", "derived"].map(id => {
      const row = document.querySelector('[data-recent-version="' + id + '"]');
      if (row.closest(".rc-pane")) {
        row.closest(".rc-picker").querySelector('[aria-controls="' + row.closest(".rc-pane").id + '"]').click();
      }
      row.querySelector(".rc-more").click();
      const dialog = document.querySelector("#recentDetails[open]");
      const pair = [state(row), state(dialog)];
      dialog.querySelector(".rc-close").click();
      return pair;
    });
    orphan.querySelector(".rc-title").click();
    return results;
  })()`);
  const plain = [false, false], filled = [true, true];
  assert.deepEqual(downloads, [[plain, plain], [filled, filled], [filled, filled], ["DL不可", "DL不可"]],
    "highlight only downloadable finished versions in summaries and dialogs");

  const actionState = await read(`(() => {
    const group = document.querySelector('.rc-entry[data-chart-id="versions"]');
    const choose = id => {
      const pane = group.querySelector('.rc-pane [data-recent-version="' + id + '"]').parentElement;
      group.querySelector('[aria-controls="' + pane.id + '"]').click();
      return pane;
    };
    const controls = choose("original").querySelector(".rc-extra-actions");
    const star = controls.querySelector(".favorite-version-button");
    const icon = () => getComputedStyle(star, "::before").maskImage;
    const resting = star.getAttribute("aria-pressed") === "false" && icon().includes("star.svg");
    star.click();
    const on = star.getAttribute("aria-pressed") === "true" && icon().includes("star-fill.svg");
    star.click();
    const links = [...controls.querySelectorAll("a")];
    const sibling = choose("sibling");
    choose("original");
    const orphan = document.querySelector('.rc-entry[data-chart-id="no-base"]');
    const noStats = orphan.querySelector(".rc-supplement");
    return [resting, on, star.getAttribute("aria-pressed"), links.map(a => a.innerText.trim()), controls.querySelector(".rc-copy").innerText,
      links.every(a => a.target === "_blank") && links[0].href === "https://example.com/original",
      sibling.querySelector(".rc-note-count strong").textContent, !sibling.querySelector(".rc-words"),
      sibling.querySelector(".version-comment-latest-text").textContent,
      !noStats.querySelector(".rc-stats") && !!noStats.querySelector(".rc-discussion")];
  })()`);
  assert.deepEqual(actionState, [true, true, "false", ["原曲"], "リンクをコピー", true, "0", true, "返信だけある版", true],
    "version actions, favorite icon, zero notes, reply only and missing stats");

  const one = await read(`(() => {
    const group = document.querySelector('.rc-entry[data-chart-id="single"]');
    const btn = group.querySelector(".rc-updates");
    btn.click();
    const [original, update] = group.querySelectorAll(".rc-choice");
    const base = document.getElementById(original.getAttribute("aria-controls"));
    const latest = document.getElementById(update.getAttribute("aria-controls"));
    const select = group.querySelector(".rc-choice-select");
    const result = [base.hidden && !latest.hidden, update.querySelector(".rc-latest").innerText,
      latest.querySelector(".rc-words").innerText, latest.querySelector(".rc-note-count strong").innerText,
      latest.querySelector(".rc-append").dataset.parentVersionId, group.querySelector(".rc-bundle-count").innerText,
      !group.querySelector(".rc-bundle-download").disabled && !!latest.querySelector(".rc-download-finished"),
      select.options.length === 2 && select.value === "single-child" && select.options[1].textContent.startsWith("✓ "),
      !original.querySelector(".rc-choice-check") && !!update.querySelector(".rc-choice-check"),
      update.parentElement.parentElement === original.parentElement && !group.querySelector(".rc-original")];
    original.click();
    result.push(base.querySelector(".rc-words").innerText, base.querySelector(".rc-note-count strong").innerText,
      base.querySelector(".rc-append").dataset.parentVersionId, !!base.offsetHeight && !latest.offsetHeight,
      select.value === "single-base" && !select.options[0].textContent.startsWith("✓ "),
      update.querySelector(".rc-latest")?.innerText === "最新" && !!update.querySelector(".rc-choice-check"));
    btn.click();
    group.querySelector(".rc-title").click();
    result.push(base.hidden && select.value === "single-child" && !!latest.querySelector(".rc-words").offsetHeight);
    const disabled = document.querySelector('[data-chart-id="no-finished-download"].rc-entry');
    disabled.querySelector(".rc-title").click();
    result.push(disabled.querySelector(".rc-bundle-download").disabled,
      disabled.querySelector(".rc-bundle-status").innerText, !disabled.querySelector(".rc-download-finished"));
    const versions = [...disabled.querySelectorAll(".rc-choice .rc-edition-tag")].map(el => el.innerText);
    result.push(versions.length === 2 && versions[0] !== versions[1]
      && disabled.querySelector(".rc-pane:not([hidden]) .rc-edition-tag")?.innerText === versions[1]);
    disabled.querySelector(".rc-title").click();
    return result;
  })()`);
  assert.deepEqual(one, [true, "最新", "更新版のコメント", "4,928", "single-child", "1譜面", true, true, true, true,
    "初版のコメント", "2,096", "single-base", true, true, true, true, true, "DLできる完成版はありません。", true, true],
    "one update uses the same picker, reopens at latest, marks only the finished version and keeps append targets");

  await read('document.querySelector("#chartList .rc-entry .rc-title").click()');
  for (const width of [320, 376, 390, 460, 461, 579, 580, 704, 705, 769, 770, 979, 980, 1024, 1150, 1151, 1220, 1221, 1550]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width, height: 900, deviceScaleFactor: 1, mobile: false
    }, sessionId);
    const checks = await read(`(() => {
      const group = document.querySelector('.rc-entry[data-chart-id="versions"]');
      const box = (row, selector) => row.querySelector(selector).getBoundingClientRect();
      const first = box(group, ".rc-edition");
      const badge = box(group, ".rc-updates");
      const single = document.querySelector('.rc-entry[data-chart-id="single"]');
      const solo = document.querySelector("#chartList .rc-standalone");
      const soloButton = box(solo, ".rc-bundle-download");
      const singleButton = box(single, ".rc-bundle-download");
      const singlePick = single.querySelector(".rc-choice-select");
      const singleSwitch = id => {
        singlePick.value = id;
        singlePick.dispatchEvent(new Event("change"));
        const pane = single.querySelector(".rc-pane:not([hidden])");
        const tab = single.querySelector(".rc-choice[aria-selected=true]");
        return pane.querySelector(".recent-summary").dataset.recentVersion === id &&
          tab.getAttribute("aria-controls") === pane.id;
      };
      const switched = singleSwitch("single-base") && singleSwitch("single-child");
      const pick = group.querySelector(".rc-choice-select");
      const select = id => {
        pick.value = id;
        pick.dispatchEvent(new Event("change"));
        return group.querySelector(".rc-pane:not([hidden])");
      };
      const next = select("next");
      const noComment = !next.querySelector(".rc-discussion").offsetHeight && !next.querySelector(".rc-extra-actions a")
        && !!next.querySelector(".rc-copy") && next.querySelector(".rc-download-finished").href.endsWith("/next");
      const info = select("original");
      const [note, reply] = info.querySelectorAll(".rc-comment-line:not([hidden])");
      const stats = info.querySelector(".rc-note-count");
      const discussion = info.querySelector(".rc-discussion");
      const actions = info.querySelector(".rc-extra-actions");
      const [top, center, bottom] = [stats, discussion, actions].map(el => el.getBoundingClientRect());
      const rows = [...group.querySelectorAll(".recent-summary"), ...single.querySelectorAll(".recent-summary")]
        .filter(el => el.getClientRects().length);
      const regions = ".rc-picker,.rc-supplement,.rc-chosen,.rc-choice,.rc-comment-line,.rc-extra-actions,.rc-extra-actions > *,.rc-bundle,.rc-level";
      const fits = el => el.scrollWidth <= el.clientWidth + 1;
      const filter = document.querySelector("#recentCompletionFilter");
      const bounds = filter.getBoundingClientRect();
      const adjacent = document.querySelectorAll(".recent-chart-heading, .recent-chart-all-link, .recent-tagline, #recentIrPicker .rc-ir-toggle, #recentIrOptions");
      return [
        fits(filter) && bounds.width > 0 && [...filter.querySelectorAll("span")].every(fits) &&
          [...adjacent].every(el => {
            const rect = el.getBoundingClientRect();
            return !rect.width || bounds.bottom <= rect.top || bounds.top >= rect.bottom || bounds.right <= rect.left || bounds.left >= rect.right;
          }),
        top.bottom <= center.top && center.bottom <= bottom.top,
        note.getBoundingClientRect().bottom <= reply.getBoundingClientRect().top &&
          parseFloat(getComputedStyle(reply).borderTopWidth) > 0,
        (pick.offsetHeight > 0) === (innerWidth < 770) && (group.querySelector(".rc-choices").offsetHeight > 0) === (innerWidth >= 770),
        stats.querySelector("strong").textContent === "3,183" && pick.value === "original",
        noComment,
        [group, single, solo].every(scope => [...scope.querySelectorAll(regions + ",.rc-stats,.rc-bundle-download")].every(fits)),
        [...actions.children].every((el, i) => !i || el.getBoundingClientRect().left >= el.previousElementSibling.getBoundingClientRect().right ||
          el.getBoundingClientRect().top >= el.previousElementSibling.getBoundingClientRect().bottom),
        first.right <= badge.left && first.bottom > badge.top && first.top < badge.bottom,
        switched && (singlePick.offsetHeight > 0) === (innerWidth < 770) &&
          (single.querySelector(".rc-choices").offsetHeight > 0) === (innerWidth >= 770),
        rows.every(fits),
        rows.every(row => box(row, ".rc-ir-links").right + 4 <= box(row, ".rc-download").left),
        innerWidth < 770 || (box(single, ".rc-choice[aria-selected=true]").left > box(single, ".rc-choice").left &&
          box(single, ".rc-latest").right < box(single, ".rc-choice-check").left),
        !!single.querySelector(".rc-bundle-download").offsetHeight && single.querySelector(".rc-bundle-count").innerText === "1譜面",
        document.documentElement.scrollWidth <= innerWidth,
        !!group.querySelector(".rc-bundle-download").offsetHeight && !group.querySelector(".rc-bundle-download").disabled,
        soloButton.height > 0 && (innerWidth >= 770 || innerWidth < 580
          ? Math.abs(soloButton.left - singleButton.left) < 1 : Math.abs(soloButton.right - singleButton.right) < 1),
        innerWidth >= 770 ? soloButton.top >= box(solo, ".rc-stats").bottom && soloButton.right <= box(solo, ".rc-choice-content").left
          : innerWidth >= 580 ? box(solo, ".rc-stats").right <= soloButton.left
            : box(solo, ".rc-choice-content").bottom <= soloButton.top
      ];
    })()`);
    assert.deepEqual(checks, Array(18).fill(true), "completion filter, comments, metadata, tree and download position at " + width);
  }
  await read('document.querySelector("#chartList .rc-entry .rc-title").click()');
  await cdp.send("Emulation.clearDeviceMetricsOverride", {}, sessionId);
  console.log("css browser phase: latest update, picker, green DL, comments, favorite, links and 19 responsive widths passed");
}

async function checkCatalogRows(cdp, sessionId, staticPort) {
  const read = expression => evaluate(cdp, sessionId, expression);
  const ready = (expression, label) => waitFor(cdp, sessionId, expression, label);
  const page = `http://127.0.0.1:${staticPort}/list.html`;
  const size = width => cdp.send("Emulation.setDeviceMetricsOverride", {
    width, height: 900, deviceScaleFactor: 1, mobile: false
  }, sessionId);
  const loaded = `document.querySelector('#compactVersionList[aria-busy="false"]')`;
  const rows = "document.querySelectorAll('#compactVersionList .rc-entry')";
  await size(1366);
  await cdp.send("Page.navigate", { url: page + "?q=fixture" }, sessionId);
  await ready(`${loaded} && ${rows}.length === ${compactItems.length}`, "catalog previews");
  const first = 'document.querySelector("#compactVersionList .rc-entry")';
  const summary = await read(`(() => {
    const list = document.querySelector("#compactVersionList");
    const hits = [...${rows}];
    return [
      hits.map(row => row.querySelector(".recent-summary").dataset.recentVersion),
      hits.every(row => row.querySelector(".rc-title").getAttribute("aria-expanded") === "false" &&
        row.querySelector(".rc-inline").hidden && row.querySelectorAll(".rc-ir-links a").length === 2 &&
        new URL(row.querySelector(".rc-permalink").href).searchParams.get("versionId") === row.dataset.versionId),
      hits.filter(row => row.querySelector(".rc-finished")).map(row => row.dataset.versionId),
      hits.filter(row => row.querySelector(".rc-download-finished")).map(row => row.dataset.versionId),
      list.querySelectorAll(".rc-fallback").length,
      list.querySelectorAll(".rc-graph button").length,
      list.querySelectorAll(".rc-copy").length, document.getElementById("compactFallbackHeading").offsetHeight
    ];
  })()`);
  const finished = ["version-depth-2", "version-depth-3"];
  assert.deepEqual(summary, [compactItems.map(v => v.versionId), true, finished, finished, 1,
    compactItems.length - 1, compactItems.length, 0], "identity, IR, finished hits, graph fallback and direct links");
  await read(`${first}.querySelector(".rc-graph button").focus()`);
  await ready('document.querySelector("#chartMiniViewRangePreview[data-state=ready]")', "list measure preview");
  await read(`${first}.querySelector(".rc-graph button").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))`);
  await ready('document.querySelector("#chartMiniViewRangePreview .chart-miniview-range-label")?.innerText === "小節 2"', "catalog measure navigation");
  assert.deepEqual(await read(`(() => {
    const row = ${first};
    const url = location.href;
    row.querySelector(".rc-title").click();
    const panel = row.querySelector(".rc-inline");
    return [panel.offsetHeight > 0, row.querySelector(".rc-words").innerText.includes("Author line 1"),
      panel.querySelector(".version-comment-button").dataset.versionId,
      panel.querySelector(".favorite-version-button").dataset.versionId,
      row.querySelector(".rc-append").dataset.parentVersionId, panel.querySelector(".rc-bundle-download").innerText.trim(),
      location.href === url, row.querySelector(".rc-stats").textContent.includes("1,234")];
  })()`), [true, true, "version-active", "version-active", "version-active", "この譜面をDL", true, true]);
  await read(`${first}.querySelector(".version-comment-latest-preview").click()`);
  await ready('document.querySelector("#versionCommentDialog[open] .version-comment-item")', "comments on a search hit");
  await read('document.querySelector("#versionCommentDialog [data-version-comment-close]").click()');
  assert.deepEqual(await read(`(() => {
    const row = ${first};
    const favorite = row.querySelector(".favorite-version-button");
    const before = favorite.getAttribute("aria-pressed");
    favorite.click();
    row.querySelector(".rc-more").click();
    const menu = document.querySelector("#recentDetails[open] .favorite-version-button");
    const synced = menu.getAttribute("aria-pressed") === favorite.getAttribute("aria-pressed")
      && before !== menu.getAttribute("aria-pressed");
    menu.click();
    return [synced, before === favorite.getAttribute("aria-pressed")];
  })()`), [true, true], "the row and the freshly opened menu agree after either toggles a favorite");
  assert.equal(await read(`document.querySelector("#recentDetails[open] .version-management-button")?.dataset.versionId`), "version-active");
  await read('document.querySelector("#recentDetails .version-management-button").click()');
  await ready(`document.querySelector("#versionManagementDialog[open]") &&
    document.getElementById("versionManagementState").innerText.includes("管理者確認") &&
    document.getElementById("versionManagementDownload").innerText === "利用可能"`, "management from list menu");
  await read('document.querySelector("[data-version-management-close]").click(); document.querySelector("#recentDetails").close()');
  // Intercept only the generated local save link. The page still validates the
  // version, downloads the mock bytes and checks their size and digest.
  await read(`(() => {
    const hit = document.querySelector('.rc-entry[data-version-id="version-depth-2"]');
    hit.querySelector(".rc-title").click();
    hit.addEventListener("click", event => {
      if (!event.target.matches("a[download]")) return;
      event.preventDefault();
      window.savedHit = [event.target.download, event.target.href];
    });
    hit.querySelector(".rc-bundle-download").click();
  })()`);
  await ready("window.savedHit?.length === 2", "direct catalog download");
  assert.deepEqual(await read(`(async () => [window.savedHit[0], await (await fetch(window.savedHit[1])).text()])()`),
    ["catalog.bms", catalogScore.toString()]);
  const restored = await read(`(() => {
    const el = document.querySelector("#recentIrPicker select");
    const was = el.value;
    el.value = was === "mocha" ? "rian" : "mocha";
    el.dispatchEvent(new Event("change"));
    const destination = new URL(${first}.querySelector(".rc-ir-links a").href).hostname;
    el.value = was;
    el.dispatchEvent(new Event("change"));
    return [destination, el.value === was];
  })()`);
  assert.match(restored[0], /^(mocha-repository\.info|rianir\.link)$/u);
  assert.equal(restored[1], true);
  for (const theme of themes) {
    await setTheme(cdp, sessionId, theme);
    for (const width of [320, 390, 579, 580, 760, 820, 821, 979, 980, 1024, 1366, 1920]) {
      await size(width);
      const layout = await read(`(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (document.getElementById("compactFilterGroups").hidden) document.getElementById("compactToggleFilters").click();
        document.getElementById("compactDateDetails").open = true;
        const header = document.getElementById("recentColumns");
        const hits = [...${rows}];
        const visible = [...document.querySelectorAll(".rc-entry,.rc-switch,.rc-switch label span,.rc-picker,.rc-extra-actions,.recent-summary,.rc-actions,.rc-permalink")]
          .filter(e => e.offsetHeight > 0);
        const clipped = visible.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => [e.className, e.scrollWidth, e.clientWidth]);
        const first = hits[0].querySelector(".recent-summary");
        const aligned = !header.offsetHeight || [...header.children].every((heading, index) => {
          const cell = first.children[index].getBoundingClientRect();
          const box = heading.getBoundingClientRect();
          return Math.abs(box.left - cell.left) <= 2 && Math.abs(box.width - cell.width) <= 2;
        });
        return [document.documentElement.scrollWidth <= innerWidth, clipped, aligned, header.childElementCount,
          Boolean(header.offsetHeight) === (innerWidth >= 980),
          hits.every(row => row.querySelector(".rc-title").offsetHeight > 0 && row.querySelector(".rc-permalink").offsetHeight > 0),
          hits[0].querySelector(".rc-picker").offsetHeight > 0,
          getComputedStyle(document.querySelector(".rc-switch input:checked + span")).borderBottomColor !== "rgba(0, 0, 0, 0)"];
      })()`);
      assert.deepEqual(layout, [true, [], true, 7, true, true, true, true], `catalog ${theme} ${width}`);
    }
  }
  await setTheme(cdp, sessionId, "default");
  await read(`document.querySelector('input[name="compactStatusGroup"][value="finished"]').click()`);
  await ready(`${loaded} && !document.getElementById("compactFinishedSubtypes").hidden`, "finished subtypes");
  const catalogDate = () => read(`(() => {
    const entry = ${first}.querySelector(".rc-date");
    const time = entry.querySelector("time");
    const relative = entry.querySelector(".compact-relative-time-badge");
    return [time.dateTime, time.title, relative.title, relative.textContent];
  })()`);
  const posted = "投稿日　2026/07/25 10:00";
  assert.deepEqual(await catalogDate(), ["2026-07-25T01:00:00.000Z", posted, posted, "3時間前"]);
  await read(`document.querySelector('input[name="compactSort"][value="updated"]').click()`);
  await ready(`${loaded} && document.getElementById("compactDateHeading").textContent === "曲の更新日"`, "updated sort");
  const updated = "曲の更新日　2026/07/25 11:00";
  assert.deepEqual(await catalogDate(), ["2026-07-25T02:00:00.000Z", updated, updated, "2時間前"]);
  await read(`${first}.querySelector(".rc-title").click(); const fav = ${first}.querySelector(".favorite-version-button"); if (fav.getAttribute("aria-pressed") !== "true") fav.click();`);
  await read(`document.getElementById("compactFavoriteOnly").click()`);
  await ready(`${loaded} && location.search.includes("favorites=1") && ${rows}.length && ${first}.querySelector(".favorite-version-button").getAttribute("aria-pressed") === "true"`, "favorite query preview");
  await read(`${first}.querySelector(".rc-permalink").click()`);
  await ready('document.querySelector("#selectedChartCardSlot .is-detail-target")?.dataset.recentVersion === "version-active"', "catalog to selected version");
  const back = await read('document.getElementById("selectedChartBackLink").href');
  for (const token of ["q=fixture", "status=finished", "sort=updated", "favorites=1"]) assert.ok(back.includes(token), token);
  await read('document.getElementById("selectedChartBackLink").click()');
  await ready(`${loaded} && ${rows}.length && document.getElementById("compactFavoriteOnly").checked`, "return to filtered hits");
  await cdp.send("Emulation.clearDeviceMetricsOverride", {}, sessionId);
  console.log("css browser phase: shared search rows, 36 width/theme pairs, measure navigation, IR, dialogs and filtered favorites return passed");
}

async function checkUnifiedDetail(cdp, sessionId, staticPort) {
  const read = expression => evaluate(cdp, sessionId, expression);
  const ready = (expression, label) => waitFor(cdp, sessionId, expression, label);
  const path = `http://127.0.0.1:${staticPort}/index.html`;
  const row = id => `#selectedChartCardSlot .rc-pane [data-recent-version="${id}"]`;
  const current = "#selectedChartCardSlot .recent-summary[aria-current=true]";
  const permalink = id => path + "?chartId=versions&versionId=" + id + "#list";
  const link = permalink("next").replace("#list", "&q=private-search&favorites=1#list");
  await cdp.send("Page.navigate", { url: link }, sessionId);
  await ready(`document.querySelector('${current}')?.dataset.recentVersion === "next" &&
    document.activeElement === document.querySelector('${current}') &&
    document.querySelector("#chartList .recent-summary")`, "unified nested version focus");
  const selected = await read(`(() => {
    const slot = document.querySelector("#selectedChartCardSlot");
    const target = slot.querySelector("[aria-current=true]");
    const visible = s => [...slot.querySelectorAll(s)].filter(el => el.getClientRects().length);
    return [visible(".recent-summary").length, visible(".version-row").length, visible(".rc-selected").length,
      visible(".recent-summary.is-detail-target").length,
      visible('.rc-title[aria-expanded="true"]').map(el => el.closest(".recent-summary").dataset.recentVersion),
      visible(".rc-ir-links a").length, visible(".rc-copy").length, visible(".rc-extra-actions a[href*='versionId=']").length,
      target.querySelector(".rc-graph button").dataset.versionId,
      target.querySelector(".rc-append").dataset.parentVersionId, target.querySelector(".rc-download").href.endsWith("/next"),
      document.querySelectorAll('#chartList [data-chart-id="versions"]').length];
  })()`);
  assert.deepEqual(selected, [2, 0, 1, 1, ["original"], 4, 1, 0, "next", "next", true, 0]);
  // The clipboard spy is confined to this fixture page. Never touch the user's clipboard.
  const copies = await read(`(async () => {
    const captured = [];
    const clipboard = { writeText: async url => { captured.push(url); } };
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: clipboard });
    const root = document.querySelector("#selectedChartCardSlot");
    const choose = id => {
      const pane = root.querySelector('.rc-pane [data-recent-version="' + id + '"]').closest(".rc-pane");
      document.getElementById(pane.getAttribute("aria-labelledby")).click();
      return pane.querySelector(".rc-copy");
    };
    const click = async button => { button.click(); await Promise.resolve(); };
    const position = [location.href, scrollY];
    const initial = choose("original");
    await click(initial);
    const firstLabel = initial.innerText.trim();
    const selected = choose("next");
    await click(selected);
    const success = [firstLabel, selected.innerText.trim(), location.href === position[0], scrollY === position[1]];
    clipboard.writeText = async () => { throw new DOMException("Denied for test", "NotAllowedError"); };
    await click(selected);
    const dialog = document.querySelector("#recentDetails[open]");
    const input = dialog.querySelector("input[readonly]");
    const manual = [input.value, input === document.activeElement, input.selectionStart, input.selectionEnd === input.value.length];
    dialog.close();
    const target = root.querySelector(".is-detail-target");
    target.querySelector(".rc-more").click();
    const full = dialog.querySelector('.rc-detail-links a[href*="versionId="]');
    const more = [full.href, full.target, full.textContent.trim(), dialog.querySelector(".version-management-button")?.dataset.versionId];
    await window.loadCharts({ selectedChartId: "versions" });
    more.push(dialog.open);
    dialog.close();
    delete navigator.clipboard;
    return {captured, success, manual, more};
  })()`);
  assert.deepEqual(copies, {
    captured: [permalink("original"), permalink("next")],
    success: ["コピーしました", "コピーしました", true, true],
    manual: [permalink("next"), true, 0, true],
    more: [permalink("next"), "_blank", "個別ページ", "next", true]
  });
  console.log("css browser phase: unified nested focus, clean links, denied clipboard and menu during refresh passed");
  const controls = await read(`(() => {
    const slot = document.getElementById("selectedChartCardSlot");
    const select = slot.querySelector(".rc-choice-select");
    const title = slot.querySelector(".rc-title");
    const target = () => slot.querySelector(".recent-summary[aria-current=true]");
    const state = () => [target().dataset.recentVersion, select.value, new URL(location.href).searchParams.get("versionId"),
      slot.querySelector(".rc-choice[aria-selected=true]").getAttribute("aria-controls") === target().parentElement.id];
    const favorite = target().closest(".rc-pane").querySelector(".favorite-version-button");
    favorite.click();
    const active = favorite.getAttribute("aria-pressed");
    favorite.click();
    const entries = [active, favorite.getAttribute("aria-pressed"), favorite.dataset.versionId];
    const tab = slot.querySelector('.rc-pane [data-recent-version="change"]').parentElement.getAttribute("aria-labelledby");
    document.getElementById(tab).click();
    entries.push(state());
    title.click();
    entries.push(!target().getClientRects().length);
    title.click();
    entries.push(target().offsetHeight > 0, state());
    for (const version of ["next", "change"]) {
      select.value = version;
      select.dispatchEvent(new Event("change"));
      entries.push(state());
    }
    return entries;
  })()`);
  const states = id => [id, id, id, true];
  assert.deepEqual(controls, ["true", "false", "next", states("change"), true, true, states("change"), states("next"), states("change")]);
  for (const theme of themes) {
    await setTheme(cdp, sessionId, theme);
    for (const width of [320, 390, 769, 770, 980, 1221, 1550]) {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
      if (theme === "dark") {
        const picker = "#selectedChartCardSlot .rc-picker ";
        const selected = await captureBrowserStyle(cdp, sessionId, picker + (width < 770 ? ".rc-choice-select" : ".rc-choice[aria-selected=true]"));
        const download = await captureBrowserStyle(cdp, sessionId, picker + ".rc-bundle-download");
        assert.ok(selected.contrastRatio >= 4.5 && download.contrastRatio >= 4.5, "selected version and DL labels at " + width);
        assert.ok(colorContrastRatio(download.visibleBackgroundColor, download.surroundingBackgroundColor) >= 4.5, "visible detail DL at " + width);
      }
      const layout = await read(`(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const slot = document.querySelector("#selectedChartCardSlot");
        const current = slot.querySelector(".recent-summary.is-detail-target");
        const header = slot.querySelector(".recent-columns");
        const picker = slot.querySelector(".rc-picker");
        const tab = picker.querySelector(".rc-choice[aria-selected=true]");
        const select = picker.querySelector(".rc-choice-select");
        const visible = selector => [...slot.querySelectorAll(selector)].filter(el => el.getClientRects().length);
        const copy = current.closest(".rc-pane").querySelector(".rc-copy");
        const other = document.querySelector("#chartList .recent-summary");
        const controls = visible(".rc-extra-actions button, .rc-extra-actions a");
        const overflowing = visible(".recent-summary,.rc-choice-area,.rc-chosen-heading,.rc-stats,.rc-supplement,.rc-extra-actions,.rc-copy,.rc-title,.rc-selected")
          .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className);
        return [document.documentElement.scrollWidth <= document.documentElement.clientWidth, overflowing,
          header.offsetHeight > 0 === (innerWidth >= 980), visible(".recent-columns").length === Number(innerWidth >= 980),
          visible(".rc-selected").length, visible(".rc-graph").length, copy.offsetHeight > 0,
          controls.every(el => el.scrollHeight <= el.clientHeight + 1),
          parseFloat(getComputedStyle(picker).borderTopWidth) >= 1,
          Boolean(select.offsetHeight) !== Boolean(tab.offsetHeight),
          tab.getAttribute("aria-controls") === current.parentElement.id && select.value === current.dataset.recentVersion,
          getComputedStyle(other).color === getComputedStyle(current).color,
          visible(".rc-pane").length === 1 && visible(".rc-bundle-download").length === 1,
          visible(".rc-chosen").every(row => row.dataset.recentVersion === "change" && row.querySelector(".rc-append").dataset.parentVersionId === "change")];
      })()`);
      assert.deepEqual(layout, [true, [], true, true, 1, 2, true, true, true, true, true, true, true, true],
        `selected layout ${theme} ${width}`);
    }
  }
  await cdp.send("Emulation.clearDeviceMetricsOverride", {}, sessionId);
  await setTheme(cdp, sessionId, "default");
  const append = `${row("change")} .rc-append`;
  await read(`document.querySelector('${append}').click()`);
  await ready('document.querySelector(".submit-panel.is-append-mode") && location.hash === "#post"', "append from selected group");
  await read('document.querySelector("#cancelAppendButton").click()');
  await ready(`location.hash === "#list" && document.activeElement === document.querySelector('${append}')`, "return to visible child append");
  const refocus = async id => {
    await ready(`document.activeElement === document.querySelector('${row(id)}') &&
      document.querySelectorAll('${current}').length === 1 &&
      document.activeElement.matches('.is-detail-target[aria-current=true]') &&
      document.activeElement.closest('.rc-pane:not([hidden])') &&
      document.querySelector('#selectedChartCardSlot .rc-title[aria-expanded=true]')`, "selected " + id);
  };
  await read('window.BmsChartDetail.showCreatedVersion({ chartId:"versions", versionId:"original" })');
  await refocus("original");
  await read('window.BmsChartDetail.refreshAfterManagement({ chartId:"versions" })');
  await refocus("original");
  await cdp.send("Page.navigate", { url: path + "?chartId=versions&versionId=change&appendVersionId=change#list" }, sessionId);
  await ready('document.querySelector(".submit-panel.is-append-mode") && location.hash === "#post" && document.querySelector("#chartList .rc-entry")',
    "linked append from search");
  await read('document.querySelector("#cancelAppendButton").click()');
  await ready(`location.hash === "#list" && !location.search.includes("appendVersionId") &&
    document.activeElement === document.querySelector('${append}') && document.activeElement.offsetHeight > 0 &&
    document.activeElement.closest('.recent-summary') === document.querySelector('${current}') &&
    document.querySelector('#selectedChartCardSlot .rc-title').getAttribute("aria-expanded") === "true"`, "linked append returns to selected version's visible button");
  // A short viewport should start with a self-contained version title. When
  // there is room for the family, the heading and the song appear once.
  for (const [width, height, id, withHeading] of [[390, 844, "next", false], [1520, 960, "change", true], [1200, 390, "next", false]]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
    await cdp.send("Page.navigate", { url: permalink(id) }, sessionId);
    await refocus(id);
    await ready(`(() => {
      const target = document.querySelector('${current}');
      const header = document.querySelector(".site-header").getBoundingClientRect().bottom;
      const anchor = ${withHeading} ? document.querySelector("#selectedChartSection") : target.closest(".rc-picker");
      const gap = anchor.getBoundingClientRect().top - header;
      const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
      return gap >= -1 && (gap <= 28 || atEnd) && target.getBoundingClientRect().bottom <= innerHeight;
    })()`, "visible linked version " + width);
    const title = await read(`(() => {
      const target = document.querySelector('${current}');
      return [target.querySelector(".rc-chosen-name").innerText.includes("同名の楽曲"),
        parseFloat(getComputedStyle(target.closest(".rc-picker")).borderTopWidth) >= 1,
        document.documentElement.scrollWidth <= document.documentElement.clientWidth];
    })()`);
    assert.deepEqual(title, [!withHeading, true, true], "shared song title and separator " + width);
  }
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 720, deviceScaleFactor: 1, mobile: false }, sessionId);
  await cdp.send("Page.navigate", { url: permalink("deleted") }, sessionId);
  await ready(`(() => {
    const selected = document.querySelector('${current}');
    const notice = selected?.querySelector('.rc-selection-notice');
    const box = notice?.getBoundingClientRect();
    return notice?.innerText.includes('削除されたため') && box.height > 0 &&
      box.top >= document.querySelector('.site-header').getBoundingClientRect().bottom && box.bottom < innerHeight;
  })()`, "visible replacement notice on a shared deleted version");
  assert.deepEqual(await read(`(() => {
    const selected = document.querySelector('${current}');
    const status = document.getElementById(selected.getAttribute("aria-describedby"));
    const notice = selected.querySelector('.rc-selection-notice');
    const result = [selected.dataset.recentVersion, location.href, status.textContent === notice.innerText,
      status.offsetHeight <= 1, document.documentElement.scrollWidth <= document.documentElement.clientWidth];
    const trigger = document.querySelector('#selectedChartCardSlot .rc-title');
    trigger.click();
    result.push(status.offsetHeight > 1 && notice.offsetHeight === 0);
    trigger.click();
    result.push(status.offsetHeight <= 1 && notice.offsetHeight > 0);
    return result;
  })()`), ["next", permalink("next"), true, true, true, true, true]);
  await cdp.send("Emulation.clearDeviceMetricsOverride", {}, sessionId);
  console.log("css browser phase: selected layout 21 conditions, append return, selection refresh, 3 direct link viewports and deleted link notice passed");
}

async function checkRecentBatches(cdp, sessionId, staticPort, requests, homeCharts) {
  const read = expression => evaluate(cdp, sessionId, expression);
  const waitCount = (loaded, count) => waitFor(cdp, sessionId, `
    document.querySelectorAll("#chartList > .rc-entry").length === ${loaded}
    && document.getElementById("recentCount").textContent === "${count}曲"
    && document.getElementById("chartListPagination").getAttribute("aria-busy") === "false"
  `, "loaded " + loaded + " groups, showing " + count);
  const inspect = async (loaded, visible, mode = "all") => {
    await waitCount(loaded, visible);
    const actual = await read(`(() => {
      const groups = [...document.querySelectorAll("#chartList > .rc-entry")];
      const more = document.getElementById("loadMoreChartsButton");
      const active = document.querySelector("#recentCompletionFilter input:checked").value;
      const matches = groups.every((g, i) => {
        const finished = i % 2 === 0;
        return !!g.querySelector(".rc-finished") === finished &&
          (g.offsetHeight > 0) === (active === "all" || (active === "with") === finished);
      });
      return [active, matches, groups.every((g, i) => g.dataset.chartId === "batch-" + i),
        groups.filter(group => group.offsetHeight > 0).length,
        more.textContent, more.disabled, groups[0].querySelector(".rc-title").getAttribute("aria-expanded")];
    })()`);
    assert.deepEqual(actual, [mode, true, true, visible, loaded < 65 ? "さらに30件読み込む" : "すべて表示しました",
      loaded === 65, loaded > 30 ? "true" : "false"], "page order, count and disclosure preservation");
  };
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${staticPort}/` }, sessionId);
  await inspect(30, 30);
  await read('document.querySelector("#chartList .rc-title").click()');
  // A second click during an in-flight request must not duplicate the batch.
  const more = 'document.getElementById("loadMoreChartsButton").click()';
  await read(more + ";" + more);
  await inspect(60, 60);
  await read(more);
  await inspect(65, 65);
  assert.deepEqual(requests, [[1, 30], [2, 30], [3, 30]]);
  await read("window.loadCharts().then(() => true)");
  await inspect(30, 30);
  const choose = mode => read(`document.querySelector('#recentCompletionFilter input[value="${mode}"]').click()`);
  await read('document.querySelector("#chartList .rc-title").click()');
  // 15 matches on page 1 must fetch page 2, then stop at 30 matches.
  await choose("with");
  await inspect(60, 30, "with");
  await choose("without");
  await inspect(60, 30, "without");
  await choose("all");
  await inspect(60, 60);
  assert.deepEqual(requests.slice(3), [[1, 30], [2, 30]]);
  await read("window.loadCharts().then(() => true)");
  await inspect(30, 30);
  await read('document.querySelector("#chartList .rc-title").click()');
  await choose("without");
  await inspect(60, 30, "without");
  await read(more);
  await inspect(65, 32, "without");
  await choose("with");
  await inspect(65, 33, "with");
  await choose("all");
  await inspect(65, 65);
  assert.deepEqual(requests.slice(5), [[1, 30], [2, 30], [3, 30]]);
  console.log("css browser phase: 30 + 30 + 5 unique groups, duplicate click, both completion filters and open state passed");

  // A rare completion is on page 5. Stop after 3 automatic pages and allow manual continuation.
  const start = requests.length;
  const sample = homeCharts[1];
  homeCharts.splice(0, homeCharts.length, ...Array.from({ length: 121 }, (_, i) => {
    const id = "rare-" + i;
    const root = createVersion(id + "-base", {
      parentVersionId: null, branchPath: "root", progressMap: null, progress: i === 120 ? 100 : 42
    });
    return { song: { ...sample.song, id: "song-" + id }, chart: { id, name: id }, versions: [root] };
  }));
  await read("window.loadCharts().then(() => true)");
  await waitCount(30, 30);
  const left = () => read('document.getElementById("recentCompletionFilter").getBoundingClientRect().left');
  const initialLeft = await left();
  await choose("with");
  await waitCount(120, 0);
  assert.match(await read('document.getElementById("recentCompletionNotice").innerText'), /完成版あり.*続きを読み込む/);
  assert.deepEqual(requests.slice(start), [[1, 30], [2, 30], [3, 30], [4, 30]]);
  await read(more);
  await waitCount(121, 1);
  assert.equal(await left(), initialLeft, "filter remains in place with a single match");
  assert.equal(await read('document.querySelector("#chartList > .rc-entry:not(.rc-filtered-out)").dataset.chartId'), "rare-120");
  await choose("all");
  await waitCount(121, 121);
  assert.equal(await left(), initialLeft, "filter remains in place with a three-digit total");
  // Switching during the first fetch must apply the latest choice and stop once it has enough matches.
  await read("window.loadCharts().then(() => true)");
  await waitCount(30, 30);
  await read(`for (const mode of ["with", "without"]) document.querySelector('#recentCompletionFilter input[value="' + mode + '"]').click()`);
  await waitCount(60, 60);
  assert.deepEqual(requests.slice(start + 4), [[5, 30], [1, 30], [2, 30]]);
  assert.equal(await read('document.querySelector("#recentCompletionFilter input:checked").value'), "without");
  console.log("css browser phase: automatic paging limit, manual continuation, stable position and rapid completion filter change passed");
}

async function checkRecentHome(cdp, sessionId, staticPort) {
  const read = expression => evaluate(cdp, sessionId, expression);
  const ready = (expression, label) => waitFor(cdp, sessionId, expression, label);
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${staticPort}/index.html` }, sessionId);
  await ready('document.querySelectorAll("#chartList > .rc-entry:nth-child(-n+2) .recent-summary .rc-graph button").length === 2', "recent graphs");
  const disclosure = await read(`(() => {
    const title = document.querySelector(".rc-title");
    const list = document.getElementById(title.getAttribute("aria-controls"));
    const url = location.href;
    const y = scrollY;
    const closed = () => !list.getClientRects().length && title.getAttribute("aria-expanded") === "false";
    const startsClosed = closed() && title.innerText.includes("詳細");
    title.click();
    const inline = title.getAttribute("aria-expanded") === "true"
      && list.getBoundingClientRect().height > 0
      && list.getBoundingClientRect().top >= title.getBoundingClientRect().bottom
      && location.href === url && scrollY === y;
    title.click();
    return [startsClosed, inline, closed(), location.href === url, scrollY === y];
  })()`);
  assert.deepEqual(disclosure, [true, true, true, true, true], "recent title must toggle its own details in place");
  await read('document.querySelector(".rc-graph button").focus()');
  await ready('document.querySelector("#chartMiniViewRangePreview[data-state=ready]")', "recent mini-view");
  const measureLabel = 'document.querySelector("#chartMiniViewRangePreview .chart-miniview-range-label").innerText';
  assert.equal(await read(measureLabel), "小節 1", "a block ending at the next bar line excludes that measure");
  await read('document.querySelector(".rc-graph button").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))');
  await ready('document.querySelector("#chartMiniViewRangePreview[data-state=ready]")', "next measure");
  assert.equal(await read(measureLabel), "小節 2", "the next block starts exactly on the bar line");
  await read('document.querySelector(".rc-graph button").dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }))');
  await ready('document.querySelector("#chartMiniViewRangePreview[data-state=ready]")', "first measure");
  const ranges = await read(`(() => {
    const graph = document.querySelector(".rc-graph button");
    const panel = document.querySelector("#chartMiniViewRangePreview");
    const first = !panel.hidden && panel.querySelector("canvas").clientWidth > 0
      && panel.innerText.includes("1ノーツ") && panel.innerText.includes("作成済み");
    graph.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    const last = graph.dataset.selectedBlock === "3" && panel.innerText.includes("未着手");
    graph.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const dismissed = panel.hidden;
    document.querySelectorAll(".rc-graph button")[1].focus();
    const summary = panel.dataset.state === "summary" && !panel.hidden && !panel.querySelector("canvas").clientWidth
      && panel.innerText.includes("1ノーツ");
    document.querySelector("#postQuickFile").focus();
    return [first, last, dismissed, summary, panel.hidden];
  })()`);
  assert.deepEqual(ranges, [true, true, true, true, true], "graph preview, keyboard, summary and focus dismissal");
  await checkHomeUpdates(cdp, sessionId);
  const quickStart = await read(`(() => {
    const quick = document.querySelector("#postQuickFile");
    const input = document.querySelector("#chartFile");
    let clicks = 0;
    input.addEventListener("click", event => { event.preventDefault(); clicks++; }, { once: true });
    quick.click();
    return [quick.clientWidth > 0, clicks, document.querySelector("#postFormBody").hidden, !input.files.length];
  })()`);
  assert.deepEqual(quickStart, [true, 1, true, true], "cancel must leave an empty launcher");
  const rejected = await read(`(() => {
    const input = document.querySelector("#chartFile");
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(2 * 1024 * 1024 + 1)], "too-large.bms"));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    const control = document.querySelector("#chartFileDropControl");
    const state = [!input.files.length, control.dataset.state, control.innerText.includes("2MB"),
      document.activeElement.id, !document.querySelector("#postFormBody").hidden];
    document.querySelector("#postFormToggle").click();
    return state;
  })()`);
  assert.deepEqual(rejected, [true, "error", true, "chartFileDropZone", true], "rejected file must allow immediate retry");
  await ready('document.querySelector("#postQuickFile").clientWidth > 0', "empty launcher after rejection");
  for (const method of ["picker", "drop"]) {
    await read(`(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(progressFormFixture)}], "quick.bms", { type: "text/plain" }));
      if ("${method}" === "drop") {
        document.querySelector(".post-form-launcher").dispatchEvent(new DragEvent("drop", {
          bubbles: true, cancelable: true, dataTransfer: transfer
        }));
      } else {
        const input = document.querySelector("#chartFile");
        input.files = transfer.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    })()`);
    await ready(`document.querySelector("#chartFileDropControl").dataset.state === "ready"
      && !document.querySelector("#postFormBody").hidden && !document.querySelector(".progress-section").hidden`,
      "recent post " + method);
    const draft = await read(`(() => {
      const toggle = document.querySelector("#postFormToggle");
      const body = document.querySelector("#postFormBody");
      const input = document.querySelector("#chartFile");
      const file = input.files[0];
      toggle.click();
      const paused = body.hidden && !document.querySelector("#postQuickFile").clientWidth
        && document.querySelector("#postFormDraftSummary").innerText.includes("quick.bms");
      toggle.click();
      const retained = !body.hidden && input.files[0] === file;
      document.querySelector("#chartForm").reset();
      window.BmsPostFormUi.markClean();
      window.BmsPostFormUi.close();
      return [paused, retained];
    })()`);
    assert.deepEqual(draft, [true, true], method + " draft must resume the same file");
    await ready('!window.BmsPostFormUi.isDirty() && document.querySelector("#postQuickFile").clientWidth > 0', "launcher reset");
  }
}

async function capturePostFormPointerUi(cdp, sessionId) {
  await setTheme(cdp, sessionId, "default");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1366,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  }, sessionId);
  await evaluate(cdp, sessionId, `(() => {
    document.querySelector('[data-copy-key="home-action-post"]')?.click();
    const input = document.querySelector("#chartFile");
    const transfer = new DataTransfer();
    transfer.items.add(new File([${JSON.stringify(progressFormFixture)}], "progress-tooltip-regression.bms", { type: "text/plain" }));
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  })()`);
  await waitFor(cdp, sessionId, `document.querySelector(".submit-panel")?.classList.contains("is-form-open")
    && !document.querySelector(".progress-section")?.hidden
    && document.querySelectorAll("#progressMapBlocks .progress-map-block").length > 0`, "post form progress fixture");
  await new Promise((resolve) => setTimeout(resolve, 260));

  const matrix = [];
  for (const theme of themes) {
    await setTheme(cdp, sessionId, theme);
    for (const width of widths) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false
      }, sessionId);
      await evaluate(cdp, sessionId, `document.querySelector("#progressMapBlocks")?.scrollIntoView({ block: "center" })`);
      await new Promise((resolve) => setTimeout(resolve, 60));
      const entry = await evaluate(cdp, sessionId, `(() => {
        const blocks = [...document.querySelectorAll("#progressMapBlocks .progress-map-block")];
        const block = blocks[Math.floor(blocks.length / 2)];
        const blockRect = block.getBoundingClientRect();
        const pointer = {
          x: blockRect.left + (blockRect.width / 2),
          y: blockRect.top + (blockRect.height / 2)
        };
        block.dispatchEvent(new PointerEvent("pointermove", {
          bubbles: true,
          clientX: pointer.x,
          clientY: pointer.y,
          pointerId: 71,
          pointerType: "mouse"
        }));
        const tooltip = document.querySelector("#progressMapTooltip");
        const tooltipRect = tooltip.getBoundingClientRect();
        const progressSection = document.querySelector(".progress-section");
        const sectionStyle = getComputedStyle(progressSection);
        const row = document.querySelector("#incompleteStateControl");
        const radio = document.querySelector("#submissionStateIncomplete");
        const rowRect = row.getBoundingClientRect();
        const radioRect = radio.getBoundingClientRect();
        return {
          pointer,
          tooltipHidden: tooltip.hidden,
          tooltipText: tooltip.textContent,
          tooltipOffset: {
            x: tooltipRect.left - pointer.x,
            y: tooltipRect.top - pointer.y
          },
          tooltipWithinViewport: tooltipRect.left >= 0 && tooltipRect.right <= innerWidth
            && tooltipRect.top >= 0 && tooltipRect.bottom <= innerHeight,
          sectionTransform: sectionStyle.transform,
          sectionAnimationFillMode: sectionStyle.animationFillMode,
          radioInset: radioRect.left - rowRect.left,
          contentInsets: [...row.querySelectorAll(".post-state-description, .post-state-badge")]
            .map(child => child.getBoundingClientRect().left - rowRect.left),
          horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      })()`);
      assert.equal(entry.tooltipHidden, false, `${theme} ${width}px tooltip must be visible`);
      assert.match(entry.tooltipText, /小節 \d+/u);
      assert.match(entry.tooltipText, /ノーツ \d+/u);
      assert.ok(entry.tooltipOffset.x >= 8 && entry.tooltipOffset.x <= 20, `${theme} ${width}px tooltip x offset ${entry.tooltipOffset.x}`);
      assert.ok(entry.tooltipOffset.y >= 8 && entry.tooltipOffset.y <= 20, `${theme} ${width}px tooltip y offset ${entry.tooltipOffset.y}`);
      assert.equal(entry.tooltipWithinViewport, true, `${theme} ${width}px tooltip escaped viewport`);
      assert.equal(entry.sectionTransform, "none", `${theme} ${width}px progress section retained a transform`);
      assert.equal(entry.sectionAnimationFillMode, "none", `${theme} ${width}px reveal animation retained its final frame`);
      assert.ok(entry.radioInset >= 12 && entry.radioInset <= 13, `${theme} ${width}px radio inset ${entry.radioInset}`);
      assert.equal(entry.contentInsets.length, 2);
      for (const inset of entry.contentInsets) {
        assert.ok(inset >= 12 && (width > 760 || inset <= 13), `${theme} ${width}px status inset ${inset}`);
      }
      assert.equal(entry.horizontalOverflow, false, `${theme} ${width}px post form overflowed horizontally`);
      matrix.push({ theme, width, ...entry });
    }
  }
  await evaluate(cdp, sessionId, `document.querySelectorAll("#progressMapBlocks .progress-map-block:not(.is-current-painted)").forEach(block => block.click())`);
  await waitFor(cdp, sessionId, 'document.querySelector("#progress").value === "100" && document.querySelector("#chartFileDropControl").dataset.state === "ready"', "paint whole initial chart");
  await evaluate(cdp, sessionId, 'document.querySelector("#submitButton").click()');
  const correction = 'document.querySelector("button[data-post-error-target=progressMap]")';
  await waitFor(cdp, sessionId, `${correction}?.textContent.includes("進捗マップ") && !document.querySelector("button[data-post-error-target=completion]")`, "initial 100% error points at editable map");
  await evaluate(cdp, sessionId, `${correction}.click()`);
  await waitFor(cdp, sessionId, 'document.activeElement.matches("#progressMapBlocks .progress-map-block:not(:disabled)")', "map receives focus");
  await evaluate(cdp, sessionId, 'document.activeElement.click()');
  await waitFor(cdp, sessionId, `Number(document.querySelector("#progress").value) < 100 && !${correction}
    && document.querySelector("#progressMap").getAttribute("aria-invalid") !== "true"`, "initial error cleared after correction");
  await evaluate(cdp, sessionId, `(() => {
    document.querySelector("#chartForm")?.reset();
    window.BmsPostFormUi?.markClean?.();
    window.BmsPostFormUi?.close?.();
  })()`);
  await waitFor(cdp, sessionId, `window.BmsPostFormUi?.isDirty?.() === false`, "post form fixture cleanup");
  return { matrix };
}

async function captureAppendDropFileRevealRegression(cdp, sessionId) {
  await setTheme(cdp, sessionId, "default");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1366,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  }, sessionId);
  await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(detailControlSelectors.appendAvailable)})?.click()`);
  await waitFor(cdp, sessionId, `document.querySelector(".submit-panel")?.classList.contains("is-append-mode")
    && !document.querySelector("#postFormBody")?.hidden`, "append form open before file drop");
  await evaluate(cdp, sessionId, `(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([${JSON.stringify(appendCompletionFixture)}], "append-drop-regression.bms", { type: "text/plain" }));
    document.querySelector("#chartFileDropZone")?.dispatchEvent(new DragEvent("drop", {
      bubbles: true,
      cancelable: true,
      dataTransfer: transfer
    }));
  })()`);
  await waitFor(cdp, sessionId, `document.querySelector("#chartFile")?.files?.length === 1`, "append drop file assignment");
  await waitFor(cdp, sessionId, `window.BmsAppendPolicy?.snapshot?.().hasValidAppendFile === true`, "append drop analysis readiness");
  const result = await evaluate(cdp, sessionId, `(() => {
    const deferred = [...document.querySelectorAll("[data-post-requires-file]")];
    return {
      appendMode: document.querySelector(".submit-panel")?.classList.contains("is-append-mode"),
      fileCount: document.querySelector("#chartFile")?.files?.length || 0,
      deferredCount: deferred.length,
      visibleDeferredCount: deferred.filter((section) => !section.hidden).length,
      diffVisible: !document.querySelector(".diff-info-section")?.hidden,
      progressVisible: !document.querySelector(".progress-section")?.hidden,
      formHasFileClass: document.querySelector("#chartForm")?.classList.contains("has-selected-chart-file"),
      stateControls: {
        incompleteChecked: document.querySelector("#submissionStateIncomplete")?.checked,
        incompleteDisabled: document.querySelector("#submissionStateIncomplete")?.disabled,
        completedChecked: document.querySelector("#submissionStateCompleted")?.checked,
        completedDisabled: document.querySelector("#submissionStateCompleted")?.disabled,
        rejectedDisabled: document.querySelector("#submissionStateRejected")?.disabled,
        completionButtonCount: document.querySelectorAll("#completeProgressButton").length
      },
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  })()`);
  assert.equal(result.appendMode, true);
  assert.equal(result.fileCount, 1);
  assert.equal(result.deferredCount, 5);
  assert.equal(result.visibleDeferredCount, result.deferredCount, "append drop must reveal every file-dependent section");
  assert.equal(result.diffVisible, true, "append drop must reveal diff information");
  assert.equal(result.progressVisible, true, "append drop must reveal progress controls");
  assert.equal(result.formHasFileClass, true);
  assert.deepEqual(result.stateControls, {
    incompleteChecked: true,
    incompleteDisabled: false,
    completedChecked: false,
    completedDisabled: false,
    rejectedDisabled: true,
    completionButtonCount: 0
  });
  assert.equal(result.horizontalOverflow, false);

  // A user reaches the editor after the file-dependent sections have appeared.
  // Check the actual hit target after layout, including after the first edit.
  await waitFor(cdp, sessionId, `!document.querySelector(".submit-panel").getAnimations({ subtree: true })
    .some((animation) => animation.playState === "running" && animation.effect.getTiming().iterations !== Infinity)`, "append form settled");
  for (const index of [0, 2]) {
    // Opening the form also scrolls the document, outside getAnimations().
    // Let the browser commit the new scroll position before measuring a click.
    await evaluate(cdp, sessionId, `document.querySelectorAll("#progressMapBlocks .progress-map-block")[${index}]
      .scrollIntoView({ block: "center", behavior: "instant" })`);
    await waitFor(cdp, sessionId, `(async () => {
      const block = document.querySelectorAll("#progressMapBlocks .progress-map-block")[${index}];
      const top = block.getBoundingClientRect().top;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return block.isConnected && top === block.getBoundingClientRect().top;
    })()`, `append block ${index + 1} stationary`);
    const point = await evaluate(cdp, sessionId, `(() => {
      const block = document.querySelectorAll("#progressMapBlocks .progress-map-block")[${index}];
      const rect = block.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const target = document.elementFromPoint(x, y);
      return { x, y, hit: target === block, target: target?.className, disabled: block.disabled };
    })()`);
    assert.ok(point.hit && !point.disabled, `append block ${index + 1} available: ${JSON.stringify(point)}`);
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 }, sessionId);
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 }, sessionId);
    assert.equal(await evaluate(cdp, sessionId, `document.querySelectorAll("#progressMapBlocks .progress-map-block")[${index}].classList.contains("is-current-painted")`), true, `append block ${index + 1} was painted`);
  }
  await waitFor(cdp, sessionId, `document.querySelector("#progress")?.value === "75"`, "append manual layer paint");
  const checkReviewProgress = (value) => waitFor(cdp, sessionId, `[...document.querySelectorAll("#postReviewSummary .post-review-row")].some(row =>
    row.querySelector("dt")?.textContent === "進捗"
    && row.querySelector(".post-review-value")?.textContent === "${value}%")`, `append review reflects ${value}%`);
  await checkReviewProgress(75);
  // Block 0 may have finished painting before the newly painted block 2 starts its transition.
  const waitForPaint = (index, state) => waitFor(cdp, sessionId, `(() => {
    const block = document.querySelectorAll("#progressMapBlocks .progress-map-block")[${index}];
    return block?.classList.contains("${state}") && getComputedStyle(block, "::after").backgroundColor === "rgb(227, 157, 60)";
  })()`, `append ${state} transition on block ${index}`);
  await waitForPaint(2, "is-current-painted");
  const manual = await evaluate(cdp, sessionId, `(() => {
    const blocks = [...document.querySelectorAll("#progressMapBlocks .progress-map-block")];
    return {
      progress: document.querySelector("#progress")?.value,
      parent: blocks.map((block, index) => block.classList.contains("is-parent-painted") ? index : null).filter(Number.isInteger),
      current: blocks.map((block, index) => block.classList.contains("is-current-painted") ? index : null).filter(Number.isInteger),
      completion: blocks.map((block, index) => block.classList.contains("is-completion-painted") ? index : null).filter(Number.isInteger),
      rootCurrentColor: getComputedStyle(document.documentElement).getPropertyValue("--progress-fill-current").trim(),
      currentColor: getComputedStyle(blocks[2], "::after").backgroundColor
    };
  })()`);
  assert.deepEqual(manual, {
    progress: "75",
    parent: [0, 1],
    current: [0, 2],
    completion: [],
    rootCurrentColor: "#E39D3C",
    currentColor: "rgb(227, 157, 60)"
  });

  await evaluate(cdp, sessionId, `document.querySelector("#submissionStateCompleted")?.click()`);
  await waitFor(cdp, sessionId, `document.querySelector("#progress")?.value === "100"
    && window.BmsAppendPolicy?.snapshot?.().isCompleted === true`, "append completion radio auto fill");
  await checkReviewProgress(100);
  await waitForPaint(3, "is-completion-painted");
  const completed = await evaluate(cdp, sessionId, `(() => {
    const blocks = [...document.querySelectorAll("#progressMapBlocks .progress-map-block")];
    return {
      incompleteChecked: document.querySelector("#submissionStateIncomplete")?.checked,
      completedChecked: document.querySelector("#submissionStateCompleted")?.checked,
      progress: document.querySelector("#progress")?.value,
      blockCount: blocks.length,
      paintedCount: blocks.filter((block) => block.getAttribute("aria-pressed") === "true").length,
      lockedCount: blocks.filter((block) => block.disabled).length,
      completionLocked: document.querySelector("#progressMap")?.classList.contains("is-completion-locked"),
      parent: blocks.map((block, index) => block.classList.contains("is-parent-painted") ? index : null).filter(Number.isInteger),
      current: blocks.map((block, index) => block.classList.contains("is-current-painted") ? index : null).filter(Number.isInteger),
      completion: blocks.map((block, index) => block.classList.contains("is-completion-painted") ? index : null).filter(Number.isInteger),
      completionColor: getComputedStyle(blocks[3], "::after").backgroundColor,
      preview: window.BmsProgressImage?.buildProgressMapFromVisibleEditor?.(),
      priorities: {
        manual: window.BmsProgressLayerColors?.getLayerPaintPriority?.({ kind: "followup" }),
        parent: window.BmsProgressLayerColors?.getLayerPaintPriority?.({ kind: "initial" }),
        completion: window.BmsProgressLayerColors?.getLayerPaintPriority?.({ kind: "completion_fill" })
      }
    };
  })()`);
  assert.equal(completed.incompleteChecked, false);
  assert.equal(completed.completedChecked, true);
  assert.equal(completed.progress, "100");
  assert.ok(completed.blockCount > 0);
  assert.equal(completed.paintedCount, completed.blockCount, "completed radio must fill every progress block");
  assert.equal(completed.lockedCount, completed.blockCount, "completed radio must lock manual painting");
  assert.equal(completed.completionLocked, true);
  assert.deepEqual(completed.parent, [0, 1]);
  assert.deepEqual(completed.current, [0, 2]);
  assert.deepEqual(completed.completion, [3]);
  assert.equal(completed.completionColor, "rgb(227, 157, 60)");
  assert.deepEqual(completed.preview.layers.map((layer) => ({ kind: layer.kind, ranges: layer.ranges })), [
    { kind: "parent_preview", ranges: [[0, 1]] },
    { kind: "followup", ranges: [[0, 0], [2, 2]] },
    { kind: "completion_fill", ranges: [[3, 3]] }
  ]);
  assert.deepEqual(completed.priorities, { manual: 3, parent: 2, completion: 1 });
  assert.equal(completed.preview.layers.at(-2).color, "#E39D3C");
  assert.equal(completed.preview.layers.at(-1).color, "#E39D3C");

  await evaluate(cdp, sessionId, `document.querySelector("#submissionStateIncomplete")?.click()`);
  await waitFor(cdp, sessionId, `document.querySelector("#progress")?.value === "75"
    && window.BmsAppendPolicy?.snapshot?.().isCompleted === false`, "append incomplete radio restore");
  const restored = await evaluate(cdp, sessionId, `(() => {
    const blocks = [...document.querySelectorAll("#progressMapBlocks .progress-map-block")];
    return {
      incompleteChecked: document.querySelector("#submissionStateIncomplete")?.checked,
      completedChecked: document.querySelector("#submissionStateCompleted")?.checked,
      progress: document.querySelector("#progress")?.value,
      paintedCount: blocks.filter((block) => block.getAttribute("aria-pressed") === "true").length,
      lockedCount: blocks.filter((block) => block.disabled).length,
      parent: blocks.map((block, index) => block.classList.contains("is-parent-painted") ? index : null).filter(Number.isInteger),
      current: blocks.map((block, index) => block.classList.contains("is-current-painted") ? index : null).filter(Number.isInteger),
      completion: blocks.map((block, index) => block.classList.contains("is-completion-painted") ? index : null).filter(Number.isInteger)
    };
  })()`);
  assert.deepEqual(restored, {
    incompleteChecked: true,
    completedChecked: false,
    progress: "75",
    paintedCount: 3,
    lockedCount: 0,
    parent: [0, 1],
    current: [0, 2],
    completion: []
  });

  await checkReviewProgress(75);
  const finalBlockPoint = await evaluate(cdp, sessionId, `(() => {
    const block = [...document.querySelectorAll("#progressMapBlocks .progress-map-block")][3];
    const rect = block.getBoundingClientRect();
    return { x: rect.left + (rect.width / 2), y: rect.top + (rect.height / 2) };
  })()`);
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: finalBlockPoint.x, y: finalBlockPoint.y, button: "left", clickCount: 1 }, sessionId);
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: finalBlockPoint.x, y: finalBlockPoint.y, button: "left", clickCount: 1 }, sessionId);
  await waitFor(cdp, sessionId, `document.querySelector("#progress")?.value === "100"
    && document.querySelector("#submissionStateCompleted")?.checked === true
    && window.BmsAppendPolicy?.snapshot?.().isCompleted === true`, "manual 100 percent auto completion");
  await checkReviewProgress(100);
  const rejectedDrop = await evaluate(cdp, sessionId, `(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["invalid"], "unsupported.txt", { type: "text/plain" }));
    const originalWarn = console.warn;
    const warnings = [];
    try {
      console.warn = (message, detail) => warnings.push([message, detail?.code]);
      document.querySelector("#chartFileDropZone").dispatchEvent(new DragEvent("drop", {
        bubbles: true, cancelable: true, dataTransfer: transfer
      }));
    } finally {
      console.warn = originalWarn;
    }
    return { warnings, rejected: window.BmsPostFileUi.hasRejectedDrop(), name: document.querySelector("#chartFile").files[0]?.name };
  })()`);
  assert.deepEqual(rejectedDrop, {
    warnings: [["[post-file-drop] rejected", "INVALID_FILE_TYPE"]],
    rejected: true,
    name: "append-drop-regression.bms"
  });
  const cancel = await evaluate(cdp, sessionId, `(() => {
    const confirm = window.confirm;
    const requests = [];
    try {
      window.confirm = (prompt) => { requests.push(prompt); return requests.length > 1; };
      document.querySelector("#postFormToggle").click();
      const retained = document.querySelector("#chartFile").files.length === 1
        && document.querySelector("#progress").value === "100"
        && document.querySelector(".submit-panel").classList.contains("is-append-mode");
      document.querySelector("#cancelAppendButton").click();
      return { requests, retained, returned: document.activeElement.matches(".append-version-button") };
    } finally {
      window.confirm = confirm;
    }
  })()`);
  assert.equal(cancel.requests.length, 2);
  assert.ok(cancel.requests.every((message) => message.includes("破棄")));
  assert.ok(cancel.retained && cancel.returned, "append cancel must preserve changes on decline and return to the source on accept");
  await waitFor(cdp, sessionId, `!document.querySelector(".submit-panel")?.classList.contains("is-append-mode")
    && !document.querySelector("#chartFile")?.files?.length`, "append drop fixture cleanup");
  assert.equal(await evaluate(cdp, sessionId, `window.BmsPostFileUi.hasRejectedDrop()`), false);
  return { ...result, manual, completed, restored };
}

async function captureVersionCommentInteractions(cdp, sessionId) {
  await setTheme(cdp, sessionId, "default");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  }, sessionId);
  const sourceSelector = '.version-row[data-version-id="version-active"] .version-comment-button';
  const expectedAuthorComment = versions[0].comment;
  const initial = await evaluate(cdp, sessionId, `(() => {
    const source = document.querySelector(${JSON.stringify(sourceSelector)});
    const authorText = document.querySelector('.version-row[data-version-id="version-active"] .author-comment-preview-text');
    const fullButton = document.querySelector('.version-row[data-version-id="version-active"] .author-comment-full-button');
    return {
      count: source?.querySelector(".version-comment-count")?.textContent,
      authorText: authorText?.textContent,
      authorClipped: authorText ? authorText.scrollHeight > authorText.clientHeight + 1 : false,
      fullButtonVisible: Boolean(fullButton && !fullButton.hidden),
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  })()`);
  assert.equal(initial.count, "2");
  assert.equal(initial.authorText, expectedAuthorComment);
  assert.equal(initial.authorClipped, true);
  assert.equal(initial.fullButtonVisible, true);
  assert.equal(initial.horizontalOverflow, false);

  await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(sourceSelector)}).click()`);
  await waitFor(cdp, sessionId, `document.querySelector("#versionCommentDialog")?.open
    && document.querySelectorAll("#versionCommentDialog .version-comment-item").length === 2`, "version comment dialog");
  const opened = await evaluate(cdp, sessionId, `(() => {
    const dialog = document.querySelector("#versionCommentDialog");
    const rect = dialog.getBoundingClientRect();
    return {
      role: dialog.getAttribute("role"),
      ariaLabelledby: dialog.getAttribute("aria-labelledby"),
      activeClass: document.activeElement?.className || "",
      bodyLocked: document.body.classList.contains("version-comment-dialog-open"),
      authorText: dialog.querySelector("[data-comment-author-body]").textContent,
      total: dialog.querySelector("[data-comment-total]").textContent,
      itemBodies: [...dialog.querySelectorAll(".version-comment-item-body")].map((item) => item.textContent),
      withinViewport: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  })()`);
  assert.equal(opened.role, "dialog");
  assert.equal(opened.ariaLabelledby, "versionCommentDialogTitle");
  assert.match(opened.activeClass, /version-comment-dialog-close/);
  assert.equal(opened.bodyLocked, true);
  assert.equal(opened.authorText, expectedAuthorComment);
  assert.equal(opened.total, "2");
  assert.deepEqual(opened.itemBodies, ["First public comment", "Existing latest public comment"]);
  assert.equal(opened.withinViewport, true);
  assert.equal(opened.horizontalOverflow, false);

  const focusTrap = await evaluate(cdp, sessionId, `(() => {
    const close = document.querySelector("#versionCommentDialog [data-version-comment-close]");
    close.focus();
    close.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
    return document.activeElement?.tagName || "";
  })()`);
  assert.equal(focusTrap, "TEXTAREA");

  const inputLimits = await evaluate(cdp, sessionId, `(() => {
    const textarea = document.querySelector("#versionCommentBody");
    const submit = document.querySelector("#versionCommentDialog [data-comment-submit]");
    textarea.value = "   \\n\\t";
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    const whitespaceDisabled = submit.disabled;
    textarea.value = "x".repeat(501);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    return {
      whitespaceDisabled,
      codePoints: Array.from(textarea.value).length,
      counter: document.querySelector("#versionCommentDialog [data-comment-counter]").textContent,
      submitEnabledAtLimit: !submit.disabled
    };
  })()`);
  assert.equal(inputLimits.whitespaceDisabled, true);
  assert.equal(inputLimits.codePoints, 500);
  assert.equal(inputLimits.counter, "500 / 500");
  assert.equal(inputLimits.submitEnabledAtLimit, true);

  const submitStart = await evaluate(cdp, sessionId, `(() => {
    const textarea = document.querySelector("#versionCommentBody");
    const submit = document.querySelector("#versionCommentDialog [data-comment-submit]");
    textarea.value = "Fresh public comment\\nsecond line";
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    const disabledBeforeClick = submit.disabled;
    submit.click();
    submit.click();
    return {
      disabledBeforeClick,
      disabledAfterClick: submit.disabled,
      counter: document.querySelector("#versionCommentDialog [data-comment-counter]").textContent
    };
  })()`);
  assert.equal(submitStart.disabledBeforeClick, false);
  assert.equal(submitStart.disabledAfterClick, true);
  assert.equal(submitStart.counter, "32 / 500");
  await waitFor(cdp, sessionId, `Number(document.querySelector("#versionCommentDialog [data-comment-total]")?.textContent) >= 3
    && document.querySelectorAll("#versionCommentDialog .version-comment-item").length >= 3
    && document.querySelector("#versionCommentBody")?.value === ""`, "version comment post");
  assert.equal(commentFixture.postRequests, 1);
  const afterPost = await evaluate(cdp, sessionId, `(() => ({
    dialogCount: document.querySelector("#versionCommentDialog [data-comment-total]").textContent,
    actionCount: document.querySelector(${JSON.stringify(sourceSelector)}).querySelector(".version-comment-count").textContent,
    latest: document.querySelector('.version-row[data-version-id="version-active"] .version-comment-latest-text').textContent,
    itemBodies: [...document.querySelectorAll("#versionCommentDialog .version-comment-item-body")].map((item) => item.textContent)
  }))()`);
  assert.equal(afterPost.dialogCount, "3");
  assert.equal(afterPost.actionCount, "3");
  assert.equal(afterPost.latest, "Fresh public comment\nsecond line");
  assert.equal(afterPost.itemBodies.at(-1), "Fresh public comment\nsecond line");

  await evaluate(cdp, sessionId, `document.querySelector("#versionCommentDialog [data-version-comment-close]").click()`);
  await waitFor(cdp, sessionId, `!document.querySelector("#versionCommentDialog")?.open`, "comment dialog close");
  const closeFocusReturned = await evaluate(cdp, sessionId, `document.activeElement === document.querySelector(${JSON.stringify(sourceSelector)})`);
  assert.equal(closeFocusReturned, true);

  await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(sourceSelector)}).click()`);
  await waitFor(cdp, sessionId, `document.querySelector("#versionCommentDialog")?.open`, "comment dialog reopen for Escape");
  await cdp.send("Input.dispatchKeyEvent", {
    type: "rawKeyDown",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
    nativeVirtualKeyCode: 27
  }, sessionId);
  await cdp.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "Escape",
    code: "Escape",
    windowsVirtualKeyCode: 27,
    nativeVirtualKeyCode: 27
  }, sessionId);
  await waitFor(cdp, sessionId, `!document.querySelector("#versionCommentDialog")?.open`, "comment dialog Escape");

  await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(sourceSelector)}).click()`);
  await waitFor(cdp, sessionId, `document.querySelector("#versionCommentDialog")?.open`, "comment dialog reopen for backdrop");
  await evaluate(cdp, sessionId, `document.querySelector("#versionCommentDialog")
    .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))`);
  await waitFor(cdp, sessionId, `!document.querySelector("#versionCommentDialog")?.open`, "comment dialog backdrop");

  const inPlaceResult = await evaluate(cdp, sessionId, `window.BmsChartDetail.refreshAfterManagement({
    chartId: "chart-audit",
    outcome: "updated"
  })`);
  assert.equal(inPlaceResult, true);
  await waitFor(cdp, sessionId, `document.querySelector(${JSON.stringify(sourceSelector)})?.querySelector(".version-comment-count")?.textContent === "3"`, "in-place comment rerender");
  const inPlaceCount = await evaluate(cdp, sessionId, `document.querySelector(${JSON.stringify(sourceSelector)}).querySelector(".version-comment-count").textContent`);

  const previousTimeOrigin = await evaluate(cdp, sessionId, "performance.timeOrigin");
  await cdp.send("Page.reload", { ignoreCache: true }, sessionId);
  await waitFor(cdp, sessionId, `performance.timeOrigin !== ${JSON.stringify(previousTimeOrigin)}`, "comment page reload navigation");
  await waitFor(cdp, sessionId, `document.querySelector(${JSON.stringify(sourceSelector)})?.querySelector(".version-comment-count")?.textContent === "3"
    && document.querySelector('.version-row[data-version-id="version-active"] .author-comment-preview-text')`, "reloaded comment summary");
  const reloadState = await evaluate(cdp, sessionId, `(() => ({
    count: document.querySelector(${JSON.stringify(sourceSelector)}).querySelector(".version-comment-count").textContent,
    authorText: document.querySelector('.version-row[data-version-id="version-active"] .author-comment-preview-text').textContent,
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
  }))()`);
  assert.equal(inPlaceCount, "3");
  assert.equal(reloadState.count, "3");
  assert.equal(reloadState.authorText, expectedAuthorComment);
  assert.equal(reloadState.horizontalOverflow, false);

  return { initial, opened, inputLimits, afterPost, closeFocusReturned, inPlaceCount, reloadState };
}

async function captureDetailRerenderRegression(cdp, sessionId) {
  await setTheme(cdp, sessionId, "dark");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  }, sessionId);
  await evaluate(cdp, sessionId, `window.__cssDetailRenderedCount = 0;
    document.querySelector("#selectedChartSection").addEventListener("chart-detail:rendered", () => {
      window.__cssDetailRenderedCount += 1;
    });`);
  const before = await evaluate(cdp, sessionId, `({
    selection: window.BmsChartDetail.getSelection(),
    cardCount: document.querySelectorAll("#selectedChartCardSlot > .chart-group").length,
    versionCount: document.querySelectorAll("#selectedChartCardSlot .version-row").length,
    activeLayout: (() => {
      const row = document.querySelector('.version-row[data-version-id="version-active"]');
      const actions = row?.querySelector('.version-actions');
      return {
        rowColumns: row ? getComputedStyle(row).gridTemplateColumns : "",
        actionAreas: actions ? getComputedStyle(actions).gridTemplateAreas : "",
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    })()
  })`);
  const appendResult = await evaluate(cdp, sessionId, `window.BmsChartDetail.showCreatedVersion({
    chartId: "chart-audit",
    versionId: "version-tombstoned",
    message: "投稿しました。"
  })`);
  const afterAppend = await evaluate(cdp, sessionId, `({
    selection: window.BmsChartDetail.getSelection(),
    url: location.href,
    cardCount: document.querySelectorAll("#selectedChartCardSlot > .chart-group").length,
    versionCount: document.querySelectorAll("#selectedChartCardSlot .version-row").length,
    targetCount: document.querySelectorAll("#selectedChartCardSlot .is-detail-target").length,
    statusText: document.querySelector("#selectedChartStatus").textContent,
    statusSuccess: document.querySelector("#selectedChartStatus").classList.contains("is-success"),
    renderedCount: window.__cssDetailRenderedCount,
    activeLayout: (() => {
      const row = document.querySelector('.version-row[data-version-id="version-active"]');
      const actions = row?.querySelector('.version-actions');
      return {
        rowColumns: row ? getComputedStyle(row).gridTemplateColumns : "",
        actionAreas: actions ? getComputedStyle(actions).gridTemplateAreas : "",
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    })()
  })`);
  const managementResult = await evaluate(cdp, sessionId, `window.BmsChartDetail.refreshAfterManagement({
    chartId: "chart-audit",
    outcome: "updated"
  })`);
  const afterManagement = await evaluate(cdp, sessionId, `({
    selection: window.BmsChartDetail.getSelection(),
    url: location.href,
    cardCount: document.querySelectorAll("#selectedChartCardSlot > .chart-group").length,
    versionCount: document.querySelectorAll("#selectedChartCardSlot .version-row").length,
    targetCount: document.querySelectorAll("#selectedChartCardSlot .is-detail-target").length,
    renderedCount: window.__cssDetailRenderedCount,
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    activeLayout: (() => {
      const row = document.querySelector('.version-row[data-version-id="version-active"]');
      const actions = row?.querySelector('.version-actions');
      return {
        rowColumns: row ? getComputedStyle(row).gridTemplateColumns : "",
        actionAreas: actions ? getComputedStyle(actions).gridTemplateAreas : "",
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    })()
  })`);
  return { before, appendResult, afterAppend, managementResult, afterManagement };
}

async function captureControlInteractions(cdp, sessionId) {
  const interactions = {};
  for (const [name, selector] of Object.entries(detailControlSelectors)) {
    const programmatic = await evaluate(cdp, sessionId, `(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element) return null;
      const wasDisabled = element.matches(":disabled");
      let clickEvents = 0;
      const listener = () => { clickEvents += 1; };
      if (wasDisabled) element.addEventListener("click", listener);
      element.focus({ preventScroll: true });
      const activeAfterFocus = document.activeElement === element;
      if (wasDisabled) element.click();
      if (wasDisabled) element.removeEventListener("click", listener);
      element.blur();
      return { activeAfterFocus, clickEvents, inlineClickHandler: typeof element.onclick === "function" };
    })()`);
    interactions[name] = {
      programmatic,
      hover: await captureForcedPseudoStyle(cdp, sessionId, selector, "hover"),
      focusVisible: await captureForcedPseudoStyle(cdp, sessionId, selector, "focus-visible"),
      active: await captureForcedPseudoStyle(cdp, sessionId, selector, "active")
    };
  }
  return interactions;
}

function captureExpression(pageKind) {
  return `(async () => {
    const round = (value) => Number(Number(value || 0).toFixed(3));
    const colorChannels = (value) => {
      const channels = String(value || "").match(/[\\d.]+/g)?.map(Number) || [];
      if (channels.length < 3) return null;
      return channels.slice(0, 3);
    };
    const luminance = (channels) => {
      const linear = channels.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
    };
    const contrast = (first, second) => {
      const firstChannels = colorChannels(first);
      const secondChannels = colorChannels(second);
      if (!firstChannels || !secondChannels) return null;
      const firstLuminance = luminance(firstChannels);
      const secondLuminance = luminance(secondChannels);
      return round((Math.max(firstLuminance, secondLuminance) + 0.05)
        / (Math.min(firstLuminance, secondLuminance) + 0.05));
    };
    const effectiveBackground = (element) => {
      let current = element;
      while (current) {
        const value = getComputedStyle(current).backgroundColor;
        const channels = String(value || "").match(/[\\d.]+/g)?.map(Number) || [];
        if (channels.length >= 3 && (channels.length < 4 || channels[3] > 0)) return value;
        current = current.parentElement;
      }
      return "rgb(255, 255, 255)";
    };
    const rectValue = (rect) => ({
      left: round(rect.left),
      right: round(rect.right),
      top: round(rect.top),
      bottom: round(rect.bottom),
      width: round(rect.width),
      height: round(rect.height)
    });
    const clipAgainst = (rect, containerRect) => ({
      left: round(Math.max(0, containerRect.left - rect.left)),
      right: round(Math.max(0, rect.right - containerRect.right)),
      top: round(Math.max(0, containerRect.top - rect.top)),
      bottom: round(Math.max(0, rect.bottom - containerRect.bottom))
    });
    const describe = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const parentRect = element.parentElement?.getBoundingClientRect?.() || rect;
      const surroundingBackgroundColor = effectiveBackground(element.parentElement);
      return {
        tagName: element.tagName,
        className: String(element.className || ""),
        dataVersionId: element.closest(".version-row")?.dataset.versionId || "",
        text: String(element.textContent || "").trim(),
        type: element.getAttribute("type"),
        disabled: element.matches(":disabled"),
        ariaDisabled: element.getAttribute("aria-disabled"),
        ariaDescribedBy: element.getAttribute("aria-describedby"),
        inlineClickHandler: typeof element.onclick === "function",
        display: style.display,
        flex: style.flex,
        flexBasis: style.flexBasis,
        flexWrap: style.flexWrap,
        width: style.width,
        minWidth: style.minWidth,
        maxWidth: style.maxWidth,
        height: style.height,
        position: style.position,
        overflow: style.overflow,
        overflowX: style.overflowX,
        overflowY: style.overflowY,
        whiteSpace: style.whiteSpace,
        gap: style.gap,
        gridTemplateColumns: style.gridTemplateColumns,
        backgroundColor: style.backgroundColor,
        color: style.color,
        borderColor: style.borderColor,
        borderStyle: style.borderStyle,
        borderWidth: style.borderWidth,
        opacity: style.opacity,
        cursor: style.cursor,
        boxShadow: style.boxShadow,
        outline: style.outline,
        pointerEvents: style.pointerEvents,
        surroundingBackgroundColor,
        contrastRatio: contrast(style.color, style.backgroundColor),
        borderContrastRatio: contrast(style.borderColor, surroundingBackgroundColor),
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
        rect: rectValue(rect),
        parentRect: { width: round(parentRect.width), height: round(parentRect.height) },
        parentClip: clipAgainst(rect, parentRect),
        viewportClip: {
          left: round(Math.max(0, -rect.left)),
          right: round(Math.max(0, rect.right - document.documentElement.clientWidth))
        }
      };
    };
    const inspect = (selector) => [...document.querySelectorAll(selector)].map(describe);
    const selectors = ${pageKind === "detail" ? JSON.stringify({
      versionRows: ".version-row",
      actions: ".version-actions",
      originLinks: ".version-origin-link",
      downloads: ".version-download-control",
      appendControls: ".append-version-button, .append-policy-disabled-button, .append-disabled-intermediate",
      managementControls: ".version-management-button",
      lifecycle: ".withdrawal-pending-badge, .withdrawal-processing-badge, .withdrawal-tombstone-badge",
      stateBadgeGroups: ".version-state-badges",
      titleLines: ".version-title-line",
      labelStacks: ".version-label-stack",
      treeCells: ".version-tree-cell",
      favorites: ".favorite-version-button",
      thumbnailCells: ".thumbnail-cell",
      thumbnails: ".thumbnail-cell .progress-thumbnail",
      graphs: ".progress-thumbnail-graph",
      imageWraps: ".progress-thumbnail-image-wrap"
    }) : JSON.stringify({
      compactRows: ".compact-version-row",
      compactLinks: ".compact-links",
      compactComments: ".compact-comment",
      commentPreviews: ".compact-comment .author-comment-preview",
      latestCommentPreviews: ".compact-comment .version-comment-latest-preview:not([hidden])",
      originLinks: ".compact-origin-link",
      downloads: ".compact-download-link, .compact-download-disabled"
    })};
    const elements = Object.fromEntries(Object.entries(selectors).map(([name, selector]) => [name, inspect(selector)]));
    const densityRows = [...document.querySelectorAll(${JSON.stringify(pageKind)} === "detail" ? ".version-row" : ".compact-version-row")]
      .map((row, index) => {
        const rowRect = row.getBoundingClientRect();
        const actions = row.querySelector(${JSON.stringify(pageKind)} === "detail" ? ".version-actions" : ".compact-actions-cell");
        const comment = row.querySelector(${JSON.stringify(pageKind)} === "detail" ? ".comment-cell .meta-value" : ".compact-comment");
        const commentColumn = row.querySelector(${JSON.stringify(pageKind)} === "detail" ? ".comment-cell" : ".compact-comment");
        const authorText = comment?.querySelector(".author-comment-preview-text") || null;
        const authorLabel = comment?.querySelector(".author-comment-preview-label") || null;
        const latestText = comment?.querySelector(".version-comment-latest-text") || null;
        const latestLabel = comment?.querySelector(".version-comment-latest-label") || null;
        const fullLink = comment?.querySelector(".author-comment-full-button:not([hidden])") || null;
        const actionControls = actions
          ? [...actions.querySelectorAll(":scope > a, :scope > button, :scope > .version-download-control, :scope > .compact-link-control")]
            .filter((control) => {
              const style = getComputedStyle(control);
              return !control.hidden && style.display !== "none" && control.getClientRects().length > 0;
            })
          : [];
        const actionRects = actionControls.map((control) => control.getBoundingClientRect());
        const actionStyles = actionControls.map((control) => getComputedStyle(control));
        const actionLineCount = new Set(actionRects.map((rect) => Math.round(rect.top))).size;
        const management = actions?.querySelector(".version-management-button") || null;
        const managementRect = management?.getBoundingClientRect?.() || null;
        const progressPill = row.querySelector(".progress-pill");
        const progressStyle = progressPill ? getComputedStyle(progressPill) : null;
        const commentText = String(comment?.textContent || "").trim();
        const names = [...row.querySelectorAll(".version-chart-name, .compact-song-title, .compact-version-detail-value, .compact-author > span:last-child")];
        const nameCells = [...row.querySelectorAll(".version-tree-cell, .compact-sheet-cell, .compact-meta-cell")];
        const labels = [...row.querySelectorAll(":is(.difficulty-cell, .author-cell, .progress-cell) .meta-label")];
        return {
          index,
          versionId: row.dataset.versionId || "",
          exceptionalState: row.matches(".is-withdrawal-pending, .is-withdrawal-processing, .is-withdrawal-tombstone, .is-intermediate-history"),
          height: round(rowRect.height),
          inlineLabels: labels.filter((label) => label.getClientRects().length > 0).length,
          nameCellHeight: Math.max(0, ...nameCells.map((cell) => cell.getBoundingClientRect().height)),
          clippedName: names.some((name) => name.getClientRects().length && (
            name.scrollWidth > name.clientWidth + 1 || name.scrollHeight > name.clientHeight + 1
            || name.getBoundingClientRect().right > rowRect.right + 1
          )),
          hasComment: Boolean(comment && !comment.hidden && getComputedStyle(comment).display !== "none" && commentText),
          commentHidden: !comment || comment.hidden || getComputedStyle(comment).display === "none",
          commentHeight: round(comment?.getBoundingClientRect?.().height || 0),
          commentTextLength: commentText.length,
          commentColumnWidth: round(commentColumn?.getBoundingClientRect?.().width || 0),
          actionsWidth: round(actions?.getBoundingClientRect?.().width || 0),
          progressText: String(progressPill?.textContent || "").trim(),
          progressCompletedTone: Boolean(progressPill?.classList.contains("is-completed")),
          progressBackgroundColor: progressStyle?.backgroundColor || "",
          authorPreviewLines: authorText
            ? round(authorText.getBoundingClientRect().height
              / Number.parseFloat(getComputedStyle(authorText).lineHeight))
            : 0,
          authorFontSize: authorText ? Number.parseFloat(getComputedStyle(authorText).fontSize) : 0,
          authorLineHeightRatio: authorText
            ? round(Number.parseFloat(getComputedStyle(authorText).lineHeight) / Number.parseFloat(getComputedStyle(authorText).fontSize))
            : 0,
          authorLabelVisible: Boolean(authorLabel && authorLabel.getBoundingClientRect().width > 1 && authorLabel.getBoundingClientRect().height > 1),
          authorLabelVisuallyHidden: Boolean(authorLabel?.classList.contains("visually-hidden")),
          latestPreviewLines: latestText
            ? round(latestText.getBoundingClientRect().height
              / Number.parseFloat(getComputedStyle(latestText).lineHeight))
            : 0,
          latestFontSize: latestText ? Number.parseFloat(getComputedStyle(latestText).fontSize) : 0,
          latestLabelVisible: Boolean(latestLabel && latestLabel.getBoundingClientRect().width > 1 && latestLabel.getBoundingClientRect().height > 1),
          latestLabelVisuallyHidden: Boolean(latestLabel?.classList.contains("visually-hidden")),
          fullLinkPosition: fullLink ? getComputedStyle(fullLink).position : "",
          fullLinkFontSize: fullLink ? Number.parseFloat(getComputedStyle(fullLink).fontSize) : 0,
          actionControlCount: actionControls.length,
        actionsVisible: Boolean(actions?.getClientRects().length),
        overlappingActions: actionRects.some((a, i) => actionRects.slice(i + 1).some((b) =>
          Math.min(a.right, b.right) > Math.max(a.left, b.left) + 0.25
          && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 0.25)),
          actionControls: actionControls.map((control, controlIndex) => ({
            text: String(control.textContent || "").trim(),
            ariaLabel: control.getAttribute("aria-label") || "",
            height: round(actionRects[controlIndex].height),
            width: round(actionRects[controlIndex].width),
            fontSize: Number.parseFloat(actionStyles[controlIndex].fontSize),
            borderRadius: Number.parseFloat(actionStyles[controlIndex].borderRadius)
          })),
          actionLineCount,
          actionGridColumns: actions ? getComputedStyle(actions).gridTemplateColumns : "",
          actionGridAreas: actions ? getComputedStyle(actions).gridTemplateAreas : "",
          actionsContained: actionRects.every((rect) => (
            rect.left >= rowRect.left - 1
            && rect.right <= rowRect.right + 1
            && rect.top >= rowRect.top - 1
            && rect.bottom <= rowRect.bottom + 1
          )),
          managementContained: !managementRect || (
            managementRect.left >= rowRect.left - 1
            && managementRect.right <= rowRect.right + 1
          )
        };
      });
    const controls = ${pageKind === "detail"
      ? `Object.fromEntries(Object.entries(${JSON.stringify(detailControlSelectors)}).map(([name, selector]) => [name, describe(document.querySelector(selector))]))`
      : "{}"};
    const lifecycleGeometry = [];
    if (${JSON.stringify(pageKind)} === "detail") {
      const badgeSelector = ".withdrawal-pending-badge, .withdrawal-processing-badge, .withdrawal-tombstone-badge";
      const containerSelectors = [
        ".version-state-badges",
        ".version-title-line",
        ".version-label-stack",
        ".version-tree-cell",
        ".version-row"
      ];
      for (const badge of document.querySelectorAll(badgeSelector)) {
        const initialRect = badge.getBoundingClientRect();
        scrollTo(0, Math.max(0, scrollY + initialRect.top - ((innerHeight - initialRect.height) / 2)));
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const badgeRect = badge.getBoundingClientRect();
        const badgeStyle = getComputedStyle(badge);
        const containers = {};
        for (const selector of containerSelectors) {
          const container = badge.closest(selector);
          if (!container) continue;
          const rect = container.getBoundingClientRect();
          const style = getComputedStyle(container);
          containers[selector] = {
            text: String(container.textContent || "").trim(),
            rect: rectValue(rect),
            clip: clipAgainst(badgeRect, rect),
            clientWidth: container.clientWidth,
            scrollWidth: container.scrollWidth,
            clientHeight: container.clientHeight,
            scrollHeight: container.scrollHeight,
            flex: style.flex,
            flexBasis: style.flexBasis,
            flexWrap: style.flexWrap,
            minWidth: style.minWidth,
            overflowX: style.overflowX,
            overflowY: style.overflowY,
            whiteSpace: style.whiteSpace
          };
        }
        const viewportRect = { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: innerHeight };
        lifecycleGeometry.push({
          dataVersionId: badge.closest(".version-row")?.dataset.versionId || "",
          className: String(badge.className || ""),
          text: String(badge.textContent || "").trim(),
          rect: rectValue(badgeRect),
          viewportRect,
          viewportClip: clipAgainst(badgeRect, viewportRect),
          clientWidth: badge.clientWidth,
          scrollWidth: badge.scrollWidth,
          clientHeight: badge.clientHeight,
          scrollHeight: badge.scrollHeight,
          flexWrap: badgeStyle.flexWrap,
          flexBasis: badgeStyle.flexBasis,
          minWidth: badgeStyle.minWidth,
          overflowX: badgeStyle.overflowX,
          overflowY: badgeStyle.overflowY,
          whiteSpace: badgeStyle.whiteSpace,
          containers
        });
      }
      scrollTo(0, 0);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    let detailTarget = null;
    let focusVisible = null;
    if (${JSON.stringify(pageKind)} === "detail") {
      const target = document.querySelector('.version-row[data-version-id="version-active"]') || document.querySelector(".version-row");
      if (target) {
        target.classList.add("is-detail-target");
        const style = getComputedStyle(target);
        detailTarget = { backgroundColor: style.backgroundColor, borderColor: style.borderColor, color: style.color };
        target.classList.remove("is-detail-target");
      }
      const focusTarget = document.querySelector(".version-origin-link");
      if (focusTarget) {
        focusTarget.focus({ preventScroll: true });
        const focusStyle = getComputedStyle(focusTarget);
        focusVisible = {
          matches: focusTarget.matches(":focus-visible"),
          outlineStyle: focusStyle.outlineStyle,
          outlineWidth: focusStyle.outlineWidth,
          outlineColor: focusStyle.outlineColor,
          outlineOffset: focusStyle.outlineOffset
        };
        focusTarget.blur();
      }
    }
    const pending = elements.lifecycle?.find((item) => item.className.includes("withdrawal-pending-badge")) || null;
    const processing = elements.lifecycle?.find((item) => item.className.includes("withdrawal-processing-badge")) || null;
    const appendStoppedElement = document.querySelector(".append-policy-disabled-button");
    const appendStoppedStyle = appendStoppedElement ? getComputedStyle(appendStoppedElement) : null;
    const favoriteStyle = document.querySelector(".favorite-version-button")
      ? getComputedStyle(document.querySelector(".favorite-version-button"))
      : null;
    const navigation = performance.getEntriesByType("navigation")[0];
    const detailLayout = ${JSON.stringify(pageKind)} === "detail";
    const columnAlignment = innerWidth > (detailLayout ? 760 : 1179) ? (() => {
      const header = document.querySelector(detailLayout ? ".version-list-header" : ".compact-list-head");
      const row = document.querySelector(detailLayout ? ".version-row.version-tree-row" : ".compact-version-row");
      const pairs = detailLayout
        ? [
            ["version", ".version-list-heading-version", ".version-tree-cell"],
            ["difficulty", ".version-list-heading-difficulty", ".difficulty-cell"],
            ["author", ".version-list-heading-author", ".author-cell"],
            ["progress", ".version-list-heading-progress", ".progress-cell"],
            ["thumbnail", ".version-list-heading-thumbnail", ".thumbnail-cell"],
            ["comment", ".version-list-heading-comment", ".comment-cell"],
            ["actions", ".version-list-heading-actions", ".actions-cell"]
          ]
        : [
            ["date", ".list-heading-date", ".compact-date-cell"],
            ["chart", ".list-heading-chart", ".compact-sheet-cell"],
            ["meta", ".list-heading-meta", ".compact-meta-cell"],
            ["progress", ".list-heading-progress", ".compact-progress"],
            ["comment", ".list-heading-comment", ".compact-comment"],
            ["actions", ".list-heading-actions", ".compact-actions-cell"]
          ];
      return Object.fromEntries(pairs.map(([name, headingSelector, cellSelector]) => {
        const heading = header?.querySelector(headingSelector);
        const cell = row?.querySelector(cellSelector);
        if (!heading || !cell) return [name, null];
        const headingRect = heading.getBoundingClientRect();
        const cellRect = cell.getBoundingClientRect();
        const textRange = document.createRange();
        textRange.selectNodeContents(heading);
        const headingTextRect = textRange.getBoundingClientRect();
        const visualElements = name === "actions"
          ? [...cell.querySelectorAll(":scope > a, :scope > button, :scope > .version-download-control, :scope > .compact-link-control")]
          : name === "progress"
            ? [cell.querySelector(".progress-pill")].filter(Boolean)
            : name === "comment"
              ? [cell.querySelector(".author-comment-preview, .version-comment-latest-preview")].filter(Boolean)
              : name === "meta" || name === "difficulty" || name === "author"
                ? [...cell.querySelectorAll(".compact-difficulty, .compact-author, .meta-value")]
                : [];
        const visualRects = visualElements
          .filter((element) => !element.hidden && getComputedStyle(element).display !== "none")
          .map((element) => element.getBoundingClientRect())
          .filter((rect) => rect.width > 0 && rect.height > 0);
        const visualRect = visualRects.length > 0
          ? {
              left: Math.min(...visualRects.map((rect) => rect.left)),
              right: Math.max(...visualRects.map((rect) => rect.right))
            }
          : { left: cellRect.left, right: cellRect.right };
        const visualDifference = name === "progress" || name === "actions"
          ? Math.abs((headingTextRect.left + (headingTextRect.width / 2)) - ((visualRect.left + visualRect.right) / 2))
          : Math.abs(headingTextRect.left - visualRect.left);
        return [name, {
          xDifference: round(Math.abs(headingRect.left - cellRect.left)),
          widthDifference: round(Math.abs(headingRect.width - cellRect.width)),
          headingWidth: round(headingRect.width),
          cellWidth: round(cellRect.width),
          visualDifference: round(visualDifference)
        }];
      }));
    })() : null;
    return {
      pageKind: ${JSON.stringify(pageKind)},
      theme: document.documentElement.dataset.theme,
      viewport: { innerWidth, clientWidth: document.documentElement.clientWidth },
      document: {
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        overflowing: [...document.querySelectorAll("body *")].map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName,
            id: element.id,
            className: String(element.className || ""),
            left: round(rect.left),
            right: round(rect.right),
            width: round(rect.width)
          };
        }).filter((item) => item.width > 0 && (item.left < -0.5 || item.right > document.documentElement.clientWidth + 0.5)).slice(0, 12)
      },
      counts: Object.fromEntries(Object.entries(elements).map(([name, items]) => [name, items.length])),
      elements,
      densityRows,
      columnAlignment,
      controls,
      lifecycleGeometry,
      focusVisible,
      known: {
        pendingViewportClip: pending?.viewportClip?.right || 0,
        processingViewportClip: processing?.viewportClip?.right || 0,
        appendStopped: appendStoppedStyle ? { backgroundColor: appendStoppedStyle.backgroundColor, color: appendStoppedStyle.color } : null,
        favoriteIdle: favoriteStyle ? { backgroundColor: favoriteStyle.backgroundColor, color: favoriteStyle.color } : null,
        detailTarget
      },
      overlay: (() => {
        const element = document.querySelector(".version-tree-overlay, .tree-overlay, .tree-connector-overlay, svg.tree-progress-overlay");
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { left: round(rect.left), right: round(rect.right), width: round(rect.width) };
      })(),
      detailCardWidth: round(document.querySelector(".selected-chart-section .chart-group")?.getBoundingClientRect().width || 0),
      navigationDurationMs: round(navigation?.duration || 0)
    };
  })()`;
}

async function setTheme(cdp, sessionId, theme) {
  await evaluate(cdp, sessionId, `(async () => {
    const select = document.querySelector('select[aria-label="表示テーマ"]');
    if (!select) throw new Error("theme select missing");
    select.value = ${JSON.stringify(theme)};
    select.dispatchEvent(new Event("change", { bubbles: true }));
    // Wait for the canvas redraw and the real background transition, if enabled.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.all(document.body.getAnimations().filter(a => a.transitionProperty === "background-color")
      .map(a => a.finished));
    return document.documentElement.dataset.theme;
  })()`);
}

async function captureMineMiniViewRegression(cdp, sessionId) {
  await waitFor(
    cdp,
    sessionId,
    `document.querySelector('.version-row[data-version-id="version-active"]')?.dataset.miniviewAvailable === "true"
      && document.querySelector('.version-row[data-version-id="version-active"] .progress-thumbnail-block-navigator')`,
    "mine miniview navigator"
  );
  await evaluate(cdp, sessionId, `(() => {
    const navigator = document.querySelector('.version-row[data-version-id="version-active"] .progress-thumbnail-block-navigator');
    const rect = navigator.getBoundingClientRect();
    navigator.dispatchEvent(new MouseEvent("click", {
      bubbles: true,
      clientX: rect.left + rect.width * 0.1,
      clientY: rect.top + rect.height / 2
    }));
  })()`);
  await waitFor(cdp, sessionId, `document.querySelector("#chartMiniViewRangePreview")?.dataset.state === "ready"`, "mine miniview range preview");
  const rowState = await evaluate(cdp, sessionId, `(() => {
    const row = document.querySelector('.version-row[data-version-id="version-active"]');
    const navigator = row?.querySelector(".progress-thumbnail-block-navigator");
    const preview = document.querySelector("#chartMiniViewRangePreview");
    const canvas = preview?.querySelector("canvas");
    const context = canvas?.getContext("2d");
    const pixels = context && canvas.width > 0 && canvas.height > 0
      ? context.getImageData(0, 0, canvas.width, canvas.height).data
      : [];
    let minePixels = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index] === 255 && pixels[index + 1] === 179 && pixels[index + 2] === 71 && pixels[index + 3] > 0) {
        minePixels += 1;
      }
    }
    return {
      available: row?.dataset.miniviewAvailable,
      unavailableText: row?.querySelector(".progress-thumbnail-miniview-unavailable")?.textContent || "",
      ariaLabel: navigator?.getAttribute("aria-label"),
      previewState: preview?.dataset.state,
      previewMeta: preview?.querySelector(".chart-miniview-range-meta")?.textContent || "",
      canvasWidth: canvas?.width || 0,
      canvasHeight: canvas?.height || 0,
      minePixels
    };
  })()`);
  assert.equal(rowState.available, "true");
  assert.equal(rowState.unavailableText, "");
  assert.equal(rowState.previewState, "ready");
  assert.match(rowState.ariaLabel, /小節/);
  assert.match(rowState.previewMeta, /7key SP/);
  assert.ok(rowState.canvasWidth > 0 && rowState.canvasHeight > 0);
  assert.ok(rowState.minePixels > 0, "mine color must be painted on the range preview canvas");
  await evaluate(cdp, sessionId, `document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);
  return rowState;
}

async function checkSupportingPages(cdp, sessionId, staticPort) {
  const read = expression => evaluate(cdp, sessionId, expression);
  const palettes = {
    white: ["rgb(255, 255, 255)", "rgb(52, 55, 55)"],
    default: ["rgb(239, 242, 244)", "rgb(52, 55, 55)"],
    dark: ["rgb(20, 23, 28)", "rgb(27, 32, 39)"]
  };
  const pages = ["list", "guide", "changelog", "links", "admin", "recent-minir"];
  const sizes = [320, 390, 760, 820, 821, 960, 1024, 1025, 1180, 1366, 1920];
  for (const theme of themes) {
    for (const page of pages) {
      const url = `http://127.0.0.1:${staticPort}/${page}.html`;
      await cdp.send("Page.navigate", { url }, sessionId);
      await waitFor(cdp, sessionId, `location.href === ${JSON.stringify(url)} && document.readyState === "complete"`, page);
      if (page === "list") {
        await waitFor(cdp, sessionId, 'document.querySelector(".compact-version-row")', "list rows");
        await setTheme(cdp, sessionId, theme);
        assert.deepEqual(await read(`["version-depth-1", "version-depth-2", "version-depth-3"]
          .map(id => document.querySelector('.compact-version-row[data-version-id="' + id + '"]').dataset.finished)`),
        ["false", "true", "true"]);
      }
      const publicNav = page !== "admin" && page !== "recent-minir";
      const info = await read(`(async () => {
        await document.fonts.ready;
        const header = document.querySelector("header");
        const post = header.querySelector("[data-site-link=post]");
        const theme = document.documentElement.dataset.theme;
        const current = header.querySelector("a[aria-current=page]");
        return {
          theme,
          colors: [getComputedStyle(document.body).backgroundColor, getComputedStyle(header).backgroundColor],
          current: current?.dataset.siteLink,
          actions: document.querySelectorAll("[data-site-link=post]").length,
          form: post?.href.endsWith("index.html#post") && post.textContent.trim() === "差分を投稿",
          tableTheme: [...document.querySelectorAll('a[href*="/difficulty-tables/"]')].every(link =>
            new URL(link.href).searchParams.get("theme") === theme),
          kicker: header.querySelector(".admin-kicker") && getComputedStyle(header.querySelector(".admin-kicker")).color,
          minir: document.querySelector("#minirStatus")?.textContent
        };
      })()`);
      assert.equal(info.theme, theme, page);
      assert.deepEqual(info.colors, palettes[theme], `${page} ${theme}`);
      assert.equal(info.actions, publicNav ? 1 : 0, page);
      if (publicNav) {
        assert.equal(info.current, page);
        assert.equal(info.form && info.tableTheme, true, page);
      }
      if (page === "admin") assert.equal(info.kicker, "rgb(255, 255, 255)");
      if (page === "recent-minir") assert.match(info.minir, /譜面の情報が不足しています。投稿一覧か最近の投稿から/u);
      for (const width of sizes) {
        await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);
        const problems = await read(`(async () => {
          await new Promise(requestAnimationFrame);
          const issues = [];
          const root = document.documentElement;
          if (root.scrollWidth > root.clientWidth) issues.push("overflow " + root.scrollWidth + "/" + root.clientWidth);
          const header = document.querySelector("header");
          const menu = header.querySelector(".site-menu-toggle");
          if (menu) {
            const mobile = innerWidth <= 1024;
            if (Boolean(menu.offsetWidth) !== mobile) issues.push("menu breakpoint");
            const brand = header.querySelector(".site-brand").getBoundingClientRect();
            const cta = header.querySelector(".recent-post-cta").getBoundingClientRect();
            if (brand.right > cta.left || cta.right > root.clientWidth) issues.push("brand or CTA");
            const nav = header.querySelector(".site-navigation");
            if (mobile) menu.click();
            const box = nav.getBoundingClientRect();
            if (!box.width || box.left < 0 || box.right > root.clientWidth ||
                (!mobile && (box.left < brand.right || box.right > cta.left))) issues.push("navigation");
            if (mobile) {
              document.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape", bubbles:true}));
              if (nav.offsetWidth || document.activeElement !== menu) issues.push("escape");
            }
          }
          return issues;
        })()`);
        assert.deepEqual(problems, [], `${page} ${theme} ${width}px: ${problems}`);
      }
    }
  }
  console.log(`css browser phase: supporting pages passed (${pages.length} pages x ${themes.length} themes x ${sizes.length} widths)`);
}

async function captureMatrix(cdp, sessionId, pageKind) {
  const matrix = [];
  const captureStart = process.hrtime.bigint();
  for (const theme of themes) {
    await setTheme(cdp, sessionId, theme);
    for (const width of widths) {
      console.log(`css browser phase: ${pageKind} ${theme} ${width}px`);
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false
      }, sessionId);
      await new Promise((resolve) => setTimeout(resolve, 60));
      const expression = captureExpression(pageKind);
      try {
        const entry = { requestedTheme: theme, requestedWidth: width, ...(await evaluate(cdp, sessionId, expression)) };
        if (pageKind === "detail") {
          entry.detailPresentation = await captureDetailPresentation(cdp, sessionId);
          entry.controlInteractions = await captureControlInteractions(cdp, sessionId);
          entry.favoriteInteractions = await captureFavoriteInteractions(cdp, sessionId);
          entry.progressThumbnailStates = await captureProgressThumbnailStates(cdp, sessionId);
        }
        matrix.push(entry);
      } catch (error) {
        error.message = `${error.message}\nCapture expression:\n${expression}`;
        throw error;
      }
    }
  }
  return {
    matrix,
    computedCaptureMs: Number(process.hrtime.bigint() - captureStart) / 1e6
  };
}

function findResult(matrix, theme, width) {
  return matrix.find((entry) => entry.requestedTheme === theme && entry.requestedWidth === width);
}

const untouchedControlColors = {
  white: {
    appendAvailable: ["rgb(232, 239, 237)", "rgb(25, 77, 63)", "rgb(158, 174, 169)"],
    appendUnavailable: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(207, 216, 213)"],
    appendLegacy: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(207, 216, 213)"],
    appendIntermediate: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(207, 216, 213)"],
    management: ["rgba(0, 0, 0, 0)", "rgb(165, 55, 50)", "rgb(165, 55, 50)"],
    downloadUnavailable: ["rgb(227, 233, 231)", "rgb(111, 123, 119)", "rgb(207, 216, 213)"],
    genericSecondaryDisabled: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(207, 216, 213)"],
    withdrawalActionDisabled: ["rgb(227, 233, 231)", "rgb(111, 123, 119)", "rgb(207, 216, 213)"]
  },
  default: {
    appendAvailable: ["rgb(219, 230, 226)", "rgb(23, 76, 62)", "rgb(129, 151, 143)"],
    appendUnavailable: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(170, 185, 180)"],
    appendLegacy: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(170, 185, 180)"],
    appendIntermediate: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(170, 185, 180)"],
    management: ["rgba(0, 0, 0, 0)", "rgb(159, 56, 51)", "rgb(159, 56, 51)"],
    downloadUnavailable: ["rgb(198, 208, 205)", "rgb(101, 114, 110)", "rgb(170, 185, 180)"],
    genericSecondaryDisabled: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(170, 185, 180)"],
    withdrawalActionDisabled: ["rgb(198, 208, 205)", "rgb(101, 114, 110)", "rgb(170, 185, 180)"]
  },
  dark: {
    appendAvailable: ["rgb(43, 50, 60)", "rgb(226, 231, 237)", "rgb(113, 126, 144)"],
    appendUnavailable: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(64, 73, 85)"],
    appendLegacy: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(64, 73, 85)"],
    appendIntermediate: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(64, 73, 85)"],
    management: ["rgba(0, 0, 0, 0)", "rgb(255, 170, 164)", "rgb(255, 170, 164)"],
    downloadUnavailable: ["rgb(44, 51, 61)", "rgb(172, 182, 196)", "rgb(64, 73, 85)"],
    genericSecondaryDisabled: ["rgb(238, 243, 241)", "rgb(130, 145, 141)", "rgb(64, 73, 85)"],
    withdrawalActionDisabled: ["rgb(44, 51, 61)", "rgb(172, 182, 196)", "rgb(64, 73, 85)"]
  }
};

const favoriteControlColors = {
  white: {
    filterIdle: ["rgb(255, 255, 255)", "rgb(90, 104, 100)", "rgb(207, 216, 213)"],
    filterHover: ["rgb(255, 248, 230)", "rgb(138, 90, 0)", "rgba(217, 154, 0, 0.4)"],
    filterActive: ["rgb(255, 244, 214)", "rgb(122, 75, 0)", "rgba(245, 184, 46, 0.58)"],
    starIdle: ["rgba(0, 0, 0, 0)", "rgb(90, 104, 100)", "rgba(0, 0, 0, 0)"],
    starHover: ["rgb(255, 247, 223)", "rgb(138, 90, 0)", "rgba(217, 154, 0, 0.34)"],
    starFavorite: ["rgb(255, 244, 214)", "rgb(122, 75, 0)", "rgba(245, 184, 46, 0.36)"]
  },
  default: {
    filterIdle: ["rgb(255, 255, 255)", "rgb(82, 99, 94)", "rgb(170, 185, 180)"],
    filterHover: ["rgb(255, 248, 230)", "rgb(138, 90, 0)", "rgba(217, 154, 0, 0.4)"],
    filterActive: ["rgb(255, 244, 214)", "rgb(122, 75, 0)", "rgba(245, 184, 46, 0.58)"],
    starIdle: ["rgba(0, 0, 0, 0)", "rgb(82, 99, 94)", "rgba(0, 0, 0, 0)"],
    starHover: ["rgb(255, 247, 223)", "rgb(138, 90, 0)", "rgba(217, 154, 0, 0.34)"],
    starFavorite: ["rgb(255, 244, 214)", "rgb(122, 75, 0)", "rgba(245, 184, 46, 0.36)"]
  },
  dark: {
    filterIdle: ["rgb(32, 37, 45)", "rgb(180, 189, 201)", "rgb(64, 73, 85)"],
    filterHover: ["rgb(61, 50, 27)", "rgb(242, 198, 109)", "rgb(159, 122, 50)"],
    filterActive: ["rgb(74, 59, 29)", "rgb(255, 224, 160)", "rgb(194, 153, 67)"],
    starIdle: ["rgba(0, 0, 0, 0)", "rgb(180, 189, 201)", "rgba(0, 0, 0, 0)"],
    starHover: ["rgb(61, 50, 27)", "rgb(242, 198, 109)", "rgb(159, 122, 50)"],
    starFavorite: ["rgb(74, 59, 29)", "rgb(255, 224, 160)", "rgb(194, 153, 67)"]
  }
};

const detailPresentationColors = {
  white: {
    sectionBackground: "rgb(243, 248, 246)",
    sectionBorder: "rgb(183, 203, 197)",
    link: "rgb(25, 84, 67)",
    status: "rgb(90, 104, 100)",
    error: "rgb(165, 55, 50)",
    success: "rgb(23, 102, 71)",
    focus: "rgb(36, 110, 91)",
    targetBackground: "rgb(233, 246, 241)",
    targetAccent: "rgb(35, 128, 111)",
    targetBorder: "rgb(106, 148, 138)",
    badgeBackground: "rgb(255, 255, 255)",
    badgeText: "rgb(21, 95, 81)"
  },
  default: {
    sectionBackground: "rgb(243, 248, 246)",
    sectionBorder: "rgb(183, 203, 197)",
    link: "rgb(21, 82, 65)",
    status: "rgb(82, 99, 94)",
    error: "rgb(159, 56, 51)",
    success: "rgb(23, 102, 71)",
    focus: "rgb(31, 107, 87)",
    targetBackground: "rgb(233, 246, 241)",
    targetAccent: "rgb(35, 128, 111)",
    targetBorder: "rgb(106, 148, 138)",
    badgeBackground: "rgb(255, 255, 255)",
    badgeText: "rgb(21, 95, 81)"
  },
  dark: {
    sectionBackground: "rgb(27, 32, 39)",
    sectionBorder: "rgb(80, 96, 114)",
    link: "rgb(155, 226, 200)",
    status: "rgb(180, 189, 201)",
    error: "rgb(255, 170, 164)",
    success: "rgb(137, 216, 183)",
    focus: "rgb(125, 207, 176)",
    targetBackground: "rgb(32, 57, 50)",
    targetAccent: "rgb(155, 226, 200)",
    targetBorder: "rgb(131, 150, 169)",
    badgeBackground: "rgb(43, 50, 60)",
    badgeText: "rgb(226, 231, 237)"
  }
};

const progressThumbnailColors = {
  white: {
    background: "rgb(244, 247, 249)",
    border: "rgb(223, 230, 236)",
    emptyText: "rgb(102, 114, 127)"
  },
  default: {
    background: "rgb(244, 247, 249)",
    border: "rgb(223, 230, 236)",
    emptyText: "rgb(102, 114, 127)"
  },
  dark: {
    background: "rgb(27, 32, 39)",
    border: "rgb(100, 118, 139)",
    emptyText: "rgb(180, 189, 201)"
  }
};

function colorContrastRatio(first, second) {
  const channels = (value) => String(value || "").match(/[\d.]+/g)?.slice(0, 3).map(Number) || [];
  const luminance = (value) => {
    const linear = channels(value).map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
  };
  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  return (Math.max(firstLuminance, secondLuminance) + 0.05)
    / (Math.min(firstLuminance, secondLuminance) + 0.05);
}

function controlColorTuple(control) {
  return [control.backgroundColor, control.color, control.borderColor];
}

function assertPageInvariants(snapshot, consoleMessages) {
  const assertCommentAndActionBalance = (entry, row) => {
    const location = `${entry.pageKind} ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`;
    if (row.authorPreviewLines > 0) {
      assert.ok(row.authorFontSize >= 13.9 && row.authorFontSize <= 14.1, `author comment font is not 14px at ${location}`);
      assert.ok(row.authorLineHeightRatio >= 1.45 && row.authorLineHeightRatio <= 1.55, `author comment line-height is outside 1.45-1.55 at ${location}`);
      assert.equal(row.authorLabelVisible, false, `author comment label is visible at ${location}`);
      assert.equal(row.authorLabelVisuallyHidden, true, `author comment label is not preserved for assistive technology at ${location}`);
    }
    if (row.latestPreviewLines > 0) {
      assert.ok(row.latestFontSize >= 13 && row.latestFontSize <= 14, `latest comment font is outside 13-14px at ${location}`);
      assert.equal(row.latestLabelVisible, false, `latest comment label is visible at ${location}`);
      assert.equal(row.latestLabelVisuallyHidden, true, `latest comment label is not preserved for assistive technology at ${location}`);
    }
    if (row.fullLinkPosition) {
      assert.equal(row.fullLinkPosition, "static", `full comment link overlays text at ${location}`);
      assert.ok(row.fullLinkFontSize >= 13 && row.fullLinkFontSize <= 14, `full comment link must be 13-14px at ${location}`);
    }
    if (entry.requestedWidth >= 1024 && (entry.pageKind !== "compact" || row.hasComment)) {
      const minimumCommentWidth = entry.pageKind === "compact" ? 360 : 230;
      assert.ok(row.commentColumnWidth >= minimumCommentWidth, `comment column is narrower than ${minimumCommentWidth}px at ${location}`);
    }
    if (entry.requestedWidth >= 1366 && (entry.pageKind !== "compact" || row.hasComment)) {
      assert.ok(row.commentColumnWidth > row.actionsWidth, `comment column is not wider than actions at ${location}`);
    }
    assert.equal(row.overlappingActions, false, `adjacent actions overlap at ${location}`);
    if (!row.actionsVisible) {
      assert.equal(row.actionControlCount, 0, `hidden action grid contains a visible button at ${location}`);
      assert.equal(row.actionsWidth, 0, `empty actions reserve space at ${location}`);
    } else if (entry.requestedWidth <= 760) {
      assert.equal(row.actionGridColumns.trim().split(/\s+/u).length, 2, `mobile actions create implicit grid columns at ${location}`);
      assert.doesNotMatch(row.actionGridAreas, /label/u, `mobile action label remains a grid item at ${location}`);
    }
    for (const control of row.actionControls) {
      if (entry.requestedWidth >= 1024) {
        assert.ok(control.height >= 32 && control.height <= 34, `desktop action height ${control.height}px is outside 32-34px at ${location}`);
        assert.ok(control.width <= 140, `desktop action width ${control.width}px is excessive at ${location}`);
        assert.ok(control.fontSize >= 13 && control.fontSize <= 14, `desktop action font is outside 13-14px at ${location}`);
        assert.ok(control.borderRadius >= 5 && control.borderRadius <= 6, `desktop action radius is outside 5-6px at ${location}`);
      } else {
        assert.ok(control.height >= 44, `mobile action height is below 44px at ${location}`);
      }
      if (control.text === "追記") assert.equal(control.ariaLabel, "追記投稿を開始", `append accessible name changed at ${location}`);
      if (control.text.startsWith("💬")) assert.match(control.ariaLabel, /^コメントを開く、\d+件（.+）$/u, `comment accessible name changed at ${location}`);
    }
  };
  const lifecycleExpectations = new Map([
    ["version-grace", ["withdrawal-pending-badge", "DL停止・自動削除待ち"]],
    ["version-manual", ["withdrawal-pending-badge", "DL停止・管理者確認待ち"]],
    ["version-immediate", ["withdrawal-pending-badge", "取り下げ申請中"]],
    ["version-processing", ["withdrawal-processing-badge", "取り下げ処理中"]],
    ["version-tombstoned", ["withdrawal-tombstone-badge", "履歴のみ"]],
    ["version-deleted", ["withdrawal-tombstone-badge", "削除済み"]]
  ]);
  for (const entry of [...snapshot.detail.matrix, ...snapshot.compact.matrix]) {
    assert.equal(entry.document.horizontalOverflow, false, `${entry.pageKind} ${entry.requestedTheme} ${entry.requestedWidth}px overflow: ${JSON.stringify(entry.document.overflowing)}`);
  }
  const detailCounts = snapshot.detail.matrix[0].counts;
  for (const group of ["originLinks", "downloads", "appendControls", "managementControls", "favorites", "thumbnails"]) {
    assert.ok(detailCounts[group] > 0, `${group} fixture count must be positive`);
  }
  for (const entry of snapshot.detail.matrix) {
    assert.equal(entry.counts.versionRows, versions.length);
    assert.equal(entry.counts.lifecycle, lifecycleExpectations.size);
    assert.ok(entry.overlay, `tree overlay is missing at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.equal(entry.focusVisible?.matches, true, `focus-visible did not activate at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.notEqual(entry.focusVisible?.outlineStyle, "none", `focus-visible outline missing at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.ok(Number.parseFloat(entry.focusVisible?.outlineWidth || "0") >= 1, `focus-visible outline is too thin at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.deepEqual(entry.counts, detailCounts, `detail control counts changed at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.deepEqual(Object.keys(entry.controls), Object.keys(detailControlSelectors));
    if (entry.requestedWidth >= 1280) {
      for (const [name, alignment] of Object.entries(entry.columnAlignment || {})) {
        assert.ok(alignment, `${name} alignment is missing at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        assert.ok(alignment.xDifference <= (name === "version" ? 12 : 8), `${name} heading x differs by ${alignment.xDifference}px at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        assert.ok(alignment.widthDifference <= 2, `${name} heading width differs by ${alignment.widthDifference}px at ${entry.requestedTheme} ${entry.requestedWidth}px: ${JSON.stringify(entry.columnAlignment)}`);
        if (["difficulty", "author", "progress", "comment", "actions"].includes(name)) {
          assert.ok(alignment.visualDifference <= 8, `${name} heading visual alignment differs by ${alignment.visualDifference}px at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        }
      }
    } else if (entry.requestedWidth > 760) {
      assert.ok(Object.values(entry.columnAlignment).every((item) => item.headingWidth === 0));
      assert.equal(entry.densityRows[0].inlineLabels, 3, "tablet metadata needs inline labels");
    }
    for (const row of entry.densityRows) {
      assertCommentAndActionBalance(entry, row);
      assert.equal(row.clippedName, false, `detail name clipped at ${entry.requestedWidth}px ${row.versionId}`);
      assert.equal(row.actionsContained, true, `detail actions escape row at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      assert.equal(row.managementContained, true, `detail delete button escapes row at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      assert.ok(row.authorPreviewLines <= 2.1, `detail author comment exceeds two lines at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      assert.ok(row.latestPreviewLines <= 1.1, `detail latest comment exceeds one line at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      if (entry.requestedWidth >= 1024 && row.actionControlCount >= 2) {
        assert.equal(row.actionLineCount, 2, `detail actions are not exactly two lines at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      } else {
        assert.ok(row.actionLineCount <= 3, `detail mobile actions exceed three lines at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      }
      if (entry.requestedWidth >= 1366 && row.commentTextLength > 0 && !row.exceptionalState) {
        const maximumHeight = Math.max(row.commentTextLength > 100 ? 140 : 132, row.nameCellHeight + 23);
        assert.ok(row.height <= maximumHeight, `detail row height ${row.height}px exceeds ${maximumHeight}px at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      }
    }
    const detail = entry.detailPresentation;
    const expectedDetail = detailPresentationColors[entry.requestedTheme];
    assert.equal(detail.section.backgroundColor, expectedDetail.sectionBackground);
    assert.ok(detail.section.borderColor.includes(expectedDetail.sectionBorder), "selected detail section border changed");
    assert.equal(detail.section.visibleBackgroundColor, expectedDetail.sectionBackground);
    const recentLink = entry.requestedTheme === "dark" ? "rgb(125, 207, 176)" : "rgb(4, 88, 61)";
    for (const state of ["headingIdle", "headingHover", "headingFocus", "recentIdle", "recentHover", "recentFocus"]) {
      assert.equal(detail[state].color, state.startsWith("recent") ? recentLink : expectedDetail.link, `${state} link color changed`);
      assert.ok(detail[state].contrastRatio >= 4.5, `${state} contrast ${detail[state].contrastRatio} is below 4.5`);
    }
    for (const state of ["headingHover", "headingFocus", "recentHover", "recentFocus"]) {
      assert.equal(detail[state].matches, true, `${state} forced state did not apply`);
    }
    for (const state of ["headingFocus", "recentFocus"]) {
      assert.notEqual(detail[state].outlineStyle, "none", `${state} outline is missing`);
      assert.ok(Number.parseFloat(detail[state].outlineWidth) >= 1, `${state} outline is too thin`);
      assert.ok(detail[state].outlineContrastRatio >= 3, `${state} outline contrast ${detail[state].outlineContrastRatio} is below 3`);
    }
    assert.equal(detail.statusIdle.color, expectedDetail.status);
    assert.equal(detail.statusError.color, expectedDetail.error);
    assert.equal(detail.statusSuccess.color, expectedDetail.success);
    for (const state of ["statusIdle", "statusError", "statusSuccess"]) {
      assert.ok(detail[state].contrastRatio >= 4.5, `${state} contrast ${detail[state].contrastRatio} is below 4.5`);
    }
    for (const [versionId, target] of Object.entries(detail.targets)) {
      assert.equal(target.versionId, versionId);
      assert.equal(target.classCount, 1, `${versionId} must be the sole detail target`);
      assert.equal(target.row.backgroundColor, expectedDetail.targetBackground);
      assert.equal(target.accent, expectedDetail.targetAccent);
      assert.equal(target.border, expectedDetail.targetBorder);
      assert.ok(target.accentContrastRatio >= 3, `${versionId} accent contrast ${target.accentContrastRatio} is below 3`);
      assert.ok(target.borderContrastRatio >= 3, `${versionId} border contrast ${target.borderContrastRatio} is below 3`);
      assert.equal(target.badge.backgroundColor, expectedDetail.badgeBackground);
      assert.equal(target.badge.color, expectedDetail.badgeText);
      assert.equal(target.badge.borderColor, expectedDetail.targetBorder);
      assert.ok(target.badge.textContrastRatio >= 4.5, `${versionId} badge text contrast ${target.badge.textContrastRatio} is below 4.5`);
      assert.ok(target.badge.borderContrastRatio >= 3, `${versionId} badge border contrast ${target.badge.borderContrastRatio} is below 3`);
      assert.ok(target.row.scrollWidth <= target.row.clientWidth + 1, `${versionId} target row overflows horizontally`);
      for (const side of ["left", "right", "top", "bottom"]) {
        assert.equal(target.row.sectionClip[side], 0, `${versionId} row ${side} clips against the detail section at ${entry.requestedTheme} ${entry.requestedWidth}px: ${JSON.stringify(target.row)}`);
        assert.equal(target.badge.rowClip[side], 0, `${versionId} target badge ${side} clips against its row`);
      }
      assert.equal(target.badge.lifecycleOverlap, false, `${versionId} target badge overlaps its lifecycle badge`);
      assert.equal(target.badge.favoriteOverlap, false, `${versionId} target badge overlaps its favorite control`);
    }
    assert.equal(detail.targetFocus.matches, true, "detail target focus state did not apply");
    assert.equal(detail.targetFocus.outlineColor, expectedDetail.focus);
    assert.notEqual(detail.targetFocus.outlineStyle, "none", "detail target focus outline is missing");
    assert.ok(Number.parseFloat(detail.targetFocus.outlineWidth) >= 2, "detail target focus outline is too thin");
    assert.ok(
      colorContrastRatio(detail.targetFocus.outlineColor, detail.targetFocus.backgroundColor) >= 3,
      "detail target focus outline contrast is below 3"
    );
    assert.deepEqual(detail.switchState, {
      before: { count: 1, versionId: "version-active" },
      after: { count: 1, versionId: "version-grace", oldActive: false, nextActive: true },
      finalCount: 0
    });
    assert.deepEqual(detail.selection, {
      api: { chartId: "chart-audit", versionId: "version-tombstoned" },
      chartId: "chart-audit",
      versionId: "version-tombstoned",
      sectionHidden: false,
      cardCount: 1,
      versionCount: versions.length
    });
    for (const [name, expectedColors] of Object.entries(untouchedControlColors[entry.requestedTheme])) {
      assert.deepEqual(
        controlColorTuple(entry.controls[name]),
        expectedColors,
        `${name} colors changed at ${entry.requestedTheme} ${entry.requestedWidth}px`
      );
    }
    const stopped = entry.controls.appendStopped;
    const expectedStopped = entry.requestedTheme === "dark"
      ? ["rgb(44, 51, 61)", "rgb(172, 182, 196)", "rgb(131, 150, 169)"]
      : [
        "rgb(238, 243, 241)",
        "rgb(101, 113, 110)",
        entry.requestedTheme === "white" ? "rgb(207, 216, 213)" : "rgb(170, 185, 180)"
      ];
    assert.deepEqual(controlColorTuple(stopped), expectedStopped, `append-stopped semantic colors changed at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.equal(stopped.tagName, "BUTTON");
    assert.equal(stopped.type, "button");
    assert.equal(stopped.text, "\u8ffd\u8a18\u505c\u6b62");
    assert.equal(stopped.disabled, true);
    assert.equal(stopped.ariaDisabled, "true");
    assert.match(stopped.ariaDescribedBy, /^append-policy-description-/);
    assert.equal(stopped.opacity, "1");
    assert.equal(stopped.cursor, "not-allowed");
    assert.equal(stopped.pointerEvents, "auto");
    assert.equal(stopped.inlineClickHandler, false);
    assert.ok(stopped.contrastRatio >= 4.5, `append-stopped contrast ${stopped.contrastRatio} is below 4.5 at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    if (entry.requestedTheme === "dark") {
      assert.notEqual(stopped.backgroundColor, "rgb(238, 243, 241)");
      assert.match(stopped.boxShadow, /inset/);
      assert.ok(stopped.borderContrastRatio >= 3, `dark append-stopped border contrast ${stopped.borderContrastRatio} is below 3`);
    } else {
      assert.equal(stopped.boxShadow, "none");
    }
    const stoppedInteractions = entry.controlInteractions.appendStopped;
    assert.deepEqual(stoppedInteractions.programmatic, {
      activeAfterFocus: false,
      clickEvents: 0,
      inlineClickHandler: false
    });
    for (const state of ["hover", "focusVisible", "active"]) {
      const forced = stoppedInteractions[state];
      assert.equal(forced.matches, true, `forced ${state} state did not apply`);
      assert.equal(forced.backgroundColor, stopped.backgroundColor, `append-stopped ${state} background changed`);
      assert.equal(forced.color, stopped.color, `append-stopped ${state} text changed`);
      assert.equal(forced.borderColor, stopped.borderColor, `append-stopped ${state} border changed`);
      assert.equal(forced.boxShadow, stopped.boxShadow, `append-stopped ${state} shadow changed`);
    }
    for (const name of ["appendUnavailable", "appendLegacy", "appendIntermediate", "genericSecondaryDisabled", "withdrawalActionDisabled"]) {
      assert.equal(entry.controls[name].disabled, true, `${name} must remain disabled`);
      assert.equal(entry.controlInteractions[name].programmatic.activeAfterFocus, false, `${name} entered the focus order`);
      assert.equal(entry.controlInteractions[name].programmatic.clickEvents, 0, `${name} emitted a click event`);
    }
    const favorite = entry.favoriteInteractions;
    const expectedFavorite = favoriteControlColors[entry.requestedTheme];
    assert.deepEqual(controlColorTuple(favorite.filterIdle), expectedFavorite.filterIdle);
    assert.deepEqual(controlColorTuple(favorite.filterHover), expectedFavorite.filterHover);
    assert.deepEqual(controlColorTuple(favorite.filterFocus), expectedFavorite.filterHover);
    assert.deepEqual(controlColorTuple(favorite.filterActive), expectedFavorite.filterActive);
    assert.deepEqual(controlColorTuple(favorite.filterActiveHover), expectedFavorite.filterActive);
    assert.deepEqual(controlColorTuple(favorite.filterActiveFocus), expectedFavorite.filterActive);
    assert.deepEqual(controlColorTuple(favorite.starIdle), expectedFavorite.starIdle);
    assert.ok(favorite.starIdle.contrastRatio >= 4.5, `detail star contrast ${favorite.starIdle.contrastRatio} is below 4.5`);
    assert.deepEqual(controlColorTuple(favorite.starHover), expectedFavorite.starHover);
    assert.deepEqual(controlColorTuple(favorite.starFocus), expectedFavorite.starHover);
    assert.deepEqual(controlColorTuple(favorite.starFavorite), expectedFavorite.starFavorite);
    assert.deepEqual(controlColorTuple(favorite.starFavoriteHover), expectedFavorite.starFavorite);
    assert.deepEqual(controlColorTuple(favorite.starFavoriteFocus), expectedFavorite.starFavorite);
    for (const state of ["filterIdle", "filterHover", "filterFocus", "filterActive", "filterActiveHover", "filterActiveFocus"]) {
      assert.ok(favorite[state].contrastRatio >= 4.5, `${state} contrast ${favorite[state].contrastRatio} is below 4.5`);
    }
    for (const state of ["starIdle", "starHover", "starFocus", "starFavorite", "starFavoriteHover", "starFavoriteFocus"]) {
      assert.ok(favorite[state].contrastRatio >= 3, `${state} contrast ${favorite[state].contrastRatio} is below 3`);
    }
    for (const state of ["filterFocus", "filterActiveFocus", "starFocus", "starFavoriteFocus"]) {
      assert.equal(favorite[state].matches, true, `${state} forced focus-visible did not apply`);
      assert.notEqual(favorite[state].outlineStyle, "none", `${state} outline is missing`);
      assert.ok(Number.parseFloat(favorite[state].outlineWidth) >= 1, `${state} outline is too thin`);
      assert.ok(favorite[state].outlineContrastRatio >= 3, `${state} outline contrast ${favorite[state].outlineContrastRatio} is below 3`);
    }
    assert.deepEqual(favorite.behavior.filterOn, {
      active: true,
      ariaPressed: "true",
      text: "★ お気に入りのみ",
      title: "通常一覧に戻す"
    });
    assert.deepEqual(favorite.behavior.filterOff, {
      active: false,
      ariaPressed: "false",
      text: "☆ お気に入りのみ",
      title: "お気に入りversionと祖先だけを表示"
    });
    assert.deepEqual(favorite.behavior.favoriteOn, {
      active: true,
      rowActive: true,
      ariaPressed: "true",
      ariaLabel: "お気に入りから外す",
      text: "★",
      title: "お気に入りから外す",
      duplicateActive: true,
      duplicateAriaPressed: "true",
      duplicateText: "★"
    });
    assert.deepEqual(favorite.behavior.favoriteOff, {
      active: false,
      rowActive: false,
      ariaPressed: "false",
      ariaLabel: "お気に入りに追加",
      text: "☆",
      title: "お気に入りに追加",
      duplicateActive: false,
      duplicateAriaPressed: "false",
      duplicateText: "☆"
    });
    assert.deepEqual(Object.keys(favorite.behavior.storageAfterAdd), ["version-active"]);
    assert.equal(favorite.behavior.storageAfterAdd["version-active"].versionId, "version-active");
    assert.match(favorite.behavior.storageAfterAdd["version-active"].favoritedAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.deepEqual(favorite.behavior.storageAfterRemove, {});
    assert.equal(favorite.behavior.chartFetchDelta, 0, "favorite-only rerender must not fetch charts again");
    assert.deepEqual(favorite.runtimeStyles, { favorite: 0, progress: 0, total: 0 });
    const progressStates = entry.progressThumbnailStates;
    const expectedProgress = progressThumbnailColors[entry.requestedTheme];
    assert.deepEqual(
      {
        thumbnailCount: progressStates.mapOnly.thumbnailCount,
        mapCount: progressStates.mapOnly.mapCount,
        imageThumbnailCount: progressStates.mapOnly.imageThumbnailCount,
        wrapCount: progressStates.mapOnly.wrapCount,
        imageCount: progressStates.mapOnly.imageCount
      },
      { thumbnailCount: 1, mapCount: 1, imageThumbnailCount: 0, wrapCount: 0, imageCount: 0 }
    );
    assert.equal(progressStates.mapAndImageMetadata.mapCount, 1);
    assert.equal(progressStates.mapAndImageMetadata.imageThumbnailCount, 0);
    assert.equal(progressStates.mapAndImageMetadata.wrapCount, 0);
    assert.match(progressStates.mapAndImageMetadata.source, /css-regression-slow\?fixture=/);
    assert.equal(progressStates.beforeMount.imageThumbnailCount, 1);
    assert.equal(progressStates.beforeMount.wrapCount, 1);
    assert.equal(progressStates.beforeMount.imageCount, 0);
    assert.equal(progressStates.loading.imageCount, 1);
    assert.equal(progressStates.loading.className.includes("is-image-loaded"), false);
    assert.equal(progressStates.loaded.imageCount, 1);
    assert.ok(progressStates.loaded.className.includes("is-image-loaded"));
    assert.equal(progressStates.loaded.imageAlt, "progress image");
    assert.equal(progressStates.loaded.imageDecoding, "async");
    assert.equal(progressStates.loaded.imageLoading, "eager");
    assert.equal(progressStates.loaded.image.objectFit, "contain");
    assert.equal(progressStates.loaded.image.opacity, "1");
    assert.equal(progressStates.loaded.image.filter, "none");
    assert.equal(progressStates.remount.reusedImage, true);
    assert.equal(progressStates.remount.imageCount, 1);
    assert.equal(progressStates.urlChanged.replacedImage, true);
    assert.equal(progressStates.urlChanged.imageCount, 1);
    assert.match(progressStates.urlChanged.source, /\?changed=1$/);
    assert.equal(progressStates.urlChanged.imageSrc, progressStates.urlChanged.source);
    assert.ok(progressStates.errorEmpty.className.includes("is-image-fallback"));
    assert.ok(progressStates.errorEmpty.className.includes("is-empty"));
    assert.equal(progressStates.errorEmpty.wrapHidden, true);
    assert.equal(progressStates.errorEmpty.fallbackHidden, true);
    assert.equal(progressStates.errorEmpty.valueColor, expectedProgress.emptyText);
    assert.ok(
      colorContrastRatio(progressStates.errorEmpty.valueColor, expectedProgress.background) >= 4.5,
      `${entry.requestedTheme} empty progress text contrast is below 4.5`
    );
    assert.ok(progressStates.fallback.className.includes("is-image-fallback"));
    assert.equal(progressStates.fallback.className.includes("is-empty"), false);
    assert.equal(progressStates.fallback.wrapHidden, true);
    assert.equal(progressStates.fallback.fallbackHidden, false);
    assert.equal(progressStates.fallback.fallbackText, "map fallback");
    assert.equal(progressStates.missingUrl.thumbnailCount, 0);
    assert.equal(progressStates.invalidUrl.thumbnailCount, 0);
    assert.equal(progressStates.blobRejected.thumbnailCount, 0);
    for (const state of [progressStates.loaded, progressStates.standalone, progressStates.thumbnailCell]) {
      assert.equal(state.wrap.backgroundColor, expectedProgress.background);
      assert.equal(state.wrap.borderColor, expectedProgress.border);
      assert.equal(state.wrap.borderStyle, "solid");
      assert.equal(state.wrap.borderWidth, "1px");
      assert.equal(state.wrap.borderRadius, "6px");
      assert.equal(state.wrap.display, "flex");
      assert.equal(state.wrap.height, "38px");
      assert.equal(state.wrap.minWidth, "96px");
      assert.equal(state.wrap.overflow, "hidden");
      assert.equal(state.wrap.viewportClip.left, 0);
      assert.equal(state.wrap.viewportClip.right, 0);
    }
    assert.equal(progressStates.thumbnailCell.wrap.maxWidth, "100%");
    if (entry.requestedWidth === 390) {
      assert.equal(progressStates.standalone.wrap.maxWidth, "none");
      assert.ok(progressStates.standalone.wrap.rect.width <= entry.viewport.clientWidth);
    } else {
      assert.equal(progressStates.standalone.wrap.maxWidth, "220px");
      assert.equal(progressStates.standalone.wrap.rect.width, 220);
    }
    assert.deepEqual(progressStates.scheduler.directSchedule, {
      animationFrameCount: 2,
      cancelAnimationFrameCount: 1
    });
    assert.ok(progressStates.scheduler.observerSchedule.animationFrameCount >= 1);
    assert.ok(progressStates.scheduler.observerSchedule.animationFrameCount <= 3);
    assert.ok(progressStates.scheduler.observerSchedule.cancelAnimationFrameCount <= 1);
    const { thumbnail: loadMoreThumbnail, ...loadMoreSummary } = progressStates.loadMore;
    assert.deepEqual(loadMoreSummary, {
      mode: "append",
      source: "load-more",
      renderedNodeCount: 1,
      stageNames: [
        "favorites-filter",
        "branch-append-base",
        "tree",
        "favorites",
        "stored-progress-thumbnails",
        "recent-posts",
        "common-mount"
      ],
      chartCount: 1,
      versionCount: 1
    });
    assert.equal(loadMoreThumbnail.imageThumbnailCount, 1);
    assert.equal(loadMoreThumbnail.imageCount, 1);
    assert.ok(loadMoreThumbnail.className.includes("is-image-loaded"));
    assert.equal(loadMoreThumbnail.wrap.backgroundColor, expectedProgress.background);
    assert.equal(loadMoreThumbnail.wrap.borderColor, expectedProgress.border);
    assert.deepEqual(progressStates.runtimeStyles, {
      favorite: 0,
      progress: 0,
      total: 0,
      staticStylesheet: 1
    });
    assert.equal(progressStates.warnings.length, 7);
    assert.ok(progressStates.warnings.every((warning) => warning.code === "PROGRESS_THUMBNAIL_RENDER_SKIPPED"));
    assert.ok(progressStates.timings.imageMountMs >= 200 && progressStates.timings.imageMountMs < 3000);
    assert.ok(progressStates.timings.loadMoreMountMs > 0 && progressStates.timings.loadMoreMountMs < 3000);
    assert.equal(
      progressStates.pipeline.postRender.filter((stage) => stage.name === "stored-progress-thumbnails").length,
      1
    );
    assert.deepEqual(
      progressStates.pipeline.postRender.find((stage) => stage.name === "stored-progress-thumbnails"),
      { name: "stored-progress-thumbnails", order: 300, required: true }
    );
    assert.equal(progressStates.pipeline.mount.filter((stage) => stage.name === "common-mount").length, 1);
    assert.deepEqual(progressStates.pipeline.postRender.filter(stage => stage.name === "recent-posts"),
      [{ name: "recent-posts", order: 350, required: false }]);
    for (const state of ["filterIdle", "filterHover", "filterFocus", "filterActive", "filterActiveHover", "filterActiveFocus", "starIdle", "starHover", "starFocus", "starFavorite", "starFavoriteHover", "starFavoriteFocus"]) {
      for (const side of ["left", "right"]) {
        assert.equal(favorite[state].viewportClip[side], 0, `${state} ${side} clip at ${entry.requestedTheme} ${entry.requestedWidth}px`);
      }
    }
    if (entry.requestedWidth === 390) {
      assert.ok(Math.abs(favorite.toolbar.rect.width - favorite.filterIdle.rect.width) <= 1, "390px favorite filter must fill its toolbar");
    }
    for (const group of ["originLinks", "downloads", "appendControls", "managementControls", "favorites", "thumbnails"]) {
      for (const item of entry.elements[group]) {
        assert.equal(item.viewportClip.left, 0, `${group} left clip at ${entry.requestedWidth}px`);
        assert.equal(item.viewportClip.right, 0, `${group} right clip at ${entry.requestedWidth}px`);
      }
    }
    if (entry.requestedWidth === 390) {
      for (const row of entry.elements.versionRows) {
        assert.ok(row.scrollWidth <= row.clientWidth + 1, `${row.dataVersionId} row overflows horizontally at ${entry.requestedTheme} 390px`);
      }
    }
    assert.equal(entry.lifecycleGeometry.length, lifecycleExpectations.size);
    for (const badge of entry.lifecycleGeometry) {
      const expected = lifecycleExpectations.get(badge.dataVersionId);
      assert.ok(expected, `unexpected lifecycle fixture ${badge.dataVersionId}`);
      assert.ok(badge.className.includes(expected[0]), `${badge.dataVersionId} lifecycle class changed`);
      assert.equal(badge.text, expected[1], `${badge.dataVersionId} lifecycle text changed`);
      assert.equal(badge.whiteSpace, "nowrap", `${badge.dataVersionId} badge text must stay on one line`);
      assert.ok(badge.scrollWidth <= badge.clientWidth + 1, `${badge.dataVersionId} badge text clips horizontally`);
      assert.ok(badge.scrollHeight <= badge.clientHeight + 1, `${badge.dataVersionId} badge text clips vertically`);
      for (const side of ["left", "right", "top", "bottom"]) {
        assert.ok(badge.viewportClip[side] <= 1, `${badge.dataVersionId} viewport ${side} clip at ${entry.requestedTheme} ${entry.requestedWidth}px`);
      }
      if (entry.requestedWidth === 390) {
        for (const [selector, container] of Object.entries(badge.containers)) {
          for (const side of ["left", "right", "top", "bottom"]) {
            assert.ok(container.clip[side] <= 1, `${badge.dataVersionId} ${selector} ${side} clip at ${entry.requestedTheme} ${entry.requestedWidth}px`);
          }
        }
      }
      const title = badge.containers[".version-title-line"];
      const group = badge.containers[".version-state-badges"];
      if (entry.requestedWidth === 390) {
        assert.equal(title.flexWrap, "wrap", `${badge.dataVersionId} mobile title line must wrap`);
        assert.equal(group.flexWrap, "wrap", `${badge.dataVersionId} mobile badge group must wrap`);
        assert.equal(group.flexBasis, "100%", `${badge.dataVersionId} mobile badge group must use a new flex line`);
        assert.equal(group.minWidth, "0px", `${badge.dataVersionId} mobile badge group min-width changed`);
      } else {
        assert.equal(title.flexWrap, "wrap", `${badge.dataVersionId} title line must allow long chart names`);
        assert.equal(group.flexWrap, "wrap", `${badge.dataVersionId} badges must fit their column`);
        assert.equal(group.flex, "0 1 auto", `${badge.dataVersionId} badge group must shrink before overflow`);
      }
    }
    const manual = entry.lifecycleGeometry.find((badge) => badge.dataVersionId === "version-manual");
    assert.match(manual.containers[".version-state-badges"].text, /没譜面/);
  }
  const detailRerender = snapshot.detailRerender;
  const expectedSelection = { chartId: "chart-audit", versionId: "version-tombstoned" };
  assert.deepEqual(detailRerender.before.selection, expectedSelection);
  assert.equal(detailRerender.before.cardCount, 1);
  assert.equal(detailRerender.before.versionCount, versions.length);
  assert.equal(detailRerender.before.activeLayout.horizontalOverflow, false);
  assert.equal(detailRerender.appendResult, true);
  assert.deepEqual(detailRerender.afterAppend.selection, expectedSelection);
  assert.equal(detailRerender.afterAppend.cardCount, 1);
  assert.equal(detailRerender.afterAppend.versionCount, versions.length);
  assert.equal(detailRerender.afterAppend.targetCount, 1);
  assert.equal(detailRerender.afterAppend.statusText, "\u6295\u7a3f\u3057\u307e\u3057\u305f\u3002");
  assert.equal(detailRerender.afterAppend.statusSuccess, true);
  assert.equal(detailRerender.afterAppend.renderedCount, 1);
  assert.deepEqual(detailRerender.afterAppend.activeLayout, detailRerender.before.activeLayout);
  assert.equal(detailRerender.managementResult, true);
  assert.deepEqual(detailRerender.afterManagement.selection, expectedSelection);
  assert.equal(detailRerender.afterManagement.cardCount, 1);
  assert.equal(detailRerender.afterManagement.versionCount, versions.length);
  assert.equal(detailRerender.afterManagement.targetCount, 1);
  assert.equal(detailRerender.afterManagement.renderedCount, 2);
  assert.equal(detailRerender.afterManagement.horizontalOverflow, false);
  assert.deepEqual(detailRerender.afterManagement.activeLayout, detailRerender.before.activeLayout);
  for (const value of [detailRerender.afterAppend.url, detailRerender.afterManagement.url]) {
    const url = new URL(value);
    assert.equal(url.pathname, "/index.html");
    assert.equal(url.searchParams.get("chartId"), "chart-audit");
    assert.equal(url.searchParams.get("versionId"), expectedSelection.versionId);
    assert.equal(url.hash, "#list");
  }
  for (const entry of snapshot.compact.matrix) {
    assert.equal(entry.counts.compactRows, compactItems.length);
    assert.equal(entry.counts.compactLinks, compactItems.length);
    assert.equal(entry.counts.compactComments, compactItems.length);
    assert.equal(entry.counts.commentPreviews, 2);
    assert.equal(entry.counts.latestCommentPreviews, 2);
    assert.ok(entry.counts.originLinks > 0 && entry.counts.originLinks < compactItems.length);
    assert.equal(entry.counts.downloads, compactItems.length);
    if (entry.requestedWidth >= 1180) {
      for (const [name, alignment] of Object.entries(entry.columnAlignment || {})) {
        assert.ok(alignment, `${name} compact alignment is missing at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        assert.ok(alignment.xDifference <= 2, `${name} compact heading x differs by ${alignment.xDifference}px at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        assert.ok(alignment.widthDifference <= 2, `${name} compact heading width differs by ${alignment.widthDifference}px at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        if (["meta", "progress", "comment", "actions"].includes(name)) {
          assert.ok(alignment.visualDifference <= 8, `${name} compact heading visual alignment differs by ${alignment.visualDifference}px at ${entry.requestedTheme} ${entry.requestedWidth}px`);
        }
      }
    }
    for (const row of entry.elements.compactRows) {
      assert.ok(row.scrollWidth <= row.clientWidth + 1, `compact row overflows at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    }
    for (const links of entry.elements.compactLinks) {
      assert.ok(links.scrollWidth <= links.clientWidth + 1, `compact link actions overflow at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    }
    for (const preview of entry.elements.commentPreviews) {
      assert.ok(preview.parentClip.left <= 1 && preview.parentClip.right <= 1, `compact comment preview escapes its column at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    }
    const hiddenCommentRows = entry.densityRows.filter((row) => row.commentHidden);
    assert.equal(hiddenCommentRows.length, 2, `compact empty comment regions changed at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    assert.ok(hiddenCommentRows.every((row) => row.commentHeight === 0), `compact empty comments retain height at ${entry.requestedTheme} ${entry.requestedWidth}px`);
    for (const row of entry.densityRows) {
      assertCommentAndActionBalance(entry, row);
      assert.equal(row.actionsContained, true, `compact actions escape row at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      assert.equal(row.managementContained, true, `compact delete button escapes row at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      assert.ok(row.authorPreviewLines <= 2.1, `compact author comment exceeds two lines at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      assert.ok(row.latestPreviewLines <= 1.1, `compact latest comment exceeds one line at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      if (entry.requestedWidth >= 1024 && row.actionControlCount >= 2) {
        assert.equal(row.actionLineCount, 2, `compact actions are not exactly two lines at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      } else {
        assert.ok(row.actionLineCount <= 3, `compact mobile actions exceed three lines at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      }
      assert.equal(row.clippedName, false, `list name clipped at ${entry.requestedWidth}px ${row.versionId}`);
      if (entry.requestedWidth >= 1366) {
        const maximumHeight = Math.max(row.commentTextLength > 100 ? 140 : (row.hasComment ? 132 : 108), row.nameCellHeight + 23);
        assert.ok(row.height <= maximumHeight, `compact row height ${row.height}px exceeds ${maximumHeight}px at ${entry.requestedTheme} ${entry.requestedWidth}px ${row.versionId}`);
      }
    }
  }
  for (const detailEntry of snapshot.detail.matrix) {
    const compactEntry = snapshot.compact.matrix.find((entry) => entry.requestedTheme === detailEntry.requestedTheme
      && entry.requestedWidth === detailEntry.requestedWidth);
    assert.ok(compactEntry, `matching compact matrix entry is missing for ${detailEntry.requestedTheme} ${detailEntry.requestedWidth}px`);
    const detailRows = new Map(detailEntry.densityRows.map((row) => [row.versionId, row]));
    const compactRows = new Map(compactEntry.densityRows.map((row) => [row.versionId, row]));
    const progress99 = detailRows.get("version-depth-1");
    const completedDetail = detailRows.get("version-depth-2");
    const rejectedDetail = detailRows.get("version-depth-3");
    const completedCompact = compactRows.get("version-depth-2");
    const rejectedCompact = compactRows.get("version-depth-3");
    assert.equal(progress99?.progressText, "99%");
    assert.equal(progress99?.progressCompletedTone, false, `99% received completed tone at ${detailEntry.requestedTheme} ${detailEntry.requestedWidth}px`);
    for (const row of [completedDetail, rejectedDetail, completedCompact, rejectedCompact]) {
      assert.equal(row?.progressText, "100%");
      assert.equal(row?.progressCompletedTone, true, `confirmed 100% missed completed tone at ${detailEntry.requestedTheme} ${detailEntry.requestedWidth}px`);
    }
    assert.equal(completedDetail.progressBackgroundColor, rejectedDetail.progressBackgroundColor);
    assert.equal(completedCompact.progressBackgroundColor, rejectedCompact.progressBackgroundColor);
    assert.equal(completedDetail.progressBackgroundColor, completedCompact.progressBackgroundColor);
    assert.notEqual(progress99.progressBackgroundColor, completedDetail.progressBackgroundColor);
  }
  const errors = consoleMessages.filter((message) => message.type === "error" || message.type === "exception");
  const warnings = consoleMessages.filter((message) => message.type === "warning");
  assert.deepEqual(errors, [], "browser console errors must remain zero");
  assert.deepEqual(warnings, [], "unexpected browser console warnings must remain zero");
}

function reportKnownIssues(snapshot) {
  const white390 = findResult(snapshot.detail.matrix, "white", 390);
  const dark390 = findResult(snapshot.detail.matrix, "dark", 390);
  const themeAt1366 = themes.map((theme) => findResult(snapshot.detail.matrix, theme, 1366));
  if (dark390.known.appendStopped?.backgroundColor === white390.known.appendStopped?.backgroundColor
    || dark390.known.appendStopped?.backgroundColor === "rgb(238, 243, 241)") {
    throw new Error("KNOWN-CSS-003 regressed: dark append-stopped uses the fixed light background");
  }
  if (dark390.known.favoriteIdle?.color === white390.known.favoriteIdle?.color
    || dark390.known.favoriteIdle?.color === "rgb(182, 192, 201)") {
    throw new Error("KNOWN-CSS-004 regressed: dark favorite idle uses the fixed light color");
  }
  if (new Set(themeAt1366.map((entry) => entry.known.detailTarget?.backgroundColor)).size === 1
    || dark390.known.detailTarget?.backgroundColor === white390.known.detailTarget?.backgroundColor
    || dark390.known.detailTarget?.backgroundColor === "rgb(233, 246, 241)") {
    throw new Error("KNOWN-CSS-005 regressed: dark detail target uses the fixed light background");
  }
}

function isAllowedMobileLayoutDifference(location) {
  const match = location.match(/^detail\[(\d+)\]\.(.*)$/);
  if (!match || Number(match[1]) % widths.length !== 0) return false;
  const rest = match[2];
  if (rest.startsWith("lifecycleGeometry")) return true;
  if (/^known\.(pendingViewportClip|processingViewportClip)$/.test(rest)) return true;
  if (/^elements\.[^.]+\[\d+\]\.(rect\.(left|right)|parentRect\.width|parentClip\.(left|right)|viewportClip\.(left|right))$/.test(rest)) return true;
  if (/^elements\.[^.]+\[\d+\]\.parentRect\.height$/.test(rest)) return true;
  if (/^elements\.versionRows\[\d+\]\.(height|clientHeight|scrollHeight|scrollWidth|rect\.height|parentRect\.height)$/.test(rest)) return true;
  if (/^elements\.lifecycle\[\d+\]\.(rect\.(left|right)|parentRect|viewportClip)$/.test(rest)) return true;
  return false;
}

function isAllowedDetailPresentationDifference(location, key) {
  const match = location.match(/^detail\[(\d+)\]\.detailPresentation\.(.*)$/);
  if (!match) return false;
  const path = match[2];
  const colorKeys = new Set([
    "backgroundColor", "visibleBackgroundColor", "surroundingBackgroundColor", "color", "borderColor", "outline", "outlineColor",
    "contrastRatio", "borderContrastRatio", "outlineContrastRatio", "boxShadow", "accent", "border",
    "accentContrastRatio", "textContrastRatio"
  ]);
  if (colorKeys.has(key)) return true;
  const isMobile = Number(match[1]) % widths.length === 0;
  if (isMobile && /^targets\.[^.]+\.badge$/.test(path) && (key === "top" || key === "favoriteOverlap")) {
    return true;
  }
  if (isMobile && /^targets\.[^.]+\.badge\.viewportClip$/.test(path) && (key === "top" || key === "bottom")) {
    return true;
  }
  return false;
}

function compareValues(expected, actual, location = "snapshot") {
  if (isAllowedMobileLayoutDifference(location)) return;
  if (typeof expected === "number" && typeof actual === "number") {
    assert.ok(Math.abs(expected - actual) <= tolerance, `${location}: ${expected} != ${actual}`);
    return;
  }
  if (Array.isArray(expected)) {
    assert.equal(Array.isArray(actual), true, `${location} must remain an array`);
    assert.equal(actual.length, expected.length, `${location} length changed`);
    expected.forEach((value, index) => compareValues(value, actual[index], `${location}[${index}]`));
    return;
  }
  if (expected && typeof expected === "object") {
    assert.ok(actual && typeof actual === "object", `${location} must remain an object`);
    for (const key of Object.keys(expected)) {
      if (key === "navigationDurationMs") continue;
      if (key === "overlay") continue;
      if ((key === "top" || key === "bottom") && location.endsWith(".rect")) continue;
      const detailIndex = Number(location.match(/^detail\[(\d+)\]/)?.[1] ?? -1);
      const isDark = detailIndex >= themes.indexOf("dark") * widths.length;
      const isStoppedControl = expected.className?.split(/\s+/).includes("append-policy-disabled-button");
      const isDetailTargetRow = expected.className?.split(/\s+/).includes("is-detail-target");
      const isStoppedSummary = /\.known\.appendStopped$/.test(location);
      const isStoppedInteraction = /\.controlInteractions\.appendStopped\.(?:hover|focusVisible|active)$/.test(location);
      const isFavoriteStyle = /\.(?:elements\.favorites\[\d+\]|known\.favoriteIdle|favoriteInteractions\.(?:filter(?:Idle|Hover|Focus|Active(?:Hover|Focus)?)|star(?:Idle|Hover|Focus|Favorite(?:Hover|Focus)?)))$/.test(location);
      const isProgressImageWrap = /\.(?:elements\.imageWraps\[\d+\]|progressThumbnailStates\.[^.]+\.wrap)$/.test(location);
      const isProgressEmptyState = /\.progressThumbnailStates\.(?:errorEmpty|invalidUrl)$/.test(location);
      const favoriteStyleChanges = new Set([
        "backgroundColor", "visibleBackgroundColor", "surroundingBackgroundColor", "color", "borderColor",
        "outline", "outlineColor", "contrastRatio", "borderContrastRatio", "outlineContrastRatio", "boxShadow"
      ]);
      const changedInAllThemes = new Set(["color", "contrastRatio", "outline", "outlineColor"]);
      const changedInDark = new Set(["backgroundColor", "borderColor", "boxShadow", "borderContrastRatio"]);
      if ((isStoppedControl || isStoppedSummary || isStoppedInteraction)
        && (changedInAllThemes.has(key) || (isDark && changedInDark.has(key)))) {
        continue;
      }
      if (isAllowedDetailPresentationDifference(location, key)) continue;
      if (/^detail\[\d+\]\.known\.detailTarget$/.test(location) && key === "backgroundColor") continue;
      if (isDetailTargetRow && new Set([
        "backgroundColor", "visibleBackgroundColor", "boxShadow", "contrastRatio",
        "outline", "outlineColor", "outlineContrastRatio"
      ]).has(key)) continue;
      if (isFavoriteStyle && favoriteStyleChanges.has(key)) continue;
      if (location.endsWith(".favoriteInteractions.runtimeStyles") && key === "favorite") continue;
      if (location.endsWith(".favoriteInteractions.runtimeStyles") && (key === "progress" || key === "total")) continue;
      if (location.endsWith(".progressThumbnailStates.runtimeStyles") && (key === "progress" || key === "total")) continue;
      if (isProgressEmptyState && key === "valueColor") continue;
      if (isDark && isProgressImageWrap && new Set([
        "backgroundColor", "borderColor", "contrastRatio", "borderContrastRatio"
      ]).has(key)) continue;
      if (location.endsWith(".favoriteInteractions.behavior.storageAfterAdd.version-active") && key === "favoritedAt") continue;
      if (location === "detailRerender" && key === "url") continue;
      if (/^detailRerender\.(?:afterAppend|afterManagement)$/.test(location) && key === "url") continue;
      compareValues(expected[key], actual[key], `${location}.${key}`);
    }
    return;
  }
  assert.equal(actual, expected, `${location} changed`);
}

function rowHeightDeltas(baseline, snapshot) {
  const ids = ["version-grace", "version-manual", "version-immediate", "version-processing", "version-tombstoned", "version-deleted"];
  return themes.flatMap((theme) => widths.map((width) => {
    const before = baseline.detail.find((entry) => entry.requestedTheme === theme && entry.requestedWidth === width);
    const after = snapshot.detail.find((entry) => entry.requestedTheme === theme && entry.requestedWidth === width);
    return {
      theme,
      width,
      rows: Object.fromEntries(ids.map((id) => {
        const beforeRow = before.elements.versionRows.find((row) => row.dataVersionId === id);
        const afterRow = after.elements.versionRows.find((row) => row.dataVersionId === id);
        return [id, Number((afterRow.rect.height - beforeRow.rect.height).toFixed(3))];
      }))
    };
  }));
}

async function run() {
  const interactionCharts = [
    { ...chartEntry, versions: [versions[0]] },
    { ...chartEntry, chart: { id: "chart-summary", chartId: "chart-summary", name: "区間のみ" },
      versions: [{ ...versions[0], id: "version-summary", versionId: "version-summary", miniView: { available: false } }] },
    ...recentHistoryFixtures()
  ];
  const homeRequests = [];
  const homeCharts = Array.from({ length: 65 }, (_, i) => {
    const id = "batch-" + i;
    // Even indices have a completed update, a completed base or a rejected base.
    // Odd indices are unfinished, including unfinished updates and hidden completions.
    const root = createVersion(id + "-base", {
      parentVersionId: null, branchPath: "root", progressMap: null, progress: i % 6 === 2 ? 100 : 50, isRejected: i % 6 === 4
    });
    const versions = [root];
    if (i % 3 === 0 || i % 6 === 1) versions.push(createVersion(id + "-update", {
      parentVersionId: root.id, branchPath: "root/a", progressMap: null, hidden: i % 6 === 1,
      progress: i % 6 === 3 ? 50 : 100
    }));
    return { song: { id: "song-" + id, title: "読み込み試験", artist: "作曲者" }, chart: { id, name: id }, versions };
  });
  const apiServer = createApiServer(homeCharts, homeRequests);
  const staticServer = createStaticServer();
  let chrome = null;
  let cdp = null;
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "bms-css-r4b2a-browser-"));
  try {
    await listen(apiServer, apiPort);
    const staticPort = await listen(staticServer, 0);
    const debuggerPort = await availablePort();
    chrome = childProcess.spawn(browserExecutable(), [
      "--headless=new",
      "--disable-gpu",
      "--disable-features=OverlayScrollbar",
      "--disable-overlay-scrollbar",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${debuggerPort}`,
      `--user-data-dir=${profileDir}`,
      "about:blank"
    ], { stdio: "ignore", windowsHide: true });
    const debuggerUrl = await waitForDebugger(debuggerPort);
    cdp = new CdpConnection(debuggerUrl);
    await cdp.open();
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Log.enable", {}, sessionId);
    await cdp.send("DOM.enable", {}, sessionId);
    await cdp.send("CSS.enable", {}, sessionId);
    const consoleMessages = [];
    cdp.on((message) => {
      if (message.sessionId !== sessionId) return;
      if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
        consoleMessages.push({ type: message.params.type, text: message.params.args.map((arg) => arg.value || arg.description || "").join(" ") });
      }
      if (message.method === "Runtime.exceptionThrown") {
        consoleMessages.push({ type: "exception", text: message.params.exceptionDetails?.text || "runtime exception" });
      }
      if (message.method === "Log.entryAdded" && ["error", "warning"].includes(message.params.entry?.level)) {
        consoleMessages.push({ type: message.params.entry.level, text: message.params.entry.text, file: message.params.entry.url?.split("?")[0] });
      }
    });

    await checkRecentBatches(cdp, sessionId, staticPort, homeRequests, homeCharts);
    await checkRecentBundle(cdp, sessionId, staticPort, homeCharts);
    homeCharts.splice(0, homeCharts.length, ...interactionCharts);
    await checkRecentHome(cdp, sessionId, staticPort);
    await checkUnifiedDetail(cdp, sessionId, staticPort);
    homeCharts.length = 0;
    await checkCatalogRows(cdp, sessionId, staticPort);
    console.log("css browser phase: recent inline details, range preview and quick upload complete");
    // A withdrawn selection retains the complete status tree, including active
    // siblings. Exercise that fallback with the same production scripts loaded.
    const detailUrl = `http://127.0.0.1:${staticPort}/index.html?chartId=chart-audit&versionId=version-tombstoned#list`;
    const navigationStart = process.hrtime.bigint();
    await cdp.send("Page.navigate", { url: detailUrl }, sessionId);
    await waitFor(cdp, sessionId, `document.querySelectorAll(".version-row").length === ${versions.length}
      && document.querySelectorAll(".thumbnail-cell .progress-thumbnail").length >= 5
      && document.querySelectorAll(".progress-thumbnail-image-wrap img.progress-thumbnail-image").length === 1
      && document.querySelectorAll(".progress-thumbnail.has-progress-image.is-image-loaded").length === 1
      && !document.querySelector("#progress-image-thumbnail-style")
      && !document.querySelector("#favoriteListStyles")
      && [...document.styleSheets].some((sheet) => sheet.href && new URL(sheet.href).pathname.endsWith("/favorites-list.css"))
      && [...document.styleSheets].some((sheet) => sheet.href && new URL(sheet.href).pathname.endsWith("/progress-thumbnail-list.css"))`, "detail fixture");
    await waitFor(cdp, sessionId, 'document.querySelector("#selectedChartCardSlot .version-row.is-detail-target")?.offsetHeight > 0', "withdrawn target fallback");
    assert.deepEqual(await evaluate(cdp, sessionId, `(() => {
      const row = document.querySelector("#selectedChartCardSlot .is-detail-target");
      return [row.dataset.versionId, row.querySelectorAll(".rc-copy, .rc-download, .append-version-button").length,
        document.querySelectorAll("#selectedChartCardSlot .rc-entry").length];
    })()`), ["version-tombstoned", 0, 0]);
    console.log("css browser phase: detail fixture ready, unavailable fallback passed");
    await installControlFixtures(cdp, sessionId);
    const mineMiniView = await captureMineMiniViewRegression(cdp, sessionId);
    console.log("css browser phase: mine miniview complete");
    const detailNavigationMs = Number(process.hrtime.bigint() - navigationStart) / 1e6;
    const detail = await captureMatrix(cdp, sessionId, "detail");
    console.log("css browser phase: detail matrix complete");
    const progressDragHint = await captureProgressDragHintInteractions(cdp, sessionId);
    console.log("css browser phase: progress drag hint complete");
    const versionComments = await captureVersionCommentInteractions(cdp, sessionId);
    console.log("css browser phase: version comments complete");
    const detailRerender = await captureDetailRerenderRegression(cdp, sessionId);
    console.log("css browser phase: detail rerender complete");
    const appendDropFileReveal = await captureAppendDropFileRevealRegression(cdp, sessionId);
    console.log("css browser phase: append drop file reveal complete");
    const postFormPointerUi = await capturePostFormPointerUi(cdp, sessionId);
    console.log("css browser phase: post form matrix complete");

    const compactNavigationStart = process.hrtime.bigint();
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${staticPort}/list.html?q=legacy` }, sessionId);
    await waitFor(cdp, sessionId, `document.querySelectorAll(".compact-version-row").length === ${compactItems.length}`, "compact fixture");
    console.log("css browser phase: legacy response fallback fixture ready");
    const compactNavigationMs = Number(process.hrtime.bigint() - compactNavigationStart) / 1e6;
    const compact = await captureMatrix(cdp, sessionId, "compact");
    await checkSupportingPages(cdp, sessionId, staticPort);

    const snapshot = {
      format: "bms-css-r4b2a-v1",
      fixture: { chartCount: 1, versionCount: versions.length, compactCount: compactItems.length },
      detail: detail.matrix,
      mineMiniView,
      progressDragHint,
      versionComments,
      detailRerender,
      appendDropFileReveal,
      postFormPointerUi,
      compact: compact.matrix
    };
    const wrapped = { detail: { matrix: detail.matrix }, detailRerender, compact: { matrix: compact.matrix } };
    assertPageInvariants(wrapped, consoleMessages);
    reportKnownIssues(wrapped);

    if (writeSnapshotPath) {
      fs.writeFileSync(path.resolve(writeSnapshotPath), `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
    }
    if (compareSnapshotPath) {
      const baseline = JSON.parse(fs.readFileSync(path.resolve(compareSnapshotPath), "utf8"));
      assert.equal(baseline.format, snapshot.format);
      compareValues(baseline.fixture, snapshot.fixture, "fixture");
      compareValues(baseline.detail, snapshot.detail, "detail");
      compareValues(baseline.detailRerender, snapshot.detailRerender, "detailRerender");
      compareValues(baseline.compact, snapshot.compact, "compact");
      console.log(`css browser row height deltas: ${JSON.stringify(rowHeightDeltas(baseline, snapshot))}`);
    }

    const totalMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const timingSummary = (key) => {
      const values = detail.matrix.map((entry) => entry.progressThumbnailStates.timings[key]);
      return {
        min: Number(Math.min(...values).toFixed(1)),
        average: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)),
        max: Number(Math.max(...values).toFixed(1))
      };
    };
    console.log(`css browser regression: ${detail.matrix.length} detail + ${compact.matrix.length} compact + ${postFormPointerUi.matrix.length} post-form theme/width conditions, append drop reveal, and version comment interactions passed`);
    console.log(JSON.stringify({
      detailNavigationMs: Number(detailNavigationMs.toFixed(1)),
      compactNavigationMs: Number(compactNavigationMs.toFixed(1)),
      computedStyleMs: Number((detail.computedCaptureMs + compact.computedCaptureMs).toFixed(1)),
      imageMountMs: timingSummary("imageMountMs"),
      loadMoreMountMs: timingSummary("loadMoreMountMs"),
      totalMs: Number(totalMs.toFixed(1)),
      consoleErrors: 0,
      consoleWarnings: 0
    }));
  } finally {
    cdp?.close();
    if (chrome && chrome.exitCode === null) {
      chrome.kill();
      await Promise.race([
        new Promise((resolve) => chrome.once("exit", resolve)),
        new Promise((resolve) => setTimeout(resolve, 1500))
      ]);
    }
    await Promise.allSettled([closeServer(apiServer), closeServer(staticServer)]);
    fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  }
}

run().catch((error) => {
  console.error(`css browser regression failed: ${error.stack || error.message || error}`);
  process.exitCode = 1;
});

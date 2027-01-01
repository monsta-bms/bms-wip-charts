"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createHash, webcrypto } = require("node:crypto");
const vm = require("node:vm");
const posts = require("../docs/recent-posts.js");
const ir = require("../docs/recent-ir.js");
const model = require("../docs/version-ui-model.js");

const chartId = "chart_01234567-89ab-cdef-0123-456789abcdef";
const versionId = "version_fedcba98-7654-3210-fedc-ba9876543210";
const md5 = "1234567890abcdef".repeat(2);
const sha256 = "abcde123".repeat(8);
const file = { name: "test.bme", downloadUrl: "/api/files/file_ABC", sha256 };
const active = { id: versionId, lifecycleStatus: "active", allowAppend: true, downloadBlocked: false, file, md5 };
const build = v => model.buildVersionUiModel(v, { workerBaseUrl: "http://localhost:8788" });
const url = (key, v = active) => ir.urlFor(key, chartId, v, build(v));

test("failed append preserves rows and details, failed replacement removes stale controls", () => {
  const listeners = {};
  let hasRow = true;
  const elements = {
    chartList: { querySelector: () => hasRow ? {} : null },
    recentColumns: { hidden: false },
    recentCount: { textContent: "10曲" },
    recentDetails: { open: true, addEventListener() {}, close() { this.open = false; } }
  };
  const document = { getElementById: key => elements[key], querySelector: () => null };
  const window = {
    BmsChartRenderPipeline: { registerPostRenderStage() {} },
    addEventListener(key, callback) { listeners[key] = callback; }
  };
  vm.runInNewContext(readFileSync(join(__dirname, "../docs/recent-posts.js"), "utf8"), { document, window });
  listeners["chart-list-load-settled"]({ detail: { append: true } });
  assert.equal(elements.recentDetails.open, true);
  assert.equal(elements.recentColumns.hidden, false);
  assert.equal(elements.recentCount.textContent, "10曲");
  hasRow = false;
  listeners["chart-list-load-settled"]({ detail: { append: false } });
  assert.equal(elements.recentDetails.open, false);
  assert.equal(elements.recentColumns.hidden, true);
  assert.equal(elements.recentCount.textContent, "");
});

test("song data takes precedence and an embedded chart name only appears once", () => {
  const entry = { song: { title: "ABC", artist: "artist" }, chart: { name: "[original]" } };
  const version = { title: "ABC [hard]", artist: "artist / charter", chartName: "[hard]" };
  const expected = { title: "ABC", artist: "artist", name: "[hard]", label: "ABC [hard]" };
  assert.deepEqual(posts.description(entry, version), expected);
  assert.deepEqual(posts.description({}, { ...version, artist: "artist" }), expected);
  assert.equal(posts.description({}, { title: "ABC[hard]", chartName: "[hard]" }).label, "ABC [hard]");
  assert.equal(posts.description(entry, { chartName: "無し" }).label, "ABC");
  assert.equal(posts.description(entry, { chartName: "C" }).label, "ABC C");
  assert.equal(posts.description(entry, {}).label, "ABC [original]");
});

test("latest visible version, stable ties and Japanese calendar date", () => {
  const item = (id, date, flags = {}) => ({ version: { id }, date, model: build({ ...active, id, ...flags }) });
  const list = [item("a", 1), item("b", 1), item("c", 0), item("d", 2, { hidden: true })];
  assert.equal(posts.latest(list).version.id, "b");
  assert.equal(posts.latest(list.slice(-1)), undefined);
  assert.equal(list[0].version.id, "a");
  assert.equal(posts.dateLabel(new Date("2026-12-31T15:00:00Z")), "2027/01/01");
  assert.equal(posts.dateLabel(null), "");
});

test("home heading stays with the source chart while sibling and nested updates keep their identities", () => {
  const make = (id, parentVersionId, branchPath, date, visible = true) =>
    ({ version: { id, parentVersionId, branchPath }, date, model: { canShowActions: visible } });
  const base = make("base", null, "root", 1);
  const branch = make("a", "base", "root/a", 2);
  const next = make("b", "base", "root/b", 3);
  const child = make("nested", "a", "root/a/a", 4);
  const hidden = make("private", "base", "root/c", 5, false);
  const plan = posts.versionPlan([branch, base, child, next, hidden]);
  assert.equal(plan.first, base);
  assert.equal(plan.root, base);
  assert.deepEqual(plan.rest, [branch, child, next]);
  assert.deepEqual(plan.changes, plan.rest);
  assert.equal(plan.newest, child);
  assert.equal(posts.versionPlan([base, hidden]).changes.length, 0);
  const orphan = posts.versionPlan([hidden, child, next]);
  assert.equal(orphan.root, undefined);
  assert.equal(orphan.first, child);
  assert.deepEqual(orphan.rest, [next]);
  assert.deepEqual(orphan.changes, [child, next]);
  assert.equal(posts.versionPlan([hidden]).first, undefined);
});

test("completion is available for a visible rejected chart or a visible 100% chart in any branch", () => {
  const item = overrides => ({ model: build({ ...active, progress: 42, ...overrides }) });
  const first = item({}), partial = item({ progress: 99 });
  assert.equal([first, partial].some(posts.isFinished), false);
  assert.equal([first, item({ progress: 100, completed: false })].some(posts.isFinished), true);
  assert.equal(posts.isFinished(item({ isRejected: true })), true);
  assert.equal(posts.isFinished(item({ hidden: true, isRejected: true, progress: 100 })), false);
  assert.equal(posts.isFinished(item({ publicActionsHidden: true, progress: 100 })), false);
  assert.equal(posts.isFinished(item({ progress: null })), false);
});

test("the bundle and the filled DL button require the same available, public, finished version", () => {
  const eligible = overrides => posts.greenDownload({ model: build({ ...active, progress: 100, ...overrides }) });
  assert.equal(eligible({}), true);
  assert.equal(eligible({ isRejected: true, progress: 29 }), true);
  for (const flags of [{ progress: 99 }, { progress: 70, completed: true }, { downloadBlocked: true },
    { downloadAvailable: false }, { withdrawalDownloadBlocked: true }, { hidden: true }, { publicActionsHidden: true },
    { publicDataRedacted: true }, { file: null }, { file: { downloadUrl: "https://other.invalid/api/files/x" } }]) {
    assert.equal(eligible(flags), false, JSON.stringify(flags));
  }
});

function zipHelper() {
  const window = { zip: require("../docs/vendor/zip.min.js") };
  vm.runInNewContext(readFileSync(join(__dirname, "../docs/zip-bms-reader.js"), "utf8"),
    { document: { baseURI: "https://example.org/" }, window, URL, Blob, crypto: webcrypto });
  return { helper: window.BmsZipReader, lib: window.zip };
}

test("direct download preserves the score, extracts ZIP uploads and excludes all other members", async () => {
  const { helper, lib } = zipHelper();
  const bytes = new Uint8Array([35, 84, 73, 84, 76, 69, 32, 0x82, 0xa0, 13, 10]);
  const raw = new Blob([bytes]);
  const writer = new lib.ZipWriter(new lib.BlobWriter(), { useWebWorkers: false, level: 0 });
  await writer.add("subdir/差分名.bml", new lib.Uint8ArrayReader(bytes));
  await writer.add("notes.txt", new lib.TextReader("not a score"));
  const archived = await writer.close();
  for (const [name, blob, expected] of [["妹 [地力].bms", raw, "妹 [地力].bms"],
    ["dir/CON.bme", raw, "_CON.bme"], ["投稿.zip", archived, "差分名.bml"]]) {
    const file = { name, size: blob.size, sha256: hash(Buffer.from(await blob.arrayBuffer())) };
    const output = await helper.loadChartFile(file, () => blob);
    assert.equal(output.name, expected);
    assert.deepEqual(new Uint8Array(await output.blob.arrayBuffer()), bytes);
    await assert.rejects(helper.loadChartFile({ ...file, sha256: hash("changed") }, () => blob), { code: "ZIP_MISMATCH" });
    await assert.rejects(helper.loadChartFile({ ...file, size: file.size + 1 }, () => blob), { code: "ZIP_SIZE" });
  }
});

test("bundle flattens ZIP uploads, prevents file collisions, and keeps binary score bytes intact", async () => {
  const { helper, lib } = zipHelper();
  const score = new Uint8Array([35, 84, 73, 84, 76, 69, 32, 0x82, 0xa0, 13, 10]);
  const writer = new lib.ZipWriter(new lib.BlobWriter(), { useWebWorkers: false, level: 0 });
  await writer.add("nested/同名.bms", new lib.Uint8ArrayReader(score));
  await writer.add("nested/readme.txt", new lib.TextReader("not a score"));
  const zipped = await writer.close();
  const files = [];
  for (const name of ["同名.bms", "nested.ZIP", "../CON:*?.bme", "別名.bml"]) {
    const blob = name.endsWith("ZIP") ? zipped : new Blob([score]);
    files.push({ name, blob, size: blob.size, sha256: hash(Buffer.from(await blob.arrayBuffer())) });
  }
  const output = await helper.createChartArchive("テスト", files, file => file.blob);
  assert.equal(output.name, "テスト_完成版_4譜面.zip");
  const reader = new lib.ZipReader(new lib.BlobReader(output.blob), { useWebWorkers: false });
  try {
    const entries = await reader.getEntries();
    assert.deepEqual(entries.map(e => e.filename), ["01_同名.bms", "02_同名.bms", "03_CON___.bme", "04_別名.bml"]);
    for (const entry of entries) {
      assert.deepEqual(await entry.getData(new lib.Uint8ArrayWriter(), { checkSignature: true }), score);
    }
  } finally {
    await reader.close();
  }
});

test("no archive on missing, oversized, changed, invalid or partially downloaded files", async () => {
  const { helper } = zipHelper();
  const blob = new Blob(["a"]);
  const file = { name: "1.bms", size: 1, sha256: hash("a") };
  const make = (files, read = () => blob) => helper.createChartArchive("test", files, read);
  await assert.rejects(make([]), { code: "ZIP_EMPTY" });
  await assert.rejects(make([{ ...file, size: 2 ** 21 + 1 }]), { code: "ZIP_METADATA" });
  await assert.rejects(make([file, { ...file, size: 2 }]), { code: "ZIP_SIZE" });
  await assert.rejects(make([file, { ...file, sha256: hash("b") }]), { code: "ZIP_MISMATCH" });
  await assert.rejects(make([{ ...file, name: "score.txt" }]), { code: "ZIP_INVALID_SCORE" });
  await assert.rejects(make([file, file], (_, index) => { if (index) throw new Error("offline"); return blob; }), /offline/);
});

test("tree lines span later siblings only, and never imply a parent that is missing or shown out of order", () => {
  const root = {}, a = { parent: root }, b = { parent: root }, c = { parent: a }, d = { parent: a };
  const deeper = { parent: c };
  const rows = posts.branchLayout(root, [a, c, deeper, d, b]);
  assert.deepEqual(rows.map(row => [row.depth, row.continues]), [[1, true], [2, true], [3, false], [2, false], [1, false]]);
  assert.deepEqual(rows.map(row => row.item), [a, c, deeper, d, b]);
  assert.deepEqual(rows.map(row => row.parent), [root, a, c, a, root]);
  assert.deepEqual(posts.branchLayout(root, []), []);
  const detached = posts.branchLayout(deeper, [a, c, b]);
  assert.equal(detached[0].parent, null);
  assert.equal(detached[1].parent, a);
  assert.equal(detached[2].parent, null);
  assert.equal(detached[0].continues, false);
});

test("disjoint, overlapping and invalid progress ranges", () => {
  const data = { schemaVersion: 2, blockMode: "standardized_measure",
    blocks: [0, -1, 4, 10, 3, 1].map(playNotes => ({ playNotes })),
    layers: [{ ranges: [[5, 5], [1, 2], [0, 1]] }, { ranges: [[1, 1], [3, 6], [-1, 3], [4, 3]] }] };
  const graph = posts.density(posts.parseMap(JSON.stringify(data)));
  assert.deepEqual(graph.notes, [0, 0, 4, 10, 3, 1]);
  assert.equal(graph.peak, 10);
  assert.equal(graph.used, 4);
  assert.deepEqual(graph.ranges, [[0, 3, ""], [5, 6, ""]]);
  assert.deepEqual(posts.density(data, [{ painted: true, fill: "#123456" }]), graph);
  assert.equal(posts.parseMap({ ...data, schemaVersion: 1 }), null);
  assert.equal(posts.parseMap({ ...data, blocks: [] }), null);
  assert.equal(posts.density(null), null);
});

test("shared layer colors keep exact boundaries, including gaps, empty measures and a repainted first block", () => {
  const map = { blocks: [0, 2, 7, 0, 0, 4, 3].map(playNotes => ({ playNotes })), layers: [] };
  const blocks = ["#E39D3C", "#2E8B57", "#2E8B57", null, "#2E8B57", "#4A90E2", "#4A90E2"]
    .map(fill => ({ painted: !!fill, fill }));
  const graph = posts.density(map, blocks);
  assert.equal(graph.used, 6);
  assert.equal(graph.peak, 7);
  assert.deepEqual(graph.ranges, [[0, 1, "#E39D3C"], [1, 3, "#2E8B57"], [4, 5, "#2E8B57"], [5, 7, "#4A90E2"]]);
});

test("IR choices use defaults, swap duplicates and discard corrupt preferences", () => {
  const defaults = ["bmsir", "stellaverse"];
  for (const value of [null, [], Array(2), "bad", ["minir", "minir"], ["__proto__", "mocha"], ["constructor", "bmz"]]) {
    assert.deepEqual(ir.selection(value), defaults);
  }
  assert.deepEqual(ir.change(defaults, 1, "bmsir"), ["stellaverse", "bmsir"]);
  assert.deepEqual(ir.change(["mocha", "rian"], 0, "rian"), ["rian", "mocha"]);
  assert.deepEqual(ir.change(defaults, 2, "mocha"), defaults);
  assert.deepEqual(ir.selection(null), defaults);
});

test("all seven IR routes use the intended chart identity", () => {
  const routes = {
    bmsir: "https://bms-ir.org/new/song?songmd5=",
    stellaverse: "https://ir.stellabms.xyz/charts/",
    mocha: "https://mocha-repository.info/songs/",
    rian: "https://rianir.link/ranking?md5=",
    bmz: "https://bmz-player.hyrorre.workers.dev/charts/",
    kaleid: "https://kaleidir.com/charts/"
  };
  for (const [key, base] of Object.entries(routes)) {
    assert.equal(url(key, { ...active, md5: md5.toUpperCase() }), base + md5);
    assert.equal(url(key, { ...active, md5: md5 + "/" }), "");
  }
  assert.equal(url("minir"), "https://www.gaftalk.com/minir/#/viewer/song/" + sha256 + "/0");
  assert.equal(url("minir", { ...active, file: { ...file, sha256: md5 } }), "");
  assert.equal(url("unknown"), "");
});

test("hidden and deleted versions never generate IR targets", () => {
  for (const flags of [{ lifecycleStatus: "processing" }, { lifecycleStatus: "deleted" }, { hidden: true },
    { publicDataRedacted: true }, { publicActionsHidden: true }, { lifecycleStatus: "unknown" }]) {
    for (const key of ["minir", "mocha"]) assert.equal(url(key, { ...active, ...flags }), "");
  }
  assert.equal(ir.urlFor("bmsir", chartId, active, build({ ...active, id: "another" })), "");
});

const zip = { ...active, file: { ...file, name: "test.ZIP" } };
test("MinIR for ZIP uses a same-site resolver only when downloads are permitted", () => {
  const target = "./recent-minir.html#chartId=" + chartId + "&versionId=" + versionId;
  assert.equal(url("minir", zip), target);
  assert.equal(url("minir", { ...zip, downloadBlocked: true }), "");
  assert.equal(url("minir", { ...zip, file: { ...zip.file, downloadUrl: "https://other.invalid/api/files/X" } }), "");
  assert.equal(ir.urlFor("minir", "../", zip, build(zip)), "");
  assert.ok(!target.includes(sha256));
});

const resolver = readFileSync(join(__dirname, "../docs/recent-minir.js"), "utf8");
const hash = data => createHash("sha256").update(data).digest("hex");
async function resolveFixture({ invalidId, blocked, mismatch, invalidZip, unavailable, referrer = "" } = {}) {
  const archive = Buffer.from("archive");
  const chart = Buffer.from("one single chart");
  const entry = { chart: { id: chartId }, versions: [{
    ...zip, downloadBlocked: Boolean(blocked),
    file: { ...zip.file, size: archive.length, sha256: mismatch ? sha256 : hash(archive) }
  }] };
  const requests = [];
  const status = {}, retry = { addEventListener() {} };
  const links = { backToVersion: { hidden: true }, backToResults: { href: "./list.html" } };
  const location = { hostname: "localhost", hash: invalidId ? "#chartId=bad" : url("minir", zip).split(".html")[1],
    replace(target) { this.target = target; } };
  let extracted = false;
  const sandbox = {
    window: { BmsVersionUiModel: model, BmsRecentIr: ir, BmsZipReader: {
      async extractSingleBms() {
        extracted = true;
        if (invalidZip) throw new Error("not a single chart");
        return { buffer: chart };
      }
    } },
    setTimeout, clearTimeout, location, AbortController, crypto: webcrypto, URL, URLSearchParams,
    document: { referrer, baseURI: "http://localhost/bms/recent-minir.html",
      getElementById: id => links[id], querySelector: id => id === "#retry" ? retry : status },
    async fetch(target, options) {
      requests.push([target, options]);
      if (requests.length === 1) return Response.json({ charts: [entry] }, { status: unavailable ? 404 : 200 });
      return new Response(archive);
    }
  };
  await vm.runInNewContext(resolver.replace("void resolve();", "return resolve();"), sandbox);
  for (const [target, options] of requests) {
    assert.equal(new URL(target).origin, "http://localhost:8788");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
  }
  return { target: location.target, retry: !retry.hidden, count: requests.length, extracted, chart, links };
}

test("a failed MinIR handoff returns only to this chart and our own search result", async () => {
  const result = await resolveFixture({ unavailable: true, referrer: "http://localhost/bms/list.html?q=search&sort=updated&other=ignore" });
  assert.equal(result.links.backToResults.href, "http://localhost/bms/list.html?q=search&sort=updated#version-" + versionId);
  assert.equal(result.links.backToVersion.href, "./index.html?chartId=" + chartId + "&versionId=" + versionId + "#list");
  assert.equal(result.links.backToVersion.hidden, false);
  for (const referrer of ["https://elsewhere.example/bms/list.html", "http://localhost/other/list.html", ""]) {
    const direct = await resolveFixture({ invalidId: true, referrer });
    assert.equal(direct.links.backToResults.href, "./list.html");
    assert.equal(direct.links.backToVersion.hidden, true);
  }
});

test("resolver checks archive integrity and redirects only with the inner chart hash", async () => {
  const result = await resolveFixture();
  assert.equal(result.target, ir.minirUrl(hash(result.chart)));
  assert.equal(result.count, 2);
  assert.ok(result.extracted && !result.retry);
  for (const [flag, count] of [["invalidId", 0], ["blocked", 1], ["unavailable", 1], ["mismatch", 2], ["invalidZip", 2]]) {
    const failed = await resolveFixture({ [flag]: true });
    assert.equal(failed.target, undefined, flag);
    assert.equal(failed.count, count, flag);
    assert.equal(failed.extracted, flag === "invalidZip", flag);
    assert.equal(failed.retry, flag !== "invalidId", flag);
  }
});

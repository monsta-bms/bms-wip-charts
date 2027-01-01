import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import wrangler from "wrangler";

const { createTestHarness, unstable_splitSqlQuery: splitSqlQuery } = wrangler;
const workerRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationFiles = [
  "0001_initial.sql",
  "0002_file_delete_and_rejected_rules.sql",
  "0003_progress_graph_fields.sql",
  "0004_origin_url.sql",
  "0005_version_chart_name.sql",
  "0006_append_policy.sql",
  "0007_version_withdrawals.sql",
  "0008_withdrawal_handling.sql",
  "0009_version_source_metadata.sql",
  "0010_security_hash_key_versions.sql",
  "0011_version_comments.sql"
];

async function importBundled(entryPoint) {
  const result = await build({
    entryPoints: [entryPoint],
    absWorkingDir: workerRoot,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    write: false,
    logLevel: "silent"
  });
  const source = result.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
}

const { handlePublicVersionListRoute } = await importBundled("src/routes/versionList.ts");
const harness = createTestHarness({
  root: workerRoot,
  workers: [{
    configPath: "wrangler.toml",
    vars: { ALLOWED_ORIGINS: "http://localhost" },
    secrets: {
      PASSWORD_HASH_SECRET: "isolated-list-password",
      ABUSE_HASH_SECRET: "isolated-list-abuse",
      WITHDRAWAL_IDEMPOTENCY_SECRET: "isolated-list-withdrawal",
      ADMIN_TOKEN: "isolated-list-admin"
    }
  }]
});

let env;
let sequence = 0;
let passed = 0;

async function applyMigrations() {
  for (const file of migrationFiles) {
    const sql = await readFile(resolve(workerRoot, "migrations", file), "utf8");
    const executableSql = sql.replace(/\r\n/g, "\n").replace(/^\s*--.*$/gm, "").trim();
    for (const statement of splitSqlQuery(executableSql)) {
      await env.DB.prepare(statement).run();
    }
  }
}

async function createVersion(options = {}) {
  sequence += 1;
  const suffix = String(sequence);
  const songId = `list_song_${suffix}`;
  const chartId = `list_chart_${suffix}`;
  const versionId = options.versionId ?? `list_version_${suffix}`;
  const title = options.title ?? `Visible Song ${suffix}`;
  const chartName = options.chartName ?? `Chart ${suffix}`;
  const fileId = options.fileId ?? `list_file_${suffix}`;
  const createdAt = options.createdAt ?? `2026-07-${String(10 + sequence).padStart(2, "0")} 00:00:00`;
  await env.DB.prepare(`
    INSERT INTO songs (id, title, artist, normalized_title, normalized_artist)
    VALUES (?, ?, 'Tester', ?, 'tester')
  `).bind(songId, title, title.toLowerCase()).run();
  await env.DB.prepare(`
    INSERT INTO charts (id, song_id, chart_name, normalized_chart_name, is_hidden, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).bind(
    chartId,
    songId,
    chartName,
    chartName.toLowerCase(),
    options.chartHidden ? 1 : 0,
    createdAt,
    options.chartUpdatedAt ?? createdAt
  ).run();
  await env.DB.prepare(`
    INSERT INTO versions (
      id, chart_id, version_number, branch_path, author, progress, comment,
      title, artist, is_rejected, file_id, file_name, file_size, file_sha256,
      r2_key, password_hash, download_blocked, download_block_reason, is_hidden,
      created_at, updated_at, completed_at, collapsed_by_completion,
      origin_url, chart_name, normalized_chart_name, withdrawal_download_blocked
    ) VALUES (
      ?, ?, 1, ?, 'Tester', ?, ?,
      ?, 'Tester', ?, ?, 'chart.bms', 8, ?,
      ?, 'isolated-hash', ?, ?, ?,
      ?, ?, ?, 0,
      ?, ?, ?, ?
    )
  `).bind(
    versionId,
    chartId,
    `root/${suffix}`,
    options.progress ?? 50,
    options.comment ?? "",
    title,
    options.rejected ? 1 : 0,
    fileId,
    `sha_${suffix}`,
    options.r2Key ?? `private/test-${suffix}.bms`,
    options.downloadBlocked ? 1 : 0,
    options.downloadBlocked ? "admin_blocked" : null,
    options.hidden ? 1 : 0,
    createdAt,
    createdAt,
    options.completed ? createdAt : null,
    options.originUrl ?? null,
    chartName,
    chartName.toLowerCase(),
    options.withdrawalBlocked ? 1 : 0
  ).run();
  return { songId, chartId, versionId, fileId };
}

async function createChildVersion(parent, options = {}) {
  sequence += 1;
  const suffix = String(sequence);
  const versionId = options.versionId ?? `list_child_${suffix}`;
  const fileId = options.fileId ?? `list_child_file_${suffix}`;
  const createdAt = options.createdAt ?? `2026-08-${String(Math.min(sequence, 28)).padStart(2, "0")} 00:00:00`;
  await env.DB.prepare(`
    INSERT INTO versions (
      id, chart_id, version_number, branch_path, parent_version_id, author, progress, comment,
      title, artist, is_rejected, file_id, file_name, file_size, file_sha256,
      r2_key, password_hash, download_blocked, download_block_reason, is_hidden,
      created_at, updated_at, completed_at, collapsed_by_completion,
      origin_url, chart_name, normalized_chart_name, withdrawal_download_blocked
    ) VALUES (
      ?, ?, ?, ?, ?, 'Child Tester', ?, '',
      'Tree Child', 'Tester', ?, ?, 'child.bms', 8, ?,
      ?, 'isolated-hash', 0, NULL, ?,
      ?, ?, ?, 0,
      NULL, 'Tree Child', 'tree child', 0
    )
  `).bind(
    versionId,
    parent.chartId,
    options.versionNumber ?? 2,
    options.branchPath ?? `root/${suffix}`,
    parent.versionId,
    options.progress ?? (options.completed ? 100 : 50),
    options.rejected ? 1 : 0,
    fileId,
    `child_sha_${suffix}`,
    `private/child-${suffix}.bms`,
    options.hidden ? 1 : 0,
    createdAt,
    createdAt,
    options.completed ? createdAt : null
  ).run();
  return { chartId: parent.chartId, versionId, fileId };
}

async function createProcessingWithdrawal(version) {
  await env.DB.prepare(`
    INSERT INTO version_withdrawals (
      id, version_id, chart_id, status, request_mode, requested_at, scheduled_at,
      processing_at, processing_mode, lease_token, lease_expires_at, attempt_count,
      idempotency_key_hash, requester_ip_hash, requester_ua_hash, created_at, updated_at,
      handling_mode, request_reason
    ) VALUES (
      ?, ?, ?, 'processing', 'deferred', '2026-07-01 00:00:00', '2026-07-08 00:00:00',
      '2026-07-08 00:00:00', 'delete', 'isolated-lease', '2026-07-08 00:05:00', 1,
      ?, 'isolated-ip', 'isolated-ua', '2026-07-01 00:00:00', '2026-07-08 00:00:00',
      'grace_auto_delete', '隔離テスト用の取り下げ理由です。'
    )
  `).bind(
    `withdrawal_${version.versionId}`,
    version.versionId,
    version.chartId,
    `idempotency_${version.versionId}`
  ).run();
}

async function requestList(path = "/api/versions", options = {}, statements = null) {
  const request = new Request(`http://localhost${path}`, options);
  const requestEnv = statements ? {
    ALLOWED_ORIGINS: env.ALLOWED_ORIGINS,
    DB: { prepare(sql) {
      statements.push(sql);
      return env.DB.prepare(sql);
    } }
  } : env;
  const response = await handlePublicVersionListRoute(request, requestEnv, options.method === "POST");
  return { response, body: await response.json() };
}

const previewMap = {
  schemaVersion: 2, blockMode: "standardized_measure", targetBlockCount: 3,
  blocks: [
    { index: 0, playNotes: 8, startMeasure: 1, endMeasure: 2, startPosition: 1, endPosition: 2.25, startTimeSec: 0 },
    { index: 1, playNotes: 12, startMeasure: 2, endMeasure: 2, startPosition: 2.25, endPosition: 3 },
    { index: 2, playNotes: 17, startMeasure: 3, endMeasure: 4 }
  ],
  layers: [
    { versionId: "layer-id-sentinel", kind: "initial", color: "#2E8B57", ranges: [[2, 2], [0, 0]] },
    { versionId: "layer-id-sentinel", kind: "followup", color: "#E39D3C", ranges: [[1, 2]] }
  ]
};
const previewPayload = {
  schemaVersion: 3, mode: "7key-sp", laneOrder: ["scratch", "1"], startPosition: 1, endPosition: 4,
  eventEncoding: "grouped-varint-v1", eventGroupCount: 1, eventData: "event-sentinel",
  measureLengths: [], initialBpm: 150, bpmEvents: []
};

function measureNotes(payload = previewPayload) {
  return { schemaVersion: 3, miniView: { status: "ready", mode: "7key-sp", payload } };
}

async function storePreview(version, map = previewMap, notes = measureNotes()) {
  await env.DB.prepare(`
    UPDATE versions SET progress_map_json = ?, measure_notes_json = ?, play_notes = 37, md5 = ?
    WHERE id = ?
  `).bind(
    typeof map === "string" ? map : JSON.stringify(map),
    typeof notes === "string" ? notes : JSON.stringify(notes),
    "a".repeat(32), version.versionId
  ).run();
}

async function check(name, action) {
  await action();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

try {
  await harness.listen();
  env = await harness.getWorker().getEnv();
  await applyMigrations();

  const availableWithOrigin = await createVersion({
    versionId: "available_origin",
    title: "Visible Alpha",
    chartName: "ANOTHER <&>",
    originUrl: "https://example.com/song?a=1&b=2",
    fileId: "file /?#%あ",
    createdAt: "2026-07-20 00:00:00",
    comment: "public comment"
  });
  const availableWithoutOrigin = await createVersion({ versionId: "available_no_origin" });
  const blockedWithOrigin = await createVersion({
    versionId: "blocked_origin",
    originUrl: "http://example.net/song",
    downloadBlocked: true,
    completed: true,
    progress: 100
  });
  const blockedWithoutOrigin = await createVersion({
    versionId: "blocked_no_origin",
    withdrawalBlocked: true,
    rejected: true
  });
  await createVersion({ versionId: "hidden_version", hidden: true, originUrl: "https://hidden.example/" });
  const processing = await createVersion({ versionId: "processing_version", originUrl: "https://processing.example/" });
  await createProcessingWithdrawal(processing);

  await check("GET exposes safe origin/download projections for all public link states", async () => {
    const { response, body } = await requestList("/api/versions?pageSize=100");
    assert.equal(response.status, 200);
    assert.equal(body.pagination.total, 4);
    const items = new Map(body.items.map((item) => [item.versionId, item]));
    assert.equal(items.get("available_origin").originUrl, "https://example.com/song?a=1&b=2");
    assert.equal(items.get("available_origin").file.downloadUrl, "/api/files/file%20%2F%3F%23%25%E3%81%82");
    assert.equal(items.get("available_no_origin").originUrl, null);
    assert.match(items.get("available_no_origin").file.downloadUrl, /^\/api\/files\//);
    assert.equal(items.get("blocked_origin").originUrl, "http://example.net/song");
    assert.equal(items.get("blocked_origin").file.downloadUrl, null);
    assert.equal(items.get("blocked_no_origin").originUrl, null);
    assert.equal(items.get("blocked_no_origin").file.downloadUrl, null);
    assert.equal(items.has("hidden_version"), false);
    assert.equal(items.has("processing_version"), false);
    const serialized = JSON.stringify(body);
    assert.doesNotMatch(serialized, /r2_key|private\/test-/i);
  });

  await check("pagination, search, status, and date filters retain list behavior", async () => {
    const paged = await requestList("/api/versions?page=1&pageSize=2");
    assert.equal(paged.body.items.length, 2);
    assert.equal(paged.body.pagination.total, 4);
    assert.equal(paged.body.pagination.hasNext, true);
    const searched = await requestList("/api/versions?q=Visible%20Alpha&pageSize=100");
    assert.deepEqual(searched.body.items.map((item) => item.versionId), [availableWithOrigin.versionId]);
    const complete = await requestList("/api/versions?status=complete&pageSize=100");
    assert.deepEqual(complete.body.items.map((item) => item.versionId), [blockedWithOrigin.versionId]);
    const rejected = await requestList("/api/versions?status=rejected&pageSize=100");
    assert.deepEqual(rejected.body.items.map((item) => item.versionId), [blockedWithoutOrigin.versionId]);
    const finished = await requestList("/api/versions?status=finished&pageSize=100");
    assert.deepEqual(new Set(finished.body.items.map((item) => item.versionId)), new Set([
      blockedWithOrigin.versionId,
      blockedWithoutOrigin.versionId
    ]));
    const dated = await requestList("/api/versions?dateFrom=2026-07-20&dateTo=2026-07-20&pageSize=100");
    assert.deepEqual(dated.body.items.map((item) => item.versionId), [availableWithOrigin.versionId]);
  });

  await check("favorites POST uses the same shape and preserves unavailable counts without duplicates", async () => {
    const { response, body } = await requestList("/api/versions/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        favoriteVersionIds: [availableWithOrigin.versionId, blockedWithOrigin.versionId, availableWithOrigin.versionId, "missing"],
        page: 1,
        pageSize: 100
      })
    });
    assert.equal(response.status, 200);
    assert.equal(body.pagination.total, 2);
    assert.equal(body.unavailableFavoriteCount, 1);
    assert.equal(new Set(body.items.map((item) => item.versionId)).size, body.items.length);
    for (const item of body.items) {
      assert.equal(Object.hasOwn(item, "originUrl"), true);
      assert.equal(Object.hasOwn(item, "file"), true);
      assert.equal(Object.hasOwn(item.file, "downloadUrl"), true);
    }
  });

  await check("favorites POST supports the combined complete and rejected status", async () => {
    const { response, body } = await requestList("/api/versions/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        favoriteVersionIds: [availableWithOrigin.versionId, blockedWithOrigin.versionId, blockedWithoutOrigin.versionId],
        status: "finished",
        pageSize: 100
      })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(new Set(body.items.map((item) => item.versionId)), new Set([
      blockedWithOrigin.versionId,
      blockedWithoutOrigin.versionId
    ]));
  });

  await check("favorites accepts 200 unique IDs and rejects 201", async () => {
    const twoHundred = Array.from({ length: 200 }, (_, index) => `missing_${index}`);
    const accepted = await requestList("/api/versions/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favoriteVersionIds: twoHundred })
    });
    assert.equal(accepted.response.status, 200);
    assert.equal(accepted.body.unavailableFavoriteCount, 200);
    const rejected = await requestList("/api/versions/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favoriteVersionIds: [...twoHundred, "missing_200"] })
    });
    assert.equal(rejected.response.status, 400);
    assert.equal(rejected.body.code, "INVALID_FAVORITE_QUERY");
  });

  const unfinishedChildRoot = await createVersion({ versionId: "tree_unfinished_child_root", title: "Tree Unfinished Child" });
  const unfinishedChild = await createChildVersion(unfinishedChildRoot, { versionId: "tree_unfinished_child" });
  const completedChildRoot = await createVersion({ versionId: "tree_completed_child_root", title: "Tree Completed Child" });
  await createChildVersion(completedChildRoot, { versionId: "tree_completed_child", completed: true });
  const completedGrandchildRoot = await createVersion({ versionId: "tree_completed_grandchild_root", title: "Tree Completed Grandchild" });
  const grandchildParent = await createChildVersion(completedGrandchildRoot, {
    versionId: "tree_completed_grandchild_parent",
    branchPath: "root/a"
  });
  await createChildVersion(grandchildParent, {
    versionId: "tree_completed_grandchild",
    completed: true,
    versionNumber: 3,
    branchPath: "root/a/a"
  });
  const rejectedChildRoot = await createVersion({ versionId: "tree_rejected_child_root", title: "Tree Rejected Child" });
  await createChildVersion(rejectedChildRoot, { versionId: "tree_rejected_child", rejected: true });
  const hiddenCompletedRoot = await createVersion({ versionId: "tree_hidden_completed_root", title: "Tree Hidden Completed" });
  await createChildVersion(hiddenCompletedRoot, { versionId: "tree_hidden_completed_child", completed: true, hidden: true });
  const processingCompletedRoot = await createVersion({ versionId: "tree_processing_completed_root", title: "Tree Processing Completed" });
  const processingCompletedChild = await createChildVersion(processingCompletedRoot, {
    versionId: "tree_processing_completed_child",
    completed: true
  });
  await createProcessingWithdrawal(processingCompletedChild);

  await check("no-completed-tree includes childless and unfinished public roots but excludes completed descendants", async () => {
    const { response, body } = await requestList("/api/versions?status=no_completed_tree&pageSize=100");
    assert.equal(response.status, 200);
    const ids = new Set(body.items.map((item) => item.versionId));
    const expectedIds = [
      availableWithOrigin.versionId,
      availableWithoutOrigin.versionId,
      unfinishedChildRoot.versionId,
      rejectedChildRoot.versionId,
      hiddenCompletedRoot.versionId,
      processingCompletedRoot.versionId
    ];
    for (const included of expectedIds) assert.equal(ids.has(included), true, `${included} must be included`);
    for (const excluded of [
      unfinishedChild.versionId,
      blockedWithOrigin.versionId,
      blockedWithoutOrigin.versionId,
      completedChildRoot.versionId,
      completedGrandchildRoot.versionId
    ]) assert.equal(ids.has(excluded), false, `${excluded} must be excluded`);
    assert.deepEqual(ids, new Set(expectedIds));
  });

  await check("favorites POST applies the same no-completed-tree rule to favorite roots", async () => {
    const { response, body } = await requestList("/api/versions/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        favoriteVersionIds: [
          unfinishedChildRoot.versionId,
          unfinishedChild.versionId,
          completedChildRoot.versionId,
          rejectedChildRoot.versionId,
          hiddenCompletedRoot.versionId
        ],
        status: "no_completed_tree",
        pageSize: 100
      })
    });
    assert.equal(response.status, 200);
    assert.deepEqual(new Set(body.items.map((item) => item.versionId)), new Set([
      unfinishedChildRoot.versionId,
      rejectedChildRoot.versionId,
      hiddenCompletedRoot.versionId
    ]));
  });

  const hiddenChart = await createVersion({ versionId: "hidden_chart", chartHidden: true });
  await storePreview(availableWithOrigin);
  await storePreview(processing);
  await storePreview(hiddenChart);
  await storePreview(blockedWithOrigin, null, measureNotes({
    ...previewPayload, schemaVersion: 2, initialBpm: undefined, bpmEvents: undefined
  }));
  await env.DB.prepare("UPDATE versions SET file_name = ?, file_sha256 = ? WHERE id = ?")
    .bind("差分.zip", "b".repeat(64), availableWithOrigin.versionId).run();
  const favorites = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      favoriteVersionIds: [
        availableWithOrigin.versionId, blockedWithOrigin.versionId, hiddenChart.versionId, processing.versionId,
        "hidden_version", availableWithOrigin.versionId
      ],
      preview: 1
    })
  };

  await check("preview only activates through the exact URL flag, with no extra fields or SQL for ordinary requests", async () => {
    for (const [path, options] of [
      ["/api/versions"], ["/api/versions?preview=0"], ["/api/versions?preview=true"],
      ["/api/versions/query", favorites]
    ]) {
      const statements = [];
      const { response, body } = await requestList(path, options, statements);
      assert.equal(response.status, 200);
      assert.ok(body.items.length);
      for (const item of body.items) {
        for (const key of ["md5", "playNotes", "progressPreview", "miniView"]) assert.equal(Object.hasOwn(item, key), false);
        assert.deepEqual(Object.keys(item.file), ["downloadUrl"]);
      }
      assert.doesNotMatch(statements.join(" "), /measure_notes_json|progress_map_json|file_sha256|play_notes|versions\.md5/i);
    }
  });

  await check("preview GET selects only display fields, retaining layer order, visibility, legacy positions and DL policy", async () => {
    const statements = [];
    const { response, body } = await requestList("/api/versions?preview=1&pageSize=100", {}, statements);
    assert.equal(response.status, 200);
    assert.equal(statements.length, 2, "count and one page query");
    const ordinary = await requestList("/api/versions?pageSize=100");
    assert.deepEqual(body.pagination, ordinary.body.pagination);
    assert.deepEqual(body.items.map(item => item.versionId), ordinary.body.items.map(item => item.versionId));
    const items = new Map(body.items.map(item => [item.versionId, item]));
    const item = items.get(availableWithOrigin.versionId);
    assert.equal(item.md5, "a".repeat(32));
    assert.equal(item.playNotes, 37);
    assert.deepEqual(item.file, {
      name: "差分.zip", sha256: "b".repeat(64), downloadUrl: "/api/files/file%20%2F%3F%23%25%E3%81%82"
    });
    assert.deepEqual(item.miniView, { available: true, url: "/api/versions/available_origin/mini-view" });
    assert.deepEqual(item.progressPreview, {
      blocks: [[8, 1, 2, 1, 2.25], [12, 2, 2, 2.25, 3], [17, 3, 4, null, null]],
      layers: previewMap.layers.map(({ kind, color, ranges }) => ({ kind, color, ranges }))
    });
    const blocked = items.get(blockedWithOrigin.versionId);
    assert.equal(blocked.file.downloadUrl, null);
    assert.equal(blocked.progressPreview, null);
    assert.deepEqual(blocked.miniView, { available: true, url: "/api/versions/blocked_origin/mini-view" });
    const empty = items.get(availableWithoutOrigin.versionId);
    assert.equal(empty.md5, null);
    assert.equal(empty.playNotes, null);
    assert.deepEqual(empty.miniView, { available: false, url: null });
    for (const id of [hiddenChart.versionId, processing.versionId, "hidden_version"]) assert.equal(items.has(id), false);
    assert.doesNotMatch(JSON.stringify(body), /event-sentinel|layer-id-sentinel|payload|measureNotes|progressMap|r2_key|private\/|password_hash/i);
  });

  await check("favorites POST with the URL flag matches GET without leaking unavailable versions or adding per-row queries", async () => {
    const statements = [];
    const { response, body } = await requestList("/api/versions/query?preview=1", favorites, statements);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(statements.length, 3, "count, page and unavailable count");
    assert.equal(body.unavailableFavoriteCount, 3);
    const all = await requestList("/api/versions?preview=1&pageSize=100");
    assert.deepEqual(body.items, all.body.items.filter(item =>
      [availableWithOrigin.versionId, blockedWithOrigin.versionId].includes(item.versionId)));
  });

  await check("invalid maps and malformed or unsupported mini views stay unavailable without breaking the result page", async () => {
    const invalidPairs = [
      ["not-json", "{invalid"],
      [{ ...previewMap, schemaVersion: 1 }, { ...measureNotes(), schemaVersion: 2 }],
      [{ ...previewMap, blockMode: "other" }, measureNotes({ ...previewPayload, schemaVersion: 1 })],
      [{ ...previewMap, targetBlockCount: 2 }, measureNotes({ ...previewPayload, bpmEvents: undefined })],
      [{ ...previewMap, blocks: [null, ...previewMap.blocks.slice(1)] }, measureNotes({ ...previewPayload, eventData: null })],
      [{ ...previewMap, layers: [{ ...previewMap.layers[0], ranges: [[0, 3]] }] }, measureNotes({ ...previewPayload, endPosition: 0 })],
      [{ ...previewMap, layers: [{ ...previewMap.layers[0], color: "url(bad)" }] }, { schemaVersion: 3,
        miniView: { ...measureNotes().miniView, status: "unsupported" } }]
    ];
    for (const [map, notes] of invalidPairs) {
      await storePreview(availableWithoutOrigin, map, notes);
      const { response, body } = await requestList("/api/versions?preview=1&pageSize=100");
      assert.equal(response.status, 200);
      const invalid = body.items.find(item => item.versionId === availableWithoutOrigin.versionId);
      assert.equal(invalid.progressPreview, null);
      assert.deepEqual(invalid.miniView, { available: false, url: null });
      assert.equal(body.items.find(item => item.versionId === availableWithOrigin.versionId).progressPreview.blocks.length, 3);
    }
  });

  console.log(`version list link tests: ${passed} checks passed`);
} finally {
  await harness.close();
}

(() => {
  "use strict";

  const workerBaseUrl = ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://localhost:8788" : "https://bms-wip-charts-worker.monsta3228gsl.workers.dev";
  const status = document.querySelector("#minirStatus");
  const retry = document.querySelector("#retry");
  const ir = window.BmsRecentIr;
  const limit = 5 * 1024 * 1024;

  async function sha256(bytes) {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  }

  function setReturnLinks(chartId, versionId) {
    const valid = ir.validZipIds(chartId, versionId);
    if (valid) {
      const back = document.getElementById("backToVersion");
      back.href = "./index.html?" + new URLSearchParams({ chartId, versionId }) + "#list";
      back.hidden = false;
    }
    if (!document.referrer) return;
    const list = new URL("./list.html", document.baseURI);
    const from = new URL(document.referrer);
    if (from.origin !== list.origin || from.pathname !== list.pathname) return;
    for (const key of ["q", "page", "sort", "status", "favorites", "dateFrom", "dateTo"]) {
      const value = from.searchParams.get(key);
      if (value) list.searchParams.set(key, value);
    }
    if (valid) list.hash = "version-" + versionId;
    const results = document.getElementById("backToResults");
    results.href = list.href;
    results.textContent = "投稿一覧の検索結果に戻る";
  }

  async function resolve() {
    const query = new URLSearchParams(location.hash.slice(1));
    const chartId = query.get("chartId");
    const versionId = query.get("versionId");
    setReturnLinks(chartId, versionId);
    retry.hidden = true;
    if (!ir.validZipIds(chartId, versionId)) {
      status.textContent = "譜面の情報が不足しています。投稿一覧か最近の投稿から版を選び直してください。";
      return;
    }
    status.textContent = "差分ZIPに入っている譜面を確認しています。";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const options = { cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal };
    let stage = "chart";
    try {
      const response = await fetch(workerBaseUrl + "/api/charts/" + encodeURIComponent(chartId), options);
      if (!response.ok) throw new Error("CHART_UNAVAILABLE");
      const data = await response.json();
      const entry = data.charts?.find(row => row.chart?.id === chartId);
      const version = entry?.versions?.find(row => row.id === versionId);
      const model = window.BmsVersionUiModel.buildVersionUiModel(version, { workerBaseUrl });
      const file = version?.file;
      if (!ir.isZip(file) || !model.download.available || !model.canShowActions ||
          !Number.isSafeInteger(file.size) || file.size < 1 || file.size > limit ||
          !/^[a-f0-9]{64}$/i.test(file.sha256)) throw new Error("ZIP_NOT_AVAILABLE");
      stage = "zip";
      const download = await fetch(model.download.url, options);
      if (!download.ok || Number(download.headers.get("Content-Length")) > limit) throw new Error("ZIP_UNAVAILABLE");
      const zip = await download.blob();
      if (zip.size !== file.size || await sha256(await zip.arrayBuffer()) !== file.sha256.toLowerCase()) {
        throw new Error("ZIP_MISMATCH");
      }
      stage = "chart-bytes";
      const chart = await window.BmsZipReader.extractSingleBms(zip);
      const target = ir.minirUrl(await sha256(chart.buffer));
      if (!target) throw new Error("MISSING_CHART_HASH");
      status.textContent = "MinIRを開いています。";
      location.replace(target);
    } catch (error) {
      console.warn("[recent-minir] could not open ranking", { stage, reason: error.code || error.name });
      status.textContent = stage === "chart"
        ? "対象の版を取得できません。公開状況と通信環境を確認してください。"
        : "差分ZIPの譜面を確認できなかったため、MinIRを開けませんでした。";
      retry.hidden = false;
    } finally {
      clearTimeout(timer);
    }
  }
  retry.addEventListener("click", resolve);
  void resolve();
})();

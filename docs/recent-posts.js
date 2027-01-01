(function initializeRecentPosts(factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") api.mount();
})(function createRecentPosts() {
  "use strict";

  const dates = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const graphs = new WeakMap();
  const selectedRows = new WeakMap();
  let dialogSource = null;

  function parseMap(value) {
    if (typeof value === "string") {
      try {
        value = JSON.parse(value);
      } catch (error) {
        console.warn("[recent-posts/progress] invalid progress data", { reason: error.name });
        return null;
      }
    }
    return value?.schemaVersion === 2 && value.blockMode === "standardized_measure" &&
      Array.isArray(value.blocks) && value.blocks.length && Array.isArray(value.layers) ? value : null;
  }

  function density(map, blocks) {
    if (!map) return null;
    const notes = map.blocks.map(block => Math.max(0, Number(block?.playNotes) || 0));
    // The shared thumbnail has already resolved overlapping layers and contributor colors.
    const fills = Array(notes.length).fill(null);
    if (blocks?.length === notes.length) {
      blocks.forEach((block, index) => {
        if (block.painted) fills[index] = block.fill || "";
      });
    } else {
      // Keep the single-color coverage fallback when no shared thumbnail was built.
      for (const layer of map.layers) {
        if (!Array.isArray(layer?.ranges)) continue;
        for (const span of layer.ranges) {
          if (Array.isArray(span) && Number.isInteger(span[0]) && Number.isInteger(span[1])
            && span[0] >= 0 && span[0] <= span[1] && span[1] < notes.length) fills.fill("", span[0], span[1] + 1);
        }
      }
    }
    const ranges = [];
    let used = 0;
    for (let start = 0; start < fills.length; ) {
      const fill = fills[start];
      let end = start + 1;
      while (end < fills.length && fills[end] === fill) end++;
      if (fill !== null) {
        ranges.push([start, end, fill]);
        used += end - start;
      }
      start = end;
    }
    return { notes, ranges, used, peak: notes.reduce((a, b) => Math.max(a, b), 1) };
  }

  function latest(items) {
    return items.filter(item => item.model?.canShowActions === true)
      .sort((a, b) => Number(b.date) - Number(a.date) || b.version.id.localeCompare(a.version.id))[0];
  }

  function isFinished(item) {
    return item.model.canShowActions === true &&
      (item.model.progress.state === "rejected_completed" || item.model.progress.value === 100);
  }

  // Rows are already in the shared tree's traversal order. Only attach to
  // a visible, preceding parent. The fallback heading can itself be a child.
  function branchLayout(first, rest) {
    const depths = new Map([[first, 0]]);
    const lastChild = new Map();
    return rest.map(item => {
      const parent = depths.has(item.parent) ? item.parent : null;
      const depth = (depths.get(parent) ?? 0) + 1;
      const branch = { item, parent, depth, continues: false };
      if (parent) {
        const previous = lastChild.get(parent);
        if (previous) previous.continues = true;
        lastChild.set(parent, branch);
      }
      depths.set(item, depth);
      return branch;
    });
  }

  // A group is identified by its original chart. A later upload can be a sibling,
  // not a replacement for either the root or the other branches.
  function versionPlan(items) {
    const visible = items.filter(item => item.model?.canShowActions === true);
    const root = visible.find(({ version }) => !version.parentVersionId && version.branchPath === "root")
      || visible.find(({ version }) => !version.parentVersionId && !version.branchPath?.includes("/"));
    const changes = visible.filter(item => item !== root);
    const newest = latest(changes);
    const first = root || newest;
    return { first, root, newest, changes, rest: visible.filter(item => item !== first) };
  }

  function dateLabel(date) {
    return date ? dates.format(date) : "";
  }

  function description(entry, version) {
    const song = String(entry.song?.title || version.title || "").trim() || "無題";
    const rawName = String(version.chartName ?? entry.chart?.name ?? "").trim();
    const name = rawName === "無し" ? "" : rawName;
    const prefix = name && song.endsWith(name) ? song.slice(0, -name.length) : song;
    const duplicate = prefix !== song && (/\s$/u.test(prefix) || /^[\[【［(（]/u.test(name));
    const title = duplicate ? prefix.trimEnd() || song : song;
    const artist = entry.song?.artist || version.artist || "アーティスト未入力";
    const suffix = title === name ? "" : name;
    return { title, artist, name: suffix, label: suffix ? title + " " + suffix : title };
  }

  function draw(canvas) {
    const data = graphs.get(canvas);
    if (!data || !canvas.clientWidth || !canvas.clientHeight) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width = Math.round(canvas.clientWidth * dpr);
    const height = canvas.height = Math.round(canvas.clientHeight * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const styles = getComputedStyle(canvas);
    const expanded = canvas.closest("dialog") !== null;
    const strip = Math.round(height * (expanded ? 0.12 : 0.18));
    const bottom = height - strip - Math.round(height * 0.11);
    const total = data.notes.length;
    const bins = Math.min(total, Math.max(1, Math.round(canvas.clientWidth / (expanded ? 3 : 5))));
    const gap = Math.max(1, Math.round(dpr * (expanded ? 1.2 : 1.8)));
    ctx.fillStyle = styles.getPropertyValue("--rc-bars").trim();
    for (let i = 0; i < bins; ++i) {
      let peak = 0;
      const end = Math.floor((i + 1) * total / bins);
      for (let j = Math.floor(i * total / bins); j < end; j++) peak = Math.max(peak, data.notes[j]);
      if (!peak) continue;
      const h = Math.max(1, Math.round(peak * bottom / data.peak));
      const left = Math.round(i * width / bins);
      ctx.fillRect(left, bottom - h, Math.max(1, Math.round((i + 1) * width / bins) - left - gap), h);
    }
    ctx.fillStyle = styles.getPropertyValue("--rc-track").trim();
    ctx.fillRect(0, height - strip, width, strip);
    // Tint bars and strip together at exact block boundaries, even inside a density bin.
    const fallback = styles.getPropertyValue("--progress-fill-initial").trim() || styles.getPropertyValue("--rc-green").trim();
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    for (const [start, end, fill] of data.ranges) {
      const left = Math.round(start * width / total);
      ctx.fillStyle = fill || fallback;
      ctx.fillRect(left, 0, Math.round(end * width / total) - left, height);
    }
    ctx.restore();
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function action(className, text, onClick) {
    const button = node("button", className, text);
    button.type = "button";
    if (onClick) button.addEventListener("click", onClick);
    return button;
  }

  function icon(file) {
    const image = node("img", "rc-control-icon");
    image.alt = "";
    image.src = "./recent/" + file + ".svg";
    return image;
  }

  function link(className, href, text) {
    const a = node("a", className, text);
    a.href = href;
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    return a;
  }

  function chartLink(item) {
    return "./index.html?" + new URLSearchParams({ chartId: item.chartId, versionId: item.version.id }) + "#list";
  }

  function showManualLink(item, source, url) {
    const dialog = document.getElementById("recentDetails");
    if (dialog.open || !source.isConnected || !source.getClientRects().length) return;
    const panel = node("div", "rc-panel rc-share");
    const title = node("h2", "", "リンクをコピー");
    title.id = "recentDetailTitle";
    const field = node("input");
    field.type = "url";
    field.readOnly = true;
    field.value = url;
    field.setAttribute("aria-label", item.label + " の個別ページのURL");
    field.addEventListener("click", () => field.select());
    panel.append(title, node("p", "", "自動でコピーできませんでした。下のURLを選択してコピーしてください。"),
      field, action("secondary", "閉じる", () => dialog.close()));
    dialogSource = source;
    dialog.replaceChildren(panel);
    dialog.showModal();
    field.select();
  }

  function copyControl(item) {
    // Start from a clean path, never from the search, append or previous selection URL.
    const url = new URL(chartLink(item), document.baseURI).href;
    const label = node("span", "", "リンクをコピー");
    label.setAttribute("role", "status");
    const button = action("rc-copy");
    button.setAttribute("aria-label", item.label + " のリンクをコピー");
    button.append(label);
    let reset;
    button.addEventListener("click", async () => {
      if (button.getAttribute("aria-busy") === "true") return;
      button.setAttribute("aria-busy", "true");
      clearTimeout(reset);
      label.textContent = "リンクをコピー";
      try {
        await navigator.clipboard.writeText(url);
        label.textContent = "コピーしました";
        reset = setTimeout(() => { label.textContent = "リンクをコピー"; }, 2400);
      } catch {
        // Permission, secure-context and browser support vary. Always offer the same URL.
        showManualLink(item, button, url);
      } finally {
        button.removeAttribute("aria-busy");
      }
    });
    return button;
  }

  function addTitle(target, item) {
    const jp = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u.test(item.title);
    target.append(node("span", jp ? "rc-jp" : "", item.title));
    if (item.name) target.append(" ", node("span", "rc-name", item.name));
  }

  function ranking(item) {
    return window.BmsRecentIr?.links(item.chartId, item.version, item.model, item.label) || node("span", "", "—");
  }

  function progress(item, interactive = false) {
    const meter = node("div", "rc-meter");
    const percent = node("div", "rc-percent");
    percent.append(node("strong", "", item.percent + "%"), node("span", "", item.state));
    if (item.graph) {
      const canvas = node("canvas", "rc-density");
      graphs.set(canvas, item.graph);
      canvas.title = "作成済み " + item.graph.used + " / " + item.graph.notes.length + " 区間";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "ノーツ密度と作成範囲、" + canvas.title);
      const blocks = interactive && window.getProgressThumbnailBlockRanges?.(item.version.id);
      if (blocks && blocks.length === item.graph.notes.length) {
        const graph = node("div", "rc-graph");
        const preview = action("progress-thumbnail-block-navigator");
        preview.dataset.progressBlockNavigator = "";
        preview.dataset.versionId = item.version.id;
        preview.dataset.selectedBlock = "0";
        preview.setAttribute("aria-label", item.label + " の進捗、" + canvas.title + "。左右キーで区間を確認");
        canvas.removeAttribute("title");
        canvas.setAttribute("aria-hidden", "true");
        graph.append(canvas, preview);
        meter.append(graph);
      } else {
        meter.append(canvas);
      }
    } else {
      const fallback = node("progress", "rc-fallback");
      fallback.max = 100;
      fallback.value = item.percent;
      fallback.setAttribute("aria-label", "作成済み");
      meter.append(fallback);
    }
    meter.append(percent);
    return meter;
  }

  function canDownload(item) {
    return item.model.canShowActions === true && item.model.download.available === true;
  }

  function greenDownload(item) {
    return isFinished(item) && canDownload(item);
  }

  async function bundleRequest(url, json = false) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(url, {
        cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal
      });
      if (!response.ok) throw new Error("HTTP_" + response.status);
      if (json) return await response.json();
      if (Number(response.headers.get("Content-Length")) > 5 * 1024 * 1024) throw new Error("FILE_TOO_LARGE");
      return await response.blob();
    } finally {
      clearTimeout(timer);
    }
  }

  // Re-check the same eligibility rule and links shown when the detail opened. Never
  // silently include a later addition, substitute a file or save a partial set.
  function checkedDownloadFiles(targets, versions, eligible) {
    const current = new Map(versions?.map(version => [version.id, version]));
    return targets.map(item => {
      const version = current.get(item.version.id);
      const model = version && (item.catalog ? item.catalog.buildModel(version) : buildSharedVersionUiModel(version));
      if (!model || !eligible({ model }) || model.download.url !== item.model.download.url ||
          !version.file || version.file.sha256 !== item.version.file?.sha256) {
        throw new Error("VERSION_CHANGED");
      }
      return { ...version.file, url: model.download.url };
    });
  }

  function detailDownload({ chartId, title, catalog }, { standalone, targets, eligible }) {
    const single = targets.length === 1;
    const box = node("div", "rc-bundle");
    const count = targets.length + "譜面";
    const button = action("rc-bundle-download");
    button.disabled = !targets.length;
    const label = node("span");
    button.append(icon("download"), label);
    if (standalone) {
      label.textContent = button.disabled ? "DL不可" : isFinished(targets[0]) ? "完成版をDL" : "この譜面をDL";
      button.title = button.disabled ? "この譜面は現在DLできません。" : "この譜面を直接ダウンロードできます。";
    } else {
      label.textContent = single ? "完成版をDL" : "完成版を一括DL";
      button.append(node("span", "rc-bundle-count", count));
      button.title = single ? "完成版（✓付き）を直接ダウンロードできます。" : "完成版（✓付き）を一括でダウンロードできます。";
      if (button.disabled) button.title = "DLできる完成版はありません。";
    }
    const status = node("span", "rc-bundle-status");
    status.setAttribute("role", "status");
    if (button.disabled && !standalone) status.textContent = button.title;
    box.append(button, status);
    if (button.disabled) return box;
    button.addEventListener("click", async () => {
      if (button.disabled) return;
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      status.textContent = "公開状況を確認中…";
      let stage = "versions";
      try {
        const data = await bundleRequest((catalog?.apiBase || API_BASE_URL) + "/api/charts/" + encodeURIComponent(chartId), true);
        const entry = data.charts?.find(row => row.chart?.id === chartId);
        const files = checkedDownloadFiles(targets, entry?.versions, eligible);
        const loadFile = (file, index) => {
          stage = "file-" + (index + 1);
          status.textContent = single ? "譜面を取得中…" : "ZIPを作成中 " + (index + 1) + " / " + files.length;
          return bundleRequest(file.url);
        };
        stage = single ? "score" : "zip";
        const output = single
          ? await window.BmsZipReader.loadChartFile(files[0], loadFile)
          : await window.BmsZipReader.createChartArchive(title, files, loadFile);
        if (!box.isConnected) return;
        stage = "save";
        const url = URL.createObjectURL(output.blob);
        try {
          const a = node("a");
          a.href = url;
          a.download = output.name;
          a.hidden = true;
          box.append(a);
          a.click();
          a.remove();
          status.textContent = single ? "譜面のダウンロードを開始しました。" : count + "のZIPを作成しました。";
        } finally {
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
      } catch (error) {
        console.warn("[recent-posts/download] could not prepare download", { chartId, stage, reason: error.code || error.message });
        status.textContent = error.message === "VERSION_CHANGED"
          ? "公開状況が変わりました。ページを再読み込みしてください。"
          : "DLできませんでした。" + (window.BmsZipReader?.messageFor(error) || "通信状況を確認し、もう一度お試しください。");
      } finally {
        button.disabled = false;
        button.removeAttribute("aria-busy");
      }
    });
    return box;
  }

  function download(item) {
    if (!item.model.download.available) return node("span", "rc-disabled", "DL不可");
    const a = link("rc-download", item.model.download.url);
    if (greenDownload(item)) a.classList.add("rc-download-finished");
    a.append(icon("download"), "DL");
    a.title = window.BmsRecentIr?.isZip(item.version.file) ? "差分ZIPをダウンロード" : "差分をダウンロード";
    a.setAttribute("aria-label", item.label + " の" + a.title);
    return a;
  }

  function appendControl(item) {
    const control = window.BmsVersionActionUi.createAppendControl(item.model, { chartId: item.chartId });
    if (!control || control.disabled) {
      const disabled = node("span", "rc-disabled", control?.textContent || "追記不可");
      disabled.title = control?.title || disabled.textContent;
      return disabled;
    }
    control.className = "rc-append append-version-button";
    control.setAttribute("aria-label", item.label + " に追記する");
    return control;
  }

  function details(item, titleButton, expand) {
    const dialog = document.getElementById("recentDetails");
    const panel = node("div", "rc-panel");
    const bar = node("div", "rc-dialog-top");
    const close = action("rc-close", "", () => dialog.close());
    close.setAttribute("aria-label", "閉じる");
    close.append(icon("close"));
    bar.append(node("span", "rc-level", item.level), node("span", "", dateLabel(item.date)),
      node("span", "", item.version.displayVersion || ""), close);
    const title = node("h2");
    title.id = "recentDetailTitle";
    addTitle(title, item);
    const author = node("div", "rc-attribution");
    const credit = node("p", "", "差分作者　");
    credit.append(node("strong", "", item.author));
    author.append(credit, ranking(item));
    const analysis = node("div", "rc-analysis");
    analysis.append(progress(item));
    if (item.graph) analysis.append(node("p", "", analysis.querySelector("canvas").title));
    panel.append(bar, title, node("p", "rc-artist", item.artist), author, analysis,
      node("h3", "", "投稿者コメント"), node("p", "rc-comment", item.version.comment || "コメントはありません。"));
    const links = node("div", "rc-detail-links");
    if (item.model.originLink.available) {
      const origin = link("", item.model.originLink.url, "原曲");
      origin.append(icon("external"));
      links.append(origin);
    }
    const full = link("", chartLink(item), "個別ページ");
    if (item.catalog) full.rel = "noopener";
    full.setAttribute("aria-label", item.label + " の個別ページを開く（別タブ）");
    full.append(icon("external"));
    links.append(full);
    if (titleButton.getAttribute("aria-expanded") === "false") {
      links.append(action("rc-text", item.updateCount ? "更新版を下に表示" : "詳細を下に表示", () => {
        dialog.close();
        expand(true);
        titleButton.focus({ preventScroll: true });
      }));
    }
    const actions = node("div", "rc-dialog-actions");
    actions.append(download(item));
    if (item.append.disabled || item.append.tagName !== "BUTTON") {
      actions.append(item.append.cloneNode(true));
    } else {
      actions.append(action("rc-append", "追記", () => {
        dialog.close();
        item.append.focus({ preventScroll: true });
        item.append.click();
      }));
    }
    // These controls use the existing delegated listeners on #list and document.
    for (const name of ["favorite-version-button", "version-comment-button", "version-management-button"]) {
      // Search results keep their fallback markup off-screen. Read live counts
      // and favorite state from the attached panel before opening its menu.
      const source = item.liveControls?.querySelector("." + name) || item.row.querySelector("." + name);
      if (!source) continue;
      const button = source.cloneNode(true);
      button.removeAttribute("id");
      button.classList.add("rc-tool");
      actions.append(button);
    }
    panel.append(links, actions);
    dialogSource = titleButton;
    dialog.replaceChildren(panel);
    dialog.showModal();
    const canvas = panel.querySelector("canvas");
    if (canvas) draw(canvas);
  }

  function rowDate(item) {
    const date = node("div", "rc-date");
    if (item.catalog) {
      const time = item.row.querySelector("time").cloneNode(true);
      time.className = "";
      time.textContent = time.textContent.replace(/^\d{4}\//, "");
      time.setAttribute("aria-label", time.title);
      date.append(time);
      const badge = item.row.querySelector(".compact-relative-time-badge")?.cloneNode(true);
      if (badge) date.append(badge);
      return date;
    }
    const fullDate = dateLabel(item.date);
    const time = node("time", "", fullDate ? fullDate.slice(5) : "—");
    if (item.date) {
      time.dateTime = item.date.toISOString();
      time.title = formatAbsolutePostedAt(item.date);
      time.setAttribute("aria-label", time.title);
    }
    date.append(time);
    const badge = item.row.querySelector(".recent-activity-badge");
    if (item.updatedAt) {
      const updated = node("time", "rc-last-update", dateLabel(item.updatedAt).slice(5) + " 更新");
      updated.dateTime = item.updatedAt.toISOString();
      updated.title = "最新の更新版の投稿日時 " + formatAbsolutePostedAt(item.updatedAt);
      updated.setAttribute("aria-label", updated.title);
      date.append(updated);
    } else if (badge) date.append(badge.cloneNode(true));
    return date;
  }

  function rowActions(item, title, expand) {
    const actions = node("div", "rc-actions");
    const more = action("rc-more", "", () => details(item, title || more, expand));
    more.setAttribute("aria-haspopup", "dialog");
    more.title = "投稿者コメント・原曲・版の操作";
    more.setAttribute("aria-label", item.label + " の投稿者コメントとその他の操作");
    more.append(icon("more"));
    item.append = appendControl(item);
    actions.append(download(item), item.append, more);
    return actions;
  }

  function summaryRow(item) {
    const row = node("div", "recent-grid recent-summary");
    row.dataset.recentVersion = item.version.id;
    if (item.row.dataset.miniviewUrl) row.dataset.miniviewUrl = item.row.dataset.miniviewUrl;
    return row;
  }

  function makeRow(item, group, panel, onOpen) {
    const row = summaryRow(item);
    const toggle = () => expand(!group.classList.contains("rc-expanded"));
    const level = node("span", "rc-level");
    const grade = node("span", "rc-grade", item.level);
    grade.title = item.level;
    const headline = node("span", "rc-level-line");
    headline.append(grade);
    if (item.finishedLabel) {
      const status = node("span", "rc-finished", item.catalog ? "完成版" : "完成版あり");
      status.title = item.finishedLabel;
      headline.append(status);
    }
    level.append(headline);
    const count = item.updateCount ? "更新版 " + item.updateCount + "件" : "";
    const updates = count ? action("rc-updates", count, toggle) : null;
    if (item.edition) {
      const edition = node("span", "rc-edition-line");
      edition.append(node("span", "rc-edition", item.edition));
      if (item.catalog) {
        const full = node("a", "compact-detail-link rc-permalink", "個別ページ");
        full.href = chartLink(item);
        full.setAttribute("aria-label", item.label + " の個別ページを開く");
        edition.append(full);
      }
      if (updates) {
        updates.setAttribute("aria-controls", panel.id);
        edition.append(updates);
      }
      level.append(edition);
    }
    const song = node("div", "rc-song");
    const title = action("rc-title", "", toggle);
    const label = node("span", "rc-title-text");
    addTitle(label, item);
    title.setAttribute("aria-controls", panel.id);
    const line = node("span", "rc-song-meta");
    const versions = node("span", "rc-versions");
    if (item.selected) line.append(node("span", "rc-selected", "選択中"));
    if (item.catalog) {
      for (const flag of item.row.querySelectorAll(".compact-state-badge")) {
        if (flag.textContent !== item.state) line.append(flag.cloneNode(true));
      }
    }
    line.append(node("span", "rc-artist", item.artist));
    if (item.source) line.append(node("span", "rc-artist", item.source));
    line.append(versions);
    title.append(label, line);
    function expand(open) {
      group.classList.toggle("rc-expanded", open);
      title.setAttribute("aria-expanded", String(open));
      if (updates) {
        updates.setAttribute("aria-expanded", String(open));
        updates.setAttribute("aria-label", item.label + " の" + count + "を" + (open ? "閉じる" : "表示"));
      }
      const info = [item.selected && "選択中", count, item.source].filter(Boolean).join("、");
      title.setAttribute("aria-label", item.label + " の詳細を" + (open ? "閉じる" : "開く") + (info ? "（" + info + "）" : ""));
      versions.textContent = open ? "閉じる" : "詳細";
      panel.hidden = !open;
      if (open) {
        if (!panel.firstChild) onOpen();
        item.showSelection?.();
        window.BmsRecentActivity?.refresh(panel);
        fitComments(panel);
        panel.querySelectorAll("canvas.rc-density").forEach(draw);
      }
    }
    item.expand = expand;
    item.summary = row;
    expand(false);
    song.append(title);
    const by = node("span", "rc-author");
    by.append(node("span", "rc-by", "差分 "), item.author);
    row.append(level, song, ranking(item), by, progress(item, true), rowDate(item), rowActions(item, title, expand));
    return row;
  }

  function versionState(version, model) {
    if (model.lifecycle.state === "withdrawal_pending") return "取り下げ申請中";
    return version.isRejected ? "没譜面" : version.completed ? "完成" : "制作途中";
  }

  function getItems(entry, group) {
    const chartId = entry.chart.id;
    const rows = new Map(Array.from(group.querySelectorAll(".version-row[data-version-id]"),
      row => [row.dataset.versionId, row]));
    return entry.versions.flatMap(version => {
      const row = rows.get(version.id);
      if (!row) return [];
      const map = parseMap(version.progressMap);
      const model = buildSharedVersionUiModel(version, {
        hasProgressMap: Boolean(map),
        isSupersededIntermediate: row.classList.contains("is-intermediate-history")
      });
      if (!model?.canShowActions) return [];
      return [{
        chartId, row, version, model, map, ...description(entry, version),
        date: parseApiTimestamp(version.createdAt),
        level: version.difficulty || "未入力", author: version.author || "未入力",
        percent: Math.max(0, Math.min(100, Number(model.progress.value) || 0)),
        state: versionState(version, model)
      }];
    });
  }

  function fitComments(root) {
    for (const control of root.querySelectorAll(".rc-read-more[aria-expanded=false]")) {
      const text = control.parentElement.nextElementSibling;
      if (text.clientHeight) control.hidden = text.scrollHeight <= text.clientHeight + 1;
    }
  }

  // Keep the song visible when a shared link needs to start at a later version.
  // Consider the selector, the score and its actions, not an unbounded comment.
  function fitSelectedTitle(slot) {
    const song = slot.querySelector(".rc-pane:not([hidden]) .rc-song-context");
    if (!song) return;
    const section = slot.closest(".selected-chart-section");
    const row = song.closest(".recent-summary");
    if (!section || !row.offsetHeight) return;
    const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const picker = row.closest(".rc-picker");
    const height = picker.getBoundingClientRect().top - section.getBoundingClientRect().top
      + Math.min(picker.offsetHeight, 320);
    row.classList.toggle("rc-show-song", window.innerWidth < 980 || height + header > document.documentElement.clientHeight);
  }

  function chartStats(item) {
    const stats = node("dl", "rc-stats");
    stats.setAttribute("aria-label", "譜面情報");
    function add(label, number, unit = "") {
      const pair = node("div");
      const value = node("dd");
      value.append(node("strong", "", number), unit);
      pair.append(node("dt", "", label), value);
      stats.append(pair);
    }
    if (Number.isSafeInteger(item.version.playNotes) && item.version.playNotes >= 0) {
      add("ノーツ数", item.version.playNotes.toLocaleString("ja-JP"));
    }
    if (item.graph) add("作成済み", item.graph.used + " / " + item.graph.notes.length, " 区間");
    return stats;
  }

  function discussion(item) {
    const notes = node("div", "rc-discussion");
    const authorComment = item.row.querySelector(".author-comment-preview-text")?.textContent
      ?? String(item.version.comment || "");
    if (authorComment.trim()) {
      const comment = node("div", "rc-comment-line");
      const caption = node("div", "rc-caption", "投稿者コメント");
      const text = node("p", "rc-words", authorComment.trim());
      text.id = item.idPrefix + "comment-" + item.version.id;
      const readMore = action("rc-read-more", "続きを読む", () => {
        const open = text.classList.toggle("is-reading");
        readMore.setAttribute("aria-expanded", String(open));
        readMore.textContent = open ? "短く表示" : "続きを読む";
      });
      readMore.hidden = true;
      readMore.setAttribute("aria-controls", text.id);
      readMore.setAttribute("aria-expanded", "false");
      caption.append(readMore);
      comment.append(caption, text);
      notes.append(comment);
    }
    const reply = item.row.querySelector(".version-comment-latest-preview")?.cloneNode(true);
    if (reply) {
      const text = reply.querySelector(".version-comment-latest-text");
      if (text) {
        reply.classList.add("rc-comment-line");
        reply.replaceChildren(node("span", "rc-caption", "最新コメント"), text);
        notes.append(reply);
      }
    }
    // Keep the hidden preview so the first posted comment can reveal this column.
    notes.hidden = !notes.querySelector(".rc-comment-line:not([hidden])");
    return notes;
  }

  function detailActions(item) {
    const tools = node("div", "rc-extra-actions");
    function addLink(href, text) {
      const target = link("", href, text);
      target.setAttribute("aria-label", item.label + " の" + text + "を開く（別タブ）");
      target.prepend(icon("external"));
      tools.append(target);
    }
    if (item.model.originLink.available) addLink(item.model.originLink.url, "原曲");
    tools.append(copyControl(item));
    const favorite = item.row.querySelector(".favorite-version-button")?.cloneNode(true);
    if (favorite) tools.append(favorite);
    const comments = item.row.querySelector(".version-comment-button")?.cloneNode(true);
    if (comments) {
      const label = comments.querySelector(".version-comment-button-label");
      if (label) label.textContent = "コメント";
      tools.append(comments);
    }
    return tools;
  }

  function noteCount(item) {
    const n = item.version.playNotes;
    if (!Number.isSafeInteger(n) || n < 0) return null;
    const notes = node("span", "rc-note-count");
    notes.append(node("strong", "", n.toLocaleString("ja-JP")), " ノーツ");
    return notes;
  }

  function supplement(item) {
    const body = node("div", "rc-supplement rc-compact");
    const lifecycle = Array.from(item.row.querySelectorAll(".version-withdrawal-detail,.version-withdrawal-help"),
      el => el.textContent.trim()).filter(Boolean);
    if (lifecycle.length) body.append(node("p", "rc-status-note", lifecycle.join("　")));
    body.append(discussion(item), detailActions(item));
    return body;
  }

  function selectedPane(item, id, repeated, individual) {
    const pane = node("div", "rc-pane");
    pane.id = id;
    pane.setAttribute("role", "tabpanel");
    pane.hidden = true;
    // The heading keeps its own append control and timestamp, even when
    // the initial score is also selected in the version list.
    const view = { ...item, updatedAt: null };
    const row = summaryRow(view);
    row.classList.add("rc-chosen");
    const heading = node("div", "rc-chosen-heading");
    const title = node("div", "rc-chosen-name");
    if (individual) title.append(node("span", "rc-song-context", item.title + " "));
    title.append(node("span", "rc-level", item.level), " ", item.name || item.edition);
    if (repeated) title.append(node("small", "rc-edition-tag", item.edition));
    const meta = node("div", "rc-chosen-meta");
    const author = node("span", "rc-author", item.author);
    author.title = "差分作者";
    if (individual) meta.append(node("span", "rc-selected", "選択中"));
    meta.append(author, rowDate(view));
    const count = noteCount(item);
    if (count) meta.append(count);
    heading.append(title, meta);
    row.append(heading, ranking(item), progress(item, true), rowActions(view));
    pane.append(row, supplement(item));
    return pane;
  }

  // Scroll the long tree only, so switching versions never moves the page.
  function revealChoice(tab) {
    const list = tab.closest(".rc-choices");
    if (!list?.clientHeight) return;
    const bounds = list.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    if (box.bottom > bounds.bottom) list.scrollTop += box.bottom - bounds.bottom;
    else if (box.top < bounds.top) list.scrollTop += box.top - bounds.top;
  }

  function showPostDetail(items, root, newest, panel, selection) {
    const first = root || newest;
    // Only an unbranched work in progress offers its regular DL here.
    // Keep the original eligibility rule for the re-check just before saving.
    const eligible = !newest && !isFinished(first) ? canDownload : greenDownload;
    const targets = items.filter(eligible);
    const control = detailDownload(first, { standalone: !newest, targets, eligible });
    const split = node("div", "rc-picker");
    const content = node("div", "rc-choice-content");
    if (!newest) {
      // Match the tree's download position without a one-option selector.
      split.classList.add("rc-standalone");
      const stats = chartStats(first);
      if (stats.childElementCount) split.append(stats);
      content.append(supplement(first));
      split.append(content, control);
      panel.append(split);
      return;
    }
    const nav = node("div", "rc-choice-area");
    const list = node("div", "rc-choices");
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-orientation", "vertical");
    const label = first.title + " の版を選択";
    list.setAttribute("aria-label", label);
    const select = node("select", "rc-choice-select");
    select.setAttribute("aria-label", label);
    // The summary may be the newest child if the original is unavailable.
    // Keep the real traversal order so visible ancestors still precede it.
    const branches = [{ item: items[0], depth: 0 }, ...branchLayout(items[0], items.slice(1))];
    const hosts = new Map();
    const tabs = [];
    const panes = [];
    const maxDepth = Math.max(...branches.map(branch => branch.depth));
    list.style.setProperty("--rc-levels", String(Math.max(1, maxDepth)));
    nav.append(list, select);
    split.append(nav, content, control);
    panel.append(split);

    function choose(index, focus = false) {
      const pane = panes[index];
      if (selection && selection.item !== items[index]) {
        const next = items[index];
        if (!window.BmsChartDetail.selectVersion(next.chartId, next.version.id)) return;
        selection.item = next;
      }
      tabs.forEach((tab, i) => {
        tab.tabIndex = i === index ? 0 : -1;
        tab.setAttribute("aria-selected", String(i === index));
        panes[i].hidden = i !== index;
      });
      select.selectedIndex = index;
      if (selection && selection.target !== pane.firstElementChild) {
        const previous = selection.target;
        previous?.removeAttribute("aria-current");
        previous?.removeAttribute("aria-describedby");
        previous?.classList.remove("is-detail-target");
        previous?.querySelector(".rc-selection-notice")?.remove();
        selection.target = pane.firstElementChild;
        selection.target.tabIndex = -1;
        selection.target.classList.add("is-detail-target");
        selection.target.setAttribute("aria-current", "true");
        fitSelectedTitle(panel.closest(".selected-chart-card-slot"));
      }
      if (focus) tabs[index].focus({ preventScroll: true });
      revealChoice(tabs[index]);
      window.BmsRecentActivity?.refresh(pane);
      fitComments(pane);
      pane.querySelectorAll("canvas.rc-density").forEach(draw);
    }

    // Two revisions can retain both the level and the chart name. Only
    // those ambiguous labels need the branch number in the desktop picker.
    const completedLabel = targets.length > 1 ? "完成版（一括DL対象）" : "完成版（DL対象）";
    const counts = new Map();
    const choices = items.map(item => {
      const name = item.name.replace(/^\[(.+)\]$/u, "$1").trim() || (item === root ? "差分名なし" : item.edition);
      const key = JSON.stringify([item.level, name]);
      if (item !== root) counts.set(key, (counts.get(key) || 0) + 1);
      return { name, key };
    });
    branches.forEach(({ item, parent, continues }, i) => {
      const host = node("div", "rc-choice-branch");
      const detached = item !== root && !parent;
      const id = panel.id + "-pane-" + i;
      const { name, key } = choices[i];
      const repeated = item !== root && counts.get(key) > 1;
      const completion = greenDownload(item) ? completedLabel : "";
      const caption = [item === newest && "最新", item.edition, item.level, name !== item.edition && name]
        .filter(Boolean).join(" ");
      const choiceLabel = [caption, completion, item.source].filter(Boolean).join("　");
      const tab = action("rc-choice", "", () => choose(i));
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-label", choiceLabel);
      tab.setAttribute("aria-controls", id);
      tab.id = id + "-tab";
      const text = node("span", "rc-choice-name", name);
      if (repeated) text.append(node("small", "rc-edition-tag", item.edition));
      tab.append(node("span", "rc-choice-level", item === root ? "初版" : item.level), text);
      if (item === newest) tab.append(node("span", "rc-latest", "最新"));
      if (completion) {
        const check = node("span", "rc-choice-check");
        check.setAttribute("aria-hidden", "true");
        check.title = completion;
        tab.append(check);
      }
      if (detached) tab.append(node("small", "rc-parent-missing", "元の版は非公開"));
      host.classList.toggle("rc-next", Boolean(continues));
      host.classList.toggle("rc-orphan", detached);
      host.append(tab);
      (hosts.get(parent) || list).append(host);
      hosts.set(item, host);
      tabs.push(tab);
      const option = node("option", "", (completion ? "✓ " : "") + caption + (detached ? "（元の版は非公開）" : ""));
      option.setAttribute("aria-label", choiceLabel);
      option.value = item.version.id;
      select.append(option);
      const pane = selectedPane(item, id, repeated, Boolean(selection));
      pane.setAttribute("aria-labelledby", tab.id);
      panes.push(pane);
      content.append(pane);
    });
    list.addEventListener("keydown", event => {
      const index = tabs.indexOf(event.target);
      if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
      const n = tabs.length;
      const next = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n - 1 }[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      choose(next, true);
    });
    select.addEventListener("change", () => choose(select.selectedIndex));
    // Home always reopens at the latest update. A shared link keeps its chosen version.
    first.showSelection = () => choose(items.indexOf(selection?.item || newest));
  }

  function renderEntry(entry, group, items, selected) {
    // Preserve the tree's sibling order and branch labels even if the API returns rows out of order.
    const byId = new Map(items.map(item => [item.version.id, item]));
    const byPath = new Map(items.filter(item => item.version.branchPath).map(item => [item.version.branchPath, item]));
    const ordered = Array.from(group.querySelectorAll(".version-row[data-version-id]"),
      row => byId.get(row.dataset.versionId)).filter(Boolean);
    const { first, root, newest, changes } = versionPlan(ordered);
    if (!first) {
      group.classList.add("rc-empty");
      return;
    }
    const versionLabel = item => item.row.querySelector(".version-main-label")?.textContent.trim()
      || item.version.displayVersion;
    for (const item of ordered) {
      item.idPrefix = selected ? "selected-" : "recent-";
      item.selected = item === selected && !newest;
      item.graph = density(item.map, window.getProgressThumbnailBlockRanges?.(item.version.id));
      if (!changes.length) continue;
      item.edition = item === root ? "初版" : "更新版 " + versionLabel(item);
      item.label += "（" + item.edition + "）";
      if (item !== root) {
        const parent = item.version.parentVersionId ? byId.get(item.version.parentVersionId)
          : byPath.get(item.row.dataset.parentBranchPath);
        item.parent = parent;
        item.source = parent ? (parent === root ? "初版" : "更新版 " + versionLabel(parent)) + "から" : "元の版は非公開";
      }
    }
    const finished = ordered.filter(isFinished);
    if (finished.length) {
      first.finishedLabel = finished.map(item => [item.edition,
        item.model.progress.state === "rejected_completed" ? "没譜面" : "進捗100%"].filter(Boolean).join(" ")).join("、");
    }
    first.updateCount = changes.length;
    if (root && newest) first.updatedAt = newest.date;
    const panel = node("div", "rc-inline");
    panel.id = first.idPrefix + "versions-" + first.chartId;
    const selection = selected ? { item: selected, target: null } : null;
    const row = makeRow(first, group, panel, () => {
      if (ordered.length < entry.versions.length || !root) {
        panel.append(node("p", "rc-unavailable", root ? "現在表示できない版があります。" : "初版は現在表示できないため、公開中の更新版を表示しています。"));
      }
      showPostDetail(ordered, root, newest, panel, selection);
    });
    group.prepend(row, panel);
    group.classList.add("rc-entry");
    group.classList.toggle("rc-has-updates", changes.length > 0);
    group.classList.toggle("rc-has-finished", finished.length > 0);
    group.setAttribute("aria-label", first.label);
    if (selection) {
      selection.reveal = message => {
        if (!group.classList.contains("rc-expanded")) first.expand(true);
        const target = selection.target || row;
        if (message && target !== row && !target.querySelector(".rc-selection-notice")) {
          const notice = node("div", "rc-selection-notice", message);
          notice.setAttribute("aria-hidden", "true");
          target.querySelector(".rc-chosen-heading").prepend(notice);
        }
        return target;
      };
      selectedRows.set(group, selection);
      selection.reveal();
    }
  }

  // One search hit represents one version. Its actions and disclosure must stay
  // on that version even if the same chart appears elsewhere on the page.
  function renderSearchHit(group, version, model, catalog) {
    const source = document.createElement("div");
    const graphMap = window.BmsSearchProgress?.register(version);
    const blocks = window.getProgressThumbnailBlockRanges?.(version.id);
    const root = version.branchPath === "root" || version.versionLabel === "BASE";
    const edition = root ? "初版" : "更新版 " + (version.versionLabel || "—");
    const item = {
      ...description({ song: { title: version.title, artist: version.artist } }, version),
      version, model, catalog, row: source, chartId: version.chartId, idPrefix: "search-",
      graph: density(graphMap, blocks), date: catalog.date, edition,
      level: version.difficulty || "未入力", author: version.author || "未入力",
      percent: model.progress.value, state: versionState(version, model)
    };
    item.label += "（" + edition + "）";
    if (isFinished(item)) item.finishedLabel = version.isRejected ? "没譜面" : "進捗100%";
    if (version.miniView?.available && version.miniView.url === "/api/versions/" + encodeURIComponent(version.id) + "/mini-view") {
      source.dataset.miniviewUrl = new URL(version.miniView.url, catalog.apiBase).href;
    }
    const panel = node("div", "rc-inline");
    panel.id = "search-details-" + version.id;
    source.append(...group.childNodes);
    try {
      const favorite = window.BmsSearchFavorites?.create(version, model);
      if (favorite) source.append(favorite);
      const row = makeRow(item, group, panel, () => showPostDetail([item], item, null, panel));
      // Keep the comment controls in the document so replies made from the menu
      // also update the collapsed version's count and latest comment.
      showPostDetail([item], item, null, panel);
      item.liveControls = panel;
      group.replaceChildren(row, panel);
      group.classList.add("rc-entry");
      group.setAttribute("aria-label", item.label);
    } catch (error) {
      group.replaceChildren(...source.childNodes);
      throw error;
    }
  }

  function mount() {
    const catalog = document.getElementById("compactVersionList");
    const recent = catalog || document.getElementById("chartList");
    const columns = document.getElementById("recentColumns");
    const dialog = document.getElementById("recentDetails");
    if (!recent || !columns || !dialog || (!catalog && !window.BmsChartRenderPipeline)) return;
    const picker = document.getElementById("recentIrPicker");
    if (picker) window.BmsRecentIr?.mount(picker);
    const slot = document.getElementById("selectedChartCardSlot");
    window.revealRecentVersionRow = (target, versionId, message) => {
      const current = selectedRows.get(target.querySelector(":scope > .rc-entry"));
      return current?.item.version.id === versionId ? current.reveal(message) : null;
    };
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      dialogSource = null;
      dialog.replaceChildren();
    });
    function closeDetachedDialog() {
      if (!dialog.open) return;
      if (dialogSource ? !dialogSource.isConnected : !recent.querySelector(".recent-summary")) dialog.close();
    }

    let pending = 0;
    function redraw() {
      if (!pending) pending = window.requestAnimationFrame(() => {
        pending = 0;
        fitComments(recent);
        recent.querySelectorAll(".rc-choice[aria-selected=true]").forEach(revealChoice);
        if (slot) {
          fitComments(slot);
          fitSelectedTitle(slot);
          slot.querySelectorAll(".rc-choice[aria-selected=true]").forEach(revealChoice);
        }
        document.querySelectorAll("canvas.rc-density").forEach(draw);
      });
    }
    window.addEventListener("resize", redraw);
    window.addEventListener("bms:themechange", redraw);
    window.addEventListener("pageshow", redraw);
    if (catalog) {
      window.BmsSearchRows = {
        render: renderSearchHit,
        refresh() {
          columns.hidden = !catalog.querySelector(".rc-entry");
          if (picker) picker.hidden = columns.hidden || !window.BmsRecentIr;
          closeDetachedDialog();
          window.scheduleChartMiniViewMount?.(catalog);
          redraw();
        }
      };
      return;
    }
    const filter = document.getElementById("recentCompletionFilter");
    const notice = document.getElementById("recentCompletionNotice");
    const counter = document.getElementById("recentCount");
    let hasNext = false;
    let batchSize = 0;
    let searching = false;
    function completionFilter() {
      return filter?.querySelector("input:checked")?.value || "all";
    }
    function showMatches() {
      const mode = completionFilter();
      const filtered = mode !== "all";
      const groups = recent.querySelectorAll(":scope > .rc-entry");
      let count = 0;
      recent.classList.toggle("rc-filtered", filtered);
      for (const group of groups) {
        const matches = !filtered || group.classList.contains("rc-has-finished") === (mode === "with");
        group.classList.toggle("rc-filtered-out", !matches);
        if (matches) count++;
      }
      if (filter) filter.hidden = !groups.length && !filtered;
      if (notice) {
        const label = mode === "with" ? "完成版あり" : "完成版なし";
        const unavailable = !groups.length && recent.querySelector(".rc-empty");
        notice.hidden = !unavailable && (!filtered || count > 0 || !groups.length);
        notice.textContent = notice.hidden ? "" : unavailable ? "このページに表示できる譜面はありません。"
          : searching ? "「" + label + "」に該当する曲を探しています…"
          : hasNext ? "ここまでに「" + label + "」に該当する曲はありません。続きを読み込むと、さらに探せます。"
          : "「" + label + "」に該当する曲はありません。";
      }
      columns.hidden = !count || !recent.querySelector(".recent-summary");
      const countText = groups.length ? count + "曲" : "";
      if (counter.textContent !== countText) counter.textContent = countText;
      redraw();
      return count;
    }
    filter?.addEventListener("change", async () => {
      let count = showMatches();
      if (completionFilter() === "all" || searching || !hasNext || count >= batchSize) return;
      // Scan only a small batch on explicit request. Keep the site's ordinary
      // load-more / retry button and all previously loaded entries intact.
      searching = true;
      try {
        showMatches();
        for (let page = 0; page < 3 && completionFilter() !== "all" && hasNext && count < batchSize; page++) {
          const result = await window.loadCharts({ append: true });
          if (!result) break;
          hasNext = result.pagination?.hasNext === true;
          count = showMatches();
        }
      } finally {
        searching = false;
        showMatches();
      }
    });
    window.addEventListener("chart-list-load-settled", () => {
      closeDetachedDialog();
      if (!recent.querySelector(".recent-summary")) {
        columns.hidden = true;
        counter.textContent = "";
        if (notice && !recent.querySelector(".rc-empty")) notice.hidden = true;
        if (filter) filter.hidden = completionFilter() === "all";
      }
    });

    window.BmsChartRenderPipeline.registerPostRenderStage({
      name: "recent-posts", order: 350, required: false,
      run(context) {
        const home = context.target === recent && context.mode !== "detail";
        if (!home && context.target !== slot) return;
        closeDetachedDialog();
        const selectedId = !home && window.BmsChartDetail?.getSelection?.().versionId;
        const entries = new Map(context.charts.map(entry => [entry.chart?.id, entry]));
        for (const group of context.renderedNodes) {
          const entry = entries.get(group.dataset?.chartId);
          if (!entry || !group.matches(".chart-group")) continue;
          const items = getItems(entry, group);
          const selected = !home && items.find(item => item.version.id === selectedId);
          if (home || selected) {
            renderEntry(entry, group, items, selected);
            if (selected) {
              const headings = columns.cloneNode(true);
              headings.removeAttribute("id");
              headings.hidden = false;
              group.prepend(headings);
              redraw();
            }
          } else {
            // Preserve the existing status messages for a withdrawn or unavailable target.
            for (const item of items) {
              const tag = item.row.querySelector(".version-label-stack");
              if (tag && window.BmsRecentIr) tag.append(ranking(item));
            }
          }
        }
        if (home) {
          hasNext = context.data.pagination?.hasNext === true;
          batchSize = Number(context.data.pagination?.pageSize) || context.charts.length;
          showMatches();
        }
      }
    });
  }

  return { mount, parseMap, density, dateLabel, latest, versionPlan, branchLayout, isFinished, greenDownload, description };
});

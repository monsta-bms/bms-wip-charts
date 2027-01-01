(() => {
  const listElement = document.querySelector("#chartList");
  const catalog = document.getElementById("compactVersionList");
  const interactionRoot = document.querySelector("#list") || listElement || catalog;
  const filterButton = document.querySelector("#favoriteFilterToggle");
  const storageKey = "bms-wip-charts:favorites:v1";
  const completedCollapseReason = "superseded_by_completed_descendant";

  if (!catalog && (!listElement
    || typeof window.BmsChartRenderPipeline?.registerDataStage !== "function"
    || typeof window.BmsChartRenderPipeline?.registerPostRenderStage !== "function")) {
    return;
  }

  let latestData = null;
  let favoriteOnly = false;
  let storageWarned = false;

  function makeVersionUiModel(version) {
    return typeof buildSharedVersionUiModel === "function"
      ? buildSharedVersionUiModel(version, { hasProgressMap: true })
      : null;
  }

  function html(value) {
    if (typeof escapeHtml === "function") {
      return escapeHtml(value);
    }

    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      const replacements = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return replacements[character];
    });
  }

  function warnStorage(stage, error) {
    if (storageWarned) {
      return;
    }

    storageWarned = true;
    console.warn("[favorites-storage] failed to access localStorage", {
      stage,
      message: error instanceof Error ? error.message : String(error)
    });
  }

  function readFavorites() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        return {};
      }

      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      warnStorage("read", error);
      return {};
    }
  }

  function writeFavorites(favorites) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(favorites || {}));
      return true;
    } catch (error) {
      warnStorage("write", error);
      return false;
    }
  }

  function hasFavorite(favorites, versionId) {
    return Boolean(versionId) && Object.prototype.hasOwnProperty.call(favorites || {}, versionId);
  }

  function getVersionId(version) {
    return version?.id || version?.versionId || "";
  }

  function isVersionFavoriteAvailable(version, uiModel = null) {
    return (uiModel || makeVersionUiModel(version))?.favorite.available === true;
  }

  function getParentVersionId(version) {
    return version?.parentVersionId || version?.parent_version_id || "";
  }

  function getBranchPath(version) {
    return version?.branchPath || version?.branch_path || "root";
  }

  function getParentBranchPath(version) {
    const parts = getBranchPath(version).split("/").filter(Boolean);
    return parts.length > 1 ? parts.slice(0, -1).join("/") : "";
  }

  function getDisplayVersion(version) {
    return version?.displayVersion || version?.display_version || "ver?.?";
  }

  function getChartId(entry) {
    const chart = entry?.chart || {};
    return chart.id || chart.chartId || entry?.chartId || "";
  }

  function getSongTitle(entry) {
    const song = entry?.song || {};
    return song.title || song.songTitle || song.name || entry?.songTitle || entry?.title || "";
  }

  function getChartName(entry, version) {
    const chart = entry?.chart || {};
    return version?.chartName
      || version?.chart_name
      || chart.name
      || chart.chartName
      || chart.chart_name
      || entry?.chartName
      || entry?.chart_name
      || "";
  }

  function buildVersionLabel(version) {
    if (window.BmsVersionLabels?.buildVersionPathLabel) {
      return window.BmsVersionLabels.buildVersionPathLabel(getBranchPath(version));
    }

    const parts = getBranchPath(version).split("/").filter(Boolean);
    const pathParts = parts[0] === "root" ? parts.slice(1) : parts;
    if (pathParts.length === 0) {
      return "BASE";
    }

    return pathParts.map((segment) => {
      const value = String(segment || "").trim().toLowerCase();
      if (!/^[a-z]+$/.test(value)) {
        return value || "0";
      }

      let number = 0;
      for (const character of value) {
        number = number * 26 + (character.charCodeAt(0) - 96);
      }
      return String(number);
    }).join("-");
  }

  function buildLookup(versions) {
    const byId = new Map();
    const byPath = new Map();
    versions.forEach((version) => {
      const versionId = getVersionId(version);
      if (versionId) {
        byId.set(versionId, version);
      }
      byPath.set(getBranchPath(version), version);
    });
    return { byId, byPath };
  }

  function getParentVersion(version, lookup) {
    const parentId = getParentVersionId(version);
    if (parentId && lookup.byId.has(parentId)) {
      return lookup.byId.get(parentId);
    }

    const parentPath = getParentBranchPath(version);
    return parentPath && lookup.byPath.has(parentPath) ? lookup.byPath.get(parentPath) : null;
  }

  function getDownloadBlockReason(version) {
    return version?.downloadBlockReason || version?.download_block_reason || "";
  }

  function normalizeFavoriteContextVersion(version) {
    const copy = { ...version };
    if (getDownloadBlockReason(copy) === completedCollapseReason) {
      copy.downloadBlocked = false;
      copy.download_blocked = false;
      copy.downloadBlockReason = null;
      copy.download_block_reason = null;
      copy.downloadBlockedAt = null;
      copy.download_blocked_at = null;
      copy.collapsedByCompletion = false;
      copy.collapsed_by_completion = false;
      copy.collapsedReason = null;
      copy.collapsed_reason = null;
      copy.collapsedAt = null;
      copy.collapsed_at = null;
      copy.collapsedByVersionId = null;
      copy.collapsed_by_version_id = null;
    }
    return copy;
  }

  function buildFavoriteVersionSet(versions, favorites) {
    const favoriteIds = new Set(Object.keys(favorites || {}));
    const visibleIds = new Set();
    if (favoriteIds.size === 0) {
      return visibleIds;
    }

    const lookup = buildLookup(versions);
    versions.forEach((version) => {
      const versionId = getVersionId(version);
      if (!favoriteIds.has(versionId) || !isVersionFavoriteAvailable(version)) {
        return;
      }

      let current = version;
      while (current) {
        const currentId = getVersionId(current);
        if (!currentId || visibleIds.has(currentId)) {
          break;
        }

        visibleIds.add(currentId);
        current = getParentVersion(current, lookup);
      }
    });

    return visibleIds;
  }

  function filterDataForFavorites(data, favorites) {
    const charts = Array.isArray(data?.charts) ? data.charts : [];
    const filteredCharts = charts.flatMap((entry) => {
      const versions = Array.isArray(entry.versions) ? entry.versions : [];
      const visibleIds = buildFavoriteVersionSet(versions, favorites);
      if (visibleIds.size === 0) {
        return [];
      }

      return [{
        ...entry,
        versions: versions
          .filter((version) => visibleIds.has(getVersionId(version)))
          .map(normalizeFavoriteContextVersion)
      }];
    });

    return { ...data, charts: filteredCharts };
  }

  function updateFilterButton() {
    if (!filterButton) {
      return;
    }

    filterButton.classList.toggle("is-active", favoriteOnly);
    filterButton.setAttribute("aria-pressed", favoriteOnly ? "true" : "false");
    filterButton.textContent = favoriteOnly ? "★ お気に入りのみ" : "☆ お気に入りのみ";
    filterButton.title = favoriteOnly ? "通常一覧に戻す" : "お気に入りversionと祖先だけを表示";
  }

  function setButtonState(button, active) {
    button.classList.toggle("is-favorite", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
    button.setAttribute("aria-label", active ? "お気に入りから外す" : "お気に入りに追加");
    button.title = active ? "お気に入りから外す" : "お気に入りに追加";
    button.textContent = active ? "★" : "☆";
    button.closest(".version-row")?.classList.toggle("is-favorite-version", active);
  }

  function createFavoriteButton() {
    const button = document.createElement("button");
    button.className = "favorite-version-button";
    button.type = "button";
    return button;
  }

  function lockFavoriteContextAppend(row, uiModel, chartId) {
    const actions = row.querySelector(".version-actions");
    const appendButton = actions?.querySelector([
      ".append-version-button",
      ".append-policy-disabled-button",
      ".append-disabled-intermediate",
      "button.secondary:not(.intermediate-toggle-button):not(.version-management-button):not(.version-comment-button)"
    ].join(", "));
    const managementButton = actions?.querySelector(".version-management-button") || null;
    const commentButton = actions?.querySelector(`.version-comment-button`) || null;
    const actionUi = window.BmsVersionActionUi;
    if (!actions
      || typeof actionUi?.createAppendControl !== "function"
      || typeof actionUi?.replaceControlIfChanged !== "function") {
      return;
    }
    actionUi.replaceControlIfChanged(
      appendButton,
      actionUi.createAppendControl(uiModel, { chartId }),
      { parent: actions, before: commentButton || managementButton }
    );
  }

  function versionMapByLabel(versions) {
    const map = new Map();
    versions.forEach((version) => {
      map.set(buildVersionLabel(version), version);
    });
    return map;
  }

  function mountFavorites(renderData, root = listElement, renderedNodes = null) {
    const favorites = readFavorites();
    const entries = Array.isArray(renderData?.charts) ? renderData.charts : [];
    const renderedGroups = Array.isArray(renderedNodes)
      ? renderedNodes.filter((node) => node.matches?.(".chart-group"))
      : [];
    const groups = renderedGroups.length > 0
      ? renderedGroups
      : Array.from(root.querySelectorAll(".chart-group"));

    entries.forEach((entry, chartIndex) => {
      const group = groups[chartIndex];
      if (!group) {
        return;
      }

      const versions = Array.isArray(entry.versions) ? entry.versions : [];
      const versionsByLabel = versionMapByLabel(versions);
      const rows = Array.from(group.querySelectorAll(".version-row.version-tree-row"));

      rows.forEach((row) => {
        const mainLabel = row.querySelector(".version-main-label");
        const titleLine = row.querySelector(".version-title-line");
        if (!mainLabel || !titleLine) {
          return;
        }

        const version = versionsByLabel.get(mainLabel.textContent.trim());
        if (!version) {
          return;
        }

        const uiModel = makeVersionUiModel(version);
        if (!isVersionFavoriteAvailable(version, uiModel)) {
          titleLine.querySelector(".favorite-version-button")?.remove();
          row.classList.remove("is-favorite-version");
          return;
        }

        const versionId = getVersionId(version);
        let button = titleLine.querySelector(".favorite-version-button");
        if (!button) {
          button = createFavoriteButton();
          mainLabel.insertAdjacentElement("afterend", button);
        }

        row.dataset.versionId = versionId;
        row.dataset.chartId = getChartId(entry);
        button.dataset.versionId = versionId;
        button.dataset.chartId = getChartId(entry);
        button.dataset.songTitle = getSongTitle(entry);
        button.dataset.chartName = getChartName(entry, version);
        button.dataset.versionLabel = buildVersionLabel(version);
        button.dataset.branchPath = getBranchPath(version);
        button.dataset.displayVersion = getDisplayVersion(version);
        setButtonState(button, hasFavorite(favorites, versionId));

        if (version.favoriteFilterIntermediate) {
          row.classList.add("is-intermediate-history");
          lockFavoriteContextAppend(row, uiModel, getChartId(entry));
        }
      });
    });
  }

  function mergeLatestData(data) {
    const charts = Array.isArray(data?.charts) ? data.charts : [];
    const nextIds = new Set(charts.map(getChartId));
    const existingCharts = Array.isArray(latestData?.charts) ? latestData.charts : [];
    return {
      ...(latestData || {}),
      ...data,
      charts: [
        ...existingCharts.filter((entry) => {
          const chartId = getChartId(entry);
          return chartId && !nextIds.has(chartId);
        }),
        ...charts
      ]
    };
  }

  function applyFavoriteFilter(context) {
    if (context.mode === "detail" || context.suppressFavorites) {
      return context.data;
    }

    latestData = context.mode === "append"
      ? mergeLatestData(context.originalData)
      : context.originalData;
    const favorites = readFavorites();
    return favoriteOnly ? filterDataForFavorites(context.data, favorites) : context.data;
  }

  function mountFavoriteStage(context) {
    if (favoriteOnly && context.mode !== "detail"
      && (!Array.isArray(context.data?.charts) || context.data.charts.length === 0)) {
      const status = context.target.querySelector(".list-status");
      if (status) {
        status.textContent = "お気に入り登録されたversionはありません。";
      }
    }
    mountFavorites(context.data, context.target, context.renderedNodes);
    updateFilterButton();
  }

  function rerenderLatest() {
    if (!latestData) {
      return;
    }

    window.BmsChartRenderPipeline.render(latestData, {
      target: listElement,
      mode: "replace",
      source: "favorite-filter"
    });
  }

  interactionRoot.addEventListener("click", (event) => {
    const button = event.target.closest(".favorite-version-button");
    if (!button) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const versionId = button.dataset.versionId || "";
    if (!versionId) {
      return;
    }

    const favorites = readFavorites();
    if (hasFavorite(favorites, versionId)) {
      delete favorites[versionId];
    } else {
      favorites[versionId] = {
        versionId,
        chartId: button.dataset.chartId || "",
        songTitle: button.dataset.songTitle || "",
        chartName: button.dataset.chartName || "",
        versionLabel: button.dataset.versionLabel || "",
        branchPath: button.dataset.branchPath || "",
        favoritedAt: new Date().toISOString()
      };
    }

    if (!writeFavorites(favorites)) {
      return;
    }

    interactionRoot.querySelectorAll(".favorite-version-button").forEach((candidate) => {
      if (candidate.dataset.versionId === versionId) {
        setButtonState(candidate, hasFavorite(favorites, versionId));
      }
    });

    if (catalog) catalog.dispatchEvent(new CustomEvent("bms:favorite-change"));
    if (favoriteOnly) {
      rerenderLatest();
      return;
    }

    setButtonState(button, hasFavorite(favorites, versionId));
  });

  if (catalog) {
    window.BmsSearchFavorites = {
      create(version, model) {
        if (!isVersionFavoriteAvailable(version, model)) return null;
        const button = createFavoriteButton();
        Object.assign(button.dataset, {
          versionId: version.id, chartId: version.chartId, songTitle: version.title || "",
          chartName: version.chartName || "", versionLabel: version.versionLabel || "",
          branchPath: version.branchPath || ""
        });
        setButtonState(button, hasFavorite(readFavorites(), version.id));
        return button;
      },
      refresh() {
        const favorites = readFavorites();
        interactionRoot.querySelectorAll(".favorite-version-button")
          .forEach(button => setButtonState(button, hasFavorite(favorites, button.dataset.versionId)));
      }
    };
    return;
  }

  filterButton?.addEventListener("click", () => {
    favoriteOnly = !favoriteOnly;
    updateFilterButton();
    rerenderLatest();
  });

  window.BmsChartRenderPipeline.registerDataStage({
    name: "favorites-filter",
    order: 100,
    required: true,
    run: applyFavoriteFilter
  });
  window.BmsChartRenderPipeline.registerPostRenderStage({
    name: "favorites",
    order: 200,
    required: true,
    run: mountFavoriteStage
  });

  window.mountFavoriteButtons = mountFavorites;

  updateFilterButton();
})();

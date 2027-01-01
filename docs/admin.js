(() => {
  const apiBaseUrl = window.API_BASE_URL || "https://bms-wip-charts-worker.monsta3228gsl.workers.dev";
  const pageSize = 50;
  const authForm = document.querySelector("#adminAuthForm");
  const tokenInput = document.querySelector("#adminToken");
  const refreshButton = document.querySelector("#adminRefreshButton");
  const statusElement = document.querySelector("#adminStatus");
  const summaryElement = document.querySelector("#adminQueueSummary");
  const listElement = document.querySelector("#adminRequestList");
  const previousButton = document.querySelector("#adminPreviousPage");
  const nextButton = document.querySelector("#adminNextPage");
  const pageStatus = document.querySelector("#adminPageStatus");
  const dialog = document.querySelector("#adminDecisionDialog");
  const decisionForm = document.querySelector("#adminDecisionForm");
  const decisionType = document.querySelector("#adminDecisionType");
  const decisionTitle = document.querySelector("#adminDecisionTitle");
  const decisionSong = document.querySelector("#adminDecisionSong");
  const decisionChart = document.querySelector("#adminDecisionChart");
  const decisionVersion = document.querySelector("#adminDecisionVersion");
  const decisionChildren = document.querySelector("#adminDecisionChildren");
  const decisionNote = document.querySelector("#adminDecisionNote");
  const decisionHint = document.querySelector("#adminDecisionHint");
  const decisionMessage = document.querySelector("#adminDecisionMessage");
  const decisionSubmit = document.querySelector("#adminDecisionSubmit");
  const closeButtons = Array.from(document.querySelectorAll("[data-admin-dialog-close]"));
  const cleanupOlderThanDays = document.querySelector("#adminCleanupOlderThanDays");
  const cleanupRefreshButton = document.querySelector("#adminCleanupRefreshButton");
  const cleanupSummary = document.querySelector("#adminCleanupSummary");
  const cleanupList = document.querySelector("#adminCleanupList");
  const cleanupPreviousButton = document.querySelector("#adminCleanupPreviousPage");
  const cleanupNextButton = document.querySelector("#adminCleanupNextPage");
  const cleanupPageStatus = document.querySelector("#adminCleanupPageStatus");
  const withdrawalRefreshButton = document.querySelector("#adminWithdrawalRefreshButton");
  const withdrawalSummary = document.querySelector("#adminWithdrawalSummary");
  const withdrawalList = document.querySelector("#adminWithdrawalList");
  const withdrawalPreviousButton = document.querySelector("#adminWithdrawalPreviousPage");
  const withdrawalNextButton = document.querySelector("#adminWithdrawalNextPage");
  const withdrawalPageStatus = document.querySelector("#adminWithdrawalPageStatus");

  if (
    !authForm || !tokenInput || !listElement || !dialog || !decisionForm
    || !cleanupOlderThanDays || !cleanupRefreshButton || !cleanupSummary || !cleanupList
    || !cleanupPreviousButton || !cleanupNextButton || !cleanupPageStatus
    || !withdrawalRefreshButton || !withdrawalSummary || !withdrawalList
    || !withdrawalPreviousButton || !withdrawalNextButton || !withdrawalPageStatus
  ) {
    return;
  }

  const state = {
    token: "",
    page: 1,
    total: 0,
    items: [],
    selected: null,
    decision: null,
    loading: false,
    cleanupPage: 1,
    cleanupTotal: 0,
    cleanupItems: [],
    cleanupLoading: false,
    withdrawalPage: 1,
    withdrawalTotal: 0,
    withdrawalItems: [],
    withdrawalLoading: false
  };

  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
      element.className = className;
    }
    if (text !== undefined) {
      element.textContent = text;
    }
    return element;
  }

  function parseApiDate(value) {
    const source = String(value || "").trim();
    if (!source) {
      return null;
    }
    const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(source)
      ? `${source.replace(" ", "T")}Z`
      : source;
    const date = new Date(normalized);
    return Number.isFinite(date.getTime()) ? date : null;
  }

  function formatDateTime(value) {
    const date = parseApiDate(value);
    if (!date) {
      return "不明";
    }
    return new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(date);
  }

  function setStatus(message, kind = "error") {
    statusElement.textContent = message;
    statusElement.dataset.kind = kind;
    statusElement.hidden = !message;
  }

  function setLoading(loading) {
    state.loading = loading;
    tokenInput.disabled = loading;
    refreshButton.disabled = loading || !state.token;
    previousButton.disabled = loading || state.page <= 1;
    const pageCount = Math.max(1, Math.ceil(state.total / pageSize));
    nextButton.disabled = loading || state.page >= pageCount;
    cleanupRefreshButton.disabled = loading || state.cleanupLoading || !state.token;
    withdrawalRefreshButton.disabled = loading || state.withdrawalLoading || !state.token;
    listElement.classList.toggle("is-loading", loading);
  }

  function setWithdrawalLoading(loading) {
    state.withdrawalLoading = loading;
    withdrawalRefreshButton.disabled = loading || state.loading || !state.token;
    withdrawalPreviousButton.disabled = loading || state.withdrawalPage <= 1;
    const pageCount = Math.max(1, Math.ceil(state.withdrawalTotal / pageSize));
    withdrawalNextButton.disabled = loading || state.withdrawalPage >= pageCount;
    withdrawalList.classList.toggle("is-loading", loading);
  }

  function setCleanupLoading(loading) {
    state.cleanupLoading = loading;
    cleanupOlderThanDays.disabled = loading;
    cleanupRefreshButton.disabled = loading || state.loading || !state.token;
    cleanupPreviousButton.disabled = loading || state.cleanupPage <= 1;
    const pageCount = Math.max(1, Math.ceil(state.cleanupTotal / pageSize));
    cleanupNextButton.disabled = loading || state.cleanupPage >= pageCount;
    cleanupList.classList.toggle("is-loading", loading);
  }

  async function requestJson(path, options = {}) {
    const response = await fetch(new URL(path, apiBaseUrl).toString(), {
      ...options,
      headers: {
        Authorization: `Bearer ${state.token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
    const responseText = await response.text();
    let body = null;
    try {
      body = responseText ? JSON.parse(responseText) : null;
    } catch {
      body = null;
    }
    if (!response.ok) {
      throw body || {
        code: "REQUEST_FAILED",
        message: "管理APIの呼び出しに失敗しました。",
        detail: `HTTP status ${response.status}`
      };
    }
    return body;
  }

  window.adminApiRequest = requestJson;

  function addState(container, label, kind = "") {
    const badge = createElement("span", `admin-state${kind ? ` ${kind}` : ""}`, label);
    container.append(badge);
  }

  function buildRequestRow(item) {
    const row = createElement("article", "admin-request-row");
    const visibleChildVersionCount = Number(
      item.visibleChildVersionCount ?? item.childVersionCount ?? 0
    );
    const totalChildVersionCount = Number(
      item.totalChildVersionCount ?? visibleChildVersionCount
    );
    if (!item.canApprove) {
      row.classList.add("is-blocked");
    }

    const requestCell = createElement("div", "admin-cell");
    requestCell.append(
      createElement("p", "admin-primary", formatDateTime(item.createdAt)),
      createElement("p", "admin-secondary", `申請ID　${item.requestId}`)
    );
    const message = createElement("p", "admin-message", item.message || "理由なし");
    message.title = item.message || "理由なし";
    requestCell.append(message);

    const versionCell = createElement("div", "admin-cell");
    versionCell.append(
      createElement("p", "admin-primary", `${item.songTitle} / ${item.chartName}`),
      createElement("p", "admin-secondary", `${window.BmsVersionUiModel.formatVersionLabel(item)} · ${item.author} · 進捗 ${item.progress}%`),
      createElement("p", "admin-secondary", `投稿日　${formatDateTime(item.versionCreatedAt)}`)
    );

    const stateCell = createElement("div", "admin-cell");
    const stateList = createElement("p", "admin-state-list");
    addState(
      stateList,
      `公開中の更新版 ${visibleChildVersionCount}件`,
      visibleChildVersionCount > 0 ? "is-warning" : ""
    );
    addState(stateList, `履歴上の更新版 ${totalChildVersionCount}件`);
    if (item.isHidden) {
      addState(stateList, "非表示済み", "is-hidden");
    }
    if (item.withdrawn) {
      addState(stateList, "取り消し済み");
    }
    if (item.downloadBlocked) {
      addState(stateList, "DL不可");
    }
    stateCell.append(stateList);
    if (item.downloadBlockReason) {
      stateCell.append(createElement("p", "admin-secondary", `DL停止理由　${item.downloadBlockReason}`));
    }

    const actionCell = createElement("div", "admin-actions");
    const approveButton = createElement("button", "admin-approve-button", "承認");
    approveButton.type = "button";
    approveButton.disabled = !item.canApprove;
    approveButton.title = item.canApprove
      ? "削除申請を承認して対象の版を非表示にする"
      : "更新版があるため承認できません";
    approveButton.addEventListener("click", () => openDecision(item, "approve"));
    const rejectButton = createElement("button", "admin-reject-button", "却下");
    rejectButton.type = "button";
    rejectButton.addEventListener("click", () => openDecision(item, "reject"));
    actionCell.append(approveButton, rejectButton);

    row.append(requestCell, versionCell, stateCell, actionCell);
    return row;
  }

  function renderList() {
    listElement.replaceChildren();
    if (state.items.length === 0) {
      listElement.append(createElement("p", "admin-empty", "承認待ちの削除申請はありません。"));
    } else {
      state.items.forEach((item) => listElement.append(buildRequestRow(item)));
    }
    const pageCount = Math.max(1, Math.ceil(state.total / pageSize));
    summaryElement.textContent = `${state.total}件 · 古い申請から表示`;
    pageStatus.textContent = `${state.page} / ${pageCount}`;
    previousButton.disabled = state.loading || state.page <= 1;
    nextButton.disabled = state.loading || state.page >= pageCount;
  }

  async function loadRequests() {
    if (!state.token) {
      setStatus("管理トークンを入力してください。", "error");
      return;
    }
    setLoading(true);
    setStatus("");
    try {
      const body = await requestJson(
        `/api/admin/delete-requests?status=pending&page=${state.page}&pageSize=${pageSize}`
      );
      state.items = Array.isArray(body?.items) ? body.items : [];
      state.total = Number(body?.total || 0);
      renderList();
      setStatus(`承認待ちの削除申請を${state.items.length}件読み込みました。`, "success");
    } catch (error) {
      const code = error?.code || "REQUEST_FAILED";
      const message = error?.message || "削除申請一覧の取得に失敗しました。";
      const detail = error?.detail || "通信状態を確認してください。";
      setStatus(`${message}\nエラーコード　${code}\n${detail}`, "error");
      if (code === "ADMIN_AUTH_REQUIRED") {
        state.token = "";
      }
    } finally {
      setLoading(false);
    }
  }

  function buildWithdrawalRow(item) {
    const row = createElement("article", "admin-request-row admin-withdrawal-row");
    const requestCell = createElement("div", "admin-cell");
    requestCell.append(
      createElement("p", "admin-primary", formatDateTime(item.requestedAt)),
      createElement("p", "admin-secondary", `申請ID　${item.withdrawalId}`),
      createElement("p", "admin-secondary", item.status === "pending" ? "管理者確認待ち" : String(item.status || "状態不明"))
    );

    const versionCell = createElement("div", "admin-cell");
    versionCell.append(
      createElement("p", "admin-primary", `${item.songTitle} / ${item.chartName}`),
      createElement("p", "admin-secondary", `${window.BmsVersionUiModel.formatVersionLabel(item)} / ${item.versionId}`)
    );

    const reasonCell = createElement("div", "admin-cell");
    reasonCell.append(
      createElement("p", "admin-primary", item.reason || "理由なし"),
      createElement("p", "admin-secondary", `処理区分　${item.handlingMode === "manual_review" ? "管理者確認" : item.handlingMode}`)
    );

    const dependencyCell = createElement("div", "admin-cell");
    const dependencyList = createElement("p", "admin-state-list");
    addState(
      dependencyList,
      item.hasDependencies ? "更新版・参照あり" : "更新版・参照なし",
      item.hasDependencies ? "is-warning" : ""
    );
    dependencyCell.append(
      dependencyList,
      createElement("p", "admin-secondary", `この版からの更新版 ${Number(item.directChildCount || 0)}件`),
      createElement("p", "admin-secondary", `折り畳み参照 ${Number(item.collapsedReferenceCount || 0)}件`),
      createElement("p", "admin-secondary", `旧削除申請 ${Number(item.legacyDeleteRequestCount || 0)}件`)
    );

    row.append(requestCell, versionCell, reasonCell, dependencyCell);
    return row;
  }

  function renderWithdrawalList() {
    withdrawalList.replaceChildren();
    if (state.withdrawalItems.length === 0) {
      withdrawalList.append(createElement("p", "admin-empty", "管理者確認待ちの取り下げ申請はありません。"));
    } else {
      state.withdrawalItems.forEach((item) => withdrawalList.append(buildWithdrawalRow(item)));
    }
    const pageCount = Math.max(1, Math.ceil(state.withdrawalTotal / pageSize));
    withdrawalSummary.textContent = `${state.withdrawalTotal}件 · 古い申請から表示`;
    withdrawalPageStatus.textContent = `${state.withdrawalPage} / ${pageCount}`;
    withdrawalPreviousButton.disabled = state.withdrawalLoading || state.withdrawalPage <= 1;
    withdrawalNextButton.disabled = state.withdrawalLoading || state.withdrawalPage >= pageCount;
  }

  async function loadWithdrawalRequests() {
    if (!state.token) return;
    setWithdrawalLoading(true);
    try {
      const body = await requestJson(
        `/api/admin/version-withdrawals?handlingMode=manual_review&page=${state.withdrawalPage}&pageSize=${pageSize}`
      );
      state.withdrawalItems = Array.isArray(body?.items) ? body.items : [];
      state.withdrawalTotal = Number(body?.total || 0);
      renderWithdrawalList();
    } catch (error) {
      const code = error?.code || "REQUEST_FAILED";
      setStatus(`${error?.message || "取り下げ申請一覧の取得に失敗しました。"}\nエラーコード　${code}`, "error");
      if (code === "ADMIN_AUTH_REQUIRED") state.token = "";
    } finally {
      setWithdrawalLoading(false);
    }
  }

  function openDecision(item, decision) {
    if (decision === "approve" && !item.canApprove) {
      setStatus("更新版がある申請は承認できません。却下は可能です。", "error");
      return;
    }
    state.selected = item;
    state.decision = decision;
    dialog.classList.toggle("is-rejecting", decision === "reject");
    decisionType.textContent = decision === "approve" ? "非表示の確認" : "却下理由の確認";
    decisionTitle.textContent = decision === "approve" ? "削除申請を承認" : "削除申請を却下";
    decisionSong.textContent = item.songTitle;
    decisionChart.textContent = item.chartName;
    decisionVersion.textContent = `${window.BmsVersionUiModel.formatVersionLabel(item)} / ${item.versionId}`;
    const visibleChildVersionCount = Number(
      item.visibleChildVersionCount ?? item.childVersionCount ?? 0
    );
    const totalChildVersionCount = Number(
      item.totalChildVersionCount ?? visibleChildVersionCount
    );
    decisionChildren.textContent = `公開中 ${visibleChildVersionCount}件 / 履歴上 ${totalChildVersionCount}件`;
    decisionNote.value = "";
    decisionNote.required = decision === "reject";
    decisionHint.textContent = decision === "approve"
      ? "承認すると対象の版が非表示になります。R2の譜面ファイルと進捗画像は残ります。"
      : "管理メモに却下理由を入力してください。削除申請によるDL制限だけを解除します。";
    decisionSubmit.textContent = decision === "approve" ? "承認する" : "却下する";
    decisionMessage.textContent = "";
    decisionMessage.hidden = true;
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    window.setTimeout(() => decisionNote.focus(), 0);
  }

  function closeDecision() {
    if (decisionSubmit.disabled) {
      return;
    }
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
    state.selected = null;
    state.decision = null;
  }

  async function submitDecision(event) {
    event.preventDefault();
    if (!state.selected || !state.decision) {
      return;
    }
    const adminNote = decisionNote.value.trim();
    if (state.decision === "reject" && !adminNote) {
      decisionMessage.textContent = "却下時は管理メモを入力してください。";
      decisionMessage.hidden = false;
      decisionNote.focus();
      return;
    }

    decisionSubmit.disabled = true;
    closeButtons.forEach((button) => { button.disabled = true; });
    decisionMessage.hidden = true;
    try {
      const body = await requestJson(
        `/api/admin/delete-requests/${encodeURIComponent(state.selected.requestId)}/${state.decision}`,
        { method: "POST", body: JSON.stringify({ adminNote }) }
      );
      const actionLabel = state.decision === "approve" ? "承認" : "却下";
      closeButtons.forEach((button) => { button.disabled = false; });
      decisionSubmit.disabled = false;
      closeDecision();
      await loadRequests();
      setStatus(
        `${actionLabel}しました。申請ID　${body.requestId}\n処理結果　${body.outcome}`,
        "success"
      );
    } catch (error) {
      const code = error?.code || "REQUEST_FAILED";
      decisionMessage.textContent = `${error?.message || "処理に失敗しました。"}\nエラーコード　${code}\n${error?.detail || ""}`;
      decisionMessage.hidden = false;
      if (code === "DELETE_REQUEST_HAS_DESCENDANTS" && state.selected) {
        state.selected.canApprove = false;
      }
    } finally {
      closeButtons.forEach((button) => { button.disabled = false; });
      decisionSubmit.disabled = false;
    }
  }

  function formatFileSize(value) {
    const bytes = Number(value);
    if (!Number.isFinite(bytes) || bytes < 0) {
      return "不明";
    }
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function buildCleanupRow(item) {
    const row = createElement("article", "admin-cleanup-row");

    const versionCell = createElement("div", "admin-cell");
    versionCell.append(
      createElement("p", "admin-primary", `${item.songTitle} / ${item.chartName}`),
      createElement("p", "admin-secondary", `${window.BmsVersionUiModel.formatVersionLabel(item)} · ${item.author}`),
      createElement("p", "admin-secondary", `版ID　${item.versionId}`)
    );

    const hiddenCell = createElement("div", "admin-cell");
    hiddenCell.append(
      createElement("p", "admin-primary", item.hiddenReason || "理由不明"),
      createElement("p", "admin-secondary", `非表示日時　${formatDateTime(item.hiddenAt)}`),
      createElement("p", "admin-secondary", `経過　${Number(item.ageDays)}日`)
    );

    const fileCell = createElement("div", "admin-cell");
    fileCell.append(
      createElement("p", "admin-primary", item.fileName || "ファイル名不明"),
      createElement("p", "admin-secondary", `${formatFileSize(item.fileSize)} · R2キー ${item.hasR2Key ? "登録あり" : "なし"}`),
      createElement("p", "admin-cleanup-sha", `SHA-256　${item.fileSha256 || "不明"}`),
      createElement("p", "admin-secondary", `ファイル削除日時　${item.fileDeletedAt || "未設定"}`)
    );

    const actionCell = createElement("div", "admin-cleanup-action");
    const confirmation = document.createElement("input");
    confirmation.type = "text";
    confirmation.placeholder = "DELETE_R2_FILE";
    confirmation.autocomplete = "off";
    confirmation.setAttribute("aria-label", `${item.versionId} の削除確認文字列`);
    const deleteButton = createElement("button", "admin-cleanup-delete-button", "譜面ファイルを削除");
    deleteButton.type = "button";
    deleteButton.disabled = true;
    deleteButton.title = "R2の譜面ファイルだけを削除します。進捗画像は残ります。";
    confirmation.addEventListener("input", () => {
      deleteButton.disabled = state.cleanupLoading || confirmation.value !== "DELETE_R2_FILE";
    });
    deleteButton.addEventListener("click", async () => {
      await deleteCleanupCandidate(item, confirmation.value, deleteButton, confirmation);
    });
    actionCell.append(
      createElement("p", "admin-cleanup-preserve-note", "進捗画像は残ります"),
      confirmation,
      deleteButton
    );

    row.append(versionCell, hiddenCell, fileCell, actionCell);
    return row;
  }

  function renderCleanupList() {
    cleanupList.replaceChildren();
    if (state.cleanupItems.length === 0) {
      cleanupList.append(createElement("p", "admin-empty", "削除候補はありません。"));
    } else {
      state.cleanupItems.forEach((item) => cleanupList.append(buildCleanupRow(item)));
    }
    const pageCount = Math.max(1, Math.ceil(state.cleanupTotal / pageSize));
    cleanupSummary.textContent = `${state.cleanupTotal}件 · 非表示から${Number(cleanupOlderThanDays.value)}日以上 · 進捗画像は残ります`;
    cleanupPageStatus.textContent = `${state.cleanupPage} / ${pageCount}`;
    cleanupPreviousButton.disabled = state.cleanupLoading || state.cleanupPage <= 1;
    cleanupNextButton.disabled = state.cleanupLoading || state.cleanupPage >= pageCount;
  }

  function getCleanupAgeDays() {
    const parsed = Number.parseInt(cleanupOlderThanDays.value, 10);
    const value = Number.isInteger(parsed) ? Math.max(30, parsed) : 30;
    cleanupOlderThanDays.value = String(value);
    return value;
  }

  async function loadCleanupCandidates() {
    if (!state.token) {
      setStatus("管理トークンを入力してください。", "error");
      return;
    }
    const olderThanDays = getCleanupAgeDays();
    setCleanupLoading(true);
    setStatus("");
    try {
      const body = await requestJson(
        `/api/admin/r2-cleanup-candidates?olderThanDays=${olderThanDays}&page=${state.cleanupPage}&pageSize=${pageSize}`
      );
      state.cleanupItems = Array.isArray(body?.items) ? body.items : [];
      state.cleanupTotal = Number(body?.total || 0);
      renderCleanupList();
      setStatus(`譜面ファイルの削除候補を${state.cleanupItems.length}件読み込みました。`, "success");
    } catch (error) {
      const code = error?.code || "REQUEST_FAILED";
      setStatus(
        `${error?.message || "譜面ファイルの削除候補の取得に失敗しました。"}\nエラーコード　${code}\n${error?.detail || ""}`,
        "error"
      );
      if (code === "ADMIN_AUTH_REQUIRED") {
        state.token = "";
      }
    } finally {
      setCleanupLoading(false);
    }
  }

  async function deleteCleanupCandidate(item, confirm, button, input) {
    if (confirm !== "DELETE_R2_FILE" || state.cleanupLoading) {
      return;
    }
    button.disabled = true;
    input.disabled = true;
    try {
      const body = await requestJson(
        `/api/admin/r2-cleanup/${encodeURIComponent(item.versionId)}/delete-file`,
        {
          method: "POST",
          body: JSON.stringify({
            confirm,
            olderThanDays: getCleanupAgeDays(),
            expectedHiddenAt: item.hiddenAt,
            expectedFileSha256: item.fileSha256
          })
        }
      );
      state.cleanupPage = 1;
      await loadCleanupCandidates();
      setStatus(
        `譜面ファイルの削除処理を記録しました。\n版ID　${body.versionId}\n処理結果　${body.outcome}\n進捗画像は残ります。`,
        "success"
      );
    } catch (error) {
      const code = error?.code || "REQUEST_FAILED";
      setStatus(
        `${error?.message || "譜面ファイルの削除処理に失敗しました。"}\nエラーコード　${code}\n${error?.detail || ""}`,
        "error"
      );
      input.disabled = false;
      button.disabled = input.value !== "DELETE_R2_FILE";
    }
  }

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    state.token = tokenInput.value.trim();
    tokenInput.value = "";
    state.page = 1;
    state.cleanupPage = 1;
    state.withdrawalPage = 1;
    await loadRequests();
    if (state.token) await loadWithdrawalRequests();
    if (state.token) {
      window.dispatchEvent(new CustomEvent("admin-authenticated"));
    }
  });
  refreshButton.addEventListener("click", loadRequests);
  withdrawalRefreshButton.addEventListener("click", async () => {
    state.withdrawalPage = 1;
    await loadWithdrawalRequests();
  });
  withdrawalPreviousButton.addEventListener("click", async () => {
    if (state.withdrawalPage > 1) {
      state.withdrawalPage -= 1;
      await loadWithdrawalRequests();
    }
  });
  withdrawalNextButton.addEventListener("click", async () => {
    const pageCount = Math.max(1, Math.ceil(state.withdrawalTotal / pageSize));
    if (state.withdrawalPage < pageCount) {
      state.withdrawalPage += 1;
      await loadWithdrawalRequests();
    }
  });
  previousButton.addEventListener("click", async () => {
    if (state.page > 1) {
      state.page -= 1;
      await loadRequests();
    }
  });
  nextButton.addEventListener("click", async () => {
    const pageCount = Math.max(1, Math.ceil(state.total / pageSize));
    if (state.page < pageCount) {
      state.page += 1;
      await loadRequests();
    }
  });
  cleanupRefreshButton.addEventListener("click", async () => {
    state.cleanupPage = 1;
    await loadCleanupCandidates();
  });
  cleanupPreviousButton.addEventListener("click", async () => {
    if (state.cleanupPage > 1) {
      state.cleanupPage -= 1;
      await loadCleanupCandidates();
    }
  });
  cleanupNextButton.addEventListener("click", async () => {
    const pageCount = Math.max(1, Math.ceil(state.cleanupTotal / pageSize));
    if (state.cleanupPage < pageCount) {
      state.cleanupPage += 1;
      await loadCleanupCandidates();
    }
  });
  decisionForm.addEventListener("submit", submitDecision);
  closeButtons.forEach((button) => button.addEventListener("click", closeDecision));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeDecision();
    }
  });
  dialog.addEventListener("cancel", (event) => {
    if (decisionSubmit.disabled) {
      event.preventDefault();
    }
  });
})();

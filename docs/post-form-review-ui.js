(() => {
  "use strict";

  const form = document.getElementById("chartForm");
  const summary = document.getElementById("postReviewSummary");
  const optionalFields = document.getElementById("optionalSongFields");
  if (!form || !summary) return;

  const fields = Object.freeze([
    { label: "ファイル", target: "chartFileDropZone", value: () => document.getElementById("chartFile")?.files?.[0]?.name || "未選択" },
    { label: "曲名", target: "title", value: () => valueOf("title") || "未入力" },
    { label: "差分名", target: "chartName", value: () => valueOf("chartName") || "未入力" },
    { label: "差分作者", target: "author", value: () => valueOf("author") || "未入力" },
    { label: "難易度", target: "difficultyPicker", focus: "difficultyManual", value: () => valueOf("difficulty") || "未選択" },
    { label: "投稿状態", target: "postStatePanelTitle", focus: "submissionStateIncomplete", value: submissionStateLabel },
    { label: "進捗", target: "progress", value: () => `${normalizeProgress(valueOf("progress"))}%` },
    { label: "追記受付", target: "allowAppend", value: () => document.getElementById("allowAppend")?.checked ? "受け付ける" : "受け付けない" },
    { label: "管理パスワード", target: "password", value: () => valueOf("password") ? "設定済み" : "未設定" }
  ]);

  function valueOf(id) {
    return String(document.getElementById(id)?.value || "").trim();
  }

  function normalizeProgress(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 0;
  }

  function submissionStateLabel() {
    const selected = form.querySelector('input[name="submissionState"]:checked')?.value;
    if (selected === "completed") return "通常の完成版";
    if (selected === "rejected_completed") return "没譜面";
    return "制作途中";
  }

  function fixedLabel(field) {
    const control = document.getElementById(field.target);
    if (field.target === "title" && control?.disabled) return "引き継ぎ";
    if (field.target === "allowAppend" && control?.disabled) return "自動";
    if (field.target === "progress" && control?.readOnly && !editableBlock()) return "固定";
    return "";
  }

  function editableBlock() {
    return form.querySelector('#progressMapBlocks .progress-map-block[tabindex="0"]:not(:disabled)')
      || form.querySelector("#progressMapBlocks .progress-map-block:not(:disabled)");
  }

  function makeRow(field, fixed) {
    const wrapper = document.createElement("div");
    wrapper.className = "post-review-row";
    const term = document.createElement("dt");
    term.textContent = field.label;
    const description = document.createElement("dd");
    const value = document.createElement("span");
    value.className = "post-review-value";
    const change = document.createElement(fixed ? "span" : "button");
    if (fixed) {
      change.className = "post-review-fixed";
      change.textContent = fixed;
    } else {
      change.className = "post-review-change";
      change.type = "button";
      change.dataset.reviewTarget = field.target;
      if (field.focus) change.dataset.reviewFocus = field.focus;
      change.textContent = "変更";
      change.setAttribute("aria-label", `${field.label}を変更`);
    }
    description.append(value, change);
    wrapper.append(term, description);
    return { wrapper, value, fixed };
  }

  const rows = new Map();
  function render() {
    for (const field of fields) {
      const fixed = fixedLabel(field);
      let row = rows.get(field);
      if (!row || row.fixed !== fixed) {
        const replacement = makeRow(field, fixed);
        if (row) row.wrapper.replaceWith(replacement.wrapper);
        else summary.append(replacement.wrapper);
        rows.set(field, replacement);
        row = replacement;
      }
      const value = field.value();
      if (row.value.textContent !== value) row.value.textContent = value;
    }
  }

  function revealOptionalFields() {
    if (optionalFields && ["subtitle", "subartist", "originUrl"].some((id) => Boolean(valueOf(id)))) {
      optionalFields.open = true;
    }
    render();
  }

  function focusField(targetId, focusId) {
    let target = document.getElementById(targetId);
    if (!target) {
      console.warn("[post-form-review] target not found", {
        code: "POST_REVIEW_TARGET_NOT_FOUND",
        targetId
      });
      return;
    }
    if (optionalFields?.contains(target)) optionalFields.open = true;
    if (targetId === "difficultyPicker") window.BmsDifficultyUi?.expand?.();
    let focusTarget = targetId === "difficultyPicker"
      ? target.querySelector('[aria-pressed="true"]') || target.querySelector("button")
      : document.getElementById(focusId) || target;
    if (targetId === "progress" && target.readOnly) {
      focusTarget = editableBlock();
      if (!focusTarget) return;
      target = document.getElementById("progressMap") || focusTarget;
    }
    if (targetId === "postStatePanelTitle") {
      focusTarget = form.querySelector('input[name="submissionState"]:checked:not(:disabled)') || focusTarget;
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
    window.requestAnimationFrame(() => focusTarget.focus({ preventScroll: true }));
  }

  summary.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-review-target]");
    if (!button) return;
    focusField(button.dataset.reviewTarget, button.dataset.reviewFocus);
  });

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  document.addEventListener("bms:post-state", render);
  document.addEventListener("bms:post-file-ready", revealOptionalFields);
  form.addEventListener("reset", () => window.requestAnimationFrame(() => {
    if (optionalFields) optionalFields.open = false;
    render();
  }));

  const observed = [
    document.getElementById("chartFileDropControl"),
    document.getElementById("incompleteStateControl"),
    document.getElementById("completionStateControl"),
    document.getElementById("rejectedProgressControl")
  ].filter(Boolean);
  const observer = new MutationObserver(render);
  observed.forEach((element) => observer.observe(element, {
    attributes: true,
    attributeFilter: ["data-state", "data-selected", "hidden", "aria-disabled"]
  }));

  window.addEventListener("pageshow", revealOptionalFields);
  revealOptionalFields();
})();

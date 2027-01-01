(function initializeRecentIr(factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.BmsRecentIr = api;
})(function createRecentIr() {
  "use strict";

  const providers = {
    bmsir: { name: "BMS-IR", icon: "bmsir.ico", short: "BI", base: "https://bms-ir.org/new/song?songmd5=" },
    stellaverse: { name: "STELLAVERSE IR", icon: "stellaverse.ico", short: "SV", base: "https://ir.stellabms.xyz/charts/" },
    mocha: { name: "Mocha", icon: "mocha.png", short: "Mo", base: "https://mocha-repository.info/songs/" },
    minir: { name: "MinIR", icon: "minir.png", short: "Mi", base: "https://www.gaftalk.com/minir/#/viewer/song/" },
    rian: { name: "rianIR", icon: "rian.ico", short: "Ri", base: "https://rianir.link/ranking?md5=" },
    bmz: { name: "BMZ IR", icon: "bmz.ico", short: "BZ", base: "https://bmz-player.hyrorre.workers.dev/charts/" },
    kaleid: { name: "Kaleid IR", icon: "kaleid.png", short: "K", base: "https://kaleidir.com/charts/" }
  };
  const storageKey = "bms-wip-charts:recent-ir:v1";
  const defaultPair = ["bmsir", "stellaverse"];
  const targets = new WeakMap();
  let current = defaultPair;
  let unsaved = false;

  function known(key) {
    return typeof key === "string" && Object.hasOwn(providers, key);
  }

  function selection(value) {
    return Array.isArray(value) && value.length === 2 && known(value[0]) && known(value[1]) && value[0] !== value[1]
      ? value.slice() : defaultPair.slice();
  }

  function change(pair, slot, key) {
    const next = selection(pair);
    if (!known(key) || (slot !== 0 && slot !== 1)) return next;
    if (next[1 - slot] === key) next[1 - slot] = next[slot];
    next[slot] = key;
    return next;
  }

  function isZip(file) {
    return typeof file?.name === "string" && /\.zip$/i.test(file.name.normalize("NFKC"));
  }

  function minirUrl(sha256) {
    return typeof sha256 === "string" && /^[a-f0-9]{64}$/i.test(sha256)
      ? providers.minir.base + sha256.toLowerCase() + "/0" : "";
  }

  function validZipIds(chartId, versionId) {
    return /^chart_[a-f0-9-]{36}$/i.test(chartId) && /^version_[a-f0-9-]{36}$/i.test(versionId);
  }

  function urlFor(key, chartId, version, model) {
    if (!known(key) || model?.canShowActions !== true || !model.versionId || model.versionId !== version?.id) return "";
    if (key !== "minir") {
      return typeof version.md5 === "string" && /^[a-f0-9]{32}$/i.test(version.md5)
        ? providers[key].base + version.md5.toLowerCase() : "";
    }
    // ZIP metadata identifies the archive. Only resolve its chart when MinIR is opened.
    if (isZip(version.file)) {
      if (!model.download?.available || !validZipIds(chartId, version.id)) return "";
      return "./recent-minir.html#" + new URLSearchParams({ chartId, versionId: version.id });
    }
    return /\.(bms|bme|bml)$/i.test(version.file?.name || "") ? minirUrl(version.file.sha256) : "";
  }

  function logo(key) {
    const provider = providers[key];
    const box = document.createElement("span");
    box.className = "rc-logo rc-logo-" + key;
    box.setAttribute("aria-hidden", "true");
    const img = document.createElement("img");
    img.alt = "";
    img.addEventListener("error", () => {
      box.textContent = provider.short;
      console.warn("[recent-ir/icon] icon not available", { provider: key });
    }, { once: true });
    img.src = "./recent/" + provider.icon;
    box.append(img);
    return box;
  }

  function fill(box) {
    const item = targets.get(box);
    if (!item) return;
    const { chartId, version, model, label } = item;
    box.replaceChildren(...current.map(key => {
      const name = providers[key].name;
      const url = urlFor(key, chartId, version, model);
      if (!url) {
        const unavailable = document.createElement("span");
        unavailable.className = "rc-ir-unavailable";
        unavailable.textContent = "—";
        unavailable.title = name + " のリンクは利用できません";
        unavailable.setAttribute("aria-label", unavailable.title);
        return unavailable;
      }
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      const useResolver = key === "minir" && isZip(version.file);
      // Only the same-site ZIP resolver needs the search page to offer a return link.
      a.rel = useResolver ? "noopener" : "noopener noreferrer";
      if (useResolver) a.referrerPolicy = "same-origin";
      const hint = useResolver ? "（ZIPから譜面を確認）" : "";
      a.title = name + hint;
      a.setAttribute("aria-label", name + " で " + label + " のランキングを開く" + hint + "（別タブ）");
      a.append(logo(key));
      return a;
    }));
  }

  function links(chartId, version, model, label) {
    const box = document.createElement("div");
    box.className = "rc-ir-links";
    targets.set(box, { chartId, version, model, label });
    fill(box);
    return box;
  }

  function mount(picker) {
    const title = document.createElement("strong");
    title.className = "rc-ir-label";
    title.textContent = "表示するIR";
    const options = document.createElement("div");
    options.id = "recentIrOptions";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "rc-ir-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", options.id);
    const status = document.createElement("small");
    status.setAttribute("role", "status");
    status.hidden = true;
    status.textContent = "IRの変更はこの画面でのみ有効です。";
    const selects = [0, 1].map(slot => {
      const label = document.createElement("label");
      label.className = "rc-provider";
      const select = document.createElement("select");
      select.setAttribute("aria-label", "IRリンク " + (slot + 1) + "つ目");
      for (const [id, provider] of Object.entries(providers)) select.add(new Option(provider.name, id));
      label.append(select);
      options.append(label);
      select.addEventListener("change", () => {
        current = change(current, slot, select.value);
        try {
          localStorage.setItem(storageKey, JSON.stringify(current));
          unsaved = false;
        } catch (error) {
          unsaved = true;
          console.warn("[recent-ir/save] preferences not saved", { reason: error.name });
        }
        refresh();
      });
      return select;
    });
    function refresh() {
      selects.forEach((select, slot) => {
        select.value = current[slot];
        select.parentNode.querySelector(".rc-logo")?.remove();
        select.before(logo(select.value));
      });
      options.classList.toggle("wide-first", current[0] === "stellaverse");
      toggle.replaceChildren(...current.map(logo), "IRを変更");
      status.hidden = !unsaved;
      document.querySelectorAll(".rc-ir-links").forEach(fill);
    }
    function restore() {
      if (unsaved) return;
      let pair;
      try {
        pair = selection(JSON.parse(localStorage.getItem(storageKey)));
      } catch (error) {
        pair = defaultPair;
        console.warn("[recent-ir/restore] using defaults", { reason: error.name });
      }
      if (pair.join() === current.join() && toggle.childNodes.length) return;
      current = pair;
      refresh();
    }
    function expand(active) {
      toggle.setAttribute("aria-expanded", String(active));
      options.classList.toggle("expanded", active);
    }
    toggle.addEventListener("click", () => expand(toggle.getAttribute("aria-expanded") !== "true"));
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true" && toggle.getClientRects().length) {
        expand(false);
        toggle.focus();
      }
    });
    window.addEventListener("storage", event => {
      if (event.key === storageKey || event.key === null) restore();
    });
    window.addEventListener("pageshow", restore);
    picker.replaceChildren(title, toggle, options, status);
    restore();
    picker.hidden = false;
  }

  return Object.freeze({ mount, links, selection, change, urlFor, isZip, validZipIds, minirUrl });
});

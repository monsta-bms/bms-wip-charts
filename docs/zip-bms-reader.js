(() => {
  const chartExtensions = new Set([".bms", ".bme", ".bml"]);
  const maxChartBytes = 2 * 1024 * 1024;
  const maxEntries = 160;
  const helperUrl = document.currentScript?.src || document.baseURI;
  const libraryUrl = new URL("./vendor/zip.min.js", helperUrl).href;
  let libraryPromise = null;

  class ZipSelectionError extends Error {}

  function createError(code, message) {
    const error = new ZipSelectionError(message);
    error.code = code;
    return error;
  }

  function getFinalExtension(filename) {
    const normalized = String(filename || "").normalize("NFKC").replace(/\\/g, "/");
    const baseName = normalized.split("/").pop() || "";
    const dotIndex = baseName.lastIndexOf(".");
    return dotIndex < 0 ? "" : baseName.slice(dotIndex).toLowerCase();
  }

  function loadLibrary() {
    if (window.zip?.ZipReader && window.zip?.BlobReader && window.zip?.Uint8ArrayWriter) {
      return Promise.resolve(window.zip);
    }
    if (libraryPromise) {
      return libraryPromise;
    }

    libraryPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = libraryUrl;
      script.async = true;
      script.dataset.zipBmsLibrary = "true";
      script.addEventListener("load", () => {
        if (window.zip?.ZipReader && window.zip?.BlobReader && window.zip?.Uint8ArrayWriter) {
          resolve(window.zip);
          return;
        }
        reject(createError("ZIP_BROWSER_LIBRARY_FAILED", "ZIP解析ライブラリを初期化できませんでした。"));
      }, { once: true });
      script.addEventListener("error", () => {
        reject(createError("ZIP_BROWSER_LIBRARY_FAILED", "ZIP解析ライブラリを読み込めませんでした。"));
      }, { once: true });
      document.head.append(script);
    }).catch((error) => {
      libraryPromise = null;
      throw error;
    });

    return libraryPromise;
  }

  async function extractSingleBms(file) {
    if (!(file instanceof Blob)) {
      throw createError("ZIP_BROWSER_INVALID_FILE", "ZIPファイルを読み取れませんでした。");
    }

    const zip = await loadLibrary();
    const reader = new zip.ZipReader(new zip.BlobReader(file), {
      useWebWorkers: false,
      useCompressionStream: true
    });

    try {
      const entries = await reader.getEntries();
      if (entries.length > maxEntries) {
        throw createError("ZIP_TOO_MANY_ENTRIES", `ZIP内の項目はフォルダーを含めて${maxEntries}件までです。`);
      }

      const charts = entries.filter((entry) => !entry.directory && chartExtensions.has(getFinalExtension(entry.filename)));
      if (charts.length === 0) {
        throw createError("ZIP_CHART_NOT_FOUND", "ZIPに譜面がありません。.bms / .bme / .bml のいずれかを1件入れてください。");
      }
      if (charts.length !== 1) {
        throw createError("ZIP_MULTIPLE_CHART_FILES", `ZIPに譜面が${charts.length}件あります。1件ずつ投稿してください。`);
      }

      const chart = charts[0];
      if (chart.encrypted || chart.zipCrypto) {
        throw createError("ZIP_ENCRYPTED", "暗号化されたZIPは解析できません。");
      }
      if (![0, 8].includes(chart.compressionMethod)) {
        throw createError("ZIP_UNSUPPORTED_COMPRESSION", "対応していないZIP圧縮方式です。");
      }
      if (!Number.isSafeInteger(chart.uncompressedSize) || chart.uncompressedSize < 0 || chart.uncompressedSize > maxChartBytes) {
        throw createError("ZIP_CHART_TOO_LARGE", "ZIP内の譜面ファイルは展開後2MBまでです。");
      }

      const bytes = await chart.getData(new zip.Uint8ArrayWriter(), {
        checkSignature: true,
        checkOverlappingEntry: true
      });
      if (bytes.byteLength > maxChartBytes || bytes.byteLength !== chart.uncompressedSize) {
        throw createError("ZIP_CHART_TOO_LARGE", "ZIP内の譜面ファイルを安全に展開できませんでした。");
      }

      return {
        fileName: chart.filename,
        buffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
      };
    } finally {
      await reader.close().catch(() => undefined);
    }
  }

  // Discard directory components and characters unsafe in downloaded filenames.
  function safeName(value) {
    const base = String(value || "").normalize("NFKC").split(/[\\/]/).pop()
      .replace(/[\u0000-\u001f\u007f<>:"|?*\u202a-\u202e\u2066-\u2069]/gu, "_");
    return Array.from(base).slice(0, 55).join("").trim().replace(/[. ]+$/u, "") || "BMS";
  }

  // Use the same checks for direct downloads and each member of a bundle.
  // A ZIP upload contributes only its score, never its wrapper or other files.
  async function loadChartFile(file, loadFile, index = 0) {
    const archive = getFinalExtension(file.name) === ".zip";
    const limit = archive ? 5 * 1024 * 1024 : maxChartBytes;
    if (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > limit || !/^[a-f0-9]{64}$/i.test(file.sha256)) {
      throw createError("ZIP_METADATA", "譜面のファイル情報を確認できません。");
    }
    const blob = await loadFile(file, index);
    if (blob.size !== file.size) throw createError("ZIP_SIZE", "ダウンロードしたファイルのサイズが一致しません。");
    const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
    const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
    if (hex !== file.sha256.toLowerCase()) throw createError("ZIP_MISMATCH", "ファイルの内容が一致しません。");
    const chart = archive ? await extractSingleBms(blob) : null;
    const name = (chart ? chart.fileName : file.name).normalize("NFKC");
    const ext = getFinalExtension(name);
    const score = chart ? new Blob([chart.buffer]) : blob;
    if (!chartExtensions.has(ext) || !score.size || score.size > maxChartBytes) {
      throw createError("ZIP_INVALID_SCORE", "譜面ファイルを確認できません。");
    }
    const stem = safeName(name.slice(0, -ext.length));
    const reserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(stem);
    return { name: (reserved ? "_" : "") + stem + ext, blob: score };
  }

  async function createChartArchive(title, files, loadFile) {
    if (!files.length) throw createError("ZIP_EMPTY", "対象の譜面がありません。");
    const zip = await loadLibrary();
    const writer = new zip.ZipWriter(new zip.BlobWriter("application/zip"), {
      useWebWorkers: false, level: 0
    });
    const digits = Math.max(2, String(files.length).length);
    for (const [index, file] of files.entries()) {
      const score = await loadChartFile(file, loadFile, index);
      const prefix = String(index + 1).padStart(digits, "0") + "_";
      await writer.add(prefix + score.name, new zip.BlobReader(score.blob));
    }
    const song = String(title || "").normalize("NFKC").replace(/[\\/]/g, "_");
    return { blob: await writer.close(), name: safeName(song) + "_完成版_" + files.length + "譜面.zip" };
  }

  window.BmsZipReader = Object.freeze({
    extractSingleBms,
    loadChartFile,
    createChartArchive,
    messageFor: (error) => error instanceof ZipSelectionError ? error.message : "",
    isLibraryLoaded: () => Boolean(window.zip?.ZipReader),
    libraryUrl
  });
})();

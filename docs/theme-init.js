(() => {
  "use strict";

  const storageKey = "bms-wip-charts:theme:v1";
  const allowedThemes = new Set(["white", "default", "dark"]);
  let theme = "default";

  const logStorageFailure = (code, stage, error) => {
    console.warn("[site-theme] storage operation failed", {
      code,
      stage,
      errorType: error instanceof Error ? error.name : typeof error
    });
  };

  try {
    const storedTheme = window.localStorage.getItem(storageKey);
    if (allowedThemes.has(storedTheme)) {
      theme = storedTheme;
    } else if (storedTheme !== null) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch (error) {
        logStorageFailure("THEME_STORAGE_REMOVE_FAILED", "init-invalid-value", error);
      }
    }
  } catch (error) {
    logStorageFailure("THEME_STORAGE_READ_FAILED", "init", error);
  }

  // A link back from the separately hosted difficulty tables carries the current choice.
  const url = new URL(window.location.href);
  const incoming = url.searchParams.get("theme");
  if (allowedThemes.has(incoming)) {
    theme = incoming;
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch (error) {
      logStorageFailure("THEME_STORAGE_WRITE_FAILED", "table-return", error);
    }
    // Do not let an old color override later choices on reload or become part of a shared URL.
    url.searchParams.delete("theme");
    try {
      window.history.replaceState(window.history.state, "", url);
    } catch (error) {
      console.warn("[site-theme] could not remove theme parameter", { errorType: error.name });
    }
  }

  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
})();

/* Self-hosted navigation. All paths stay relative to the published site root. */
(() => {
  "use strict";
  async function initialize() {
    const panel = document.querySelector(".docs-switcher");
    if (!panel) return;
    const { version, root } = panel.dataset;
    const language = panel.dataset.language.replaceAll("-", "_");
    const documentRoot = new URL(root || "./", window.location.href);
    const siteRoot = new URL("../../", documentRoot);
    const page = decodeURIComponent(window.location.pathname.slice(documentRoot.pathname.length)) || "index.html";
    const pickers = [...panel.querySelectorAll(".docs-picker")].map((picker) => ({
      button: picker.querySelector(".docs-badge"),
      popover: picker.querySelector(".docs-popover"),
    }));
    const statuses = panel.querySelectorAll("[role=status]");
    function closeAll(restoreFocus = false) {
      for (const { button, popover } of pickers) {
        if (restoreFocus && !popover.hidden) button.focus();
        popover.hidden = true;
        button.setAttribute("aria-expanded", "false");
      }
    }
    for (const { button, popover } of pickers) {
      button.addEventListener("click", () => {
        const opening = popover.hidden;
        closeAll();
        popover.hidden = !opening;
        button.setAttribute("aria-expanded", String(opening));
        if (opening) {
          const selected = popover.querySelector('[aria-current="true"]');
          if (selected) selected.scrollIntoView({ block: "nearest" });
        }
      });
    }
    document.addEventListener("click", (event) => {
      if (!panel.contains(event.target)) closeAll();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeAll(true);
    });
    panel.addEventListener("focusout", (event) => {
      if (!panel.contains(event.relatedTarget)) closeAll();
    });
    try {
      const response = await fetch(new URL("versions.json", siteRoot), { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const manifest = await response.json();
      const current = manifest.versions.find((item) => item.name === version);
      if (!current) throw new Error("Version missing from manifest");
      const currentLanguage = manifest.languages.find((item) => item.code === language);
      if (!currentLanguage) throw new Error("Language missing from manifest");
      panel.querySelector(".docs-badge-language").textContent = currentLanguage.label;
      panel.querySelector(".docs-badge-version").textContent = current.label;
      function destination(targetVersion, targetLanguage) {
        const target = manifest.versions.find((item) => item.name === targetVersion);
        const chosenLanguage = target.pages[targetLanguage] ? targetLanguage : Object.keys(target.pages)[0];
        const targetPage = target.pages[chosenLanguage].includes(page) ? page : "index.html";
        const url = new URL(`${encodeURIComponent(targetVersion)}/${encodeURIComponent(chosenLanguage)}/${targetPage}`, siteRoot);
        if (targetPage === page) {
          url.search = window.location.search;
          url.hash = window.location.hash;
        }
        return url.href;
      }
      function addOption(list, label, href, selected) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.className = "docs-option";
        link.href = href;
        link.title = label;
        const text = document.createElement("span");
        text.textContent = label;
        link.append(text);
        if (selected) {
          link.setAttribute("aria-current", "true");
          const check = document.createElement("span");
          check.className = "docs-option-check";
          check.textContent = "✓";
          check.setAttribute("aria-hidden", "true");
          link.append(check);
        }
        item.append(link);
        list.append(item);
      }
      const languageList = panel.querySelector("#docs-languages");
      for (const item of manifest.languages.filter((item) => current.pages[item.code])) {
        addOption(languageList, item.label, destination(version, item.code), item.code === language);
      }
      const versionList = panel.querySelector("#docs-versions");
      for (const item of manifest.versions) {
        addOption(versionList, item.label, destination(item.name, language), item.name === version);
      }
      statuses.forEach((status) => { status.textContent = ""; });
    } catch (error) {
      statuses.forEach((status) => {
        status.textContent = language === "zh_CN" ? "无法加载列表，请通过 HTTP 服务预览。" : "Could not load options. Preview over HTTP.";
      });
      console.error("Documentation navigation:", error);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
  else initialize();
})();

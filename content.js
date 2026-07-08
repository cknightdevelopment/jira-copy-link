/* Jira Copy Ticket as Link — content script.
 * Command/Ctrl+C on a ticket page or modal (with nothing selected) copies a
 * rich hyperlink "KEY Title" pointing at the canonical non-modal browse URL.
 * Instance-agnostic: runs on any *.atlassian.net Jira Cloud tenant. */
(() => {
  "use strict";

  const JIRA_KEY_RE = /[A-Z][A-Z0-9]+-\d+/;

  /* --- Key resolution ---------------------------------------------------- */

  function keyFromBrowsePath() {
    const m = location.pathname.match(/\/browse\/([A-Z][A-Z0-9]+-\d+)/);
    return m ? m[1] : null;
  }

  function keyFromQuery() {
    const params = new URLSearchParams(location.search);
    for (const name of ["selectedIssue", "issue", "issueKey"]) {
      const v = params.get(name);
      if (v && JIRA_KEY_RE.test(v)) {
        const m = v.match(JIRA_KEY_RE);
        return m[0];
      }
    }
    return null;
  }

  // Prefer the modal's focused issue (query param) when present, since the
  // board/backlog URL path won't contain the ticket key.
  function resolveKey() {
    return keyFromQuery() || keyFromBrowsePath();
  }

  /* --- Title resolution -------------------------------------------------- */

  function cleanText(s) {
    return (s || "").replace(/\s+/g, " ").trim();
  }

  function titleFromDom(key) {
    const selectors = [
      '[data-testid="issue.views.issue-base.foundation.summary.heading"]',
      '[data-testid*="summary.heading"]',
      '[data-testid*="summary"] h1',
      '[data-component-selector*="summary"] h1',
      'h1[data-test-id*="summary"]',
      "h1",
    ];
    for (const sel of selectors) {
      const nodes = document.querySelectorAll(sel);
      for (const node of nodes) {
        const text = cleanText(node.textContent);
        // Skip headings that are just the key or empty.
        if (text && text !== key && !/^[A-Z][A-Z0-9]+-\d+$/.test(text)) {
          return text;
        }
      }
    }
    return null;
  }

  function titleFromDocumentTitle(key) {
    let t = document.title || "";
    // Common form: "[ABC-10097] Fix login bug - Jira" or "ABC-10097 Fix ... - Company"
    t = t.replace(/\s*-\s*[^-]*$/, ""); // strip trailing " - Jira"/" - Company"
    t = t.replace(new RegExp("\\[?" + key + "\\]?\\s*", ""), "");
    t = cleanText(t);
    return t || null;
  }

  function resolveTitle(key) {
    return titleFromDom(key) || titleFromDocumentTitle(key) || key;
  }

  /* --- Clipboard --------------------------------------------------------- */

  function browseUrl(key) {
    return `${location.origin}/browse/${key}`;
  }

  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function copyLink(key, title) {
    const url = browseUrl(key);
    const label = `${key} ${title}`;
    const html = `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
    const plain = `${label} (${url})`;

    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const item = new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([plain], { type: "text/plain" }),
        });
        await navigator.clipboard.write([item]);
        return true;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(plain);
        return true;
      }
    } catch (err) {
      console.error("[Jira Copy Link] clipboard write failed", err);
    }
    return false;
  }

  /* --- Toast ------------------------------------------------------------- */

  let toastTimer = null;

  function showToast(message, isError) {
    let el = document.getElementById("jcl-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "jcl-toast";
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.toggle("jcl-toast--error", !!isError);
    // Force reflow so the transition re-runs on repeat copies.
    void el.offsetWidth;
    el.classList.add("jcl-toast--visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("jcl-toast--visible");
    }, 1800);
  }

  /* --- Keydown handler --------------------------------------------------- */

  function hasSelection() {
    const sel = window.getSelection();
    return !!sel && sel.toString().length > 0;
  }

  async function onKeyDown(e) {
    const isCopy = (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "c" || e.key === "C");
    if (!isCopy) return;
    if (hasSelection()) return; // let normal copy happen

    const key = resolveKey();
    if (!key) return; // not on a resolvable ticket — normal copy

    e.preventDefault();
    e.stopPropagation();

    const title = resolveTitle(key);
    const ok = await copyLink(key, title);
    if (ok) {
      showToast(`Copied ${key}`, false);
    } else {
      showToast(`Couldn't copy ${key}`, true);
    }
  }

  document.addEventListener("keydown", onKeyDown, true);
})();

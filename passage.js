/* ===== justtheconstitution — passage =====
   Touch only: tapping a paragraph selects it and opens a bottom bar with its
   citation and the copy, link and share actions. Mouse users get the hover
   buttons from reader.js instead.
   Depends on: core (el, copyText, showToast, registerTool), reader
               (passageOf), citations, share (buildSharePayload), nav
               (openShareFor), tweaks (getTweaks). */
(() => {
  const JTC = window.JTC;
  const { el, copyText, showToast } = JTC;

  let bar, citeEl, selected = null;

  function options() {
    const root = document.documentElement;
    return { locale: root.dataset.currentLocale || root.lang || "en", url: JTC.SITE_URL };
  }

  async function copy(text, message) {
    showToast(await copyText(text) ? JTC.t(message) : JTC.t("toast.copy_failed"));
  }

  function copyPassage() { copy(selected.text, "toast.copied"); }

  // "Plain" has no citation in it, so this button falls back to Bluebook.
  function copyCitation() {
    const mode = JTC.getTweaks().copyMode;
    copy(JTC.formatCitation(selected.source, selected.text, mode === "plain" ? "bluebook" : mode, options()), "toast.copied");
  }

  function copyLink() { copy(JTC.cite._urlFor(selected.source, options()), "toast.link_copied"); }

  function share(e) {
    const { host, source, text } = selected;
    if (navigator.share) {
      const { title, text: body, url } = JTC.buildSharePayload(source, text, "native", options());
      navigator.share({ title, text: body, url }).catch(() => {});
      return;
    }
    // This click would otherwise reach the handler that closes the popover.
    e.stopPropagation();
    const url = JTC.cite._urlFor(source, options());
    JTC.openShareFor({ source, text, url, title: source.label }, host.querySelector(".share-btn-passage"));
  }

  function build() {
    const button = (key, onClick) => el("button", { class: "passage-bar__btn", type: "button", onClick }, JTC.t(key));
    const closeBtn = el("button", {
      class: "passage-bar__btn passage-bar__close", type: "button", "aria-label": JTC.t("passage.close"), onClick: close
    });
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    citeEl = el("p", { class: "passage-bar__cite", role: "status" });
    bar = el("div", { class: "passage-bar", role: "region", "aria-label": JTC.t("passage.aria"), hidden: "" }, [
      citeEl,
      el("div", { class: "passage-bar__actions" }, [
        button("passage.copy", copyPassage),
        button("passage.cite", copyCitation),
        button("share.copy_link", copyLink),
        button("btn.share", share),
        closeBtn
      ])
    ]);
    document.body.appendChild(bar);
  }

  function open(host, passage) {
    JTC.openTool("passage");
    if (selected) selected.host.classList.remove("is-selected");
    selected = { host, source: passage.source, text: passage.getText().trim() };
    host.classList.add("is-selected");
    bar.hidden = false;
    citeEl.textContent = JTC.cite._bluebookCite(selected.source);

    // Lift the last line clear of the bar. If the paragraph runs on well past
    // the screen, leave the reader where they are.
    const bottom = host.getBoundingClientRect().bottom;
    const lineHeight = parseFloat(getComputedStyle(host).lineHeight) || 32;
    const limit = bar.getBoundingClientRect().top - 12;
    if (bottom > limit && bottom - lineHeight < window.innerHeight) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: bottom - limit, behavior: calm ? "instant" : "smooth" });
    }
  }

  function close() {
    if (!selected) return;
    const { host } = selected;
    const hadFocus = bar.contains(document.activeElement);
    host.classList.remove("is-selected");
    selected = null;
    bar.hidden = true;
    if (hadFocus) JTC.returnFocus(host.querySelector(".copy-btn"));
  }

  function init() {
    build();
    JTC.registerTool("passage", close);
    document.getElementById("text-pane").addEventListener("click", (e) => {
      if (!window.matchMedia("(hover: none)").matches) return;
      // Reader mode hides all share controls; it keeps its copy icons instead.
      if (document.documentElement.dataset.reader === "pure") return;
      if (e.target.closest("a,button")) return;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) return;
      const host = e.target.closest("p");
      const passage = host && JTC.passageOf(host);
      if (!passage) return;
      if (selected && selected.host === host) close();
      else open(host, passage);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && selected) { e.preventDefault(); close(); }
    });
  }

  JTC.initPassageBar = init;
})();

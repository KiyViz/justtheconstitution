/* ===== justtheconstitution — reader =====
   Hydrates the Constitution text build.js writes into #text-pane. Owns copy buttons, citation
   builders, full-text flatteners, and Markdown export.
   Depends on: core (el, copyText, showToast, SITE_URL), tweaks (getTweaks),
               images (setCurrentPage, openLightbox, manualImageMode write),
               window.CONSTITUTION. */
(() => {
  const JTC = window.JTC;
  const { el, copyText, showToast, SITE_URL } = JTC;
  const C = window.CONSTITUTION;

  const COPY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const SHARE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19v-3a6 6 0 0 1 6-6h8"/><path d="M15 6l4 4-4 4"/></svg>';

  // ── Source-object builders ──
  // Each in-document copy point is described by a structured `source` object
  // (see citations.js for the full shape). The citation engine maps that
  // shape to format-specific output (plain / Bluebook / MLA / Chicago /
  // Markdown / BibTeX). hasMultipleSections / hasMultipleClauses drive the
  // legally-accurate Bluebook granularity rule (skip § for single-section
  // articles, skip cl. for single-paragraph sections).
  function articleNum(a)  { return parseInt(a.id.split('-')[1], 10);  }
  function sectionNum(s)  { const m = /-s(\d+)$/.exec(s.id); return m ? parseInt(m[1], 10) : 1; }
  function amendmentNum(am) { return parseInt(am.id.split('-')[1], 10); }

  function preambleSrc()       { return { kind: "preamble",   anchor: "preamble",   label: JTC.t("section.preamble") }; }
  function signaturesSrc()     { return { kind: "signatures", anchor: "signatures", label: JTC.t("section.signatures") }; }
  function articleSrc(a)       { return { kind: "article",    art: articleNum(a), anchor: a.id, label: a.label }; }
  function sectionSrc(a, s) {
    return {
      kind: "section",
      art: articleNum(a),
      sec: sectionNum(s),
      hasMultipleSections: a.sections.length > 1,
      anchor: s.id,
      label: a.label + (s.label ? ", " + s.label : "")
    };
  }
  function paragraphSrc(a, s, paraIdx) {
    return {
      kind: "clause",
      art: articleNum(a),
      sec: sectionNum(s),
      cl: paraIdx + 1,
      hasMultipleSections: a.sections.length > 1,
      hasMultipleClauses: s.paragraphs.length > 1,
      anchor: `${s.id}-c${paraIdx + 1}`,
      label: `${a.label}${s.label ? ", " + s.label : ""}, ${JTC.t("prefix.paragraph")} ${paraIdx + 1}`
    };
  }
  function amendmentSrc(am) {
    return {
      kind: "amendment",
      am: amendmentNum(am),
      totalParas: am.paragraphs.length,
      anchor: am.id,
      label: `${JTC.t("prefix.amendment")} ${am.num}`
    };
  }
  function amendmentParaSrc(am, paraIdx) {
    return {
      kind: "amendment-section",
      am: amendmentNum(am),
      para: paraIdx + 1,
      totalParas: am.paragraphs.length,
      anchor: `${am.id}-s${paraIdx + 1}`,
      // Most amendments are one unnumbered paragraph; only the rest have sections.
      label: `${JTC.t("prefix.amendment")} ${am.num}`
        + (am.paragraphs.length > 1 ? `, ${JTC.t("prefix.section")} ${paraIdx + 1}` : "")
    };
  }

  // ── Format dispatcher ──
  // Plain mode (and signatures, which have no clean citation convention)
  // returns just the passage text. Other modes route through citations.js.
  function formatCopyPayload(text, source, mode, opts) {
    if (mode === "plain" || !JTC.formatCitation) return text;
    if (source && source.kind === "signatures") return text;
    return JTC.formatCitation(source, text, mode, opts);
  }

  // What each host element stands for, so passage.js can act on a tapped one.
  const passages = new WeakMap();

  function addCopyButton(host, getText, source, label) {
    if (source) passages.set(host, { source, getText: typeof getText === "function" ? getText : () => getText });
    const action = JTC.t("copy.passage");
    const ariaLabel = source && source.label ? `${action} — ${source.label}` : action;
    const btn = el("button", {
      class: "copy-btn",
      type: "button",
      "aria-label": ariaLabel,
      title: JTC.t("copy.to_clipboard")
    });
    btn.innerHTML = COPY_SVG;
    if (label) btn.appendChild(el("span", { class: "copy-label" }, label));
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = (typeof getText === "function" ? getText() : getText).trim();
      const mode = JTC.getTweaks().copyMode;
      const locale = document.documentElement.dataset.currentLocale
                  || document.documentElement.lang || "en";
      const opts = { locale, url: SITE_URL };
      const payload = formatCopyPayload(text, source, mode, opts);
      const ok = await copyText(payload);
      showToast(ok ? JTC.t("toast.copied") : JTC.t("toast.copy_failed"));
    });
    host.appendChild(btn);
    // Parity: every copy affordance gets a sibling share affordance.
    if (source) addShareButton(host, getText, source);
    return btn;
  }

  // Per-passage share button. Mirrors addCopyButton's hover-reveal pattern
  // and is rendered as a sibling so the two affordances appear side-by-
  // side. Click hands off to JTC.openShareFor in nav.js with a context
  // that lets the popover build platform-specific payloads (quote +
  // Bluebook citation + clause-level deep link).
  function addShareButton(host, getText, source) {
    const action = JTC.t("btn.share");
    const ariaLabel = source && source.label ? `${action} — ${source.label}` : action;
    const btn = el("button", {
      class: "share-btn-passage",
      type: "button",
      "aria-label": ariaLabel,
      title: JTC.t("share.title") || action
    });
    btn.innerHTML = SHARE_SVG;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const text = (typeof getText === "function" ? getText() : getText).trim();
      const locale = document.documentElement.dataset.currentLocale
                  || document.documentElement.lang || "en";
      const url = JTC.cite && JTC.cite._urlFor
        ? JTC.cite._urlFor(source, { locale, url: SITE_URL })
        : "";
      if (JTC.openShareFor) {
        JTC.openShareFor({ source, text, url, title: source && source.label }, btn);
      }
    });
    host.appendChild(btn);
    return btn;
  }

  // Flatten helpers — build text blobs at render time
  function articleFullText(a) {
    const lines = [`${a.label} — ${a.subtitle}`];
    a.sections.forEach(s => {
      if (s.label || s.heading) {
        lines.push("");
        lines.push([s.label, s.heading].filter(Boolean).join(" — "));
      }
      s.paragraphs.forEach(p => { lines.push(""); lines.push(p); });
    });
    return lines.join("\n");
  }
  function sectionFullText(s) {
    const lines = [];
    if (s.label || s.heading) lines.push([s.label, s.heading].filter(Boolean).join(" — "));
    s.paragraphs.forEach(p => { if (lines.length) lines.push(""); lines.push(p); });
    return lines.join("\n");
  }
  function amendmentFullText(am) {
    const lines = [`Amendment ${am.num} — ${am.subtitle}`];
    am.paragraphs.forEach(p => { lines.push(""); lines.push(p); });
    return lines.join("\n");
  }
  function signaturesFullText() {
    const S = C.signatures;
    const lines = [`${S.president.signed}, ${S.president.role}`, ""];
    S.groups.forEach(g => {
      lines.push(g.state + ":");
      g.names.forEach(n => {
        const name = typeof n === "string" ? n : n.signed;
        lines.push(`  ${name}`);
      });
      lines.push("");
    });
    return lines.join("\n").trim();
  }

  // ---- Text pane ----
  // The data file holds paragraph counts, not text (see renderStructure() in
  // build.js). Read the passages from the page so CONSTITUTION has the same shape
  // as data/constitution*.js. Must run before anything is added to the paragraphs.
  function fillText() {
    const text = id => document.getElementById(id).textContent;
    const passages = (count, prefix) => Array.from({ length: count }, (_, i) => text(prefix + (i + 1)));
    C.preamble.text = text(C.preamble.id).trim();
    C.articles.forEach(a => a.sections.forEach(s => { s.paragraphs = passages(s.paragraphs, `${s.id}-c`); }));
    C.amendments.forEach(am => { am.paragraphs = passages(am.paragraphs, `${am.id}-s`); });
  }

  // Walk pre-rendered DOM and attach interactive elements that build.js omits:
  // copy buttons on every copyable element, page-chip buttons on each article,
  // and the download CTA button. Selectors must match renderContent() in build.js.
  function hydrateText() {
    fillText();
    const pane = document.getElementById("text-pane");

    // Preamble
    const preP = pane.querySelector("#preamble > p.preamble");
    if (preP) addCopyButton(preP, C.preamble.text, preambleSrc(), JTC.t("copy.excerpt"));

    // Articles
    C.articles.forEach(a => {
      const art = document.getElementById(a.id);
      if (!art) return;
      const h2 = art.querySelector(".article-head h2");
      if (h2) addCopyButton(h2, () => articleFullText(a), articleSrc(a), JTC.t("copy.passage"));

      const sectionDrop = art.querySelector(":scope > .section-drop");
      if (sectionDrop && !sectionDrop.querySelector(".page-chip")) {
        const pageBtn = el("button", {
          class: "page-chip",
          title: JTC.t("image.view_original"),
          onClick: () => {
            JTC.manualImageMode = false;
            JTC.setCurrentPage(a.page);
            if (window.matchMedia("(max-width: 960px)").matches) JTC.openLightbox();
          }
        }, JTC.t("image.page_chip").replace("{n}", a.page));
        sectionDrop.appendChild(pageBtn);
      }

      a.sections.forEach(s => {
        const sec = document.getElementById(s.id);
        if (!sec) return;
        const sh = sec.querySelector(":scope > .section-head");
        if (sh) {
          const h3 = sh.querySelector("h3");
          if (h3) {
            addCopyButton(h3, () => sectionFullText(s), sectionSrc(a, s), JTC.t("copy.passage"));
          } else {
            addCopyButton(sh, () => sectionFullText(s), sectionSrc(a, s), JTC.t("copy.passage"));
          }
        }
        const paras = sec.querySelectorAll(":scope > p");
        paras.forEach((paraEl, i) => {
          const p = s.paragraphs[i];
          addCopyButton(paraEl, p, paragraphSrc(a, s, i), JTC.t("copy.excerpt"));
        });
      });
    });

    // Signatures
    const presBlock = pane.querySelector(".signatures__pres");
    if (presBlock) addCopyButton(presBlock, signaturesFullText, signaturesSrc(), JTC.t("copy.all"));

    // Amendments
    C.amendments.forEach(am => {
      const box = document.getElementById(am.id);
      if (!box) return;
      const h3 = box.querySelector(":scope > h3");
      if (h3) addCopyButton(h3, () => amendmentFullText(am), amendmentSrc(am), JTC.t("copy.passage"));
      const paras = box.querySelectorAll(":scope > p");
      paras.forEach((paraEl, i) => {
        const p = am.paragraphs[i];
        addCopyButton(paraEl, p, amendmentParaSrc(am, i), JTC.t("copy.excerpt"));
      });
    });

    // Download CTA — insert the button before the hint text.
    const cta = pane.querySelector(".download-cta");
    if (cta && !cta.querySelector(".download-cta__btn")) {
      const btn = el("button", { class: "download-cta__btn", type: "button", onClick: downloadMarkdown });
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg><span>' + JTC.t("download.button") + '</span>';
      const hint = cta.querySelector(".download-cta__hint");
      if (hint) cta.insertBefore(btn, hint);
      else cta.appendChild(btn);
    }
  }

  // ---- Download (Markdown) ----
  function buildMarkdown() {
    const L = [];
    L.push(`# ${JTC.t("doc.title")}`, "");
    L.push(`*${JTC.t("doc.tag")}*`, "");
    L.push(`## ${JTC.t("section.preamble")}`, "");
    L.push(C.preamble.text, "");

    C.articles.forEach(a => {
      L.push(`## ${a.label}${a.subtitle ? ` — ${a.subtitle}` : ""}`, "");
      a.sections.forEach(s => {
        if (s.label || s.heading) {
          const head = [s.label, s.heading].filter(Boolean).join(" — ");
          L.push(`### ${head}`, "");
        }
        s.paragraphs.forEach(p => L.push(p, ""));
      });
    });

    // Signatures: parchment-first, with numbered footnotes for common names
    L.push(`## ${JTC.t("section.signatures")}`, "");
    const fns = [];
    const sigMd = (entry) => {
      if (typeof entry === "string") return entry;
      fns.push(entry);
      return `${entry.signed}[^sig${fns.length}]`;
    };
    const pres = C.signatures.president;
    L.push(`**${sigMd(pres)}** — *${pres.role}*`, "");
    C.signatures.groups.forEach(g => {
      L.push(`### ${g.state}`, "");
      g.names.forEach(n => L.push(`- ${sigMd(n)}`));
      L.push("");
    });
    if (fns.length) {
      fns.forEach((f, i) => {
        const end = f.common.endsWith(".") ? "" : ".";
        L.push(`[^sig${i + 1}]: ${JTC.t("prefix.commonly_known")} ${f.common}${end}`);
      });
      L.push("");
    }

    L.push(`## ${JTC.t("section.amendments")}`, "");
    L.push(JTC.t("section.amendments_intro"), "");
    C.amendments.forEach(am => {
      L.push(`### ${JTC.t("prefix.amendment")} ${am.num} — ${am.subtitle}`, "");
      L.push(`*${JTC.t("prefix.ratified")} ${am.year}*`, "");
      am.paragraphs.forEach(p => L.push(p, ""));
    });

    L.push("---", "");
    L.push(JTC.t("md.source_footer"), "");
    return L.join("\n");
  }

  function downloadMarkdown() {
    const blob = new Blob([buildMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = JTC.t("download.filename");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  // Human label for any passage id, e.g. "Article I, Section 8, ¶ 3".
  function passageLabel(id) {
    if (id === "amendments") return JTC.t("section.amendments");
    for (let node = document.getElementById(id); node; node = node.parentElement && node.parentElement.closest(".anchor")) {
      const hosts = [node, ...node.querySelectorAll("p, h2, h3, .section-head, .signatures__pres")];
      const host = hosts.find(h => passages.has(h) && passages.get(h).source.anchor === node.id);
      if (host) return passages.get(host).source.label;
    }
    return "";
  }

  JTC.hydrateText = hydrateText;
  JTC.passageOf = host => passages.get(host);
  JTC.passageLabel = passageLabel;
  JTC.addCopyButton = addCopyButton;
  JTC.addShareButton = addShareButton;
  JTC.articleFullText = articleFullText;
  JTC.sectionFullText = sectionFullText;
  JTC.amendmentFullText = amendmentFullText;
  JTC.signaturesFullText = signaturesFullText;
  JTC.buildMarkdown = buildMarkdown;
  JTC.downloadMarkdown = downloadMarkdown;
})();

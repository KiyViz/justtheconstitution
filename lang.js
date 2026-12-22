/* ===== justtheconstitution — lang =====
   Language/locale switcher. The button names the language it switches to;
   build.js writes that name into the page.
   Depends on: core (el). */
(() => {
  const JTC = window.JTC;

  function init() {
    const root = document.documentElement;
    let locales;
    try { locales = JSON.parse(root.dataset.locales || "[]"); } catch { return; }
    const current = root.dataset.currentLocale || "en";
    if (!Array.isArray(locales) || locales.length < 2 || locales.some(l => !l || !/^[a-z]{2}$/.test(l.code))) return;

    const btn = document.getElementById("lang-btn");
    if (!btn) return;

    // Find the next locale to switch to
    const currentIdx = locales.findIndex(l => l.code === current);
    const nextLocale = locales[(currentIdx + 1) % locales.length];

    btn.addEventListener("click", () => {
      JTC.storage.setItem("jtc:lang", nextLocale.code);
      const hash = JTC.suppressHashSync || !JTC.readerReady ? location.hash
        : window.scrollY > 0 ? '#' + JTC.getReadingPassage() : '';
      location.href = "../" + nextLocale.code + "/" + hash;
    });
  }

  JTC.initLang = init;
})();

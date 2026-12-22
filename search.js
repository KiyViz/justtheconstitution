/* ===== justtheconstitution — search =====
   Client-side full-text search. Walks text nodes inside #text-pane, wraps
   matches in <mark class="search-hit"> without ever using innerHTML on user
   input. Above the text matches, a "Go to" list offers passages the query
   names (aliases.js).
   Depends on: core (el, scrollToId, scrollToPosition), aliases (findPlaces),
               reader (passageLabel), nav (openDrawer), window.CONSTITUTION. */
(() => {
  const JTC = window.JTC;
  const { el } = JTC;
  const C = window.CONSTITUTION;

  // State
  let matches = [];
  let currentIndex = -1;
  let places = [];         // passage ids offered under "Go to"
  let openOnEnter = false; // Enter opens the first place instead of the next match
  let lastQuery = '';
  let debounceTimer = null;
  let searchTrigger = null;

  // Elements resolved in init()
  let bar, input, countEl, prevBtn, nextBtn, statusEl, panel;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function clearHighlights() {
    const marks = document.querySelectorAll('#text-pane mark.search-hit');
    marks.forEach(mark => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
    matches = [];
    currentIndex = -1;
  }

  // The text keeps its 1787 spelling; modern spelling should still find it.
  const SPELLINGS = [
    [/defen[sc]e/gi, 'defen[sc]e'],
    [/choose|chuse/gi, '(?:choose|chuse)'],
    [/choosing|chusing/gi, '(?:choosing|chusing)'],
    [/labou?r/gi, 'labou?r']
  ];

  function buildRegex(query) {
    // Case-insensitive, escaped. Empty query returns null so callers skip.
    if (!query) return null;
    const pattern = SPELLINGS.reduce((p, [from, to]) => p.replace(from, to), escapeRegex(query));
    return new RegExp(pattern, 'gi');
  }

  function collectTextNodes(pane) {
    const walker = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
        // Skip text inside <mark>, <script>, <style>, <button> (copy-btn labels etc.)
        // and the touch hint, which is not part of the document.
        let p = node.parentElement;
        while (p && p !== pane) {
          const tag = p.tagName;
          if (tag === 'MARK' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'BUTTON' || p.classList.contains('passage-hint')) {
            return NodeFilter.FILTER_REJECT;
          }
          p = p.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) nodes.push(n);
    return nodes;
  }

  function highlight(query) {
    const pane = document.getElementById('text-pane');
    if (!pane) return [];
    const re = buildRegex(query);
    if (!re) return [];
    const hits = [];
    // Group inline text by its closest block. A drop cap or emphasized span
    // can split a phrase, but distinct paragraphs must never become one hit.
    const groups = new Map();
    collectTextNodes(pane).forEach(node => {
      const block = node.parentElement.closest('p,h1,h2,h3,h4,li,div,section') || pane;
      if (!groups.has(block)) groups.set(block, []);
      groups.get(block).push(node);
    });
    groups.forEach(nodes => {
      let text = '';
      const spans = nodes.map(node => {
        const start = text.length;
        text += node.nodeValue;
        return { node, start, end: text.length };
      });
      const found = Array.from(text.matchAll(re)).map(m => ({ start: m.index, end: m.index + m[0].length, marks: [] }));
      spans.forEach(({ node, start, end }) => {
        const overlaps = found.filter(hit => hit.start < end && hit.end > start);
        if (!overlaps.length) return;
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        overlaps.forEach(hit => {
          const from = Math.max(start, hit.start) - start;
          const to = Math.min(end, hit.end) - start;
          fragment.appendChild(document.createTextNode(node.nodeValue.slice(cursor, from)));
          const mark = document.createElement('mark');
          mark.className = 'search-hit';
          mark.textContent = node.nodeValue.slice(from, to);
          fragment.appendChild(mark);
          hit.marks.push(mark);
          cursor = to;
        });
        fragment.appendChild(document.createTextNode(node.nodeValue.slice(cursor)));
        node.parentNode.replaceChild(fragment, node);
      });
      hits.push(...found.map(hit => hit.marks));
    });
    return hits;
  }

  function scrollMatchIntoView(mark) {
    const rect = mark.getBoundingClientRect();
    const headerH = Math.max(JTC.scrollOffset(), panel.hidden ? 0 : panel.getBoundingClientRect().bottom);
    const targetY = rect.top + window.scrollY - headerH - 40;
    // Borrow scrollToId's suppress window so the hash observer doesn't fire
    // while we cross anchors on the way to the match.
    JTC.scrollToPosition(targetY);
    const passage = mark.closest('p[id],.anchor[id]');
    if (passage) {
      JTC.currentPassage = passage.id;
      history.replaceState(null, '', '#' + encodeURIComponent(passage.id));
    }
  }

  function activate(i) {
    if (!matches.length) {
      currentIndex = -1;
      updateCount();
      return;
    }
    const wrapped = ((i % matches.length) + matches.length) % matches.length;
    matches.flat().forEach(m => m.classList.remove('search-hit--active'));
    currentIndex = wrapped;
    const marks = matches[currentIndex];
    marks.forEach(mark => mark.classList.add('search-hit--active'));
    scrollMatchIntoView(marks[0]);
    updateCount();
  }

  function updateCount() {
    if (!countEl) return;
    if (!lastQuery) {
      countEl.textContent = '';
      countEl.classList.remove('search-bar__count--active');
      prevBtn.disabled = true; nextBtn.disabled = true;
      return;
    }
    if (!matches.length) {
      countEl.textContent = places.length ? '' : JTC.t("search.no_results");
      countEl.classList.remove('search-bar__count--active');
      prevBtn.disabled = true; nextBtn.disabled = true;
      return;
    }
    // Echo the query in the counter so users see their input was registered —
    // without it, the typed text on the left and the count on the right feel
    // disconnected. Capped at 30 chars so long queries don't push the bar around.
    const queryEcho = lastQuery.length > 30 ? lastQuery.slice(0, 30) + '…' : lastQuery;
    countEl.textContent = JTC.t("search.counter")
      .replace("{current}", currentIndex + 1)
      .replace("{total}", matches.length)
      .replace("{query}", queryEcho);
    countEl.classList.add('search-bar__count--active');
    prevBtn.disabled = false;
    nextBtn.disabled = false;
  }

  // ---- "Go to" list ----
  // What sits beside the label: a heading if the passage has one, else its text.
  function describe(id) {
    const m = /^(.*)-[cs](\d+)$/.exec(id);
    const am = C.amendments.find(a => a.id === (m ? m[1] : id));
    if (am) return m ? am.paragraphs[m[2] - 1] : am.subtitle;
    if (id === 'preamble') return C.preamble.text;
    const article = C.articles.find(a => a.id === id);
    if (article) return article.subtitle;
    for (const s of C.articles.flatMap(a => a.sections)) {
      if (s.id === id) return s.heading || s.paragraphs[0];
      if (m && s.id === m[1]) return s.paragraphs[m[2] - 1];
    }
    return '';
  }

  function goTo(id) {
    close();
    JTC.scrollToId(id);
  }

  function openContents() {
    close();
    JTC.openDrawer();
  }

  function renderPlaces() {
    panel.textContent = '';
    const help = lastQuery && !places.length && !matches.length;
    panel.hidden = !places.length && !help;
    if (help) {
      panel.appendChild(el('button', { class: 'search-places__row', type: 'button', onClick: openContents }, JTC.t('search.no_results_help')));
    } else if (places.length) {
      panel.appendChild(el('div', { class: 'search-places__head', id: 'search-places-head' }, JTC.t('search.goto')));
      const group = el('div', { role: 'group', 'aria-labelledby': 'search-places-head' });
      places.forEach(id => group.appendChild(el('button', { class: 'search-places__row', type: 'button', 'data-place': id, onClick: () => goTo(id) }, [
        el('span', { class: 'search-places__label' }, JTC.passageLabel(id)),
        el('span', { class: 'search-places__detail' }, describe(id))
      ])));
      panel.appendChild(group);
    }
  }

  function announce() {
    const found = places.length ? `${JTC.t('search.goto')}: ${places.map(JTC.passageLabel).join('; ')}. ` : '';
    const none = lastQuery && !places.length && !matches.length;
    statusEl.textContent = none ? JTC.t('search.no_results_help') : found + countEl.textContent;
  }

  function runSearch(query) {
    clearHighlights();
    lastQuery = query;
    const found = JTC.findPlaces(query, C);
    places = found.ids;
    if (query) matches = highlight(query);
    // A full name or reference wins over text matches. The start of one is only
    // a suggestion: "congress" should still find Congress, not a clause name.
    openOnEnter = places.length > 0 && (found.exact || !matches.length);
    renderPlaces();
    if (matches.length && !openOnEnter) activate(0);
    else updateCount();
    announce();
  }

  // Arrow keys walk input → rows; up from the first row returns to the input.
  function moveFocus(e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input, ...panel.querySelectorAll('button')];
    const at = stops.indexOf(document.activeElement);
    const next = stops[at + (e.key === 'ArrowDown' ? 1 : -1)];
    if (at < 0) return;
    e.preventDefault();
    if (next) next.focus();
  }

  function open() {
    if (!bar) return;
    if (JTC.openTool) JTC.openTool('search');
    if (bar.hidden) searchTrigger = document.activeElement;
    bar.hidden = false;
    input.focus();
    input.select();
  }

  function close() {
    if (!bar || bar.hidden) return;
    clearTimeout(debounceTimer);
    const returnToTrigger = bar.contains(document.activeElement);
    clearHighlights();
    lastQuery = '';
    if (input) input.value = '';
    bar.hidden = true;
    places = [];
    renderPlaces();
    updateCount();
    statusEl.textContent = '';
    if (returnToTrigger) JTC.returnFocus(searchTrigger);
  }

  function next() { if (matches.length) { activate(currentIndex + 1); announce(); } }
  function prev() { if (matches.length) { activate(currentIndex < 0 ? -1 : currentIndex - 1); announce(); } }

  function init() {
    bar = document.getElementById('search-bar');
    input = document.getElementById('search-input');
    countEl = document.getElementById('search-count');
    prevBtn = document.getElementById('search-prev');
    nextBtn = document.getElementById('search-next');
    statusEl = document.getElementById('search-status');
    panel = document.getElementById('search-places');
    if (!bar || !input) return;

    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => runSearch(input.value), 200);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        // If the debounce hasn't fired yet, run immediately so Enter has
        // something to act on.
        if (input.value !== lastQuery) {
          clearTimeout(debounceTimer);
          runSearch(input.value);
          if (!openOnEnter) return;
        }
        if (e.shiftKey) prev();
        else if (openOnEnter) goTo(places[0]);
        else next();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });

    bar.addEventListener('keydown', moveFocus);
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    document.getElementById('search-close').addEventListener('click', close);
    if (JTC.registerTool) JTC.registerTool('search', close);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && bar && !bar.hidden) {
        e.preventDefault();
        close();
      }
    });
  }

  JTC.openSearch = open;
  JTC.closeSearch = close;
  JTC.initSearch = init;
})();

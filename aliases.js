/* ===== justtheconstitution — aliases =====
   Turns what people call a passage into its anchor: "14th amendment",
   "art. I, § 8, cl. 3", "commerce clause". Both languages work on both pages.
   No DOM here, so the tests can run it in Node.
   Depends on: nothing. */
(() => {
  const JTC = (window.JTC = window.JTC || {});

  // An index, not interpretation: neutral, widely used names only. Do not add
  // contested or partisan labels.
  const ALIASES = [
    { id: "preamble", terms: { en: ["preamble", "we the people"], es: ["preámbulo", "nosotros el pueblo"] } },
    { id: "a1-s2-c3", terms: { en: ["three fifths clause", "census"], es: ["tres quintos", "censo"] } },
    { id: "a1-s4", terms: { en: ["elections clause"], es: ["cláusula de elecciones"] } },
    { id: "a1-s7-c2", terms: { en: ["presentment clause", "veto"], es: ["veto"] } },
    { id: "a1-s8-c1", terms: { en: ["taxing and spending", "general welfare clause"], es: ["impuestos y gasto", "bienestar general"] } },
    { id: "a1-s8-c3", terms: { en: ["commerce clause", "interstate commerce"], es: ["cláusula de comercio"] } },
    { id: "a1-s8-c4", terms: { en: ["naturalization", "bankruptcy"], es: ["naturalización", "quiebras"] } },
    { id: "a1-s8-c8", terms: { en: ["copyright clause", "patent clause"], es: ["derechos de autor", "patentes"] } },
    { id: "a1-s8-c11", terms: { en: ["declare war", "war powers"], es: ["declarar la guerra"] } },
    { id: "a1-s8-c18", terms: { en: ["necessary and proper clause", "elastic clause"], es: ["cláusula necesaria y apropiada"] } },
    { id: "a1-s9-c2", terms: { en: ["habeas corpus", "suspension clause"], es: ["habeas corpus"] } },
    { id: "a1-s9-c3", terms: { en: ["ex post facto", "bill of attainder"], es: ["ex post facto"] } },
    { id: "a1-s9-c7", terms: { en: ["appropriations clause", "power of the purse"], es: ["asignaciones"] } },
    { id: "a1-s9-c8", terms: { en: ["emoluments clause"], es: ["emolumentos"] } },
    { id: "a1-s10-c1", terms: { en: ["contracts clause"], es: ["cláusula de contratos"] } },
    { id: "a2-s1-c2", terms: { en: ["electoral college", "electors"], es: ["colegio electoral"] } },
    { id: "a2-s1-c5", terms: { en: ["natural born citizen", "presidential eligibility"], es: ["requisitos para ser presidente"] } },
    { id: "a2-s1-c8", terms: { en: ["oath of office", "presidential oath"], es: ["juramento presidencial"] } },
    { id: "a2-s2-c1", terms: { en: ["commander in chief", "pardon power"], es: ["comandante en jefe", "indulto"] } },
    { id: "a2-s2-c2", terms: { en: ["advice and consent", "appointments clause", "treaty clause"], es: ["consejo y consentimiento", "nombramientos"] } },
    { id: "a2-s2-c3", terms: { en: ["recess appointments"], es: ["nombramientos en receso"] } },
    { id: "a2-s3", terms: { en: ["state of the union", "take care clause"], es: ["estado de la unión"] } },
    { id: "a2-s4", terms: { en: ["impeachment clause", "high crimes and misdemeanors"], es: ["juicio político"] } },
    { id: "a3-s1", terms: { en: ["supreme court", "judicial power"], es: ["corte suprema", "tribunal supremo"] } },
    { id: "a3-s3", terms: { en: ["treason"], es: ["traición"] } },
    { id: "a4-s1", terms: { en: ["full faith and credit"], es: ["entera fe y crédito"] } },
    { id: "a4-s2-c1", terms: { en: ["privileges and immunities"], es: ["privilegios e inmunidades"] } },
    { id: "a4-s3-c1", terms: { en: ["new states", "statehood"], es: ["nuevos estados"] } },
    { id: "a4-s4", terms: { en: ["guarantee clause"], es: ["garantía republicana"] } },
    { id: "article-5", terms: { en: ["how to amend", "amendment process"], es: ["proceso de enmienda"] } },
    { id: "a6-s1-c2", terms: { en: ["supremacy clause"], es: ["cláusula de supremacía"] } },
    { id: "a6-s1-c3", terms: { en: ["oath clause", "religious test"], es: ["juramento", "prueba religiosa"] } },
    { id: "am-1", terms: { en: ["bill of rights", "free speech", "freedom of speech", "freedom of religion", "establishment clause", "free exercise", "free press", "right to assemble", "petition"], es: ["carta de derechos", "libertad de expresión", "libertad de religión", "libertad de prensa"] } },
    { id: "am-2", terms: { en: ["right to bear arms", "gun rights"], es: ["derecho a portar armas"] } },
    { id: "am-3", terms: { en: ["quartering"], es: ["alojamiento de soldados"] } },
    { id: "am-4", terms: { en: ["search and seizure", "warrant", "probable cause"], es: ["registros y allanamientos"] } },
    { id: "am-5", terms: { en: ["self incrimination", "double jeopardy", "takings clause", "eminent domain", "grand jury", "due process"], es: ["autoincriminación", "doble enjuiciamiento", "expropiación", "debido proceso"] } },
    { id: "am-6", terms: { en: ["right to counsel", "right to a lawyer", "speedy trial", "confrontation clause"], es: ["derecho a un abogado", "juicio rápido"] } },
    { id: "am-7", terms: { en: ["civil jury trial"], es: ["jurado en juicios civiles"] } },
    { id: "am-8", terms: { en: ["cruel and unusual punishment", "excessive bail"], es: ["castigos crueles", "fianza excesiva"] } },
    { id: "am-9", terms: { en: ["unenumerated rights"], es: ["derechos no enumerados"] } },
    { id: "am-10", terms: { en: ["reserved powers"], es: ["poderes reservados"] } },
    { id: "am-11", terms: { en: ["sovereign immunity"], es: ["inmunidad soberana"] } },
    { id: "am-12", terms: { en: ["electoral college"], es: ["colegio electoral"] } },
    { id: "am-13", terms: { en: ["abolition of slavery", "end of slavery"], es: ["abolición de la esclavitud"] } },
    { id: "am-14-s1", terms: { en: ["birthright citizenship", "citizenship clause", "equal protection", "due process"], es: ["ciudadanía por nacimiento", "igual protección", "debido proceso"] } },
    { id: "am-14-s3", terms: { en: ["insurrection clause", "disqualification clause"], es: ["insurrección", "inhabilitación"] } },
    { id: "am-15", terms: { en: ["voting rights race"], es: ["derecho al voto raza"] } },
    { id: "am-16", terms: { en: ["income tax"], es: ["impuesto sobre la renta"] } },
    { id: "am-17", terms: { en: ["election of senators"], es: ["elección de senadores"] } },
    { id: "am-18", terms: { en: ["prohibition"], es: ["prohibición"] } },
    { id: "am-19", terms: { en: ["women vote", "womens suffrage", "women's right to vote"], es: ["voto de la mujer", "sufragio femenino"] } },
    { id: "am-20", terms: { en: ["lame duck", "inauguration day"], es: ["toma de posesión"] } },
    { id: "am-21", terms: { en: ["repeal of prohibition"], es: ["derogación de la prohibición"] } },
    { id: "am-22", terms: { en: ["term limits", "two terms"], es: ["límite de mandatos"] } },
    { id: "am-23", terms: { en: ["dc electors"], es: ["electores de DC"] } },
    { id: "am-24", terms: { en: ["poll tax"], es: ["impuesto electoral"] } },
    { id: "am-25", terms: { en: ["presidential succession", "presidential disability"], es: ["sucesión presidencial"] } },
    { id: "am-26", terms: { en: ["voting age", "18 year olds vote"], es: ["edad para votar"] } },
    { id: "am-27", terms: { en: ["congressional pay"], es: ["salario del congreso"] } }
  ];

  function normalize(text) {
    return String(text).toLowerCase()
      .replace(/§+/g, " sec ")
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim()
      .replace(/^(the|la|el) /, "");
  }

  // ── Numbers: digits, Roman numerals, ordinals and words, up to 27 ──
  const NUMBERS = new Map();
  const add = (n, ...names) => names.forEach(name => NUMBERS.set(name, n));
  ("i ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi xvii xviii xix xx xxi xxii xxiii xxiv xxv xxvi xxvii")
    .split(" ").forEach((name, i) => add(i + 1, name));
  const EN = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
  const EN_TH = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth".split(" ");
  const ES = "uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete".split(" ");
  const ES_TH = "primer segund tercer cuart quint sext septim octav noven decim undecim duodecim".split(" ");
  EN.forEach((name, i) => add(i + 1, name));
  EN_TH.forEach((name, i) => add(i + 1, name));
  ES.forEach((name, i) => add(i + 1, name));
  for (let n = 1; n <= 7; n++) add(20 + n, `twenty ${EN[n - 1]}`, `twenty ${EN_TH[n - 1]}`);
  ES_TH.forEach((stem, i) => add(i + 1, stem + "o", stem + "a"));
  add(1, "primer");
  add(3, "tercer");
  add(19, "decimonono", "decimonona");
  add(20, "vigesimo", "vigesima");
  ES_TH.slice(0, 9).forEach((stem, i) => ["o", "a"].forEach(end => {
    add(11 + i, `decimo${stem}${end}`, `decimo ${stem}${end}`, `decima ${stem}${end}`);
    if (stem[0] === "o") add(11 + i, `decim${stem}${end}`);   // decimoctava, one "o"
    if (i < 7) add(21 + i, `vigesimo${stem}${end}`, `vigesimo ${stem}${end}`, `vigesima ${stem}${end}`);
  }));

  // Longest first, so "twenty first" is not read as "twenty".
  const NUM = "(\\d{1,2}(?:st|nd|rd|th|o|a|er|ra|da|ta|ma|va|na)?|"
    + [...NUMBERS.keys()].sort((a, b) => b.length - a.length).join("|") + ")";
  const AM = "(?:amendment|amend|amdt|am|enmienda|enm)";
  const ART = "(?:article|articulo|art)";
  const SEC = `(?: (?:section|seccion|sec) ${NUM})?`;
  const CL = `(?: (?:clause|clausula|cl) ${NUM})?`;
  const AM_RE = new RegExp(`^(?:${AM} ${NUM}|${NUM} ${AM})${SEC}$`);
  const ART_RE = new RegExp(`^(?:${ART} ${NUM}|${NUM} ${ART})${SEC}${CL}$`);
  const value = word => word === undefined ? null : NUMBERS.get(word) || parseInt(word, 10);

  // The anchor a numbered reference names, or null if there is no such place.
  function parseJump(q, C) {
    q = q.replace(/^(u s|us) const(itution)? /, "");
    let m = /^(\d{1,2})a$/.exec(q);          // "1a", "2a"
    if (m) m = [q, m[1]];
    else m = AM_RE.exec(q);
    if (m) {
      const am = C.amendments.find(a => a.id === `am-${value(m[1] || m[2])}`);
      const sec = value(m[3]);
      if (!am) return null;
      if (sec === null) return am.id;
      const count = am.paragraphs.length;
      return count > 1 && sec >= 1 && sec <= count ? `${am.id}-s${sec}` : null;
    }
    m = ART_RE.exec(q);
    if (!m) return null;
    const art = C.articles.find(a => a.id === `article-${value(m[1] || m[2])}`);
    if (!art) return null;
    const sec = value(m[3]), cl = value(m[4]);
    if (sec === null && cl === null) return art.id;
    // Articles V to VII have no numbered sections, so "art. VI, cl. 2" is complete.
    const section = sec === null ? art.sections.length === 1 && art.sections[0] : art.sections[sec - 1];
    if (!section) return null;
    if (cl === null) return section.id;
    return cl >= 1 && cl <= section.paragraphs.length ? `${section.id}-c${cl}` : null;
  }

  // Places a query names, best first. "exact" means the whole query is a
  // reference or a full name, not just the start of one.
  function findPlaces(query, C) {
    const q = normalize(query);
    if (!q) return { ids: [], exact: false };
    const jump = parseJump(q, C);
    const full = [], partial = [];
    ALIASES.forEach(({ id, terms }) => {
      const names = [...terms.en, ...terms.es].map(normalize);
      if (names.includes(q)) full.push(id);
      else if (q.length >= 3 && names.some(name => name.startsWith(q))) partial.push(id);
    });
    const ids = [...new Set([...(jump ? [jump] : []), ...full, ...partial])].slice(0, 5);
    return { ids, exact: Boolean(jump || full.length) };
  }

  JTC.ALIASES = ALIASES;
  JTC.findPlaces = findPlaces;
})();

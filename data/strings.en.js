// English UI string table — build-time input for i18n.
// This file is read by build.js, NOT served to browsers directly.
// Keys are used across build.js (build-time HTML injection) and
// client JS modules (via the JTC.STRINGS runtime object).

module.exports = {
  "footer.translation_link":  "Translation source",
  "footer.translation":       "The Spanish text is the National Archives translation.",
  "info.translation_archives": "National Archives: Spanish Constitution and amendments",
  "translation.errors":      "The National Archives’ Spanish translation contains errors, such as missing accents. We do not correct them.",
  "translation.repair":      "In Amendment XXVII we repaired only the letters garbled on the Archives’ web page.",
  "translation.gaps":        "Three short passages are not on that page and come from an earlier Spanish version: Article II, Section 1, Clause 3, and the two notes that end Article VII.",
  // ── Accessibility ──
  "a11y.skip_to_content":     "Skip to the Constitution",

  // ── Page metadata ──
  "meta.title":               "Just the Constitution — Read, Cite & Share the U.S. Constitution",
  "meta.description":         "Read the full U.S. Constitution and all 27 amendments online. Cite any line, share any clause, search the full text. No ads, no commentary, no paywall.",
  "meta.og_title":            "Just the Constitution — Ratified in 1788. Built for 2026.",
  "meta.og_description":      "The U.S. Constitution, made for the web. Read, cite, and share the founding document line-by-line. No ads. No commentary. No paywall.",

  // ── Document title / heading ──
  "doc.title":                "The Constitution of the United States",
  "doc.subtitle":             "The complete text, ratified in 1788, with all twenty-seven amendments.",
  "doc.tag":                  "We the People \u00b7 September 17, 1787",

  // ── Sections ──
  "section.main_document":    "Main Document",
  "section.amendments":       "Amendments",
  "section.amendments_intro": "Twenty-seven amendments ratified between 1791 and 1992. The first ten form the Bill of Rights.",
  "section.signatures":       "Signatures",
  "section.preamble":         "Preamble",

  // ── Amendment / Article prefixes ──
  "prefix.amendment":         "Amendment",
  "prefix.ratified":          "Ratified",
  "prefix.commonly_known":    "Commonly known as",
  "prefix.article":           "Article",
  "prefix.section":           "Section",
  "prefix.clause":            "Clause",
  "prefix.paragraph":         "\u00b6",

  // ── Citation ──
  // Legacy — kept for any remaining call sites; prefer
  // cite.constitution_short / cite.constitution_long below.
  "cite.us_constitution":     "U.S. Constitution",
  "cite.source_label":        "Source:",
  // Citation primitives — pulled by citations.js for the locale-aware engine.
  // These are the building blocks of Bluebook/MLA/Chicago citation strings.
  // English values; non-EN locales typically keep these in English (the
  // style guides themselves are anglophone) and rely on cite.translation_marker
  // to flag that the quoted text is a translation.
  "cite.constitution_long":   "U.S. Constitution",
  "cite.constitution_short":  "U.S. Const.",
  "cite.translation_marker":  "",
  "cite.bluebook.preamble":   "pmbl.",
  "cite.bluebook.signatures": "sigs.",
  "cite.bluebook.art":        "art.",
  "cite.bluebook.amend":      "amend.",
  "cite.bluebook.section":    "§",
  "cite.bluebook.clause":     "cl.",
  "cite.mla.const":           "US Const.",
  "cite.mla.preamble":        "preamble",
  "cite.mla.signatures":      "signatures",
  "cite.mla.art":             "art.",
  "cite.mla.amend":           "amend.",
  "cite.mla.section":         "sec.",
  "cite.mla.clause":          "cl.",
  "cite.chicago.art":         "art.",
  "cite.chicago.amend":       "amend.",
  "cite.chicago.section":     "§",
  "cite.chicago.clause":      "cl.",

  // ── Copy buttons ──
  "copy.excerpt":             "Copy excerpt",
  "copy.passage":             "Copy passage",
  "copy.all":                 "Copy all",
  "copy.to_clipboard":        "Copy to clipboard",

  // ── Toast messages ──
  "toast.copied":             "Copied",
  "toast.copy_failed":        "Copy failed",
  "toast.link_copied":        "Link copied",

  // ── Passage bar (touch screens) ──
  "passage.hint":             "Tap any paragraph to copy, cite or share it.",
  "passage.copy":             "Copy text",
  "passage.cite":             "Copy citation",
  "passage.aria":             "Selected passage",
  "passage.close":            "Close",

  // ── Resume notice ──
  "resume.notice":            "Resumed at {label}",
  "resume.top":               "Start from the top",

  // ── Header buttons ──
  "btn.contents":             "Contents",
  "btn.contents_aria":        "Open table of contents",
  "btn.contents_title":       "Contents (Shift+M)",
  "btn.search_aria":          "Search the document",
  "btn.search_title":         "Search (/)",
  "btn.search_label":         "Search",
  "btn.share":                "Share",
  "btn.share_aria":           "Share",
  "btn.share_title":          "Share (Shift+S)",
  "btn.reader_aria":          "Pure reader mode",
  "btn.reader_title":         "Reader mode (Shift+R)",
  "btn.reader_label":         "Reader",
  "btn.mode_aria":            "Toggle dark mode",
  "btn.mode_title":           "Dark / light (Shift+D)",
  "btn.mode_label":           "Mode",
  "btn.settings_aria":        "Open settings",
  "btn.settings_title":       "Settings (,)",
  "btn.settings_label":       "Settings",

  // ── Search bar ──
  "search.placeholder":       "Search the document",
  "search.prev_aria":         "Previous match",
  "search.prev_title":        "Previous (Shift+Enter)",
  "search.next_aria":         "Next match",
  "search.next_title":        "Next (Enter)",
  "search.close_aria":        "Close search",
  "search.close_title":       "Close (Esc)",
  "search.no_results":        "No results",
  "search.no_results_help":   "No matches. Try the contents.",
  "search.goto":              "Go to",
  "search.counter":           "{current} of {total} for “{query}”",

  // ── Progress bar ──
  "progress.aria":            "Reading progress",
  "progress.preamble":        "Preamble",
  "progress.preamble_short":  "Pre",
  "progress.signatures":      "Signatures",
  "progress.signatures_short":"Sig",

  // ── TOC ──
  "toc.drawer_aria":          "Table of contents",
  "toc.close_aria":           "Close contents",
  "toc.inline_aria":          "Contents (sidebar)",
  "toc.download_aria":        "Download Markdown transcript",
  "toc.download_title":       "Download transcript",

  // ── Text pane ──
  "text.pane_aria":           "Constitution text",

  // ── Image pane ──
  "image.pane_aria":          "Original parchment image",
  "image.page_tag_prefix":    "PAGE 0",
  "image.prev_aria":          "Previous page image",
  "image.prev_title":         "Previous image",
  "image.next_aria":          "Next page image",
  "image.next_title":         "Next image",
  "image.zoom_aria":          "Zoom in",
  "image.zoom_title":         "Zoom",
  "image.download_aria":      "Download high-res",
  "image.download_title":     "Download",
  "image.collapse_aria":      "Hide parchment pane",
  "image.collapse_title":     "Hide parchment",
  "image.expand_aria":        "Show parchment pane",
  "image.expand_title":       "Show parchment",
  "image.frame_aria":         "Original Constitution parchment",
  "image.img_alt":            "Original parchment, current page",
  "image.source_link":        "High-res \u2197",
  "image.error_prefix":       "Couldn\u2019t load",
  "image.error_view":         "View the",
  "image.error_link":         "high-res originals",
  "image.error_suffix":       "on the National Archives.",
  "image.page_caption_1":     "Preamble through Article I, \u00a77",
  "image.page_caption_2":     "Article I, \u00a78 through Article II, \u00a71",
  "image.page_caption_3":     "Article II, \u00a72 through Article IV",
  "image.page_caption_4":     "Article V through signatures",
  "image.bor_title":          "Bill of Rights",
  "image.bor_tag":            "BILL OF RIGHTS",
  "image.bor_caption":        "Ratified December 15, 1791 \u2014 Amendments I\u2013X",
  "image.view_original":      "View original page",
  "image.page_chip":          "Page {n} →",

  // ── Lightbox ──
  "lb.aria":                  "Enlarged parchment",
  "lb.caption_label":         "Caption",
  "lb.zoom_out_aria":         "Zoom out",
  "lb.zoom_out_title":        "Zoom out",
  "lb.zoom_in_aria":          "Zoom in",
  "lb.zoom_in_title":         "Zoom in",
  "lb.reset_aria":            "Reset zoom",
  "lb.reset_title":           "Reset",
  "lb.download_aria":         "Download full-res",
  "lb.download_title":        "Download full-res",
  "lb.download_span":         "Full res",
  "lb.close_aria":            "Close",
  "lb.close_title":           "Close",
  "lb.img_alt":               "Full-resolution parchment",

  // ── Settings panel ──
  "settings.title":           "Settings",
  "settings.close_aria":      "Close settings",
  "settings.tools":           "Tools",
  "settings.mode":            "Mode",
  "settings.mode_light":      "Light",
  "settings.mode_dark":       "Dark",
  "settings.mode_oled":       "OLED",
  "settings.color":           "Color",
  // Citation format — shown above the fold in the settings pane.
  // Each chip names the style it produces so users can pick by name
  // rather than guessing what an abbreviation means.
  "settings.copy_label":      "Citation style",
  "settings.copy_plain":      "Plain text",
  "settings.copy_bluebook":   "Bluebook",
  "settings.copy_mla":        "MLA",
  "settings.copy_chicago":    "Chicago",
  "settings.copy_markdown":   "Markdown",
  "settings.copy_bibtex":     "BibTeX",
  "settings.text_size":       "Text size",
  "settings.size_small":      "Small",
  "settings.size_medium":     "Medium",
  "settings.size_large":      "Large",
  "settings.advanced":        "Advanced settings",
  "settings.typeface":        "Typography",
  "settings.font_default":    "Default",
  "settings.font_serif":      "Serif",
  "settings.font_sans":       "Sans-serif",
  "settings.font_mono":       "Mono",
  "settings.reset_aria":      "Reset all settings to defaults",
  "settings.reset_title":     "Reset settings",
  "settings.reset_toast":     "Settings reset",
  "settings.switch_dark":     "Switch to dark mode",
  "settings.switch_dark_short":"Switch to dark (Shift+D)",
  "settings.switch_oled":     "Switch to OLED",
  "settings.switch_oled_short":"Switch to OLED (Shift+D)",
  "settings.switch_light":    "Switch to light mode",
  "settings.switch_light_short":"Switch to light (Shift+D)",

  // ── Reader mode overlay ──
  "reader.exit_aria":         "Exit reader",
  "reader.exit_label":        "Exit reader",
  "reader.switch_mode_aria":  "Switch mode",
  "reader.switch_mode_title": "Light / Dark / OLED (Shift+D)",
  "reader.settings_aria":     "Open settings",
  "reader.settings_title":    "Settings (,)",

  // ── Share popover ──
  "share.aria":               "Share",
  "share.title":              "Share this passage",
  "share.copy_link":          "Copy link",
  "share.email":              "Email",
  "share.more":               "More\u2026",
  "share.x":                  "X",
  "share.reddit":             "Reddit",
  "share.email_subject_default": "The Constitution, line-by-line",
  "share.email_body_prefix":  "A clean, free web edition of the U.S. Constitution. Cite any line, share any clause, search the full text. ",
  "share.page_tweet_text":    "Read the U.S. Constitution online — every clause, one link away.",
  "share.page_native_title":  "Just the Constitution — read, cite, and share the U.S. Constitution line-by-line.",
  "share.toast_default":      "Link copied",

  // ── Download CTA ──
  "download.heading":         "Take it with you.",
  "download.description":     "The full document \u2014 preamble, articles, signatures, all twenty-seven amendments \u2014 as a plain text file. Works offline, in any app.",
  "download.button":          "Download transcript",
  "download.filename":        "us-constitution.md",
  "download.hint":            "us-constitution.md \u00b7 plain text",

  // ── Markdown export ──
  "md.source_footer":         "Source: [justtheconstitution.org](https://justtheconstitution.org)",

  // ── Footer ──
  "footer.sources":           "Sources.",
  "footer.national_archives": "National Archives",
  "footer.sources_pre":       "Transcription of Articles I–VII and signatures from the",
  "footer.sources_post":      ", preserving the original spelling and punctuation as inscribed by Jacob Shallus on the parchment on display in the Rotunda of the National Archives Museum.",
  "footer.sources_amend_pre": "Amendments I–XXVII from the",
  "footer.ncc":               "National Constitution Center",
  "footer.sources_compared":  "Both sources were compared; no substantive discrepancies were found.",
  "footer.images":            "Images.",
  "footer.images_pre":        "Page scans are courtesy of the",
  "footer.images_link":       "National Archives \u2014 High Resolution Downloads",
  "footer.images_post":       ". Full-resolution TIFF and JPEG files for print are available there.",
  "footer.tagline":           "The Constitution, line-by-line.",
  "footer.byline":            "A KiyViz project.",
  "footer.support":           "Support this project",
  "footer.info_link":         "About · Privacy · Contact",
  "footer.contact_email":     "feedback@justtheconstitution.org",

  // ── Info page ──
  "info.title":               "About — Just the Constitution",
  "info.meta_description":    "What justtheconstitution.org is, why it exists, and how we handle your data.",
  "info.mission_heading":     "About this site",
  "info.mission_salutation":  "Dear reader,",
  "info.mission_p1":          "justtheconstitution.org presents the full text of the United States Constitution and its twenty-seven amendments alongside facsimiles of the original parchment. No ads. No commentary. No paywall. Just the founding document, readable and free.",
  "info.mission_p2":          "Everyone is welcome. This site is built for students, educators, researchers, or anyone else who wants to read the document that defines American governance.",
  "info.mission_p3":          "This site is built and maintained by one person: me. I wanted to make the Constitution a bigger part of American daily life… so I built a version that’s easy to read, cite, or share on any device. It is self-funded and free for everyone.",
  "info.mission_contact":     "If something is wrong or missing, the contact form below reaches me directly.",
  "info.mission_signoff":     "Sincerely,",
  "info.mission_signature":   "D",

  "info.support_heading":     "Support this project",
  "info.support_p1":          "This site is built and maintained by one person. No ads. No cookies. No paywall.",
  "info.support_p2":          "If it's useful to you, a contribution helps cover hosting and domain costs and keeps it free for everyone.",
  "info.support_button":      "Support on Ko-fi",

  "info.faq_heading":         "Frequently Asked Questions",
  "info.faq_q1":              "What is this site?",
  "info.faq_a1":              "A free, ad-free reading experience for the US Constitution. The full text with the original parchment scans displayed side by side.",
  "info.faq_a1b":             "Includes modern quality-of-life features such as search, reader mode, light/dark mode support, customizable settings, and keyboard shortcuts.",
  "info.faq_q2":              "Where does the text come from?",
  "info.faq_a2":              "Articles I–VII and signatures are transcribed from the National Archives, preserving original spelling and punctuation. Amendments I–XXVII come from the National Constitution Center. Both sources were compared; no discrepancies were found.",
  "info.faq_q3":              "Is this an official government website?",
  "info.faq_a3":              "No. This is an independent project. The text and images are sourced from official government archives but this site is not affiliated with or endorsed by any government agency.",
  "info.faq_q4":              "Can I download the text?",
  "info.faq_a4":              "Yes. A Markdown download is available at the bottom of the reading page. It contains the complete document including all amendments.",
  "info.faq_q5":              "Why is the spelling unusual?",
  "info.faq_a5":              "The original 1787 document uses 18th-century English spelling and capitalization. We preserve it exactly as inscribed by Jacob Shallus on the parchment.",
  "info.faq_q6":              "How do I cite this?",
  "info.faq_a6":              "Use the copy button on any paragraph to get a formatted citation in Bluebook, MLA, Chicago, Markdown, BibTeX, or plain text. The citation engine generates the reference automatically.",
  "info.faq_a6b":             "In the reader, use the settings (gear icon or shortcut key [,]) to select your preferred citation style.",
  "info.faq_q7":              "Why is Spanish supported? What about other languages?",
  "info.faq_a7":              "Soy bilingüe y hablo español. La Constitución rige y protege a todos, sin importar el idioma que hablen. El texto en español de la Constitución en este sitio es la traducción publicada por los Archivos Nacionales de los EE. UU., enlazada a continuación.",
  "info.faq_a7b":             "Mi ambición es ampliar la lista de idiomas disponibles con la ayuda de hablantes nativos.",

  "info.privacy_heading":     "Privacy",
  "info.privacy_updated": "Last updated October 2026.",
  "info.privacy_no_cookies":  "This site does not use cookies. We do not track you. We do not sell data.",
  "info.privacy_analytics":   "We use Cloudflare Web Analytics to monitor site performance. This collects anonymized, aggregated data (page views, country-level geography, referrer) with no personally identifiable information. It is cookie-free and EU-compliant.",
  "info.privacy_localstorage":"Your reading position and display preferences are saved in your browser’s local storage so you can pick up where you left off. This data never leaves your device.",
  "info.privacy_contact": "If you use the contact form, Cloudflare processes your submission and Web3Forms processes your email address, message, category and optional rating to deliver it to us. We use this information to respond to your feedback. We do not sell it or add you to a marketing list.",
  "info.privacy_web3forms_link": "See how Web3Forms handles your data.",
  "info.privacy_turnstile":   "The contact form is protected by Cloudflare Turnstile, a cookie-free bot check.",

  "info.contact_heading":     "Contact",
  "info.locale_code":         "en",
  "info.contact_intro":       "Questions, corrections, or feedback—we’d like to hear from you.",
  "info.contact_email_label": "Your email",
  "info.contact_category_label": "Category",
  "info.contact_category_placeholder": "Select a category…",
  "info.contact_cat_general": "General Feedback",
  "info.contact_cat_bug":     "Bug Report",
  "info.contact_cat_content": "Content Suggestion",
  "info.contact_cat_accessibility": "Accessibility Issue",
  "info.contact_rating_label": "How would you rate your experience?",
  "info.contact_msg_label":   "Tell us why",
  "info.contact_msg_placeholder": "What prompted this rating?",
  "info.contact_submit":      "Send",
  "info.contact_success":     "Message sent. Thank you.",
  "info.contact_error":       "Something went wrong. Please try the email link below.",
  "info.contact_error_verify":"Verification didn’t complete. Please try again.",
  "info.contact_alt":         "Or email directly: feedback@justtheconstitution.org",

  // ── Language switcher ──
  "lang.other_name":          "Español",
  "lang.other_code":          "es",
  "lang.button_title":        "Language (Shift+L)",

  // ── Schema.org ──
  // ── Provision pages (_scripts/provisions.js) ──
  "prov.full":                "Read it in the full Constitution",
  "prov.cite":                "Cite",
  "prov.source":              "Source",
  "prov.scan":                "Original document",
  "prov.prev":                "Previous",
  "prov.next":                "Next",
  "prov.title":               "{name}: Full Text | Just the Constitution",
  "prov.amendment_name":      "{n} Amendment",
  "prov.desc_preamble":       "Full text of the Preamble to the U.S. Constitution. With citations and the National Archives scan.",
  "prov.desc_article":        "Full text of {name} of the U.S. Constitution ({subtitle}). With citations and the National Archives scan.",
  "prov.desc_amendment":      "Full text of the {name} to the U.S. Constitution ({subtitle}), ratified {year}. With citations and the National Archives scan.",
  "prov.slug_preamble":       "preamble",
  "prov.slug_article":        "article-",
  "prov.slug_amendment":      "amendment-",

  "schema.name":              "Constitution of the United States",

  // ── Ordinal suffixes (for amendment image labels) ──
  "ordinal.st":               "st",
  "ordinal.nd":               "nd",
  "ordinal.rd":               "rd",
  "ordinal.th":               "th"
};

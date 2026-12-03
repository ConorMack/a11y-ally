---
title: Missing page language
type: issue
matches: ["axe:html-has-lang", "axe:html-lang-valid", "axe:html-xml-lang-mismatch", "axe:valid-lang", "lang-mismatch"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 3.1.1; WebAIM Million 2026; references/platforms/framer.md
related: ["[[wcag-index]]", "[[framer]]"]
---

# Missing page language

**How common.** 13.5% of the top one million home pages in 2026 [2]. The easiest Tier 1 fix: one attribute.

## Who it affects
People who hear content read aloud by a screen reader or text-to-speech. People who find it hard to read fluently. Some people with cognitive, language or learning disabilities who use text-to-speech. People who rely on captions [1].

## What it's like
With the right language, the screen reader loads the right pronunciation rules [1]. Without it, a page may be read with the wrong voice and accent, which can make it hard to understand.

**Hear it (report idea):** read one sentence with the right language voice, then a mismatched one. Browser voices vary, so label it `tool-simulated`.

## The rule
3.1.1 Language of Page, A: the default language of each page can be programmatically determined. Phrases in another language fall under 3.1.2 Language of Parts, AA.

## How to fix
- **Code:** `<html lang="en">` (or the right code) on every page.
- **Framer:** set the site language in site settings. Framer writes it to `lang` for the whole site. You can't edit `lang` yourself, even with custom code ([[framer]] source 4).

## How to check
axe `html-has-lang`, `html-lang-valid`, `html-xml-lang-mismatch` and `valid-lang` (passages, 3.1.2) are `tool-verified`. scan.mjs also compares the declared language with the language the text reads as, from common-word counts in 7 languages (`language` in the JSON), and reports a mismatch only when the text clearly reads as another language: `inferred`. It's a word count, not a language model; close languages (Spanish and Portuguese) share many common words. The report's "Hear it" plays one real sentence with the declared language's voice and with the detected one.

## Sources
1. W3C. Understanding SC 3.1.1 Language of Page. https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html (fetched 2026-11-07)
2. WebAIM. The WebAIM Million, 2026. https://webaim.org/projects/million/ (fetched 2026-11-07)

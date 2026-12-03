---
title: WCAG (POUR) in practice
type: concept
provenance: ai-summary-of-public-sources
reviewed_by_conor: false
confidence: high
source: W3C WAI "Accessibility Principles", "Easy Checks", and WCAG overview pages
related: ["[[testing-limits-and-overlays]]", "[[audit-vs-critique]]", "[[ui-accessibility-review]]", "[[wcag-index]]"]
---

# WCAG (POUR) in practice

WCAG is the W3C's Web Content Accessibility Guidelines. Its requirements fall under four principles, often called POUR [1].

- **Perceivable.** People can take in the information. This covers text alternatives, captions, flexible presentation and enough contrast.
- **Operable.** People can use the controls and move around. This covers keyboard access, enough time, avoiding seizure triggers, navigation, and input methods beyond a keyboard.
- **Understandable.** Text is readable, behavior is predictable, and people get help avoiding and fixing mistakes.
- **Robust.** Content works with different browsers and assistive technology. Custom components need a name, role and value.

WCAG 2.0, 2.1 and 2.2 are all active. Newer versions add criteria and keep the old ones, with one exception: 4.1.1 Parsing is obsolete in 2.2. Criteria sit at levels A, AA and AAA. WAI presents 2.2 as the current version [2].

## For a review

Start with quick checks anyone can run [3]. These include:
- alt text on images
- page title
- real headings
- color contrast
- a skip link
- visible keyboard focus
- page language
- zoom
- form labels
- required-field marking

Tab through the page with no mouse. Zoom in. Turn on a screen reader for a minute.

Then sort each finding under a POUR principle. That keeps the report readable. Quote criterion text from `references/wcag/` and [[wcag-index]], not from memory.

Note the limits. WAI says a page can seem to pass these checks and still have serious barriers [3]. Report what you tested and what you did not.

## Open questions

- Which version a client must meet depends on their law or contract. Ask before citing a number.
- WAI's principles page says it is not a complete list of requirements [1].

## Sources

1. "Accessibility Principles." W3C Web Accessibility Initiative. https://www.w3.org/WAI/fundamentals/accessibility-principles/
2. "Web Content Accessibility Guidelines (WCAG) Overview." W3C WAI. https://www.w3.org/WAI/standards-guidelines/wcag/
3. "Easy Checks: A First Review of Web Accessibility." W3C WAI. https://www.w3.org/WAI/test-evaluate/easy-checks/

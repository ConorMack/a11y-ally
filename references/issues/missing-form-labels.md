---
title: Missing form labels
type: issue
matches: ["axe:label", "axe:select-name", "field-placeholder-only", "field-hidden-label"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 3.3.2; WCAG 1.3.1, 2.5.3 and 4.1.2 text; WebAIM Million 2026; references/platforms/framer.md
related: ["[[wcag-index]]", "[[unnamed-links-and-buttons]]", "[[framer]]"]
---

# Missing form labels

**How common.** 51% of the top one million home pages in 2026 [2].

## Who it affects
Everyone, but most of all people with cognitive, language and learning disabilities [1]. Also screen reader users, and voice users who reach fields by name [1].

## What it's like
A screen reader user may hear only "edit text" and has to guess what goes in the field. If the only hint is placeholder text, it disappears as soon as anyone types. W3C says labels must remain available; a placeholder can add to a label, not replace it [1].

**Hear it (report idea):** play the field as announced now, then with a label. **Show it:** type into a placeholder-only field and watch the hint vanish.

## The rule
- 3.3.2 Labels or Instructions, A: give labels or instructions when input is needed. F82 covers fields with no text label.
- 1.3.1 Info and Relationships, A, and 4.1.2 Name, Role, Value, A: the label must be tied to the field in code.
- axe accepts a placeholder as a name, so a placeholder-only field can pass the scan. Treat it as an `inferred` problem.

## How to fix
- **Code:** a visible `<label for>` tied to the field's `id`. Keep format hints ("MM/DD/YYYY") in visible text.
- **Framer:** native forms set placeholder, required and field name in the properties panel. The docs say nothing about visible labels or errors. No documented way was found ([[framer]] source 10). Custom inputs can use component Variants with a label property (source 11).

## How to check
axe `label` and `select-name` are `tool-verified`. scan.mjs lists every visible form field and where its name comes from (`fields` in the JSON: label, aria-labelledby, aria-label, title, placeholder or none) and flags placeholder-only fields, which axe accepts, and fields named only by aria-label or title with no visible label: both `inferred`. Forms are never submitted, so whether error messages are announced is `needs-human-test`. The report plays each field now and with a proposed label (notes.json `proposals`, keyed by selector, `#id` or the field's `name`), and shows what a placeholder-only field looks like before and after typing.

## Sources
1. W3C. Understanding SC 3.3.2 Labels or Instructions. https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html (fetched 2026-11-07)
2. WebAIM. The WebAIM Million, 2026. https://webaim.org/projects/million/ (fetched 2026-11-07)

---
title: Heading structure
type: issue
matches: ["axe:heading-order", "axe:page-has-heading-one", "axe:empty-heading", "heading-outline", "heading-multiple-h1", "heading-in-link", "heading-sentence", "heading-in-svg", "heading-lookalike"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 2.4.6; WCAG 1.3.1 and 2.4.6 text; references/platforms/framer.md
related: ["[[wcag-index]]", "[[framer]]"]
---

# Heading structure

Covers: no main heading, skipped levels, empty headings, and text that looks like a heading but isn't marked as one (or the reverse).

## Who it affects
Screen reader users most: their software can list the headings or jump from one to the next [1]. Also people who read slowly or have limited short-term memory, who use headings to predict what a section holds [1].

## What it's like
A screen reader user pulls up the heading list to skim the page. If big text isn't marked as headings, the list is empty. If stats or labels are marked as headings, the list is noise.

**Hear it (report idea):** read the heading list out loud, as a screen reader user would skim it.

## The rule
- 1.3.1 Info and Relationships, A: structure shown visually is also in the markup.
- 2.4.6 Headings and Labels, AA: headings describe their topic. It doesn't require headings to exist; if they do, they must be descriptive [1].
- axe's heading rules are tagged best practice, not a WCAG failure on their own.

## How to fix
- **Code:** one `<h1>`, then `<h2>`, `<h3>` in order. Style with CSS, not by picking a tag for its size.
- **Framer:** the heading level comes from the text style (`Assets → Styles`, pick h1–h6 or paragraph). One layer can be overridden in the Accessibility panel ([[framer]] sources 1, 15). Framer may output hidden duplicate headings per breakpoint; there's no documented way to remove them (source 6).
- **Framer, agent path** (SKILL.md step 12): an agent with Framer's tools can change a text block's tag (h1–h6, p). Proven to reach the published page in the S4 test.

## How to check
scan.mjs runs axe's three heading rules separately (they're best practice, so the WCAG tag filter skips them): `tool-verified`, labeled best practice. It also reads the heading outline in a real browser (`headings` in the JSON) and flags more than one visible h1, headings inside links or buttons, sentence-like headings, headings inside an SVG, and bold, large text that isn't marked as a heading: all `inferred`. Hidden copies Framer makes per breakpoint are counted, not flagged. The report shows the outline, plays it aloud, and shows a proposed outline when the reviewer writes one in notes.json (`"headings": {"<heading text, #id or selector>": "h2" | "p"}`). Which text is a heading is the owner's call; how a screen reader announces SVG-wrapped headings is `needs-human-test`.

## Sources
1. W3C. Understanding SC 2.4.6 Headings and Labels. https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html (fetched 2026-11-07)

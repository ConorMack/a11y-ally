---
title: Low-contrast text
type: issue
matches: ["axe:color-contrast", "contrast-undecided", "focus-contrast", "hover-contrast"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 1.4.3; WebAIM Million 2026; references/platforms/framer.md
related: ["[[wcag-index]]", "[[testing-limits-and-overlays]]", "[[framer]]"]
---

# Low-contrast text

**How common.** The most common failure WebAIM found: 83.9% of the top one million home pages in 2026 [2].

## Who it affects
People with low vision most. Also people with color vision deficiencies and older readers [1]. Situational too: phone screens in sunlight, cheap or dim displays.

## What it's like
Text fades into its background. Readers squint, zoom, or skip it. W3C bases the 4.5:1 ratio on the contrast loss that comes with about 20/40 vision, which it says is commonly reported for people around age 80 [1].

**Show it (report idea):** the original next to the closest passing color, with a slider (exists in report.mjs). A glare or blur preview could be added.

## The rule
1.4.3 Contrast (Minimum), AA. Text needs 4.5:1. Large text needs 3:1: 18 pt (about 24 px), or 14 pt bold (about 18.5 px) [1]. Logos and pure decoration are exempt. Quote the full text from `references/wcag/`.

## How to fix
- **Code:** change the text color or the background. Change the shared style or token, not each element.
- **Framer:** edit the text style in `Assets → Styles`. It updates every use. Framer has no built-in checker ([[framer]] sources 14, 15).
- A color change alters the brand palette, so it's the owner's call. The closest passing color is a good starting point.

## How to check
axe `color-contrast` is `tool-verified`. Text over images or gradients comes back `incomplete`: judge it from a screenshot (`inferred`). `site.mjs --themes` also scans with the browser in dark mode (`scan.mjs --dark`) and after clicking a theme switch if one is found. explore.mjs measures text contrast while each control has keyboard focus, and on hover for up to 20 links and buttons on desktop: `tool-simulated`, solid backgrounds only, and only text that passes at rest. The report groups failures by text color and gives one calculated passing color per group that works on every background it sits on.

## Sources
1. W3C. Understanding SC 1.4.3 Contrast (Minimum). https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (fetched 2026-11-07)
2. WebAIM. The WebAIM Million, 2026. https://webaim.org/projects/million/ (fetched 2026-11-07)

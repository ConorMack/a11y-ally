---
title: Can't see where focus is
type: issue
matches: ["nofocus", "offscreen", "focus-faint", "focus-obscured"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 2.4.7; WCAG 2.4.7 and 2.4.11 text; references/platforms/framer.md
related: ["[[wcag-index]]", "[[keyboard-access]]", "[[framer]]"]
---

# Can't see where focus is

Covers: no visible change when a control takes focus, and focus landing on something off screen or hidden.

## Who it affects
Keyboard users, who need to see where the next key press will act. People with attention, short-term memory or executive function limitations, who need to find focus quickly [1].

## What it's like
The person presses Tab and nothing on screen changes. They have to guess which control is active, or press Enter and hope.

**Show it (report idea):** the Tab walk again, with the missing focus ring highlighted at each silent stop.

## The rule
- 2.4.7 Focus Visible, AA: keyboard focus has a visible indicator. F78 is styling that removes or hides it, such as `outline: none` with no replacement.
- 2.4.11 Focus Not Obscured (Minimum), AA: a focused control isn't entirely hidden by other content, like a sticky header.

## How to fix
- **Code:** keep the browser outline, or replace it with a clear `:focus-visible` style. Check sticky headers and cookie banners don't cover focused items.
- **Framer:** the styles lesson says to define focus with hover and pressed states for links, but names no menu. No documented way was found for a site-wide focus ring ([[framer]] source 14). Custom code can add a `:focus-visible` rule (source 8).

## How to check
explore.mjs reports missing focus changes and off-screen focus (`tool-simulated`). It also measures a site-styled focus ring (outline, or a box-shadow ring) against what's behind it and flags anything under 3:1; the browser's own ring (outline-style `auto`) is exempt under 1.4.11 and isn't judged. It checks whether the focused control is covered, sampling five points across it: entirely covered relates to 2.4.11 (AA), partly covered is a note. Close-ups at rest and focused are saved for flagged stops (first 10), and the report shows them with an illustrated clear ring. Whether an indicator is easy to see in practice is still `needs-human-test`.

## Sources
1. W3C. Understanding SC 2.4.7 Focus Visible. https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html (fetched 2026-11-07)

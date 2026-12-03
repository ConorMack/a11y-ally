---
title: Can't use it with a keyboard
type: issue
matches: ["unreached", "fake", "trap", "mouseonly", "escape", "axe:scrollable-region-focusable", "keyboard-path"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 2.1.1; WCAG 2.1.1, 2.1.2, 4.1.2 text; APG; references/platforms/framer.md
related: ["[[wcag-index]]", "[[apg-index]]", "[[focus-not-visible]]", "[[framer]]"]
---

# Can't use it with a keyboard

Covers: controls Tab never reaches, things that look clickable but aren't controls, focus traps, menus that open only with a mouse, and menus Escape won't close.

## Who it affects
People who are blind and can't use a mouse, people with low vision who lose the pointer, and people with tremors [1]. Many tools send keystrokes too: speech input, sip-and-puff, on-screen keyboards and scanning software [1].

## What it's like
Pressing Tab skips the control, so it doesn't exist for that person. In a trap, Tab keeps cycling and the rest of the page is out of reach.

**Show it (report idea):** an animated Tab walk over the screenshot: watch focus skip the control or loop.

## The rule
- 2.1.1 Keyboard, A: everything works from a keyboard. F54 covers functions that only respond to a mouse or pointer. F42 covers fake links made from other elements.
- 2.1.2 No Keyboard Trap, A: focus can always move away. Inside an open modal, cycling is expected if Escape closes it.
- 4.1.2 Name, Role, Value, A: a `div` used as a button needs a role (F59).

## How to fix
- **Code:** use real `<button>` and `<a href>` elements. They get Tab, Enter and Space for free. Avoid positive `tabindex`. APG recommends Escape to close menus and dialogs.
- **Framer:** focus order follows layer order and can be changed in the Accessibility panel ([[framer]] source 1). The docs don't cover keyboard handling or Escape for menus (source 16). No documented way found.
- **Framer, agent path** (SKILL.md step 12): an agent with Framer's tools can turn a layer into a real button (`htmlTag`) and set `tabIndex`. Both were proven to reach the published page in the S4 test. Escape handling still can't be set this way.

## How to check
explore.mjs reports these as `tool-simulated`. It also records where each Tab stop, unreachable control and fake clickable sits, and saves one compressed full-page screenshot (cut at 9,000 px). The report's "Keyboard path" card draws the walk on it: Play moves a highlight from stop to stop (Previous and Next step through it; with reduced motion on it doesn't auto-play), and "Play with the fix" adds the missed controls in page order as a preview. When auto-open finds no menus, it now says whether pointer-only elements could be tried with `--click`. A real keyboard pass by a person is `needs-human-test`.

## Sources
1. W3C. Understanding SC 2.1.1 Keyboard. https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html (fetched 2026-11-07)

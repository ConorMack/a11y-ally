---
title: Toggle with no on/off state
type: issue
matches: ["toggle"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 4.1.2; APG button pattern (references/apg/apg-button.md); references/platforms/framer.md
related: ["[[wcag-index]]", "[[apg-index]]", "[[unnamed-links-and-buttons]]", "[[framer]]"]
---

# Toggle with no on/off state

Examples: theme switches (light/dark), mute, show/hide, favorites.

## Who it affects
Screen reader users, speech recognition users and screen magnifier users [1]. Sighted users see the icon flip; the others get no signal.

## What it's like
A screen reader user hears the button's name but not whether it's on. After pressing it, nothing tells them it changed [1].

**Hear it (report idea):** play the control now, then with `aria-pressed`. Label it `tool-simulated`.

## The rule
- 4.1.2 Name, Role, Value, A: states users can set must be exposed to assistive tech, and changes announced.
- APG recommends a toggle button with `aria-pressed` (`true` when on, `false` when off). It says the label must not change when the state changes. If the label does change ("Mute" to "Unmute"), `aria-pressed` isn't needed [2].

## How to fix
- **Code:** a real `<button>` with `aria-pressed`, updated on every change. Keep the name fixed, such as "Dark theme".
- **Framer:** the docs say icon-only controls need an `aria-label` but give no click path, and don't mention `aria-pressed` ([[framer]] sources 1, 3). No documented way found. If the toggle is a code component, fix it in the code.
- **Framer, agent path** (SKILL.md step 12): an agent with Framer's tools can set `htmlTag` to button, an `aria-label` and `aria-pressed`. All three reached the published page in the S4 test. But `aria-pressed` stays at the value set unless it's bound to the toggle's changing state (untested), so a person still checks the state is announced.

## How to check
explore.mjs presses each safe button-like control and compares what changed on screen with its name and state: a visible change with no state change is `tool-simulated`. Controls flagged only by a toggle-like name are `inferred`. Hearing the state announced by a real screen reader is `needs-human-test`.

## Sources
1. W3C. Understanding SC 4.1.2 Name, Role, Value. https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html (fetched 2026-11-07)
2. W3C WAI-ARIA Authoring Practices, Button pattern. `references/apg/apg-button.md`

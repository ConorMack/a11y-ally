---
title: Unnamed links and buttons
type: issue
matches: ["axe:link-name", "axe:button-name", "axe:aria-command-name", "axe:input-button-name", "axe:label-content-name-mismatch", "unnamed", "chrome-unnamed", "vague-name", "emoji-name", "same-name"]
provenance: ai-summary-of-public-sources
reviewed_by_conor: true
confidence: high
source: W3C Understanding 4.1.2; WCAG 2.4.4 and 2.5.3 text; WebAIM Million 2026; references/platforms/framer.md
related: ["[[wcag-index]]", "[[missing-alt-text]]", "[[framer]]", "[[apg-index]]"]
---

# Unnamed links and buttons

**How common.** WebAIM calls these "empty links" (46.3% of the top one million home pages in 2026) and "empty buttons" (30.6%) [2]. They are usually icon-only controls: a menu icon, social logos, an arrow.

## Who it affects
Screen reader users, people using speech recognition, and screen magnifier users [1]. A voice user can't say "click Menu" if the control has no name.

## What it's like
A screen reader user may hear only the role, such as "button" or "link", with nothing to say what it does. They may not know if it's selected or expanded, and changes may go unannounced [1].

**Hear it (report idea):** play the control as announced now, then with the fix. Label it `tool-simulated`. The explore pass already lists unnamed Tab stops.

## The rule
- 4.1.2 Name, Role, Value, A: controls need a name and role assistive tech can get. Failure F68 is a control with no name.
- 2.4.4 Link Purpose (In Context), A. F89: an image as the only content in a link, with no name.
- 2.5.3 Label in Name, A: if the control shows text, its name must contain that text.

## How to fix
- **Code:** use a real `<button>` or `<a href>`. Give icon-only controls an `aria-label`, or visually hidden text. Keep any visible words in the name.
- **Framer:** icon-only controls need an `aria-label`. Framer's docs point to the Accessibility panel but give no click path ([[framer]] sources 1, 3, 12). Confirm the field in the editor.

## How to check
axe `link-name`, `button-name`, `aria-command-name` and `input-button-name` are `tool-verified`. scan.mjs also turns on axe's experimental `label-content-name-mismatch` (2.5.3): `tool-verified`, but from an experimental rule. explore.mjs lists unnamed Tab stops (`tool-simulated`), and vague names ("click here", "Read more", symbols only, raw URLs), names with emoji, and one name used for links to different places (all `inferred`: surrounding text may make a link clear). Whether a name makes sense is a person's call. The report's "Hear it" panel plays the name now and with a proposed name; proposals go in notes.json as `"proposals": {"<selector>": "Open menu"}`.

## Sources
1. W3C. Understanding SC 4.1.2 Name, Role, Value. https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html (fetched 2026-11-07)
2. WebAIM. The WebAIM Million, 2026. https://webaim.org/projects/million/ (fetched 2026-11-07)

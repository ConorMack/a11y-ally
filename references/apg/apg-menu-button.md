---
title: "APG: Menu Button Pattern"
type: reference
provenance: w3c-published
reviewed_by_conor: n/a
confidence: high
source: W3C WAI-ARIA Authoring Practices Guide, https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/
related: ["[[apg-index]]", "[[wcag-index]]"]
---

*This document includes material copied from or derived from WAI-ARIA Authoring Practices Guide (APG), https://www.w3.org/WAI/ARIA/apg/ (source: github.com/w3c/aria-practices, commit 0f765e4dc33e). Copyright © 2026 World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/ . Changes: Examples sections, images and page navigation removed; HTML converted to Markdown. APG wording is otherwise unchanged.*

Live page and working examples: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/

# Menu Button Pattern

## About This Pattern

A menu button is a button that opens a menu as described in the Menu and Menubar Pattern. It is often styled as a typical push button with a downward pointing arrow or triangle to hint that activating the button will display a menu.

## Keyboard Interaction
- With focus on the button:
  - `Enter`: opens the menu and places focus on the first menu item.
  - `Space`: Opens the menu and places focus on the first menu item.
  - (Optional) `Down Arrow`: opens the menu and moves focus to the first menu item.
  - (Optional) `Up Arrow`: opens the menu and moves focus to the last menu item.
- The keyboard behaviors needed after the menu is open are described in the Menu and Menubar Pattern.

## WAI-ARIA Roles, States, and Properties
- The element that opens the menu has role button.
- The element with role `button` has aria-haspopup set to either `menu` or `true`.
- When the menu is displayed, the element with role `button` has aria-expanded set to `true`. When the menu is hidden, `aria-expanded` is set to `false`.
- The element that contains the menu items displayed by activating the button has role menu.
- Optionally, the element with role `button` has a value specified for aria-controls that refers to the element with role `menu`.
- Additional roles, states, and properties needed for the menu element are described in the Menu and Menubar Pattern.

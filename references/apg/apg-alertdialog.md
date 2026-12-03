---
title: "APG: Alert and Message Dialogs Pattern"
type: reference
provenance: w3c-published
reviewed_by_conor: n/a
confidence: high
source: W3C WAI-ARIA Authoring Practices Guide, https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/
related: ["[[apg-index]]", "[[wcag-index]]"]
---

*This document includes material copied from or derived from WAI-ARIA Authoring Practices Guide (APG), https://www.w3.org/WAI/ARIA/apg/ (source: github.com/w3c/aria-practices, commit 0f765e4dc33e). Copyright © 2026 World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/ . Changes: Examples sections, images and page navigation removed; HTML converted to Markdown. APG wording is otherwise unchanged.*

Live page and working examples: https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/

# Alert and Message Dialogs Pattern

## About This Pattern

An alert dialog is a modal dialog that interrupts the user's workflow to communicate an important message and acquire a response. Examples include action confirmation prompts and error message confirmations. The alertdialog role enables assistive technologies and browsers to distinguish alert dialogs from other dialogs so they have the option of giving alert dialogs special treatment, such as playing a system alert sound.

## Keyboard Interaction

See the keyboard interaction section for the modal dialog pattern.

## WAI-ARIA Roles, States, and Properties
- The element that contains all elements of the dialog, including the alert message and any dialog buttons, has role alertdialog.
- The dialog container element has aria-modal set to `true`.
- The element with role `alertdialog` has either:
  - A value for aria-labelledby that refers to the element containing the title of the dialog if the dialog has a visible label.
  - A value for aria-label if the dialog does not have a visible label.
- The element with role `alertdialog` has a value set for aria-describedby that refers to the element containing the alert message.

### Note
- Because marking a dialog modal by setting aria-modal to `true` can prevent users of some assistive technologies from perceiving content outside the dialog, users of those technologies will experience severe negative ramifications if a dialog is marked modal but does not behave as a modal for other users. So, mark a dialog modal only when both:
  1. Application code prevents all users from interacting in any way with content outside of it.
  2. Visual styling obscures the content outside of it.
- The `aria-modal` property introduced by ARIA 1.1 replaces aria-hidden for informing assistive technologies that content outside a dialog is inert. However, in legacy dialog implementations where `aria-hidden` is used to make content outside a dialog inert for assistive technology users, it is important that:
  1. `aria-hidden` is set to `true` on each element containing a portion of the inert layer.
  2. The dialog element is not a descendant of any element that has `aria-hidden` set to `true`.

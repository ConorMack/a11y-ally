---
title: "APG: Meter Pattern"
type: reference
provenance: w3c-published
reviewed_by_conor: n/a
confidence: high
source: W3C WAI-ARIA Authoring Practices Guide, https://www.w3.org/WAI/ARIA/apg/patterns/meter/
related: ["[[apg-index]]", "[[wcag-index]]"]
---

*This document includes material copied from or derived from WAI-ARIA Authoring Practices Guide (APG), https://www.w3.org/WAI/ARIA/apg/ (source: github.com/w3c/aria-practices, commit 0f765e4dc33e). Copyright © 2026 World Wide Web Consortium. https://www.w3.org/copyright/software-license-2023/ . Changes: Examples sections, images and page navigation removed; HTML converted to Markdown. APG wording is otherwise unchanged.*

Live page and working examples: https://www.w3.org/WAI/ARIA/apg/patterns/meter/

# Meter Pattern

## About This Pattern

A meter is a graphical display of a numeric value that varies within a defined range. For example, a meter could be used to depict a device's current battery percentage or a car's fuel level.

### Note
- A `meter` should not be used to represent a value like the current world population since it does not have a meaningful maximum limit.
- The `meter` should not be used to indicate progress, such as loading or percent completion of a task. To communicate progress, use the progressbar role instead.

## Keyboard Interaction

Not applicable.

## WAI-ARIA Roles, States, and Properties
- The element serving as the meter has a role of meter.
- The meter has aria-valuenow set to a decimal value between `aria-valuemin` and `aria-valuemax` representing the current value of the meter.
- The meter has aria-valuemin set to a decimal value less than `aria-valuemax`.
- The meter has aria-valuemax set to a decimal value greater than `aria-valuemin`.
- Assistive technologies often present `aria-valuenow` as a percentage. If conveying the value of the meter only in terms of a percentage would not be user friendly, the aria-valuetext property is set to a string that makes the meter value understandable. For example, a battery meter value might be conveyed as `aria-valuetext="50% (6 hours) remaining"`.
- If the meter has a visible label, it is referenced by aria-labelledby on the element with role `meter`. Otherwise, the element with role `meter` has a label provided by aria-label.

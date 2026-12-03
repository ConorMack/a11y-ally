# Index

Catalog of every wiki page, with its path. Read this first when answering a question.

## Playbook (start here for a review)
- [[ui-accessibility-review]] (`SKILL.md`): step-by-step review procedure, with evidence labels. *ai-synthesis*

## Concepts (AI summaries of public sources; each page lists its sources)
- [[wcag-pour-in-practice]] (`references/concepts/wcag-pour-in-practice.md`): the four POUR principles, WCAG versions and levels, and W3C's Easy Checks as a first pass.
- [[testing-limits-and-overlays]] (`references/concepts/testing-limits-and-overlays.md`): WebAIM Million 2026 figures; a clean scan isn't proof; the FTC's 2025 order against an overlay vendor.
- [[needs-a-person]] (`references/guided/needs-a-person.md`): DRAFT, not reviewed. Three guided question sets for what a scan can't check: information before commitment, path length and feedback, daily cost. A11Y-15.
- [[accessible-is-not-usable]] (`references/concepts/accessible-is-not-usable.md`): W3C on accessibility vs usability; research on the daily cost of "accessible" tools; three review questions.
- [[audit-vs-critique]] (`references/concepts/audit-vs-critique.md`): W3C's WCAG-EM conformance audit, its limits, and asking who the design leaves out.
- [[design-frameworks]] (`references/concepts/design-frameworks.md`): universal design, inclusive design, ability-based design, interdependence, disability dongles.
- [[accessibility-tech-and-myths]] (`references/concepts/accessibility-tech-and-myths.md`): assistive technology vs adaptive strategies, and assumptions about tools that fail.
- [[disability-language-and-framing]] (`references/concepts/disability-language-and-framing.md`): person-first vs identity-first (NCDJ guidance), framing to avoid, WHO prevalence. Does not cover models of disability.
- [[legal-landscape]] (`references/concepts/legal-landscape.md`): pointer only, not legal advice. ADA Title II web rule and dates, Section 508, the European Accessibility Act.
- [[nielsen-heuristics]] (`references/concepts/nielsen-heuristics.md`): the ten heuristics, with a one-line check for each.

## Issue types (one page per common problem; AI summaries of W3C and WebAIM, not reviewed by Conor)
Each page: how common, who it affects, what it's like, the WCAG rule, how to fix (code and Framer), how to check, and a "show it / hear it" idea for the report.
- [[low-contrast-text]] (`references/issues/low-contrast-text.md`): 1.4.3; most common WebAIM failure.
- [[missing-alt-text]] (`references/issues/missing-alt-text.md`): 1.1.1; decorative images and alt="".
- [[unnamed-links-and-buttons]] (`references/issues/unnamed-links-and-buttons.md`): 4.1.2, 2.4.4, 2.5.3; WebAIM's "empty links" and "empty buttons".
- [[missing-form-labels]] (`references/issues/missing-form-labels.md`): 3.3.2, 1.3.1; placeholder-only fields can pass axe.
- [[missing-page-language]] (`references/issues/missing-page-language.md`): 3.1.1; Framer sets `lang` from site settings only.
- [[keyboard-access]] (`references/issues/keyboard-access.md`): 2.1.1, 2.1.2; unreachable controls, fake clickables, traps, mouse-only menus.
- [[focus-not-visible]] (`references/issues/focus-not-visible.md`): 2.4.7, 2.4.11.
- [[toggle-no-state]] (`references/issues/toggle-no-state.md`): 4.1.2 and APG `aria-pressed`.
- [[heading-structure]] (`references/issues/heading-structure.md`): 1.3.1, 2.4.6; axe heading rules are best practice.
- [[motion]] (`references/issues/motion.md`): 2.2.2 (5-second rule), 2.3.3 AAA.
- [[video-captions]] (`references/issues/video-captions.md`): 1.2.2.
- [[autoplay-sound]] (`references/issues/autoplay-sound.md`): 1.4.2; sound over a screen reader.
- [[audio-transcript]] (`references/issues/audio-transcript.md`): 1.2.1; podcasts, audio links, embedded players.

Each page's frontmatter `matches` lists the finding kinds it explains; report.mjs uses it.

## Cases (Conor's own project work)
- [[positive-exposure-pre-visit]] (`references/cases/positive-exposure-pre-visit.md`): accessibility was an information problem before arrival.
- [[oppia-heuristic-evaluation]] (`references/cases/oppia-heuristic-evaluation.md`): three findings, three fixes, prioritized by severity, reach, effort.

## W3C reference (w3c-published, authoritative text, not Conor's view)
- [[wcag-index]] (`references/wcag/wcag-index.md`): all 87 WCAG 2.2 criteria with level. Full text and documented failures in `references/wcag/1-perceivable.md`, `2-operable.md`, `3-understandable.md`, `4-robust.md`.
- [[apg-index]] (`references/apg/apg-index.md`): all 30 ARIA Authoring Practices patterns. One page each, e.g. `references/apg/apg-dialog-modal.md`.

## Reference
- [[sources]] (`references/sources.md`): what was used, what is not yet ingested.

## Known gaps
Models of disability, Section 508 technical detail, US private-sector (ADA Title III) duties, national EU laws, general live regions and single-page-app route changes (APG has no page on them). WCAG criterion text, skip links (2.4.1) and dialog focus (APG dialog pattern) are now covered by the W3C files. If a question needs a gap, say the skill does not cover it.
---
title: Oppia.org heuristic evaluation
type: case
provenance: conor-project-summary
reviewed_by_conor: false
confidence: medium
source: Conor's class heuristic-evaluation report (Pratt, Fall 2024, three researchers) and his resume, summarized by an AI agent.
related: ["[[nielsen-heuristics]]", "[[ui-accessibility-review]]"]
---

# Oppia.org heuristic evaluation

Oppia is a free, open-source platform for interactive lessons. Conor had earlier worked on its design system as a volunteer lead (2023 to 2024), then evaluated it as a student (October 2024) with two other researchers.

**Method.** Nielsen's ten heuristics ([[nielsen-heuristics]]). Findings scored by severity. Recommendations prioritized by severity, reach and effort.

**Findings.**
1. **Confusing path forward.** Homepage to lesson player took four to five screens. Chapter pages offered three links to the same lesson with no clear hierarchy.
2. **Hard-to-access catalog.** No direct way to switch lessons. Backing out of a lesson to browse triggered an error message. Breadcrumbs covered only sections inside one chapter.
3. **Weak feedback loop.** The feedback icon looked like a chat icon, had no character counter, and felt like an afterthought, even though the team needs that data.

**Recommendations.**
- Put the lesson player on the homepage. Cut the path to one tap.
- Fold the lesson catalog into the player via a chapter pop-out with breadcrumbs.
- Replace the feedback icon with an end-of-section rating (Needs work, Okay, Great).

## What to take from it

- A heuristic evaluation finds navigation and feedback problems fast, but this one did not test with accessibility tools or real users.
- Prioritizing by severity, reach and effort turns a long list into three actions.

## Limits

- The report's headline claim, that students could learn about 80% faster with three fixes, is not supported by a test in the material I saw. Treat it as an estimate.
- No accessibility testing (screen reader, keyboard) is recorded in this case.

---
title: "Needs a person: guided questions (A11Y-15)"
type: guided
provenance: ai-synthesis
reviewed_by_conor: true
confidence: medium
source: Drafted by an AI agent from this skill's case pages (positive-exposure-pre-visit, oppia-heuristic-evaluation) and concept page (accessible-is-not-usable). Not from new sources. Draft for Conor's review, 2026-11-09.
related: ["[[positive-exposure-pre-visit]]", "[[oppia-heuristic-evaluation]]", "[[accessible-is-not-usable]]"]
---

# Needs a person: guided questions

A scan can't answer these. They ask whether the site works for someone's real day, not whether the code passes. Each one is `needs-human-test`. The reviewer asks the owner, or a person who uses assistive tech, and writes down the answer.

These aren't simulations. The report shows each set as a short checklist the owner fills in.

## 1. Can people tell before they commit?

From Positive Exposure. The gallery building was fine. Visitors still stayed away, because they couldn't confirm the visit would work for them.

Find the commitment first: buying, booking, signing up, traveling, installing. For a portfolio, it's getting in touch.

- Before that step, does the site say what support exists? For example: step-free entry, captions, screen-reader support, quiet times.
- Is that information in one place, and can you find it from the main menu?
- Does it say what to do if something fails? A backup route, a phone number, a person to ask.
- If something isn't mentioned, would a visitor assume it's missing? It usually is assumed missing.

A good answer: one page, linked from the menu, that covers what to expect and gives a fallback.

## 2. How long is the path to the main task?

From Oppia. The lesson was four to five screens from the homepage. Leaving a lesson to browse caused an error.

- Count the steps from the homepage to the main task. Count them again with only a keyboard.
- Can people go back without losing their place or seeing an error?
- After people act (send, submit, save), do they know it worked?

A good answer: few steps, a safe way back, and clear feedback after each action.

## 3. Could someone do this every day?

From the accessible-is-not-usable page. A tool can pass a checklist and still cost people extra effort every time.

- With assistive tech, is the main task about as quick as without it?
- Does everyone reach the same result, or does one group get a worse path?
- Is this tolerable daily, not just once?

A good answer comes from someone who uses assistive tech, not from the reviewer guessing.

## How to report it

- One card per set, labeled `needs-human-test`, severity Unknown until someone answers.
- Show the questions with space for the owner's answers. Don't fill them in for the owner.
- Never present a guess as a finding. If the reviewer saw something relevant (no accessibility page, a 5-step path), say what was seen and label it `inferred`.

## Decided by Conor (2026-11-09)

- Set 1 applies to every site. On a portfolio or blog, the commitment is getting in touch.
- Knowunity stays out of set 2. Its case page is a format example, not evidence.
- The three Positive Exposure lessons match what Conor took from the project.

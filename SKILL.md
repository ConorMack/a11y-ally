---
name: a11y-ally
description: Review a web app, page, screen or user flow for UI and accessibility problems, using Conor Mack's UI and accessibility notes as the lens and a bundled axe-core scan for automated checks. Every finding is labeled tool-verified, tool-simulated, inferred, needs-human-test or not-checked. Use when someone asks to review, audit or critique an app, site, screen, flow or component for accessibility, a11y, WCAG, usability, inclusive design, keyboard or screen-reader support, contrast or heuristics, even if they don't say "skill" or name Conor. Also use for questions about what this wiki or Conor's case studies say about accessibility.
---

# A11y Ally: UI and accessibility review

This skill packages a small knowledge base from Conor Mack's MS work at Pratt (Information Experience Design) and a review procedure. It is a **lens**, not a conformance checker.

- It tells you what Conor looks for and how he frames problems.
- It never lets you say an app "passes" or "fails" WCAG. Say what a tool or a human test would still need to confirm.
- It is not authoritative on law. The legal page is a pointer to public sources, not legal advice.

## Files

| Path | What |
|---|---|
| `SKILL.md` | This file: rules and the review procedure. Wiki pages call it `[[ui-accessibility-review]]`. |
| `references/index.md` | Catalog of every page, with paths and known gaps. |
| `references/concepts/` | Short concept pages, AI-written from public sources (W3C, WebAIM, government sites, published papers). Each lists its sources. |
| `references/cases/` | AI summaries of Conor's own project work. |
| `references/sources.md` | What was used, and what is not ingested yet. |
| `references/wcag/` | WCAG 2.2: all 87 success criteria, verbatim, with level and W3C's documented failures. Start at `wcag-index.md`. |
| `references/apg/` | ARIA Authoring Practices: all 30 widget patterns (keyboard, roles, states). Start at `apg-index.md`. |
| `references/issues/` | One page per common issue type: who it affects, what it's like, the rule, how to fix (code and Framer), how to check. AI summaries of W3C and WebAIM. |
| `NOTICE.md`, `LICENSE`, `LICENSE-CONTENT.md` | W3C notices; MIT for code; CC BY 4.0 for writing. Keep them with the folder. |
| `scripts/scan.mjs` | axe-core scan in headless Chromium. Writes JSON, a screenshot, and close-ups of contrast axe couldn't decide. |
| `scripts/explore.mjs` | Simulated keyboard pass (Tab stops, visible focus, unreachable controls, traps), the accessibility tree, and `chromeUnnamed`: elements whose role needs a name that Chrome gives none. `--auto-open` opens menus, dialogs and disclosures and checks each state. |
| `scripts/motion.mjs` | Motion with and without reduced motion, plus video and audio captions and autoplay. |
| `scripts/anim-info.mjs` | Reads frame count, timing and loop setting from GIF, APNG and WebP files. Used by motion.mjs. If motion.mjs prints "IMAGE NOT CHECKED", the file couldn't be downloaded: report it as `not-checked`, never as clean, and re-run with a longer `--img-timeout`. |
| `scripts/site.mjs` | Finds up to N same-site pages and runs the scan, keyboard pass and (optionally) motion check on each. One row per page. |
| `scripts/report.mjs` | Builds one self-contained HTML report from all the above, plus the reviewer's `notes.json`. |
| `scripts/compare.mjs` | Compares a before and after scan: fixed, still failing, new. |
| `scripts/css-check.mjs` | Tries a CSS fix on the live page in a headless browser, in light mode, dark mode and after a theme toggle, and reports failures fixed and created. Changes nothing on the site. |
| `scripts/compare-explore.mjs` | Compares a before and after keyboard pass (`.explore.json`) the same way. |
| `scripts/check-issues.mjs` | Checks that the issue pages, this file's issue-page table, `references/index.md` and report.mjs agree. For people editing the skill, not for reviews. |
| `references/platforms/` | Where to fix things in Framer and Squarespace editors, from their help docs. |
| `README.md` | Install notes. Not needed for a review. |

`[[page-name]]` in any page means `page-name.md` somewhere under `references/`.

## Provenance: always say whose claim it is

Every page has `provenance` in its frontmatter:

- `conor-project-summary`: an AI summary of Conor's own project work. The judgments are his; the wording is the AI's.
- `ai-summary-of-public-sources`: an AI's summary of the public sources listed on the page. Not Conor's belief. Check the source when a claim matters.
- `ai-synthesis`: an AI's combination of other pages. This procedure is one.
- `w3c-published`: W3C's own text (WCAG 2.2, APG). Authoritative for what it says, and not Conor's view. Cite it as "WCAG 2.2 says..." or "APG recommends...".

If a page says `reviewed_by_conor: false`, Conor has not checked it. When you cite a page, name its provenance in plain words ("Conor's case study found...", "a summary of WebAIM's report says..."). Do not present summaries as Conor's opinions.

## Evidence labels

Label every finding:

1. `tool-verified`: an accessibility tool showed it (the bundled scan, axe, WAVE, Lighthouse, a contrast checker). A plain page fetch is not a tool run.
2. `inferred`: you read it in code, markup or a screenshot. Likely, not confirmed.
3. `needs-human-test`: only a person with a screen reader, keyboard, zoom or real devices can confirm.
4. `tool-simulated`: a real browser driven by `scripts/explore.mjs` showed it: keyboard Tab stops, visible focus, unreachable controls, traps, or the accessibility tree. Stronger than `inferred`, weaker than a person. Simulated keys aren't a real keyboard user, and the accessibility tree isn't a real screen reader.
5. `not-checked`: you could not look (page would not load, no code, no access). Not a finding about the app. Say what stopped you.

**Mixed findings get more than one label,** on separate lines. Example: `inferred`: the two links have different text; `needs-human-test`: how a screen reader announces the arrow glyph.

**Lossy fetches.** Many fetch tools return a model's summary, not markup. If that is what you got, say so, label it `inferred` with "low confidence," and do not report headings, ARIA, landmarks, `lang` or the title as seen.

**Text only** (no scan, code or screenshot): `inferred` at most, and only for what the text shows. Everything visual or interactive is `needs-human-test`. With nothing at all, report zero findings and a `not-checked` note. Never fill the gap with typical problems for that kind of site.

## Review procedure

Put every note about the app under `app/` in the user's working directory, unless the person names another output folder: then use theirs everywhere (pass it with `--out`, and write notes.json and the report there). `app/` is only the scripts' default. Never edit `references/` to record facts about the app.

**Read first (short):** `references/concepts/testing-limits-and-overlays.md` and `references/wcag/wcag-index.md`. Then read each page when you reach its step: `wcag-pour-in-practice.md` (step 2), `nielsen-heuristics.md` (3), `accessible-is-not-usable.md` (4), `design-frameworks.md` and `audit-vs-critique.md` (5), `references/cases/positive-exposure-pre-visit.md` (6), `references/cases/oppia-heuristic-evaluation.md` (7).

**Look up, don't recall.** Before you cite a criterion, check its text. Pull just that one: `grep -A25 '^### 2.4.7 ' references/wcag/*.md`. When the app has a custom widget (dialog, tabs, menu, combobox, accordion and so on), open its page in `references/apg/` and compare the keyboard and ARIA behavior. Don't load all of them up front.

**Issue pages.** When a finding matches one of these types, open its page in `references/issues/` and use it for "who is affected" and the suggested fix. Open only the pages you need.

| Finding | axe rule ids | Page |
|---|---|---|
| Low-contrast text | `color-contrast`; explore.mjs focus and hover contrast | `low-contrast-text.md` |
| Missing or poor image alt text | `image-alt`, `role-img-alt`, `input-image-alt`, `svg-img-alt`; scan.mjs alt-quality checks and image crops | `missing-alt-text.md` |
| Unnamed or unclear link or button | `link-name`, `button-name`, `aria-command-name`, `input-button-name`, `label-content-name-mismatch` (experimental); explore.mjs unnamed stops, vague names, emoji in names, same name for different places | `unnamed-links-and-buttons.md` |
| Missing form label | `label`, `select-name`; scan.mjs placeholder-only and hidden-label fields (inferred) | `missing-form-labels.md` |
| Missing or wrong page language | `html-has-lang`, `html-lang-valid`, `html-xml-lang-mismatch`, `valid-lang`; scan.mjs declared vs detected language | `missing-page-language.md` |
| Keyboard can't reach or leave it | explore.mjs unreached, fake clickable, trap, mouse-only, Escape, keyboard path (Tab walk); `scrollable-region-focusable` | `keyboard-access.md` |
| No visible, faint or hidden focus | explore.mjs no focus change, off screen, faint ring (under 3:1), focus covered by other content | `focus-not-visible.md` |
| Toggle with no state | explore.mjs toggle with no state | `toggle-no-state.md` |
| Heading structure | `heading-order`, `page-has-heading-one`, `empty-heading` (best practice, run with the scan's chosen best-practice set); scan.mjs heading outline and checks | `heading-structure.md` |
| Motion | motion.mjs keeps moving, moves past 5 s, plays on load, starts on scroll, animated images (GIF/APNG/WebP) | `motion.md` |
| Video captions | motion.mjs video with sound and no captions, empty or broken track, silent video, looping video, embedded player; `video-caption` | `video-captions.md` |
| Sound that plays on its own | motion.mjs autoplay with sound (playing, or blocked here) | `autoplay-sound.md` |
| Audio without a transcript | motion.mjs audio elements, audio-file links, embedded audio players with no transcript nearby | `audio-transcript.md` |

These pages are AI summaries of public sources, not Conor's view, and he hasn't reviewed them. Cite them that way. Other issue types have no page yet: use the WCAG and APG files. In the report, axe findings with no issue page get a generic "Understand it" made only of axe-core's rule description and W3C's exact WCAG text (quoted from `references/wcag/`); the report prints which rules fell back, so new issue pages can be picked by how often rules appear. Each page's `matches` frontmatter tells report.mjs which cards get its "Understand it" section. After changing an issue page or this table, run `node scripts/check-issues.mjs`.

**Known gaps.** The concept and case pages don't cover skip links, live regions, or focus management in dialogs and single-page apps. The W3C files now do: WCAG 2.4.1 Bypass Blocks, 4.1.3 Status Messages and 2.4.3 Focus Order; APG's dialog and alert patterns. APG has no page on general live regions or single-page-app route changes. For those, say the skill doesn't cover them and use your own knowledge.

### 0. Scope first
**Before any scan, ask the owner three questions and wait for the answers:** who uses this, on what devices, and which one task matters most? Ask even when the request names only a URL. The answers set the task, the pages and the severity of every finding. Pick one real task to follow end to end. (`audit-vs-critique`) Write the review's aim as one question about that task ("Can a recruiter open a case study and get in touch?"). It opens the report and the written review.

Assume a scope only when the owner says to go ahead without answering, or when no one can answer (an unattended or scheduled run). Then say so in the report, state the scope you assumed, and keep it small: the one task the person named (or the most obvious one), on desktop and phone, for a general audience that includes keyboard and screen-reader users.

If the folder holds several pages or prototypes, review the one the person named. List the others as not reviewed.

Decide what you can actually look at: a URL the scan can load, code, screenshots, or only text. That sets the highest label you can reach.

### 1. Automated scan (a floor, not a verdict)
For each key screen with a reachable URL (`localhost` and `file://` both work, but use `http://localhost` for pages with video or audio: browsers won't load caption files on `file://`), run:

```bash
node "<this skill's folder>/scripts/scan.mjs" <url> [<url> ...] --out app/scans
```

Add `--wait 3000` for slow, script-built pages. Run again with `--mobile` when the owner says people use phones, or when you don't know (scan both).

**The scan sees only the page as it first loads,** unless you take it further:
- Try a deep link first. Hash-routed apps often open a state straight from the URL (`…/#case-study`).
- Or add `--click <css-selector>` (repeatable, run in order) to click into a state before scanning: `--click '.book-btn' --click 'form button'`. Each `--click` acts on the first element that matches, so use a specific selector, or `:nth-match(.book, 2)` for the second one. Output gets `-after-clicks`. The JSON's `clicks` list shows which clicks worked. Failed clicks are recorded, not fatal.
- Anything you still can't reach: read the source and label it `inferred`, or `needs-human-test` for behavior. Say which states the scan did not reach.
- **Themes.** `site.mjs --themes` does this for you: it re-scans each page with the browser in dark mode (`scan.mjs --dark`) and, if explore.mjs found a control that switches the whole page's theme, after clicking it. Its table shows contrast failures for default · dark mode · theme switch. On a single page, run `scan.mjs --dark` and `--click` the toggle yourself, with `--wait` if it fades. Colors change, so contrast results from one theme say nothing about the other. If you can't switch it, say the other theme is `not-checked`.
- **Re-checks** (another theme, a longer `--wait`, a clicked state) go in their own `--out` folder. Pass that folder to report.mjs *after* the main run's folder: the report shows it as its own state ("desktop · re-check: dark"), not in place of the main results. report.mjs reads only the top level of each folder, so pass subfolders one by one.

**Look at the screenshots, especially `-mobile`.** Hidden navigation, clipped panels and tiny text show up there, not in the JSON.

**Contrast you work out yourself** from CSS values is `inferred` ("calculated from CSS"), never `tool-verified`. axe marks contrast over gradients and images `incomplete`; that's common.

**Contrast axe couldn't decide:** the scan saves a close-up of each one (up to 12) as `<page>-contrast-<n>.png`, listed in `contrastShots` with axe's reason. If a shot has no `file`, its `judgment` says why (for example, it kept moving): judge it from the full-page screenshot or mark it `not-checked`. Open each image and judge whether the text is easy to read against what's behind it. Each close-up also carries `sampled` colors read from its pixels (background, text and an approximate ratio). Image viewers can show a picture wrongly (twice a light-on-dark close-up showed as dark-on-light). But the sample can be wrong too: it takes the most common colour as the background and the next distinct one as the text, so a close-up holding more than one layer (a photo, a bar, a card beside or over the text) can give a confident ratio for the wrong pair. `sampled.layered` marks those, and `reason` holds axe's key (`bgOverlap`, `bgImage`, …). When `layered` is true or the reason is an overlap, don't use the sampled ratio: judge from the image, and if you can't tell, mark it `needs-human-test`. The report then hides the ratio and gives the owner a manual check. Only when the close-up is one layer and doesn't look like the sampled colours, go by the sampled colours and say so in your judgment. Write your call into the finding, labeled `inferred` ("judged from a screenshot"). Never `tool-verified`, and never give a ratio you didn't calculate. If it's borderline, or the background moves (video, carousel), say so and mark it `needs-human-test`. A screenshot shows one viewport and one moment.

`--mobile` output gets a `-mobile` suffix, so both runs can share one `--out` folder.

Every violation gets close-ups of its first 3 elements (up to 24 per page) in `nodes[].shot`, and the top of the page is saved as `<page>-top.png`; the report uses both.

JSON fields: `axeVersion`, `viewport`, `httpStatus`, `title`, `counts`, `violations[]` and `incomplete[]` (each with `id`, `impact`, `help`, `nodeCount` and `nodes[]` of `target`, `html`, `summary`), `screenshot`, `contrastShots[]` (`target`, `text`, `why`, `reason`, `file`, `label`, `judgment`, `sampled` with `layered`), or `error`. The node `summary` holds axe's detail, such as contrast ratios.

- If it prints `SCAN_SETUP_NEEDED`, tell the user the one-time setup command it printed (`npm run setup` in `scripts/`, about 150 MB for Chromium). Ask before running it. If they decline, skip to step 2 and say the scan was not run.
- Each URL gets `app/scans/<page>.json` and `<page>.png`. Read the JSON. Look at the PNG: it is your screenshot for `inferred` visual findings.
- `violations` are `tool-verified`. Cite the rule `id` and an element selector. Each rule's `tags` name the criteria it tests: `wcag143` means 1.4.3. Rules tagged only `best-practice` map to no criterion. Besides the WCAG-tagged rules, the scan runs a chosen set of best-practice rules (`BEST_PRACTICE_RULES` in scan.mjs: headings, dialog and tree-item names, `aria-text`, role conflicts, `label-title-only` and a few table and focus rules). Call those best practice, never a WCAG failure. `region` and the landmark rules are left out on purpose: on Framer sites they flag template structure the owner can't change.
- `incomplete` means axe could not decide (often contrast over images, or ambiguous ARIA). These are `needs-human-test`, not violations. The report names each element (up to 30 per rule) with axe's reason, as an evidence card, and lists each rule once under "Check by hand" with its element count. Name the element when you write it up.
- If the JSON has `error`, that screen is `not-checked`. Say why. The script refuses to scan 4xx/5xx pages and bot-check pages, so a challenge page is never reported as the app. Never try to get past a bot check. Ask for a local or staging URL.
- axe accepts a placeholder as a field's label. Fields with only a placeholder are `inferred` problems from the markup or screenshot (the hint vanishes on typing), not scan results.
- Pages behind a login: the scan cannot sign in. Ask for a public or local URL, code or screenshots instead.
- A clean scan proves little. Automated tools catch a minority of issues. (`testing-limits-and-overlays`)

### 1a. Simulated keyboard and screen-reader pass
Run on each key screen, desktop and `--mobile`. Add `--auto-open` to open menus, dialogs, accordions and disclosures for you. Use `--click` for anything it misses:
```bash
node "<this skill's folder>/scripts/explore.mjs" <url> --out app/explore [--mobile] [--auto-open [N]] [--click SELECTOR ...]
```
It prints and saves (`app/explore/<page>.explore.json`):
- **Tab stops** in order, with each one's name. **No visible focus change**: nothing in the outline, shadow, border, background, color or underline changed when it took focus.
- **Controls Tab never reached**, and **things that look clickable but can't be reached**: keyboard users can't use these.
- **Toggles with no state**: buttons that change something on screen when pressed but expose no on/off state (no `aria-pressed`, `aria-checked` or `aria-expanded`, and the name stays the same). explore.mjs presses each button-like control once, compares what changed on screen with what a screen reader gets, and presses it again to put it back (`pressCheck` in the JSON). Pressed ones are `tool-simulated`; ones flagged only by a toggle-like name (theme, mute, switch) are `inferred`. It never presses links, submit buttons, anything in a form, disclosures (left to `--auto-open`) or controls named like delete, buy, send or sign out; those are listed as skipped. A name swap ("Mute" to "Unmute") is fine per APG. Cite 4.1.2 and the APG button pattern. The report's "Hear it" panel plays the toggle now and with the proposed fix (a `preview`).
- **Chrome gives it no name** (`chrome-unnamed`, `tool-simulated`): Chrome's accessibility tree has no name for a button, link, field, dialog, meter, tab or similar, and neither axe nor the Tab walk flagged it. Images are left out (Chrome calls every plain SVG an unnamed image), and so are fields with a placeholder. Chrome is one browser, not a screen reader: say so.
- **Focus trap**: focus cycles and won't leave. Inside an open modal, cycling is expected; it only counts as a trap if Escape can't get out, and the JSON's `modal` says which. Media players and native date and time fields have parts Tab moves through while focus stays on one element; the walk counts each as one stop, and calls it a trap only after 20 presses that never leave.
- **Auto-open** (`--auto-open`, up to N triggers, default 8): finds buttons with `aria-expanded="false"` or `aria-haspopup`, `<summary>`, and buttons named like a menu ("menu", "nav", "open", "more", ☰). Opens each on a fresh page with Enter, then with a mouse click if Enter did nothing. Then it runs the Tab walk and axe on that state. It reports **opens with mouse only**, new controls Tab never reached, focus and name problems in the new content, new axe violations, and whether Escape closes menus and dialogs. Triggers past the cap are listed as skipped. It only knows that something opened if `aria-expanded`, a dialog or the number of visible elements changed. Triggers it can't find (custom divs with no role or name) still need `--click`.
- **Accessibility tree** (`.aria.txt`): the roles and names a screen reader works from. Read it for unnamed or oddly named controls and for headings.
Label these `tool-simulated`. A clean run still leaves `needs-human-test` for real assistive technology. Don't say "works with a screen reader".

**Motion and media.** Run once per key page:
```bash
node "<this skill's folder>/scripts/motion.mjs" <url> --out app/motion [--mobile]
```
It loads the page normally and with `prefers-reduced-motion: reduce`, and saves `app/motion/<page>.motion.json`.
- **Still moving with reduced motion on**, marked **keeps moving** (still going about 6 s later) or **plays on load** (stopped by then). The browser's report is `tool-verified`. What it means is `inferred`: something that keeps moving for over 5 s needs a way to pause it (2.2.2). Load-time motion that ignores the setting is a comfort issue (2.3.3 is AAA), so call it a design choice for the owner, not a failure.
- **Video with no captions track**: `tool-verified` that the `<track>` is missing. Whether the video needs captions (speech, meaningful sound) or has them burned in is `needs-human-test`. **Audio** needs a transcript nearby, not a track: `needs-human-test`.
- **Autoplay**: autoplay with sound is an `inferred` 1.4.2 problem unless there's a way to stop it. **Embedded players** (YouTube, Vimeo and similar): captions are `not-checked`.
- When something still moves with reduce on, it saves frames at about 1, 3 and 6 s (`reduceFrames`, cropped in the report to `reduceFrameCrop`, the area that moved). The report shows them side by side.
- It only looks a few seconds after load. Motion started by scrolling, hovering or clicking is not checked.
- **Timing is measured for you now, but it's headless.** motion.mjs counts only real movement (over 2 px, 1 degree or a 0.05 opacity change in 0.8 s) and watches to about 10 s when something is still moving at 6 s. Headless timing can still differ a lot from a real browser. If you have a real browser (an in-app browser pane, for example), time it there too. Unless a real browser or device confirms how long it moves, the duration is `needs-human-test` and the severity is Unknown, conditional on whether it runs past 5 s.

### 1b. Several pages
For a site, not one screen, run the checks on several pages at once:
```bash
node "<this skill's folder>/scripts/site.mjs" <start url> --out app/site [--pages N] [--auto-open] [--motion] [--themes] [--mobile]
```
It follows same-site links from the start page, breadth first, up to N pages including the start (default 5). It skips other sites, `mailto:` and file links (PDFs, images), and drops `#` duplicates. Then it runs `scan.mjs` and `explore.mjs` on each page, and `motion.mjs` with `--motion`. It prints one row per page and writes `app/site/site.json` (`site-mobile.json` with `--mobile`, so both runs can share one folder). Each page's full reports sit beside it, so the steps above still apply page by page. A page that fails to load is `not-checked`, and the run carries on. Run it on desktop and again with `--mobile`, and read both tables: motion and layout often differ on phones, so a clean desktop row can hide a mobile problem. In the motion column, "2 (1)" means 2 keep moving and 1 plays on load. Say which pages it picked: link order decides that, not importance. Check the list against the task's path. If a page the task needs is missing, scan it directly, and ask the owner which pages matter most.

### 1c. Read the source for what axe misses
If you have the code, search it for these. Each hit is `inferred`.
- Click handlers on non-controls: `onclick` or click listeners on `div`, `span`, `li`, `img` (likely 2.1.1, 4.1.2; failures F54, F59).
- Focus styles removed: `outline: none` or `outline: 0` with no `:focus-visible` replacement (2.4.7; F78).
- Pop-ups and menus: no `<dialog>`, `role="dialog"` or focus handling in the open/close code (2.4.3; APG dialog pattern).
- Messages added by script with no `role="status"`, `role="alert"` or `aria-live` (4.1.3; F103).
- Inputs with a `placeholder` and no `<label>`, `aria-label` or `aria-labelledby` (3.3.2, 1.3.1).
- Errors shown only by a class that changes color or border (1.4.1, 3.3.1; F81).
- Emoji or icon-only buttons and links with no text name. Also a button whose only text is hidden at some breakpoint (`display:none` on its label).
- `tabindex` values above 0.
- A global `keydown` handler that calls `preventDefault` on Tab or Enter. It can trap or skip focus (2.1.1, 2.1.2). Common in games and editors.
- Single-letter shortcuts with no way to turn them off or remap them (2.1.4 Character Key Shortcuts).
- Media queries that `display:none` navigation or content on small screens with no other way to reach it.
- Very small type: `font-size` below about 12px for text people need to read (inferred; WCAG sets no minimum, but check 1.4.4 Resize Text).
- `aria-label` on non-interactive `div` or `span` (axe flags some as `aria-prohibited-attr`).

### 2. Manual checks
For each key screen. (`wcag-pour-in-practice`)
- Keyboard only: reach and operate everything; visible focus; no traps.
- Screen reader (VoiceOver or TalkBack): headings, landmarks, labels on every icon-only control, state changes and errors announced.
- Contrast: text 4.5:1, large text 3:1, meaningful UI components 3:1.
- Color is never the only signal.
- Zoom and large system text: nothing clipped or overlapped.
- Touch: targets reachable and not tiny.

Most of these are `needs-human-test` unless the scan or code shows them.

### 3. Heuristic pass
Walk the key task with the ten heuristics. Weight H1 (status), H3 (control), H4 (consistency), H9 (errors). (`nielsen-heuristics`)

### 4. Beyond conformance
Ask three questions about the main task: Is it efficient? Is the result equal? Is it tolerable every day? Look for convention-breaking controls, unusual shortcuts and live updates a screen reader may not announce. (`accessible-is-not-usable`)

### 5. Critique questions
What does the interface assume about vision, memory, attention, motor control, tech confidence or risk tolerance? Who is left out? Would a fix for one person help many (permanent, temporary, situational)? Is any adaptive feature guessing about people? (`design-frameworks`)

### 6. Information before commitment
Before people commit (sign up, buy, travel, install), does the app say what accessibility support exists and what to expect? In one findable place? With a fallback? (`positive-exposure-pre-visit`)

If nothing is bought, booked or signed up for (a portfolio, a blog), ask what a visitor does next instead (gets in touch, downloads a file) and check that path. If there's nothing, say step 6 doesn't apply and move on.

### 7. Prioritize
Rank by severity, reach and effort. Three clear actions at the top, not a long list. (`oppia-heuristic-evaluation`)

Rate severity by what the problem does to the scoped task, for the people in scope. Ask: could they finish the task? (After Brown, *Communicating Design*, Table 12.3, which rates by task completion. This four-level version is a working scale, not Conor's published one.)
- **High:** some people in scope can't finish the task, and there's no workaround.
- **Medium:** they finish, but with real trouble, or they miss something the task depends on.
- **Low:** they finish. It's friction, polish or inconsistency.
- **Unknown:** not tested. Say what test would settle it.

A problem off the task's path is usually low. If it blocks some other core task, rate it against that task and name it. The tools' own ratings (axe's impact) measure the barrier, not the task. Keep them beside yours: rate every action in `notes.json` (a finding with `about` for tool cards), and the report shows "for the task" with the tool's rating next to it. Any card you didn't rate is marked "tool's rating, not rated for the task".

Severity follows the evidence. A `needs-human-test` finding gets "Unknown" or a conditional rating ("high if the names are missing"). An `inferred` finding read straight from code (a `div` used as a button) can be rated by its likely impact. Write it as "High (from code)". A finding with mixed labels takes the rating of its strongest evidence, with the condition stated.

An axe `incomplete` result that names a real markup problem (such as `aria-prohibited-attr`) is `inferred` from the markup, plus `needs-human-test` for its effect.

### 8. Report
**Always build the visual report and show it.** The same finding on several pages becomes one site-wide card, and heading outlines and clean keyboard paths sit under each page's "Page summaries", not in the findings count. People need to see the evidence, not just read about it.
1. Write `app/notes.json` with the calls only you can make: `aim` (the one-question aim from step 0), `top` (the top three actions: each `{"text": "…", "fix": "<the title of the finding it refers to, or a tool kind like \"toggle\">"}`, so the report links it to its card), `judgments` for each contrast close-up (`{"<file name or target>": {"verdict": "hard to read" | "readable" | "borderline", "note": "..."}}`), `findings` from code reading, heuristics or screenshots (`page`, `title`, `severity`, `label`, `criterion`, `detail`, `fix`, a place to pin it, and `before`/`after` markup when a code change explains it best), and `needsHuman`.
   - **Every finding you write needs a `fix`**: one plain sentence saying what to change. Without it the card says "No fix written yet". `detail` is what you saw; `fix` is what to do.
   - **Pin every finding you can.** Give `"sel"` when it names one element (an `#id` or a class only that element has). When the selector is shared, like Framer's `a.framer-text`, give `"stop": <n>` instead: the Tab stop number from the desktop keyboard pass (`keyboard.stops[].n` in `<page>.explore.json`, also the numbers on the tab-walk picture). Leave both out only when the problem has no single place, like a missing landmark on the whole page.
   - The report build prints a `note:` line for each finding with no `fix`, no place to pin, or a `top` item that matches no card. Fix the notes and build again until those lines are gone, or say in the review why one stays.
   - Key `judgments` by the close-up's file name (`<page>-contrast-1.png`, `<page>-mobile-contrast-1.png`), so desktop and mobile get their own verdicts. A selector key applies to both.
   - `proposals`: a proposed name for each unnamed or vague control, or draft alt text for an image, keyed by its selector, `#id` or (for images) its crop file name (`{"#menu-btn": "Open menu", "<page>-img-3.png": "…"}`). Look at each image crop before drafting alt. Names are the owner's copy: write them as proposals, and say so. The report's "Hear it" panel plays them as a preview.
   - `fixes` (fix mode, or when the owner asks how to fix): one entry per change, in one format: `{"for": "<selector, #id or finding kind>", "page": "<optional>", "change": "<one plain sentence>", "before": "<optional>", "after": "<markup or setting>", "where": "code" | "framer" | "squarespace", "steps": ["…"], "verify": "<how to check it worked>", "visible": true | false}`. A kind (`"toggle"`) applies to every card of that kind on the page. `visible` says whether visitors will see or hear the change (colors, wording, alt text, names, headings). Leave it out to use the default; unknown kinds count as visible. A visible change needs the owner's yes, one change at a time. The report shows every fix the same way.
   - **Don't repeat tool findings** in `findings`. To add your view of a tool finding (or change its severity), give your finding `"about": "<kind>"` (or a list), such as `"toggle"`, `"axe:color-contrast"` (axe rules always take the `axe:` prefix), `"heading-sentence"`, `"emoji-name"`, `"alt-quality"`, `"motion"`. The report adds your note to those cards, and your `severity` replaces the tool's, marked as changed by the reviewer. Add `"sel"` to target one element. A finding without `about` that shares a criterion with tool cards on the same page prints a warning when the report is built. Severity is `high`, `medium`, `low` or `unknown` (any case).
   - A `label` on an `about` finding replaces the tool card's label too. Use it when you looked yourself, such as `inferred` after looking at an image crop.
   - An `about` finding with no `sel` applies to every card of that kind on its page. On a page with several, add `sel` or the note lands on all of them.
   - `walkthrough` (**every review has one**): one person doing the scoped task, step by step. If the owner named no task, walk the one you assumed in step 0. Pick the person the findings hit hardest, such as a screen-reader or keyboard user. `{"title": "…", "who": "A screen-reader user on a laptop", "task": "…", "steps": [{"text": "what they do and what happens", "result": "ok" | "stuck" | "unsure", "label": "<evidence label>", "detail": "<optional: why>", "fix": <optional action number>}], "note": "…"}`. Build it only from evidence you have, label each step, and end where they got stuck. Say in `note` that a real person still needs to do it. This is the critique next to the audit. (`audit-vs-critique`)
   - `wentWell`: extra things that work, one sentence each. The report adds the ones the tools showed (no traps, visible focus, language set). Only list what the evidence shows.
   - `group`: on a finding, `"quick"` or `"content"` overrides which group of fixes it lands in.
   - `page`: a full URL, a path (`/campfiregpt/`), or `(site-wide)`.
   - `headings`: a proposed heading outline, `{"<heading text, #id or selector>": "h2" | "p"}` (`p` takes it out of the outline). Which text is a heading is the owner's call: propose, don't decide.
   - A finding can carry `"viewports": ["desktop"]` or `["mobile"]`. Use `"page": "(site-wide)"` for findings on every page; it doesn't count as a page.
2. Build it from every output folder you used:
   ```bash
   node "<this skill's folder>/scripts/report.mjs" app/site app/scans app/explore app/motion --notes app/notes.json --out app/report.html
   ```
   It writes one self-contained HTML file (images embedded). The order is: the aim, your `top` as "Start here", the walkthrough, then the **action list**, "What went well", "Check these by hand", and the collapsed evidence. The action list has a screenshot of each page with pins, then one card per problem in a fixed shape: **What I saw**, **Who it affects**, **Fix** (one line; the full steps open on request), then the evidence labels and severity. A severity you changed shows the tool's rating beside it. Cards are grouped by who acts: **Quick fixes** (names, colours, alt text, markup) and **Content decisions** (moving media and other choices). Findings about the same element from different tools, or under one reviewer note, become one action. When one axe rule fails on six or more elements of a page, they become one action ("…, and 51 more like it"), and each element keeps its evidence card. The scan keeps up to 200 failing elements per rule. Contrast close-ups you judged "readable" stay out of the list. `needs-human-test` and `not-checked` findings go under "Check these by hand", with your `needsHuman`. Every original finding card stays in the collapsed "All the evidence" section, with a filter by label and severity. A missing input folder is skipped with a warning. Each axe contrast failure gets a slider that changes the text's lightness and shows the ratio live. It starts at the closest passing color, marked "calculated", and states the original.
3. **Show it.** If you can publish an Artifact, publish `app/report.html` (it's private by default) and give the link. Otherwise open it (`open app/report.html` on macOS, `xdg-open` on Linux, `start` on Windows) and give the path.
4. Then write the short written summary below to `app/review-<date>.md` and summarize in chat.

1. **Aim and summary:** the aim in one line, then two lines on what was checked (pages, devices, tools) and any assumed scope. The full method goes in section 7.
2. **Top three actions.**
3. **Walkthrough (always):** the scoped task as one person, a few lines, ending where they got stuck. Label each step. If little could be checked, the walk is short and says where the evidence ran out.
4. **Findings**, grouped as quick fixes, then content decisions. One block each in a fixed shape: **What I saw** (the observation, with where), **Who it affects**, **Fix**, then severity, evidence label(s), and the WCAG criterion or APG pattern when one clearly applies. Keep what you saw apart from what you think it means.
5. **What went well:** a short list, from evidence.
6. **What still needs a human test.**
7. **Method:** tools, versions, viewports, pages picked and why, pages not reviewed.
8. **Wiki coverage:** which pages informed the review, and which topics the wiki did not cover.

**Keep it short: aim for under 1,200 words.** Write up the top five findings in full, at most five lines each. List the rest as one line each: where, what, severity, label. Heuristic and information-before-commitment points are findings like any other. The walkthrough is the one critique section. Give the evidence labels on one line (`inferred` markup; `needs-human-test` announcement). Put the details of what to test in section 6 once, not in every finding. The owner should be able to read the top three actions in under a minute.

If nothing could be checked, say that first, give the reason, and list what a person or tool would need to do. Fewer honest findings beat a full list of guesses.

## Fix mode (only when asked)

Never fix anything during the review. Start fix mode only when the owner asks. "Fix these", "fix the top three" and "tell me how to fix it" all count. A plain "review my site" does not; end the review by offering fix mode.

### 9. Choose the fix path
Keep the step 1 scan JSON as the baseline. The re-scan must use the same URL, viewport and `--click` steps. The JSON's `command` field shows exactly how the baseline was run.

Look at `platform` in the scan JSON. It's a hint from markers in the page, not proof. Confirm it with the owner when you can.
- **You have the source and can edit it** (a repo, local files): use the code path.
- **Framer or Squarespace**, or no source: use the guide path with `references/platforms/framer.md` or `squarespace.md`. On Framer, if its agent tools are connected and the owner wants you to make the edits, use the agent path (step 12).
- **Another builder** (Webflow, Wix, WordPress, Shopify, others): say this skill has no guide for it. Describe the fix in plain terms and point to that platform's help docs. Never give menu paths from memory.

### 10. Code path
1. **Propose before editing.** Write the list to `app/fix-plan.md`: finding, `file:line` (line numbers before any edits), the change. Start with the top three actions. Wait for a yes. Put each change in `notes.json` `fixes` too, so the report shows it beside its finding.
   - Keep design-sensitive changes on their own line: brand colors, layout, copy the owner wrote. A yes given before the owner has seen the list covers the code changes, not those. Ask about them separately.
2. **Make the smallest change that fixes it.** Prefer native HTML over ARIA patches: a `<button>`, not `role="button"` on a `div`. Follow the APG page for custom widgets. Don't refactor, restyle or touch unrelated code. Never add an overlay.
3. **Protect the design.** If a contrast fix changes a brand color, name the old and new values, offer the closest passing color with its ratio, and ask.
4. **Re-scan and compare:**
   ```bash
   node "<this skill's folder>/scripts/scan.mjs" <same url> [same flags] --out app/scans-after
   node "<this skill's folder>/scripts/compare.mjs" app/scans/<page>.json app/scans-after/<page>.json
   ```
   If you ran `explore.mjs` before the fix, run it again with the same flags and compare:
   ```bash
   node "<this skill's folder>/scripts/explore.mjs" <same url> [same flags] --out app/explore-after
   node "<this skill's folder>/scripts/compare-explore.mjs" app/explore/<page>.explore.json app/explore-after/<page>.explore.json
   ```
   It lists fixed, still found and new for visible focus, off-screen focus, unnamed stops, unreachable controls, fake clickables and traps. All of it is `tool-simulated`. If the before run hit a trap, controls after it were never checked, so some "new" rows may be old problems.
5. **Report honestly.** Show the compare summary. List anything new first. Compare matches an element whose selector changed (a `div` that became a `button`) by its text and axe's details, and shows it as still failing with its old selector. Check those rows make sense.
   - "Fixed" only means axe no longer reports it. Use it only for `tool-verified` findings.
   - A code-read finding you changed is "changed in code" plus `needs-human-test`. Say what test would confirm it.
   - Never call the app accessible or WCAG-conformant after fixes.
6. Don't commit, push, deploy or publish unless the owner asks.

### 11. Guide path (Framer, Squarespace)
1. Write `app/fix-guide-<date>.md`, in priority order. For each finding: what's wrong, who it affects (from its issue page, if it has one), where on the page, the editor steps from the platform page (cite its source number), and the WCAG criterion. For a color change, give the closest passing color and its ratio, marked "calculated", and say it changes the brand palette.
2. **Say what the owner can't fix.** If the platform generates that markup, say so. Give the options the platform page documents (custom code if their plan allows it, or reporting it to the platform). Never invent a menu path. If the platform page has no documented way, say "no documented way found".
3. Ask the owner to publish their changes. Then re-scan the live URL with the same flags and run `compare.mjs` (and `compare-explore.mjs` if you ran `explore.mjs`). Report it as in the code path. If the owner isn't around, end the guide with the exact re-scan command so they or you can run it later.
4. Never sign in to or edit the owner's site builder for them on this path. If the owner wants the agent to make the edits, use step 12.

### 12. Agent path (Framer only, when its tools are connected)
Use this only when Framer's own agent tools are connected in this session (the `framer` skill, set up with `npx @framer/agent@latest setup`) and the owner asks you to make the edits. Framer's remote connector is untested; if that's all you have, say so and use the guide path.
1. **Confirm the project.** Read the linked project's name back to the owner and get a yes. In testing, the linked project wasn't the one expected. Edits may land straight in the project, not on a branch. Nothing goes live until it's published.
2. **One change per write.** Work from `notes.json` `fixes`. Make invisible changes after one yes for the list. Ask for a separate yes for each visible one (colors, wording, alt text, names, headings).
3. **Use only what has been proven to save and reach the published page:** a text style's color (change the style, not one text layer), `altText` on an image frame, a text block's `tag` (h1–h6, p), `htmlTag` (button, main, nav, header, footer and others), `ariaLabel`, `ariaPressed`, `ariaHidden`, `tabIndex`.
4. **Known traps:**
   - Never set `ariaRole` on an image frame. It lands on the wrapper, not the `<img>`, and creates a new axe failure. Alt text alone is right.
   - `reducedMotion` reports success but doesn't save. For motion, use the guide path.
   - `ariaPressed` stays at the value you set. Unless it's bound to the toggle's changing state (untested), say the state still needs a person to check.
   - A blockquote style's text colour can't be set. `SET <id> color=…` and similar report "applied cleanly" and save nothing. Framer's default blockquote text is `#999`, which fails 4.5:1 on light backgrounds. Use step 7.
5. **Read back every write.** "Applied cleanly" doesn't mean saved. Read the node again and confirm each value. Report any value that didn't stick.
7. **When the tools can't reach a setting: a CSS override.** Some fixes, like a blockquote style's text colour, have no agent attribute. Then:
   - Find the class on the live page (`blockquote.framer-styles-preset-…`) and write the smallest rule that fixes it. Prefer the site's own colour token, `var(--token-<id>, <fallback>)`, over a hex value: tokens switch with the theme, and a hex value that passes in light mode can fail in dark mode.
   - Test it first: `node "<this skill's folder>/scripts/css-check.mjs" <url> --css "<rule>" --target "<selector>" --toggle "<theme toggle selector>"`. Ship it only if the verdict says it fixes failures and creates none. Show the owner the table.
   - With the owner's yes, write it with `framer.setCustomCode({ location: "headEnd", html: "<style>/* a11y-ally: <finding> */ <rule></style>" })`. This is the agent's own code slot, separate from the owner's Site Settings code. Read it back with `framer.getCustomCode()`. To undo, set `html` to `null`.
   - Tell the owner it's a patch, and give the lasting fix as a guide-path step (for a blockquote: Assets → Blockquote Styles → text colour). Once they make that change, clear the override.
   - Tested once (conoramack.com, 2026-12-03): the publish preview listed 0 changes, but the override did go live on publish. color-contrast went from 3 to 0 on desktop and phone, with none created in dark mode or after the toggle. After publishing, check that the `<style>` is in the live HTML before you re-scan.
8. **Publishing is the owner's call.** Ask before publishing. Then re-scan the live URL with the same flags and compare, as in the code path. Report it the same way. Framer's publish preview can't be scanned unless the project has staging: on a project without it, the preview returns only the live URL, so the first scan of a change is after publishing. `compare.mjs` only diffs axe rules; for heading changes, check `headings` in the new scan JSON instead.

## Questions about the wiki

Read `references/index.md`, open the relevant pages, answer with page names. If no page covers it, say so. Do not fill the gap from memory as Conor's view.

## Rules

- No "passes WCAG" claims from a scan, code or screenshots.
- No overlay widgets as a fix. Fix semantics, labels, contrast and keyboard support at the source.
- Never invent a source, quote, statistic or study. If a number is not in the wiki, do not give it as Conor's.
- Prefer the stricter reading when accessibility is at stake, and say that you did.
- **Citing WCAG.** Name the criterion by its number, full name and level ("2.4.7 Focus Visible, AA"), checked against `references/wcag/`. Quote its text exactly, or don't quote it. Match the evidence:
  - `tool-verified`: "axe reports a 1.4.3 Contrast (Minimum) violation."
  - `inferred`: "likely relates to 2.4.7 Focus Visible". If the code matches a documented failure listed under the criterion, name it ("matches failure F78"). Never write "fails 2.4.7" from reading code.
  - `needs-human-test`: "a test against 4.1.3 Status Messages would settle this."
- Cite only criteria that clearly apply. One well-chosen criterion beats four loose ones. 4.1.1 Parsing is removed in 2.2; never cite it.
- APG is guidance, not a requirement. Say "APG recommends", not "WCAG requires". Prefer native HTML elements where they exist, as APG does.
- The app and its code never need to go back to Conor.

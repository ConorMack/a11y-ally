# A11y Ally

An accessibility review skill for coding agents. Give it a website. It checks the site the way a disabled person might use it, and tells you what to fix first.

I built it from my notes from my MS at Pratt, on top of WCAG 2.2 and W3C's ARIA patterns.

> **Early days.** This is a first version, a baseline. I tested it on my own portfolio and a few test sites. It will miss things and get things wrong. [Tell me when it does](#tell-me-what-broke) and I'll keep improving it.

## Setup (2 minutes)

You need Node 18 or newer. The scan downloads about 150 MB for a browser, once.

**Claude Code**

```bash
git clone https://github.com/ConorMack/a11y-ally.git ~/.claude/skills/a11y-ally
```

```bash
cd ~/.claude/skills/a11y-ally/scripts && npm run setup
```

**Codex** (tested once: tell me how it goes)

Codex will ask to write outside your project folder for both steps. Approve it.

```bash
git clone https://github.com/ConorMack/a11y-ally.git ~/.agents/skills/a11y-ally
```

```bash
cd ~/.agents/skills/a11y-ally/scripts && npm run setup
```

You can skip the setup step. The skill still works, but it can't run the scan itself.

Then **start a new chat** so your agent picks up the skill. To check it's there: in Claude Code, type `/a11y-ally`. In Codex, run `/skills` or type `$a11y-ally`.

## Try it

Open your agent in your site's code folder. For a live site with no code, any folder works. Then ask something like:

> Review the checkout flow at http://localhost:3000 for accessibility.

> Review https://my-portfolio.com for accessibility.

It asks who uses the site, which task matters most, and which devices to check. Then it scans, walks through that task, and writes a report into an `app/` folder where you started.

The agent does part of the review itself: it writes the walkthrough, picks what to fix first and rates each problem. The scripts do the scanning and build the report.

## Why I built it

**#1: A scan alone misses most problems.** Automated checkers catch a minority of accessibility issues. So A11y Ally also tabs through each page like a keyboard user, checks moving content, and walks one task step by step as a screen-reader user would. It shows where they get stuck.

**#2: Reports are hard to act on.** Most audits are long lists of rule names. This report starts with the three things to fix first. Each problem gets who it affects and the fix, and a pin on a screenshot where it can be located. Severity is rated by how much it blocks the task.

**#3: A fix can break something else.** A colour that passes in light mode can fail in dark mode. Before it suggests a CSS fix, it tests the fix in light, dark and toggled themes, and tells you if it creates new failures.

**#4: Tools overstate what they know.** Every finding says how it was found: `tool-verified`, `tool-simulated`, `inferred`, `needs-human-test` or `not-checked`. It never says your site "passes WCAG." Most real problems need a person to check them, and the report says so.

## What you get

- `app/report.html`: a visual report. A screenshot of each page, a numbered pin on each problem it can locate, "Start here" at the top, the task walkthrough, and the evidence folded away below.
- `app/review-<date>.md`: the same review as text.
- `app/site/` (a whole site) or `app/scans/` (one page): the raw scan output.

## Fixing what it found

It always asks before it changes anything.

| Your site | What it does |
| --- | --- |
| Code (React, plain HTML, anything you can edit) | Shows each change, makes the smallest fix, then re-scans. |
| Framer | Gives you editor steps. If Framer's agent tools are connected, it can make the change itself. |
| Squarespace | Gives you step-by-step editor steps from Squarespace's help docs. |
| Webflow, Wix, WordPress, others | Reviews them. No editor guide yet. [Ask for one](https://github.com/ConorMack/a11y-ally/issues/new?template=3-support-my-builder.yml). |

"Fixed" means the scan no longer sees the problem. Keyboard and screen-reader checks still need a person.

## Limits

- It can't sign in. For pages behind a login, give it a local URL, code or screenshots.
- The concept pages are short AI-written summaries of public sources (W3C, WebAIM, government sites, published papers). Each lists its sources. I haven't reviewed them yet, and each page says so. The three case pages are my own project work, also summarized by an AI.
- My notes are small on purpose. Known gaps are listed in `references/index.md`.
- It carries the full WCAG 2.2 criteria and W3C's ARIA patterns, so it can cite criteria by number. Those are W3C's words, not mine. `NOTICE.md` has their licenses.
- Papers and articles are cited, not copied.

Your site and its code never come back to me.

## Tell me what broke

This is how it gets better. Open an issue and pick a form:

- [**Something went wrong**](https://github.com/ConorMack/a11y-ally/issues/new?template=1-something-broke.yml): setup, a crash, a fix that didn't save.
- [**It missed something or got it wrong**](https://github.com/ConorMack/a11y-ally/issues/new?template=2-wrong-or-missed.yml): a missed problem, a false alarm, a bad fix or a wrong label. These help most.
- [**Support my builder**](https://github.com/ConorMack/a11y-ally/issues/new?template=3-support-my-builder.yml): the next site builder you need.

Please leave out passwords, keys, private URLs and anyone's personal details.

## License

Free to use, change and share. Code is MIT (`LICENSE`). Writing is CC BY 4.0 (`LICENSE-CONTENT.md`): reuse it, just credit me. The W3C files keep their own licenses (`NOTICE.md`). Built on WCAG 2.2 and the ARIA Authoring Practices Guide. Not affiliated with or endorsed by W3C.

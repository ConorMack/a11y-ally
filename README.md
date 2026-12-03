# A11y Ally (Claude skill)

From Conor. A Claude Code skill for reviewing an app's UI and accessibility. It uses my notes from my MS work at Pratt as the lens, and it runs a real axe scan on your pages.

## Install

1. Clone it into your Claude skills folder:

   ```bash
   git clone https://github.com/ConorMack/a11y-ally.git ~/.claude/skills/a11y-ally
   ```

2. One-time setup for the scan (needs Node 18+, downloads about 150 MB for Chromium):

   ```bash
   cd ~/.claude/skills/a11y-ally/scripts && npm run setup
   ```

   You can skip this. The skill still works, but it can't run the scan itself.

## Use

In Claude Code, from your app's folder, ask something like:

> Review the checkout flow at http://localhost:3000 for accessibility.

Claude asks who uses the app and which task matters most. Then it scans, checks and writes a report to `app/review-<date>.md`. It also builds a visual report, `app/report.html`. It starts with a screenshot of your page, a numbered pin on each problem and a short list of what to fix first. The full evidence is folded away below. Scan output goes in `app/scans/`.

## Fix it

After the review, ask Claude to fix what it found.
- **Code sites:** it shows you each change first, makes the smallest fix, then re-scans and shows what's fixed, still failing or new.
- **Framer and Squarespace:** it writes a step-by-step guide for your editor, taken from those platforms' help docs. It says plainly when something can't be fixed on that platform. After you publish, it re-scans the live site.

"Fixed" means the scan no longer sees the problem. Keyboard and screen-reader checks still need a person.

## What to expect

- Every finding is labeled `tool-verified`, `tool-simulated`, `inferred`, `needs-human-test` or `not-checked`. `tool-simulated` means a script acted like a keyboard or screen-reader user. It is not a real one. Most real accessibility problems land in `needs-human-test`. That is honest, not a gap in the skill.
- It never says your app "passes WCAG." A scan catches a minority of issues. Test by hand with a keyboard and a screen reader too.
- It can't sign in. For pages behind a login, give it a local URL, code or screenshots.
- The concept pages are short AI-written summaries of public sources (W3C, WebAIM, government sites, published papers). Each page lists its sources. I have not reviewed them yet, and each page says so. The three case pages are my own project work, also summarized by an AI.
- My notes are small on purpose. Known gaps are listed in `references/index.md`.
- It also carries the full WCAG 2.2 criteria and the ARIA Authoring Practices patterns from W3C, so it can cite criteria by number and check custom widgets. Those are W3C's words, not mine. `NOTICE.md` has their licenses. Keep it with the folder.

## What is not in here

Papers and articles are cited, not copied. W3C's Understanding docs are linked, not copied.

Your app and its code never need to come back to me. If it helps to talk through a finding, just ask.

## Tell me what broke

I want to know where it fails. Open an issue on this repo and pick a form:
- **Something went wrong:** setup, a crash, a fix that didn't save.
- **It missed something or got it wrong:** a missed problem, a false alarm, a bad fix or a wrong label. These help most.
- **Support my builder:** the next site builder you need guides for.

Please leave out passwords, keys, private URLs and anyone's personal details.

## License

Free to use, change and share. Code is MIT (`LICENSE`). Writing is CC BY 4.0 (`LICENSE-CONTENT.md`): reuse it, just credit me. The W3C files keep their own licenses (`NOTICE.md`). Built on WCAG 2.2 and the ARIA Authoring Practices Guide. Not affiliated with or endorsed by W3C.

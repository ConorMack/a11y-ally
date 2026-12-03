#!/usr/bin/env node
// Try a CSS fix on the live page before anyone ships it.
// Loads the page in each theme state (light, dark, and after pressing a theme
// toggle if you name one), runs axe once as it is and once with your CSS added,
// and prints what changed: failures fixed, failures created, and the colour of
// the elements you aimed at. Nothing is changed on the site: the CSS lives only
// in this headless browser.
//
// Use it when a fix can't be made through the builder's own tools, such as a
// Framer blockquote style's text colour, and the plan is a small CSS override in
// the site's custom code. A fix that passes in light mode can fail in dark mode:
// this is how you find out before publishing.
//
// Results are `tool-verified` for the page as loaded with the CSS injected.
// The real site still needs a re-scan after the change is published.
//
// Usage: node css-check.mjs <url> (--css "<css>" | --css-file FILE) [--target SELECTOR] [--toggle SELECTOR] [--rules a,b] [--out FILE] [--wait MS]

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const USAGE = `Usage: node css-check.mjs <url> (--css "<css>" | --css-file FILE) [--target SELECTOR] [--toggle SELECTOR] [--rules a,b] [--out FILE] [--wait MS]
  --target   elements the fix is for; their computed colour is printed (default: none)
  --toggle   a theme toggle to press for a third state, e.g. '[aria-label="Light/Dark Toggle"]'
  --rules    axe rules to run (default: color-contrast)
  Exit code: 0 if the CSS creates no new failures and fixes at least one, 4 if it creates any, 5 if it fixes none.`;
const args = process.argv.slice(2);
const opts = { css: null, target: null, toggle: null, rules: ["color-contrast"], out: null, wait: 1500 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--help" || a === "-h") { console.log(USAGE); process.exit(0); }
  else if (a === "--css") opts.css = args[++i];
  else if (a === "--css-file") opts.css = readFileSync(args[++i], "utf8");
  else if (a === "--target") opts.target = args[++i];
  else if (a === "--toggle") opts.toggle = args[++i];
  else if (a === "--rules") opts.rules = args[++i].split(",").map((s) => s.trim()).filter(Boolean);
  else if (a === "--out") opts.out = args[++i];
  else if (a === "--wait") opts.wait = Number(args[++i]);
  else if (a.startsWith("--")) { console.error(`Unknown option: ${a}`); process.exit(1); }
  else opts.url = a;
}
if (!opts.url || !opts.css) { console.log(USAGE); process.exit(1); }

let chromium, AxeBuilder;
try { ({ chromium } = await import("playwright")); ({ default: AxeBuilder } = await import("@axe-core/playwright")); }
catch { console.error(`SCAN_SETUP_NEEDED: run once: cd "${here}" && npm run setup`); process.exit(2); }

let browser;
try { browser = await chromium.launch(); } catch (e) {
  console.error("SCAN_SETUP_NEEDED: Playwright can't start its browser. The installed packages and the downloaded browser may not match.");
  console.error(`Run once:  cd "${here}" && npm run setup`);
  console.error(String(e.message || e).split("\n")[0]);
  process.exit(2);
}

const states = [["light", "light", false], ["dark", "dark", false]];
if (opts.toggle) states.push(["toggled", "light", true]);

async function run(scheme, press, css) {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(opts.url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => page.goto(opts.url, { waitUntil: "load" }));
  await page.waitForTimeout(opts.wait);
  if (press) { await page.click(opts.toggle, { timeout: 5000 }); await page.waitForTimeout(800); }
  if (css) { await page.addStyleTag({ content: css }); await page.waitForTimeout(300); }
  const r = await new AxeBuilder({ page }).withRules(opts.rules).analyze();
  const fails = r.violations.flatMap((v) => v.nodes.map((n) => ({ rule: v.id, target: n.target.join(" "), summary: (n.any?.[0]?.message || "").slice(0, 160) })));
  const colours = opts.target ? await page.$$eval(opts.target, (els) => [...new Set(els.map((e) => getComputedStyle(e).color))]).catch(() => []) : [];
  await ctx.close();
  return { fails, colours };
}

const rows = [];
let created = 0, fixed = 0;
for (const [name, scheme, press] of states) {
  let before, after;
  try { before = await run(scheme, press, ""); after = await run(scheme, press, opts.css); }
  catch (e) { rows.push({ state: name, error: String(e.message || e).split("\n")[0] }); console.log(`${name.padEnd(8)} not-checked: ${rows.at(-1).error}`); continue; }
  const key = (f) => f.rule + "|" + f.target;
  const b = new Set(before.fails.map(key)), a = new Set(after.fails.map(key));
  const nowFixed = before.fails.filter((f) => !a.has(key(f))), nowBroken = after.fails.filter((f) => !b.has(key(f)));
  fixed += nowFixed.length; created += nowBroken.length;
  rows.push({ state: name, before: before.fails.length, after: after.fails.length, fixed: nowFixed, created: nowBroken, colourBefore: before.colours, colourAfter: after.colours });
  console.log(`${name.padEnd(8)} failures ${String(before.fails.length).padStart(2)} -> ${String(after.fails.length).padStart(2)}  fixed ${nowFixed.length}, created ${nowBroken.length}${opts.target ? `  target colour ${before.colours.join(" / ") || "?"} -> ${after.colours.join(" / ") || "?"}` : ""}`);
  for (const f of nowBroken) console.log(`         NEW: ${f.rule} ${f.target} ${f.summary}`);
}
await browser.close();

const verdict = created ? "creates new failures: don't ship it as is" : fixed ? "fixes failures and creates none" : "fixes nothing the scan can see";
console.log(`Verdict: ${verdict}. Injected in a headless browser only; re-scan the real site after publishing.`);
if (opts.out) { mkdirSync(dirname(resolve(opts.out)), { recursive: true }); writeFileSync(resolve(opts.out), JSON.stringify({ url: opts.url, css: opts.css, rules: opts.rules, states: rows, verdict, label: "tool-verified" }, null, 2)); console.log(`-> ${resolve(opts.out)}`); }
process.exit(created ? 4 : fixed ? 0 : 5);

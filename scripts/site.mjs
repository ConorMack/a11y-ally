#!/usr/bin/env node
// Several pages at once. Follows same-site links from the start page (breadth
// first, up to N pages including the start page), then runs scan.mjs and
// explore.mjs on each, and motion.mjs with --motion. Prints one row per page
// and writes <out>/site.json. Each page keeps its own evidence labels.
//
// Usage: node site.mjs <url> [--pages N] [--out DIR] [--mobile] [--wait MS] [--auto-open [N]] [--motion]

import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const USAGE = "Usage: node site.mjs <url> [--pages N] [--out DIR] [--mobile] [--wait MS] [--auto-open [N]] [--motion] [--themes]\n  Defaults: --pages 5, --out app/site (site.json, or site-mobile.json with --mobile), each script's own --wait.";
const args = process.argv.slice(2);
const opts = { pages: 5, out: "app/site", mobile: false, wait: null, autoOpen: null, motion: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--help" || a === "-h") { console.log(USAGE); process.exit(0); }
  else if (a === "--pages") opts.pages = Number(args[++i]);
  else if (a === "--out") opts.out = args[++i];
  else if (a === "--mobile") opts.mobile = true;
  else if (a === "--wait") opts.wait = args[++i];
  else if (a === "--auto-open") opts.autoOpen = /^\d+$/.test(args[i + 1] || "") ? args[++i] : "8";
  else if (a === "--motion") opts.motion = true;
  else if (a === "--themes") opts.themes = true;
  else if (a.startsWith("--")) { console.error(`Unknown option: ${a}`); process.exit(1); }
  else opts.url = a;
}
if (!opts.url || !(opts.pages >= 1)) { console.log(USAGE); process.exit(1); }

let chromium;
try { ({ chromium } = await import("playwright")); }
catch { console.error(`SCAN_SETUP_NEEDED: run once: cd "${here}" && npm run setup`); process.exit(2); }

// Same site: same origin for http(s); same folder for file:// (local fixtures and builds).
const start = new URL(opts.url);
const sameSite = (u) => u.protocol === "file:" ? start.protocol === "file:" && dirname(u.pathname) === dirname(start.pathname) : u.origin === start.origin;
const skipExt = /\.(pdf|zip|png|jpe?g|gif|svg|webp|mp4|mov|mp3|wav|docx?|xlsx?|pptx?|csv|json|xml|txt)$/i;
const norm = (u) => { u.hash = ""; return u.href; };

// 1. Find pages.
let browser;
try { browser = await chromium.launch(); } catch (e) {
  console.error("SCAN_SETUP_NEEDED: Playwright can't start its browser. The installed packages and the downloaded browser may not match.");
  console.error(`Run once:  cd "${here}" && npm run setup`);
  console.error(String(e.message || e).split("\n")[0]);
  process.exit(2);
}
const page = await browser.newPage();
const found = [norm(new URL(opts.url))]; const skipped = { external: 0, notAPage: 0 };
for (let qi = 0; qi < found.length && found.length < opts.pages; qi++) {
  let hrefs = [];
  try { await page.goto(found[qi], { waitUntil: "load", timeout: 30000 }); await page.waitForTimeout(800);
    hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.href)); }
  catch { continue; }
  for (const h of hrefs) {
    let u; try { u = new URL(h); } catch { continue; }
    if (!/^(https?|file):$/.test(u.protocol) || !sameSite(u)) { skipped.external++; continue; }
    if (skipExt.test(u.pathname)) { skipped.notAPage++; continue; }
    const k = norm(u);
    if (!found.includes(k) && found.length < opts.pages) found.push(k);
  }
}
await browser.close();
console.log(`Pages (${found.length} of up to ${opts.pages}; skipped ${skipped.external} external or non-web links, ${skipped.notAPage} file links):`);
found.forEach((u, i) => console.log(`  ${i + 1}. ${u}`));

// 2. Run the checks on each page.
const outDir = resolve(opts.out); mkdirSync(outDir, { recursive: true });
const common = [...(opts.mobile ? ["--mobile"] : []), ...(opts.wait ? ["--wait", opts.wait] : [])];
function run(script, url, extra) {
  try {
    const out = execFileSync(process.execPath, [join(here, script), url, "--out", outDir, ...common, ...extra], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 180000 });
    const m = [...out.matchAll(/-> (.+\.json)\s*$/gm)].pop();
    return m ? JSON.parse(readFileSync(m[1], "utf8")) : { error: "no report written" };
  } catch (e) {
    const out = String(e.stdout || "");
    const m = [...out.matchAll(/-> (.+\.json)\s*$/gm)].pop();
    if (m) { try { return JSON.parse(readFileSync(m[1], "utf8")); } catch {} }
    return { error: String(e.stderr || e.message || e).split("\n").find(Boolean) || "failed" };
  }
}
const rows = [];
for (const [i, url] of found.entries()) {
  process.stdout.write(`Checking ${i + 1}/${found.length} ${url} ... `);
  const scan = run("scan.mjs", url, []);
  const ex = run("explore.mjs", url, opts.autoOpen ? ["--auto-open", opts.autoOpen] : []);
  const mo = opts.motion ? run("motion.mjs", url, []) : null;
  // --themes (A11Y-01): re-scan with the browser in dark mode, and again after clicking a theme switch
  // if explore.mjs found one. Each lands beside the main scan with its own suffix (-dark, -after-clicks).
  const contrastNodes = (j) => j && !j.error ? (j.violations || []).filter((v) => v.id === "color-contrast").reduce((n, v) => n + v.nodes.length, 0) : null;
  let themes;
  if (opts.themes) {
    const dark = run("scan.mjs", url, ["--dark"]);
    const sw = ex.keyboard?.themeToggle;
    const toggled = sw ? run("scan.mjs", url, ["--click", sw.clickSel]) : null;
    themes = { dark: dark.error ? { error: dark.error } : { contrast: contrastNodes(dark) },
      toggle: !sw ? null : toggled.error ? { error: toggled.error, clickSel: sw.clickSel } : { contrast: contrastNodes(toggled), clickSel: sw.clickSel, clicked: (toggled.clicks || []).every((c) => c.ok) } };
  }
  const k = ex.keyboard;
  const ao = ex.autoOpen?.states?.filter((s) => s.result === "opened") || [];
  const row = {
    url, httpStatus: scan.httpStatus ?? ex.httpStatus ?? null,
    error: scan.error || ex.error || null,
    scan: scan.error ? { error: scan.error } : { label: "tool-verified", violationRules: scan.counts?.violations, violationElements: scan.counts?.violationNodes, rules: (scan.violations || []).map((v) => v.id), needsReview: scan.counts?.incomplete, contrastShots: scan.contrastShots?.length || 0, file: scan.screenshot?.replace(/\.png$/, ".json") },
    keyboard: !k ? { error: ex.error } : { label: "tool-simulated", stops: k.totalStops, noVisibleFocus: k.noVisibleFocus.length, notReached: k.notReached.length, fakeClickable: k.fakeClickable.length, toggleNoState: (k.toggleNoState || []).length, unnamed: k.unnamed.length, trap: !!k.trap,
      autoOpen: ex.autoOpen ? { tried: ex.autoOpen.states.length, candidates: ex.autoOpen.pointerOnlyCandidates || 0, mouseOnly: ao.filter((s) => !s.opensWithEnter).length, problems: ao.reduce((n, s) => n + s.keyboard.notReached.length + s.keyboard.noVisibleFocus.length + s.keyboard.unnamed.length + (s.keyboard.trap ? 1 : 0) + (s.newAxeViolations?.length || 0) + (s.escapeCloses === false ? 1 : 0), 0) } : undefined },
    themes, contrast: contrastNodes(scan),
    motion: !mo ? undefined : mo.error ? { error: mo.error } : { keepsMoving: mo.motion.stillMovingWithReduce.filter((a) => a.stillGoing6sLater).length, playsOnLoad: mo.motion.stillMovingWithReduce.filter((a) => !a.stillGoing6sLater).length, videoNoCaptions: mo.media.noCaptionsTrack.length, autoplayWithSound: mo.media.autoplaysWithSound.length, embeddedPlayers: mo.media.embeddedPlayers.length },
  };
  rows.push(row);
  console.log(row.error ? `NOT CHECKED (${row.error})` : "done");
}
// R10: desktop and mobile can share one folder, so each writes its own file.
writeFileSync(join(outDir, opts.mobile ? "site-mobile.json" : "site.json"), JSON.stringify({ start: opts.url, scannedAt: new Date().toISOString(), viewport: opts.mobile ? "iPhone 13" : "1280x800", pagesAskedFor: opts.pages, skipped, pages: rows }, null, 2));

// 3. One row per page.
const head = ["#", "Page", "axe rules (elements)", "Undecided contrast", "Tab stops", "No focus", "Unreached", "Fake clickable", "Toggle no state", "Trap"];
if (opts.autoOpen) head.push("Auto-open issues");
if (opts.motion) head.push("Keeps moving (plays on load)", "Video no captions", "Autoplay sound");
if (opts.themes) head.push("Contrast fails: default · dark mode · theme switch");
console.log("\n| " + head.join(" | ") + " |\n|" + head.map(() => "---").join("|") + "|");
for (const [i, r] of rows.entries()) {
  const path = (() => { try { const u = new URL(r.url); return u.protocol === "file:" ? u.pathname.split("/").pop() : u.pathname + u.search; } catch { return r.url; } })();
  if (r.error) { console.log(`| ${i + 1} | ${path} | NOT CHECKED: ${r.error} |`); continue; }
  const s = r.scan, k = r.keyboard;
  const cells = [i + 1, path, s.error ? "error" : `${s.violationRules} (${s.violationElements})${s.rules.length ? " " + s.rules.join(", ") : ""}`, s.contrastShots ?? "", k.stops ?? "error", k.noVisibleFocus ?? "", k.notReached ?? "", k.fakeClickable ?? "", k.toggleNoState ?? "", k.trap ? "YES" : "no"];
  if (opts.autoOpen) cells.push(k.autoOpen ? `${k.autoOpen.problems} (${k.autoOpen.tried} opened${!k.autoOpen.tried ? (k.autoOpen.candidates ? `; ${k.autoOpen.candidates} pointer-only to try with --click` : "; none on page") : ""})` : "");
  if (opts.motion) cells.push(r.motion ? (r.motion.error ? "error" : `${r.motion.keepsMoving} (${r.motion.playsOnLoad})`) : "error", r.motion?.videoNoCaptions ?? "", r.motion?.autoplayWithSound ?? "");
  if (opts.themes) cells.push(`${r.contrast ?? "?"} · ${r.themes?.dark?.error ? "error" : r.themes?.dark?.contrast ?? "?"} · ${!r.themes?.toggle ? "none found" : r.themes.toggle.error ? "error" : r.themes.toggle.contrast + (r.themes.toggle.clicked ? "" : " (click failed)")}`);
  console.log("| " + cells.join(" | ") + " |");
}
if (!opts.mobile) console.log("\nThis was desktop only. Run again with --mobile: motion, layout and hidden menus often differ on phones.");
console.log(`\naxe = tool-verified; keyboard = tool-simulated. Each page's full reports are in ${outDir}. -> ${join(outDir, opts.mobile ? "site-mobile.json" : "site.json")}`);

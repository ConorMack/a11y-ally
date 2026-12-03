#!/usr/bin/env node
// Compares two explore.mjs reports (.explore.json) of the same page: before and after fixes.
// Prints a Markdown summary and writes <after>.compare.json next to the after file.
//
// Usage: node compare-explore.mjs <before.explore.json> <after.explore.json>
//
// Everything here is tool-simulated: a real browser with simulated keys.
// "Fixed" means this check no longer finds that problem. It does not mean the
// page works for keyboard or screen-reader users. A person still has to check.

import { readFileSync, writeFileSync } from "node:fs";

const [beforePath, afterPath] = process.argv.slice(2);
if (!beforePath || !afterPath || beforePath.startsWith("-")) {
  console.log("Usage: node compare-explore.mjs <before.explore.json> <after.explore.json>");
  process.exit(1);
}
const load = (p) => JSON.parse(readFileSync(p, "utf8"));
const before = load(beforePath), after = load(afterPath);
for (const [name, r] of [["before", before], ["after", after]]) {
  if (!r.keyboard) { console.log(`The ${name} run has no keyboard results (${r.error || "not an explore.mjs report"}). Nothing to compare.`); process.exit(3); }
}

// The checks to compare. Each item is keyed by selector + name, since the
// a11y ids explore.mjs adds are not stable between runs.
const checks = [
  ["noVisibleFocus", "No visible focus change", (x) => x.name],
  ["offScreen", "Off screen when focused", (x) => x.name],
  ["unnamed", "Tab stop with no name", (x) => x.name],
  ["notReached", "Control Tab never reached", (x) => x.text],
  ["fakeClickable", "Looks clickable but can't be reached", (x) => x.text],
  ["toggleNoState", "Toggle with no state", (x) => x.text],
];
function index(list, nameOf) {
  const m = new Map();
  for (const x of list || []) m.set(`${x.sel}|${nameOf(x) || ""}`, { sel: x.sel, name: nameOf(x) || "" });
  return m;
}
const result = {};
for (const [key, title, nameOf] of checks) {
  const a = index(before.keyboard[key], nameOf), b = index(after.keyboard[key], nameOf);
  let fixed = [...a.keys()].filter((k) => !b.has(k)).map((k) => a.get(k));
  const still = [...a.keys()].filter((k) => b.has(k)).map((k) => b.get(k));
  let added = [...b.keys()].filter((k) => !a.has(k)).map((k) => b.get(k));
  // Same name, new selector (for example a class renamed): still the same problem.
  const moved = [];
  fixed = fixed.filter((f) => {
    if (!f.name) return true;
    const i = added.findIndex((n) => n.name === f.name);
    if (i < 0) return true;
    moved.push({ ...added[i], was: f.sel }); added.splice(i, 1); return false;
  });
  result[key] = { title, fixed, still: [...still, ...moved], added };
}
const tb = before.keyboard.trap, ta = after.keyboard.trap;
result.trap = {
  title: "Focus trap",
  fixed: tb && !ta ? [{ sel: tb.at, name: tb.name || "" }] : [],
  still: tb && ta ? [{ sel: ta.at, name: ta.name || "" }] : [],
  added: !tb && ta ? [{ sel: ta.at, name: ta.name || "" }] : [],
};

const warnings = [];
if (before.url !== after.url) warnings.push(`Different URLs: ${before.url} vs ${after.url}.`);
if (before.viewport !== after.viewport) warnings.push(`Different viewports: ${before.viewport} vs ${after.viewport}.`);
for (const [n, r] of [["before", before], ["after", after]]) if (r.keyboard.hitMaxTabs) warnings.push(`The ${n} run stopped at --max-tabs, so later controls were not checked.`);
if (!!before.modal !== !!after.modal) warnings.push("One run had a modal dialog open and the other didn't, so they show different states.");
if (tb && !ta) warnings.push("The before run stopped at a focus trap, so controls after it were never checked then. Some \"new\" items may be old problems that are only visible now.");

const count = (k) => Object.values(result).reduce((s, r) => s + r[k].length, 0);
const out = [];
out.push("## Keyboard re-check: before vs after (tool-simulated)", "");
out.push(`- Page: ${after.url} (${after.viewport})`);
out.push(`- Tab stops: ${before.keyboard.totalStops} before, ${after.keyboard.totalStops} after`);
for (const w of warnings) out.push(`- Note: ${w}`);
out.push("", `**Fixed:** ${count("fixed")} · **Still found:** ${count("still")} · **New:** ${count("added")}`, "");
const rows = (k) => Object.values(result).flatMap((r) => r[k].map((x) => `| ${r.title} | \`${x.sel}\`${x.was ? ` ← was \`${x.was}\`` : ""} | ${x.name} |`));
for (const [title, k] of [["New since the fix (check these first)", "added"], ["Still found", "still"], ["Fixed (this check no longer finds these)", "fixed"]]) {
  const r = rows(k); if (!r.length) continue;
  out.push(`### ${title}`, "", "| Check | Element | Name |", "|---|---|---|", ...r, "");
}
out.push("This is a simulated keyboard pass. It can't tell whether focus order makes sense, whether names are clear, or how a real screen reader behaves. Those still need a person.");
console.log(out.join("\n"));
writeFileSync(afterPath.replace(/\.explore\.json$|\.json$/, "") + ".explore-compare.json",
  JSON.stringify({ label: "tool-simulated", before: beforePath, after: afterPath, warnings, stops: { before: before.keyboard.totalStops, after: after.keyboard.totalStops }, ...result }, null, 2));

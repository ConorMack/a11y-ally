#!/usr/bin/env node
// Compares two scan.mjs JSON reports of the same page: before and after fixes.
// Prints a Markdown summary and writes <after>.compare.json next to the after file.
//
// Usage: node compare.mjs <before.json> <after.json>
//
// "Fixed" means axe no longer reports that rule on that element. It does not
// mean the page is accessible: most problems are never visible to axe.

import { readFileSync, writeFileSync } from "node:fs";

const [beforePath, afterPath] = process.argv.slice(2);
if (!beforePath || !afterPath || beforePath.startsWith("-")) {
  console.log("Usage: node compare.mjs <before.json> <after.json>");
  process.exit(1);
}
const load = (p) => JSON.parse(readFileSync(p, "utf8"));
const before = load(beforePath), after = load(afterPath);

for (const [name, r] of [["before", before], ["after", after]]) {
  if (r.error) { console.log(`The ${name} scan has no results (${r.error}). Nothing to compare.`); process.exit(3); }
}

// One key per rule + element. Selector changes (a div becoming a button)
// can show up as one "fixed" plus one "new" for the same spot.
function index(list) {
  const m = new Map();
  for (const rule of list || []) for (const n of rule.nodes || []) {
    m.set(`${rule.id}|${(n.target || []).join(" ")}`, { rule: rule.id, impact: rule.impact, help: rule.help, target: (n.target || []).join(" "),
      text: (n.html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(), summary: n.summary || "" });
  }
  return m;
}
const diff = (a, b) => ({
  fixed: [...a.keys()].filter((k) => !b.has(k)).map((k) => a.get(k)),
  still: [...a.keys()].filter((k) => b.has(k)).map((k) => b.get(k)),
  added: [...b.keys()].filter((k) => !a.has(k)).map((k) => b.get(k)),
});
// Pair a "fixed" and a "new" entry that are really one element whose selector changed
// (same rule, same visible text, same axe detail). Those count as still failing.
function pairMoved(d) {
  const moved = [], added = [...d.added];
  d.fixed = d.fixed.filter((f) => {
    if (!f.text) return true;
    const i = added.findIndex((n) => n.rule === f.rule && n.text === f.text && n.summary === f.summary);
    if (i < 0) return true;
    moved.push({ ...added[i], was: f.target }); added.splice(i, 1); return false;
  });
  d.added = added; d.moved = moved; return d;
}
const v = pairMoved(diff(index(before.violations), index(after.violations)));
const inc = diff(index(before.incomplete), index(after.incomplete));

const warnings = [];
if (before.url !== after.url) warnings.push(`Different URLs: ${before.url} vs ${after.url}.`);
if (before.viewport !== after.viewport) warnings.push(`Different viewports: ${before.viewport} vs ${after.viewport}.`);
if (JSON.stringify(before.clicks || []) !== JSON.stringify(after.clicks || [])) warnings.push("Different --click steps, so the scans may show different states.");
const truncated = [...(before.violations || []), ...(after.violations || [])].some((r) => r.nodeCount > (r.nodes || []).length);
if (truncated) warnings.push("Some rules hit more than 200 elements; only the first 200 per rule are compared. Rule totals below are exact.");

// Rule-level totals (exact, not limited to 15 nodes).
const totals = {};
for (const [side, r] of [["before", before], ["after", after]]) for (const rule of r.violations || []) {
  (totals[rule.id] ||= { before: 0, after: 0, impact: rule.impact })[side] = rule.nodeCount;
}

const line = (x) => `| ${x.rule} | ${x.impact || ""} | \`${x.target}\` |`;
const out = [];
out.push(`## Re-scan: before vs after`, "");
out.push(`- Page: ${after.url} (${after.viewport})`);
out.push(`- Before: ${before.scannedAt}, ${before.counts.violations} rules on ${before.counts.violationNodes} elements`);
out.push(`- After: ${after.scannedAt}, ${after.counts.violations} rules on ${after.counts.violationNodes} elements`);
for (const w of warnings) out.push(`- Note: ${w}`);
out.push("");
out.push(`**Fixed:** ${v.fixed.length} · **Still failing:** ${v.still.length + v.moved.length} · **New:** ${v.added.length}`, "");
if (v.moved.length) out.push(`${v.moved.length} of the still-failing elements changed selector (for example a div that became a button). They are matched by their text and axe's details.`, "");
const movedRows = v.moved.map((x) => ({ ...x, target: `${x.target}\` ← was \`${x.was}` }));
for (const [title, rows] of [["New since the fix (check these first)", v.added], ["Still failing", [...v.still, ...movedRows]], ["Fixed (axe no longer reports these)", v.fixed]]) {
  if (!rows.length) continue;
  out.push(`### ${title}`, "", "| Rule | Impact | Element |", "|---|---|---|", ...rows.map(line), "");
}
out.push("### Rule totals", "", "| Rule | Before | After |", "|---|---|---|",
  ...Object.entries(totals).map(([id, t]) => `| ${id} | ${t.before} | ${t.after} |`), "");
if (inc.fixed.length || inc.added.length) {
  out.push(`### Needs review (axe "incomplete")`, "", `${inc.fixed.length} no longer listed, ${inc.added.length} newly listed, ${inc.still.length} unchanged. These are needs-human-test either way.`, "");
}
out.push("A scan can only confirm what axe can see. Keyboard, screen-reader, zoom and wording checks still need a person.");
const md = out.join("\n");
console.log(md);
writeFileSync(afterPath.replace(/\.json$/, "") + ".compare.json", JSON.stringify({ before: beforePath, after: afterPath, warnings, violations: v, incomplete: inc, totals }, null, 2));

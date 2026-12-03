#!/usr/bin/env node
// Checks that the issue pages, SKILL.md, references/index.md, TICKETS.md and report.mjs agree.
// Usage: node scripts/check-issues.mjs   (exit 1 on any problem)
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const problems = [];
const say = (m) => problems.push(m);

const skill = read("SKILL.md"), index = read("references/index.md"), report = read("scripts/report.mjs");
let tickets = ""; try { tickets = read("TICKETS.md"); } catch {}

// Finding kinds report.mjs can produce (axe kinds are "axe:<rule id>").
const reportKinds = new Set([...report.matchAll(/kind: "([a-z0-9-]+)"/g)].map((m) => m[1]));
let axeRules = null;
try { const axe = createRequire(join(root, "scripts/package.json"))("axe-core"); axeRules = new Set(axe.getRules().map((r) => r.ruleId)); } catch {}

// Rows of SKILL.md's issue-page table: page file -> backticked ids in the row.
const skillRows = new Map();
for (const line of skill.split("\n")) {
  const m = line.match(/\|\s*`([a-z-]+\.md)`\s*\|\s*$/);
  if (m) skillRows.set(m[1], [...line.matchAll(/`([a-z-]+)`/g)].map((x) => x[1]));
}

const files = readdirSync(join(root, "references/issues")).filter((f) => f.endsWith(".md"));
for (const f of files) {
  const src = read(`references/issues/${f}`);
  const fm = src.match(/^---\n([\s\S]*?)\n---/)?.[1];
  if (!fm) { say(`${f}: no frontmatter`); continue; }
  let matches = [];
  try { matches = JSON.parse(fm.match(/^matches:\s*(.+)$/m)?.[1] ?? "null"); } catch {}
  if (!Array.isArray(matches) || !matches.length) say(`${f}: missing or empty "matches"`);
  for (const k of matches || []) {
    if (k.startsWith("axe:")) { if (axeRules && !axeRules.has(k.slice(4))) say(`${f}: axe rule "${k.slice(4)}" is not in the bundled axe-core`); }
    else if (!reportKinds.has(k)) say(`${f}: kind "${k}" is never produced by report.mjs`);
  }
  for (const sec of ["## Who it affects", "## What it's like", "## The rule", "## How to fix", "## How to check", "## Sources"])
    if (!src.includes(sec)) say(`${f}: missing section "${sec}"`);
  if (!skillRows.has(f)) say(`${f}: no row in SKILL.md's issue-page table`);
  else for (const k of (matches || []).filter((k) => k.startsWith("axe:")).map((k) => k.slice(4)))
    if (!skillRows.get(f).includes(k)) say(`${f}: axe rule "${k}" is in matches but not in its SKILL.md row`);
  if (!index.includes(`references/issues/${f}`)) say(`${f}: not listed in references/index.md`);
  if (tickets && !tickets.includes(`\`${f}\``)) say(`${f}: no ticket in TICKETS.md`);
}
for (const f of skillRows.keys()) if (!files.includes(f)) say(`SKILL.md lists ${f}, which doesn't exist`);

if (problems.length) { console.log(`${problems.length} problem(s):\n- ` + problems.join("\n- ")); process.exit(1); }
console.log(`OK: ${files.length} issue pages agree with SKILL.md, index.md${tickets ? ", TICKETS.md" : ""} and report.mjs.`);

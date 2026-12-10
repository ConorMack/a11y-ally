#!/usr/bin/env node
// Builds one self-contained HTML report from scan.mjs, explore.mjs, motion.mjs
// and site.mjs output. Findings are grouped by page. Each one shows its evidence
// (a close-up or the element's markup), severity, evidence label and criterion,
// and the page has a filter by label and severity. Images are embedded, so the
// file works on its own.
//
// Usage: node report.mjs <dir or .json> [...] [--out report.html] [--notes notes.json] [--title TEXT]
//
// notes.json (optional) carries the reviewer's own calls, which no tool can make:
// { "title": "...", "top": ["first thing to fix", ...],
//   "judgments": { "<target or close-up file name>": { "verdict": "hard to read" | "readable" | "borderline", "note": "..." } },
//   (judgments: use the close-up's file name; a selector key applies to every viewport's close-up of that element)
//   "findings": [ { "page": "<url or path, or (site-wide)>", "viewports": ["desktop", "mobile"], "title": "...", "severity": "high|medium|low|unknown",
//                   "label": "inferred|needs-human-test|...", "criterion": "4.1.2", "detail": "...", "before": "<markup>", "after": "<markup>" } ],
//   "needsHuman": ["..."] }

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const USAGE = "Usage: node report.mjs <dir or .json> [...] [--out report.html] [--notes notes.json] [--title TEXT] [--findings FILE]\n  --findings FILE also writes the findings as plain JSON (no images), for the field corpus.\n  Defaults: --out report.html beside the first input; title from notes.json or the site's host. Reads only the top level of each folder.";
const args = process.argv.slice(2);
const opts = { inputs: [], out: null, notes: null, title: null, findings: null };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--help" || a === "-h") { console.log(USAGE); process.exit(0); }
  else if (a === "--out") opts.out = args[++i];
  else if (a === "--notes") opts.notes = args[++i];
  else if (a === "--title") opts.title = args[++i];
  else if (a === "--findings") opts.findings = args[++i];
  else if (a.startsWith("--")) { console.error(`Unknown option: ${a}`); process.exit(1); }
  else opts.inputs.push(a);
}
if (!opts.inputs.length) { console.log(USAGE); process.exit(1); }

// ---------- read inputs ----------
const files = []; // { path, root }: root is the input it came from, in the order given
for (const [rootIdx, p] of opts.inputs.entries()) {
  const abs = resolve(p);
  if (!existsSync(abs)) { console.warn(`Skipped (not found): ${p}`); continue; }
  if (statSync(abs).isDirectory()) for (const f of readdirSync(abs)) { if (f.endsWith(".json")) files.push({ path: join(abs, f), root: rootIdx }); }
  else files.push({ path: abs, root: rootIdx });
}
const notes = opts.notes ? JSON.parse(readFileSync(opts.notes, "utf8")) : {};
const pages = new Map(); // url -> { url, views: { "<viewport>" or "<viewport>§<state>": { scan, explore, motion } } }
let siteInfo = null;
const view = (url, key) => {
  if (!pages.has(url)) pages.set(url, { url, views: {} });
  const p = pages.get(url); return (p.views[key] ||= {});
};
// Each result belongs to a state of a page. The main state for a URL + viewport is the first input
// (in the order given) with no clicks. Clicked states and later inputs (re-checks: another theme,
// a longer --wait) get their own state, so they never overwrite the main run.
const entries = [];
for (const { path: f, root } of files) {
  let j; try { j = JSON.parse(readFileSync(f, "utf8")); } catch { continue; }
  if (/\.(explore-)?compare\.json$/.test(f)) continue;
  if (/^site(-mobile)?\.json$/.test(basename(f)) && j.pages) { if (!siteInfo) siteInfo = j; for (const r of j.pages) if (r.error) entries.push({ url: r.url, vp: j.viewport, root, kind: "error", data: r.error }); continue; }
  if (!j.url) continue;
  const ok = (j.clicks || []).filter((c) => c.ok !== false).map((c) => c.selector);
  const click = ok.length ? `after clicking ${ok.join(", ")}` : /-after-clicks\.(explore|motion)?\.?json$|-after-clicks\.json$/.test(basename(f)) ? "after clicks" : null;
  const kind = f.endsWith(".explore.json") ? "explore" : f.endsWith(".motion.json") ? "motion" : ("violations" in j || "error" in j) ? "scan" : null;
  const scheme = j.colorScheme === "dark" ? "dark mode" : null;
  if (kind) entries.push({ url: j.url, vp: j.viewport || "1280x800", root, click, scheme, kind, data: j, dir: basename(dirname(f)) });
}
const mainRoot = new Map();
for (const e of entries) { const k = `${e.url}|${e.vp}`; if (!e.click && !e.scheme && (!mainRoot.has(k) || e.root < mainRoot.get(k))) mainRoot.set(k, e.root); }
for (const e of entries) {
  const recheck = mainRoot.has(`${e.url}|${e.vp}`) && e.root !== mainRoot.get(`${e.url}|${e.vp}`);
  const state = [e.scheme, e.click, recheck ? `re-check: ${e.dir || "input " + (e.root + 1)}` : null].filter(Boolean).join(", ");
  view(e.url, state ? `${e.vp}§${state}` : e.vp)[e.kind] = e.data;
}
if (!pages.size) { console.error("No scan, explore or motion reports found in the inputs."); process.exit(3); }

// ---------- build findings ----------
const vpBase = (v) => (v.split("§")[0] === "iPhone 13" ? "mobile" : "desktop");
const vpName = (v) => { const state = v.split("§")[1]; return state ? `${vpBase(v)} · ${state}` : vpBase(v); };
const sevOfImpact = (i) => ({ critical: "high", serious: "high", moderate: "medium", minor: "low" }[i] || "unknown");
const crit = (tags = []) => tags.map((t) => t.match(/^wcag(\d)(\d)(\d+)$/)).filter(Boolean).map((m) => `${m[1]}.${m[2]}.${m[3]}`).join(", ");
const findings = [];
// "contrast of 2.72 (foreground color: #999999, background color: #fafafa, ...). Expected contrast ratio of 4.5:1"
// ---------- color math (A11Y-01): closest color that passes on every background it sits on ----------
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const relLum = (h) => { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratioOf = (a, b) => { const [x, y] = [relLum(a), relLum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function toHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function fromHsl([h, s, l]) { if (!s) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p); }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
// Smallest lightness change (hue and saturation kept) that meets every {bg, need}. null if none does.
function closestPassing(fg, targets) {
  const [h, s, l] = toHsl(hexRgb(fg)); let best = null;
  for (const dir of [-1, 1]) for (let d = 0; d <= 1; d += 0.005) {
    const L = l + dir * d; if (L < 0 || L > 1) break;
    const c = rgbHex(fromHsl([h, s, L]));
    if (targets.every((t) => ratioOf(c, t.bg) >= t.need)) { if (!best || d < best.d) best = { d, color: c }; break; }
  }
  return best && { color: best.color, ratios: targets.map((t) => ({ bg: t.bg, ratio: Math.floor(ratioOf(best.color, t.bg) * 100) / 100, need: t.need })) };
}

function parseContrast(summary = "", html = "") {
  const m = summary.match(/contrast of ([\d.]+) \(foreground color: (#[0-9a-f]{6}), background color: (#[0-9a-f]{6})[\s\S]*?Expected contrast ratio of ([\d.]+):1/i);
  return m ? { ratio: +m[1], fg: m[2], bg: m[3], need: +m[4], sample: html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 70) || "Sample text" } : null;
}
function add(url, vp, f) {
  // Merge the same finding seen on desktop and mobile.
  // keyExtra keeps findings apart that share a selector but differ in substance (e.g. per-viewport contrast verdicts).
  const key = `${url}|${f.kind}|${f.sel || ""}|${f.title}|${f.keyExtra || ""}`;
  const same = findings.find((x) => x.key === key);
  if (same) { if (f.box) (same.boxes ||= {})[vpName(vp)] = f.box; if (!same.viewports.includes(vpName(vp))) same.viewports.push(vpName(vp)); if (!same.img && f.img) same.img = f.img; if (f.frames) same.frames = [...(same.frames || []), ...f.frames]; return; }
  findings.push({ key, url, viewports: [vpName(vp)], ...f, boxes: f.box ? { [vpName(vp)]: f.box } : {} });
}
// File name first: desktop and mobile close-ups of the same element share a selector but not a file.
const judgmentFor = (shot) => (shot.file && notes.judgments?.[basename(shot.file)]) || notes.judgments?.[shot.target];

// Names (A11Y-03): what a control is called now, and with a proposed name. Proposals are the owner's copy:
// the reviewer puts them in notes.json ("proposals": {"<selector>": "Open menu"}); without one the preview uses a placeholder.
// Form labels (A11Y-04): the field as announced now and with a proposed label (notes.json proposals,
// keyed by selector, #id or the field's name attribute). Label wording is the owner's copy.
const FIELD_RULES = { "label": "edit text", "select-name": "combo box" };
function fieldHear(f, nowName, spoken) {
  const given = proposalFor({ sel: f.sel, id: f.id, names: [f.nameAttr, nowName] });
  return { now: [nowName ? `${nowName}, ${spoken}` : spoken], nowNote: [nowName ? "name from the placeholder; some screen readers say only the field type" : "no label"],
    fix: [`${given || "[label you write]"}, ${spoken}`], fixNote: [given ? "proposed label" : "add a proposal in notes.json"] };
}
// Illustration: a placeholder-only field before and after typing. The hint disappears.
const typingFrames = (ph) => { const box = (txt, color, note) => `<figure><svg class="sim-svg" viewBox="0 0 220 44" role="img" aria-label="${esc(note)}"><rect x="1" y="1" width="218" height="42" rx="6" fill="#ffffff" stroke="#888888"/><text x="12" y="27" font-size="15" font-family="system-ui, sans-serif" fill="${color}">${esc(txt)}</text></svg><figcaption class="muted">${esc(note)}</figcaption></figure>`;
  return `<div class="sim"><p class="eyebrow">What happens when someone types</p><div class="hear-cols">${box(ph, "#767676", "Before typing: the placeholder is the only hint")}${box("conor@exampl|", "#111111", "After a few letters: the hint is gone")}</div>
  <p class="muted">An illustration. Anyone who looks away, or uses a magnifier, or has short-term memory loss, no longer knows what the field wanted.</p></div>`; };
// Page language (A11Y-05): one real sentence spoken with the declared language's voice, then the detected one.
const LANG_RULES = new Set(["html-has-lang", "html-lang-valid", "html-xml-lang-mismatch"]);
const langHear = (l, declared) => ({ now: [l.sample], nowNote: [declared ? `read with the "${declared}" voice` : "no language set: read with the browser's default voice"], nowLang: declared || "",
  fix: [l.sample], fixNote: [`read with the "${l.detected || "en"}" voice`], fixLang: l.detected || "en" });
// R8: find a proposal by selector, #id, crop file name, the control's name, or an aria-label selector that names it.
function proposalFor({ sel = "", id = null, crop = null, names = [] }) {
  const P = notes.proposals || {}; const idm = id || (sel.match(/#([\w-]+)/) || [])[1];
  for (const k of [sel, idm && "#" + idm, crop && basename(crop), ...names.filter(Boolean)]) if (k && P[k] !== undefined) return P[k];
  for (const [k, v] of Object.entries(P)) { const m = k.match(/aria-label="([^"]+)"/); if (m && names.some((n) => n && n.trim() === m[1].trim())) return v; }
  return undefined;
}
// Alt text (A11Y-02): the image as announced now and with a drafted alt. Drafts are the owner's writing:
// the reviewer writes them in notes.json proposals, keyed by selector, #id or the image's crop file name.
const ALT_RULES = new Set(["image-alt", "role-img-alt", "input-image-alt", "svg-img-alt"]);
function altHear(sel, crop, nowAlt) {
  const given = proposalFor({ sel, crop, names: [nowAlt] });
  return { now: [nowAlt ? `${nowAlt}, image` : "image"], nowNote: [nowAlt ? "as found" : "no alt: some screen readers read the file name instead"],
    fix: [given ? `${given}, image` : "[alt text you write], image"], fixNote: [given ? "draft; your call" : "add a draft in notes.json"] };
}
const NAME_RULES = { "link-name": "link", "button-name": "button", "aria-command-name": "button", "input-button-name": "button", "label-content-name-mismatch": "button" };
const roleWord = (r) => (r === "a" || r === "link" ? "link" : "button");
const attrOf = (html, a) => (html || "").match(new RegExp(`${a}="([^"]*)"`))?.[1] || "";
const textOf = (html) => (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
function nameHear(sel, role, nowName, suggested) {
  const given = proposalFor({ sel, names: [nowName] });
  const proposal = given || suggested || "";
  return { now: [nowName ? `${nowName}, ${role}` : role], nowNote: [nowName ? "as found" : "no name"],
    fix: [`${proposal || "[name you choose]"}, ${role}`], fixNote: [given ? "proposed name" : proposal ? "suggested; your call" : "add a proposal in notes.json"],
    voice: nowName ? `Voice control: people click it by saying its name, here "${nowName}".` : "Voice control: people click a control by saying its name. This one has nothing to say." };
}

// Contrast axe couldn't decide: say why in plain words, and only offer a sampled ratio when the close-up is one layer.
const OVERLAP = /bgOverlap|elmPartiallyObscur|overlap/i;
const REASON_WORDS = { bgOverlap: "Something sits on top of this text, so axe couldn't see the colour behind it. In Framer and Squarespace this is often an invisible link, button or animation layer.",
  elmPartiallyObscured: "Part of this text is covered by another element, so axe couldn't see the colour behind it.",
  elmPartiallyObscuring: "This text box spills over other elements, so axe couldn't tell which one is behind the words.",
  bgImage: "The text sits on an image, so there's no single background colour.", bgGradient: "The text sits on a gradient, so there's no single background colour." };
const CONTRAST_MANUAL = "Check it yourself (2 minutes): 1. In your site editor, note the text colour of this text. 2. With a colour picker (Digital Color Meter on a Mac, or the eyedropper in Chrome's DevTools), hover the background right next to the letters, not a photo or bar elsewhere in the box. 3. Put both colours into a contrast checker such as WebAIM's. It passes at 4.5:1, or 3:1 for large text (24px, or about 19px bold). If the background changes behind the words (a photo, a bar, a gradient), check the part behind the words that is closest in colour to the text.";
function contrastUndecidedDetail(c, j) {
  const why = REASON_WORDS[c.reason] || (OVERLAP.test(c.why || "") ? REASON_WORDS.bgOverlap : c.why ? `axe: ${c.why}` : "");
  const head = j ? `Judged from a screenshot: ${j.verdict}. ${j.note || ""} ` : c.file ? "Not judged yet. " : `${c.judgment} `;
  const s = c.sampled;
  const sample = !s?.text ? "" : s.layered || OVERLAP.test(c.reason || c.why || "")
    ? ` The close-up ${s.layered ? "holds more than one layer" : "may hold more than one layer"}, so a colour sample from it can't be trusted (it can pick up the covering layer, not the text). No ratio is given. Use the check below.`
    : ` Sampled from the close-up's pixels (approximate): ${s.lighter === "text" ? "light" : "dark"} text about ${s.text} on about ${s.background}, about ${s.ratio}:1. If the close-up doesn't look like these two colours, don't use this number.`;
  return head + why + sample;
}
for (const [url, p] of pages) for (const [vp, v] of Object.entries(p.views)) {
  if (v.error && !v.scan && !v.explore) { add(url, vp, { kind: "error", title: "Page not checked", severity: "unknown", label: "not-checked", detail: v.error }); continue; }
  const s = v.scan;
  if (s?.error) add(url, vp, { kind: "error", title: "Scan did not run", severity: "unknown", label: "not-checked", detail: s.error });
  if (s && !s.error) {
    for (const r of s.violations || []) for (const n of r.nodes) add(url, vp, {
      kind: "axe:" + r.id, sel: n.target.join(" "), title: r.help, severity: sevOfImpact(r.impact), label: "tool-verified", criterion: crit(r.tags) || "best practice",
      detail: (n.summary || "").replace(/^Fix (any|all) of the following:\s*/i, "").replace(/\s+/g, " ").trim(), img: n.shot, before: n.html, rule: r.id, box: n.box,
      contrast: r.id === "color-contrast" ? parseContrast(n.summary, n.html) : null,
      hear: FIELD_RULES[r.id] ? fieldHear({ sel: n.target.join(" "), id: (n.target.join(" ").match(/#([\w-]+)/) || [])[1] }, "", FIELD_RULES[r.id]) : LANG_RULES.has(r.id) && s.language?.sample ? langHear(s.language, null) : ALT_RULES.has(r.id) ? altHear(n.target.join(" "), null, null) : NAME_RULES[r.id] ? nameHear(n.target.join(" "), NAME_RULES[r.id], r.id === "label-content-name-mismatch" ? attrOf(n.html, "aria-label") : "", r.id === "label-content-name-mismatch" ? textOf(n.html) : "") : undefined,
      more: [r.tags.includes("experimental") ? "From an experimental axe rule: treat it as strong evidence, not settled." : "", r.nodeCount > r.nodes.length ? `axe found ${r.nodeCount} elements; ${r.nodes.length} shown.` : ""].filter(Boolean).join(" ") });
    for (const c of s.contrastShots || []) {
      const j = judgmentFor(c);
      const hard = j && /hard|fail|low|poor/i.test(j.verdict);
      add(url, vp, { kind: "contrast-undecided", sel: c.target, title: `Contrast axe couldn't decide: "${c.text || c.target}"`, keyExtra: (j ? `${j.verdict}|${j.note || ""}` : "unjudged") + "|" + (c.sampled?.background || ""),
        severity: j ? (hard ? "medium" : /border/i.test(j.verdict) ? "unknown" : "low") : "unknown",
        label: j ? (/border/i.test(j.verdict) ? "needs-human-test" : "inferred") : c.file ? "needs-human-test" : "not-checked", criterion: "1.4.3",
        detail: contrastUndecidedDetail(c, j),
        img: c.file, sampled: c.sampled && !c.sampled.layered && !OVERLAP.test(c.reason || c.why || "") ? c.sampled : null, manual: CONTRAST_MANUAL });
    }
    for (const fl of s.fields?.placeholderOnly || []) add(url, vp, { kind: "field-placeholder-only", sel: fl.sel, title: `Field labeled only by its placeholder: "${fl.placeholder}"`, severity: "medium", label: "inferred", criterion: "3.3.2",
      detail: "axe accepts a placeholder as the field's name, so this passes the scan. But the hint disappears as soon as someone types, it's often low contrast, and some screen readers don't read it. A visible label fixes all three.",
      before: fl.html, after: `<label for="${fl.id || "field-id"}">${fl.placeholder}</label>\n${fl.html.replace(/>$/, fl.id ? ">" : ' id="field-id">')}`, hear: fieldHear(fl, fl.placeholder, fl.spoken), typing: fl.placeholder });
    for (const fl of s.fields?.hiddenOnly || []) add(url, vp, { kind: "field-hidden-label", sel: fl.sel, title: `Field with no visible label: "${fl.name}"`, severity: "low", label: "inferred", criterion: "3.3.2",
      detail: `A screen reader hears "${fl.name}" (from ${fl.source}), but sighted users see no label. Fine for a search box with an obvious icon; otherwise show the label.`, before: fl.html });
    if (s.language?.mismatch) add(url, vp, { kind: "lang-mismatch", title: `Page says "${s.language.declared}" but reads as ${s.language.detected}`, severity: "medium", label: "inferred", criterion: "3.1.1",
      detail: `The page declares lang="${s.language.declared}", but its text reads as ${s.language.detected} (${s.language.words} common ${s.language.detected} words, ${Math.round(s.language.share * 100)}% of the common words found). A screen reader would read it with the wrong pronunciation rules. A word count, not a language model: check it.`,
      before: `<html lang="${s.language.declared}">`, after: `<html lang="${s.language.detected}">`, hear: langHear(s.language, s.language.declared) });
    const hd = s.headings;
    if (hd) {
      const o = hd.outline || [];
      // Proposed outline from notes.json "headings": {"<selector or #id>": "h2" | "p"}; "p" drops it from the outline.
      const plan = notes.headings || {};
      // Keyed by heading text first (Framer gives many headings the same class), then #id, then selector.
      const planFor = (h) => { const id = (h.sel.match(/#([\w-]+)/) || [])[1]; return plan[h.text] ?? (id ? plan["#" + id] : undefined) ?? plan[h.sel]; };
      const said = (h) => `heading level ${h.level}, ${h.text || "(empty)"}`;
      const proposed = o.map((h) => { const p = planFor(h); return p === "p" ? null : p ? { ...h, level: Number(p.slice(1)) || h.level } : h; }).filter(Boolean);
      const changed = o.some((h) => planFor(h));
      if (o.length) add(url, vp, { kind: "heading-outline", title: `Heading outline: ${o.length} heading${o.length === 1 ? "" : "s"}${hd.hiddenCount ? ` (+${hd.hiddenCount} hidden copies)` : ""}`, keyExtra: o.map((h) => h.level + h.text).join("|"),
        severity: "low", label: "inferred", criterion: "1.3.1, 2.4.6",
        detail: "What a screen reader user hears when they list the headings to skim the page. Read from the page in a real browser.", outline: { now: o, proposed: changed ? proposed : null },
        hear: { now: o.slice(0, 25).map(said), nowNote: [], fix: changed ? proposed.slice(0, 25).map(said) : null, fixNote: [] } });
      if (hd.h1Count > 1) add(url, vp, { kind: "heading-multiple-h1", title: `${hd.h1Count} visible h1 headings`, severity: "low", label: "inferred", criterion: "1.3.1",
        detail: `A page usually has one h1, its main title: ${o.filter((h) => h.level === 1).map((h) => `"${h.text}"`).join(", ")}. Hidden copies Framer makes for other screen sizes aren't counted.` });
      for (const h of o.filter((h) => h.inLink)) add(url, vp, { kind: "heading-in-link", sel: h.sel, title: `Heading inside a link: "${h.text}"`, severity: "low", label: "inferred", criterion: "1.3.1",
        detail: "It's both a heading and a link, so it shows up in the heading list as if it started a section. If it's only a link, make it plain text inside the link.", before: h.html });
      const sent = o.filter((h) => h.sentence);
      if (sent.length) add(url, vp, { kind: "heading-sentence", title: `${sent.length} sentence${sent.length === 1 ? "" : "s"} used as heading${sent.length === 1 ? "" : "s"}`, keyExtra: sent.map((h) => h.text).join("|"), severity: "low", label: "inferred", criterion: "2.4.6",
        detail: `Headings work best as short topic labels people can skim; in a heading list, long sentences are slow to get through. These may be better as paragraph text, styled however you like. Your call: ${sent.map((h) => `h${h.level} "${h.text.slice(0, 70)}${h.text.length > 70 ? "…" : ""}"`).join("; ")}.` });
      for (const h of o.filter((h) => h.inSvg)) add(url, vp, { kind: "heading-in-svg", sel: h.sel, title: `Heading inside an SVG: "${h.text}"`, severity: "unknown", label: "needs-human-test", criterion: "1.3.1",
        detail: "Framer's fit-text setting puts text inside an SVG. Some screen readers treat the SVG as one image and may not announce the heading. A test with VoiceOver's headings list would settle it.", before: h.html });
      for (const l of hd.lookalikes || []) add(url, vp, { kind: "heading-lookalike", sel: l.sel, title: `Looks like a heading but isn't: "${l.text}"`, severity: "low", label: "inferred", criterion: "1.3.1",
        detail: `It's ${l.size}px and bold (body text is about ${l.body}px), so it reads as a section title, but it isn't marked as a heading, so it's missing from the heading list.`, before: l.html });
    }
    const im = s.images;
    if (im) {
      const crop = (i) => im.list.find((m) => m.i === i)?.crop;
      for (const q of im.quality || []) add(url, vp, { kind: "alt-quality", sel: q.sel, title: `Alt text ${q.text.split(":")[0]}: "${q.alt.length > 60 ? q.alt.slice(0, 60) + "…" : q.alt}"`, keyExtra: q.kind,
        severity: "low", label: "inferred", criterion: "1.1.1", img: crop(q.i), box: im.list?.[q.i]?.box,
        detail: `The alt text ${q.text}. Image: ${q.src}. Only the owner knows why the image is there, so a person decides what the alt should say.`,
        hear: altHear(q.sel, crop(q.i), q.alt) });
      for (const d of im.duplicates || []) add(url, vp, { kind: "alt-duplicate", sel: d.images[0].sel, title: `${d.images.length} different images share the alt "${d.alt.slice(0, 60)}"`, severity: "low", label: "inferred", criterion: "1.1.1",
        img: crop(d.images[0].i), detail: `Different images (${d.images.map((x) => `${x.sel} ${x.src}`).join("; ")}) are described the same way, so a screen reader user can't tell them apart.` });
      for (const d of im.largeDecorative || []) add(url, vp, { kind: "alt-large-decorative", sel: d.sel, title: "Large image marked decorative: confirm it carries no meaning", severity: "medium", label: "needs-human-test", criterion: "1.1.1",
        img: crop(d.i), detail: `This image is ${d.w} × ${d.h} CSS pixels and has alt="", so assistive technology normally skips it. Size alone cannot show whether it carries meaning. Look at the image in context; if it does, write alt text that serves its purpose. The owner decides the wording. Image: ${d.src}.` });
    }
    // Name each element axe couldn't decide on (up to 30 per rule), with axe's reason, so the owner knows
    // where to look. One line per rule in "Check by hand"; each element gets an evidence card.
    for (const r of s.incomplete || []) if (r.id !== "color-contrast") {
      const ns = (r.nodes || []).slice(0, 30);
      if (!ns.length) add(url, vp, { kind: "axe-incomplete:" + r.id, title: `axe couldn't decide: ${r.help}`, severity: "unknown", label: "needs-human-test", criterion: crit(r.tags), detail: `${r.nodeCount} element(s). Check by hand.` });
      for (const [i, n] of ns.entries()) add(url, vp, { kind: "axe-incomplete:" + r.id, sel: n.target.join(" "), title: `axe couldn't decide: ${r.help}`, severity: "unknown", label: "needs-human-test",
        criterion: crit(r.tags) || "best practice", rule: r.id, box: n.box, before: n.html,
        detail: ((n.summary || "").replace(/^Fix (any|all) of the following:\s*/i, "").replace(/\s+/g, " ").trim() || "axe gave no reason.") + " Check by hand." + (i === 0 && r.nodeCount > ns.length ? ` ${r.nodeCount - ns.length} more element(s) not listed.` : "") });
    }
  }
  // Chrome's accessibility tree gives these no name, and neither axe nor the Tab walk said so (explore.mjs chromeUnnamed).
  // Match on attributes that don't change after load (Framer rewrites style and adds data-* attributes).
  // axe shortens long values with "...", so a shortened value matches on its prefix.
  const tagOf = (h) => { const o = (h || "").replace(/\s+/g, " ").match(/^<([a-z0-9-]+)([^>]*)>?/i); if (!o) return null;
    const at = (n) => (o[2].match(new RegExp(`\\s${n}="([^"]*)"?`, "i")) || [])[1] || "";
    return [o[1].toLowerCase(), at("id"), at("class"), at("href"), at("name"), at("type"), at("role")]; };
  const same = (a, b) => a === b || (a.endsWith("...") && b.startsWith(a.slice(0, -3))) || (b.endsWith("...") && a.startsWith(b.slice(0, -3)));
  const flaggedKeys = [...(s?.violations || []), ...(s?.incomplete || [])].flatMap((r) => r.nodes.map((n) => tagOf(n.html))).filter(Boolean);
  const isFlagged = (h) => { const k = tagOf(h); return !!k && flaggedKeys.some((f) => f.every((v, i) => same(v, k[i]))); };
  const walkSels = new Set((v.explore?.keyboard?.unnamed || []).map((x) => x.sel));
  for (const x of v.explore?.chromeUnnamed || []) {
    if (isFlagged(x.html) || walkSels.has(x.sel)) continue;
    // A field with a placeholder: axe counts the placeholder as its name and Chrome usually does too. Two Framer
    // forms read as unnamed in Chrome anyway; until a screen reader settles why, don't claim "no name".
    if (/^(textbox|searchbox|combobox)$/.test(x.role) && /\splaceholder="[^"]+"/i.test(x.html)) continue;
    const role = x.role;
    add(url, vp, { kind: "chrome-unnamed", sel: x.sel, title: `Chrome gives this ${role} no name`, severity: "high", label: "tool-simulated", criterion: "4.1.2",
      detail: `In Chrome's accessibility tree this ${role} has no name, so a screen reader would announce only "${role}". axe didn't flag it. Give it a name a person would use: visible text, a label, or aria-labelledby pointing at text that has words.`,
      before: x.html, box: x.box });
  }
  const k = v.explore?.keyboard;
  if (k) {
    // Keyboard path (A11Y-06, S3): the Tab walk drawn on a screenshot. Trap loops are cut at the first repeat.
    const tw = v.explore.tabWalk;
    if (tw?.file && !tw.error && k.stops?.length) {
      const seen = new Set(); const path = [];
      for (const st of k.stops) { const key = st.id || st.sel + "|" + st.name; if (seen.has(key)) break; seen.add(key); if (st.builder) continue; /* Framer editor bar or badge: builder UI visitors never get, so it isn't a stop on their path (C1). */ path.push({ n: path.length + 1, name: st.name || "(no name)", role: st.role, box: st.box, flags: [!st.visibleFocus && "no visible focus", st.visibleFocus && st.ring && !st.ring.ua && st.ring.ratio != null && st.ring.ratio < 3 && "faint focus ring", st.obscured?.all && "focus hidden", !st.name && "no name", !st.onScreen && "off screen"].filter(Boolean) }); }
      const missed = [...(k.notReached || []).map((c) => ({ name: c.text || c.sel, box: c.box, why: "Tab never reaches it" })), ...(k.fakeClickable || []).map((c) => ({ name: c.text || c.sel, box: c.box, why: "looks clickable, not a control" }))].filter((m) => m.box);
      const probs = path.filter((p) => p.flags.length).length + missed.length + (k.trap ? 1 : 0);
      add(url, vp, { kind: "keyboard-path", keyExtra: vp, title: `Keyboard path: ${path.length} Tab stop${path.length === 1 ? "" : "s"}${k.trap ? ", then a trap" : ""}${probs ? `, ${probs} problem${probs === 1 ? "" : "s"}` : ", no problems found"}`,
        severity: probs ? (k.trap || missed.length ? "high" : "medium") : "low", label: "tool-simulated", criterion: "2.1.1, 2.1.2, 2.4.7",
        detail: "Simulated Tab key presses in a real browser, drawn on a screenshot of the page. Press Play to watch focus move, or step through it. A real keyboard user's check is still needed.",
        kpath: { img: tw.file, w: tw.width, h: tw.height, cropped: tw.cropped, path, missed, trap: k.trap ? { at: k.trap.name || k.trap.at } : null } });
    }
    if (k.trap) add(url, vp, { kind: "trap", sel: k.trap.at, title: "Focus gets stuck", severity: "high", label: "tool-simulated", criterion: "2.1.2", detail: `Tab cycles at ${k.trap.at} "${k.trap.name}" and can't leave.${k.trap.note ? " " + k.trap.note + "." : ""}` });
    for (const x of k.fakeClickable) add(url, vp, { kind: "fake", sel: x.sel, title: `Looks clickable but a keyboard can't reach it: "${x.text}"`, severity: "high", label: "tool-simulated", criterion: "2.1.1",
      detail: "It has a pointer cursor or a click handler, but it isn't a link or button.", before: x.html, after: `<button type="button">${x.text}</button>` });
    for (const x of k.notReached) add(url, vp, { kind: "unreached", sel: x.sel, title: `Tab never reaches "${x.text || x.sel}"`, severity: "high", label: "tool-simulated", criterion: "2.1.1", detail: "It's a control, but pressing Tab never landed on it.", before: x.html });
    for (const x of k.noVisibleFocus) add(url, vp, { kind: "nofocus", sel: x.sel, title: `No visible focus on "${x.name || x.sel}"`, severity: "high", label: "tool-simulated", criterion: "2.4.7",
      detail: "Nothing in its outline, shadow, border, background, color or underline changed when it got focus.", before: x.html, after: `${x.sel}:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }`, focusPair: k.focusShots?.[x.id] });
    for (const x of k.faintFocus || []) add(url, vp, { kind: "focus-faint", sel: x.sel, title: `Faint focus ring on "${x.name || x.sel}" (${x.ring.ratio}:1)`, severity: "medium", label: "tool-simulated", criterion: "1.4.11",
      detail: `Its ${x.ring.kind} is ${x.ring.color} against ${x.ring.bg}: ${x.ring.ratio}:1. A focus indicator styled by the site likely needs 3:1 against what's next to it (1.4.11 Non-text Contrast, AA; 2.4.13 Focus Appearance, AAA, states 3:1 directly). Measured in a real browser against a solid background.`,
      before: x.html, after: `${x.sel}:focus-visible { outline: 3px solid <a color with 3:1 or more against ${x.ring.bg}>; outline-offset: 2px; }`, focusPair: k.focusShots?.[x.id] });
    for (const x of k.obscuredFocus || []) add(url, vp, { kind: "focus-obscured", sel: x.sel, title: `Focus ${x.obscured.all ? "hidden" : "partly hidden"} under other content: "${x.name || x.sel}"`, severity: x.obscured.all ? "high" : "low", label: "tool-simulated", criterion: "2.4.11",
      detail: `When it got focus, ${x.obscured.covered} of 5 points across it were covered by ${x.obscured.by}${x.obscured.all ? ", so a keyboard user can't see where they are (2.4.11 Focus Not Obscured (Minimum), AA, is about focus being entirely hidden)" : ". Partly covered doesn't fail 2.4.11 (Minimum), but it's harder to see"}. Often a sticky header, footer or cookie banner.`,
      before: x.html, after: "html { scroll-padding-top: <header height>; scroll-padding-bottom: <banner height>; }", focusPair: k.focusShots?.[x.id] });
    for (const x of k.unnamed) add(url, vp, { kind: "unnamed", sel: x.sel, title: `Control with no name: ${x.sel}`, severity: "high", label: "tool-simulated", criterion: "4.1.2", detail: "A screen reader would announce only its role.", before: x.html, hear: nameHear(x.sel, roleWord(x.role), "") });
    for (const x of k.vagueNames || []) add(url, vp, { kind: "vague-name", sel: x.sel, title: `Vague name: "${x.name}"`, severity: "low", label: "inferred", criterion: "2.4.4",
      detail: `The name ${x.why}. On its own, in a list of links, it doesn't say where it goes${x.href ? ` (${x.href})` : ""}. Surrounding text may make it clear: a person decides.`, before: x.html, hear: nameHear(x.sel, roleWord(x.role), x.name) });
    for (const x of k.emojiNames || []) add(url, vp, { kind: "emoji-name", sel: x.sel, title: `Emoji in a name: "${x.name}"`, severity: "low", label: "inferred", criterion: "",
      detail: "Screen readers read emoji by their names, so the emoji is spoken before the words. Hear it below. How each screen reader says it is needs-human-test.", before: x.html, hear: nameHear(x.sel, roleWord(x.role), x.name, x.name.replace(/\p{Emoji_Presentation}\uFE0F?|\p{Extended_Pictographic}\uFE0F/gu, "").trim()) });
    for (const x of k.sameNameDifferentPlace || []) add(url, vp, { kind: "same-name", sel: x.sel, title: `${x.count} links named "${x.name}" go to different places`, severity: "low", label: "inferred", criterion: "2.4.4",
      detail: `In a list of links they all sound the same: ${x.hrefs.join(", ")}.`, before: x.html });
    for (const x of k.offScreen) add(url, vp, { kind: "offscreen", sel: x.sel, title: `Focus goes off screen: "${x.name || x.sel}"`, severity: "medium", label: "tool-simulated", criterion: "2.4.11", detail: "It took focus but wasn't visible in the window.", before: x.html });
    for (const x of k.focusContrast || []) add(url, vp, { kind: "focus-contrast", sel: x.sel, title: `Text fails contrast when focused: "${x.name}"`, severity: "medium", label: "tool-simulated", criterion: "1.4.3",
      detail: `At rest ${x.rest.fg} on ${x.rest.bg} is ${x.rest.ratio}:1 (passes). When it has keyboard focus it's ${x.focus.fg} on ${x.focus.bg}, ${x.focus.ratio}:1; it needs ${x.focus.need}:1. Measured in a real browser against a solid background.`,
      before: x.html, contrast: { ratio: x.focus.ratio, fg: x.focus.fg, bg: x.focus.bg, need: x.focus.need, sample: x.focus.sample || x.name } });
    for (const x of k.hoverContrast?.failing || []) add(url, vp, { kind: "hover-contrast", sel: x.sel, title: `Text fails contrast on hover: "${x.hover.sample}"`, severity: "low", label: "tool-simulated", criterion: "1.4.3",
      detail: `At rest ${x.rest.fg} on ${x.rest.bg} is ${x.rest.ratio}:1 (passes). On mouse hover it's ${x.hover.fg} on ${x.hover.bg}, ${x.hover.ratio}:1; it needs ${x.hover.need}:1. Measured in a real browser against a solid background.`,
      before: x.html, contrast: { ratio: x.hover.ratio, fg: x.hover.fg, bg: x.hover.bg, need: x.hover.need, sample: x.hover.sample } });
    for (const x of k.toggleNoState || []) {
      const pressed = x.evidence === "pressed", nm = x.text || "unnamed", role = x.role === "button" || x.role === "div" ? "button" : x.role || "button";
      add(url, vp, { kind: "toggle", sel: x.sel, title: `Toggle with no on/off state: "${x.text}"`, severity: "medium", label: pressed ? "tool-simulated" : "inferred", criterion: "4.1.2",
        detail: pressed
          ? "Pressed in a real browser: the page visibly changed, but its name and state didn't, so a screen reader can't tell whether it's on."
          : "It looks like an on/off toggle, but it has no aria-pressed, so a screen reader can't tell if it's on. Judged from its name and markup; not pressed.",
        before: x.html, after: `<button type="button" aria-pressed="false"${x.text ? ` aria-label="${x.text}"` : ""}>…</button>`,
        hear: { now: pressed ? [`${x.before?.name || nm}, ${role}`, `${x.after?.name || nm}, ${role}`] : [`${nm}, ${role}`],
                nowNote: pressed ? ["before pressing", "after pressing"] : ["as found"],
                fix: [`${proposalFor({ sel: x.sel, names: [x.text] }) ? String(proposalFor({ sel: x.sel, names: [x.text] })).split(" (")[0] : nm}, toggle button, not pressed`, `${proposalFor({ sel: x.sel, names: [x.text] }) ? String(proposalFor({ sel: x.sel, names: [x.text] })).split(" (")[0] : nm}, toggle button, pressed`], fixNote: [proposalFor({ sel: x.sel, names: [x.text] }) ? "proposed name; before pressing" : "before pressing", "after pressing"] } });
    }
    for (const st of v.explore.autoOpen?.states || []) {
      if (st.result !== "opened") continue;
      const where = `after opening ${st.trigger} "${st.name}"`;
      if (!st.opensWithEnter) add(url, vp, { kind: "mouseonly", sel: st.trigger, title: `"${st.name}" opens with a mouse but not with Enter`, severity: "high", label: "tool-simulated", criterion: "2.1.1", detail: "Enter did nothing; a click opened it." });
      for (const x of st.keyboard.notReached) add(url, vp, { kind: "unreached", sel: x.sel, title: `Tab never reaches "${x.text || x.sel}" ${where}`, severity: "high", label: "tool-simulated", criterion: "2.1.1", detail: "It appeared when the trigger opened, but Tab never landed on it.", before: x.html });
      for (const x of st.keyboard.noVisibleFocus) add(url, vp, { kind: "nofocus", sel: x.sel, title: `No visible focus on "${x.name || x.sel}" ${where}`, severity: "high", label: "tool-simulated", criterion: "2.4.7", detail: "", before: x.html });
      for (const a of st.newAxeViolations || []) add(url, vp, { kind: "axe:" + a.rule, sel: a.target, title: `${a.help} (${where})`, severity: sevOfImpact(a.impact), label: "tool-verified", detail: "", before: a.html });
      if (st.escapeCloses === false) add(url, vp, { kind: "escape", sel: st.trigger, title: `Escape doesn't close "${st.name}"`, severity: "medium", label: "tool-simulated", criterion: "2.1.1 (APG)", detail: "Menus and dialogs should close on Escape." });
    }
  }
  const m = v.motion;
  if (m && !m.error) {
    let framesLeft = (m.motion.reduceFrames || []).length ? [{ vp: vpName(vp), list: m.motion.reduceFrames, crop: m.motion.reduceFrameCrop }] : null;
    const withFrames = (f) => { if (framesLeft) { f.frames = framesLeft; framesLeft = null; } return f; };
    // A11Y-10: "keeps moving" uses the 10 s look when there was one, and real movement only (over 2 px,
    // 1 degree or a 0.05 opacity change in 0.8 s). Timing is from a headless browser: duration stays a person's check.
    const fmtD = (d) => d ? `${d.d.toFixed(1)} px${d.rot > 1 ? ` and ${d.rot.toFixed(0)}° of rotation` : ""}${d.op > 0.05 ? `, opacity ${d.op.toFixed(2)}` : ""} in 0.8 s` : "";
    const secs = m.motion.watchedTo10s ? 10 : 6;
    // Three cases: still moving at ~10 s; moved past 5 s (still moving at ~6 s) then settled by ~10 s; stopped within ~6 s.
    // 2.2.2 is about motion lasting more than 5 s, so the middle case counts too.
    // Most serious first, so the frames attach to the card that matters most.
    const rank = (a) => (a.stillGoing10sLater ? 2 : a.stillGoing6sLater ? 1 : 0);
    for (const a of [...m.motion.stillMovingWithReduce].sort((x, y) => rank(y) - rank(x))) { const at10 = a.stillGoing10sLater, at6 = a.stillGoing6sLater, keeps = at10 ?? at6, past5 = at6 && at10 === false, dd = a.distance?.at10 || a.distance?.at6;
      add(url, vp, withFrames(keeps || past5
      ? { kind: "motion", sel: a.sel, title: past5 ? `Moves for more than 5 s with reduced motion on: ${a.sel}${a.text ? ` "${a.text}"` : ""}` : `Keeps moving with reduced motion on: ${a.sel}${a.text ? ` "${a.text}"` : ""}`, severity: "medium", label: "tool-verified", criterion: "2.2.2",
          detail: past5
            ? `Still moving about 6 s after load with prefers-reduced-motion: reduce (${fmtD(a.distance?.at6)}), settled by about 10 s${a.distance?.at10 ? ` (${fmtD(a.distance.at10)}, under the 2 px threshold)` : ""}. Motion lasting more than 5 s needs a way to pause it (inferred). Measured in a headless browser: confirm the timing on a real device.`
            : `Still moving about ${secs} s after load with prefers-reduced-motion: reduce${dd ? ` (${fmtD(dd)})` : a.iterations === "infinite" ? " (an animation set to repeat forever)" : ""}. Anything that moves for over 5 s needs a way to pause it (inferred). Measured in a headless browser: confirm the timing on a real device.` }
      : { kind: "motion-load", sel: a.sel, title: `Plays on load even with reduced motion on: ${a.sel}${a.text ? ` "${a.text}"` : ""}`, severity: "low", label: "tool-verified", criterion: "2.3.3 (AAA)",
          detail: `It stopped within about ${secs} s. Ignoring the setting is a comfort issue and a design choice, not a failure.` })); }
    const byScroll = new Map(); for (const a of m.motion.startedOnScrollWithReduce || []) { const g = byScroll.get(a.sel) || { sel: a.sel, what: [] }; g.what.push(`${a.type}${a.name ? " " + a.name : ""}`); byScroll.set(a.sel, g); }
    for (const g of byScroll.values()) add(url, vp, { kind: "motion-scroll", sel: g.sel, title: `Starts moving on scroll even with reduced motion on: ${g.sel}`, severity: "low", label: "tool-verified", criterion: "2.3.3 (AAA)",
      detail: `When the page was scrolled with prefers-reduced-motion: reduce, this started animating (${g.what.join(", ")}). Scroll-triggered motion is what reduced motion is most often for; respecting the setting is a comfort choice under WCAG (2.3.3 is AAA).` });
    // A11Y-11: captions for video with sound; empty/broken tracks; silent video; looping video.
    for (const x of m.media.noCaptionsTrack) add(url, vp, { kind: "captions", sel: x.sel, title: `Video with sound and no captions: ${x.sel}`, severity: "medium", label: "tool-verified", criterion: "1.2.2",
      detail: `${x.hasAudio ? "Playing it muted for a moment, the browser decoded an audio track" : "The browser couldn't tell whether it has sound"}, and it has no captions track. Whether the sound carries meaning (speech, important sounds), and whether captions are burned into the picture, is needs-human-test: check the frames below.`,
      before: `<video src="${x.src}">`, after: `<video src="${x.src}">\n  <track kind="captions" src="captions.vtt" srclang="en" label="English">\n</video>`, vframes: x.frames, cue: null });
    // Chromium won't load <track> files on a file:// page, so a working track looks broken there (audit 2026-11-08).
    for (const x of (m.media.emptyOrBrokenTrack || []).filter((x) => String(url).startsWith("file:") && x.tracks.every((t) => t.state === "error"))) add(url, vp, { kind: "track-unchecked", sel: x.sel, title: `Captions track not checked (page opened from a file): ${x.sel}`, severity: "unknown", label: "not-checked", criterion: "1.2.2",
      detail: `The browser won't load caption files for a page opened from file://, so this run can't tell whether ${x.tracks.map((t) => t.src || "the track").join(", ")} works. Serve the folder over http://localhost and run the motion check again.`, before: x.tracks.map((t) => `<track kind="captions" src="${t.src}">`).join("\n"), vframes: x.frames });
    for (const x of (m.media.emptyOrBrokenTrack || []).filter((x) => !(String(url).startsWith("file:") && x.tracks.every((t) => t.state === "error")))) add(url, vp, { kind: "track-empty", sel: x.sel, title: `Captions track that shows nothing: ${x.sel}`, severity: "medium", label: "tool-verified", criterion: "1.2.2",
      detail: `It has a captions track, so it passes a simple "has a track" check, but the browser ${x.tracks.map((t) => t.state === "error" ? `couldn't load ${t.src || "it"}` : `loaded ${t.src || "it"} with ${t.cues ?? 0} cues`).join("; ")}. Viewers get no captions.`, before: x.tracks.map((t) => `<track kind="captions" src="${t.src}">`).join("\n"), vframes: x.frames });
    for (const x of m.media.silentVideo || []) add(url, vp, { kind: "video-silent", sel: x.sel, title: `Silent video: does it need a text description? ${x.sel}`, severity: "unknown", label: "needs-human-test", criterion: "1.2.1",
      detail: "It has no audio track, so captions don't apply. If the video shows something people need (a demo, a process), it needs a text alternative nearby (1.2.1 Audio-only and Video-only, A). If it's decoration, it doesn't. A person decides from the frames below.", vframes: x.frames });
    // R12: image files the motion check couldn't read. Say so; don't let a clean result imply they were checked.
    for (const x of m.media.animatedImagesUnread || []) { const name = x.alt ? ` "${x.alt.slice(0, 50)}${x.alt.length > 50 ? "…" : ""}"` : ` ${x.sel}`;
      const loops = x.head && x.head.loops === "forever";
      add(url, vp, { kind: "anim-image-unread", sel: x.sel, title: `Image not checked for animation:${name}`, severity: "unknown", label: "not-checked", criterion: "2.2.2",
        detail: `The file couldn't be read: ${x.why}. ${x.head ? `The start of the file says it's a ${x.head.format.toUpperCase()}${loops ? " set to loop forever, so it very likely animates without stopping" : ""}. ` : ""}Open the page and watch this image. If it moves for more than 5 seconds, it needs a way to pause, stop or hide it (2.2.2). Run the check again to get the frame count and loop time. File: ${x.src}` });
    }
    // A11Y-16: animated images, read from the file. Reduced motion doesn't stop them.
    for (const x of m.media.animatedImages || []) { const long = x.loops === "forever" || x.durationMs > 5000;
      const how = `${x.frames} frames, ${(x.durationMs / 1000).toFixed(1)} s per loop, ${x.loops === "forever" ? "loops forever" : x.loops === 1 ? "plays once" : `plays ${x.loops} times`}, ${(x.bytes / 1e6).toFixed(1)} MB`;
      const name = x.alt ? ` "${x.alt.slice(0, 50)}${x.alt.length > 50 ? "…" : ""}"` : ` ${x.sel}`;
      add(url, vp, long
        ? { kind: "anim-image", sel: x.sel, title: `Animated ${x.format.toUpperCase()} that ${x.loops === "forever" ? "loops forever" : "runs over 5 s"}:${name}`, severity: "medium", label: "tool-verified", criterion: "2.2.2",
            detail: `Read from the file: ${how}. It starts on its own, there's no way to pause an image, and reduced motion doesn't stop it. Moving content over 5 s needs a way to pause, stop or hide it (2.2.2, inferred).${x.bytes > 5e6 ? " It's also large, which is slow on mobile data." : ""}`,
            before: `<img src="${x.src}" alt="${(x.alt || "").slice(0, 60)}">`, after: `<video src="recording.mp4" poster="first-frame.jpg" controls muted playsinline></video>`, vshots: x.shots }
        : { kind: "anim-image-short", sel: x.sel, title: `Short animated ${x.format.toUpperCase()}:${name}`, severity: "low", label: "tool-verified", criterion: "2.3.3 (AAA)",
            detail: `Read from the file: ${how}. Under 5 s and not looping, so 2.2.2 doesn't apply; it still ignores reduced motion, a comfort choice.` }); }
    for (const x of m.media.loopingVideo || []) add(url, vp, { kind: "video-loop", sel: x.sel, title: `Video that plays and loops on its own: ${x.sel}`, severity: "medium", label: "tool-verified", criterion: "2.2.2",
      detail: `It starts by itself and loops${x.controls ? "" : ", with no visible controls"}. Moving content that lasts more than 5 s needs a way to pause, stop or hide it (2.2.2, inferred). ${x.muted ? "It's muted, so 1.4.2 Audio Control doesn't apply." : ""}`.trim(), before: `<video src="${x.src}" autoplay loop${x.muted ? " muted" : ""}${x.controls ? " controls" : ""}>`, after: "Add controls, or a visible pause button, and respect prefers-reduced-motion." });
    // A11Y-13: audio-only content with no transcript mentioned nearby (its own section). Found ones aren't listed.
    const audioItems = m.media.audioItems || (m.media.audioNeedsTranscriptCheck || []).map((x) => ({ kind: "audio element", sel: x.sel, src: x.src, transcript: null }));
    for (const x of audioItems.filter((x) => !x.transcript)) add(url, vp, { kind: "transcript", sel: x.sel, title: `Audio with no transcript nearby: ${x.text ? `"${x.text}"` : x.sel}`, severity: "unknown", label: "needs-human-test", criterion: "1.2.1",
      detail: `An ${x.kind}${x.src ? ` (${x.src})` : ""} with no mention of a transcript in its own section. If it carries content (speech, a podcast, an interview), people who can't hear it need a transcript on the page or one link away (1.2.1, A). Background sound or music doesn't. A person decides.` });
    // A11Y-12: sound that starts on its own. Browsers often block it; that's reported, not treated as a pass.
    for (const x of m.media.autoplaysWithSound) { const sd = x.sound || {}; const canStop = sd.controls || sd.nearbyStop;
      add(url, vp, { kind: "autoplay", sel: x.sel, title: `${sd.playingWithSound ? "Plays sound on its own" : "Set to play sound on its own"}: ${x.sel}`, severity: sd.over3s && !canStop ? "high" : sd.over3s ? "medium" : "low", label: sd.playingWithSound ? "tool-verified" : "inferred", criterion: "1.4.2",
        detail: `${sd.playingWithSound ? "It was playing with sound after the page loaded." : "It's set to autoplay and isn't muted. This browser blocked it, but many visitors' browsers allow it, for example after they've interacted with the site before."} ${sd.over3s ? "It runs for more than 3 seconds" + (x.loop ? " (it loops)" : "") + ", so 1.4.2 Audio Control needs a way to pause or stop it, or a volume control separate from the system volume." : "It's 3 seconds or shorter, so 1.4.2 doesn't require a control."} ${sd.controls ? "It shows native controls." : sd.nearbyStop ? `A nearby control may stop it: "${sd.nearbyStop}" (inferred).` : "No way to stop it was found nearby."} Sound over a screen reader makes its speech hard to hear.`,
        before: `<${x.kind} src="${x.src}" autoplay${x.loop ? " loop" : ""}${x.controls ? " controls" : ""}>`, after: `<${x.kind} src="${x.src}" controls>  <!-- no autoplay; or start muted with a visible unmute button -->`,
        hear: { now: ["Heading level 1, Welcome to our site", "Link, Read our story", "Button, Book a visit"], nowNote: ["with the page's sound playing underneath (a tone stands in for it)", "", ""], nowTone: true,
                fix: ["Heading level 1, Welcome to our site", "Link, Read our story", "Button, Book a visit"], fixNote: ["no sound until the visitor starts it", "", ""] } }); }
    const AUDIO_HOSTS = /spotify\.com|soundcloud\.com|podcasts\.apple\.com|anchor\.fm|buzzsprout|libsyn|podbean|simplecast|transistor\.fm|megaphone\.fm|audioboom/i;
    for (const x of m.media.embeddedPlayers.filter((p) => !AUDIO_HOSTS.test(p.src))) add(url, vp, { kind: "player", title: "Embedded player: captions not checked", severity: "unknown", label: "not-checked", criterion: "1.2.2", detail: x.src });
  }
}
// A control axe already reports as unnamed (label, button-name, link-name...) gets no second "Control with no name"
// card from the keyboard pass (audit 2026-11-08: forms fixture f1 appeared twice). Matched by id, else by opening tag.
{
  const NAME_RULES = /^axe:(label|button-name|link-name|input-button-name|select-name|aria-input-field-name|aria-command-name|aria-toggle-field-name)$/;
  const idOf = (sel = "") => (sel.match(/#([\w-]+)\s*$/) || [])[1];
  const tag = (h = "") => (h.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "");
  const axeNamed = findings.filter((f) => NAME_RULES.test(f.kind));
  for (let i = findings.length - 1; i >= 0; i--) {
    const f = findings[i]; if (f.kind !== "unnamed") continue;
    const dup = axeNamed.find((a) => a.url === f.url && ((idOf(a.sel) && idOf(a.sel) === idOf(f.sel)) || (tag(a.before) && tag(a.before) === tag(f.before))));
    if (dup) { for (const v of f.viewports) if (!dup.viewports.includes(v)) dup.viewports.push(v); findings.splice(i, 1); }
  }
}
// R6/R7: a notes finding with "about" (a finding kind, or a list: "toggle", "axe:color-contrast") is the reviewer's
// view of those tool cards: its note is added to them and its severity replaces theirs, instead of a duplicate card.
// A notes finding without "about" that shares a WCAG criterion with tool cards on the same page gets a console warning.
const sevNorm = (v) => { const x = String(v || "unknown").toLowerCase(); return ["high", "medium", "low", "unknown"].includes(x) ? x : "unknown"; };
const noteWarnings = [];
for (const f of notes.findings || []) {
  // Exact URL, then exact path, then (for longer values only) a URL ending in it. "/" used to match any URL ending in "/".
  const keys = [...pages.keys()], pathIs = (u) => { try { return new URL(u).pathname === f.page; } catch { return false; } };
  const url = keys.find((u) => u === f.page) || keys.find(pathIs) || (f.page && f.page.length > 1 ? keys.find((u) => u.endsWith(f.page)) : undefined) || f.page || "(site-wide)";
  const siteWide = url === "(site-wide)";
  if (f.about) {
    const abouts = [].concat(f.about);
    const targets = findings.filter((x) => abouts.includes(x.kind) && (siteWide || x.url === url) && (!f.sel || x.sel === f.sel));
    if (targets.length) {
      for (const t of targets) { t.reviewerNote = { title: f.title, detail: f.detail, fix: f.fix, was: t.severity, now: f.severity ? sevNorm(f.severity) : null }; if (f.severity) t.severity = sevNorm(f.severity); if (f.label && f.label !== t.label) { t.reviewerNote.wasLabel = t.label; t.label = f.label; } }
      continue;
    }
    noteWarnings.push(`"${f.title}": "about" ${abouts.join(", ")} matched no tool card, so it's shown as its own card.`);
  } else {
    const c = (f.criterion || "").match(/\d\.\d\.\d+/)?.[0];
    const same = c ? findings.filter((x) => x.kind !== "note" && (siteWide || x.url === url) && (x.criterion || "").includes(c)) : [];
    if (same.length) noteWarnings.push(`"${f.title}" may repeat tool card(s) ${[...new Set(same.map((x) => x.kind))].join(", ")} (${c}). Add "about" to fold it in.`);
  }
  if (!f.fix) noteWarnings.push(`"${f.title}" has no "fix", so its card can't say what to change.`);
  if (!f.sel && !f.stop && !siteWide) noteWarnings.push(`"${f.title}" has no "sel" or "stop", so it can't be pinned on the page.`);
  if (!pages.has(url)) pages.set(url, { url, views: {} });
  // "stop": the Tab stop number from the desktop keyboard pass (the numbers on the tab-walk picture). It pins
  // a finding whose selector is shared by many elements, like Framer's "a.framer-text".
  const stopBox = f.stop ? (() => { const v = Object.entries(pages.get(url).views).find(([vp]) => vpBase(vp) === "desktop" && !vp.includes("§"))?.[1];
    const st = v?.explore?.keyboard?.stops?.find((x) => x.n === Number(f.stop)); const b = st?.box;
    return Array.isArray(b) ? { x: b[0], y: b[1], w: b[2], h: b[3] } : b || null; })() : null;
  if (f.stop && !stopBox) noteWarnings.push(`"${f.title}": "stop" ${f.stop} wasn't found in the desktop keyboard pass for ${f.page}.`);
  findings.push({ key: "note|" + f.title, url, viewports: f.viewports || [], kind: "note", label: f.label || "inferred", ...f, severity: sevNorm(f.severity), url, boxes: stopBox ? { desktop: stopBox } : {} });
}

// ---------- contrast fixes (A11Y-01): group failures by text color, one proposal per group ----------
const contrastGroups = (() => {
  const g = new Map();
  for (const f of findings) {
    if (!f.contrast || !/^(axe:color-contrast|focus-contrast|hover-contrast)$/.test(f.kind)) continue;
    const c = f.contrast; const k = c.fg.toLowerCase();
    if (!g.has(k)) g.set(k, { fg: k, elements: 0, pages: new Set(), states: new Set(), kinds: new Set(), bgs: new Map(), styles: new Set() });
    const x = g.get(k); x.elements++; x.pages.add(f.url); (f.viewports || []).forEach((v) => x.states.add(v)); x.kinds.add(f.kind);
    const prev = x.bgs.get(c.bg.toLowerCase()); x.bgs.set(c.bg.toLowerCase(), { bg: c.bg.toLowerCase(), need: Math.max(prev?.need || 0, c.need), ratio: c.ratio });
    const style = (f.before || "").match(/framer-styles-preset-[\w-]+/)?.[0]; if (style) x.styles.add(style);
  }
  return [...g.values()].map((x) => ({ ...x, proposal: closestPassing(x.fg, [...x.bgs.values()]) })).sort((a, b) => b.elements - a.elements);
})();
const contrastFixes = () => !contrastGroups.length ? "" : `<section aria-labelledby="cfix-h" style="display:grid;gap:12px"><h2 id="cfix-h">Contrast fixes</h2>
  <p class="muted">Failing text grouped by its color. One change to that color (or the style that sets it) fixes every element in the group. Proposed colors are calculated: the smallest lightness change that passes on every background the color sits on. Changing them is a brand decision.</p>
  <ul class="cfix">${contrastGroups.map((x) => `<li><span class="swatch" style="background:${x.fg}" aria-hidden="true"></span><div>
    <p><strong>Text color ${esc(x.fg)}</strong>: ${x.elements} element${x.elements === 1 ? "" : "s"} on ${x.pages.size} page${x.pages.size === 1 ? "" : "s"} (${esc([...x.states].join(", "))})${x.kinds.has("hover-contrast") || x.kinds.has("focus-contrast") ? `, including ${[x.kinds.has("focus-contrast") && "focus", x.kinds.has("hover-contrast") && "hover"].filter(Boolean).join(" and ")} states` : ""}.</p>
    <p class="muted">On ${[...x.bgs.values()].map((b) => `${esc(b.bg)} (${b.ratio}:1, needs ${b.need}:1)`).join("; ")}.${x.styles.size === 1 ? ` All use the text style <code>${esc([...x.styles][0])}</code>, so one style edit covers them.` : ""}</p>
    <p>${x.proposal ? `Closest passing color: <strong>${esc(x.proposal.color)}</strong> (${x.proposal.ratios.map((r) => `${r.ratio}:1 on ${esc(r.bg)}`).join(", ")}). Calculated; a brand decision.` : "No single lightness change passes on all of these backgrounds: it needs a different color per theme, or a background change."}</p>
  </div></li>`).join("")}</ul></section>`;

// ---------- render ----------
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const img64 = (f, type = "image/png") => { try { return `data:${type};base64,${readFileSync(f).toString("base64")}`; } catch { return null; } };
const pathOf = (u) => { try { const x = new URL(u); return x.protocol === "file:" ? x.pathname.split("/").pop() : x.pathname + x.search; } catch { return u; } };
const LABELS = [["tool-verified", "verified", "A tool confirmed it."], ["tool-simulated", "simulated", "A real browser with simulated keys showed it."], ["inferred", "inferred", "Judged from code, markup or a screenshot."], ["needs-human-test", "human", "Needs a person to test it."], ["not-checked", "not", "Not checked, and why."]];
const SEV = ["high", "medium", "low", "unknown"];
const sevOrder = (s) => SEV.indexOf(s);
const count = (pred) => findings.filter(pred).length;
const host = (() => { try { return new URL([...pages.keys()][0]).host || "local files"; } catch { return "local files"; } })();
const title = opts.title || notes.title || `Accessibility review: ${host}`;
const viewports = [...new Set([...pages.values()].flatMap((p) => Object.keys(p.views).map(vpBase)))];
// Pages actually checked: notes findings on "(site-wide)" or an unscanned URL don't count as pages.
const checkedPages = [...pages.values()].filter((p) => Object.keys(p.views).length).length;
const anyScan = [...pages.values()].flatMap((p) => Object.values(p.views)).find((v) => v.scan?.axeVersion)?.scan;
let n = 0;
const tuner = (c, id) => `<div class="tune" data-fg="${c.fg}" data-bg="${c.bg}" data-need="${c.need}">
  <p class="eyebrow">Try a text color</p>
  <p class="sample" style="color:${c.fg};background:${c.bg}">${esc(c.sample)}</p>
  <div class="tune-row"><label for="${id}-r">Text lightness</label><input type="range" id="${id}-r" min="0" max="100" step="0.5"></div>
  <p class="ratio" aria-hidden="true"></p><p class="sr-only" role="status"></p>
  <p class="muted best"></p>
</div>`;

// Illustration (A11Y-01): the sample text as it is and with the closest passing color, plain, blurred
// (low vision) and washed out (glare). SVG text, so the report's own contrast check doesn't flag it.
const simulate = (c) => {
  const pass = closestPassing(c.fg, [{ bg: c.bg, need: c.need }]); if (!pass) return "";
  const sample = (c.sample || "Sample text").slice(0, 34);
  const cell = (fg, filter, label) => `<figure><svg class="sim-svg" viewBox="0 0 260 40" role="img" aria-label="${esc(label)}" style="filter:${filter}"><rect width="260" height="40" fill="${c.bg}"/><text x="10" y="26" font-size="16" font-family="system-ui, sans-serif" fill="${fg}">${esc(sample)}</text></svg></figure>`;
  const row = (fg, who) => [["none", "as it is"], ["blur(1.4px)", "blurred, like low vision"], ["contrast(.55) brightness(1.25)", "washed out, like glare on a phone"]].map(([flt, how]) => cell(fg, flt, `${who}, ${how}`)).join("");
  return `<div class="sim"><p class="eyebrow">What it can look like</p>
    <div class="sim-head" aria-hidden="true"><span></span><span>As it is</span><span>Blurred (low vision)</span><span>Washed out (glare)</span></div>
    <div class="sim-row"><span class="muted">Now ${c.fg}</span>${row(c.fg, `Now, ${c.fg} on ${c.bg}`)}</div>
    <div class="sim-row"><span class="muted">Passing ${pass.color}</span>${row(pass.color, `With ${pass.color} on ${c.bg}`)}</div>
    <p class="muted">An illustration made with blur and fade filters, not a measurement and not a simulation of any eye condition. ${pass.color} is the closest passing color (calculated, ${pass.ratios[0].ratio}:1); changing it is a brand decision.</p></div>`;
};

// ---------- issue pages (references/issues/*.md): plain-language "Understand it" per finding type ----------
// Each page's frontmatter `matches` lists finding kinds (e.g. "axe:color-contrast", "unnamed").
const ISSUES = (() => {
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), "../references/issues");
  const byKind = new Map();
  let files = [];
  try { files = readdirSync(dir).filter((f) => f.endsWith(".md")); } catch { return byKind; }
  for (const file of files) {
    const src = readFileSync(join(dir, file), "utf8");
    const fm = src.match(/^---\n([\s\S]*?)\n---/)?.[1] || "";
    let kinds = [];
    try { kinds = JSON.parse(fm.match(/^matches:\s*(.+)$/m)?.[1] || "[]"); } catch {}
    const title = fm.match(/^title:\s*(.+)$/m)?.[1] || file;
    const section = (name) => src.match(new RegExp(`^## ${name}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m"))?.[1].trim() || "";
    const page = { file, title, who: section("Who it affects"), like: section("What it's like"), fix: section("How to fix"), sources: section("Sources") };
    for (const k of kinds) byKind.set(k, page);
  }
  return byKind;
})();
// Drops "([[framer]] source 2)"-style pointers: they help reviewers, not site owners.
const inline = (t) => esc(t.replace(/\s*\(\[\[[^\]]+\]\] sources? [\d, ]+\)/g, "")).replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/(https:\/\/[^\s)]+)/g, '<a href="$1">$1</a>');
const mdBlock = (md) => md.split(/\n\s*\n/)
  // Drop the authoring notes meant for report builders ("Show it (report idea)", "Hear it (report idea)").
  .filter((b) => !/^\*\*(Show|Hear) it/.test(b.trim()))
  .map((b) => { const lines = b.trim().split("\n"); return lines.every((l) => /^(- |\d+\. )/.test(l)) ? `<ul>${lines.map((l) => `<li>${inline(l.replace(/^(- |\d+\. )/, ""))}</li>`).join("")}</ul>` : `<p>${inline(b.trim())}</p>`; })
  .join("");
// A11Y-14: axe findings with no issue page get a generic "Understand it" built only from authoritative text:
// axe-core's own rule description and W3C's exact WCAG wording from references/wcag/. No new summaries.
const fallbackCount = new Map();
let AXE_META = null;
const axeMeta = (id) => { if (!AXE_META) { AXE_META = new Map(); try { const axe = createRequire(import.meta.url)("axe-core"); for (const r of axe.getRules()) AXE_META.set(r.ruleId, r); } catch {} } return AXE_META.get(id); };
let WCAG = null;
const wcagText = (num) => {
  if (!WCAG) { WCAG = new Map(); const dir = resolve(dirname(fileURLToPath(import.meta.url)), "../references/wcag");
    try { for (const file of readdirSync(dir).filter((x) => /^\d-.*\.md$/.test(x))) {
      const parts = readFileSync(join(dir, file), "utf8").split(/^### /m).slice(1);
      for (const part of parts) { const m = part.match(/^(\d+\.\d+\.\d+) (.+)$/m); if (!m) continue;
        const lines = part.split("\n").slice(1); const body = []; let understanding = null;
        for (const l of lines) { if (/^Understanding: /.test(l)) { understanding = l.slice(15).trim(); break; } if (/^Documented failures:/.test(l)) break; if (l.trim()) body.push(l.trim()); }
        WCAG.set(m[1], { title: m[2].trim(), body, understanding: understanding || (part.match(/^Understanding: (\S+)/m) || [])[1] || null }); } } } catch {} }
  return WCAG.get(num);
};
const genericUnderstand = (f) => {
  const id = f.kind.slice(4), meta = axeMeta(id);
  const crits = [...new Set((f.criterion || "").match(/\d+\.\d+\.\d+/g) || [])].map((n) => [n, wcagText(n)]).filter(([, w]) => w);
  if (!meta && !crits.length) return "";
  fallbackCount.set(id, (fallbackCount.get(id) || 0) + 1);
  const md = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  return `<details class="understand"><summary>Understand it: ${esc(meta?.help || id)}</summary>
    ${meta?.description ? `<p class="eyebrow">What axe checks</p><p>${esc(meta.description)}</p>` : ""}
    ${crits.length ? `<p class="eyebrow">The WCAG rule (W3C's words)</p>${crits.map(([n, w]) => `<p><strong>${esc(n)} ${esc(w.title)}</strong></p>${w.body.length ? `<blockquote class="wq">${w.body.map((l) => /^- /.test(l) ? `<p>• ${md(l.slice(2))}</p>` : /^> /.test(l) ? `<p class="muted">${md(l.slice(2))}</p>` : `<p>${md(l)}</p>`).join("")}</blockquote>` : ""}${w.understanding ? `<p><a href="${esc(w.understanding)}">W3C: Understanding ${esc(n)}</a></p>` : ""}`).join("")}`
      : `<p class="eyebrow">The WCAG rule</p><p>axe tags this rule as best practice: it doesn't map to a WCAG success criterion.</p>`}
    ${/^aria-/.test(id) ? `<p class="muted">For custom widgets (menus, tabs, dialogs), the skill's ARIA pattern pages are in <code>references/apg/</code>.</p>` : ""}
    ${meta?.helpUrl ? `<p><a href="${esc(meta.helpUrl)}">axe rule page (Deque)</a></p>` : ""}
    <p class="muted">No issue page for this yet: this is axe-core's rule description and W3C's text, not a plain-language summary.</p>
  </details>`;
};
const understand = (f) => {
  const p = ISSUES.get(f.kind);
  if (!p) return f.kind?.startsWith("axe:") ? genericUnderstand(f) : "";
  return `<details class="understand"><summary>Understand it: ${esc(p.title.toLowerCase())}</summary>
    ${p.who ? `<p class="eyebrow">Who it affects</p>${mdBlock(p.who)}` : ""}
    ${p.like ? `<p class="eyebrow">What it's like</p>${mdBlock(p.like)}` : ""}
    ${p.fix ? `<p class="eyebrow">How it gets fixed</p>${mdBlock(p.fix)}` : ""}
    <p class="muted">From the skill's page <code>references/issues/${esc(p.file)}</code>: an AI summary of public sources, not yet reviewed by Conor.</p>
    ${p.sources ? `<details><summary>Sources</summary>${mdBlock(p.sources)}</details>` : ""}
  </details>`;
};

// Video frames (A11Y-11): three frames as a flipbook (reuses the motion player), plus a captions preview.
const videoFrames = (f) => { const imgs = f.vframes.map((fr) => ({ at: fr.at, src: img64(fr.file, "image/jpeg") })).filter((x) => x.src); if (!imgs.length) return "";
  const cue = f.cue || (f.kind === "captions" ? "[captions you write]" : null);
  const lab = (x) => f.animSeconds ? `${x.at} s` : `${Math.round(x.at * 100)}%`;
  return `<div class="frames-wrap"><p class="eyebrow">${f.animSeconds ? "The image as it plays" : "What a viewer without sound sees"}</p><div class="frames">${imgs.map((x) => `<figure><img src="${x.src}" alt="${f.animSeconds ? `The animated image about ${x.at} seconds in` : `Video frame at ${Math.round(x.at * 100)}% of its length`}"><figcaption class="muted">${lab(x)}</figcaption></figure>`).join("")}</div>
  <p class="muted">${f.animSeconds ? "Captured in the browser while it played. With the fix (preview): a still poster frame with a play button." : "Look for words already in the picture (burned-in captions) before deciding. Judging these frames is inferred."}</p>
  ${imgs.length > 1 ? '<div class="kp-controls"><button type="button" class="chip fb-play">Play the frames as a clip</button></div><p class="muted fb-status" role="status" aria-live="polite"></p>' : ""}
  ${cue ? `<figure class="capprev"><div><img src="${imgs[0].src}" alt="The first frame with a preview of captions over it"><span>${esc(cue)}</span></div><figcaption class="muted">With captions (preview)</figcaption></figure>` : ""}</div>`; };
// Focus close-ups (A11Y-07): at rest, focused, and an illustration of a clear ring.
const focusPairView = (fp, ring = true) => { const off = img64(fp.off), on = img64(fp.on); if (!off || !on) return "";
  return `<div class="hear-cols fpair"><figure><img src="${off}" alt="The control at rest"><figcaption class="muted">At rest</figcaption></figure><figure><img src="${on}" alt="The control with keyboard focus"><figcaption class="muted">With keyboard focus</figcaption></figure>
  ${ring ? `<figure><div class="fprev"><img src="${off}" alt="The control at rest with an illustrated focus ring drawn around it"><span aria-hidden="true"></span></div><figcaption class="muted">With a clear ring (illustration)</figcaption></figure>` : ""}</div>`; };
// Keyboard path view (A11Y-06): screenshot + markers in % of the page size, a highlight moved by script,
// and the same path as a text list. "With the fix" adds the missed controls in page order (a preview).
const pct = (v, of) => (v / of * 100).toFixed(3) + "%";
const kpathView = (kp, id) => {
  const src = img64(kp.img, "image/jpeg"); if (!src) return "";
  const pos = (b) => `left:${pct(b[0], kp.w)};top:${pct(b[1], kp.h)};width:${pct(Math.max(b[2], 8), kp.w)};height:${pct(Math.max(b[3], 8), kp.h)}`;
  const inPic = (b) => b && b[1] < kp.h;
  const fixed = [...kp.path.map((p) => ({ ...p, fix: false })), ...kp.missed.map((m) => ({ name: m.name, box: m.box, flags: [], fix: true }))].filter((x) => x.box).sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0]);
  const data = { now: kp.path.filter((p) => inPic(p.box)).map((p) => ({ b: p.box, t: `Stop ${p.n}: ${p.name}${p.flags.length ? " (" + p.flags.join(", ") + ")" : ""}` })), fix: fixed.filter((p) => inPic(p.box)).map((p, i) => ({ b: p.box, t: `Stop ${i + 1}: ${p.name}${p.fix ? " (added by the fix)" : ""}` })) };
  return `<div class="kp" id="${id}-kp" data-w="${kp.w}" data-h="${kp.h}" data-steps="${esc(JSON.stringify(data))}">
  <div class="kp-controls"><button type="button" class="say kp-play" data-which="now">Play the Tab walk</button>${kp.missed.length ? '<button type="button" class="say kp-play" data-which="fix">Play with the fix</button>' : ""}<button type="button" class="chip kp-step" data-dir="-1">Previous</button><button type="button" class="chip kp-step" data-dir="1">Next</button></div>
  <p class="kp-status" role="status" aria-live="polite">${kp.path.length} stops. Press Play or Next.</p>
  <div class="kp-scroll" tabindex="0" role="region" aria-label="Screenshot with the Tab path; scroll to see more"><div class="kp-pic" style="aspect-ratio:${kp.w}/${kp.h}"><img src="${src}" alt="Screenshot of the page the Tab walk is drawn on" style="width:100%;display:block">
    ${kp.path.filter((p) => inPic(p.box)).map((p) => `<span class="kmark${p.flags.length ? " kbad" : ""}" style="${pos(p.box)}" aria-hidden="true"><b>${p.n}</b></span>`).join("")}
    ${kp.missed.filter((m) => inPic(m.box)).map((m) => `<span class="kmark kmiss" style="${pos(m.box)}" aria-hidden="true"><b>✕</b></span>`).join("")}
    <span class="khl" hidden aria-hidden="true"></span></div></div>
  <details><summary>The path as a list</summary><ol class="outline">${kp.path.map((p) => `<li>${esc(p.name)}${p.flags.length ? ` <span class="muted">(${esc(p.flags.join(", "))})</span>` : ""}</li>`).join("")}${kp.trap ? `<li class="muted">Then focus loops back to "${esc(kp.trap.at)}" and can't leave (a trap).</li>` : ""}</ol>
  ${kp.missed.length ? `<p class="muted">Not in the path:</p><ul class="outline">${kp.missed.map((m) => `<li>✕ ${esc(m.name)} <span class="muted">(${esc(m.why)})</span></li>`).join("")}</ul>` : ""}
  ${kp.cropped ? '<p class="muted">The screenshot is cut at 9,000 px; stops below it are in the list only.</p>' : ""}</details>
  <p class="muted">Numbered boxes are Tab stops. Dashed boxes with ✕ are controls a keyboard user can't reach. A heavy outline marks a stop with a problem. "With the fix" adds the missed controls in page order: a preview, not a test.</p>
</div>`;
};
// Heading outline (A11Y-09): indented by level, now and (if the reviewer proposed changes) after.
const outlineList = (o) => `<ol class="outline">${o.map((h) => `<li style="margin-left:${(h.level - 1) * 1.1}rem"><span class="lvl">h${h.level}</span> ${esc(h.text || "(empty)")}${h.inLink ? ' <span class="muted">(in a link)</span>' : ""}${h.inSvg ? ' <span class="muted">(in an SVG)</span>' : ""}</li>`).join("")}</ol>`;
const outlineView = (ol) => `<div class="hear-cols"><div><p class="muted">Outline now</p>${outlineList(ol.now)}</div>${ol.proposed ? `<div><p class="muted">Proposed · preview</p>${outlineList(ol.proposed)}</div>` : ""}</div>`;
// "Hear it": speak a finding now and with the proposed fix (S1). Text is always shown too.
const hearList = (lines, notes) => `<ol>${lines.map((l, i) => `<li>${esc(l)}${notes?.[i] ? ` <span class="muted">(${esc(notes[i])})</span>` : ""}</li>`).join("")}</ol>`;
const hearPanel = (f, id) => `<div class="hear"><p class="eyebrow">Hear it</p>
  <div class="hear-cols">
    <div><p class="muted">Now · ${esc(f.label)}</p>${hearList(f.hear.now, f.hear.nowNote)}<button type="button" class="say" ${f.hear.nowLang !== undefined ? ` data-lang="${esc(f.hear.nowLang)}"` : ""}${f.hear.nowTone ? ' data-tone="1"' : ""} data-say="${esc(JSON.stringify(f.hear.now))}">Play now<span class="sr-only">: ${esc(f.title)}</span></button></div>
    ${f.hear.fix ? `<div><p class="muted">With the fix · preview</p>${hearList(f.hear.fix, f.hear.fixNote)}<button type="button" class="say" ${f.hear.fixLang !== undefined ? ` data-lang="${esc(f.hear.fixLang)}"` : ""} data-say="${esc(JSON.stringify(f.hear.fix))}">Play with the fix<span class="sr-only">: ${esc(f.title)}</span></button></div>` : ""}
  </div>
  ${f.hear.voice ? `<p class="muted">${esc(f.hear.voice)} <span class="tag ev-inferred">inferred</span></p>` : ""}
  <p class="muted">Your browser's voice reading text built from the page's accessibility tree. Not VoiceOver or NVDA: real screen readers word this differently. "With the fix" is a preview of the proposed change, not a test of it.</p>
</div>`;

// S2: one fix format for every finding. A fix comes from notes.json "fixes" (the reviewer's) or from a
// tool's own before/after. Each says whether visitors will see or hear the change: those need the owner's
// yes, one by one. Unknown kinds count as visible, to be safe.
const INVISIBLE_KINDS = new Set(["toggle", "lang-mismatch", "axe:html-has-lang", "axe:html-lang-valid", "axe:landmark-one-main", "axe:region", "axe:aria-hidden-focus"]);
const fixIdOf = (sel = "") => (sel.match(/#([\w-]+)\s*$/) || [])[1];
const fixFor = (f) => {
  const own = (notes.fixes || []).find((x) => x.for && (x.for === f.sel || x.for === f.kind || (fixIdOf(x.for) && fixIdOf(x.for) === fixIdOf(f.sel))) && (!x.page || x.page === "(site-wide)" || f.url === x.page || pathOf(f.url) === x.page));
  if (own) return { from: "reviewer", change: own.change, before: own.before ?? f.before, after: own.after, steps: own.steps, where: own.where, verify: own.verify, visible: own.visible ?? !INVISIBLE_KINDS.has(f.kind) };
  if (f.before && f.after) return { from: "tool", before: f.before, after: f.after, visible: !INVISIBLE_KINDS.has(f.kind) };
  return null;
};
const fixView = (x) => `<div class="code fix"><p class="eyebrow">Fix${x.where ? ` (${esc(x.where)})` : ""}${x.from === "reviewer" ? " · proposed by the reviewer" : ""}</p>
  ${x.change ? `<p>${esc(x.change)}</p>` : ""}
  <p class="muted">${x.visible ? "Visitors will see or hear this change, so it needs the owner's yes before it's made." : "Visitors won't notice this change: it fixes what's underneath."}</p>
  ${x.before ? `<p class="eyebrow">Now</p><pre><code>${esc(x.before)}</code></pre>` : ""}${x.after ? `<p class="eyebrow">After</p><pre><code>${esc(x.after)}</code></pre>` : ""}
  ${x.steps?.length ? `<ol>${x.steps.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>` : ""}
  ${x.verify ? `<p class="muted">How to check it worked: ${esc(x.verify)}</p>` : ""}</div>`;
const card = (f) => {
  const id = `f${++n}`; f._id = id;
  const ev = LABELS.find((l) => l[0] === f.label)?.[1] || "not";
  const pic = f.img && img64(f.img);
  return `<article class="card" id="${id}" data-ev="${f.label}" data-sev="${f.severity}" aria-labelledby="${id}-h">
  <div class="card-head"><h3 id="${id}-h">${esc(f.title)}</h3>
    <ul class="tags" aria-label="Details">
      <li class="tag sev-${f.severity}">${esc(f.severity === "unknown" ? "severity unknown" : f.severity)}</li>
      <li class="tag ev-${ev}">${esc(f.label)}</li>
      ${f.criterion ? `<li class="tag plain">${esc(/^\d/.test(f.criterion) ? "WCAG " + f.criterion : f.criterion)}</li>` : ""}
      ${f.viewports?.length ? `<li class="tag plain">${esc(f.viewports.join(" + "))}</li>` : ""}
    </ul></div>
  ${f.detail ? `<p>${esc(f.detail)}</p>` : ""}
  ${f.sampled?.text ? `<p class="muted swatches"><span class="sw" style="background:${esc(f.sampled.background)}" aria-hidden="true"></span>background ${esc(f.sampled.background)} (${f.sampled.backgroundShare}% of pixels) · <span class="sw" style="background:${esc(f.sampled.text)}" aria-hidden="true"></span>text ${esc(f.sampled.text)} · about ${f.sampled.ratio}:1 (sampled, approximate)</p>` : ""}
  ${f.onPages ? `<p class="muted">The same finding on ${f.onPages.length} pages: ${f.onPages.map((u) => esc(pathOf(u))).join(", ")}</p>` : ""}
  ${f.reviewerNote ? `<p><strong>Reviewer:</strong> ${esc(f.reviewerNote.detail || f.reviewerNote.title)}${f.reviewerNote.now && f.reviewerNote.now !== f.reviewerNote.was ? ` <span class="muted">(severity changed from ${esc(f.reviewerNote.was)} to ${esc(f.reviewerNote.now)} by the reviewer)</span>` : ""}</p>` : ""}
  ${pic ? `<figure><img src="${pic}" alt="Close-up of ${esc(f.sel || "the element")} as it appeared in the browser"><figcaption class="muted">Close-up from the browser${f.sel ? `: <code>${esc(f.sel)}</code>` : ""}</figcaption></figure>` : ""}
  ${(() => { const x = fixFor(f); return x ? fixView(x) : f.before ? `<div class="code"><p class="eyebrow">Markup</p><pre><code>${esc(f.before)}</code></pre></div>` : ""; })()}
  ${f.manual ? `<p><strong>Manual check.</strong> ${esc(f.manual)}</p>` : ""}
  ${f.contrast ? tuner(f.contrast, id) + simulate(f.contrast) : ""}
  ${f.frames ? f.frames.map((g) => `<div class="frames-wrap"><p class="eyebrow">With reduced motion on (${esc(g.vp)})</p><div class="frames">${g.list.map((fr) => { const src = img64(fr.file, "image/jpeg"); const c = g.crop; const im = `<img src="${src}" alt="The ${c ? "moving part of the " : ""}page about ${fr.t} seconds after load, with reduced motion on"${c ? ` style="max-width:none;border:0;border-radius:0;width:${(c.vw / c.w * 100).toFixed(2)}%;margin-left:-${(c.x / c.w * 100).toFixed(2)}%;margin-top:-${(c.y / c.w * 100).toFixed(2)}%"` : ""}>`;
    return src ? `<figure>${c ? `<div class="crop" style="aspect-ratio:${c.w.toFixed(0)}/${c.h.toFixed(0)}">${im}</div>` : im}<figcaption class="muted">~${fr.t} s</figcaption></figure>` : ""; }).join("")}</div><p class="muted">${g.crop ? "Cropped to the area that moved. " : ""}Compare the frames: anything in a different place is still moving.</p>${g.list.length > 1 ? `<div class="kp-controls"><button type="button" class="chip fb-play">Play the frames as a clip</button></div><p class="muted fb-status" role="status" aria-live="polite"></p><p class="muted">With the fix (preview): it would hold still, like the first frame.</p>` : ""}</div>`).join("") : ""}
  ${f.more ? `<p class="muted">${esc(f.more)}</p>` : ""}
  ${f.focusPair ? focusPairView(f.focusPair, f.kind !== "focus-obscured") : ""}
  ${f.vframes?.length ? videoFrames(f) : ""}
  ${f.vshots?.length ? videoFrames({ kind: "anim", vframes: f.vshots.map((x) => ({ at: x.at, file: x.file })), animSeconds: true }) : ""}
  ${f.kpath ? kpathView(f.kpath, id) : ""}
  ${f.outline ? outlineView(f.outline) : ""}
  ${f.hear ? hearPanel(f, id) : ""}
  ${f.typing ? typingFrames(f.typing) : ""}
  ${understand(f)}
</article>`;
};

// R9: page summaries (heading outlines, clean keyboard paths) aren't problems: keep them out of the findings
// list and counts. The same tool finding on several pages becomes one site-wide card listing the pages.
const summaries = [];
for (let i = findings.length - 1; i >= 0; i--) { const f = findings[i];
  if ((f.kind === "heading-outline" && !f.outline?.proposed) || (f.kind === "keyboard-path" && f.severity === "low" && !f.reviewerNote)) { summaries.unshift(f); findings.splice(i, 1); } }
{
  const groups = new Map();
  for (const f of findings) { if (f.kind === "note" || f.url === "(site-wide)" || f.kpath || f.outline) continue; const vague = !/[.#\[]/.test((f.sel || "").split(/\s+/).pop()); // a bare "img" is many elements: tell them apart by detail
    const k = [f.kind, f.sel || "", f.title, f.keyExtra || "", vague && typeof f.detail === "string" ? f.detail : ""].join("|"); (groups.get(k) || groups.set(k, []).get(k)).push(f); }
  for (const list of groups.values()) {
    const urls = [...new Set(list.map((f) => f.url))]; if (urls.length < 2) continue;
    const merged = { ...list[0], key: "site|" + list[0].key, url: "(site-wide)", viewports: [...new Set(list.flatMap((f) => f.viewports || []))], onPages: urls };
    for (const f of list) findings.splice(findings.indexOf(f), 1);
    findings.push(merged);
    if (!pages.has("(site-wide)")) pages.set("(site-wide)", { url: "(site-wide)", views: {} });
  }
}
// Page order: site.json's order if there is one, otherwise most high-severity findings first.
const order = siteInfo ? siteInfo.pages.map((r) => r.url) : null;
const highs = (u) => findings.filter((f) => f.url === u && f.severity === "high").length;
const pageList = [...pages.values()].sort((a, b) => order ? (order.indexOf(a.url) + 1 || 999) - (order.indexOf(b.url) + 1 || 999) : highs(b.url) - highs(a.url));
const pageSections = pageList.map((p, i) => {
  const fs = findings.filter((f) => f.url === p.url).sort((a, b) => sevOrder(a.severity) - sevOrder(b.severity));
  const top = Object.values(p.views).find((v) => v.scan?.topScreenshot)?.scan.topScreenshot;
  const pic = top && img64(top);
  const k = Object.values(p.views).find((v) => v.explore)?.explore?.keyboard;
  const stats = [k ? `${k.totalStops} Tab stops` : null, ...Object.entries(p.views).map(([vp, v]) => v.scan && !v.scan.error ? `axe on ${vpName(vp)}: ${v.scan.counts.violations} rule(s) failed` : null)].filter(Boolean).join(" · ");
  return `<section class="page" aria-labelledby="p${i}">
  <h2 id="p${i}"><code>${esc(pathOf(p.url))}</code></h2>
  <p class="muted">${esc(p.url)}${stats ? " · " + esc(stats) : ""}</p>
  ${pic ? `<details><summary>Screenshot of the top of the page</summary><img class="thumb" src="${pic}" alt="Top of ${esc(pathOf(p.url))} as loaded in the browser"></details>` : ""}
  ${fs.length ? fs.map(card).join("\n") : `<p class="none">The tools found nothing to list on this page. That doesn't make it accessible; see "Still needs a person".</p>`}
  ${(() => { const sm = summaries.filter((f) => f.url === p.url); return sm.length ? `<details class="sums"><summary>Page summaries (${sm.length}): not problems</summary>${sm.map((f) => card(f).replace('class="card"', 'class="card summary-card"')).join("\n")}</details>` : ""; })()}
  <p class="none empty-filter" hidden>No findings on this page match the filter.</p>
</section>`;
}).join("\n");

// ---------- action list (top of the report) ----------
// Shaped by Brown, Communicating Design ch. 12, and the IDEALS checklist (pratt-knowledge wiki):
// state the aim, lead with conclusions, keep each observation apart from its fix, group fixes by
// who acts, and give what went well its own place. Readers act on elements, not tools, so findings
// about the same element from different tools become one action that keeps every label.
const ownerMd = (md = "") => md.split("\n").filter((l) => !/SKILL\.md|agent path/i.test(l)).join("\n").replace(/\s*\[\d+(?:,\s*\d+)*\]/g, "").replace(/\s*\((?:sources?|source) [\d, ]+\)/g, "");
const firstBlock = (md = "") => mdBlock(ownerMd(md).split(/\n\s*\n/).find((b) => b.trim() && !/^\*\*(Show|Hear) it/.test(b.trim())) || "");
const firstSentence = (md = "") => inline((ownerMd(md).replace(/\n/g, " ").match(/^.*?[.!?](\s|$)/) || [md])[0].trim().replace(/^[-*]\s*/, ""));
const clip = (t = "", n = 240) => { t = String(t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t; };
const roleOf = (f) => /^<a\b/i.test(f.before || "") ? "link" : /^<button\b/i.test(f.before || "") || /role="button"/.test(f.before || "") ? "button" : "control";
const thingOf = (f) => { const t = textOf(f.before || ""); return t ? `"${t.length > 40 ? t.slice(0, 40) + "…" : t}"` : ""; };
const NAME_KINDS = /^(axe:(link-name|button-name|aria-command-name|input-button-name)|unnamed|vague-name|emoji-name)$/;
const plainTitle = (f) => {
  if (f.kind === "note") return f.title;
  if (f.reviewerNote?.title) return f.reviewerNote.title;   // the reviewer's words lead when they wrote some
  if (NAME_KINDS.test(f.kind)) return `The ${thingOf(f)} ${roleOf(f)} has no name a screen reader can say`.replace(/\s+/g, " ");
  if (f.kind === "axe:color-contrast") return `Text is too faint to read${f.contrast?.sample ? `: "${f.contrast.sample.slice(0, 40)}"` : ""}`;
  if (f.kind === "axe:page-has-heading-one") return "The page has no main heading";
  if (f.kind === "keyboard-path" && f.kpath) { const bad = [...f.kpath.path.filter((s) => s.flags.length).map((s) => s.name === "(no name)" ? [`the ${s.role === "a" ? "link" : s.role || "control"} has no name`, ...s.flags.filter((x) => x !== "no name")].join(", ") : `"${s.name}": ${s.flags.join(", ")}`), ...f.kpath.missed.map((m) => `"${m.name}" (${m.why})`)];
    return `${f.kpath.trap ? "Keyboard focus gets stuck. " : ""}On the keyboard path: ${bad.join("; ") || "see the evidence"}`; }
  if (f.kind === "alt-quality") return /file ?name/i.test(f.detail || "") ? "An image's description is a file name" : /characters/i.test(f.detail || "") ? "A very long image description" : f.title;
  if (f.kind === "axe:image-alt") return "An image has no description";
  return f.title;
};
// One line to act on; the full code and builder steps open on request (Brown p. 283: fixes must not bury findings).
const fixParts = (f, group) => {
  const said = [f, ...group].map((x) => x.kind === "note" ? x.fix : x.reviewerNote?.fix).find(Boolean);
  if (said) return { line: esc(said), more: "" };
  const own = fixFor(f);
  if (own?.change) return { line: esc(own.change), more: own.steps?.length ? `<ol>${own.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "" };
  // Builder motion settings (like Framer's Reduced Motion) don't reach GIF frames, so animated images get their own line.
  if (group.some((x) => x.kind === "anim-image")) return { line: "Swap each GIF for a still image with a play button, or for a video with visible pause controls.", more: "<ul><li>A video lets people pause, and it's usually far smaller than the GIF.</li><li>If it must stay a GIF, make it stop within 5 seconds and offer a way to replay it.</li></ul>" };
  const g = group.find((x) => x.contrast) || f;
  if (g.contrast) { const cg = contrastGroups.find((c) => c.fg === g.contrast.fg.toLowerCase()); const best = cg?.proposal;
    return { line: best ? `Darken the text to <strong>${esc(best.color)}</strong> (${best.ratios.map((r) => `${r.ratio}:1 on ${esc(r.bg)}`).join(", ")}). Calculated. It changes your brand colour, so it's your call.` : `Raise the contrast to at least ${esc(g.contrast.need)}:1.`, more: (cg?.styles.size === 1 ? `<p>Every element here uses the text style <code>${esc([...cg.styles][0])}</code>, so one style edit covers them.</p>` : "") + (hasThemes ? `<p><strong>This site has more than one theme.</strong> The colour above is calculated for this theme only, and may fail in the other. Use a theme colour token if the site has one, and test the change in every theme with <code>css-check.mjs</code> before publishing.</p>` : "") }; }
  const p = ISSUES.get(f.kind) || group.map((x) => ISSUES.get(x.kind)).find(Boolean);
  if (p?.fix) { const lines = ownerMd(p.fix).split("\n").filter((l) => /^(- |\d+\. )/.test(l.trim()));
    const pick = lines.find((l) => (anyScan?.platform?.name || "").toLowerCase() && l.toLowerCase().includes(String(anyScan.platform.name).toLowerCase())) || lines[0] || "";
    return { line: inline(pick.replace(/^\s*(- |\d+\. )/, "")), more: firstBlock(p.fix) }; }
  return { line: "", more: "" };
};
const evOrder = (l) => LABELS.findIndex((x) => x[0] === l);
const HUMAN_ONLY = new Set(["needs-human-test", "not-checked"]);
const CONTENT_KINDS = /^(motion|motion-load|motion-scroll|anim-image|anim-image-short|video|audio|autoplay|axe:video-caption|axe:audio-caption)/;
const GROUPS = [["quick", "Quick fixes", "Small changes to names, colours, alt text and markup. Most take minutes in your editor."], ["content", "Content decisions", "Choices about what's on the page, like moving images and media. They need your judgment more than a setting."]];
const groupOf = (a) => a.g.map((f) => f.group).find(Boolean) || (a.g.some((f) => CONTENT_KINDS.test(f.kind)) ? "content" : "quick");
const pngSize = (file) => { try { const b = readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; } catch { return null; } };
const pageShot = (url) => { const p = pages.get(url); if (!p) return null;
  const v = Object.entries(p.views).find(([vp, v]) => vpBase(vp) === "desktop" && !vp.includes("§") && v.scan?.screenshot && v.scan?.pageSize)?.[1];
  const px = v && pngSize(v.scan.screenshot);
  return v ? { file: v.scan.screenshot, size: px ? { w: v.scan.pageSize.w, h: px.h * v.scan.pageSize.w / px.w } : v.scan.pageSize } : null; };
// One element, however a tool wrote its selector: "button.framer-x" (keyboard pass) and ".framer-x" (axe).
// Scans of a second theme (--themes) exist: a calculated colour may pass in one theme and fail in the other.
const hasThemes = [...pages.values()].some((p) => Object.keys(p.views).some((k) => /§.*(dark|theme|toggle|after-clicks)/i.test(k)));
const lastSel = (f) => (f.sel || "").split(/\s+/).pop().replace(/^[a-z][\w-]*(?=[.#])/i, "");
const isReadableCloseup = (f) => f.kind === "contrast-undecided" && /^Judged from a screenshot: readable/i.test(f.detail || "");
// Element boxes from the desktop scan data, by selector, so any card with a selector can be pinned,
// including reviewer findings and tool cards whose own record had no box.
const toBox = (b) => Array.isArray(b) ? (b.length >= 2 ? { x: b[0], y: b[1], w: b[2], h: b[3] } : null) : b && typeof b.x === "number" ? b : null;
const boxIndex = new Map();
for (const [url, p] of pages) {
  const m = new Map(), v = Object.entries(p.views).find(([vp]) => vpBase(vp) === "desktop" && !vp.includes("§"))?.[1];
  const walk = (o, d) => { if (!o || typeof o !== "object" || d > 8) return;
    if (typeof o.sel === "string" && o.box) { const b = toBox(o.box); const had = m.get(o.sel);
      if (b) m.set(o.sel, had === undefined || (had && Math.abs(had.x - b.x) < 2 && Math.abs(had.y - b.y) < 2) ? b : null); }   // null: one selector, several places
    for (const k in o) walk(o[k], d + 1); };
  walk(v, 0); boxIndex.set(url, m);
}
const boxFor = (url, sel) => { const m = boxIndex.get(url); if (!m || !sel) return null;
  if (m.has(sel)) return m.get(sel);
  const ls = lastSel({ sel }); if (!/[.#\[]/.test(ls)) return null;
  const hits = [...m].filter(([k, b]) => b && lastSel({ sel: k }) === ls);
  return hits.length === 1 ? hits[0][1] : null; };   // only when the selector names one place
const checkByHand = [];
const groupsByKey = new Map();
// When one axe rule fails on many elements of a page, the owner gets one action for all of them, not a card each.
// Every element keeps its own evidence card below.
const MANY_AT = 6;
const ruleCount = new Map();
for (const f of findings) if (f.kind.startsWith("axe:") && !HUMAN_ONLY.has(f.label)) ruleCount.set(f.url + "|" + f.kind, (ruleCount.get(f.url + "|" + f.kind) || 0) + 1);
const isMany = (f) => f.kind.startsWith("axe:") && !f.reviewerNote?.title && (ruleCount.get(f.url + "|" + f.kind) || 0) >= MANY_AT;
for (const f of findings) {
  if (isReadableCloseup(f)) continue;                       // judged readable: evidence only, not a fix
  if (HUMAN_ONLY.has(f.label)) { checkByHand.push(f); continue; }
  // Group only on a selector that names one element (a class or id). A bare "img" or a note with no
  // selector would merge unrelated problems on the same page.
  const ls = lastSel(f), one = /[.#\[]/.test(ls);
  const k = f.reviewerNote?.title ? `${f.url}|note|${f.reviewerNote.title}`   // one reviewer note over several tool cards = one fix
    : isMany(f) ? `${f.url}|many|${f.kind}`
    : f.url + "|" + (one ? ls : `${f.sel || ""}|${f.title}`) + "|" + (ISSUES.get(f.kind)?.file || f.kind);
  (groupsByKey.get(k) || groupsByKey.set(k, []).get(k)).push(f);
}
const acts = [...groupsByKey.values()].map((g) => {
  g.sort((a, b) => evOrder(a.label) - evOrder(b.label));
  const lead = g.find((f) => f.kind === "note") || g.find((f) => f.reviewerNote?.title) || g.find((f) => f.kind.startsWith("axe:")) || g[0];
  const box = g.map((f) => f.boxes?.desktop).find(Boolean) || findings.find((x) => x.url === lead.url && lead.sel && lastSel(x) === lastSel(lead) && x.boxes?.desktop)?.boxes.desktop
    || g.map((f) => boxFor(f.url, f.sel)).find(Boolean);
  const rated = g.filter((f) => (f.kind === "note" && f.severity) || f.reviewerNote?.now);   // the reviewer's task rating wins over the tools'
  const sev = (rated.length ? rated : g).map((f) => f.severity).sort((a, b) => sevOrder(a) - sevOrder(b))[0];
  const toolSev = g.map((f) => f.reviewerNote?.now && f.reviewerNote.was !== f.reviewerNote.now ? f.reviewerNote.was : null).find(Boolean);
  // Rated for the task: the reviewer wrote this finding, or set a severity on the tool card (SKILL.md step 7).
  const byTask = g.some((f) => (f.kind === "note" && f.severity) || f.reviewerNote?.now);
  const many = g.every((f) => isMany(f) && f.kind === g[0].kind) ? g.length : 0;
  return { g, lead, box, sev, toolSev, byTask, many, url: lead.url, labels: [...new Set(g.map((f) => f.label))].sort((a, b) => evOrder(a) - evOrder(b)) };
}).sort((a, b) => sevOrder(a.sev) - sevOrder(b.sev) || evOrder(a.labels[0]) - evOrder(b.labels[0]));
for (const a of acts) a.group = groupOf(a);
let actionN = 0;
for (const [key] of GROUPS) for (const a of acts.filter((x) => x.group === key)) a.n = ++actionN;
const multiPage = new Set(acts.map((a) => a.url)).size > 1 || pages.size > 1;
const whereOf = (a) => a.url === "(site-wide)" ? "every page" : pathOf(a.url);
const actCard = (a) => { const fx = fixParts(a.lead, a.g); const p = a.g.map((f) => ISSUES.get(f.kind)).find(Boolean);
  const saw = a.lead.reviewerNote?.detail || a.lead.detail || a.g.find((f) => f.detail)?.detail || "";
  return `<li class="act" id="a${a.n}"><span class="num sev-${a.sev}" aria-hidden="true">${a.n}</span><div class="act-body">
    <h3>${esc(plainTitle(a.lead))}${a.many ? `, and ${a.many - 1} more like it` : ""}</h3>
    ${multiPage ? `<p class="muted where">${esc(whereOf(a))}</p>` : ""}
    <dl class="shape">
      ${saw ? `<dt>What I saw</dt><dd>${esc(clip(saw))}</dd>` : ""}
      ${p?.who ? `<dt>Who it affects</dt><dd>${firstSentence(p.who)}</dd>` : ""}
      <dt>Fix</dt><dd>${fx.line || "No fix written yet. Ask your agent to propose one."}${fx.more ? `<details class="steps"><summary>Steps</summary>${fx.more}</details>` : ""}</dd>
    </dl>
    <ul class="tags" aria-label="How it was found">${a.labels.map((l) => `<li class="tag ev-${LABELS.find((x) => x[0] === l)?.[1] || "not"}">${esc(l)}</li>`).join("")}<li class="tag sev-${a.sev}">${esc(a.sev === "unknown" ? "severity unknown" : a.sev)}${a.byTask ? (a.sev === "unknown" ? "" : " for the task") + (a.toolSev ? ` <span class="muted">(tool said ${esc(a.toolSev)})</span>` : "") : ` <span class="muted">(tool's rating, not rated for the task)</span>`}</li>${a.lead.criterion && /^\d/.test(a.lead.criterion) ? `<li class="tag plain">WCAG ${esc(a.lead.criterion)}</li>` : ""}</ul>
    <p class="muted">Evidence: ${(() => { const seen = {}; const shown = a.many ? a.g.slice(0, 8) : a.g; return shown.map((f) => { let t = (multiPage ? pathOf(f.url) + " " : "") + (f.viewports || []).join(" + ") || "details"; seen[t] = (seen[t] || 0) + 1; if (seen[t] > 1) t += ` (${seen[t]})`; return f._id ? `<a href="#${f._id}">${esc(t)}</a>` : esc(t); }).join(" · ") + (a.g.length > shown.length ? ` · and ${a.g.length - shown.length} more in the evidence below` : ""); })()}</p>
  </div></li>`; };
let pinOpen = false;
const pinMaps = [...pages.keys()].filter((u) => u !== "(site-wide)").map((url) => { const shot = pageShot(url), src = shot && img64(shot.file); if (!src) return "";
  const mine = acts.map((a) => ({ ...a, box: a.url === url ? a.box : a.url === "(site-wide)" ? a.g.map((f) => boxFor(url, f.sel)).find(Boolean) : null })).filter((a) => a.box);
  if (multiPage && !mine.length) return "";
  const open = multiPage && !pinOpen ? (pinOpen = true) : false;
  const pins = mine.map((a) => `<a class="pin sev-${a.sev}" href="#a${a.n}" style="left:${pct(a.box.x, shot.size.w)};top:${pct(a.box.y, shot.size.h)}" aria-label="Fix ${a.n}: ${esc(plainTitle(a.lead))}">${a.n}</a>`).join("");
  const fig = `<figure class="pinmap"><div class="pinscroll"><div class="pinwrap"><img src="${src}" alt="${esc(pathOf(url))} as the scan saw it, with numbered pins on the problems. The numbers match the fixes.">${pins}</div></div></figure>`;
  return multiPage ? `<details class="pinpage"${open ? " open" : ""}><summary><code>${esc(pathOf(url))}</code> <span class="muted">${mine.length} pinned</span></summary>${fig}</details>` : fig; }).join("");
const actionView = !acts.length
  ? `<section class="actions" aria-labelledby="act-h"><h2 id="act-h">Nothing the tools could confirm</h2><p>The scan, keyboard pass and motion check found no problem they could confirm. That doesn't make the site accessible. Most problems need a person, so start with the hand checks below.</p></section>`
  : `<section class="actions" aria-labelledby="act-h"><h2 id="act-h">${acts.length} thing${acts.length === 1 ? "" : "s"} to fix</h2>
  <p class="muted">Severity is what each problem does to the task${notes.aim ? " in the aim" : ""}. High: some people can't finish it. Medium: they finish with real trouble, or miss something it depends on. Low: friction.${acts.some((a) => !a.byTask) ? ` ${acts.filter((a) => !a.byTask).length} still carr${acts.filter((a) => !a.byTask).length === 1 ? "ies" : "y"} only the tool's rating.` : ""}</p>
  ${pinMaps ? `<div class="pins"><p class="muted">Where they are. Numbers match the fixes. Problems with no single spot have no pin.</p>${pinMaps}</div>` : ""}
  ${GROUPS.map(([key, name, blurb]) => { const list = acts.filter((a) => a.group === key); return list.length ? `<section class="act-group" aria-labelledby="g-${key}"><h3 id="g-${key}" class="group-h">${esc(name)} <span class="muted">${list.length}</span></h3><p class="muted">${esc(blurb)}</p><ol class="act-list">${list.map(actCard).join("")}</ol></section>` : ""; }).join("")}
</section>`;
// What went well (IDEALS: balance the positive and the negative). Facts the tools can stand behind, plus the reviewer's.
const wentWell = (() => { const out = [...(notes.wentWell || [])].map((t) => ({ t, label: "reviewer" }));
  const ex = [...pages.values()].flatMap((p) => Object.entries(p.views).filter(([vp]) => !vp.includes("§")).map(([, v]) => v.explore?.keyboard).filter(Boolean));
  if (ex.length && ex.every((k) => !k.trap)) out.push({ t: `No keyboard traps on any page checked (${ex.length} runs).`, label: "tool-simulated" });
  if (ex.length && ex.every((k) => !(k.noVisibleFocus || []).length)) out.push({ t: "Every Tab stop showed a visible focus indicator.", label: "tool-simulated" });
  if (ex.length && ex.every((k) => !(k.notReached || []).length)) out.push({ t: "Tab reached every control the pass found.", label: "tool-simulated" });
  const sc = [...pages.values()].flatMap((p) => Object.values(p.views).map((v) => v.scan).filter((s) => s && !s.error));
  if (sc.length && sc.every((s) => s.language?.declared && !s.language?.mismatch)) out.push({ t: "Page language is set and matches the text on every page.", label: "tool-verified" });
  return out; })();
const wentWellView = wentWell.length ? `<section aria-labelledby="well-h" class="well"><h2 id="well-h">What went well</h2><ul>${wentWell.map((w) => `<li>${esc(w.t)} <span class="tag ${w.label === "reviewer" ? "plain" : "ev-" + (LABELS.find((x) => x[0] === w.label)?.[1] || "not")}">${esc(w.label)}</span></li>`).join("")}</ul></section>` : "";
// Critique walkthrough (Week 4-5 decks: audit vs critique): one person doing the task, step by step.
const wt = notes.walkthrough;
const walkView = wt?.steps?.length ? `<section aria-labelledby="walk-h" class="walk"><h2 id="walk-h">${esc(wt.title || "Walking the task")}</h2>
  ${wt.who || wt.task ? `<p>${wt.who ? `<strong>${esc(wt.who)}</strong>` : ""}${wt.who && wt.task ? " · " : ""}${esc(wt.task || "")}</p>` : ""}
  <ol class="walk-steps">${wt.steps.map((s) => { const r = s.result === "stuck" ? ["stuck", "Stuck"] : s.result === "ok" ? ["ok", "Works"] : ["unsure", "Not sure"];
    return `<li class="ws ws-${r[0]}"><span class="ws-r">${r[1]}</span> ${esc(s.text)}${s.label ? ` <span class="tag ev-${LABELS.find((x) => x[0] === s.label)?.[1] || "not"}">${esc(s.label)}</span>` : ""}${/^\d+$/.test(String(s.fix ?? "")) ? ` <a href="#a${esc(s.fix)}">See fix ${esc(s.fix)}</a>` : ""}${s.detail || (s.fix && !/^\d+$/.test(String(s.fix))) ? `<br><span class="muted">${esc(s.detail || s.fix)}</span>` : ""}</li>`; }).join("")}</ol>
  ${wt.note ? `<p class="muted">${esc(wt.note)}</p>` : ""}</section>` : `<section aria-labelledby="walk-h" class="walk"><h2 id="walk-h">Walking the task</h2><p class="muted">No walkthrough was written for this review. Every review should follow one person through the task, step by step (SKILL.md step 8).</p></section>`;
if (!wt?.steps?.length) noteWarnings.push(`no "walkthrough" in the notes. Every review needs one: one person doing the task, step by step.`);
// "top" items are strings or { text, fix }: fix names a finding's title (or a tool kind), and links to its action.
const actFor = (ref) => ref && acts.find((a) => a.g.some((f) => f.title === ref || f.reviewerNote?.title === ref || f.kind === ref || plainTitle(f) === ref));
const topItems = (notes.top || []).map((t) => { const o = typeof t === "string" ? { text: t } : t; const a = actFor(o.fix);
  if (o.fix && !a) noteWarnings.push(`"top" item names fix "${o.fix}", which matched no card.`);
  if (!o.fix) noteWarnings.push(`"top" item "${String(o.text).slice(0, 50)}" has no "fix", so it can't link to its card.`);
  return { text: o.text, a }; });
const keyLine = `<p class="muted key">How each finding was found: ${LABELS.map(([l, c, d]) => `<span class="tag ev-${c}">${esc(l)}</span> ${esc(d.replace(/\.$/, ""))}`).join(" · ")}.</p>`;
const startHere = topItems.length ? `<section aria-labelledby="top-h" class="start"><h2 id="top-h">Start here</h2><ol class="top">${topItems.map((t) => `<li>${esc(t.text)}${t.a ? ` <a href="#a${t.a.n}">See fix ${t.a.n}</a>` : ""}</li>`).join("")}</ol>
  <p class="muted">These ${topItems.length} come first. Below them: ${acts.length} thing${acts.length === 1 ? "" : "s"} to fix in all, and at the bottom, the ${findings.length} evidence cards they came from.</p>${keyLine}</section>` : keyLine;

const needsHuman = notes.needsHuman || [
  "A screen reader pass (VoiceOver, NVDA or TalkBack) through the main tasks.",
  "Zoom to 200% and large system text.",
  "Whether names, alt text and link text make sense in context.",
  "Real keyboard use: does the focus order make sense?",
];

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<style>
:root{--bg:#f6f7f9;--surface:#fff;--fg:#16181d;--muted:#4d5461;--line:#d9dde4;--accent:#1f4fd1;--accent-ink:#fff;
--sev-high:#b3261e;--sev-medium:#8a5a00;--sev-low:#3e6b2f;--sev-unknown:#5b5f6b;
--ev-verified:#0b6e4f;--ev-simulated:#1f4fd1;--ev-inferred:#7a4cc2;--ev-human:#a3471b;--ev-not:#5b5f6b;--chip-bg:#eef1f6;
--body:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#111318;--surface:#1a1d24;--fg:#eceef2;--muted:#a8afbd;--line:#2e333d;--accent:#8fb0ff;--accent-ink:#0d1220;
--sev-high:#ff8a80;--sev-medium:#f0b84a;--sev-low:#9ccc84;--sev-unknown:#aab0bd;--ev-verified:#5fd4a8;--ev-simulated:#8fb0ff;--ev-inferred:#c6a6ff;--ev-human:#ffa47a;--ev-not:#aab0bd;--chip-bg:#232833;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#111318;--surface:#1a1d24;--fg:#eceef2;--muted:#a8afbd;--line:#2e333d;--accent:#8fb0ff;--accent-ink:#0d1220;
--sev-high:#ff8a80;--sev-medium:#f0b84a;--sev-low:#9ccc84;--sev-unknown:#aab0bd;--ev-verified:#5fd4a8;--ev-simulated:#8fb0ff;--ev-inferred:#c6a6ff;--ev-human:#ffa47a;--ev-not:#aab0bd;--chip-bg:#232833;color-scheme:dark}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--fg);font:400 16px/1.55 var(--body);margin:0}
.wrap{grid-template-columns:minmax(0,1fr);max-width:900px;margin:0 auto;padding-block:40px 80px;padding-inline:max(16px,env(safe-area-inset-left,0px)) max(16px,env(safe-area-inset-right,0px));display:grid;gap:36px}
h1,h2,h3{margin:0;line-height:1.2;text-wrap:balance}
h1{font-size:clamp(1.7rem,4vw,2.3rem);font-weight:750}
h2{font-size:1.3rem}h3{font-size:1.05rem;font-weight:600;min-width:0;overflow-wrap:anywhere}
p{margin:0;max-width:68ch}code{font-family:var(--mono);font-size:.88em}a{color:var(--accent)}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-radius:4px}
.eyebrow{font:600 .75rem/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:4px 0}
.muted{color:var(--muted);font-size:.9rem;overflow-wrap:anywhere}
header{display:grid;gap:10px}
.top{display:grid;gap:10px;padding-left:1.4rem;margin:0}.top li{padding-left:4px}
.summary{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:.92rem;color:var(--muted);padding:0;margin:0;list-style:none}
.summary strong{color:var(--fg)}
.filters{display:grid;gap:10px;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{font:600 .85rem/1 var(--body);border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:999px;padding:10px 14px;min-height:44px;cursor:pointer;display:inline-flex;align-items:center;gap:8px}
.chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.chip[aria-pressed="false"]{text-decoration:line-through}
#count{font-size:.95rem;font-weight:600}
section.page{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.card{grid-template-columns:minmax(0,1fr);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:18px;display:grid;gap:12px;min-width:0}
.card-head{display:grid;gap:8px}
.tags{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:0}
.tag{font:600 .74rem/1 var(--mono);padding:6px 8px;border-radius:5px;background:var(--chip-bg);border-left:4px solid var(--c,var(--line))}
.sev-high{--c:var(--sev-high)}.sev-medium{--c:var(--sev-medium)}.sev-low{--c:var(--sev-low)}.sev-unknown{--c:var(--sev-unknown)}
.ev-verified{--c:var(--ev-verified)}.ev-simulated{--c:var(--ev-simulated)}.ev-inferred{--c:var(--ev-inferred)}.ev-human{--c:var(--ev-human)}.ev-not{--c:var(--ev-not)}
figure{margin:0;display:grid;gap:6px}
figure img,.thumb{max-width:100%;height:auto;border:1px solid var(--line);border-radius:6px;background:#fafafa;justify-self:start}
.thumb{margin-top:8px}
pre{margin:0;background:var(--chip-bg);border-radius:6px;padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.9rem}
details summary{cursor:pointer;color:var(--accent);font-weight:600;min-height:44px;display:flex;align-items:center}
.hear{display:grid;gap:8px;border:1px dashed var(--line);border-radius:8px;padding:12px}.hear-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}.hear-cols>div{display:grid;gap:6px;align-content:start;min-width:0}.hear ol{margin:0;padding-left:1.3rem;font-family:var(--mono);font-size:.88rem;overflow-wrap:anywhere}.say{font:600 .9rem var(--body);min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:var(--accent-ink);cursor:pointer;justify-self:start}
.sim{display:grid;gap:8px}.sim-head,.sim-row{display:grid;grid-template-columns:7rem repeat(3,minmax(0,1fr));gap:8px;align-items:center;font-size:.8rem}.sim-row figure{margin:0}.sim-svg{width:100%;height:auto;border:1px solid var(--line);border-radius:4px;display:block}@media (max-width:560px){.sim-head{display:none}.sim-row{grid-template-columns:repeat(3,minmax(0,1fr))}.sim-row>span{grid-column:1/-1}}
.cfix{list-style:none;margin:0;padding:0;display:grid;gap:10px}.cfix li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:14px}.cfix li>div{display:grid;gap:4px;min-width:0}.swatch{width:28px;height:28px;border-radius:6px;border:1px solid var(--line)}
.outline{list-style:none;margin:0;padding:0;display:grid;gap:3px;font-size:.92rem}.outline li{overflow-wrap:anywhere}.lvl{font:600 .75rem var(--mono);color:var(--muted);margin-right:4px}
.kp{display:grid;gap:10px}.kp-controls{display:flex;flex-wrap:wrap;gap:8px}.kp-status{font-weight:600}.kp-scroll{max-height:70vh;overflow:auto;border:1px solid var(--line);border-radius:8px}.kp-pic{position:relative;width:100%}.kmark{position:absolute;border:2px solid #1f4fd1;border-radius:4px;box-sizing:border-box}.kmark b{position:absolute;top:-11px;left:-11px;background:#1f4fd1;color:#fff;font:700 11px/20px var(--mono);min-width:20px;height:20px;border-radius:10px;text-align:center}.kmark.kbad{border:4px double #b3261e}.kmark.kbad b{background:#b3261e}.kmark.kmiss{border:3px dashed #b3261e}.kmark.kmiss b{background:#b3261e}.khl{position:absolute;outline:4px solid #f0b400;outline-offset:3px;border-radius:4px;box-shadow:0 0 0 9999px rgba(0,0,0,.25);transition:all .35s}@media (prefers-reduced-motion:reduce){.khl{transition:none}}
.fpair figure img{max-width:100%}.fprev{position:relative;display:block;width:max-content;max-width:100%}.fprev img{display:block;max-width:100%;height:auto}.fprev span{position:absolute;inset:11px;outline:3px solid #1f4fd1;outline-offset:2px;border-radius:3px}
.capprev div{position:relative;display:block;width:max-content;max-width:100%}.capprev img{display:block;max-width:100%;height:auto}.capprev span{position:absolute;left:8%;right:8%;bottom:8%;background:#000000;color:#ffffff;font:600 14px/1.3 system-ui,sans-serif;padding:4px 8px;text-align:center;border-radius:3px}
.sw{display:inline-block;width:14px;height:14px;border:1px solid var(--line);border-radius:3px;vertical-align:-2px;margin-right:4px}
.card p{overflow-wrap:anywhere}
.wq{margin:0;padding:4px 12px;border-left:3px solid var(--line);display:grid;gap:4px}
.understand{border-top:1px solid var(--line);padding-top:4px}.understand .eyebrow{margin-top:10px}.understand[open]{display:grid;gap:8px}.understand ul{margin:0;padding-left:1.3rem}.understand p,.understand li{overflow-wrap:anywhere}
.none{color:var(--muted);font-style:italic}
.tune{display:grid;gap:8px;border:1px dashed var(--line);border-radius:8px;padding:12px}
.sample{padding:12px;border-radius:6px;border:1px solid var(--line);font-size:1rem}
.tune-row{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}.tune-row input{flex:1 1 200px;min-height:44px;accent-color:var(--accent)}
.ratio{font:600 .95rem/1.3 var(--mono)}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.frames{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px}
.frames-wrap{display:grid;gap:6px}
.crop{overflow:hidden;border:1px solid var(--line);border-radius:6px;background:#fff}.crop img{display:block}
.actions{display:grid;gap:18px}
.pinmap{margin:0;display:grid;gap:6px}.pinscroll{border:1px solid var(--line);border-radius:10px;overflow:auto;background:#fff;max-height:70vh}.pinwrap{position:relative}
.pinwrap img{display:block;width:100%;height:auto}
.pin{position:absolute;transform:translate(-70%,-70%);width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 .95rem/1 var(--body);color:#fff;text-decoration:none;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)}
.pin.sev-high,.num.sev-high{background:#b3261e}.pin.sev-medium,.num.sev-medium{background:#8a5a00}.pin.sev-low,.num.sev-low{background:#3e6b2f}.pin.sev-unknown,.num.sev-unknown{background:#5b5f6b}
.act-list{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.act{display:grid;grid-template-columns:36px minmax(0,1fr);gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px;scroll-margin-top:16px}
.act:target{outline:3px solid var(--accent)}
.num{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:#fff;font:700 .95rem/1 var(--body)}
.act-body{display:grid;gap:8px}.act-body h3{font-size:1.1rem}
.k{font:600 .72rem/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-right:6px}
dl.shape{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:6px 14px;margin:0}dl.shape dt{font:600 .72rem/1.9 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}dl.shape dd{margin:0}
@media (max-width:560px){dl.shape{grid-template-columns:minmax(0,1fr)}dl.shape dd{margin-bottom:6px}}
details.steps{margin-top:6px}details.steps summary{cursor:pointer;color:var(--accent);font-size:.9rem}details.steps ul,details.steps ol{margin:6px 0 0;padding-left:1.2rem}
.where{margin-top:-4px}.aim{font-size:1.05rem}
.start{display:grid;gap:12px;background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:10px;padding:18px}
.act-group{display:grid;gap:10px}.group-h{font-size:1.15rem}
.pins{display:grid;gap:8px}details.pinpage summary{cursor:pointer;min-height:36px}
.well ul,.walk-steps{margin:0;padding-left:1.2rem;display:grid;gap:8px}.well,.walk{display:grid;gap:10px}
.ws-r{font:700 .75rem/1 var(--mono);text-transform:uppercase;letter-spacing:.05em;padding:3px 7px;border-radius:4px;margin-right:6px;color:#fff}
.ws-ok .ws-r{background:#0b6e4f}.ws-stuck .ws-r{background:#b3261e}.ws-unsure .ws-r{background:#5b5f6b}
.hand{display:grid;gap:10px}.hand ul{margin:0;padding-left:1.2rem;display:grid;gap:6px}
details.evidence{border-top:1px solid var(--line);padding-top:20px}
details.evidence>summary{cursor:pointer;font-weight:650;font-size:1.15rem;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;min-height:44px}
.evidence-body{display:grid;gap:36px;margin-top:20px}
dl.legend{display:grid;grid-template-columns:max-content 1fr;gap:8px 14px;margin:0}dl.legend dd{margin:0}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
</style></head>
<body><main class="wrap">
<header>
  <p class="eyebrow">Accessibility review</p>
  <h1>${esc(title)}</h1>
  <p class="muted">${esc(new Date().toISOString().slice(0, 10))} · ${checkedPages} page(s) · ${esc(viewports.join(" and "))}${anyScan ? ` · axe-core ${esc(anyScan.axeVersion)}` : ""} · headless Chromium</p>
  ${notes.aim ? `<p class="aim"><span class="k">Aim</span> ${esc(notes.aim)}</p>` : ""}
  <p>Each fix says how it was found. The tools can't show that a site is accessible, so the hand checks matter too.</p>
</header>
${startHere}
${walkView}
${actionView}
${wentWellView}
<section aria-labelledby="hand-h" class="hand"><h2 id="hand-h">Check these by hand</h2>
<p class="muted">The tools couldn't decide these. A person needs to look.</p>
<ul>${(() => { const lines = [], byRule = new Map();   // one line per needs-review rule and page, however many elements
  for (const f of checkByHand) { const k = f.kind.startsWith("axe-incomplete:") ? f.url + "|" + f.kind : null;
    if (k && byRule.has(k)) { byRule.get(k).n++; continue; } const o = { f, n: 1 }; if (k) byRule.set(k, o); lines.push(o); }
  return lines.map(({ f, n }) => `<li>${esc(f.title)}${n > 1 ? ` <span class="muted">(${n} elements)</span>` : ""}${f._id ? ` <a href="#${f._id}" class="muted">evidence</a>` : ""}</li>`).join(""); })()}${needsHuman.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
<details class="evidence" id="evidence"><summary><span>All the evidence</span> <span class="muted">${findings.length} cards from the scan, keyboard pass and motion check</span></summary>
<div class="evidence-body">
${contrastFixes()}
<section aria-labelledby="sum-h" style="display:grid;gap:10px"><h2 id="sum-h">Summary</h2>
<ul class="summary">${SEV.map((s) => `<li><strong>${count((f) => f.severity === s)}</strong> ${s === "unknown" ? "severity unknown" : s}</li>`).join("")}</ul>
<ul class="summary">${LABELS.map(([l]) => `<li><strong>${count((f) => f.label === l)}</strong> ${l}</li>`).join("")}</ul></section>
<section class="filters" aria-labelledby="filter-h">
  <h2 id="filter-h" class="eyebrow">Filter findings</h2>
  <div class="chips" role="group" aria-label="Evidence label">${LABELS.map(([l]) => `<button type="button" class="chip" data-filter="ev" data-value="${l}" aria-pressed="true">${l} (${count((f) => f.label === l)})</button>`).join("")}</div>
  <div class="chips" role="group" aria-label="Severity">${SEV.map((s) => `<button type="button" class="chip" data-filter="sev" data-value="${s}" aria-pressed="true">${s === "unknown" ? "severity unknown" : s} (${count((f) => f.severity === s)})</button>`).join("")}</div>
  <p id="count" role="status" aria-live="polite">Showing all ${findings.length} findings.</p>
  <p id="say-status" class="sr-only" role="status"></p>
</section>
${pageSections}
</div></details>
<section aria-labelledby="legend-h" style="display:grid;gap:10px"><h2 id="legend-h">What the labels mean</h2>
<dl class="legend">${LABELS.map(([l, , d]) => `<dt><code>${l}</code></dt><dd>${d}</dd>`).join("")}</dl></section>
${fallbackCount.size ? `<section aria-labelledby="fallback-h" style="display:grid;gap:10px"><h2 id="fallback-h">Rules with no issue page yet</h2><p>These findings got a generic "Understand it" built from axe's own description and W3C's WCAG text. Rules that keep showing up are the next issue pages to write.</p><ul>${[...fallbackCount].sort((a, b) => b[1] - a[1]).map(([id, n]) => `<li><code>${esc(id)}</code> ×${n}</li>`).join("")}</ul></section>` : ""}
</main>
<script>
// Links into the evidence open it first.
const openEvidence = () => { const t = location.hash && document.querySelector(location.hash); const d = t && t.closest("details.evidence"); if (d && !d.open) { d.open = true; t.scrollIntoView(); } };
addEventListener("hashchange", openEvidence); openEvidence();
const on = { ev: new Set(${JSON.stringify(LABELS.map((l) => l[0]))}), sev: new Set(${JSON.stringify(SEV)}) };
const sayStatus = document.getElementById("say-status");
document.querySelectorAll(".say[data-say]").forEach((b) => b.addEventListener("click", () => {
  if (!("speechSynthesis" in window)) { if (sayStatus) sayStatus.textContent = "This browser can't speak. The text is shown above the button."; return; }
  speechSynthesis.cancel();
  const lines = JSON.parse(b.dataset.say);
  let tone = null;
  if (b.dataset.tone) { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 330; g.gain.value = 0.12; o.connect(g); g.connect(ac.destination); o.start(); tone = ac; } catch (e) {} }
  lines.forEach((l, i) => { const u = new SpeechSynthesisUtterance(l); if (b.dataset.lang !== undefined) { if (b.dataset.lang) u.lang = b.dataset.lang; } else u.lang = "en-US"; if (i === lines.length - 1) u.onend = () => { if (tone) tone.close(); if (sayStatus) sayStatus.textContent = "Done."; }; speechSynthesis.speak(u); });
  if (sayStatus) sayStatus.textContent = "Speaking.";
}));
document.querySelectorAll(".kp").forEach((kp) => {
  const steps = JSON.parse(kp.dataset.steps), W = +kp.dataset.w, H = +kp.dataset.h;
  const hl = kp.querySelector(".khl"), status = kp.querySelector(".kp-status"), scroller = kp.querySelector(".kp-scroll");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let which = "now", i = -1, timer = null;
  const show = () => { const s = steps[which][i]; if (!s) return; const [x, y, w, h] = s.b;
    Object.assign(hl.style, { left: (x / W * 100) + "%", top: (y / H * 100) + "%", width: (Math.max(w, 8) / W * 100) + "%", height: (Math.max(h, 8) / H * 100) + "%" }); hl.hidden = false;
    status.textContent = s.t + " · " + (i + 1) + " of " + steps[which].length + (which === "fix" ? " (with the fix, preview)" : "");
    const top = y / H * scroller.scrollHeight; if (top < scroller.scrollTop || top > scroller.scrollTop + scroller.clientHeight - 60) scroller.scrollTo({ top: Math.max(0, top - 80), behavior: reduce ? "auto" : "smooth" }); };
  const stop = () => { clearInterval(timer); timer = null; };
  kp.querySelectorAll(".kp-play").forEach((b) => b.addEventListener("click", () => { stop(); which = b.dataset.which; i = 0; show();
    if (reduce) { status.textContent += " · Reduced motion is on: use Next to step."; return; }
    timer = setInterval(() => { if (i >= steps[which].length - 1) { stop(); status.textContent += " · End of the walk."; return; } i++; show(); }, 900); }));
  kp.querySelectorAll(".kp-step").forEach((b) => b.addEventListener("click", () => { stop(); i = Math.min(Math.max(i + Number(b.dataset.dir), 0), steps[which].length - 1); show(); }));
});
document.querySelectorAll(".fb-play").forEach((b) => b.addEventListener("click", () => {
  const wrap = b.closest(".frames-wrap"), figs = [...wrap.querySelectorAll(".frames figure")], st = wrap.querySelector(".fb-status");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { st.textContent = "Reduced motion is on, so the clip doesn't play. Compare the frames side by side."; return; }
  let n = 0; const show = (k) => { figs.forEach((f, j) => { f.hidden = j !== k; }); st.textContent = "Playing: frame " + (k + 1) + " of " + figs.length; };
  show(0);
  const t = setInterval(() => { n++; if (n >= figs.length * 3) { clearInterval(t); figs.forEach((f) => { f.hidden = false; }); st.textContent = "Done. All frames shown again."; return; } show(n % figs.length); }, 700);
}));
const cards = [...document.querySelectorAll(".card:not(.summary-card)")];
function apply() {
  let shown = 0;
  for (const c of cards) { const ok = on.ev.has(c.dataset.ev) && on.sev.has(c.dataset.sev); c.hidden = !ok; if (ok) shown++; }
  for (const s of document.querySelectorAll("section.page")) {
    const has = s.querySelector(".card"), vis = s.querySelector(".card:not([hidden])");
    s.querySelector(".empty-filter").hidden = !has || !!vis;
  }
  document.getElementById("count").textContent = shown === cards.length ? "Showing all " + cards.length + " findings." : "Showing " + shown + " of " + cards.length + " findings.";
}
// Contrast tuner: keeps hue and saturation, changes lightness, shows the WCAG ratio.
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (rgb) => { const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l * 100]; }
function hsl2rgb(h, s, l) { l /= 100; if (!s) return [l, l, l].map((v) => Math.round(v * 255)); const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255)); }
const toHex = (rgb) => "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
for (const t of document.querySelectorAll(".tune")) {
  const bg = hex2rgb(t.dataset.bg), need = +t.dataset.need, [h, s, l0] = rgb2hsl(hex2rgb(t.dataset.fg));
  const range = t.querySelector("input"), sample = t.querySelector(".sample"), out = t.querySelector(".ratio"), status = t.querySelector("[role=status]");
  const text = (L) => { const rgb = hsl2rgb(h, s, L), r = ratio(rgb, bg); return { hex: toHex(rgb), r, msg: toHex(rgb) + " on " + t.dataset.bg + ": " + r.toFixed(2) + ":1, " + (r >= need ? "meets" : "below") + " " + need + ":1" }; };
  const show = () => { const x = text(+range.value); sample.style.color = x.hex; out.textContent = x.msg; range.setAttribute("aria-valuetext", x.msg); };
  range.addEventListener("input", show); range.addEventListener("change", () => { status.textContent = text(+range.value).msg; });
  // Closest passing color: the smallest change in lightness, darker or lighter.
  let best = null; for (let d = 0; d <= 100 && !best; d += 0.5) for (const L of [l0 - d, l0 + d]) if (L >= 0 && L <= 100 && !best && text(L).r >= need) best = { L, ...text(L) };
  // Start at the passing color, so this page doesn't repeat the failure. The close-up above shows the original.
  range.value = (best ? best.L : l0).toFixed(1); show();
  t.querySelector(".best").textContent = (best ? "Starts at the closest passing color (calculated): " + best.hex + " at " + best.r.toFixed(2) + ":1. " : "No lightness of this hue passes on this background. ") + "The original is " + t.dataset.fg + " at " + text(l0).r.toFixed(2) + ":1; drag toward it to compare. If this is a brand color, changing it changes the palette.";
}
for (const b of document.querySelectorAll("[data-filter]")) b.addEventListener("click", () => {
  const set = on[b.dataset.filter], v = b.dataset.value, now = b.getAttribute("aria-pressed") !== "true";
  b.setAttribute("aria-pressed", String(now)); now ? set.add(v) : set.delete(v); apply();
});
</script>
</body></html>`;

const out = resolve(opts.out || join(statSync(resolve(opts.inputs[0])).isDirectory() ? resolve(opts.inputs[0]) : dirname(resolve(opts.inputs[0])), "report.html"));
writeFileSync(out, html);
if (opts.findings) writeFileSync(resolve(opts.findings), JSON.stringify(findings.map((f) => ({ key: f.key, url: f.url, viewports: f.viewports, kind: f.kind, sel: f.sel || null, title: f.title, severity: f.severity, label: f.label, criterion: f.criterion || null, detail: typeof f.detail === "string" ? f.detail.slice(0, 300) : null })), null, 1));
for (const w of noteWarnings) console.log(`   note: ${w}`);
if (fallbackCount.size) console.log(`   No issue page yet (generic Understand it): ${[...fallbackCount].map(([id, n]) => `${id} ×${n}`).join(", ")}`);
console.log(`Report: ${findings.length} findings on ${checkedPages} page(s) · ${(html.length / 1024).toFixed(0)} KB`);
for (const s of SEV) console.log(`   ${s}: ${count((f) => f.severity === s)}`);
console.log(`-> ${out}`);

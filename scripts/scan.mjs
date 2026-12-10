#!/usr/bin/env node
// Runs axe-core on one or more URLs in headless Chromium.
// Writes full JSON per URL, a screenshot per URL, and prints a short summary.
//
// Usage:
//   node scan.mjs <url> [<url> ...] [--out DIR] [--mobile] [--dark] [--wait MS] [--click SELECTOR ...] [--tags a,b]
//   then: node compare.mjs before.json after.json
//
// Exit codes: 0 scan ran (with or without violations), 1 bad usage,
// 2 dependencies missing, 3 every URL failed to load.

import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const CHALLENGE_TITLES = [/just a moment/i, /attention required/i, /access denied/i, /verify you are human/i, /security check/i];

const DEFAULT_TAGS =["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function parseArgs(argv) {
  const opts = { urls: [], out: "app/scans", mobile: false, wait: 1500, tags: DEFAULT_TAGS };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out") opts.out = argv[++i];
    else if (a === "--mobile") opts.mobile = true;
    else if (a === "--dark") opts.dark = true;
    else if (a === "--wait") opts.wait = Number(argv[++i]);
    else if (a === "--click") (opts.clicks ||= []).push(argv[++i]);
    else if (a === "--tags") opts.tags = argv[++i].split(",").map((t) => t.trim()).filter(Boolean);
    else if (a === "-h" || a === "--help") opts.help = true;
    else if (a.startsWith("--")) { console.error(`Unknown option: ${a}`); process.exit(1); }
    else opts.urls.push(a);
  }
  return opts;
}

function slug(url) {
  // Readable names: host + path for web URLs, parent folder + file name for file:// URLs.
  try {
    const u = new URL(url);
    if (u.protocol === "file:") url = u.pathname.split("/").filter(Boolean).slice(-2).join("-");
    else url = u.host + u.pathname;
  } catch {}
  return url.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(-80).replace(/^-/, "") || "page";
}

// A hint at the site builder, from markers in the page. Framer and Squarespace markers were checked on real sites (2026-11-06); the others are common markers, not yet checked. Evidence is recorded so
// Claude can say why it thinks so. Unknown means plain code or an unlisted builder.
const PLATFORMS = [
  ["framer", [/<meta[^>]+name="generator"[^>]+content="Framer/i, /framerusercontent\.com/i, /data-framer-component-type/i]],
  ["squarespace", [/Static\.SQUARESPACE_CONTEXT/, /static1\.squarespace\.com/i, /assets\.squarespace\.com/i, /squarespace-cdn\.com/i]],
  ["webflow", [/<meta[^>]+name="generator"[^>]+content="Webflow/i, /data-wf-site=/i]],
  ["wix", [/<meta[^>]+name="generator"[^>]+content="Wix/i, /static\.wixstatic\.com/i]],
  ["wordpress", [/<meta[^>]+name="generator"[^>]+content="WordPress/i, /\/wp-content\//i]],
  ["shopify", [/cdn\.shopify\.com/i]],
];
async function detectPlatform(page) {
  let html = "";
  try { html = (await page.content()).slice(0, 400000); } catch { return { name: "unknown", evidence: [] }; }
  for (const [name, res] of PLATFORMS) {
    const evidence = res.filter((re) => re.test(html)).map((re) => re.source);
    if (evidence.length) return { name, evidence };
  }
  return { name: "unknown", evidence: [] };
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help || opts.urls.length === 0) {
  console.log("Usage: node scan.mjs <url> [<url> ...] [--out DIR] [--mobile] [--dark] [--wait MS] [--click CSS-SELECTOR ...] [--tags a,b]\n  Defaults: --out app/scans, --wait 1500 (ms), light color scheme, desktop 1280x800, WCAG 2.0–2.2 A/AA tags (plus label-in-name and the heading rules).");
  process.exit(opts.help ? 0 : 1);
}

let chromium, devices, AxeBuilder;
try {
  ({ chromium, devices } = await import("playwright"));
  ({ default: AxeBuilder } = await import("@axe-core/playwright"));
} catch {
  console.error("SCAN_SETUP_NEEDED: the scan dependencies are not installed.");
  console.error(`Run once:  cd "${here}" && npm run setup`);
  process.exit(2);
}

const outDir = resolve(opts.out);
mkdirSync(outDir, { recursive: true });

let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  console.error("SCAN_SETUP_NEEDED: Playwright can't start its browser. The installed packages and the downloaded browser may not match.");
  console.error(`Run once:  cd "${here}" && npm run setup`);
  console.error(String(e.message || e).split("\n")[0]);
  process.exit(2);
}

const stamp = new Date().toISOString();
let loaded = 0;

for (const url of opts.urls) {
  const base = join(outDir, `${slug(url)}${opts.mobile ? "-mobile" : ""}${opts.dark ? "-dark" : ""}${opts.clicks ? "-after-clicks" : ""}`);
  // A fresh context per URL, so cookies and saved state (a theme, a dismissed banner) don't carry over.
  // --dark: the browser asks for dark mode (prefers-color-scheme: dark), as a phone or laptop set to dark would.
  const context = await browser.newContext({ ...(opts.mobile ? devices["iPhone 13"] : { viewport: { width: 1280, height: 800 } }), colorScheme: opts.dark ? "dark" : "light" });
  const page = await context.newPage();
  const report = { url, scannedAt: stamp, viewport: opts.mobile ? "iPhone 13" : "1280x800", colorScheme: opts.dark ? "dark" : "light", tags: opts.tags,
    command: ["node", "scan.mjs", url, ...(opts.mobile ? ["--mobile"] : []), ...(opts.dark ? ["--dark"] : []), ...(opts.wait !== 1500 ? ["--wait", String(opts.wait)] : []), ...(opts.clicks || []).flatMap((c) => ["--click", c])].join(" ") };
  try {
    const resp = await page.goto(url, { waitUntil: "load", timeout: 30000 });
    report.httpStatus = resp ? resp.status() : null;
    await page.waitForTimeout(opts.wait);
    // Optional: click through to a state (open a dialog, trigger an error) before scanning.
    if (opts.clicks) {
      report.clicks = [];
      for (const sel of opts.clicks) {
        try { await page.click(sel, { timeout: 5000 }); await page.waitForTimeout(600); report.clicks.push({ selector: sel, ok: true }); }
        catch (e) { report.clicks.push({ selector: sel, ok: false, error: String(e.message || e).split("\n")[0] }); }
      }
    }
    report.finalUrl = page.url();
    report.title = await page.title();
    report.platform = await detectPlatform(page);
    await page.screenshot({ path: `${base}.png`, fullPage: true });
    report.screenshot = `${base}.png`;
    await page.screenshot({ path: `${base}-top.png` });
    report.topScreenshot = `${base}-top.png`;

    // Never scan an error page or a bot challenge as if it were the app.
    if (report.httpStatus && report.httpStatus >= 400) {
      throw new Error(`HTTP ${report.httpStatus}: page did not load normally, so it was not scanned`);
    }
    if (CHALLENGE_TITLES.some((re) => re.test(report.title))) {
      throw new Error(`Blocked by a bot check ("${report.title}"), so it was not scanned. Use a local or staging URL instead.`);
    }

    // label-content-name-mismatch (2.5.3 Label in Name) is an experimental axe rule, off by default.
    // It's turned on here; the report marks its results as coming from an experimental rule (A11Y-03).
    // .options() replaces withTags' runOnly, so the tag filter is passed here explicitly.
    // Builder UI the owner can't change (Framer's editor bar and "Made in Framer" badge) is left out of
    // axe, as it already is from every other check. Found in the first Framer agent-path run (2026-11-09).
    const BUILDER_UI = ["[id^='__framer-editorbar']", "[id^='__framer-badge']"];
    report.excluded = { builderUi: BUILDER_UI };
    const withoutBuilder = (b) => BUILDER_UI.reduce((x, sel) => x.exclude(sel), b);
    const results = await withoutBuilder(new AxeBuilder({ page }))
      .options({ runOnly: { type: "tag", values: opts.tags }, rules: { "label-content-name-mismatch": { enabled: true } } }).analyze();
    // Best-practice rules aren't WCAG-tagged, so the tag filter above never runs them (A11Y-09). Run a chosen set
    // separately; the report labels them best practice, not WCAG failures. Chosen from Russ Weakley's rule pages
    // (scripts/bench) and a probe of 11 live Framer sites (2026-12-10): these caught real problems the scan missed
    // (nameless dialogs and tree items, role conflicts) and fired on none of the 11 home pages. Left out: region
    // (8 of 11 sites, 198 elements, template structure the owner can't change), the landmark rules (same), and
    // experimental rules such as focus-order-semantics (7 sites, 86 elements: worth its own check, not here).
    const BEST_PRACTICE_RULES = ["heading-order", "page-has-heading-one", "empty-heading",
      "aria-dialog-name", "aria-treeitem-name", "aria-text", "presentation-role-conflict", "aria-allowed-role",
      "label-title-only", "image-redundant-alt", "empty-table-header", "table-duplicate-name", "scope-attr-valid",
      "tabindex", "accesskeys", "skip-link"];
    try { const bp = await withoutBuilder(new AxeBuilder({ page })).withRules(BEST_PRACTICE_RULES).analyze();
      for (const v of bp.violations) if (!results.violations.some((x) => x.id === v.id)) results.violations.push(v);
      for (const v of bp.incomplete) if (!results.incomplete.some((x) => x.id === v.id)) results.incomplete.push(v);
    } catch {}
    report.axeVersion = results.testEngine?.version;
    report.counts = {
      violations: results.violations.length,
      violationNodes: results.violations.reduce((n, v) => n + v.nodes.length, 0),
      incomplete: results.incomplete.length,
      passes: results.passes.length,
    };
    // Keep violations and "incomplete" (axe could not decide: these are needs-human-test).
    const trim = (r) => ({
      id: r.id, impact: r.impact, help: r.help, helpUrl: r.helpUrl, tags: r.tags,
      // Keep every failing element (up to 200, for file size): at 15, real pages lost most of their failures
      // (52 images with no alt on one pilot site, 15 shown), and failures that appeared after a click.
      nodes: r.nodes.slice(0, 200).map((n) => ({ target: n.target, html: n.html.slice(0, 300), summary: n.failureSummary })),
      nodeCount: r.nodes.length,
    });
    report.violations = results.violations.map(trim);
    report.incomplete = results.incomplete.map(trim);
    // Where each element sits on the full-page screenshot, so the report can pin it (action list).
    // Page coordinates in CSS pixels; pageSize is the document size the full-page screenshot shows.
    try {
      const firstSel = (n) => (Array.isArray(n.target) ? n.target[0] : n.target);
      const all = [...report.violations, ...report.incomplete];
      const geo = await page.evaluate((sels) => {
        const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width || r.height ? { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } : null; };
        const one = (s) => { try { return box(document.querySelector(s)); } catch { return null; } };
        return {
          pageSize: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
          boxes: Object.fromEntries(sels.map((s) => [s, one(s)])),
        };
      }, [...new Set(all.flatMap((v) => v.nodes.map(firstSel)).filter((s) => typeof s === "string"))]);
      report.pageSize = geo.pageSize;
      for (const v of all) for (const n of v.nodes) { const b = geo.boxes[firstSel(n)]; if (b) n.box = b; }
    } catch {}
    // Close-ups: the first 3 elements of each violated rule (up to 24 in all), so the
    // report can show what failed. Then contrast axe couldn't decide (text over images,
    // gradients, overlaps), so the reviewer can judge it by eye: always `inferred`.
    let shots = 0;
    for (const [ri, rule] of report.violations.entries()) for (const [ni, n] of rule.nodes.slice(0, 3).entries()) {
      if (shots >= 24) break;
      const r = await closeUp(page, n.target.join(" "), `${base}-v${ri + 1}-${ni + 1}.png`);
      if (r.file) { n.shot = r.file; shots++; } else n.shotError = r.error;
    }
    const cc = results.incomplete.find((r) => r.id === "color-contrast");
    if (cc) {
      report.contrastShots = [];
      for (const [i, n] of cc.nodes.slice(0, 12).entries()) {
        const shot = { target: n.target.join(" "), text: n.html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
          why: (n.any || []).map((c) => c.message).join(" ").slice(0, 200), label: "inferred", judgment: "not judged yet",
          reason: (n.any || []).map((c) => c.data?.messageKey).find(Boolean) || null }; // e.g. bgOverlap, bgImage, bgGradient
        const r = await closeUp(page, shot.target, `${base}-contrast-${i + 1}.png`);
        if (r.file) shot.sampled = await sampleColors(context, r.file); // R5: the colors actually in the image
        if (r.text) shot.text = r.text;
        if (r.file) shot.file = r.file;
        else { shot.error = r.error; shot.judgment = "not-checked: no close-up saved. Judge it from the full-page screenshot, or mark it not-checked."; }
        report.contrastShots.push(shot);
      }
      if (cc.nodes.length > 12) report.contrastShotsNote = `${cc.nodes.length - 12} more not captured (only the first 12).`;
    }

    // ---------- form fields and their labels (A11Y-04) ----------
    // Where each field's name comes from. axe accepts a placeholder as a name, so placeholder-only
    // fields pass the scan; they're flagged here (inferred). Forms are never submitted.
    report.fields = await page.evaluate(() => {
      const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
      const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
      const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
      const spoken = (el) => { const t = (el.getAttribute("type") || "").toLowerCase(), tag = el.tagName.toLowerCase(), role = el.getAttribute("role");
        return tag === "select" || role === "combobox" ? "combo box" : t === "checkbox" ? "check box" : t === "radio" ? "radio button" : t === "range" ? "slider" : "edit text"; };
      const out = [];
      for (const el of document.querySelectorAll("input, select, textarea, [role=textbox], [role=combobox], [role=searchbox]")) {
        const t = (el.getAttribute("type") || "").toLowerCase();
        if (["hidden", "submit", "button", "reset", "image"].includes(t) || !shown(el) || el.closest("[id^='__framer-editorbar']")) continue;
        // Label text without the control itself (a <select> inside its <label> would add its options).
        const labelText = clean([...(el.labels || [])].map((l) => { const c = l.cloneNode(true); c.querySelectorAll("input, select, textarea").forEach((x) => x.remove()); return c.textContent; }).join(" "));
        const labelledby = clean((el.getAttribute("aria-labelledby") || "").split(/\s+/).map((id) => document.getElementById(id)?.innerText || "").join(" "));
        const aria = clean(el.getAttribute("aria-label")), title = clean(el.getAttribute("title")), placeholder = clean(el.getAttribute("placeholder"));
        const source = labelText ? "label" : labelledby ? "aria-labelledby" : aria ? "aria-label" : title ? "title" : placeholder ? "placeholder" : "none";
        out.push({ sel: sel(el), id: el.id || null, nameAttr: el.getAttribute("name"), type: t || el.tagName.toLowerCase(), spoken: spoken(el), source,
          name: labelText || labelledby || aria || title || placeholder || "", placeholder, required: el.required || el.getAttribute("aria-required") === "true",
          html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].slice(0, 200) });
      }
      return { label: "inferred", count: out.length, list: out, placeholderOnly: out.filter((f) => f.source === "placeholder"), hiddenOnly: out.filter((f) => f.source === "aria-label" || f.source === "title") };
    });

    // ---------- page language (A11Y-05) ----------
    // Declared lang vs the language the text is actually in, from common-word counts across 7 languages.
    // Inferred: it only reports a mismatch when the text clearly reads as another language.
    {
      const text = await page.evaluate(() => (document.querySelector("main") || document.body).innerText.slice(0, 4000));
      const declared = await page.evaluate(() => document.documentElement.getAttribute("lang"));
      const WORDS = {
        en: "the and of to in is that for it with as was on are be this by we you not or from at have they which but",
        es: "el la de que y en los se del las un por con no una su para es al lo como más pero sus le ya o fue este hasta",
        fr: "le la les de des et en un une du que qui dans pour pas sur au avec ce il est son par plus ne se",
        de: "der die und in den von zu das mit sich des auf für ist im dem nicht ein eine als auch es an werden aus er",
        pt: "o a de que e do da em um para é com não uma os no se na por mais as dos como mas foi ao ele das",
        it: "il di che è e la per un in non una sono mi ho lo ma ti le si ha con cosa questo da io gli",
        nl: "de en van het een in is dat op te zijn met voor niet aan er als ook maar om dan bij uit",
      };
      const sets = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, new Set(v.split(" "))]));
      const tokens = (text.toLowerCase().match(/\p{L}+/gu) || []);
      const hits = Object.fromEntries(Object.keys(sets).map((k) => [k, tokens.filter((t) => sets[k].has(t)).length]));
      const ranked = Object.entries(hits).sort((a, b) => b[1] - a[1]);
      const total = ranked.reduce((n, [, v]) => n + v, 0);
      const [top, topHits] = ranked[0] || [null, 0];
      const share = total ? topHits / total : 0;
      const confident = topHits >= 15 && share >= 0.45 && (ranked[1] ? topHits >= ranked[1][1] * 1.8 : true);
      const sentence = (text.replace(/\s+/g, " ").match(/[^.!?]{40,200}[.!?]/) || [text.replace(/\s+/g, " ").slice(0, 160)])[0].trim();
      const primary = (declared || "").toLowerCase().split("-")[0] || null;
      report.language = { label: "inferred", declared, detected: confident ? top : null, words: topHits, share: Math.round(share * 100) / 100, sample: sentence,
        mismatch: !!(confident && primary && primary !== top) };
    }

    // ---------- heading outline (A11Y-09) ----------
    // The headings a screen reader user can list and jump between, in order, plus structure checks.
    // Read from the DOM in a real browser; the checks beyond axe's are inferred.
    report.headings = await page.evaluate(() => {
      const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && (!el.checkVisibility || el.checkVisibility());
      const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
      const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
      const all = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6, [role=heading]")].filter((el) => !el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']"));
      const visible = all.filter(shown);
      const outline = visible.map((el) => {
        const level = Number(el.getAttribute("aria-level")) || Number(el.tagName.slice(1)) || 2;
        const text = clean(el.innerText || el.textContent).slice(0, 160);
        // Flag only short labels (3 words or fewer) that are a link's whole text, like a footer "Email"
        // link marked as a heading. A linked project or article title in the heading list is useful.
        const link = el.closest("a[href], button");
        return { level, text, sel: sel(el), inLink: !!link && clean(link.innerText) === text && text.split(/\s+/).length <= 3, inSvg: !!el.closest("svg"),
          sentence: text.length > 80 || /[.!?]$/.test(text), html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].slice(0, 200) };
      });
      const sizes = [...document.querySelectorAll("p")].filter(shown).map((p) => parseFloat(getComputedStyle(p).fontSize)).sort((a, b) => a - b);
      const body = sizes.length ? sizes[Math.floor(sizes.length / 2)] : parseFloat(getComputedStyle(document.body).fontSize);
      const lookalikes = [];
      for (const el of document.querySelectorAll("p, div, span")) {
        if (lookalikes.length >= 10) break;
        if (!shown(el) || el.closest("h1, h2, h3, h4, h5, h6, [role=heading], a, button, svg, nav, [id^='__framer-editorbar']")) continue;
        if ([...el.children].some((c) => !["BR", "STRONG", "B", "EM", "I", "SPAN"].includes(c.tagName))) continue;
        const text = clean(el.innerText); if (!text || text.length > 60 || /[.!?,]$/.test(text) || text.split(" ").length > 8) continue;
        const letters = (text.match(/\p{L}/gu) || []).length; if (letters < 3 || letters < text.replace(/\s/g, "").length / 2) continue; // dates, numbers, symbols
        const cs = getComputedStyle(el); const size = parseFloat(cs.fontSize);
        if (size >= body * 1.4 && Number(cs.fontWeight) >= 600 && !el.querySelector("p, div")) lookalikes.push({ sel: sel(el), text, size: Math.round(size), body: Math.round(body), html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].slice(0, 200) });
      }
      const h1s = outline.filter((h) => h.level === 1).length;
      return { label: "inferred", count: outline.length, hiddenCount: all.length - visible.length, h1Count: h1s, outline, lookalikes };
    });

    // ---------- images and their alt text (A11Y-02) ----------
    // Every image on the page, with its alt, nearby caption and a crop (first 20), so the reviewer
    // can judge the alt and draft a better one. Quality checks are inferred: only a person knows
    // why an image is there.
    const imgs = await page.evaluate(() => {
      const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
      const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
      const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
      const out = []; let i = 0;
      for (const el of document.querySelectorAll("img, [role=img], input[type=image]")) {
        if (!shown(el) || el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']") || (el.getAttribute("role") === "img" && el.closest("img, [role=img]") !== el)) continue;
        el.dataset.a11yImg = String(i);
        const fig = el.closest("figure")?.querySelector("figcaption");
        const near = clean(fig?.innerText || el.closest("a, button")?.innerText || el.parentElement?.innerText || "").slice(0, 300);
        const src = el.currentSrc || el.getAttribute("src") || "";
        out.push({ i: i++, sel: sel(el), tag: el.tagName.toLowerCase(), alt: el.hasAttribute("alt") ? el.getAttribute("alt") : null, ariaLabel: el.getAttribute("aria-label"),
          role: el.getAttribute("role"), hidden: el.getAttribute("aria-hidden") === "true" || ["presentation", "none"].includes(el.getAttribute("role")),
          src: src.startsWith("data:") ? "(inline image data)" : src.split("?")[0].split("/").pop().slice(0, 80), srcFull: src.startsWith("data:") ? src : src.split("?")[0],
          near, w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height),
          box: (({ left, top, width, height }) => ({ x: left + scrollX, y: top + scrollY, w: width, h: height }))(el.getBoundingClientRect()) });
      }
      return out;
    });
    const altOf = (m) => m.alt ?? m.ariaLabel ?? null;
    const norm = (t) => (t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const quality = [];
    for (const m of imgs) {
      const a = altOf(m); if (!a || m.hidden) continue;
      const why = [];
      if (/\.(jpe?g|png|gif|webp|svg|avif|heic)$/i.test(a.trim()) || /^(img|dsc|dscn|pxl|image|photo|screenshot|screen shot|untitled|frame)[ _-]?\d/i.test(a.trim()) || (!/\s/.test(a.trim()) && /[_-]/.test(a) && /\d/.test(a)))
        why.push({ kind: "alt-filename", text: "looks like a file name, not a description" });
      if (/^(an? )?(image|picture|photo|photograph|graphic|icon|pic) (of|showing)\b/i.test(a.trim())) why.push({ kind: "alt-prefix", text: `starts with "${a.trim().split(/\s+/).slice(0, 2).join(" ")}": screen readers already say it's an image` });
      if (m.near && norm(a) && norm(m.near) === norm(a)) why.push({ kind: "alt-repeats", text: "repeats the caption or nearby text word for word, so it's heard twice" });
      if (a.length > 150) why.push({ kind: "alt-long", text: `is ${a.length} characters: long descriptions are easier as a caption or a linked description` });
      for (const w of why) quality.push({ ...w, i: m.i, sel: m.sel, alt: a, src: m.src });
    }
    const byAlt = new Map();
    for (const m of imgs) { const a = altOf(m); if (a && !m.hidden && a.trim()) { const k = norm(a); (byAlt.get(k) || byAlt.set(k, []).get(k)).push(m); } }
    const duplicates = [...byAlt.values()].filter((l) => new Set(l.map((m) => m.srcFull)).size > 1).map((l) => ({ alt: altOf(l[0]), images: l.map((m) => ({ i: m.i, sel: m.sel, src: m.src })) }));
    // A large image with alt="" may carry meaning. Size selects images for a person's review;
    // it does not prove the alt is wrong. Both dimensions must reach 200 CSS px so short
    // dividers and small icons stay out of this list, including on responsive layouts.
    const largeDecorative = imgs.filter((m) => m.tag === "img" && m.alt === "" && m.w >= 200 && m.h >= 200)
      .map(({ i, sel, src, w, h }) => ({ i, sel, src, w, h }));
    for (const m of imgs.slice(0, 20)) { const r = await closeUp(page, `[data-a11y-img="${m.i}"]`, `${base}-img-${m.i + 1}.png`); if (r.file) m.crop = r.file; }
    report.images = { label: "inferred", count: imgs.length, decorative: imgs.filter((m) => m.alt === "" || m.hidden).length,
      noAlt: imgs.filter((m) => altOf(m) === null && !m.hidden).length, cropsNote: imgs.length > 20 ? `${imgs.length - 20} more images not cropped (first 20 only).` : undefined,
      list: imgs.map(({ srcFull, ...m }) => m), quality, duplicates, largeDecorative };
    loaded++;

    console.log(`\n== ${url}  (HTTP ${report.httpStatus}, "${report.title}"${report.platform.name !== "unknown" ? `, built with ${report.platform.name}?` : ""})`);
    console.log(`   ${report.counts.violations} violation rules on ${report.counts.violationNodes} elements; ${report.counts.incomplete} need review; ${report.counts.passes} rules passed`);
    for (const v of report.violations) console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.nodeCount})`);
    if (report.fields?.count) { const fd = report.fields; console.log(`   Form fields: ${fd.count}. Placeholder only (inferred): ${fd.placeholderOnly.length}. Named but no visible label (inferred): ${fd.hiddenOnly.length}.`); }
    if (report.language) { const l = report.language; console.log(`   Language: declared ${l.declared ? `"${l.declared}"` : "none"}; text reads as ${l.detected || "unclear"} (${l.words} common words, ${Math.round(l.share * 100)}%)${l.mismatch ? " -> MISMATCH (inferred)" : ""}.`); }
    if (report.headings) {
      const hd = report.headings, o = hd.outline;
      console.log(`   Headings: ${hd.count} visible (${hd.h1Count} h1, ${hd.hiddenCount} hidden copies). Inferred: ${[hd.h1Count > 1 && `${hd.h1Count} h1s`, o.some((h) => h.inLink) && `${o.filter((h) => h.inLink).length} inside links`, o.some((h) => h.sentence) && `${o.filter((h) => h.sentence).length} sentence-like`, o.some((h) => h.inSvg) && `${o.filter((h) => h.inSvg).length} inside SVG`, hd.lookalikes.length && `${hd.lookalikes.length} look like headings but aren't`].filter(Boolean).join(", ") || "nothing flagged"}.`);
    }
    if (report.images) {
      const im = report.images;
      console.log(`   Images: ${im.count} (${im.decorative} marked decorative, ${im.noAlt} with no alt). Alt quality (inferred): ${im.quality.length} flag(s)${im.duplicates.length ? `, ${im.duplicates.length} alt text(s) shared by different images` : ""}. Large decorative to confirm (needs-human-test): ${im.largeDecorative.length}.`);
      for (const q of im.quality.slice(0, 8)) console.log(`     ${q.sel} "${q.alt.slice(0, 50)}": ${q.text}`);
    }
    if (report.contrastShots) {
      console.log(`   Contrast axe couldn't decide: ${report.contrastShots.length} close-up(s) saved. Judge each by eye; label it inferred ("judged from a screenshot").`);
      for (const c of report.contrastShots) console.log(`     ${c.file || "NOT CAPTURED (" + c.error + ")"}  "${c.text}"${c.sampled?.text ? `  · sampled: ${c.sampled.text} on ${c.sampled.background}, about ${c.sampled.ratio}:1` : ""}`);
    }
  } catch (e) {
    report.error = String(e.message || e).split("\n")[0];
    console.log(`\n== ${url}\n   NOT CHECKED: ${report.error}`);
  }
  writeFileSync(`${base}.json`, JSON.stringify(report, null, 2));
  console.log(`   -> ${base}.json`);
  await context.close();
}

await browser.close();
process.exit(loaded === 0 ? 3 : 0);

// R5: the main colors in a saved close-up, read from its pixels in a blank page (so a reviewer's image viewer
// can't mislead: it twice showed a light-on-dark close-up as dark-on-light). Colors are binned (16 steps per
// channel); "text" is the most common color that differs clearly from the background. The ratio is approximate.
async function sampleColors(context, file) {
  let pg;
  try {
    pg = await context.newPage();
    const data = "data:image/png;base64," + readFileSync(file).toString("base64");
    return await pg.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data, counts = new Map(); let n = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); counts.set(k, (counts.get(k) || 0) + 1); n++; }
      const bins = [...counts].sort((a, b) => b[1] - a[1]).map(([k, c]) => ({ rgb: [((k >> 8) & 15) * 16 + 8, ((k >> 4) & 15) * 16 + 8, (k & 15) * 16 + 8], share: c / n }));
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((u, v) => v - u); return (p + 0.05) / (q + 0.05); };
      const hex = (c) => "#" + c.map((v) => Math.min(255, v).toString(16).padStart(2, "0")).join("");
      const bg = bins[0]; if (!bg) return null;
      const text = bins.slice(1).find((b) => ratio(b.rgb, bg.rgb) > 1.5 && b.share > 0.005);
      return { label: "approximate, sampled from the close-up", background: hex(bg.rgb), backgroundShare: Math.round(bg.share * 100), text: text ? hex(text.rgb) : null, textShare: text ? Math.round(text.share * 100) : null,
        ratio: text ? Math.round(ratio(text.rgb, bg.rgb) * 10) / 10 : null,
        // Text glyphs rarely fill more than a quarter of a close-up. More than that, or a third big colour,
        // means the crop holds another layer (a photo, a bar, a card) and "text" may be that layer.
        layered: !!text && (text.share > 0.25 || bins.filter((b) => b.share >= 0.05).length > 2), lighter: text ? (lum(text.rgb) > lum(bg.rgb) ? "text" : "background") : null };
    }, data);
  } catch { return null; } finally { await pg?.close().catch(() => {}); }
}

// Saves a close-up of one element with 8px of margin. Returns { file, text } or { error }.
async function closeUp(page, target, file) {
  try {
    const loc = page.locator(target).first();
    const text = ((await loc.innerText({ timeout: 2000 }).catch(() => "")) || "").replace(/\s+/g, " ").trim().slice(0, 80);
    // Not scrollIntoViewIfNeeded: it waits for the element to stop moving.
    await loc.evaluate((e) => e.scrollIntoView({ block: "center" }), null, { timeout: 3000 }); await page.waitForTimeout(150);
    const b = await loc.boundingBox();
    if (!b || b.width < 1 || b.height < 1) throw new Error("element has no size on screen");
    const vp = page.viewportSize();
    const x = Math.max(0, b.x - 8), y = Math.max(0, b.y - 8);
    await page.screenshot({ path: file, clip: { x, y, width: Math.min(b.width + 16, vp.width - x), height: Math.min(b.height + 16, vp.height - y) } });
    return { file, text };
  } catch (e) { return { error: String(e.message || e).split("\n")[0] }; }
}

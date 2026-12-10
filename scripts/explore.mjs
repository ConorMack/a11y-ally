#!/usr/bin/env node
// Simulated keyboard and screen-reader pass, in a real headless browser.
// 1. Presses Tab through the page and records every stop: what got focus, its
//    name, whether anything visibly changed, and whether it's on screen.
// 2. Finds controls Tab never reached, things that look clickable but can't be
//    reached, and focus traps.
// 3. Saves the accessibility tree: the roles and names a screen reader works from.
// 4. With --auto-open N: finds likely menu, dialog, accordion and disclosure
//    triggers, opens each one (Enter first, then a mouse click), and runs the
//    Tab walk and an axe scan on that state. Only problems in the newly shown
//    content are counted.
// Findings from this script are `tool-simulated`: a real browser with simulated
// keys, not a person and not a real screen reader.
//
// Usage: node explore.mjs <url> [--out DIR] [--mobile] [--wait MS] [--max-tabs N] [--click SELECTOR ...] [--auto-open [N]]

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const USAGE = "Usage: node explore.mjs <url> [--out DIR] [--mobile] [--wait MS] [--max-tabs N] [--click SELECTOR ...] [--auto-open [N]]\n  Defaults: --out app/explore, --wait 1500 (ms), --max-tabs 80, --auto-open off (8 if given without N), desktop 1280x800.";
const args = process.argv.slice(2);
const opts = { out: "app/explore", mobile: false, wait: 1500, maxTabs: 80, clicks: [], autoOpen: 0 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--help" || a === "-h") { console.log(USAGE); process.exit(0); }
  else if (a === "--out") opts.out = args[++i];
  else if (a === "--mobile") opts.mobile = true;
  else if (a === "--wait") opts.wait = Number(args[++i]);
  else if (a === "--max-tabs") opts.maxTabs = Number(args[++i]);
  else if (a === "--click") opts.clicks.push(args[++i]);
  else if (a === "--auto-open") opts.autoOpen = /^\d+$/.test(args[i + 1] || "") ? Number(args[++i]) : 8;
  else if (a.startsWith("--")) { console.error(`Unknown option: ${a}`); process.exit(1); }
  else opts.url = a;
}
if (!opts.url) { console.log(USAGE); process.exit(1); }

let chromium, devices, AxeBuilder;
try { ({ chromium, devices } = await import("playwright")); }
catch { console.error(`SCAN_SETUP_NEEDED: run once: cd "${here}" && npm run setup`); process.exit(2); }
if (opts.autoOpen) { try { ({ default: AxeBuilder } = await import("@axe-core/playwright")); } catch {} }
let triggersForPrepare = [];
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const outDir = resolve(opts.out); mkdirSync(outDir, { recursive: true });
let browser;
try { browser = await chromium.launch(); } catch (e) {
  console.error("SCAN_SETUP_NEEDED: Playwright can't start its browser. The installed packages and the downloaded browser may not match.");
  console.error(`Run once:  cd "${here}" && npm run setup`);
  console.error(String(e.message || e).split("\n")[0]);
  process.exit(2);
}
const ctx = await browser.newContext(opts.mobile ? devices["iPhone 13"] : { viewport: { width: 1280, height: 800 } });
// Text contrast of an element against its solid background (A11Y-01). Returns null when a background
// image, gradient or video is behind it: those need a screenshot and a person.
await ctx.addInitScript(() => {
  const parse = (c) => { const m = (c || "").match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const hex = ({ r, g, b }) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  // Focus ring (A11Y-07): the outline or box-shadow ring's color against what's behind the element.
  // outline-style "auto" is the browser's own ring (exempt under 1.4.11): reported as ua, not judged.
  const behind = (el) => { const layers = []; for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.backgroundImage && c.backgroundImage !== "none") return null; const bg = parse(c.backgroundColor); if (bg && bg.a > 0) { layers.push(bg); if (bg.a >= 0.99) break; } }
    let bg = { r: 255, g: 255, b: 255, a: 1 }; for (const l of layers.reverse()) bg = blend(l, bg); return bg; };
  window.__a11yRing = (el) => {
    const cs = getComputedStyle(el);
    if (cs.outlineStyle === "auto") return { ua: true };
    let color = null, kind = null;
    if (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) { color = parse(cs.outlineColor); kind = "outline"; }
    else if (cs.boxShadow && cs.boxShadow !== "none") { color = parse(cs.boxShadow); kind = "box-shadow"; }
    if (!color) return null;
    const bg = behind(el.parentElement || el); if (!bg) return { kind, color: hex(color), bg: null, ratio: null };
    const c = blend(color, bg); const [L1, L2] = [lum(c), lum(bg)].sort((x, y) => y - x);
    return { kind, color: hex(c), bg: hex(bg), ratio: Math.round(((L1 + 0.05) / (L2 + 0.05)) * 100) / 100 };
  };
  // Focus drawn somewhere other than the element itself: its own ::before/::after, or a wrapper about the
  // same size (up to 3 levels) styled with :focus-within. Framer does this for form inputs: the ring is on
  // .framer-form-text-input::after and the input has outline:none (capability map, 2026-11-09).
  window.__a11yFocusAround = (el) => {
    const out = {}; const r = el.getBoundingClientRect();
    const keys = ["boxShadow", "borderTopColor", "borderTopWidth", "borderTopStyle", "outlineStyle", "outlineColor", "outlineWidth", "backgroundColor"];
    const take = (label, cs) => { for (const k of keys) out[label + "." + k] = cs[k]; };
    take("self::before", getComputedStyle(el, "::before")); take("self::after", getComputedStyle(el, "::after"));
    let n = el.parentElement;
    for (let i = 1; n && i <= 3; i++, n = n.parentElement) {
      const pr = n.getBoundingClientRect();
      if (pr.width > r.width + 40 || pr.height > r.height + 40) break;
      take("p" + i, getComputedStyle(n)); take("p" + i + "::before", getComputedStyle(n, "::before")); take("p" + i + "::after", getComputedStyle(n, "::after"));
    }
    return out;
  };
  // Is the focused element covered? Sample its center and four inset points.
  window.__a11yObscured = (el) => {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + 3], [r.right - 3, r.top + 3], [r.left + 3, r.bottom - 3], [r.right - 3, r.bottom - 3]];
    let covered = 0, by = null;
    for (const [x, y] of pts) { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; const hit = document.elementFromPoint(x, y);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) { covered++; by = by || hit; } }
    if (!covered) return null;
    let s = by.tagName.toLowerCase(); if (by.id) s += "#" + by.id; else { const c = (by.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; }
    return { covered, of: 5, all: covered === 5, by: s };
  };
  window.__a11yContrast = (el) => {
    if (!el || !(el.innerText || "").trim()) return null;
    const cs = getComputedStyle(el); const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const c = getComputedStyle(n);
      if (c.backgroundImage && c.backgroundImage !== "none") return null;
      const bg = parse(c.backgroundColor); if (bg && bg.a > 0) { layers.push(bg); if (bg.a >= 0.99) break; }
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (const l of layers.reverse()) bg = blend(l, bg);
    let fg = parse(cs.color); if (!fg) return null; fg = blend(fg, bg);
    const [L1, L2] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    return { ratio: Math.round(((L1 + 0.05) / (L2 + 0.05)) * 100) / 100, fg: hex(fg), bg: hex(bg), need, sample: (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 60) };
  };
});
const page = await ctx.newPage();
const report = { url: opts.url, scannedAt: new Date().toISOString(), viewport: opts.mobile ? "iPhone 13" : "1280x800", label: "tool-simulated" };

async function load() {
  const resp = await page.goto(opts.url, { waitUntil: "load", timeout: 30000 });
  await page.waitForTimeout(opts.wait);
  const errs = [];
  for (const sel of opts.clicks) { try { await page.click(sel, { timeout: 5000 }); await page.waitForTimeout(600); } catch { errs.push(sel); } }
  return { status: resp?.status() ?? null, errs };
}
const first = await load();
report.httpStatus = first.status;
if (first.errs.length) report.clickErrors = first.errs;
if (report.httpStatus >= 400) { report.error = `HTTP ${report.httpStatus}`; await finish(); }

// Everything that should be reachable, and things that look clickable but aren't controls.
// onlyNew: skip elements that were already visible before a trigger was opened.
async function inventory(onlyNew) {
  return page.evaluate((onlyNew) => {
    const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && (!el.checkVisibility || el.checkVisibility());
    const builder = (el) => !!el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']");
    const old = (el) => onlyNew && el.dataset.a11yPre === "1";
    const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
    const text = (el) => (el.getAttribute("aria-label") || el.innerText || el.value || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    let n = document.querySelectorAll("[data-a11y-id]").length; const tag = (el) => { if (!el.dataset.a11yId) el.dataset.a11yId = "e" + (n++); return el.dataset.a11yId; };
    const real = "a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex='-1']), [contenteditable=true], video[controls], audio[controls]";
    // Hidden from everyone (inside aria-hidden="true", or no size on screen): not a control a keyboard user
    // should reach. Framer forms add honeypot spam traps like this (tabindex=-1, aria-hidden, scale(0)).
    // A visible control with tabindex=-1 is still counted. (Field corpus pilot, 2026-11-09.)
    const hiddenFromAll = (el) => { if (el.closest("[aria-hidden='true']")) return true; const r = el.getBoundingClientRect(); return r.width < 1 || r.height < 1; };
    const controls = [...document.querySelectorAll(real)].filter((el) => shown(el) && !el.disabled && !builder(el) && !old(el) && !hiddenFromAll(el)).map((el) => ({ id: tag(el), sel: sel(el), text: text(el), html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 240), box: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x + scrollX), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; })() }));
    const fake = [...document.querySelectorAll("body *")].filter((el) => {
      if (el.matches(real) || el.closest(real) || !shown(el) || builder(el) || old(el)) return false;
      const p = getComputedStyle(el).cursor === "pointer" && (!el.parentElement || getComputedStyle(el.parentElement).cursor !== "pointer");
      return (p || el.hasAttribute("onclick")) && text(el);
    }).map((el) => ({ id: tag(el), sel: sel(el), text: text(el), html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 240), box: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x + scrollX), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; })() }));
    // Buttons that look like on/off toggles (theme, mute, switch) but expose no state.
    const toggles = [...document.querySelectorAll("button, [role=button]")].filter((el) => {
      if (!shown(el) || builder(el) || old(el)) return false;
      if (el.hasAttribute("aria-pressed") || el.hasAttribute("aria-checked") || el.hasAttribute("aria-expanded") || el.hasAttribute("aria-haspopup")) return false;
      const t = text(el) + " " + (el.id || "") + " " + (el.getAttribute("class") || "") + " " + el.getAttributeNames().filter((n) => n.startsWith("data-")).join(" ");
      return /toggle|switch|theme|dark|light mode|\bmode\b|\bmute|unmute/i.test(t);
    }).map((el) => ({ id: tag(el), sel: sel(el), text: text(el), html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 240), box: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x + scrollX), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; })() }));
    return { controls, fake, toggles };
  }, onlyNew);
}

// Names that exist but don't say where a link goes or what a control does (A11Y-03). All inferred:
// link text can be clear from its surroundings (2.4.4 allows context), so a person decides.
const VAGUE = /^(click here|here|read more|more|learn more|see more|details|more info|info|link|button|go|continue|this|next|previous|prev)$/i;
function nameChecks(stops) {
  const vagueNames = [], emojiNames = [], sameNameDifferentPlace = [];
  const symbolOnly = (n) => n && !/[\p{L}\p{N}]/u.test(n);
  const isUrl = (n) => /^(https?:\/\/|www\.)\S+$/i.test(n);
  for (const s of stops) {
    if (!s.name) continue;
    const bare = s.name.replace(/[\s.…:→↗›»>]+$/u, "").trim();
    const why = VAGUE.test(bare) ? "says nothing about where it goes or what it does" : symbolOnly(s.name) ? "only symbols or arrows" : isUrl(s.name) ? "a raw web address" : null;
    if (why) vagueNames.push({ sel: s.sel, name: s.name, role: s.role, href: s.href, html: s.html, why });
    if (/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u.test(s.name)) emojiNames.push({ sel: s.sel, name: s.name, role: s.role, href: s.href, html: s.html });
  }
  const byName = new Map();
  for (const s of stops) if (s.name && s.href) { const k = s.name.toLowerCase(); (byName.get(k) || byName.set(k, new Map()).get(k)).set(s.href.split("#")[0], s); }
  for (const [, m] of byName) if (m.size > 1) { const list = [...m.values()]; sameNameDifferentPlace.push({ name: list[0].name, count: list.length, hrefs: list.map((x) => x.href), sel: list[0].sel, role: list[0].role, html: list[0].html }); }
  return { vagueNames, emojiNames, sameNameDifferentPlace };
}

// Tab walk. fromTop: blur and start at the top of the page; otherwise start from
// whatever has focus now (the trigger that was just opened).
const styleKeys = ["outlineStyle", "outlineWidth", "outlineColor", "boxShadow", "borderColor", "backgroundColor", "color", "textDecorationLine"];
async function walk({ fromTop = true, maxTabs = opts.maxTabs, onlyNew = false } = {}) {
  const inv = await inventory(onlyNew);
  const stops = []; const seen = new Map(); let trap = null, modal = null, lastKey = null, mediaRun = 0;
  if (fromTop) await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(60);
    const info = await page.evaluate((keys) => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return { body: true };
      const cs = getComputedStyle(el); const focused = Object.fromEntries(keys.map((k) => [k, cs[k]]));
      const r = el.getBoundingClientRect();
      const byIds = (v) => (v || "").split(/\s+/).map((id) => document.getElementById(id)?.innerText || "").join(" ");
      const name = (el.getAttribute("aria-label") || byIds(el.getAttribute("aria-labelledby")) || (el.labels && el.labels[0] && el.labels[0].innerText) || el.innerText || (el.type === "submit" || el.type === "button" ? el.value : "") || el.getAttribute("alt") || el.getAttribute("title") || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 60);
      const modal = !!el.closest("[aria-modal='true'], dialog[open]");
      let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id; else { const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; }
      const html = (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 240);
      const builder = !!el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']");
      const media = el.matches("video[controls], audio[controls]");
      // Native date and time fields: Tab moves through their parts (month, day, year, picker) while
      // activeElement stays on the input, just like a media player's controls.
      const parts = el.matches("input:is([type=date i], [type=time i], [type=datetime-local i], [type=month i], [type=week i])");
      return { html, id: el.dataset.a11yId || null, sel: s, role: el.getAttribute("role") || el.tagName.toLowerCase(), name, href: el.getAttribute("href"), focused, around: window.__a11yFocusAround?.(el) || {}, builder, media, parts, isNew: el.dataset.a11yPre !== "1",
        modal, box: [Math.round(r.x + scrollX), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)], contrast: window.__a11yContrast?.(el) || null, ring: window.__a11yRing?.(el) || null, obscured: window.__a11yObscured?.(el) || null, onScreen: r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && r.width > 0 && r.height > 0 };
    }, styleKeys);
    if (info.body) { if (stops.length) break; else continue; }
    const key = info.id || info.sel + "|" + info.name;
    // <video controls> / <audio controls>: Tab moves through the browser's own buttons (play, mute,
    // full screen…) inside the player while activeElement stays on the media element. Count the player
    // once, and don't blur/refocus it below: refocusing sends focus back to the player's first button,
    // which made every player look like a trap. Only a long run that never leaves is a trap (2026-11-09).
    // Date and time fields do the same with their parts (audit 2026-12-10: every date field looked like a trap).
    if ((info.media || info.parts) && key === lastKey) {
      if (++mediaRun > 20) { trap = { at: info.sel, name: info.name, afterStops: stops.length, note: info.parts ? "Tab stayed inside the date or time field's parts" : "Tab stayed inside the media player's controls" }; break; }
      continue;
    }
    lastKey = key; mediaRun = 0;
    // Compare with the same element unfocused: did anything visibly change?
    const blurred = await page.evaluate((keys) => { const el = document.activeElement; el.blur(); const cs = getComputedStyle(el); const v = Object.fromEntries(keys.map((k) => [k, cs[k]])); v.__contrast = window.__a11yContrast?.(el) || null; v.__around = window.__a11yFocusAround?.(el) || {}; el.focus({ preventScroll: true }); return v; }, styleKeys);
    const changed = styleKeys.filter((k) => info.focused[k] !== blurred[k] && !(k === "outlineWidth" && info.focused.outlineStyle === "none"));
    // Wrapper or pseudo-element changes count only when the focused state can actually be seen.
    const a = info.around, b = blurred.__around || {};
    const visibleAround = Object.keys(a).filter((k) => {
      if (a[k] === b[k]) return false;
      const box = k.slice(0, k.lastIndexOf("."));
      if (/\.border/.test(k)) return a[box + ".borderTopStyle"] !== "none" && parseFloat(a[box + ".borderTopWidth"]) > 0;
      if (/\.outline/.test(k)) return a[box + ".outlineStyle"] !== "none" && parseFloat(a[box + ".outlineWidth"]) > 0;
      if (/\.boxShadow$/.test(k)) return a[k] !== "none";
      return true;
    });
    changed.push(...visibleAround.map((k) => "around:" + k));
    const visibleFocus = changed.some((k) => k.startsWith("around:") || k !== "outlineColor" || info.focused.outlineStyle !== "none");
    seen.set(key, (seen.get(key) || 0) + 1);
    stops.push({ n: stops.length + 1, html: info.html, sel: info.sel, role: info.role, name: info.name, href: info.href, id: info.id, visibleFocus, changed, onScreen: info.onScreen, isNew: info.isNew, builder: info.builder, media: info.media, focusContrast: info.contrast, restContrast: blurred.__contrast, box: info.box, ring: info.ring, obscured: info.obscured });
    if (seen.get(key) >= 3) {
      if (info.modal) {
        // Focus staying inside an open modal is expected. It's only a trap if Escape can't get out.
        await page.keyboard.press("Escape"); await page.waitForTimeout(300);
        const out = await page.evaluate(() => { const a = document.activeElement; return !a || !a.closest("[aria-modal='true'], dialog[open]") || !a.closest("[aria-modal='true'], dialog[open]").getClientRects().length; });
        modal = { focusStaysInside: true, escapeReleases: out };
        if (!out) trap = { at: info.sel, name: info.name, afterStops: stops.length, inModal: true, note: "Escape did not close the dialog or release focus" };
      } else trap = { at: info.sel, name: info.name, afterStops: stops.length };
      break;
    }
  }
  const reached = new Set(stops.map((s) => s.id).filter(Boolean));
  // Framer's owner-only edit bar and badge are in the Tab order for everyone, but aren't the owner's design.
  const counted = (onlyNew ? stops.filter((s) => s.isNew) : stops).filter((s) => !s.builder);
  return { modal, keyboard: {
    stops,
    totalStops: stops.length,
    hitMaxTabs: stops.length >= maxTabs,
    noVisibleFocus: counted.filter((s) => !s.visibleFocus && !s.media),
    offScreen: counted.filter((s) => !s.onScreen),
    unnamed: counted.filter((s) => !s.name && !s.media),
    ...nameChecks(counted),
    // A11Y-07: an author-styled focus ring under 3:1 against what's behind it, and focus covered by other content.
    faintFocus: counted.filter((s) => s.visibleFocus && s.ring && !s.ring.ua && s.ring.ratio != null && s.ring.ratio < 3 && s.changed.some((k) => /^(outline|boxShadow)/.test(k)))
      .map((s) => ({ sel: s.sel, name: s.name, html: s.html, id: s.id, ring: s.ring })),
    obscuredFocus: counted.filter((s) => s.obscured).map((s) => ({ sel: s.sel, name: s.name, html: s.html, id: s.id, obscured: s.obscured })),
    // Text that passes at rest but fails while focused (A11Y-01). Rest failures are axe's job.
    focusContrast: counted.filter((s) => s.focusContrast && s.restContrast && s.focusContrast.ratio < s.focusContrast.need && s.restContrast.ratio >= s.restContrast.need)
      .map((s) => ({ sel: s.sel, name: s.name, html: s.html, focus: s.focusContrast, rest: s.restContrast })),
    notReached: modal ? [] : inv.controls.filter((c) => !reached.has(c.id)),
    notReachedNote: modal ? "Not counted: a modal dialog was open, so the page behind it is meant to be out of reach." : undefined,
    fakeClickable: inv.fake,
    toggleNoState: inv.toggles,
    trap,
  } };
}

// Tab-walk picture (S3, A11Y-06): one compressed full-page screenshot, taken before the walk, that the
// report draws the Tab path on. Positions are in page coordinates (CSS pixels).
try {
  const [w, h] = await page.evaluate(() => { scrollTo(0, 0); return [document.documentElement.scrollWidth, document.documentElement.scrollHeight]; });
  const file = join(outDir, slug(opts.url) + suffix() + "-tabwalk.jpg");
  const capH = Math.min(h, 9000);
  await page.screenshot({ path: file, type: "jpeg", quality: 55, fullPage: true, clip: { x: 0, y: 0, width: w, height: capH } });
  report.tabWalk = { file, width: w, height: capH, cropped: h > capH };
} catch (e) { report.tabWalk = { error: String(e.message || e).split("\n")[0] }; }
const base = await walk();
report.keyboard = base.keyboard;
if (base.modal) report.modal = base.modal;

// ---------- press and compare (A11Y-08) ----------
// Press each button-like control once, compare what changed on screen with what a screen reader
// would get, then press again to put it back. A visible change with no change in name or state means
// a toggle that hides its state. Safety: never presses links, submit buttons, anything in a form,
// disclosures (left to --auto-open) or controls named like destructive or sending actions.
const PRESS_MAX = 12;
const DANGER = /delete|remove|buy|purchase|pay|checkout|order|send|submit|sign ?out|log ?out|unsubscribe|cancel|close account|reset|clear|download|upload|share|post|publish|book|reserve|apply|save/i;
// Share of pixels that differ clearly between two element screenshots (base64 PNG), read in a blank page.
// Exact byte comparison flagged anti-aliasing noise as a state change ("After the trap", audit 2026-11-08).
let diffPage = null;
async function pictureDiff(a, b) {
  if (!a || !b) return 0; if (a === b) return 0;
  try {
    diffPage ||= await ctx.newPage();
    return await diffPage.evaluate(async ([a, b]) => {
      const load = async (s) => { const im = new Image(); im.src = "data:image/png;base64," + s; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
      const [p, q] = [await load(a), await load(b)];
      if (Math.abs(p.w - q.w) > 2 || Math.abs(p.h - q.h) > 2) return 1;
      const w = Math.min(p.w, q.w), h = Math.min(p.h, q.h); let n = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * p.w + x) * 4, j = (y * q.w + x) * 4; if (Math.max(Math.abs(p.d[i] - q.d[j]), Math.abs(p.d[i + 1] - q.d[j + 1]), Math.abs(p.d[i + 2] - q.d[j + 2])) > 40) n++; }
      return n / (w * h);
    }, [a, b]);
  } catch { return a === b ? 0 : 1; }
}
const PICTURE_CHANGE = 0.02; // over 2% of pixels clearly different
async function pressCheck() {
  await page.reload({ waitUntil: "load" }).catch(() => {});
  await page.waitForTimeout(opts.wait);
  const startUrl = page.url();
  const found = await page.evaluate((dangerSrc) => {
    const danger = new RegExp(dangerSrc, "i");
    const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && (!el.checkVisibility || el.checkVisibility());
    const name = (el) => (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    let s = 0; const out = { candidates: [], skipped: [] };
    for (const el of document.querySelectorAll("button, [role=button]")) {
      if (!shown(el) || el.disabled || el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']")) continue;
      const n = name(el); const why =
        el.closest("a[href]") ? "inside a link" :
        (el.type === "submit" && el.tagName === "BUTTON" && el.closest("form")) || el.closest("form") ? "in a form" :
        el.hasAttribute("aria-expanded") || el.hasAttribute("aria-haspopup") ? "disclosure (checked by --auto-open)" :
        danger.test(n) ? "name sounds like an action with effects" : null;
      el.dataset.a11yPress = "p" + (s++);
      (why ? out.skipped : out.candidates).push({ key: el.dataset.a11yPress, name: n, why });
    }
    return out;
  }, DANGER.source);
  const snap = (key) => page.evaluate((key) => {
    const el = document.querySelector(`[data-a11y-press="${key}"]`);
    if (!el) return null;
    const byIds = (v) => (v || "").split(/\s+/).map((id) => document.getElementById(id)?.innerText || "").join(" ");
    const name = (el.getAttribute("aria-label") || byIds(el.getAttribute("aria-labelledby")) || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const attrs = (n) => n ? [...n.attributes].filter((a) => !a.name.startsWith("data-a11y")).map((a) => `${a.name}=${a.value}`).sort().join(" ") : "";
    let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id; else { const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; }
    return { sel: s, name, role: el.getAttribute("role") || el.tagName.toLowerCase(),
      pressed: el.getAttribute("aria-pressed"), checked: el.getAttribute("aria-checked"), selected: el.getAttribute("aria-selected"),
      html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 240),
      page: [attrs(document.documentElement), attrs(document.body)].join("|"),
      clickSel: el.id ? `#${CSS.escape(el.id)}` : el.getAttribute("aria-label") ? `${el.tagName.toLowerCase()}[aria-label="${el.getAttribute("aria-label").replace(/"/g, '\\"')}"]` : s,
      look: [attrs(el), attrs(document.documentElement), attrs(document.body), el.innerHTML.length].join("|") };
  }, key);
  // Clear focus and hover first, so a focus ring or hover style isn't mistaken for a state change.
  const shot = async (key) => { try { await page.mouse.move(0, 0); await page.evaluate(() => document.activeElement?.blur?.()); await page.waitForTimeout(150); return (await page.locator(`[data-a11y-press="${key}"]`).screenshot({ timeout: 3000 })).toString("base64"); } catch { return null; } };
  const result = { label: "tool-simulated", max: PRESS_MAX, pressed: [], skipped: found.skipped.map(({ name, why }) => ({ name, why })) };
  for (const c of found.candidates.slice(PRESS_MAX)) result.skipped.push({ name: c.name, why: `over the limit of ${PRESS_MAX}` });
  for (const c of found.candidates.slice(0, PRESS_MAX)) {
    const before = await snap(c.key); if (!before) continue;
    const img0 = await shot(c.key);
    // Two shots before pressing: if they already differ, the element is visually noisy (animation,
    // rendering) and its picture can't tell us anything; only attributes count then.
    const noisy = (await pictureDiff(img0, await shot(c.key))) > PICTURE_CHANGE;
    try { await page.locator(`[data-a11y-press="${c.key}"]`).click({ timeout: 3000 }); } catch { result.skipped.push({ name: c.name, why: "couldn't be clicked" }); continue; }
    await page.waitForTimeout(500);
    if (page.url().split("#")[0] !== startUrl.split("#")[0]) {
      result.pressed.push({ ...before, verdict: "navigated", note: "Pressing it left the page. Reloaded; not a toggle." });
      await page.goto(startUrl, { waitUntil: "load" }).catch(() => {}); await page.waitForTimeout(opts.wait); continue;
    }
    const after = await snap(c.key);
    if (!after) { result.pressed.push({ ...before, verdict: "replaced", note: "The control was replaced after pressing, so it couldn't be compared." }); continue; }
    const img1 = await shot(c.key);
    const stateChanged = ["pressed", "checked", "selected"].some((k) => before[k] !== after[k]);
    const nameChanged = before.name !== after.name;
    const picDiff = !noisy && img0 && img1 ? await pictureDiff(img0, img1) : 0;
    const pictureChanged = picDiff > PICTURE_CHANGE;
    const looked = before.look !== after.look || pictureChanged;
    const verdict = stateChanged ? "exposes-state" : nameChanged ? "name-swap" : looked ? "hidden-state" : "no-visible-change";
    result.pressed.push({ sel: before.sel, clickSel: before.clickSel, html: before.html, role: before.role, before: { name: before.name, pressed: before.pressed, checked: before.checked }, after: { name: after.name, pressed: after.pressed, checked: after.checked }, verdict, pageChanged: before.page !== after.page, changed: [before.look !== after.look && "attributes", pictureChanged && "picture"].filter(Boolean), pictureDiff: picDiff ? +picDiff.toFixed(3) : undefined, noisyPicture: noisy || undefined });
    // Put it back.
    try { await page.locator(`[data-a11y-press="${c.key}"]`).click({ timeout: 3000 }); await page.waitForTimeout(400); } catch {}
  }
  return result;
}
// Focus close-ups (A11Y-07): at rest and focused, for stops with no visible focus, a faint ring or
// covered focus (first 10). Focus is moved by script after a key press, so :focus-visible applies.
{
  const k = report.keyboard, want = new Map();
  for (const x of [...k.noVisibleFocus, ...(k.faintFocus || []), ...(k.obscuredFocus || [])]) if (x.id && !want.has(x.id)) want.set(x.id, x);
  const prefix = join(outDir, slug(opts.url) + suffix());
  let n = 0; k.focusShots = {};
  for (const [id] of [...want].slice(0, 10)) {
    try {
      const loc = page.locator(`[data-a11y-id="${id}"]`);
      await page.keyboard.press("Shift");
      await loc.evaluate((el) => el.focus()); await page.waitForTimeout(200);
      const b = await loc.boundingBox(); if (!b) continue;
      const vp = page.viewportSize(); const x = Math.max(0, b.x - 14), y = Math.max(0, b.y - 14);
      const clip = { x, y, width: Math.min(b.width + 28, vp.width - x), height: Math.min(b.height + 28, vp.height - y) };
      if (clip.width < 2 || clip.height < 2) continue;
      n++; const on = `${prefix}-focus-${n}-on.png`, off = `${prefix}-focus-${n}-off.png`;
      await page.screenshot({ path: on, clip });
      await loc.evaluate((el) => el.blur()); await page.waitForTimeout(150);
      await page.screenshot({ path: off, clip });
      k.focusShots[id] = { on, off };
    } catch {}
  }
}
report.keyboard.pressCheck = await pressCheck();
// A control whose press changes the whole page (html or body attributes) is likely a theme switch.
// site.mjs --themes re-scans after clicking it (A11Y-01).
{ const t = report.keyboard.pressCheck.pressed.find((p) => p.pageChanged && p.verdict !== "navigated");
  if (t) report.keyboard.themeToggle = { clickSel: t.clickSel, name: t.before?.name || "", sel: t.sel }; }

// ---------- hover contrast (A11Y-01) ----------
// Hover each visible link and button (up to HOVER_MAX) and measure text contrast against a solid
// background. Only reports text that passes at rest and fails on hover: rest failures are axe's job.
const HOVER_MAX = 20;
async function hoverCheck() {
  await page.reload({ waitUntil: "load" }).catch(() => {}); await page.waitForTimeout(opts.wait);
  const keys = await page.evaluate((max) => {
    const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && (!el.checkVisibility || el.checkVisibility());
    let i = 0; const out = [];
    for (const el of document.querySelectorAll("a[href], button, [role=button], [role=link]")) {
      if (!shown(el) || !(el.innerText || "").trim() || el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']")) continue;
      el.dataset.a11yHover = "h" + i++; out.push(el.dataset.a11yHover); if (out.length >= max) break;
    }
    return out;
  }, HOVER_MAX);
  const measure = (k) => page.evaluate((k) => { const el = document.querySelector(`[data-a11y-hover="${k}"]`); if (!el) return null;
    let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id; else { const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; }
    return { sel: s, html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 240), c: window.__a11yContrast?.(el) || null }; }, k);
  const out = { label: "tool-simulated", max: HOVER_MAX, checked: 0, failing: [], unmeasured: 0 };
  for (const k of keys) {
    await page.mouse.move(0, 0); await page.waitForTimeout(120);
    const rest = await measure(k); if (!rest) continue;
    try { await page.locator(`[data-a11y-hover="${k}"]`).hover({ timeout: 2000 }); } catch { continue; }
    await page.waitForTimeout(300);
    const hov = await measure(k);
    out.checked++;
    if (!rest.c || !hov?.c) { out.unmeasured++; continue; }
    if (hov.c.ratio < hov.c.need && rest.c.ratio >= rest.c.need) out.failing.push({ sel: rest.sel, html: rest.html, rest: rest.c, hover: hov.c });
  }
  await page.mouse.move(0, 0);
  return out;
}
if (!opts.mobile) report.keyboard.hoverContrast = await hoverCheck();
{
  // Merge with the name-based check: pressing beats guessing from the name.
  const pc = report.keyboard.pressCheck.pressed;
  const cleared = new Set(pc.filter((p) => p.verdict !== "hidden-state").map((p) => p.sel + "|" + (p.before?.name || p.name)));
  const byName = (report.keyboard.toggleNoState || []).filter((t) => !cleared.has(t.sel + "|" + t.text)).map((t) => ({ ...t, evidence: "name" }));
  const pressed = pc.filter((p) => p.verdict === "hidden-state").map((p) => ({ sel: p.sel, text: p.before.name, html: p.html, role: p.role, evidence: "pressed", before: p.before, after: p.after }));
  const seenSel = new Set(pressed.map((p) => p.sel + "|" + p.text));
  report.keyboard.toggleNoState = [...pressed, ...byName.filter((t) => !seenSel.has(t.sel + "|" + t.text))];
}

// Accessibility tree, as text.
try { report.ariaSnapshotFile = join(outDir, slug(opts.url) + suffix() + ".aria.txt"); writeFileSync(report.ariaSnapshotFile, await page.locator("body").ariaSnapshot()); }
catch (e) { report.ariaSnapshotError = String(e.message || e).split("\n")[0]; }
// Chrome as a second opinion on names (2026-12-10): ask Chrome's accessibility tree for the name of every element
// whose role must have one. axe misses some (a dialog or meter with no name, a tree item named by an empty
// element). report.mjs drops the ones axe or the Tab walk already flagged.
const NEEDS_NAME = new Set(["button", "link", "checkbox", "radio", "switch", "textbox", "searchbox", "combobox", "listbox", "slider", "spinbutton",
  "menuitem", "menuitemcheckbox", "menuitemradio", "option", "tab", "treeitem", "dialog", "alertdialog", "meter", "progressbar", "tooltip"]);
// Not images: Chrome calls every plain <svg> an unnamed image, and on Framer those are decorative icons screen readers
// skip (103 on one pilot site). axe's image-alt, svg-img-alt and role-img-alt already check the images that need a name.
try {
  const cdp = await ctx.newCDPSession(page);
  await page.evaluate(() => { let i = 0; for (const el of document.querySelectorAll("button, input:not([type=hidden]), textarea, select, a[href], img, svg, dialog, meter, progress, summary, [role], [tabindex]")) {
    if (el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']")) continue; el.setAttribute("data-a11y-cn", String(i++)); } });
  const { root } = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "[data-a11y-cn]" });
  const empty = [];
  for (const nodeId of nodeIds.slice(0, 1500)) {
    let ax; try { ax = (await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false })).nodes[0]; } catch { continue; }
    if (!ax || ax.ignored || !NEEDS_NAME.has(ax.role?.value) || (ax.name?.value || "").trim()) continue;
    const { attributes } = await cdp.send("DOM.getAttributes", { nodeId });
    empty.push({ cn: attributes[attributes.indexOf("data-a11y-cn") + 1], role: ax.role.value });
  }
  report.chromeUnnamed = await page.evaluate((list) => list.map(({ cn, role }) => { const el = document.querySelector(`[data-a11y-cn="${cn}"]`); if (!el) return null;
    // A path that names this one element: up to the nearest id, nth-of-type at each step.
    const part = (e) => { const tag = e.tagName.toLowerCase(); const same = [...(e.parentElement?.children || [])].filter((x) => x.tagName === e.tagName);
      return same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(e) + 1})` : tag; };
    let e = el; const parts = [];
    while (e && e.nodeType === 1) { if (e.id && /^[A-Za-z][\w-]*$/.test(e.id)) { parts.unshift("#" + e.id); break; } if (e === document.body) { parts.unshift("body"); break; } parts.unshift(part(e)); e = e.parentElement; }
    const s = parts.join(" > ");
    const r = el.getBoundingClientRect();
    return { sel: s, role, html: (el.outerHTML.match(/^<[^>]*>/) || [""])[0].replace(/ data-a11y-[a-z]+="[^"]*"/g, "").slice(0, 1000), box: [Math.round(r.x + scrollX), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)] }; }).filter(Boolean), empty);
  await page.evaluate(() => { for (const el of document.querySelectorAll("[data-a11y-cn]")) el.removeAttribute("data-a11y-cn"); });
} catch (e) { report.chromeUnnamedError = String(e.message || e).split("\n")[0]; }

if (opts.autoOpen) await autoOpen();
await finish();

// ---------- auto-open ----------
async function findTriggers() {
  return page.evaluate(() => {
    const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && (!el.checkVisibility || el.checkVisibility());
    const builder = (el) => !!el.closest("[id^='__framer-editorbar'], [id^='__framer-badge']");
    const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
    const name = (el) => (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const out = []; const seen = {};
    for (const el of document.querySelectorAll("[aria-expanded], [aria-haspopup], summary, button, [role=button]")) {
      const key = sel(el) + "|" + name(el); const nth = (seen[key] = (seen[key] ?? -1) + 1);
      if (!shown(el) || builder(el) || el.disabled) continue;
      const hp = el.getAttribute("aria-haspopup");
      let why = null;
      if (el.getAttribute("aria-expanded") === "false") why = "aria-expanded=false";
      else if (hp && hp !== "false" && el.getAttribute("aria-expanded") !== "true") why = `aria-haspopup=${hp}`;
      else if (el.tagName === "SUMMARY" && !el.parentElement.open) why = "summary";
      else if (el.tagName === "BUTTON" || el.getAttribute("role") === "button") {
        const t = name(el) + " " + (el.getAttribute("class") || "") + " " + (el.id || "");
        if (/\b(menu|nav|navigation|hamburger|burger|open|more)\b/i.test(t) || /^[☰≡]$/.test(el.innerText.trim())) why = "looks like a menu button";
      }
      // Skip ordinary links that leave the page.
      if (why && el.tagName === "A" && !/^#|^javascript:/i.test(el.getAttribute("href") || "#") && !el.hasAttribute("aria-expanded") && !el.hasAttribute("aria-haspopup")) why = null;
      if (why) out.push({ sel: sel(el), name: name(el), nth, why, popup: !!(hp && hp !== "false") });
    }
    return out;
  });
}
// What the page looks like right now, to tell whether opening did anything.
async function snapshot(i) {
  return page.evaluate((i) => {
    const el = document.querySelector(`[data-a11y-trigger="${i}"]`);
    const vis = [...document.querySelectorAll("body *")].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && (!e.checkVisibility || e.checkVisibility())).length;
    return { expanded: el?.getAttribute("aria-expanded") ?? null, open: el?.tagName === "SUMMARY" ? !!el.parentElement.open : null, vis,
      dialogs: document.querySelectorAll("dialog[open], [role=dialog]:not([hidden]), [aria-modal='true']").length };
  }, i);
}
function opened(a, b) { return (b.expanded === "true" && a.expanded !== "true") || (b.open && !a.open) || b.vis > a.vis || b.dialogs > a.dialogs; }
// Reload, mark what's already visible, and tag trigger number i. Returns false if it's gone.
async function prepare(i) {
  await load();
  return page.evaluate(([i, sels]) => {
    for (const e of document.querySelectorAll("body *")) if (e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && (!e.checkVisibility || e.checkVisibility())) e.dataset.a11yPre = "1";
    // Find the same trigger again by selector + name order.
    const want = sels[i]; let k = 0;
    for (const el of document.querySelectorAll("[aria-expanded], [aria-haspopup], summary, button, [role=button]")) {
      let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id; else { const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; }
      const n = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (s === want.sel && n === want.name) { if (k++ === want.nth) { el.dataset.a11yTrigger = String(i); return true; } }
    }
    return false;
  }, [i, triggersForPrepare]);
}
async function axeKeys() {
  if (!AxeBuilder) return null;
  const r = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const m = new Map();
  for (const v of r.violations) for (const n of v.nodes) m.set(`${v.id}|${n.target.join(" ")}`, { rule: v.id, impact: v.impact, help: v.help, target: n.target.join(" "), html: n.html.slice(0, 200) });
  return m;
}
async function autoOpen() {
  await load();
  const baseAxe = await axeKeys();
  const all = await findTriggers();
  triggersForPrepare = all;
  const states = [];
  for (let i = 0; i < Math.min(all.length, opts.autoOpen); i++) {
    const t = all[i]; const st = { trigger: t.sel, name: t.name, why: t.why };
    states.push(st);
    try {
      if (!(await prepare(i))) { st.result = "trigger not found after reload"; continue; }
      const loc = page.locator(`[data-a11y-trigger="${i}"]`);
      let s0 = await snapshot(i);
      await loc.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(500);
      let s1 = await snapshot(i);
      st.opensWithEnter = opened(s0, s1);
      if (!st.opensWithEnter) {
        // Try a mouse click on a fresh page.
        await prepare(i); s0 = await snapshot(i);
        await page.locator(`[data-a11y-trigger="${i}"]`).click({ timeout: 5000 }); await page.waitForTimeout(500);
        s1 = await snapshot(i);
        st.opensWithMouse = opened(s0, s1);
        if (!st.opensWithMouse) { st.result = "nothing visible changed, so it was not explored"; continue; }
        await page.locator(`[data-a11y-trigger="${i}"]`).focus().catch(() => {});
      }
      st.result = "opened";
      st.change = { ariaExpanded: [s0.expanded, s1.expanded], newVisibleElements: s1.vis - s0.vis, dialogsOpen: s1.dialogs };
      const w = await walk({ fromTop: false, maxTabs: Math.min(40, opts.maxTabs), onlyNew: true });
      st.keyboard = w.keyboard; if (w.modal) st.modal = w.modal;
      if (baseAxe) {
        const now = await axeKeys();
        st.newAxeViolations = [...now.entries()].filter(([k]) => !baseAxe.has(k)).map(([, v]) => v);
      }
      if (t.popup || s1.dialogs > s0.dialogs) {
        // Menus and dialogs should close on Escape (ARIA APG).
        const before = await snapshot(i);
        await page.keyboard.press("Escape"); await page.waitForTimeout(400);
        const after = await snapshot(i);
        st.escapeCloses = before.dialogs > after.dialogs || (before.expanded === "true" && after.expanded === "false") || after.vis < before.vis;
      }
    } catch (e) { st.result = "error: " + String(e.message || e).split("\n")[0]; }
  }
  report.autoOpen = { label: "tool-simulated", cap: opts.autoOpen, triggersFound: all.length, pointerOnlyCandidates: (report.keyboard.fakeClickable || []).length,
    skipped: all.slice(opts.autoOpen).map((t) => ({ trigger: t.sel, name: t.name, why: t.why })),
    axe: AxeBuilder ? "axe ran on each open state; only violations not on the closed page are listed" : "axe not available, so open states were not scanned",
    states };
}

function slug(u) { try { const x = new URL(u); u = x.protocol === "file:" ? x.pathname.split("/").filter(Boolean).slice(-2).join("-") : x.host + x.pathname; } catch {} return u.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(-80) || "page"; }
function suffix() { return (opts.mobile ? "-mobile" : "") + (opts.clicks.length ? "-after-clicks" : ""); }
async function finish() {
  const base = join(outDir, slug(opts.url) + suffix());
  writeFileSync(base + ".explore.json", JSON.stringify(report, null, 2));
  const k = report.keyboard;
  if (k) {
    console.log(`== ${opts.url} (${report.viewport}) · tool-simulated`);
    console.log(`   Tab stops: ${k.totalStops}${k.hitMaxTabs ? " (stopped at --max-tabs)" : ""}${k.trap ? ` · FOCUS TRAP at ${k.trap.at}${k.trap.note ? " (" + k.trap.note + ")" : ""}` : ""}`);
    if (report.modal) console.log(`   Modal dialog: focus stays inside (expected) · Escape releases it: ${report.modal.escapeReleases ? "yes" : "NO"}`);
    console.log(`   No visible focus change: ${k.noVisibleFocus.length} · Off screen when focused: ${k.offScreen.length} · Unnamed: ${k.unnamed.length}`);
    console.log(`   Controls Tab never reached: ${k.notReached.length} · Look clickable but can't be reached: ${k.fakeClickable.length}`);
    for (const f of k.fakeClickable.slice(0, 8)) console.log(`     fake: ${f.sel} "${f.text}"`);
    if (k.toggleNoState?.length) { const pr = k.toggleNoState.filter((t) => t.evidence === "pressed").length; console.log(`   Toggles that hide their on/off state: ${k.toggleNoState.length} (${pr} pressed and compared: tool-simulated; ${k.toggleNoState.length - pr} from name and markup: inferred)`); }
    if (k.vagueNames?.length) console.log(`   Vague names (inferred): ${k.vagueNames.map((v) => `"${v.name}"`).join(", ")}`);
    if (k.emojiNames?.length) console.log(`   Names with emoji (inferred): ${k.emojiNames.map((v) => `"${v.name}"`).join(", ")}`);
    if (k.sameNameDifferentPlace?.length) console.log(`   Same name, different destinations (inferred): ${k.sameNameDifferentPlace.map((v) => `"${v.name}" x${v.count}`).join(", ")}`);
    if (k.faintFocus?.length) console.log(`   Faint focus ring, under 3:1 (tool-simulated): ${k.faintFocus.map((f) => `"${f.name}" ${f.ring.ratio}:1`).join(", ")}`);
    if (k.obscuredFocus?.length) console.log(`   Focus covered by other content (tool-simulated): ${k.obscuredFocus.map((f) => `"${f.name}" ${f.obscured.all ? "entirely" : `${f.obscured.covered}/5 points`} under ${f.obscured.by}`).join(", ")}`);
    if (k.focusContrast?.length) console.log(`   Text that fails contrast only when focused (tool-simulated): ${k.focusContrast.map((f) => `"${f.name}" ${f.focus.ratio}:1`).join(", ")}`);
    if (k.hoverContrast) console.log(`   Hover contrast: ${k.hoverContrast.checked} hovered, ${k.hoverContrast.failing.length} fail only on hover${k.hoverContrast.failing.length ? ": " + k.hoverContrast.failing.map((f) => `${f.sel} ${f.hover.ratio}:1`).join(", ") : ""}; ${k.hoverContrast.unmeasured} over images or gradients not measured`);
    if (k.themeToggle) console.log(`   Theme switch found: ${k.themeToggle.clickSel} ("${k.themeToggle.name}")`);
    if (k.pressCheck) console.log(`   Press and compare: ${k.pressCheck.pressed.length} pressed, ${k.pressCheck.skipped.length} skipped (${[...new Set(k.pressCheck.skipped.map((x) => x.why))].join("; ") || "none"})`);
    for (const t of (k.toggleNoState || []).slice(0, 8)) console.log(`     toggle: ${t.sel} "${t.text}"`);
    for (const s of k.noVisibleFocus.slice(0, 8)) console.log(`     no focus change: ${s.sel} "${s.name}"`);
    if (report.ariaSnapshotFile) console.log(`   Accessibility tree: ${report.ariaSnapshotFile}`);
    const ao = report.autoOpen;
    if (ao) {
      console.log(`   Auto-open: ${ao.triggersFound} trigger(s) found${!ao.triggersFound ? (ao.pointerOnlyCandidates ? ` (but ${ao.pointerOnlyCandidates} pointer-only element(s) look clickable: try them with --click)` : " (no candidates on the page)") : ""}, ${ao.states.length} tried${ao.skipped.length ? `, ${ao.skipped.length} skipped (cap ${ao.cap})` : ""}. Counts are for newly shown content only.`);
      for (const s of ao.states) {
        if (s.result !== "opened") { console.log(`     ${s.trigger} "${s.name}" (${s.why}): ${s.result}`); continue; }
        const sk = s.keyboard; const bits = [];
        bits.push(s.opensWithEnter ? "opens with Enter" : "OPENS WITH MOUSE ONLY");
        if (sk.notReached.length) bits.push(`${sk.notReached.length} new control(s) Tab never reached: ${sk.notReached.map((c) => `"${c.text}"`).join(", ")}`);
        if (sk.noVisibleFocus.length) bits.push(`${sk.noVisibleFocus.length} with no visible focus`);
        if (sk.unnamed.length) bits.push(`${sk.unnamed.length} unnamed`);
        if (sk.fakeClickable.length) bits.push(`${sk.fakeClickable.length} fake clickable`);
        if (sk.trap) bits.push(`FOCUS TRAP at ${sk.trap.at}`);
        if (s.newAxeViolations?.length) bits.push(`new axe: ${s.newAxeViolations.map((v) => v.rule + " " + v.target).join(", ")}`);
        if (s.escapeCloses === false) bits.push("Escape does not close it");
        console.log(`     ${s.trigger} "${s.name}" (${s.why}): ${bits.join(" · ")}`);
      }
    }
  } else console.log(`== ${opts.url}\n   NOT CHECKED: ${report.error}`);
  console.log(`   -> ${base}.explore.json`);
  await browser.close(); process.exit(0);
}

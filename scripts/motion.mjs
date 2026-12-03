#!/usr/bin/env node
// Motion and media check, in a real headless browser.
// 1. Loads the page twice: normally, and with prefers-reduced-motion: reduce.
//    Each time it lists running CSS and Web Animations, and elements that script
//    moves on their own (sampled twice, 800 ms apart). Anything still moving with
//    reduce on is listed.
// 2. Lists <video> and <audio>: captions or subtitles track, autoplay, muted,
//    loop, controls. Lists embedded players (iframes), whose captions it can't see.
// What the browser reports is tool-verified. Whether it breaks a WCAG criterion
// is a judgment: inferred or needs-human-test.
//
// Usage: node motion.mjs <url> [--out DIR] [--mobile] [--wait MS]

import { mkdirSync, writeFileSync, unlinkSync, readFileSync } from "node:fs";
import { animInfo } from "./anim-info.mjs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opts = { out: "app/motion", mobile: false, wait: 1500, imgTimeout: 60000 };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--help" || a === "-h") { console.log("Usage: node motion.mjs <url> [--out DIR] [--mobile] [--wait MS] [--img-timeout MS]\n  Defaults: --out app/motion, --wait 1500 (ms), --img-timeout 60000 (ms, per image file), desktop 1280x800. Watches ~6 s, or ~10 s if something is still moving."); process.exit(0); }
  else if (a === "--out") opts.out = args[++i];
  else if (a === "--mobile") opts.mobile = true;
  else if (a === "--wait") opts.wait = Number(args[++i]);
  else if (a === "--img-timeout") opts.imgTimeout = Number(args[++i]);
  else if (a.startsWith("--")) { console.error(`Unknown option: ${a}`); process.exit(1); }
  else opts.url = a;
}
if (!opts.url) { console.log("Usage: node motion.mjs <url> [--out DIR] [--mobile] [--wait MS]"); process.exit(1); }

let chromium, devices;
try { ({ chromium, devices } = await import("playwright")); }
catch { console.error(`SCAN_SETUP_NEEDED: run once: cd "${here}" && npm run setup`); process.exit(2); }

const outDir = resolve(opts.out); mkdirSync(outDir, { recursive: true });
const frameBase = join(outDir, slug(opts.url) + (opts.mobile ? "-mobile" : ""));
let browser;
try { browser = await chromium.launch(); } catch (e) {
  console.error("SCAN_SETUP_NEEDED: Playwright can't start its browser. The installed packages and the downloaded browser may not match.");
  console.error(`Run once:  cd "${here}" && npm run setup`);
  console.error(String(e.message || e).split("\n")[0]);
  process.exit(2);
}
const report = { url: opts.url, scannedAt: new Date().toISOString(), viewport: opts.mobile ? "iPhone 13" : "1280x800" };

async function look(reducedMotion) {
  const ctx = await browser.newContext({ ...(opts.mobile ? devices["iPhone 13"] : { viewport: { width: 1280, height: 800 } }), reducedMotion });
  const page = await ctx.newPage();
  const resp = await page.goto(opts.url, { waitUntil: "load", timeout: 30000 });
  // With reduce on, save frames at about 1, 3 and 6 s after load, to show what moves.
  const t0 = Date.now(), frames = [];
  const until = async (sec) => { const ms = t0 + sec * 1000 - Date.now(); if (ms > 0) await page.waitForTimeout(ms); };
  const frameAt = async (sec) => { if (reducedMotion !== "reduce") return; await until(sec); const file = `${frameBase}-reduce-${sec}s.jpg`;
    try { await page.screenshot({ path: file, type: "jpeg", quality: 70 }); frames.push({ t: sec, file }); } catch {} };
  await frameAt(1); await until(Math.max(1, opts.wait / 1000));
  const status = resp?.status() ?? null;
  // Running animations (CSS animations, CSS transitions, Web Animations API).
  const getAnims = () => page.evaluate(() => {
    const sel = (el) => { if (!el || !el.tagName) return "?"; let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
    return document.getAnimations().filter((a) => a.playState === "running").map((a) => {
      const t = a.effect?.getComputedTiming?.() || {};
      const el = a.effect?.target;
      const shown = el && el.getClientRects && el.getClientRects().length && (!el.checkVisibility || el.checkVisibility());
      const rr = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null; return { box: rr ? [rr.x, rr.y, rr.width, rr.height] : null, sel: sel(el), type: a.constructor.name, name: a.animationName || a.transitionProperty || a.id || "", duration: t.duration, iterations: t.iterations === Infinity ? "infinite" : t.iterations, shown: !!shown };
    }).filter((a) => a.shown);
  });
  const anims = await getAnims();
  // Elements moved by script: sample own transform, opacity and position twice.
  const sample = () => page.evaluate(() => {
    const out = {}; let i = 0;
    for (const el of document.querySelectorAll("body *")) {
      if (i++ > 4000) break;
      if (!el.getClientRects().length || el.getAnimations().some((a) => a.playState === "running")) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const m = cs.transform.match(/matrix\(([^)]+)\)/); const angle = m ? Math.atan2(+m[1].split(",")[1], +m[1].split(",")[0]) * 180 / Math.PI : 0;
      out[i] = [[cs.transform, cs.opacity, cs.left, cs.top, cs.marginLeft, el.scrollLeft].join("|"), r.x, r.y, r.width, r.height, angle, +cs.opacity];
      el.dataset.a11yM = i;
    }
    return out;
  });
  // A11Y-10: count real movement only: over 2 px, over 1 degree of rotation, or a 0.05 change in opacity
  // within 0.8 s. Sub-pixel jitter (physics settling, rounding) used to count as "moving".
  const delta = (A, B, k) => { const a = A[k], b = B[k]; if (!a || !b) return null; return { d: Math.hypot(b[1] - a[1], b[2] - a[2]), rot: Math.abs(b[5] - a[5]), op: Math.abs(b[6] - a[6]) }; };
  const moving = (A, B, k) => { const x = delta(A, B, k); return !!x && (x.d > 2 || x.rot > 1 || x.op > 0.05); };
  const s1 = await sample(); await page.waitForTimeout(800); const s2 = await sample();
  const movedIds = Object.keys(s1).filter((k) => k in s2 && moving(s1, s2, k));
  // Look again about 6 s later: is it still going, or did it play once and stop?
  await frameAt(3); await frameAt(6); await until(Math.max(1, opts.wait / 1000) + 5.8);
  const later = await getAnims();
  const s3 = await sample(); await page.waitForTimeout(800); const s4 = await sample();
  const movedLater = new Set(Object.keys(s3).filter((k) => k in s4 && moving(s3, s4, k)));
  // Still something going at ~6 s? Watch to ~10 s before calling it "keeps moving" (A11Y-10).
  let later10 = null, s5 = null, s6 = null, movedAt10 = new Set();
  if (movedLater.size || later.length) {
    await frameAt(10); await until(Math.max(1, opts.wait / 1000) + 9.8);
    later10 = await getAnims(); s5 = await sample(); await page.waitForTimeout(800); s6 = await sample();
    movedAt10 = new Set(Object.keys(s5).filter((k) => k in s6 && moving(s5, s6, k)));
  }
  // Motion that starts on scroll (A11Y-10): with reduce on, scroll in steps and list animations that start.
  const scrollStarted = [];
  if (reducedMotion === "reduce") {
    const seen = new Set([...(later10 || later)].map((a) => `${a.sel}|${a.type}|${a.name}`));
    for (let step = 0; step < 10; step++) {
      const atEnd = await page.evaluate(() => { const y = scrollY; scrollBy(0, Math.round(innerHeight * 0.8)); return scrollY === y; });
      if (atEnd) break; await page.waitForTimeout(450);
      for (const a of await getAnims()) { const k = `${a.sel}|${a.type}|${a.name}`; if (!seen.has(k)) { seen.add(k); scrollStarted.push({ ...a, atStep: step + 1 }); } }
    }
  }
  const lateKeys = new Set(later.map((a) => `${a.sel}|${a.type}|${a.name}`));
  const key10 = new Set((later10 || []).map((a) => `${a.sel}|${a.type}|${a.name}`));
  for (const a of anims) { a.stillGoing6sLater = lateKeys.has(`${a.sel}|${a.type}|${a.name}`) || a.iterations === "infinite";
    a.stillGoing10sLater = later10 ? key10.has(`${a.sel}|${a.type}|${a.name}`) || a.iterations === "infinite" : a.stillGoing6sLater && null; }
  await page.evaluate((l) => { window.__a11yLater = l; }, [...movedLater]);
  const dist = Object.fromEntries([...new Set([...movedIds, ...movedLater])].map((k) => [k, { at1: delta(s1, s2, k), at6: delta(s3, s4, k), at10: s5 ? delta(s5, s6, k) : null }]));
  const scripted = await page.evaluate((ids) => ids.map((i) => document.querySelector(`[data-a11y-m="${i}"]`)).filter(Boolean)
    // Keep the outermost moving element only.
    .filter((el, _, all) => !all.some((o) => o !== el && o.contains(el)))
    .map((el) => { const later = el.dataset.a11yM && window.__a11yLater?.includes(el.dataset.a11yM); let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id; else { const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; } return { id: el.dataset.a11yM, sel: s, text: (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 40), stillGoing6sLater: !!later }; }), movedIds);
  for (const x of scripted) { const dd = dist[x.id]; x.distance = dd; x.stillGoing10sLater = s5 ? movedAt10.has(x.id) : null; delete x.id; }
  // Media.
  const media = reducedMotion === "reduce" ? null : await page.evaluate(async () => {
    const sel = (el) => { let s = el.tagName.toLowerCase(); if (el.id) return s + "#" + el.id; const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; return c ? s + "." + c : s; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const els = [...document.querySelectorAll("video, audio")];
    // A11Y-11: ask each caption track to load, and play each video muted for a moment to learn whether it has sound.
    for (const m of els) for (const t of m.querySelectorAll("track")) if (t.track) t.track.mode = "hidden";
    const before = els.map((m) => ({ paused: m.paused, muted: m.muted, time: m.currentTime, volume: m.volume }));
    for (const m of els) { m.muted = true; try { await m.play(); } catch {} }
    await wait(1500);
    const av = els.map((m, i) => {
      const tracks = [...m.querySelectorAll("track")].filter((t) => ["captions", "subtitles"].includes(t.kind || "subtitles")).map((t) => ({ src: (t.getAttribute("src") || "").slice(0, 120), lang: t.srclang, state: ["none", "loading", "loaded", "error"][t.readyState] || "unknown", cues: t.track?.cues ? t.track.cues.length : null, first: t.track?.cues?.[0]?.text || null }));
      const decoded = m.webkitAudioDecodedByteCount;
      const hasAudio = m.tagName === "AUDIO" ? true : typeof decoded === "number" ? decoded > 0 : (m.audioTracks ? m.audioTracks.length > 0 : null);
      const out = { sel: sel(m), kind: m.tagName.toLowerCase(), src: (m.currentSrc || m.getAttribute("src") || m.querySelector("source")?.getAttribute("src") || "").slice(0, 120),
        captionsTrack: tracks.length > 0, tracks, workingTrack: tracks.some((t) => t.state === "loaded" && t.cues > 0), hasAudio,
        autoplay: m.autoplay, playing: !before[i].paused, muted: before[i].muted, loop: m.loop, controls: m.controls,
        duration: Number.isFinite(m.duration) ? Math.round(m.duration * 10) / 10 : null };
      // A11Y-12: sound that starts on its own. Checked before the muted test play above changed anything.
      const near = m.closest("section, article, figure, li, div");
      const stopper = near ? [...near.querySelectorAll("button, [role=button]")].find((b) => b !== m && /pause|stop|mute|sound|audio|volume/i.test((b.getAttribute("aria-label") || "") + " " + (b.innerText || "") + " " + (b.title || ""))) : null;
      out.sound = { playingWithSound: !before[i].paused && !before[i].muted && before[i].volume > 0, blocked: m.autoplay && before[i].paused && !before[i].muted,
        over3s: m.loop || !Number.isFinite(m.duration) || m.duration > 3, controls: m.controls, nearbyStop: stopper ? (stopper.getAttribute("aria-label") || stopper.innerText || "").trim().slice(0, 40) : null };
      if (before[i].paused) m.pause(); m.muted = before[i].muted;
      return out;
    });
    // A11Y-13: audio-only content and whether a transcript is mentioned nearby (heading, link or text).
    const AUDIO_HOSTS = /spotify\.com|soundcloud\.com|podcasts\.apple\.com|anchor\.fm|buzzsprout|libsyn|podbean|simplecast|transistor\.fm|megaphone\.fm|audioboom/i;
    // Look only in the item's own section (or two levels up), so one transcript link doesn't count for every item on the page.
    const nearTranscript = (el) => { const box = el.closest("section, article, figure, li, details") || el.parentElement?.parentElement || el.parentElement;
      const t = box && box !== document.body && box.tagName !== "MAIN" ? box.innerText || "" : ""; const m = t.match(/[^.\n]*transcript[^.\n]*/i); return m ? m[0].trim().slice(0, 80) : null; };
    const audioItems = [
      ...[...document.querySelectorAll("audio")].map((m) => ({ kind: "audio element", sel: sel(m), src: (m.currentSrc || m.getAttribute("src") || "").slice(0, 120), transcript: nearTranscript(m) })),
      ...[...document.querySelectorAll("a[href]")].filter((a) => /\.(mp3|m4a|wav|ogg|oga|aac|flac|opus)(\?|#|$)/i.test(a.getAttribute("href"))).map((a) => ({ kind: "link to an audio file", sel: sel(a), src: a.getAttribute("href").slice(0, 120), text: (a.innerText || "").trim().slice(0, 60), transcript: nearTranscript(a) })),
      ...[...document.querySelectorAll("iframe")].filter((f) => AUDIO_HOSTS.test(f.getAttribute("src") || "")).map((f) => ({ kind: "embedded audio player", sel: sel(f), src: (f.getAttribute("src") || "").slice(0, 120), transcript: nearTranscript(f) })),
    ];
    const players = [...document.querySelectorAll("iframe")].map((f) => f.getAttribute("src") || "").filter((s) => /youtube|youtu\.be|vimeo|wistia|loom|spotify|soundcloud|player/i.test(s)).map((src) => ({ src: src.slice(0, 120) }));
    return { av, players, audioItems };
  });
  // A11Y-11: three frames per video (first 3 videos), so the reviewer can look for burned-in captions.
  if (media) for (const [vi, v] of media.av.filter((x) => x.kind === "video").slice(0, 3).entries()) {
    v.frames = [];
    for (const [fi, at] of [0.25, 0.5, 0.75].entries()) {
      try {
        const loc = page.locator(v.sel).first();
        await loc.evaluate((m, at) => new Promise((res) => { m.pause(); if (!Number.isFinite(m.duration)) return res(); m.addEventListener("seeked", () => res(), { once: true }); m.currentTime = m.duration * at; setTimeout(res, 1500); }), at);
        const file = `${frameBase}-video-${vi + 1}-${fi + 1}.jpg`;
        await loc.screenshot({ path: file, type: "jpeg", quality: 70, timeout: 3000 }); v.frames.push({ at, file });
      } catch {}
    }
  }
  // A11Y-16: animated images (GIF, APNG, animated WebP). Read each file's own frame count, timing and loop
  // setting; reduced motion doesn't stop these, and the motion samples above can't see them.
  if (media) {
    media.animatedImages = [];
    const cands = await page.evaluate(() => {
      const out = []; let i = 0;
      for (const el of document.querySelectorAll("img")) {
        const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 40 || !el.getClientRects().length) continue;
        let s = "img"; if (el.id) s += "#" + el.id; else { const c = (el.getAttribute("class") || "").trim().split(/\s+/)[0]; if (c) s += "." + c; }
        el.dataset.a11yAnim = String(i); out.push({ i: i++, sel: s, src: el.currentSrc || el.src, alt: el.getAttribute("alt") });
        if (out.length >= 20) break;
      }
      return out;
    });
    // R12: a file that can't be read is recorded here, never dropped. A slow download once hid two looping GIFs.
    media.animatedImagesUnread = [];
    for (const c of cands) {
      let buf = null, why = "";
      // Formats that can't hold an animation this script reads: skip the download.
      let path = c.src; try { path = new URL(c.src).pathname; } catch {}
      if (/\.(jpe?g|svg|ico|bmp)$/i.test(path)) continue;
      try {
        if (c.src.startsWith("file:")) buf = readFileSync(fileURLToPath(c.src));
        else if (/^https?:/.test(c.src)) {
          // Try the file without query parameters first: image CDNs (Framer's included) resize on request,
          // and resizing a large GIF can take longer than the timeout. Fall back to the address as given.
          const tries = c.src.includes("?") ? [c.src.split("?")[0], c.src] : [c.src];
          for (const u of tries) {
            try { const r = await ctx.request.get(u, { timeout: opts.imgTimeout }); const len = Number(r.headers()["content-length"] || 0);
              if (!r.ok()) { why = `the server answered ${r.status()}`; continue; }
              if (len > 30e6) { why = `the file is over 30 MB (${(len / 1e6).toFixed(0)} MB)`; break; }
              buf = await r.body(); break;
            } catch (e) { why = /timeout/i.test(String(e.message || e)) ? `the download didn't finish in ${Math.round(opts.imgTimeout / 1000)} s` : "the download failed"; }
          }
        } else continue; // data: and blob: images aren't read
      } catch { why = "the file couldn't be opened"; }
      if (!buf) {
        // Read just the start of the file: enough to tell the format and, for most GIFs, the loop setting.
        let head = null;
        if (/^https?:/.test(c.src)) { try { const r = await ctx.request.get(c.src.split("?")[0], { timeout: Math.min(20000, opts.imgTimeout), headers: { Range: "bytes=0-524287" } });
          if (r.status() === 206) { const i = animInfo(await r.body()); if (["gif", "apng", "png", "webp"].includes(i.format)) head = { format: i.format, loops: i.loops, framesSeen: i.frames }; } } catch {} }
        media.animatedImagesUnread.push({ ...c, src: c.src.slice(0, 160), why: why || "the file couldn't be read", head });
        continue;
      }
      const info = animInfo(buf); if (!info.animated) continue;
      media.animatedImages.push({ ...c, src: c.src.startsWith("data:") ? "(inline image data)" : c.src.slice(0, 160), ...info, bytes: buf.length });
    }
    const flagged = media.animatedImages.filter((a) => a.loops === "forever" || a.durationMs > 5000).slice(0, 3);
    for (const a of flagged) a.shots = [];
    for (const t of flagged.length ? [0, 3, 6] : []) {
      if (t) await page.waitForTimeout(3000);
      for (const [k, a] of flagged.entries()) {
        try { const loc = page.locator(`[data-a11y-anim="${a.i}"]`); await loc.evaluate((e) => e.scrollIntoView({ block: "center" }));
          const file = `${frameBase}-anim-${k + 1}-${t}s.jpg`; await loc.screenshot({ path: file, type: "jpeg", quality: 70, timeout: 3000 }); a.shots.push({ at: t, file }); } catch {}
      }
    }
  }
  await ctx.close();
  // Where things moved, across all samples: the report crops the frames to this box.
  let box = null;
  const grow = (b) => { if (!b || b[2] < 1 || b[3] < 1) return; const [x, y, w, h] = b; box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[0] + box[2], x + w) - Math.min(box[0], x), Math.max(box[1] + box[3], y + h) - Math.min(box[1], y)] : [x, y, w, h]; };
  for (const id of new Set([...movedIds, ...movedLater])) for (const s of [s1, s2, s3, s4]) if (s[id]) grow(s[id].slice(1));
  for (const a of [...anims, ...later]) grow(a.box);
  const vp = page.viewportSize();
  let crop = null;
  if (box) { const pad = 40, x = Math.max(0, box[0] - pad), y = Math.max(0, box[1] - pad);
    crop = { x, y, w: Math.min(vp.width - x, Math.max(box[2] + 2 * pad, 320)), h: Math.min(vp.height - y, Math.max(box[3] + 2 * pad, 180)), vw: vp.width, vh: vp.height };
    if (crop.w <= 0 || crop.h <= 0) crop = null; }
  return { status, anims, scripted, media, frames, crop, scrollStarted, watched10: !!later10 };
}

const normal = await look("no-preference");
report.httpStatus = normal.status;
if (normal.status >= 400) report.error = `HTTP ${normal.status}`;
else {
  const reduce = await look("reduce");
  const key = (a) => `${a.sel}|${a.type}|${a.name}`;
  report.motion = {
    label: "tool-verified (what the browser reports); whether it's a problem is inferred",
    normal: { animations: normal.anims, scriptMoved: normal.scripted },
    reduce: { animations: reduce.anims, scriptMoved: reduce.scripted },
    stoppedWithReduce: normal.anims.filter((a) => !reduce.anims.some((b) => key(b) === key(a))).length + normal.scripted.filter((a) => !reduce.scripted.some((b) => b.sel === a.sel)).length,
    stillMovingWithReduce: [
      ...reduce.anims.map((a) => ({ ...a, how: "animation" })),
      ...reduce.scripted.map((a) => ({ ...a, how: "moved by script" })),
    ],
    reduceFrames: reduce.frames,
    watchedTo10s: reduce.watched10,
    startedOnScrollWithReduce: reduce.scrollStarted,
    reduceFrameCrop: reduce.crop,
    note: "Sampled at about 1.5, 6 and (if still moving) 10 s after load, in a headless browser; real-browser timing can differ. Movement counts only over 2 px, 1 degree or a 0.05 opacity change in 0.8 s. With reduce on, the page was scrolled in steps to find motion that starts on scroll. Motion started by hovering or clicking was not checked.",
  };
  const m = normal.media;
  report.media = {
    av: m.av,
    // A11Y-11: captions are for video with sound. Silent video needs a text description instead, if it carries meaning.
    noCaptionsTrack: m.av.filter((x) => x.kind === "video" && !x.workingTrack && x.hasAudio !== false && !x.captionsTrack),
    emptyOrBrokenTrack: m.av.filter((x) => x.captionsTrack && !x.workingTrack),
    silentVideo: m.av.filter((x) => x.kind === "video" && x.hasAudio === false && !(x.autoplay && x.loop)),
    loopingVideo: m.av.filter((x) => x.kind === "video" && x.loop && (x.autoplay || x.playing)),
    animatedImages: m.animatedImages || [],
    animatedImagesUnread: m.animatedImagesUnread || [],
    audioNeedsTranscriptCheck: m.av.filter((x) => x.kind === "audio"),
    autoplays: m.av.filter((x) => x.autoplay || x.playing),
    autoplaysWithSound: m.av.filter((x) => x.sound && (x.sound.playingWithSound || x.sound.blocked) && x.hasAudio !== false),
    audioItems: m.audioItems || [],
    embeddedPlayers: m.players,
    note: "Audio needs a transcript nearby, not a <track>: needs-human-test. A missing <track> on video is tool-verified. Whether the media needs captions (speech, sound that carries meaning) or has them burned in is needs-human-test. Captions inside embedded players are not-checked.",
  };
}
// Keep the frames only when something still moved with reduce on.
if (report.motion && !report.motion.stillMovingWithReduce.length) { for (const f of report.motion.reduceFrames || []) { try { unlinkSync(f.file); } catch {} } report.motion.reduceFrames = []; }
const base = join(outDir, slug(opts.url) + (opts.mobile ? "-mobile" : ""));
writeFileSync(base + ".motion.json", JSON.stringify(report, null, 2));
if (report.error) console.log(`== ${opts.url}\n   NOT CHECKED: ${report.error}`);
else {
  const mo = report.motion, me = report.media;
  console.log(`== ${opts.url} (${report.viewport})`);
  console.log(`   Moving after load: ${mo.normal.animations.length} animation(s), ${mo.normal.scriptMoved.length} moved by script · with reduced motion on: ${mo.stillMovingWithReduce.length} still moving`);
  const fmt = (d) => d ? `${d.d.toFixed(1)} px${d.rot > 1 ? `, ${d.rot.toFixed(0)}°` : ""}` : "";
  for (const a of mo.stillMovingWithReduce.slice(0, 10)) { const keeps = a.stillGoing10sLater ?? a.stillGoing6sLater; const dd = a.distance?.at10 || a.distance?.at6;
    console.log(`     still moving: ${a.sel} (${a.how}${a.name ? " " + a.name : ""}${a.iterations === "infinite" ? ", infinite" : ""}${a.text ? ` "${a.text}"` : ""}) · ${keeps ? `KEEPS MOVING (still going ~${a.stillGoing10sLater != null ? 10 : 6} s later${dd ? `, ${fmt(dd)} in 0.8 s` : ""})` : `plays on load, stopped within ~${mo.watchedTo10s ? 10 : 6} s`}`); }
  if (mo.startedOnScrollWithReduce?.length) console.log(`   Starts on scroll with reduced motion on: ${mo.startedOnScrollWithReduce.map((a) => `${a.sel} (${a.type}${a.name ? " " + a.name : ""})`).join(", ")}`);
  console.log(`   Media: ${me.av.length} video/audio · video with no captions track: ${me.noCaptionsTrack.length} · autoplay: ${me.autoplays.length} (with sound: ${me.autoplaysWithSound.length}) · embedded players: ${me.embeddedPlayers.length}`);
  for (const x of me.av) console.log(`     ${x.sel}: ${x.kind === "audio" ? "audio (check for a transcript)" : x.workingTrack ? `captions track (${x.tracks.find((t) => t.cues)?.cues} cues)` : x.captionsTrack ? `captions track ${x.tracks.map((t) => t.state + ", " + (t.cues ?? "?") + " cues").join("; ")}` : "NO captions track"}${x.kind === "video" ? (x.hasAudio === false ? ", silent" : x.hasAudio ? ", has sound" : ", sound unknown") : ""}${x.frames?.length ? `, ${x.frames.length} frames saved` : ""}${x.autoplay || x.playing ? ", autoplays" + (x.muted ? " (muted)" : " WITH SOUND") : ""}${x.loop ? ", loops" : ""}${x.controls ? "" : ", no controls"}`);
  for (const a of me.animatedImages || []) console.log(`     animated ${a.format}: ${a.sel} · ${a.frames} frames, ${(a.durationMs / 1000).toFixed(1)} s per loop, ${a.loops === "forever" ? "loops forever" : a.loops === 1 ? "plays once" : `plays ${a.loops} times`}, ${(a.bytes / 1e6).toFixed(1)} MB${a.loops === "forever" || a.durationMs > 5000 ? " -> runs over 5 s or loops" : ""}`);
  for (const a of me.animatedImagesUnread || []) console.log(`     IMAGE NOT CHECKED: ${a.sel} · ${a.why}${a.head ? ` · the start of the file says ${a.head.format}${a.head.loops === "forever" ? ", set to loop forever" : ""}` : ""} · ${a.src}`);
  for (const x of me.autoplaysWithSound || []) console.log(`     sound on its own: ${x.sel} · ${x.sound.playingWithSound ? "playing with sound" : "set to autoplay with sound (blocked here)"}${x.sound.over3s ? ", over 3 s" : ""}${x.sound.controls ? ", has controls" : x.sound.nearbyStop ? `, nearby control "${x.sound.nearbyStop}"` : ", no way to stop it found"}`);
  for (const x of me.audioItems || []) console.log(`     audio (${x.kind}): ${x.sel} · ${x.transcript ? `transcript mentioned nearby: "${x.transcript}"` : "no transcript found nearby"}`);
  for (const p of me.embeddedPlayers) console.log(`     embedded player (captions not-checked): ${p.src}`);
}
console.log(`   -> ${base}.motion.json`);
await browser.close();

function slug(u) { try { const x = new URL(u); u = x.protocol === "file:" ? x.pathname.split("/").filter(Boolean).slice(-2).join("-") : x.host + x.pathname; } catch {} return u.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(-80) || "page"; }

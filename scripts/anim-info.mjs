// Reads an image file's own animation data, with no libraries (A11Y-16).
// Supports GIF, APNG (animated PNG) and animated WebP. Returns
//   { format, animated, frames, durationMs, loops }  where loops is "forever" or a number of plays,
// or { format: "unknown" } for anything else. What it reads is what the file says; browsers
// play delays under 20 ms as 100 ms, and so does this.

const u16le = (b, i) => b[i] | (b[i + 1] << 8);
const u24le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32le = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const u16be = (b, i) => (b[i] << 8) | b[i + 1];
const u32be = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const str = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
const clampDelay = (ms) => (ms < 20 ? 100 : ms);

function gif(b) {
  let i = 13, frames = 0, duration = 0, loops = 1, pending = 0;
  const flags = b[10];
  if (flags & 0x80) i += 3 * (1 << ((flags & 7) + 1));
  const skipBlocks = () => { while (i < b.length && b[i] !== 0) i += b[i] + 1; i++; };
  while (i < b.length) {
    const t = b[i++];
    if (t === 0x3b) break; // trailer
    if (t === 0x21) {
      const label = b[i++];
      if (label === 0xf9 && b[i] === 4) { pending = clampDelay(u16le(b, i + 2) * 10); i += 6; continue; }
      if (label === 0xff && b[i] === 11 && str(b, i + 1, 11).startsWith("NETSCAPE2.")) {
        i += 12; if (b[i] >= 3 && b[i + 1] === 1) { const n = u16le(b, i + 2); loops = n === 0 ? "forever" : n + 1; }
        skipBlocks(); continue;
      }
      skipBlocks(); continue;
    }
    if (t === 0x2c) {
      frames++; duration += pending || 100; pending = 0;
      const lf = b[i + 8]; i += 9;
      if (lf & 0x80) i += 3 * (1 << ((lf & 7) + 1));
      i++; // LZW minimum code size
      skipBlocks(); continue;
    }
    break; // unknown block: stop reading
  }
  return { format: "gif", animated: frames > 1, frames, durationMs: duration, loops: frames > 1 ? loops : 1 };
}

function png(b) {
  let i = 8, frames = 0, duration = 0, loops = 1, actl = false;
  while (i + 8 <= b.length) {
    const len = u32be(b, i), type = str(b, i + 4, 4), d = i + 8;
    if (type === "acTL") { actl = true; frames = u32be(b, d); const plays = u32be(b, d + 4); loops = plays === 0 ? "forever" : plays; }
    if (type === "fcTL") { const num = u16be(b, d + 20), den = u16be(b, d + 22) || 100; duration += clampDelay(Math.round((num / den) * 1000)); }
    if (type === "IEND") break;
    i = d + len + 4;
  }
  return { format: actl ? "apng" : "png", animated: actl && frames > 1, frames: actl ? frames : 1, durationMs: actl ? duration : 0, loops: actl && frames > 1 ? loops : 1 };
}

function webp(b) {
  let i = 12, frames = 0, duration = 0, loops = 1, animFlag = false;
  while (i + 8 <= b.length) {
    const type = str(b, i, 4), len = u32le(b, i + 4), d = i + 8;
    if (type === "VP8X") animFlag = !!(b[d] & 0x02);
    if (type === "ANIM") { const n = u16le(b, d + 4); loops = n === 0 ? "forever" : n; }
    if (type === "ANMF") { frames++; duration += clampDelay(u24le(b, d + 12)); }
    i = d + len + (len & 1);
  }
  return { format: "webp", animated: animFlag && frames > 1, frames: Math.max(frames, 1), durationMs: duration, loops: animFlag && frames > 1 ? loops : 1 };
}

export function animInfo(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  try {
    if (str(b, 0, 4) === "GIF8") return gif(b);
    if (b[0] === 0x89 && str(b, 1, 3) === "PNG") return png(b);
    if (str(b, 0, 4) === "RIFF" && str(b, 8, 4) === "WEBP") return webp(b);
  } catch (e) { return { format: "unreadable", error: String(e.message || e) }; }
  return { format: "unknown" };
}

// Run on its own: node anim-info.mjs <image file> [...]  prints what each file says about its animation.
import { fileURLToPath } from "node:url";
if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:path")).resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log("Usage: node anim-info.mjs <image file> [...]\n  Reads GIF, APNG and animated WebP files and prints { format, animated, frames, durationMs, loops }.\n  Used by motion.mjs (A11Y-16); no options. Local files only.");
  } else {
    const { readFileSync } = await import("node:fs");
    for (const f of args) { try { console.log(f, JSON.stringify(animInfo(readFileSync(f)))); } catch (e) { console.log(f, "can't read:", e.message); } }
  }
}

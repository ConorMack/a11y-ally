// Test server for R12: a looping GIF that downloads slowly, and one that is lazy-loaded below the fold.
// Usage: node fixtures/slow-image-server.mjs [port]   (default 8765; stop it with Ctrl+C)
//
// Expected results, written before the fix:
//   node motion.mjs http://127.0.0.1:8765/ --img-timeout 3000
//     lazy.gif  -> flagged: 80 frames, 8 s per loop, loops forever (lazy loading must not hide it)
//     slow.gif  -> "IMAGE NOT CHECKED": the download didn't finish in 3 s; the start of the file says gif, loops forever
//   node motion.mjs http://127.0.0.1:8765/            (default 60 s per image)
//     both flagged; slow.gif takes about 8 s
// slow.gif is sent over about 8 s. A request for just the start of the file (Range) is answered at once.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const gif = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "media", "long-loop.gif"));
const port = Number(process.argv[2] || 8765);
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Slow and lazy animated images</title>
<style>body { font: 16px/1.5 system-ui; padding: 24px; } img { display: block; width: 160px; height: 90px; } .gap { height: 3000px; }</style></head>
<body><main><h1>Slow and lazy animated images</h1>
<img id="slow" src="/slow.gif?width=160" width="160" height="90" alt="Test pattern, slow download">
<div class="gap"></div>
<img id="lazy" loading="lazy" src="/lazy.gif" width="160" height="90" alt="Test pattern, lazy-loaded">
</main></body></html>`;

createServer((req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(page); }
  if (path === "/lazy.gif") { res.writeHead(200, { "content-type": "image/gif", "content-length": gif.length }); return res.end(gif); }
  if (path === "/slow.gif") {
    const range = /^bytes=0-(\d+)$/.exec(req.headers.range || "");
    if (range) { const part = gif.subarray(0, Math.min(gif.length, Number(range[1]) + 1));
      res.writeHead(206, { "content-type": "image/gif", "content-length": part.length, "content-range": `bytes 0-${part.length - 1}/${gif.length}` }); return res.end(part); }
    res.writeHead(200, { "content-type": "image/gif", "content-length": gif.length });
    const chunks = 16, size = Math.ceil(gif.length / chunks); let i = 0;
    const timer = setInterval(() => { res.write(gif.subarray(i * size, (i + 1) * size)); if (++i >= chunks) { clearInterval(timer); res.end(); } }, 500);
    req.on("close", () => clearInterval(timer));
    return;
  }
  res.writeHead(404); res.end();
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));

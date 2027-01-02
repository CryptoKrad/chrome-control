// lab/serve.mjs — serves lab/site on 127.0.0.1. A path under /slow/<ms>/ is the same file, sent after that many
// milliseconds, so a page that loads slowly can be measured;
// under /drip/<ms>/ its second half comes that much later, so a download takes time. Run: node lab/serve.mjs [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("./site/", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".csv": "text/csv" };
export function serve(port) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1"), slow = /^\/(?:slow|drip)\/(\d+)\/(.*)$/.exec(url.pathname), drip = url.pathname.startsWith("/drip/"), name = decodeURIComponent(slow ? slow[2] : url.pathname.slice(1)) || "index.html";
    const file = path.join(site, name);
    if (!file.startsWith(site)) { res.writeHead(403).end(); return; }
    const late = () => new Promise((r) => setTimeout(r, Math.min(Number(slow[1]), 20_000)));
    if (slow && !drip) await late();
    try { const body = await readFile(file); res.writeHead(200, { "content-type": TYPES[path.extname(name)] ?? "application/octet-stream", "cache-control": "no-store" }); if (drip) { res.write(body.subarray(0, body.length >> 1)); await late(); res.end(body.subarray(body.length >> 1)); } else res.end(body); } catch { res.writeHead(404).end("not here"); }
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const port = Number(process.argv[2]) || 8799; await serve(port); console.log(`http://127.0.0.1:${port}/`); }

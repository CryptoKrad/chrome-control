// lab/bench.mjs — how long each command takes and how much it prints, in a throwaway browser on the lab pages.
// Run: node lab/bench.mjs [runs] [path to another checkout's chrome-control.mjs]. It prints one JSON line per command:
// p50 and p95 in milliseconds (with fewer than 20 runs p95 is the slowest run), and the characters printed.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { serve } from "./serve.mjs";

const runs = Number(process.argv[2]) || 8, tool = path.resolve(process.argv[3] ?? new URL("../chrome-control.mjs", import.meta.url).pathname);
const PORT = Number(process.env.CHROME_CONTROL_E2E_PORT) || 8812, home = mkdtempSync("/tmp/cc-bench-"), at = `http://127.0.0.1:${PORT}/`;
const env = { ...process.env, CHROME_CONTROL_HOME: home, CHROME_CONTROL_BROWSER: "bench" };
const server = await serve(PORT);
// not a sync spawn: the page's server lives in this process
const cc = (...args) => new Promise((ok) => { const t = performance.now(), p = spawn(process.execPath, [tool, ...args], { cwd: home, env }); let out = ""; p.stdout.on("data", (d) => (out += d)); p.on("close", (code) => ok({ code, out, ms: performance.now() - t })); });
const CASES = [
  ["read", () => ["read"]], ["find", () => ["find", "Sync view"]],
  ["press, answers at once", (i) => ["press", i % 2 ? "Frame view" : "Sync view", "button"], "index.html"],
  ["fill", (i) => ["fill", "Plain field", `value ${"abcdefgh"[i % 8]}`]], ["type", () => ["type", "Search box", "x"]],
  ["press, answers after 1.2 s", () => ["press", "Save with a sign", "button"], "async.html"],
  ["press a link", (i) => ["press", i % 2 ? "Back" : "Second page", "link"], "index.html"],
  ["open", (i) => ["open", `${at}${i % 2 ? "two" : "fields"}.html`]],
];
try {
  const up = await cc("launch", "bench", `${at}index.html`);
  if (up.code) throw new Error(up.out);
  await cc("read"); await cc("press", "Frame view", "button");
  for (const [name, args, page] of CASES) {
    if (page) { const r = await cc("open", at + page); if (r.code) throw new Error(`open ${page}: exit ${r.code}: ${r.out.split("\n")[0]}`); }
    const rows = [];
    for (let i = 0; i < runs; i++) { const r = await cc(...args(i)); rows.push(r); if (r.code) throw new Error(`${name}: exit ${r.code}: ${r.out.split("\n")[0]}`); }   // the time of a command that failed says nothing
    const ms = rows.map((r) => r.ms).sort((a, b) => a - b), size = rows.map((r) => r.out.length).sort((a, b) => a - b);
    console.log(JSON.stringify({ command: name, runs, p50: Math.round(ms[runs >> 1]), p95: Math.round(ms[Math.min(runs - 1, Math.ceil(runs * 0.95) - 1)]), characters: size[runs >> 1] }));
  }
} finally { await cc("quit", "bench"); await cc("stop"); server.close(); await new Promise((r) => setTimeout(r, 1500)); rmSync(home, { recursive: true, force: true }); }

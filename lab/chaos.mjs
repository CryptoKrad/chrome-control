// lab/chaos.mjs — faults on purpose, on the real driver and a real browser of the tool's own, on a temp profile. The page counts
// the presses that reached it, so it is the judge: never more than were sent, and never fewer than the tool said were done.
// Run: node lab/chaos.mjs [--app chrome|brave] [rounds of each fault, else 3]. It touches only what it started itself: the
// driver is found by this run's own socket. chaos.test.mjs does the same with a made-up driver, on any machine.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { serve } from "./serve.mjs";

const at = process.argv.indexOf("--app"), app = at >= 0 ? process.argv[at + 1] : "chrome", rounds = Number(process.argv.slice(2).find((x) => /^\d+$/.test(x))) || 3;
const PORT = Number(process.env.CHROME_CONTROL_E2E_PORT) || 8822, tool = new URL("../chrome-control.mjs", import.meta.url).pathname, home = mkdtempSync("/tmp/cc-chaos-");
const env = { ...process.env, CHROME_CONTROL_HOME: home, CHROME_CONTROL_BROWSER: "chaos", CHROME_CONTROL_APP: app };
const start = (...args) => { const p = spawn(process.execPath, [tool, ...args], { cwd: home, env }); let out = ""; for (const x of [p.stdout, p.stderr]) x.on("data", (d) => (out += d)); return { p, end: new Promise((ok) => p.on("close", (code, signal) => ok({ code, signal, out }))) }; };
const cc = (...args) => start(...args).end, nap = (ms) => new Promise((r) => setTimeout(r, ms));
const driver = () => { try { return execFileSync("pgrep", ["-f", `serve --no-overlay --socket ${home}/`], { encoding: "utf8" }).trim().split("\n").map(Number); } catch { return []; } };
let hit = 0;   // how many drivers the last fault reached: a fault that reaches none proves nothing
const signal = (s) => { for (const pid of driver()) try { process.kill(pid, s); hit++; } catch { /* it ended by itself */ } };
const count = async () => { for (let i = 0; i < 5; i++) { const n = /count (\d+)/.exec((await cc("find", "count ")).out)?.[1]; if (n) return Number(n); await nap(500); } throw new Error("the page's count cannot be read"); };
const press = () => start("press", "Count", "button");

/** [name, what is done, whether every press that the tool called done must be all that the page counted] */
const FAULTS = [
  ["no fault", async () => [await press().end], true],
  ["the driver is killed during a press", async () => { const x = press(); await nap(Math.random() * 2000); signal("SIGKILL"); return [await x.end]; }, false],
  ["the driver stands still for 3 s during a press", async () => { const x = press(); await nap(Math.random() * 1200); signal("SIGSTOP"); await nap(3000); signal("SIGCONT"); return [await x.end]; }, false],
  ["three commands press at the same time", async () => Promise.all([press().end, press().end, press().end]), true],
  ["the command itself is killed during a press", async () => { const x = press(); await nap(300 + Math.random() * 1500); x.p.kill("SIGKILL"); await x.end; return [{ code: null, out: "" }, await press().end]; }, false],
];

const server = await serve(PORT); let bad = 0;
try {
  const up = await cc("launch", "chaos", `http://127.0.0.1:${PORT}/count.html`);
  if (up.code) throw new Error(`launch: exit ${up.code}: ${up.out}`);
  await cc("find", "count "); await press().end;   // a browser may drop its first action after the launch
  for (let r = 0; r < rounds; r++) for (const [name, does, exact] of FAULTS) {
    const before = await count(), t = Date.now(); hit = 0; const got = await does(), ms = Date.now() - t, went = (await count()) - before;
    const said = got.filter((x) => x.code === 0 && /count \d+/.test(x.out)).length, claims = path.join(home, "claims"), locks = existsSync(claims) ? readdirSync(claims).filter((f) => f.endsWith(".lock")) : [];
    const missed = /driver/.test(name) && !hit; const why = missed ? "no driver was reached, so nothing was tried" : went > got.length ? "a press was sent twice" : went < said ? "a press that was called done never came" : exact && went !== said ? "the tool did not say what was done" : got.some((x) => x.code !== null && ![0, 1, 3, 5].includes(x.code)) ? "an exit that is not in the list" : locks.length ? "the browser stayed locked" : null;
    if (why) bad++;
    console.log(`${why ? "BROKEN" : "ok    "} ${name}: ${/driver/.test(name) ? `${hit} signals, ` : ""}${got.length} sent, ${went} counted, ${said} called done, exits ${got.map((x) => x.code ?? "killed").join(" ")}, ${ms} ms${why ? `: ${why}\n${got.map((x) => x.out).join("\n")}` : ""}`);
  }
  const log = path.join(home, "faults.log");
  console.log(`the tool's own fault log:\n${existsSync(log) ? readFileSync(log, "utf8").trim() : "empty"}`);
  console.log(`${rounds * FAULTS.length} rounds in ${app}, ${bad} broken`);
} finally { signal("SIGCONT"); await cc("quit", "chaos"); await cc("stop"); server.close(); await nap(1500); rmSync(home, { recursive: true, force: true }); }
process.exit(bad ? 1 : 0);

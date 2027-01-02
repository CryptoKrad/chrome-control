// lab/verify.mjs — is this version good? One command, the quick checks first, and one line at the end for the commit message.
// Run: node lab/verify.mjs [--browser [chrome|brave]] [--proofs "<part of a name>, <part of another>" | --proofs all]
// A check that could not run is "not run", with the reason, and never counts as passed.
import { execFileSync, spawn } from "node:child_process";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";

/** Why this Mac cannot give a true answer now, or null. A starved Mac breaks the tests' time limits, and a check must not be what drains it. */
export const unfit = ({ load, battery, charging }) => (load > 60 ? `this Mac is too busy for a true answer (load ${Math.round(load)}, at most 60)` : battery !== null && battery < 20 ? `the battery is at ${battery} %${charging ? ", and still charging" : ""} (at least 20)` : null);
const now = () => { let b = ""; try { b = execFileSync("pmset", ["-g", "batt"], { encoding: "utf8" }); } catch { /* not a Mac */ } const m = /(\d+)%; (\w+)/.exec(b); return unfit({ load: loadavg()[0], battery: m ? Number(m[1]) : null, charging: m?.[2] === "charging" }); };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
const root = fileURLToPath(new URL("..", import.meta.url)), arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]?.startsWith("--") === false ? process.argv[i + 1] : ""; };
const browser = arg("--browser"), proofs = arg("--proofs"), seed = 1 + Math.floor(Math.random() * 1e6);
const has = (cmd) => { try { execFileSync("which", [cmd], { stdio: "ignore" }); return true; } catch { return false; } };
const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim();
/** One check: its exit, the lines that tell, and how long it took. After `minutes` it is ended and has failed. */
const check = (name, cmd, args, { env = {}, minutes = 10, skip = null, tell = /✖|not ok|BROKEN|NOT APPROVED|MISSED|Error|leaks found/, unable = null } = {}) => new Promise((ok) => {
  if (skip) return ok({ name, state: "not run", why: skip });
  const t = Date.now(), p = spawn(cmd, args, { cwd: root, env: { ...process.env, ...env } }); let out = "";
  const end = setTimeout(() => { out += `\nError: ended after ${minutes} minutes`; p.kill("SIGTERM"); }, minutes * 60_000);
  for (const x of [p.stdout, p.stderr]) x.on("data", (d) => (out += d));
  p.on("error", (e) => { out += `Error: ${e.message}`; });
  p.on("close", (code) => { clearTimeout(end); const s = Math.round((Date.now() - t) / 1000), no = code && unable?.exec(out)?.[0]; ok(no ? { name, state: "not run", why: no, s } : { name, state: code === 0 ? "ok" : "FAILED", s, why: code === 0 ? "" : out.split("\n").filter((l) => tell.test(l)).slice(0, 12).join("\n") || out.slice(-1500) }); });
});
const all = [], show = (r) => { all.push(r); console.log(`${r.state.padEnd(8)}${r.name}${r.s === undefined ? "" : ` (${r.s} s)`}${r.why ? `: ${r.why}` : ""}`); return r; }, node = process.execPath;
const base = (() => { try { git("rev-parse", "--verify", "-q", "origin/main"); return true; } catch { return false; } })();

const tired = now();
await Promise.all([
  check(`tests, with made-up pages and failures of seed ${seed}`, node, ["--test"], { env: { CHROME_CONTROL_SEED: String(seed) }, skip: tired }).then(show),
  check("compared with the released version", node, ["lab/differential.mjs"], { env: { CHROME_CONTROL_SEED: String(seed) }, skip: tired ?? (base ? null : "origin/main is not here: git fetch origin main") }).then(show),
  check("each removal proof still fits the code", "python3", ["lab/proofs.py", "--check"]).then(show),
  check("no key in any commit", "gitleaks", ["git", "--redact", "--no-banner", "."], { skip: has("gitleaks") ? null : "gitleaks is not installed: brew install gitleaks" }).then(show),
]);
const quick = all.every((r) => r.state === "ok");
if (proofs !== null) show(await check(`proofs${proofs && proofs !== "all" ? `: ${proofs}` : ""}`, "python3", ["lab/proofs.py", ...(proofs && proofs !== "all" ? proofs.split(",").map((x) => x.trim()) : [])], { minutes: 180, skip: quick ? now() : "a quick check failed or did not run" }));
if (browser !== null) {
  const app = browser || "chrome", unable = /[^\n]*desktop that is not on show[^\n]*/;
  for (const part of ["page", "places", "sessions", "files"]) show(await check(`${app}, end to end: ${part}`, node, ["lab/e2e.mjs", "--app", app, "--part", part], { skip: quick ? now() : "a quick check failed or did not run", unable }));
  show(await check(`${app}, faults on purpose`, node, ["lab/chaos.mjs", "--app", app], { skip: quick ? now() : "a quick check failed or did not run", unable }));
} else show({ name: "a real browser", state: "not run", why: "add --browser" });

const dirty = git("status", "--porcelain") ? " with changes that are not committed" : "", of = (s) => all.filter((r) => r.state === s).map((r) => r.name).join(", ");
console.log(`\nChecked: ${of("ok") || "nothing"}${of("FAILED") ? `; FAILED: ${of("FAILED")}` : ""}${of("not run") ? `; not run: ${of("not run")}` : ""} (on ${git("rev-parse", "--short", "HEAD")}${dirty})`);
process.exit(all.some((r) => r.state === "FAILED") ? 1 : quick ? 0 : 3);   // 3: a quick check could not run, so nothing is known
}

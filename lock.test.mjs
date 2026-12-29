// lock.test.mjs — real processes race for a lock whose holder died. The order of steps that broke the first version was
// found with the model in docs/architecture/formal, and shows here on the real files.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { lock } from "./chrome-control.mjs";

const gone = () => spawnSync(process.execPath, ["-e", ""]).pid;   // the pid of a process that has ended
const RACER = `import { closeSync, openSync, rmSync } from "node:fs";
const { lock } = await import(process.argv[1]), [dir, rounds] = process.argv.slice(2);
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
process.send("ready"); let twice = 0, had = 0;
process.on("message", (at) => {
  for (let r = 0; r < Number(rounds); r++) {
    while (Date.now() < at + r * 40);                                   // every racer starts the round at the same moment
    const free = lock(dir, "r" + r, 0); if (!free) continue;
    had += 1;
    try { closeSync(openSync(dir + "/in" + r, "wx")); } catch { twice += 1; }   // somebody else is inside
    wait(8); rmSync(dir + "/in" + r, { force: true }); free();
  }
  process.send({ twice, had }); process.disconnect();
});`;

test("a lock whose holder died is taken by one process at a time", { timeout: 20_000 }, async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "cc-lock-")), rounds = 60, dead = String(gone()); t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (let r = 0; r < rounds; r++) { mkdirSync(path.join(dir, `r${r}.lock`)); if (r % 2) writeFileSync(path.join(dir, `r${r}.lock`, "pid"), dead); else utimesSync(path.join(dir, `r${r}.lock`), 1, 1); }   // odd: a holder that died; even: one that died before it wrote its name
  const racers = Array.from({ length: 6 }, () => spawn(process.execPath, ["--input-type=module", "-e", RACER, new URL("./chrome-control.mjs", import.meta.url).href, dir, String(rounds)], { stdio: ["ignore", "ignore", "pipe", "ipc"] }));
  let err = ""; racers.forEach((p) => p.stderr.on("data", (d) => (err += d))); t.after(() => { racers.forEach((p) => p.kill()); if (err) console.log(err.split("\n").filter((l) => /Error/.test(l)).slice(0, 3).join("\n")); });
  const said = racers.map((p) => { const got = []; let wake = () => {}; p.on("message", (m) => { got.push(m); wake(); }); p.on("exit", (code) => { if (got.length < 2) { while (got.length < 2) got.push({ twice: 0, had: 0, died: code || 1 }); wake(); } }); return async (n) => { while (got.length <= n) await new Promise((ok) => { wake = ok; }); return got[n]; }; });
  await Promise.all(said.map((s) => s(0)));
  const at = Date.now() + 60; racers.forEach((p) => p.connected && p.send(at));
  const all = await Promise.all(said.map((s) => s(1)));
  assert.deepEqual(all.filter((x) => x.died), [], "a racer failed");
  assert.ok(all.reduce((n, x) => n + x.had, 0) >= rounds, "every round was held by somebody");
  assert.equal(all.reduce((n, x) => n + x.twice, 0), 0, "two processes held one lock at once");
  assert.deepEqual(readdirSync(dir).filter((f) => /\.lock/.test(f)), [], "a lock was not given back");
});

test("a lock: a live holder keeps it, a dead one loses it, and nothing is left behind", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "cc-lock-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const free = lock(dir, "a", 0); assert.ok(free); assert.equal(lock(dir, "a", 0), null, "held by a live process");
  free(); assert.deepEqual(readdirSync(dir), [], "a release leaves nothing"); free();   // a second release does no harm
  mkdirSync(path.join(dir, "a.lock")); assert.equal(lock(dir, "a", 0), null, "a folder with no name yet: its maker is about to write it");
  writeFileSync(path.join(dir, "a.lock", "pid"), String(gone())); const again = lock(dir, "a", 0.5); assert.ok(again); again(); assert.ok(!existsSync(path.join(dir, "a.lock")));
});

test("a lock is given back also while another command holds its name aside, and a name that a dead command never put back still counts", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "cc-lock-")); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const d = path.join(dir, "a.lock"), free = lock(dir, "a", 0); renameSync(path.join(d, "pid"), path.join(d, "gone-1")); free();
  assert.ok(!existsSync(d), "the other command finds nothing to put back");
  lock(dir, "a", 0); renameSync(path.join(d, "pid"), path.join(d, `gone-${gone()}`)); utimesSync(d, 1, 1);
  assert.equal(lock(dir, "a", 0), null, "its holder lives"); assert.equal(readFileSync(path.join(d, "pid"), "utf8"), String(process.pid), "and its name is back");
});

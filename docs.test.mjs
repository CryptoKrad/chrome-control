// docs.test.mjs — a document that names a check is worth nothing when the check is gone.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { rulesOf, touched } from "./lab/review-items.mjs";
import { unfit } from "./lab/verify.mjs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

test("every check that the invariants and the review rules name exists", () => {
  const tests = readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".test.mjs")).map(read).join("\n");
  for (const f of ["docs/architecture/INVARIANTS.md", "REVIEW.md"]) {
    const rows = read(f).split("\n").filter((l) => /^\| (?!---|Always|When the diff)/.test(l)), cells = rows.map((l) => l.split(/(?<!\\)\|/).at(-2).trim());
    assert.ok(rows.length >= 9, f);
    for (const c of cells) {
      const names = [...c.matchAll(/"([^"]+)"/g)].map((m) => m[1]), files = [...c.matchAll(/`((?:lab|docs)\/[^`]+)`/g)].map((m) => m[1]);
      assert.ok(names.length + files.length || c === "the same two", `${f} names no check in: ${c}`);
      for (const n of names) assert.ok(tests.includes(n), `${f} names a test that does not exist: ${n}`);
      for (const x of files) assert.ok(existsSync(new URL(x, import.meta.url)), `${f} names a file that does not exist: ${x}`);
    }
  }
});

test("a review rule comes up when the diff touches it, by a line or by a path, and not otherwise", () => {
  const rules = rulesOf(read("REVIEW.md")), of = (diff) => touched(rules, diff).map((r) => r.when.source);
  assert.equal(rules.length, 10);
  assert.deepEqual(of("+++ b/x.mjs\n context lock(\n+const a = 1;"), [], "a line that is only near the change is not touched");
  assert.equal(of("--- a/x.mjs\n+++ b/x.mjs\n-  const free = lock(dir);").length, 1); assert.equal(of("+++ b/lab/e2e.mjs\n+1").length, 1);
});

test("the checks do not start on a Mac that is starved: their answer would be false (seen 2026-12-30, load 188 and 2 % battery)", () => {
  assert.match(unfit({ load: 188, battery: 80, charging: true }), /too busy/); assert.match(unfit({ load: 5, battery: 2, charging: true }), /2 %, and still charging/);
  assert.equal(unfit({ load: 5, battery: 80, charging: false }), null); assert.equal(unfit({ load: 5, battery: null, charging: false }), null, "a computer without a battery");
});

test("a proof run that takes nothing out says so, and does not pass", () => {
  const r = spawnSync("python3", ["lab/proofs.py", "--check", "no such rule"], { cwd: new URL(".", import.meta.url), encoding: "utf8" });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /no proof has a name with: no such rule/);
});

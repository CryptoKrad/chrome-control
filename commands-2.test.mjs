// commands-2.test.mjs: whole commands on the fake machine of machine.mjs. In two files, so that `node --test` runs them side by side.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { machine, lab1, B, CHROME } from "./machine.mjs";
import { staleRef, VERSION } from "./chrome-control.mjs";

test("command paths, run whole: a help paragraph that names Touch ID is read, and a field of bullets is refused with exit 2", (t) => {
  const para = '- [10] AXStaticText = "Your Mac can use Touch ID to unlock apps and to fill passwords, and this help page says so in a long paragraph that is not a prompt." [actions=[showmenu]]';
  const m = machine(t, lab1([para, '- [16] AXStaticText = "Key" [actions=[showmenu]]', '- [17] AXTextField "Key" = "•••" [actions=[press,showmenu]]']));
  const r = m.run(["read", ...B]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /textfield "Key" = "•••"/);
  const f = m.run(["fill", "Key", "hunter2", ...B]);
  assert.equal(f.code, 2, f.out);
  assert.match(f.out, /secret field, your step/);
  assert.deepEqual(m.acts(), []);
});

test("command paths, run whole: a plain-text answer of cua-driver is said as done, and a refusal in the new shape is a refusal", (t) => {
  const m = machine(t, lab1(['- [11] AXButton "Next" [actions=[press]]']));
  m.set({ answers: { click: "AX action AXPress performed on [11] AXButton" } });
  const r = m.run(["press", "Next", "button", ...B]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /cua-driver: AX action AXPress performed/);
  assert.doesNotMatch(r.out, /not valid JSON/);
  m.set({ answers: { click: { status: "refused", refusal: { code: "invalid_snapshot_id", message: "click: snapshot_id has invalid format" } } } });
  const no = m.run(["press", "Next", "button", ...B]);
  assert.equal(no.code, 1, no.out);
  assert.match(no.out, /refused by cua-driver: invalid_snapshot_id/);
  m.set({ answers: { press_key: { code: "same_pid_keyboard_ambiguity", effect: "refused" } } });
  const key = m.run(["key", "return", ...B]);
  assert.equal(key.code, 1, key.out);
  assert.match(key.out, /refuses a background key/, "said, never sent another way");
});

test("command paths, run whole: doctor runs every check, never stops at the first, and exits 5 when a core one fails", (t) => {
  const m = machine(t, () => ({ procs: [], answers: { health_report: { schema_version: "1", overall: "degraded", checks: [{ name: "binary_version", status: "pass", message: "cua-driver 0.24.0" }, { name: "tcc_accessibility", status: "fail", message: "Accessibility is not granted.", hint: "cua-driver permissions grant" }] } } }));
  const r = m.run(["doctor"]);
  assert.equal(r.code, 5, r.out);
  for (const line of [/pass  node: Node /, /pass  driver: cua-driver 0\.24\.0, the version every reading was made on/, /fail  driver health: Accessibility is not granted\.\. Fix: cua-driver permissions grant/, /fail  windows: .*Google Chrome is not running: start it/, /skip  kept window/, /pass  claims: .*claims/]) assert.match(r.out, line);
  const j = JSON.parse(m.run(["doctor", "--json"]).out);
  assert.equal(j.ok, false);
  assert.equal(j.version, VERSION);
  assert.ok(j.checks.length >= 8);
  assert.ok(m.calls().some((c) => c.tool === "health_report"), "the driver's own health check is asked");
  writeFileSync(path.join(m.dir, "version"), "cua-driver 0.54.0\n");
  assert.match(m.run(["doctor"]).out, /cua-driver 0\.54\.0; every reading was made on 0\.24\.0/);
  const ok = machine(t, lab1(['- [11] AXButton "Next" [actions=[press]]']));
  ok.set({ answers: { health_report: { checks: [{ name: "tcc_accessibility", status: "pass", message: "ok" }] } } });
  const fine = ok.run(["doctor", ...B]);
  assert.equal(fine.code, 0, fine.out);
  assert.match(fine.out, /pass  kept window: window 7: live/);
});

test("command paths, run whole: a repo's .env keys never reach cua-driver, and the tool's own names are read", (t) => {
  const m = machine(t, (home) => ({ ...lab1(['- [11] AXButton "Next" [actions=[press]]'])(home), env: "OTHER_KEY=x\nCHROME_CONTROL_SESSION=from-env\n" }));
  assert.equal(m.run(["use", "7", ...B]).code, 0);
  assert.ok(m.calls().length > 0 && m.calls().every((c) => !c.env.includes("OTHER_KEY")), "no driver call carries OTHER_KEY");
  assert.equal(JSON.parse(readFileSync(path.join(m.home, "claims", "4242-7.json"), "utf8")).session, "from-env");
});

test("command paths, run whole: run --check acts on nothing, a secret step refuses the file, and a run stops where a check fails", (t) => {
  const m = machine(t, lab1(['- [11] AXButton "Sync view" [actions=[press]]']));
  const file = (name, steps) => { const p = path.join(m.cwd, name); writeFileSync(p, JSON.stringify({ format: 1, name: "lab", steps })); return p; };
  const good = file("good.json", [{ id: "look", do: ["read"] }, { id: "see", do: ["assert", "Sync view"] }, { id: "go", do: ["press", "Sync view", "button"] }, { id: "after", do: ["assert", "view sync"] }]);
  const check = m.run(["run", good, "--check", ...B]);
  assert.equal(check.code, 0, check.out);
  assert.match(check.out, /lab: 4 steps, checked; nothing done/);
  assert.deepEqual(m.calls(), [], "--check reaches no driver");
  const secret = m.run(["run", file("secret.json", [{ id: "pw", do: ["fill", "Password", "x"] }]), ...B]);
  assert.equal(secret.code, 2, secret.out);
  assert.deepEqual(m.calls(), [], "the file is refused before any step");
  const receipt = path.join(m.cwd, "runs", "lab.json");
  const r = m.run(["run", good, "--receipt", receipt, ...B]);
  assert.equal(r.code, 6, r.out);
  assert.match(r.out, /stopped at step "after" \(exit 6\)/);
  assert.deepEqual(m.acts().map((c) => c.tool), ["click"], "the press ran once, in order, before the failed check");
  const rec = JSON.parse(readFileSync(receipt, "utf8"));
  assert.deepEqual(rec.steps.map((s) => [s.id, s.code]), [["look", 0], ["see", 0], ["go", 0], ["after", 6]]);
  assert.equal(rec.status, "failed");
  assert.equal(rec.stopped_at, "after");
  assert.match(rec.sha256, /^[0-9a-f]{64}$/);
});

test("command paths, run whole: an action whose element went stale is named again and sent, and any other refusal is not sent twice", (t) => {
  assert.ok(staleRef("stale_element_token") && staleRef("invalid_snapshot_id") && !staleRef("same_pid_keyboard_ambiguity") && !staleRef(null));
  const m = machine(t, lab1(['- [11] AXButton "Go" [actions=[press]]']));
  m.set({ answers: { click: { status: "refused", refusal: { code: "stale_element_token", message: "call get_window_state again" } } } });
  const stale = m.run(["press", "Go", "button", ...B]);
  assert.equal(stale.code, 1, stale.out);
  assert.match(stale.out, /refused by cua-driver: stale_element_token/);
  const sent = m.acts().length;
  assert.ok(sent > 1 && sent <= 4, `sent ${sent} times, with an end`);
  m.set({ answers: { click: { code: "element_disabled", effect: "refused" } } });
  assert.equal(m.run(["press", "Go", "button", ...B]).code, 1);
  assert.equal(m.acts().length, sent + 1, "a refusal of the action itself is said once");
});

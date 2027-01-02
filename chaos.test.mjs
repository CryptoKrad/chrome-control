// chaos.test.mjs — whole commands with a driver that fails at made-up moments: it is gone, it dies in the middle, it says
// that a reference is old, it refuses, it answers with nonsense or with nothing. What must hold every time is in `check`.
// CHROME_CONTROL_SEED=<seed> gives other moments. lab/chaos.mjs does the same to the real driver and a real browser.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { faultsOf } from "./chrome-control.mjs";
import { B, lab1, machine, TOOL } from "./machine.mjs";
import { dice } from "./pages.mjs";

const SEED = Number(process.env.CHROME_CONTROL_SEED || 1), CASES = 36;

// What the driver may do with one action. `again`: it said that nothing was done, so the action may be sent once more.
const FAULTS = [
  { name: "done", answer: { effect: "unverifiable", route: "accessibility" } },
  { name: "old reference", answer: { effect: "refused", code: "stale_element" }, again: true },
  { name: "gone", answer: { dies: "Cua Driver daemon is not running on /x.sock" }, again: true },
  { name: "refused", answer: { status: "refused", refusal: { code: "not_permitted", message: "no" } }, fails: true },
  { name: "died in the middle", answer: { dies: "connection reset by peer" }, fails: true },
  { name: "nonsense", answer: "}{" },
  { name: "nothing", answer: "" },
];
const COMMANDS = [[["press", "Go", "button"], "click"], [["fill", "Name", "ann"], "set_value"], [["type", "Name", "ann"], "type_text"], [["key", "return", "Name"], "press_key"]];

const go = (t, m, args) => new Promise((ok) => { const p = spawn(process.execPath, [TOOL, ...args, ...B], { cwd: m.cwd, env: m.env, signal: t.signal }); p.on("error", () => {});   // the test's end is its end too
  let out = ""; for (const x of [p.stdout, p.stderr]) x.on("data", (d) => (out += d)); p.on("close", (code, signal) => ok({ code, signal, out })); });

test(`command paths, run whole: whatever the driver does, an action that may have been done is not sent again (${CASES} made-up failures)`, { timeout: 120_000 }, async (t) => {
  const seen = new Set();
  const one = async (i) => {
    const { r, pick } = dice(SEED * 7919 + i), [args, tool] = COMMANDS[i % COMMANDS.length], first = FAULTS[i % FAULTS.length];
    const plan = [first, ...Array.from({ length: 5 }, () => pick(FAULTS))], reads = r() < 0.3 ? [{}, {}].slice(0, 1 + Math.floor(r() * 2)).map(() => ({ dies: "Cua Driver daemon is not running on /x.sock" })) : [];
    const m = machine(t, lab1(['- [11] AXButton "Go" [actions=[press]]', '- [12] AXTextField "Name" [actions=[press]]']));
    m.set({ seq: { [tool]: plan.map((f) => f.answer), ...(reads.length ? { list_windows: reads } : {}) } });
    const got = await go(t, m, args), sent = m.calls().filter((c) => c.tool === tool).length, what = `seed ${SEED}, case ${i}: ${args.join(" ")}, the driver: ${plan.map((f) => f.name).join(", ")}; ${sent} sent, exit ${got.code}\n${got.out}`;
    // check
    const may = plan.findIndex((f) => !f.again) + 1 || plan.length;
    assert.ok(sent >= 1 && sent <= may, `sent again after it may have been done, or never sent. ${what}`);
    assert.equal(got.signal, null, what); assert.ok([0, 1, 5].includes(got.code), what);
    if (plan[sent - 1].fails) assert.notEqual(got.code, 0, `a failure passed for a success. ${what}`);
    if (got.code === 0) assert.ok(!plan[sent - 1].again, `an action that was not done passed for one. ${what}`);
    assert.doesNotMatch(got.out, /\n\s+at |node:internal/, `a stack in place of a sentence. ${what}`);
    const claims = path.join(m.home, "claims"); assert.deepEqual(existsSync(claims) ? readdirSync(claims).filter((f) => /\.lock/.test(f)) : [], [], `the browser stayed locked. ${what}`);
    if (plan[sent - 1].name === "died in the middle") assert.match(readFileSync(path.join(m.home, "faults.log"), "utf8"), new RegExp(`the driver failed during ${tool}$`, "m"), `the fault was not noted. ${what}`);
    if (plan.slice(0, sent).some((f) => f.name === "gone")) assert.match(faultsOf(readFileSync(path.join(m.home, "faults.log"), "utf8")).join(), /started again \(\d\)/, `the fault was not noted. ${what}`);
    seen.add(`${tool} ${first.name}`);
  };
  const todo = Array.from({ length: CASES }, (_, i) => i); await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await one(todo.shift()); }));
  assert.equal(seen.size, COMMANDS.length * FAULTS.length, "every fault met every action");
});

test("command paths, run whole: a read whose driver was gone is repeated, and the fault is noted", (t) => {
  const m = machine(t, lab1(['- [11] AXStaticText = "Hello there"'])); m.set({ seq: { get_window_state: [{ dies: "Cua Driver daemon is not running on /x.sock" }] } });
  const r = m.run(["find", "hello there", ...B]); assert.equal(r.code, 0, r.out);
  assert.deepEqual(faultsOf(readFileSync(path.join(m.home, "faults.log"), "utf8")), ["the driver had ended and was started again (1)"]);
});

test("the faults are counted by kind, and an old one is forgotten", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  assert.deepEqual(faultsOf("2026-12-30T11:00:00.000Z b\n2026-12-29T11:00:00.000Z a\n2026-12-28T11:00:00.000Z a\n2026-12-01T11:00:00.000Z c\nnot a line\n", now), ["a (2)", "b (1)"]);
});

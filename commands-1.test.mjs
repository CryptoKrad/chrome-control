// commands-1.test.mjs: whole commands on the fake machine of machine.mjs. In two files, so that `node --test` runs them side by side.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { machine, lab1, B, CHROME } from "./machine.mjs";
import { eventWindowOf, FLAG, labelled, EXIT } from "./chrome-control.mjs";

const src = readFileSync(new URL("./chrome-control.mjs", import.meta.url), "utf8");

test("command paths, run whole: a sign-in prompt ends read, press and fill with exit 2, and nothing reaches the driver", (t) => {
  const m = machine(t, lab1(['- [10] AXTextField "Enter your password" [actions=[press]]', '- [11] AXButton "Next" [actions=[press]]']));
  for (const args of [["read"], ["press", "Next", "button"], ["fill", "Enter your password", "x"]]) {
    const r = m.run([...args, ...B]);
    assert.equal(r.code, 2, `${args[0]}: ${r.out}`);
    assert.match(r.out, /that step is yours/);
  }
  assert.deepEqual(m.acts(), []);
});

test("command paths, run whole: press finds the page's one Close beside the browser's own, and --ui asks the window", (t) => {
  const m = machine(t, lab1(['- [24] AXStaticText = "A page dialog"', '- [25] AXButton "Close" [actions=[press,showmenu,scrolltovisible]]'], { extra: ['  - [27] AXRadioButton "Lab - Memory usage - 16.9 MB" (Lab) [actions=[press,showmenu]]', '    - [28] AXButton "Close" (Close) [actions=[press]]', '  - [30] AXButton [actions=[press]]'] }));
  const r = m.run(["press", "Close", "button", ...B]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(m.acts().map((c) => [c.tool, c.args.element_index]), [["click", 25]]);
  const ui = m.run(["press", "Close", "button", "--ui", ...B]);
  assert.equal(ui.code, 0, ui.out);
  assert.equal(m.acts().at(-1).args.element_index, 28, "the browser's own Close, and never the page's");
  const reload = m.run(["press", "Reload", "button", ...B]);
  assert.equal(reload.code, 1, "the toolbar is not the page");
  assert.match(reload.out, /--ui/);
  assert.equal(m.run(["press", "Reload", "button", "--ui", ...B]).code, 0);
});

test("command paths, run whole: a rule's refusal is exit 1, and a tool that cannot run here is exit 5 with its fix", (t) => {
  const m = machine(t, lab1(['- [11] AXButton "Next" [actions=[press]]']));
  const miss = m.run(["press", "Gone", "button", ...B]);
  assert.equal(miss.code, 1, miss.out);
  const gone = m.run(["read", "--browser", "other"]);
  assert.equal(gone.code, 5, gone.out);
  assert.match(gone.out, /cannot run here: browser "other" is not running: `launch other`/);
  m.set({ answers: { get_window_state: "Permission denied: tool 'get_window_state' has no reviewed risk classification", "get_window_state.exit": "1" } });
  const text = m.run(["read", ...B]);
  assert.equal(text.code, 5, text.out);
  assert.match(text.out, /cua-driver failed on get_window_state: Permission denied/);
  rmSync(path.join(m.bin, "cua-driver"));
  const none = m.run(["read", ...B]);
  assert.equal(none.code, 5, none.out);
  assert.match(none.out, /cua-driver is not installed/);
  const owner = m.run(["read"]);
  assert.equal(owner.code, 5, owner.out);
  assert.equal(m.run(["read", "--app", "edge", ...B]).code, 1, "an app outside the table is a refusal");
  assert.equal(EXIT.cantRun, 5);
});

test("command paths, run whole: two shells with different $TMPDIR see each other's claims", (t) => {
  const m = machine(t, lab1(['- [11] AXButton "Next" [actions=[press]]']));
  assert.equal(m.run(["use", "7", "--session", "a", ...B], { TMPDIR: path.join(m.dir, "t1") }).code, 0);
  const b = m.run(["use", "7", "--session", "b", ...B], { TMPDIR: path.join(m.dir, "t2") });
  assert.equal(b.code, 1, b.out);
  assert.match(b.out, /kept by session a/);
  assert.deepEqual(readdirSync(path.join(m.home, "claims")).filter((f) => f.endsWith(".json")), ["4242-7.json"]);
  assert.ok(!m.calls().some((c) => c.tool === "osascript"), "with no tab claims, no Apple Event is sent (a browser not yet allowed would show a macOS prompt)");
  assert.match(src, /if \(t\.all\.length > 1\) try \{ known = eventWindowOf\(JSON\.parse\(appleEvent\("tabs", t\.pid\)\)/, "open asks Apple Events only with several windows");
});

test("command paths, run whole: find and wait search whole lines, read --raw is not cut, read --json keeps a quote whole, and a cut walk is said", (t) => {
  const far = `- [10] AXStaticText = "She said "stop here" and ${"went on ".repeat(40)}far-away-marker" [actions=[showmenu]]`;
  const m = machine(t, lab1([far, '- [12] AXLink "Say "hi" link" [actions=[press]]'], { extra: ["⚠️  AX tree truncated at 4000 nodes (app has a very large accessibility tree)"],
    elements: [{ element_index: 9, depth: 1, role: "AXWebArea", label: "Lab" }, { element_index: 12, depth: 2, role: "AXLink", label: 'Say "hi" link' }] }));
  const f = m.run(["find", "far-away-marker", ...B]);
  assert.equal(f.code, 0, f.out);
  assert.match(f.out, /^….*far-away-marker/m, "the hit shows the match");
  assert.equal(m.run(["wait", "far-away-marker", "2", ...B]).code, 0);
  assert.ok(m.run(["read", "--raw", ...B]).out.includes("far-away-marker"));
  const j = JSON.parse(m.run(["read", "--json", ...B]).out);
  assert.deepEqual(j.elements.find((e) => e.i === 12), { i: 12, depth: 2, role: "AXLink", label: 'Say "hi" link' });
  assert.match(j.cut, /4000/);
  assert.match(m.run(["read", ...B]).out, /read the first 4000 elements of the window only/);
  assert.match(m.run(["find", "nowhere", ...B]).out, /nothing on the page holds "nowhere"; read the first 4000/);
});

test("command paths, run whole: quit and browsers reach only the tool's own browsers", (t) => {
  const m = machine(t, (home) => ({ ...lab1([])(home), procs: [{ pid: 999999991, args: CHROME }, { pid: 999999992, args: `${CHROME} --user-data-dir=${home}/browsers/lab-2 ${FLAG}` }, { pid: 999999993, args: `${CHROME} --user-data-dir=/tmp/pw` }] }));
  const q = m.run(["quit", "lab"]);
  assert.equal(q.code, 1, q.out);
  assert.match(q.out, /no browser of the tool's own named "lab" is running; nothing quit/);
  const list = m.run(["browsers"]);
  assert.equal(list.code, 0, list.out);
  assert.match(list.out, /Google Chrome: yours, pid 999999991; 1 other automation instance, never touched/);
  assert.match(list.out, /own "lab-2": running, pid 999999992/);
  assert.match(list.out, /Brave Browser: yours is not running/);
  assert.deepEqual(m.calls(), [], "no driver is needed to list or to refuse");
});

test("command paths, run whole: a page that worked and then shows the same text as before has answered, and no change is waited for", (t) => {
  const m = machine(t, lab1([])), look = (...x) => ({ ...lab1(['- [11] AXButton "Save" [actions=[press]]', ...x])("/x").answers.get_window_state });
  const saved = look('- [12] AXStaticText = "saved"'), busy = look('- [12] AXStaticText = "Saving…"');
  m.set({ seq: { get_window_state: [saved, busy, busy] }, answers: { get_window_state: saved } });
  const r = m.run(["press", "Save", "button", ...B]); assert.equal(r.code, 0, r.out); assert.match(r.out, /the page answered, and shows the same text as before/);
  assert.match(m.run(["press", "Save", "button", ...B]).out, /no change in the page yet/);
});

// property.test.mjs — rules that hold for every page, tried on thousands of made-up ones. The other tests hold the cases
// that somebody thought of; these look for the ones that nobody did. A failure prints its seed and the input:
// CHROME_CONTROL_SEED=<seed> node --test property.test.mjs runs it again.
import assert from "node:assert/strict";
import test from "node:test";
import { parseEnv } from "node:util";
import { around, barHostOf, changed, compact, covered, elementOf, pageLines, treeOf, withEnv } from "./chrome-control.mjs";
import { AZ, answer, az, chars, D, dice, keyOf, NAMES, nasty, page } from "./pages.mjs";
import { mask, plain, secretsIn } from "./secrets.mjs";

const SEED = Number(process.env.CHROME_CONTROL_SEED || 1);
/** Runs `check` on `n` made-up inputs; the first one that breaks the rule is shown with the seed that makes it. */
function always(name, n, make, check) {
  test(`${name} (${n} made-up inputs)`, () => {
    for (let i = 0; i < n; i++) {
      const x = make(dice(SEED * 1_000_003 + i));
      try { check(x); } catch (e) { throw new Error(`seed ${SEED}, input ${i}: ${e.message.split("\n")[0]}\n${JSON.stringify(x).slice(0, 3000)}`, { cause: e }); }
    }
  });
}

always("no page can name the host", 4000, (g) => page(g), (rows) => assert.equal(barHostOf(treeOf(answer(rows))), "evil.example"));

always("the tree that is read has the driver's elements, all of them and no other", 4000, (g) => page(g), (rows) => {
  const read = treeOf(answer(rows)).split("\n").flatMap((l) => { const m = /^(\s*)- \[(\d+)\] (AX\w+)/.exec(l); return m ? [[m[1].length / 2, Number(m[2]), m[3]]] : []; });
  assert.deepEqual(read, rows.map((x) => x.slice(0, 3)));
  assert.equal(treeOf(answer(rows)).split("\n").length, rows.length, "one line for each element");
  assert.equal(pageLines(treeOf(answer(rows))).split("\n").length, rows.length - 3, "the page is its web area and all that is in it");
});

const flat = (x) => String(x ?? "").replace(/\s*\n\s*/g, " ");
always("a label finds an element of the page with that very name and role, or none", 6000, (g) => ({ rows: page(g), ask: g.pick(NAMES), role: g.pick(["", "button", "link", "textfield"]) }), ({ rows, ask, role }) => {
  const i = elementOf(pageLines(treeOf(answer(rows))), ask, role);
  if (i === null) return;
  const [, , r, label, value] = rows.find((x) => x[1] === i);
  assert.ok(i >= 3, "an element of the browser's own window");
  assert.ok(flat(label) === ask || (label === undefined && flat(value) === ask), `asked for "${ask}", got ${JSON.stringify([r, label, value])}`);
  if (role) assert.equal(r.toLowerCase(), `ax${role}`);
  const same = rows.filter((x) => x[1] >= 3 && (!role || x[2].toLowerCase() === `ax${role}`) && (flat(x[3]) === ask || (x[3] === undefined && flat(x[4]) === ask))), can = same.filter((x) => /Button|Link|CheckBox/.test(x[2]));
  assert.ok(same.length === 1 || (can.length === 1 ? can[0][1] === i : /Button|Link/.test(r)), `${same.length} elements have that name, and ${i} was taken`);
});

always("no part of a key is printed, wherever it stands in a page and in a line", 4000, (g) => { const key = keyOf(g); return { key, rows: page(g, (h) => `${chars(h, `${az}     `, h.int(200))} ${h.int(2) ? key : nasty(h)} ${chars(h, `${az}  `, h.int(30))}`, false) }; }, ({ key, rows }) => {
  const a = answer(rows), tree = treeOf(a), known = secretsIn(tree, a.elements);
  const cut = [...compact(tree), ...compact(tree, true)];
  for (const l of cut) assert.ok(l.length <= 160, `${l.length} characters`);
  for (const l of [...cut, ...compact(tree, false, 0).map((x) => mask(x, known))]) {
    for (let i = 4; i + 10 <= key.length; i++) assert.ok(!l.includes(key.slice(i, i + 10)), `10 characters of the key in: ${l}`);
  }
});

always("a key with no known form is hidden when a label beside it calls it one", 3000, (g) => ({ key: `${chars(g, az, 3)}${g.int(10)}${chars(g, az + D + AZ, 14 + g.int(40))}`, label: g.pick(["API key", "Client secret", "Access token", "Your API key", "Recovery code", "Private key"]), way: g.int(4) }), ({ key, label, way }) => {
  const rows = [[0, 0, "AXWindow", "P"], [1, 1, "AXWebArea", "P"], ...(way === 0 ? [[2, 2, "AXHeading", label], [2, 3, "AXStaticText", undefined, key]] : way === 1 ? [[2, 2, "AXTextField", label, key]] : way === 2 ? [[2, 2, "AXStaticText", undefined, `${label}: ${key}`]] : [[2, 2, "AXHeading", label], [2, 3, "AXGroup"], [3, 4, "AXStaticText", undefined, "Shown once"], [3, 5, "AXStaticText", undefined, key]])];
  const a = answer(rows), tree = treeOf(a), out = mask(compact(tree, false, 0).join("\n"), secretsIn(tree, a.elements));
  assert.ok(!out.includes(key), out);
});

always("the mask changes nothing the second time, and a text with no key not at all", 4000, (g) => ({ key: `${nasty(g)} ${keyOf(g)} ?token=${chars(g, az + D, 20)}`, none: `${nasty(g)} ${chars(g, `${az} `, g.int(80))}` }), ({ key, none }) => {
  assert.equal(mask(mask(key)), mask(key)); assert.equal(mask(none), none); assert.equal(plain(plain(key)), plain(key));
});

always("what key-to-env writes is read back, and the other lines stay", 4000, (g) => ({ name: `K${chars(g, AZ, 3)}`, value: chars(g, `${AZ}${az}${D}$\`"#=\\ (){};&|*~!%`, 1 + g.int(40)), text: g.pick(["", "A=1", "A=1\n", "# note\nA=1\nKXYZ=old\n", "KAAA=1\nA=1"]), again: chars(g, az, 5) }), ({ name, value, text, again }) => {
  const one = withEnv(text, name, value), two = withEnv(one, name, again);
  assert.equal(parseEnv(one)[name], value); assert.equal(parseEnv(two)[name], again); assert.equal(two.match(new RegExp(`^${name}=`, "gm")).length, 1);
  for (const [k, v] of Object.entries(parseEnv(text))) if (k !== name) assert.equal(parseEnv(two)[k], v);
});

always("the new lines less the gone ones are the difference in length", 3000, (g) => [g.some(12, () => g.pick(["a", "b", " a", "c 1", "c 2"])), g.some(12, () => g.pick(["a", "b", "a ", "c 1", "d"]))], ([a, b]) => {
  const { added, gone } = changed(a, b);
  assert.equal(added.length - gone, b.length - a.length); assert.deepEqual(changed(a, a), { added: [], gone: 0 });
});

always("a long line that is cut still shows what was looked for", 4000, (g) => { const needle = chars(g, az, 1 + g.int(60)); return { needle, line: chars(g, `${AZ} `, g.int(400)) + needle + chars(g, `${AZ} `, g.int(400)) }; }, ({ needle, line: l }) => {
  const s = around(l, needle);
  assert.ok(s.length <= 160, `${s.length} characters`); assert.ok(s.toLowerCase().includes(needle.toLowerCase()), s);
});

always("a window counts as covered exactly when no point of it shows", 3000, (g) => { const box = () => ({ x: g.int(8), y: g.int(8), width: 1 + g.int(8), height: 1 + g.int(8) }); return { win: box(), over: g.some(5, box) }; }, ({ win, over }) => {
  let shows = false;
  for (let x = win.x; x < win.x + win.width; x++) for (let y = win.y; y < win.y + win.height; y++) shows ||= !over.some((o) => x >= o.x && x < o.x + o.width && y >= o.y && y < o.y + o.height);
  assert.equal(covered(win, over, { x: 0, y: 0, width: 100, height: 100 }), !shows);
});

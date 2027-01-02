// lab/differential.mjs — the released version as the judge of this one. Both read the same made-up pages, and each answer
// that is not the same must be one of the differences approved below, with its reason. So a change that nobody meant shows,
// also where no test looks. Run: node lab/differential.mjs [git ref, else origin/main]. CHROME_CONTROL_SEED gives other pages.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import * as now from "../chrome-control.mjs";
import { answer, AZ, az, chars, D, dice, NAMES, nasty, page } from "../pages.mjs";

const ref = process.argv[2] ?? "origin/main", SEED = Number(process.env.CHROME_CONTROL_SEED || 1), N = 3000;
const root = new URL("..", import.meta.url).pathname, dir = mkdtempSync(path.join(tmpdir(), "cc-old-"));
/** Texts that an ordinary page holds: no line breaks, no look-alikes of the tree. */
const plainText = (g) => Array.from({ length: 1 + g.int(6) }, () => g.pick([...NAMES, "of", "the", "3", "12", "Token", "password", "a@b.example", "…"])).join(" ");
const box = (g) => ({ x: g.int(9), y: g.int(9), width: 1 + g.int(9), height: 1 + g.int(9) });

// what is compared: [name, how an input is made, what is asked of a version]
const CASES = [
  ["an ordinary page, as it is printed", (g) => page(g, plainText), (v, x) => v.compact(v.treeOf(answer(x)))],
  ["an ordinary page: the element of a name", (g) => ({ rows: page(g, plainText), ask: g.pick(NAMES), role: g.pick(["", "button", "link"]) }), (v, x) => v.elementOf(v.pageLines(v.treeOf(answer(x.rows))), x.ask, x.role)],
  ["an ordinary page: whether the person is asked for a sign-in", (g) => page(g, (h) => (h.int(4) ? plainText(h) : h.pick(["Enter your password", "Use Touch ID to go on", "2-Step Verification", "Password required"]))), (v, x) => v.ownerStepOf(v.treeOf(answer(x)))],
  ["a hostile page: the element of a name", (g) => ({ rows: page(g, nasty), ask: g.pick(NAMES), role: g.pick(["", "button"]) }), (v, x) => v.elementOf(v.pageLines(v.treeOf(answer(x.rows))), x.ask, x.role)],
  ["what an action changed", (g) => [g.some(9, () => plainText(g)), g.some(9, () => plainText(g))], (v, x) => v.changed(...x)],
  ["a long line, cut around the match", (g) => ({ l: chars(g, `${AZ} `, g.int(500)), n: chars(g, AZ, g.int(4)) }), (v, x) => v.around(x.l, x.n)],
  ["whether a window is covered", (g) => ({ w: box(g), over: g.some(4, () => box(g)), screen: { x: 0, y: 0, width: 12, height: 12 } }), (v, x) => v.covered(x.w, x.over, x.screen)],
  ["where a tab is now", (g) => ({ w: g.some(4, (_, id) => ({ id, tabs: g.some(4, () => g.int(9)) })), win: g.int(5), tab: g.int(9) }), (v, x) => v.findTab(x.w, x.win, x.tab)],
  ["a value written to .env", (g) => ({ t: g.pick(["", "A=1", "B=2\nK=3\n"]), value: chars(g, `${az}${D}_-`, 1 + g.int(30)) }), (v, x) => v.withEnv(x.t, "K", x.value)],
];

// what may differ, and why. `ok(input, before, after)` says whether a difference is this one. One that no page shows any
// more is reported, so that the list does not grow old.
const flat = (x) => String(x ?? "").replace(/\s*\n\s*/g, " ");
/** The page's elements that truly have the name (and the role) asked for. */
const named = (x) => x.rows.filter(([, i, role, label, value]) => i >= 3 && (!x.role || role.toLowerCase() === `ax${x.role}`) && (flat(label) === x.ask || (label === undefined && flat(value) === x.ask))).map((r) => r[1]);
/** The new answer is right: the one element of that name; of several the only one that can be pressed, or none. */
const right = (x, i) => { const n = named(x), can = n.filter((k) => /Button|Link|CheckBox/.test(x.rows.find((r) => r[1] === k)[2])); return n.length === 1 ? i === n[0] : i === null || (can.length === 1 ? i === can[0] : i === n[0]); };
export const APPROVED = [
  { case: "an ordinary page: the element of a name", why: "a field with a name is found by its name, no longer by the text that stands in it (0.6.0: that text is the page's, or what somebody typed)",
    ok: (x, a, b) => right(x, b) && (a === null || x.rows.some(([, i, , label, value]) => i === a && label !== undefined && value === x.ask)) },
  { case: "a hostile page: the element of a name", why: "a text of the page that looks like a line of the tree is not an element, and does not hide one (0.6.0)",
    ok: (x, a, b) => right(x, b) && (!named(x).includes(a) || named(x).length > 1) },
];

/** Every difference of one case that no approved one explains. */
const run = (v, f, x) => { try { return f(v, x); } catch (e) { return `throws ${e.message.split("\n")[0]}`; } };
try {
  const files = execFileSync("git", ["ls-tree", "--name-only", ref], { cwd: root, encoding: "utf8" }).split("\n").filter((f) => /\.(?:mjs|json)$/.test(f) && !/\.test\.mjs$/.test(f));
  execFileSync("sh", ["-c", 'git archive "$0" "$@" | tar -x -C "$OUT"', ref, ...files], { cwd: root, env: { ...process.env, OUT: dir } });
  const old = await import(path.join(dir, "chrome-control.mjs")), met = new Map(APPROVED.map((a) => [a, 0]));
  let bad = 0;
  for (const [c, [name, make, ask]] of CASES.entries()) {
    let differ = 0, shown = 0;
    for (let i = 0; i < N; i++) {
      const x = make(dice(SEED * 1_000_003 + c * 100_003 + i)), a = run(old, ask, x), b = run(now, ask, x);
      if (isDeepStrictEqual(a, b)) continue;
      const why = APPROVED.find((p) => p.case === name && p.ok(x, a, b));
      if (why) { met.set(why, met.get(why) + 1); differ++; continue; }
      bad++; if (shown++ < 3) console.log(`NOT APPROVED  ${name}, seed ${SEED}, input ${i}\n  before: ${JSON.stringify(a)?.slice(0, 700)}\n  after:  ${JSON.stringify(b)?.slice(0, 700)}\n  input:  ${JSON.stringify(x).slice(0, 1200)}`);
    }
    console.log(`${shown ? "DIFFERS" : "ok     "} ${name}: ${N} inputs, ${differ} approved differences, ${shown} others`);
  }
  for (const [a, n] of met) if (!n) console.log(`note: no page shows this approved difference any more, delete it: ${a.why}`);
  console.log(`${CASES.length} questions, ${N} inputs each, against ${ref} (${old.VERSION}): ${bad} differences that nobody approved`);
  process.exitCode = bad ? 1 : 0;
} finally { rmSync(dir, { recursive: true, force: true }); }

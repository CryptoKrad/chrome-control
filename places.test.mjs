// places.test.mjs — where the tool may work and what the owner allowed: site notices and their pace, approvals, SSO
// sign-in, whole web addresses, the browser's own debugging question, and page text that a terminal would obey.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { approved, approvalsFile, grant, grantsIn, revoke, signinKey } from "./approvals.mjs";
import { USAGE, barHostOf, debugPromptOf, lastRun, openOf, signinOf, placeOf } from "./chrome-control.mjs";
import { B, TOOL, lab1, machine } from "./machine.mjs";
import { plain } from "./secrets.mjs";
import { accountOf, handOver, ofProvider, startOf } from "./signin.mjs";
import { SITES, hostOf, noticeOf, siteOf, turnOf, within } from "./sites.mjs";

const at = (address, body) => (home) => { const m = lab1(body)(home); m.answers.get_window_state.tree_markdown = m.answers.get_window_state.tree_markdown.replace('"127.0.0.1:8799"', `"${address}"`); return m; };

test("a site is known by its host, never by a name inside another host", () => {
  assert.equal(siteOf("https://x.com/home").name, "X"); assert.equal(siteOf("mobile.twitter.com/a").name, "X");
  assert.equal(siteOf("netflix.com"), null); assert.equal(siteOf("x.com.evil.example/x.com"), null);
  assert.equal(siteOf("sellercentral.amazon.com/home").name, "Amazon Seller Central", "the more exact host first");
  assert.equal(hostOf("127.0.0.1:8799/two.html"), "127.0.0.1"); assert.equal(hostOf("chrome://settings"), ""); assert.equal(hostOf("New Tab"), ""); assert.equal(hostOf("javascript:x.com"), "");
  assert.ok(within("a.b.com", "b.com") && !within("ab.com", "b.com"));
  for (const s of SITES) { assert.ok(s.hosts.length && s.pace > 0 && s.rule && s.source && s.official, s.name); s.hosts.forEach((h) => assert.equal(hostOf(h), h)); }
});

test("a listed site is warned about once a session, its actions keep a pace that all sessions share, and nothing is refused", (t) => {
  const x = siteOf("x.com"), m = machine(t, at("x.com/home", ['- [11] AXButton "Go" [actions=[press]]'])), dir = path.join(m.home, "sites");
  const first = m.run(["press", "Go", "button", ...B]), second = m.run(["press", "Go", "button", ...B]);
  assert.equal(first.code, 0, first.out); assert.match(first.out, /note: X: .*permanent suspension.*Official way: X API/);
  assert.equal(second.code, 0); assert.doesNotMatch(second.out, /note: X/);
  assert.match(m.run(["read", "--session", "other", ...B]).out, /note: X/, "another session is told too");
  const now = Date.now() + 100_000;
  assert.equal(turnOf(x, dir, now), 0); assert.equal(turnOf(x, dir, now), x.pace); assert.equal(turnOf(x, dir, now), 2 * x.pace, "the third waits for the second");
  assert.equal(turnOf(x, dir, now + 3600_000), 0);
  writeFileSync(path.join(dir, "next-X"), String(now + 9e9)); assert.ok(turnOf(x, dir, now) <= 60, "a wrong clock never holds a command for long");
  assert.equal(noticeOf(x, dir, "s", now) !== null, true); assert.equal(noticeOf(x, dir, "s", now + 1000), null); assert.notEqual(noticeOf(x, dir, "s", now + 13 * 3600_000), null);
  const src = readFileSync(new URL("./chrome-control.mjs", import.meta.url), "utf8");
  assert.match(src, /visit\(cmd === "open" \? a : addressOf\(s\), \["press", "fill", "type", "key", "click", "open", "scroll", "collect", "signin", "attach", "download"\]\.includes\(cmd\)\)/);
  assert.match(src, /visit\(b\);\n\s+process\.exit\(goTo\(/, "`tab` takes its turn too"); assert.match(src, /if \(b\) visit\(b\);\n\s+guardFront\(APP\.bundle, before, /, "and `launch`");
  assert.match(src, /finally \{ done\(\); \}\n\s+sleep\(turn\)/, "the clock is free again before the wait");
  assert.notEqual(noticeOf(x, dir, "a/".repeat(200), now), null, "a long folder path is no file name");
  const plainSite = machine(t, at("example.com", ['- [11] AXButton "Go" [actions=[press]]']));
  assert.doesNotMatch(plainSite.run(["press", "Go", "button", ...B]).out, /note:/); assert.ok(!existsSync(path.join(plainSite.home, "sites")), "no clock for a site that is not listed");
});

test("only a whole http or https address is opened", (t) => {
  const m = machine(t, lab1([]));
  for (const bad of ["file:///etc/hosts", "chrome://settings", "javascript:alert(1)", "view-source:https://a.example", "example.com", "https://"]) {
    const r = m.run(["open", bad, ...B]); assert.equal(r.code, 1, bad); assert.match(r.out, /not a whole http or https address; nothing opened/);
  }
  assert.equal(m.run(["tab", "7", "file:///etc/hosts", ...B]).code, 1); assert.equal(m.run(["launch", "two", "chrome://flags"]).code, 1);
  assert.equal(m.acts().length, 0);
});

test("the browser's own question about remote debugging is the owner's, and a page that writes about it is not that question", (t) => {
  const sheet = ['- [0] AXWindow "Lab - Google Chrome"', '  - [1] AXSheet', '    - [2] AXStaticText = "Allow remote debugging?"', '    - [3] AXButton "Allow" [actions=[press]]'].join("\n");
  assert.equal(debugPromptOf(sheet), true);
  assert.equal(debugPromptOf(['- [0] AXWindow "Docs"', '  - [1] AXWebArea "Docs"', '    - [2] AXDialog', '      - [3] AXStaticText = "How to allow remote debugging"'].join("\n")), false);
  const m = machine(t, lab1(['- [11] AXButton "Go" [actions=[press]]'], { extra: ['  - [20] AXSheet', '    - [21] AXStaticText = "Allow remote debugging?"', '    - [22] AXButton "Allow" [actions=[press]]'] }));
  const r = m.run(["press", "Allow", "button", ...B]);
  assert.equal(r.code, 2, r.out); assert.match(r.out, /the answer is yours/); assert.equal(m.acts().length, 0);
});

test("text that a terminal would obey, or that no person can see, is not printed", (t) => {
  assert.equal(plain("a\u001b[31mred\u001b[0m\u001b]0;title\u0007 \u202eok\n\tx \u{E0041}\u{E0042}é ✓ 😀"), "ared ok\n\tx é ✓ 😀");
  const m = machine(t, lab1(['- [11] AXStaticText = "hello \u001b[2Jthere\u{E0041}"']));
  const r = m.run(["read", ...B]); assert.match(r.out, /hello there/); assert.doesNotMatch(r.out, /\u001b|\u{E0041}/u);
});

test("an approval is one exact sign-in, for a time, typed by a person", (t) => {
  const m = machine(t, lab1([])), args = ["signin", "app.example.com", "--with", "google", "--account", "Ann@Example.com"], key = signinOf(args.slice(0, 2), { with: "google", account: "Ann@Example.com" }).ok;
  assert.equal(key, signinKey("app.example.com", "google", "ann@example.com"));
  const asked = m.run(["approve", ...args]);
  assert.equal(asked.code, 2, "a program has no terminal"); assert.match(asked.out, /typed by a person/); assert.deepEqual(grantsIn(m.home), []);
  const refused = m.run([...args, ...B]);
  assert.equal(refused.code, 2); assert.match(refused.out, /not approved\. The owner runs this in a terminal.*approve signin app\.example\.com/); assert.equal(m.acts().length, 0);
  const now = Date.now(); mkdirSync(m.home, { recursive: true });
  grant(m.home, key, 2, now);
  assert.equal(statSync(approvalsFile(m.home)).mode & 0o777, 0o600);
  assert.ok(approved(m.home, key, now + 86_400_000)); assert.ok(!approved(m.home, key, now + 3 * 86_400_000), "it ends");
  for (const other of [["other.example.com", "google", "ann@example.com"], ["app.example.com", "microsoft", "ann@example.com"], ["app.example.com", "google", "bob@example.com"]]) assert.ok(!approved(m.home, signinKey(...other)), other.join(" "));
  assert.match(m.run(["approvals"]).out, /signin app\.example\.com --with google --account ann@example\.com {3}until 20/);
  assert.equal(revoke(m.home, key), 1); assert.ok(!approved(m.home, key));
  writeFileSync(approvalsFile(m.home), "not json"); assert.deepEqual(grantsIn(m.home), [], "a file that cannot be read allows nothing");
  for (const [site, o] of [["https://a.example", {}], ["a.example", { with: "nobody", account: "a@example.com" }], ["a.example", { with: "google", account: "ann" }]]) assert.ok(signinOf(["signin", site], o).why, site);
});

test("sign-in: the provider's page is told by the browser's address bar, and one exact button and account are taken", () => {
  assert.equal(barHostOf(['- [0] AXWindow "W"', '  - [1] AXTextField "Address and search bar" = "accounts.google.com/x"', '  - [2] AXWebArea "P"', '    - [3] AXTextField "Address and search bar" = "evil.example"'].join("\n")), "accounts.google.com");
  assert.equal(barHostOf(['- [0] AXWindow "accounts.google.com"', '  - [2] AXWebArea "P"', '    - [3] AXTextField "Address and search bar" = "accounts.google.com"'].join("\n")), "", "a field in the page is not the bar");
  assert.ok(ofProvider("accounts.google.com", "google") && !ofProvider("accounts.google.com.evil.example", "google") && !ofProvider("google.com", "google"));
  const b = (i, text, role = "Button") => `- [${i}] AX${role} "${text}" [actions=[press]]`;
  assert.equal(startOf([b(1, "Sign up with Google"), b(2, "Continue with Google"), b(3, "Learn more about Google", "Link")].join("\n"), "google"), 2);
  assert.equal(startOf([b(1, "Sign in with Google"), b(2, "Continue with Google")].join("\n"), "google"), null, "two are none");
  assert.equal(startOf(b(1, "Sign in with Microsoft"), "google"), null);
  const list = [b(1, "Jo joann@example.com", "Link"), b(2, "Ann ann@example.com", "Link"), b(3, "Ann ann@example.com.example", "Link"), b(4, "Use another account", "Link")].join("\n");
  assert.equal(accountOf(list, "ann@example.com"), 2); assert.equal(accountOf(list, "Ann@Example.com.example"), 3); assert.equal(accountOf(list, "nn@example.com"), null);
  const far = "@example.xn--p1ai"; assert.equal(accountOf(b(1, `Ann ann${far}`, "Link"), `ann${far}`), 1); assert.equal(accountOf(b(1, `Jo joann${far}`, "Link"), `ann${far}`), null, "an address that the rule for a second address does not know (proof missed 2027-01-02)");
});

test("sign-in: what only the owner has or may give stops it", () => {
  const s = (x) => `- [1] AXStaticText = "${x}"`;
  assert.equal(handOver('- [1] AXTextField "Enter your password"'), "a password"); assert.equal(handOver(s("Use your passkey to confirm it’s you")), "a passkey");
  assert.equal(handOver(s("2-Step Verification")), "a code or a second device"); assert.equal(handOver(s("This browser or app may not be secure. Couldn’t sign you in")), "a check by the provider");
  assert.equal(handOver(s("Shop wants access to your Google Account")), "a permission to give"); assert.equal(handOver(s("By continuing, Google will share your name")), "a permission to give");
  assert.equal(handOver(s("Choose an account")), null);
});

test("a page's place is read from all its elements, so `collect` ends when the page does not move, not when a text repeats", (t) => {
  const e = (role, depth, y) => ({ role, depth, ...(y === undefined ? {} : { frame: { x: 0, y, w: 9, h: 9 } }) });
  assert.equal(placeOf({ elements: [e("AXWindow", 0, 5), e("AXButton", 1, 7), e("AXWebArea", 1, 90), e("AXHeading", 2, 90), e("AXHeading", 2, 410)] }), "90 410", "the first may stand at the edge for good");
  assert.equal(placeOf({ elements: [e("AXWebArea", 1, 90), e("AXButton", 1, 7)] }), null, "nothing in the page"); assert.equal(placeOf({}), null);
  const m = machine(t, lab1(['- [11] AXStaticText = "one line"'], { elements: [e("AXWebArea", 1, 90), e("AXStaticText", 2, 100)] }));
  m.set({ answers: { scroll: { effect: "unverifiable" } } });
  const r = m.run(["collect", "9", ...B]);
  assert.equal(r.code, 0, r.out); assert.match(r.out, /"one line"\n1 lines; the end of the list/);
  assert.equal(m.calls().filter((c) => c.tool === "scroll").length, 2, "looked at twice, then it ends");
  const { x, y } = m.calls().find((c) => c.tool === "scroll").args; assert.deepEqual([x, y], [400, 360], "in the middle of the window, not of a long page");
  assert.match(m.run(["scroll", ...B]).out, /at its end: it did not move/); assert.match(m.run(["scroll", "up", ...B]).out, /did not move up, asked twice/);
  m.set({ answers: { scroll: { code: "element_disabled", effect: "refused" } } }); assert.equal(m.run(["scroll", ...B]).code, 1);
  const out = path.join(m.cwd, "feed.txt"); m.set({ answers: { scroll: { effect: "unverifiable" } } });
  assert.match(m.run(["collect", "--out", out, ...B]).out, /^1 lines \(10 characters\) in /); assert.equal(readFileSync(out, "utf8"), '"one line"\n'); assert.equal(statSync(out).mode & 0o777, 0o600);
});

test("a closed pop-up that macOS still lists is not a window", (t) => {
  const w = (window_id, title, is_on_screen) => ({ window_id, title, is_on_screen, bounds: { x: 0, y: 0, width: 800, height: 600 } });
  assert.deepEqual(openOf([w(1, "Shop", true), w(2, "Sign in", false), w(3, "", true)]).map((x) => x.window_id), [1]);
  assert.deepEqual(openOf([w(1, "Shop", false), w(2, "Mail", false)]).map((x) => x.window_id), [1, 2], "all minimised: all count"); assert.deepEqual(openOf([w(1, "Shop", true), w(2, "Mail", false)], 2).map((x) => x.window_id), [1, 2], "the kept window counts, minimised too: no other one is taken for it"); assert.deepEqual(openOf(undefined), []);
  const m = machine(t, lab1(['- [11] AXStaticText = "here"'])); m.set({ answers: { list_windows: { windows: [w(7, "Lab", true), w(8, "Sign in", false)] } } });
  const r = m.run(["read", ...B]); assert.equal(r.code, 0, r.out); assert.match(r.out, /"here"/);
});

test("with a list of places, no other host is read, opened or acted in", (t) => {
  const go = ['- [11] AXButton "Go" [actions=[press]]'], env = { CHROME_CONTROL_PLACES: "x.com, ads.google.com" }, m = machine(t, at("bank.example/account", go));
  for (const args of [["read"], ["find", "Go"], ["press", "Go", "button"], ["shot"], ["read", "--json"], ["read", "--raw"], ["collect"], ["key-to-env", "A", "G.*"]]) {
    const r = m.run([...args, ...B], env); assert.equal(r.code, 2, args.join(" ")); assert.match(r.out, /bank\.example is not one of the places/); assert.doesNotMatch(r.out, /"Go"/);
  }
  for (const url of ["https://bank.example", "https://notx.com", "https://x.com.evil.example"]) assert.equal(m.run(["open", url, ...B], env).code, 2, url);
  assert.equal(m.acts().length, 0);
  assert.equal(machine(t, at("ads.x.com/a", go)).run(["press", "Go", "button", ...B], env).code, 0, "a part of a named host is inside");
  assert.equal(m.run(["read", ...B]).code, 0, "with no list, every place is allowed");
});

test("the skill names only commands that exist, and stays short", () => {
  const skill = readFileSync(new URL("./skills/chrome-control/SKILL.md", import.meta.url), "utf8"), verbs = new Set([...USAGE.matchAll(/^ {2}([a-z-]+)/gm)].map((x) => x[1]).concat(["key", "help", "chrome-control", "note", "node"]));
  for (const [, cmd] of skill.matchAll(/`([a-z][a-z-]*)(?: [^`]*)?`/g)) assert.ok(verbs.has(cmd), `the skill names \`${cmd}\``);
  assert.ok(skill.split(/\s+/).length < 450, "an agent pays for each word of it");
});

test("the master checklist: each folder is whole, each \"have\" names a check that exists, and the page is made from its sources", () => {
  const dir = new URL("./docs/landscape/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), ours = JSON.parse(read("ours.json")), ids = JSON.parse(read("capabilities.json")).map((c) => c[0]), page = read("CHECKLIST.md");
  const tools = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  assert.ok(tools.length >= 21);
  for (const d of tools) for (const f of ["README.md", "CHECKLIST.md"]) { assert.ok(existsSync(new URL(`${d}/${f}`, dir)), `${d}/${f}`); assert.ok(page.includes(`(${d}/${f})`), `the page links ${d}/${f}`); }
  assert.deepEqual(Object.keys(ours).sort(), [...ids].sort(), "one row for each capability");
  const root = new URL("./", import.meta.url), checks = [...readdirSync(root).filter((f) => f.endsWith(".test.mjs")), "lab/e2e.mjs"].map((f) => readFileSync(new URL(f, root), "utf8")).join("\n").replaceAll('\\"', '"').replaceAll("${what}", "a password");
  for (const [id, o] of Object.entries(ours)) {
    assert.ok(["have", "part", "build", "declined"].includes(o.status) && o.note, id);
    if (o.status === "have") assert.ok(o.proof, `${id} has no proof`);
    if (o.proof) assert.ok(checks.includes(`"${o.proof}"`) || checks.includes(`\`${o.proof}\``) || checks.includes(o.proof), `${id}: no check is named "${o.proof}"`);
    assert.ok(page.split("\n").some((l) => l.startsWith(`| \`${id}\` |`) && l.includes(`| **${o.status}** |`) && l.includes(o.note)), `${id}: run python3 lab/checklist.py`);
  }
});

const page = (address, body, elements) => { const m = lab1(body, { elements })("/x"); const g = m.answers.get_window_state; return { ...g, tree_markdown: g.tree_markdown.replace('"127.0.0.1:8799"', `"${address}"`) }; };

test("`wait` checks the place at every look: a page that moves to another host is not read", (t) => {
  const m = machine(t, at("x.com/a", ['- [11] AXStaticText = "loading"']));
  m.set({ seq: { get_window_state: [page("x.com/a", ['- [11] AXStaticText = "loading"'])] }, answers: { get_window_state: page("bank.example/a", ['- [11] AXStaticText = "Balance 12"']) } });
  const r = m.run(["wait", "Balance", "6", ...B], { CHROME_CONTROL_PLACES: "x.com" });
  assert.equal(r.code, 2, r.out); assert.match(r.out, /bank\.example is not one of the places/); assert.doesNotMatch(r.out, /Balance 12/);
});

test("`collect` makes the folder of its file first, and a clock on the page is not a movement", (t) => {
  const tick = (n) => page("example.com", [`- [11] AXStaticText = "up for ${n} s"`], [{ role: "AXWebArea", depth: 1 }, { role: "AXStaticText", depth: 2, frame: { x: 0, y: 100, w: 9, h: 9 } }]);
  const m = machine(t, lab1([])); m.set({ seq: { get_window_state: Array.from({ length: 60 }, (_, i) => tick(i)) }, answers: { get_window_state: tick(99), scroll: { effect: "unverifiable" } } });
  const out = path.join(m.cwd, "new", "folder", "feed.txt"), r = m.run(["collect", "50", "--out", out, ...B]);
  assert.equal(r.code, 0, r.out); assert.match(r.out, /the end of the list/); assert.equal(m.calls().filter((c) => c.tool === "scroll").length, 2); assert.ok(existsSync(out));
});

test("a refusal is said, also when something else on the page moved meanwhile", (t) => {
  const m = machine(t, lab1([])), look = (extra) => page("example.com", ['- [11] AXButton "Send" [actions=[press]]', ...extra]);
  m.set({ seq: { get_window_state: [look([])] }, answers: { get_window_state: look(['- [12] AXStaticText = "a new post"']), click: { code: "element_disabled", effect: "refused" } } });
  const r = m.run(["press", "Send", "button", ...B]); assert.equal(r.code, 1, r.out); assert.match(r.out, /refused by cua-driver: element_disabled/);
  m.set({ seq: { get_window_state: [look([])] }, slow: { click: 1.2 } });   // the page has long settled when the refusal comes
  const late = m.run(["press", "Send", "button", ...B], { CHROME_CONTROL_PACE: "1" }); assert.equal(late.code, 1, late.out); assert.match(late.out, /refused by cua-driver: element_disabled/);
});

test("sign-in from end to end on the fake machine: the chooser's own small print is not a question, and a refusal of the site is not a success", (t) => {
  const b = (i, x) => `- [${i}] AXButton "${x}" [actions=[press]]`, shop = page("shop.example/login", [b(11, "Continue with Google")]);
  const chooser = page("accounts.google.com/x", [b(11, "Ann ann@example.com"), '- [12] AXStaticText = "To continue, Google will share your name"']);
  const go = (last) => {
    const m = machine(t, lab1([])); mkdirSync(m.home, { recursive: true }); grant(m.home, signinKey("shop.example", "google", "ann@example.com"));
    m.set({ seq: { get_window_state: [shop, chooser, chooser, chooser] }, answers: { get_window_state: last } });
    return { m, r: m.run(["signin", "shop.example", "--with", "google", "--account", "ann@example.com", ...B]) };
  };
  const good = go(page("shop.example/home", ['- [11] AXStaticText = "Hello ann@example.com"']));
  assert.equal(good.r.code, 0, good.r.out); assert.match(good.r.out, /signed in to shop\.example with Google as ann@example\.com/); assert.equal(good.m.acts().length, 2, "the button and the account, once each");
  const quiet = go(page("shop.example/home", ['- [11] AXStaticText = "Hello"'])); assert.equal(quiet.r.code, 0); assert.match(quiet.r.out, /does not name the account/);
  assert.equal(go(page("shop.example/home", ['- [11] AXStaticText = "Your account is not allowed"'])).r.code, 1);
  const consent = go(page("accounts.google.com/y", ['- [11] AXStaticText = "Shop wants access to your Google Account"', b(12, "Allow")])); assert.equal(consent.r.code, 2); assert.match(consent.r.out, /a permission to give/); assert.equal(consent.m.acts().length, 2);
});

test("`approve` takes a yes that a person types at a real terminal, and nothing else", (t) => {
  if (spawnSync("python3", ["--version"]).status !== 0) return t.skip("no python3 to make a terminal");
  const m = machine(t, lab1([])), type = (word) => spawnSync("python3", ["-c", `import os,pty,sys,time
pid, fd = pty.fork()
if pid == 0: os.execvp(sys.argv[1], sys.argv[1:-1])
out = b""
while b"Type yes" not in out: out += os.read(fd, 999)
time.sleep(0.2); os.write(fd, sys.argv[-1].encode() + b"\\n")
try:
  while os.read(fd, 999): pass
except OSError: pass
sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1]))`, process.execPath, TOOL, "approve", "signin", "shop.example", "--with", "google", "--account", "ann@example.com", word], { env: { ...process.env, HOME: m.home, CHROME_CONTROL_HOME: m.home }, timeout: 15_000, encoding: "utf8" });
  assert.equal(type("no").status, 1); assert.equal(grantsIn(m.home).length, 0);
  const yes = type("yes"); assert.equal(yes.status, 0, yes.stderr); assert.ok(approved(m.home, signinKey("shop.example", "google", "ann@example.com")));
});

test("doctor's last end-to-end run: the newest day, and each part of it that has no receipt", () => {
  const f = (d, x) => `e2e-2026-${d}-${x}.json`;
  assert.deepEqual(lastRun([f("12-08", "chrome"), f("12-29", "brave-page")], "chrome"), { day: "2026-12-08", missing: [] }, "a whole run in one file");
  assert.deepEqual(lastRun([f("12-08", "chrome"), f("12-29", "chrome-page"), f("12-29", "chrome-sessions")], "chrome"), { day: "2026-12-29", missing: ["places", "files"] });
  assert.deepEqual(lastRun(["readme.md"], "chrome"), { day: null, missing: [] });
});

// What the tool never prints, and what must never be committed. The keys below are made up, and are put together at run
// time so that no scanner takes this file for a leak.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { machine, lab1, B } from "./machine.mjs";
import { mask, maskAll, secretsIn } from "./secrets.mjs";
import { ignoredByGit, VERSION, writePrivate } from "./chrome-control.mjs";

const body = "Zq8Wn3Rt6Yp1Lk4Jh7Gf2Ds5Aa9";
const KEYS = { anthropic: `sk-${"ant"}-api03-${body}`, stripe: `sk_${"live"}_${body}`, github: `gh${"p"}_${body}`, google: `AI${"za"}${body}xY7bN`, aws: `AK${"IA"}IOSFODNN7EXAMPLE`, slack: `xo${"xb"}-1234567890-${body}`, jwt: `ey${"J"}hbGciOiJIUzI1.eyJzdWIiOiIxMjM0.${body}` };
const PLAIN = "0123456789abcdef0123456789abcdef";   // a key with no form of its own

test("a key is masked by its own form, by a label beside it, and in an address; other text stays as it is", () => {
  for (const [name, k] of Object.entries(KEYS)) {
    const out = mask(`textfield "Key" = "${k}"`);
    assert.ok(!out.includes(k.slice(-12)), `${name}: ${out}`);
    assert.match(out, /\[hidden key [0-9a-f]{4}, \d+ characters: use key-to-env\]/, name);
  }
  const page = (label) => `- [1] AXWebArea "Console"\n  - [2] AXHeading "${label}"\n  - [3] AXStaticText = "Copy it now"\n  - [4] AXTextField = "${PLAIN}"`;
  assert.deepEqual([...secretsIn(page("Your API key"))], [PLAIN]);
  assert.deepEqual([...secretsIn(page("Commit"))], [], "a hash that no label calls a secret is not one");
  assert.deepEqual([...secretsIn('- [1] AXTextField "Client secret" = "https://example.com/callback/path1"')], [], "an address is not a key");
  const url = mask("https://example.com/cb?state=ok&access_token=abcdefgh12345&next=/home");
  assert.match(url, /state=ok&access_token=\[hidden key .*\]&next=\/home/);
  for (const same of ["G-ABC123DEF4", "google-site-verification=abcdefghijklmnop123456", "commit 030d988f1c", "https://example.com/pricing?plan=pro", "pk_live_publishable"]) assert.equal(mask(same), same);
  assert.notEqual(mask(KEYS.github), mask(`${KEYS.github}x`), "a rolled key is still seen as a change");
  assert.deepEqual(maskAll({ a: [KEYS.stripe], n: 3 }).n, 3);
  assert.ok(!JSON.stringify(maskAll({ a: [KEYS.stripe] })).includes(body));
});

test("command paths, run whole: no command and no receipt prints a key that is on the page", (t) => {
  const pad = "word ".repeat(27);   // puts the key across the place where a printed line is cut
  const m = machine(t, lab1(['- [10] AXHeading "Your API key"', `- [11] AXTextField "Value" = "${PLAIN}" [actions=[press]]`, `- [12] AXStaticText = "${pad}${KEYS.anthropic} marker" [actions=[showmenu]]`, '- [13] AXButton "Go" [actions=[press]]'],
    { elements: [{ element_index: 9, depth: 1, role: "AXWebArea", label: "Lab" }, { element_index: 11, depth: 2, role: "AXTextField", label: "Value", value: PLAIN }, { element_index: 12, depth: 2, role: "AXStaticText", value: KEYS.anthropic }] }));
  const steps = path.join(m.cwd, "s.json"), receipt = path.join(m.cwd, "r.json");
  writeFileSync(steps, JSON.stringify({ format: 1, steps: [{ id: "a", do: ["read"] }, { id: "b", do: ["fill", "Value", KEYS.github] }] }));
  writeFileSync(receipt, "", { mode: 0o644 });
  for (const args of [["read"], ["read", "--raw"], ["read", "--json"], ["find", "marker"], ["find", PLAIN], ["wait", "marker", "2"], ["press", "Go", "button"], ["fill", "Value", KEYS.github], ["run", steps, "--receipt", receipt]]) {
    const r = m.run([...args, ...B]);
    assert.equal(r.code, 0, `${args[0]}: ${r.out}`);
    for (const k of [PLAIN, KEYS.anthropic, KEYS.github]) assert.ok(!r.out.includes(k.slice(0, 12)) && !r.out.includes(k.slice(-12)), `${args.join(" ")} printed a key: ${r.out}`);
  }
  JSON.parse(m.run(["read", "--json", ...B]).out);
  const kept = readFileSync(receipt, "utf8");
  assert.ok(!kept.includes(body) && !kept.includes(PLAIN), kept);
  assert.equal(statSync(receipt).mode & 0o777, 0o600, "a receipt is this user's alone, also when the file was there");
  assert.ok(m.calls().some((c) => c.tool === "set_value" && c.args.value === KEYS.github), "the page gets the text as it was given");
});

test("command paths, run whole: key-to-env writes the whole key, closes an old .env, and refuses a file git would commit", (t) => {
  const m = machine(t, lab1(['- [10] AXHeading "Your API key"', `- [11] AXTextField "Value" = "${PLAIN}"`])), env = path.join(m.cwd, ".env");
  writeFileSync(env, "OTHER=1\n", { mode: 0o644 });
  const r = m.run(["key-to-env", "NEW_KEY", "[0-9a-f]{32}", ...B]);
  assert.equal(r.code, 0, r.out);
  assert.equal(readFileSync(env, "utf8"), `OTHER=1\nNEW_KEY=${PLAIN}\n`);
  assert.equal(statSync(env).mode & 0o777, 0o600);
  assert.ok(!r.out.includes(PLAIN));
  execFileSync("git", ["init", "-q", m.cwd]);
  const no = m.run(["key-to-env", "SECOND", "[0-9a-f]{32}", ...B]);
  assert.equal(no.code, 1, no.out);
  assert.match(no.out, /git does not ignore \.env/);
  assert.ok(!readFileSync(env, "utf8").includes("SECOND"));
  writeFileSync(path.join(m.cwd, ".gitignore"), ".env\n");
  assert.equal(m.run(["key-to-env", "SECOND", "[0-9a-f]{32}", ...B]).code, 0);
});

test("the version is the package's, and the tool starts through the link that npm link makes", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "cc-link-")), link = path.join(dir, "chrome-control");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  symlinkSync(new URL("./chrome-control.mjs", import.meta.url).pathname, link);
  assert.equal(VERSION, JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version);
  assert.equal(spawnSync(process.execPath, [link, "version"], { encoding: "utf8" }).stdout.trim(), `chrome-control ${VERSION}`);
});

test("no file that git takes, or would take, holds a home folder's name, a real email address or a file that keeps secrets", (t) => {
  const root = new URL(".", import.meta.url).pathname;
  if (!existsSync(path.join(root, ".git"))) return t.skip("not a checkout");
  const files = execFileSync("git", ["ls-files", "-z", "-c", "-o", "--exclude-standard"], { cwd: root, encoding: "utf8" }).split("\0").filter((f) => f && existsSync(path.join(root, f)));
  assert.deepEqual(files.filter((f) => /(^|\/)(\.env(\..+)?|.*\.(pem|key|p12|har))$/.test(f) && !f.endsWith(".env.example")), []);
  const bad = files.flatMap((f) => {
    const text = readFileSync(path.join(root, f), "utf8");
    const homes = [...text.matchAll(/\/(?:Users|home)\/([A-Za-z][\w.-]*)/g)].filter((m) => !["someone", "you", "me", "user", "username"].includes(m[1]));
    const mails = [...text.matchAll(/[\w.%+-]+@([\w-]+\.)+[a-z]{2,}\b/gi)].filter((m) => !/@(?:[\w-]+\.)*(?:example\.(?:com|org|net)|[\w-]+\.example|users\.noreply\.github\.com)$|^noreply@|^git@github\.com$/i.test(m[0]));
    return [...homes, ...mails].map((m) => `${f}: ${m[0]}`);
  });
  assert.deepEqual(bad, []);
});

test("a key that stands in one text with its label, and a private key shown line by line, are hidden", () => {
  const key = "a1b2c3d4".repeat(4), line = (x) => `- [1] AXStaticText = "${x}"`;
  for (const x of [`API key: ${key}`, `API_KEY=${key}`, `export CLIENT_SECRET='${key}'`]) assert.ok(!mask(x, secretsIn(line(x))).includes(key), x);
  const plain = "Order 2024: item ab12cd34ef56ab78"; assert.equal(mask(plain, secretsIn(line(plain))), plain, "no label, no secret");
  const body = Array.from({ length: 12 }, (_, i) => `MIIE${String(i).padStart(2, "0")}abcdefGHIJKL0123456789`), pem = [`-----BEGIN RSA ${"PRIVATE"} KEY-----`, ...body, `-----END RSA ${"PRIVATE"} KEY-----`, "after the key 1234567890"];
  const known = secretsIn(pem.map(line).join("\n")); body.forEach((x) => assert.ok(!mask(x, known).includes(x), x)); assert.equal(mask(pem.at(-1), known), pem.at(-1));
});

test("command paths, run whole: a key that stands across the place where a line is cut leaves no part of itself", (t) => {
  // read cuts the end of a long line; find cuts both ends around its hit. The key slides over each cut in small steps.
  const w = (n) => "w".repeat(n), at = (from) => Array.from({ length: 8 }, (_, i) => from + 4 * i);
  const lines = [...at(116).map((n) => `${w(n)} ${KEYS.stripe} end`), ...at(8).map((n) => `${w(150)} ${KEYS.stripe} ${w(n)} marker ${w(200)}`)];
  const m = machine(t, lab1(lines.map((x, i) => `- [${i + 11}] AXStaticText = "${x}"`)));
  for (const args of [["read"], ["find", "marker"], ["wait", "marker", "2"]]) {
    const r = m.run([...args, ...B]); assert.equal(r.code, 0, r.out);
    for (let i = 0; i + 5 <= body.length; i++) assert.ok(!r.out.includes(body.slice(i, i + 5)), `${args[0]} printed a part of the key: ${r.out}`);
  }
});

// files.test.mjs — a file into a page and out of it, and the decision that the tool blocks no button of a site.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { planOf, treeOf, withoutBubbles, withoutDialog } from "./chrome-control.mjs";
import { contentsOf, credentialOf, downloadsOf, filesToSend, inSight, keyIn, listed, moveNew, nameOf, newIn, placeFor, quietDownloads } from "./files.mjs";
import { B, lab1, machine } from "./machine.mjs";

const folder = (t) => { const d = mkdtempSync(path.join(tmpdir(), "cc-files-")); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
const put = (d, name, text = "text") => { const f = path.join(d, name); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, text); return f; };
const KEY = `sk-${"a1b2c3d4".repeat(4)}`;

test("a file that holds keys is not given to a page, by its name, its folder, its content, or through a link", (t) => {
  const d = folder(t);
  for (const n of [".env", ".env.local", "id_ed25519", "server.pem", "client_secret_12.json", "credentials.json", ".ssh/config", ".aws/x"]) assert.ok(credentialOf(put(d, n)), n);
  assert.match(credentialOf(put(d, "notes.txt", `my key: ${KEY}`)), /a key stands in it/);
  symlinkSync(path.join(d, ".env"), path.join(d, "picture.png")); assert.ok(credentialOf(path.join(d, "picture.png")), "the file behind a link counts");
  put(d, "big.log", `${"x ".repeat(3_000_000)}\n${KEY}\n`); assert.ok(credentialOf(path.join(d, "big.log")), "far behind in a large text"); assert.ok(keyIn(put(d, "cut.txt", `${"x".repeat(95)} ${KEY}`), 100, 60), "across the end of a piece");
  writeFileSync(path.join(d, "wide.csv"), Buffer.from(`\ufeffname,${KEY}`, "utf16le")); assert.ok(credentialOf(path.join(d, "wide.csv")), "two bytes a letter");
  assert.ok(credentialOf(put(d, "tls.key", "-----BEGIN"))); assert.equal(credentialOf(put(d, "talk.key", "PK\x03\x04slides")), null, "a Keynote presentation");
  if (process.platform === "darwin") { put(d, ".aws/list"); assert.ok(credentialOf(path.join(d, ".AWS/list")), "another letter case is the same folder"); }
  for (const n of ["post.txt", ".env.example", "keynote.pdf", "monkey.png"]) assert.equal(credentialOf(put(d, n)), null, n);
});

test("files to send: each is a file with something in it, and a wrong one stops all", (t) => {
  const d = folder(t); put(d, "a.txt"); put(d, "empty.txt", ""); put(d, ".env"); mkdirSync(path.join(d, "sub"));
  assert.equal(filesToSend(["a.txt"], d).files.length, 1);
  for (const [f, code] of [["gone.txt", 1], ["empty.txt", 1], ["sub", 1], [".env", 2]]) assert.equal(filesToSend(["a.txt", f], d).code, code, f);
});

test("the dialog lists no hidden folder: such a file, or files of several folders, get a copy for this user, and only old copies go", (t) => {
  const d = folder(t), home = "/Users/someone", to = path.join(d, "copies");
  for (const [f, yes] of [["/Users/someone/Pictures/a.png", true], ["/Users/someone/.cache/a.png", false], ["/private/tmp/a.png", false], ["/Users/someone/Library/a.png", false], ["/Volumes/Disk/a.png", true]]) assert.equal(listed(f, home), yes, f);
  assert.deepEqual(inSight(["/Users/someone/p/a.png", "/Users/someone/p/b.png"], home, to), { files: ["/Users/someone/p/a.png", "/Users/someone/p/b.png"], copied: false });
  put(to, `${Date.now() - 90_000_000}-1/old.txt`); put(to, `${Date.now() - 1000}-1/new.txt`); put(to, "mine/keep.txt");
  const a = put(d, "one/a.txt", "AA"), b = put(d, "two/b.txt", "BB"), r = inSight([a, b], d, to);
  assert.equal(r.copied, true); assert.deepEqual(r.files.map((f) => readFileSync(f, "utf8")), ["AA", "BB"]); assert.equal(new Set(r.files.map((f) => path.dirname(f))).size, 1);
  assert.equal(statSync(r.files[0]).mode & 0o777, 0o600); assert.ok(existsSync(a), "the file itself stays");
  const two = inSight([put(d, "one/i.png", "1"), put(d, "two/i.png", "2")], d, path.join(d, "twice")).files; assert.deepEqual(two.map((f) => [path.basename(f), readFileSync(f, "utf8")]), [["i.png", "1"], ["i 2.png", "2"]], "two files of one name");
  assert.equal(readdirSync(to).length, 3, "the old copy is gone, the new ones and a folder of someone else are not");
});

test("downloads: the profile's folder is read, and only what came since counts, when it is whole", (t) => {
  const d = folder(t), prefs = put(d, "P", JSON.stringify({ download: { default_directory: "/d", prompt_for_download: true } }));
  assert.deepEqual(downloadsOf(prefs, "/h"), { dir: "/d", asks: true }); assert.deepEqual(downloadsOf(path.join(d, "none"), "/h"), { dir: "/h/Downloads", asks: false });
  assert.equal(downloadsOf(path.join(d, "none"), "/h", true).asks, true, "Brave asks when nothing is set"); assert.equal(downloadsOf(put(d, "Q", '{"download":{"prompt_for_download":false}}'), "/h", true).asks, false);
  const dir = path.join(d, "in"); put(dir, "before.txt"); put(dir, "theirs.mkv.crdownload"); const had = contentsOf(dir); renameSync(path.join(dir, "theirs.mkv.crdownload"), path.join(dir, "theirs.mkv"));
  put(dir, ".com.google.Chrome.x"); put(dir, "Unconfirmed 1.crdownload"); put(dir, "big.zip"); put(dir, "big.zip.crdownload"); put(dir, "done.csv");
  const x = newIn(dir, had); assert.deepEqual(x.done.map((f) => f.name), ["done.csv"], "big.zip is still coming, and a download that had begun before is the person's");
  assert.deepEqual(newIn(dir, had, new Set([x.coming[0].ino])).done, [], "what another session starts is its own");
  assert.equal(nameOf("r (1).csv", new Set(["r.csv"])), "r.csv"); assert.equal(nameOf("r (1).csv", new Set()), "r (1).csv"); assert.equal(nameOf("a (2).tar.gz", new Set(["a.tar.gz"])), "a.tar.gz"); assert.equal(x.coming.length, 2);
});

test("a download goes into a folder or under a name, and never over another file", (t) => {
  const d = folder(t), from = put(d, "r.csv", "new"), old = put(d, "out/r.csv", "old");
  assert.equal(placeFor("out", "r.csv", d), old); assert.equal(placeFor("fresh/", "r.csv", d), path.join(d, "fresh/r.csv")); assert.equal(placeFor("fresh/x.csv", "r.csv", d), path.join(d, "fresh/x.csv"));
  assert.throws(() => moveNew(from, old), /there already/); assert.equal(readFileSync(old, "utf8"), "old");
  moveNew(from, path.join(d, "fresh/x.csv")); assert.equal(readFileSync(path.join(d, "fresh/x.csv"), "utf8"), "new"); assert.ok(!existsSync(from));
});

test("a browser of the tool's own shows no download bubble and asks nothing for a second file; what a person set stays", (t) => {
  const d = folder(t), f = path.join(d, "Default/Preferences"), read = () => JSON.parse(readFileSync(f, "utf8"));
  quietDownloads(f); assert.equal(read().download_bubble.partial_view_enabled, false); assert.equal(read().profile.default_content_setting_values.automatic_downloads, 1); assert.equal(read().download.prompt_for_download, false);
  writeFileSync(f, JSON.stringify({ download: { prompt_for_download: true }, profile: { name: "N", default_content_setting_values: { automatic_downloads: 2, geolocation: 2 } } })); quietDownloads(f);
  assert.deepEqual(read().profile, { name: "N", default_content_setting_values: { automatic_downloads: 2, geolocation: 2 } }); assert.equal(read().download.prompt_for_download, true);
  writeFileSync(f, "{broken"); quietDownloads(f); assert.equal(readFileSync(f, "utf8"), "{broken");
});

const SHEET = ['- [0] AXWindow "Lab - Google Chrome" [actions=[raise]]', '  - [9] AXWebArea "Lab" [actions=[showmenu]]', '    - [10] AXButton "Add media" [actions=[press]]', "  - [25] AXSheet (open) [id=open-panel actions=[raise]]", '    - [72] AXButton [actions=[press]]', '      - [79] AXTextField = "Old-Private-Name" [actions=[open]]', '    - AXStaticText = "Second-Private-Name"', '  - [90] AXButton "New Tab" (New Tab) [actions=[press]]'].join("\n");
test("the file dialog's names are in no read: one line says that it is open, and the page and the window stay", () => {
  const { tree, gone } = withoutDialog(SHEET);
  assert.doesNotMatch(tree, /Private-Name/); assert.match(tree, /a file dialog is open/); assert.match(tree, /Add media/); assert.match(tree, /\[90\] AXButton "New Tab"/);
  assert.deepEqual([...gone], [72, 79]); assert.doesNotMatch(treeOf({ tree_markdown: SHEET }), /Private-Name/);
  const own = SHEET.replace("[id=open-panel actions=[raise]]", "[actions=[raise]]"); assert.match(withoutDialog(own).tree, /Old-Private-Name/, "a dialog of the page is the page");
});

test("a bubble of the browser is not a second window", () => {
  const w = [{ window_id: 1 }, { window_id: 2 }, { window_id: 3 }], titles = { 1: "Files - Google Chrome", 2: "Recent Download History" };
  assert.deepEqual(withoutBubbles(w, " - Google Chrome", (id) => titles[id]).map((x) => x.window_id), [1, 3], "one whose title cannot be read stays");
  const open = [w[0], { window_id: 4, is_on_screen: true, on_current_space: true }, { window_id: 5, is_on_screen: false, on_current_space: false }];
  assert.deepEqual(withoutBubbles(open, " - Google Chrome", (id) => titles[id] ?? null).map((x) => x.window_id), [1, 5], "the file dialog goes, a window on another desktop stays");
  assert.deepEqual(withoutBubbles(open, " - Google Chrome", (id) => titles[id] ?? null, 4).map((x) => x.window_id), [1, 4, 5], "the kept window stays, so no other one is taken for it");
  assert.equal(withoutBubbles([w[1]], " - Google Chrome", () => { throw new Error("asked"); }).length, 1); assert.equal(withoutBubbles([w[1], w[1]], " - Google Chrome", (id) => titles[id]).length, 2);
});

test("a run may attach what an earlier step downloads, and never a file that holds keys", (t) => {
  const d = folder(t), file = put(d, ".env"), plan = (f) => planOf({ format: 1, steps: [{ do: ["download", "Get", "out/"] }, { do: ["attach", "Box", f] }] });
  assert.equal(plan(path.join(d, "comes-later.csv")).steps.length, 2); assert.throws(() => plan(file), (e) => e.code === 2);
});

const BODY = ['- [10] AXTextArea "What is happening?" [actions=[press]]', '- [11] AXButton "Add media" [actions=[press]]', '- [12] AXTextField "API key" [actions=[press]]', '- [13] AXLink "Get the report" [actions=[press]]'];
const AFTER = (home) => { const a = lab1([...BODY, '- [14] AXStaticText = "got a.txt"'])(home).answers.get_window_state; return a; };
/** A machine whose browser answers the scripts: `dialog` is what the dialog's script says after the press. */
function desk(t, { dialog = "attached", reacts = true, body = BODY } = {}) {
  const m = machine(t, lab1(body)), log = path.join(m.dir, "calls.log"), st = path.join(m.dir, "answers/get_window_state"), after = path.join(m.dir, "after"); writeFileSync(after, JSON.stringify(AFTER(m.home)));
  const react = reacts ? `cp "${after}" "${st}"` : ":";
  m.sh("osascript", `for a in "$@"; do last="$a"; done
case "$*" in
  *pasteSelection*) printf 'paste\\t{"flag":"%s","last":"%s"}\\t\\n' "$([ -f "\${8}" ] && echo there)" "$last" >> "${log}"; ${react}; echo pasted;;
  *"where popup"*) printf 'dialog\\t{"what":"%s","last":"%s"}\\t\\n' "\${7}" "$last" >> "${log}"; if [ "\${7}" = ready ]; then echo ready; else ${react}; echo "${dialog}"; fi;;
  *watching*) echo watching;;
  *) echo '[{"id":"5","name":"Lab","active":"77","tabs":[{"id":"77","title":"Lab","url":"x"}]}]';;
esac`);
  put(m.cwd, "a.txt"); put(m.cwd, ".env.local", "X=1"); return m;
}
const tools = (m) => m.calls().map((c) => c.tool).filter((x) => /^(?:click|paste|dialog|press_key)$/.test(x));

test("command paths, run whole: attach gives a text box a pasted file, and a button its file through the dialog", (t) => {
  const m = desk(t, { body: [...BODY] }); m.set({ answers: { get_window_state: lab1(BODY)(m.home).answers.get_window_state } });
  m.env.CHROME_CONTROL_HOME = m.home;
  const strip = lab1(BODY, { extra: [] })(m.home).answers.get_window_state; strip.tree_markdown = strip.tree_markdown.replace("  - [9] AXWebArea", '    - [8] AXRadioButton "Lab" [actions=[press]]\n  - [9] AXWebArea'); m.set({ answers: { get_window_state: strip } });
  const r = m.run(["attach", "What is happening?", "a.txt", ...B]); assert.equal(r.code, 0, r.out); assert.match(r.out, /1 file pasted[\s\S]*got a\.txt/);
  assert.deepEqual(tools(m), ["click", "paste"], "the box gets the focus first"); const p = m.calls().find((c) => c.tool === "paste").args; assert.equal(p.flag, "there"); assert.match(p.last, /a\.txt$/);
  assert.deepEqual(readdirSync(path.join(m.home, "run")).filter((f) => /paste/.test(f)), [], "the clipboard is told to go back");
  m.set({ answers: { get_window_state: strip } });
  const d = m.run(["attach", "Add media", "a.txt", ...B]); assert.equal(d.code, 0, d.out); assert.match(d.out, /1 file chosen in the file dialog/); assert.deepEqual(tools(m).slice(2), ["dialog", "click", "dialog"]);
});

test("command paths, run whole: attach says when the page did not take the file, and sends nothing that is refused", (t) => {
  const m = desk(t, { dialog: "failed kind", reacts: false });
  for (const [args, code, text] of [[["Add media", ".env.local"], 2, /holds keys/], [["Add media", "gone.txt"], 1, /not a file/], [["API key", "a.txt"], 2, /secret field/], [["No such", "a.txt"], 1, /no single element/]]) { const r = m.run(["attach", ...args, ...B]); assert.equal(r.code, code, r.out); assert.match(r.out, text); }
  const away = m.run(["attach", "Add media", "a.txt", ...B], { CHROME_CONTROL_PLACES: "x.com" }); assert.equal(away.code, 2);
  assert.deepEqual(tools(m), [], "nothing reached the browser");
  const r = m.run(["attach", "Add media", "a.txt", ...B]); assert.equal(r.code, 1); assert.match(r.out, /does not take this kind of file/);
});

test("command paths, run whole: download waits for the whole file and puts it where it was asked, never over another", (t) => {
  const m = desk(t, { reacts: false }), driver = readFileSync(path.join(m.bin, "cua-driver"), "utf8"); mkdirSync(path.join(m.home, "Downloads"), { recursive: true });
  writeFileSync(path.join(m.bin, "cua-driver"), driver.replace("PATH=/usr/bin:/bin\n", `PATH=/usr/bin:/bin\n[ "$2" = click ] && { printf ab > "${m.home}/Downloads/r.csv.crdownload"; (sleep 1; printf abcd > "${m.home}/Downloads/r.csv.crdownload"; mv "${m.home}/Downloads/r.csv.crdownload" "${m.home}/Downloads/r.csv") >/dev/null 2>&1 & }\n`), { mode: 0o755 });
  put(m.cwd, "there.csv", "old"); const no = m.run(["download", "Get the report", "there.csv", ...B]); assert.equal(no.code, 1); assert.deepEqual(tools(m), [], "known before the press");
  const r = m.run(["download", "Get the report", "out/", "link", ...B]); assert.equal(r.code, 0, r.out); assert.match(r.out, /saved .*out\/r\.csv \(4 bytes/); assert.equal(readFileSync(path.join(m.cwd, "out/r.csv"), "utf8"), "abcd"); assert.deepEqual(readdirSync(path.join(m.home, "Downloads")), []);
});

test("command paths, run whole: a file that came from another site, or two that name none, are left where they are, and the command ends", async (t) => {
  for (const [files, from] of [[["film.mkv"], '["https://other.example/film.mkv"]'], [["a.txt", "b.txt"], "[]"]]) {
    const m = desk(t, { reacts: false }), driver = readFileSync(path.join(m.bin, "cua-driver"), "utf8"), dir = path.join(m.home, "Downloads"); mkdirSync(dir, { recursive: true });
    m.sh("xattr", "echo 5b5d"); m.sh("plutil", `cat > /dev/null; echo '${from}'`);   // it reads what it is given, like the real one: on Linux the tool met a broken pipe (seen 2027-01-02)
    writeFileSync(path.join(m.bin, "cua-driver"), driver.replace("PATH=/usr/bin:/bin\n", `PATH=/usr/bin:/bin\n[ "$2" = click ] && { ${files.map((f) => `printf ab > "${dir}/${f}"`).join("; ")}; }\n`), { mode: 0o755 });
    const r = m.run(["download", "Get the report", "out/", ...B]); assert.equal(r.code, 1, r.out); assert.match(r.out, /was left in/); assert.deepEqual(readdirSync(dir).sort(), files);
  }
});

test("command paths, run whole: what the focus or a clock changes is no sign that the page took a file, and the clipboard goes back when a rule ends the command", (t) => {
  const m = desk(t, { reacts: false }), strip = (...more) => { const a = lab1([...BODY, ...more])(m.home).answers.get_window_state; a.tree_markdown = a.tree_markdown.replace("  - [9] AXWebArea", '    - [8] AXRadioButton "Lab" [actions=[press]]\n  - [9] AXWebArea'); return a; };
  const focus = '- [15] AXStaticText = "Everyone can reply"', clock = (n) => `- [16] AXStaticText = "12:00:0${n}"`;
  m.set({ answers: { get_window_state: strip(focus, clock(5)) }, seq: { get_window_state: [strip(clock(0)), strip(clock(0)), strip(focus, clock(1)), strip(focus, clock(2)), strip(focus, clock(3))] } });
  const r = m.run(["attach", "What is happening?", "a.txt", ...B]); assert.equal(r.code, 1, r.out); assert.match(r.out, /shows no change/);
  const react = path.join(m.dir, "answers/get_window_state"), m2 = m; m2.set({ answers: { get_window_state: strip() }, seq: { get_window_state: [] } });
  m2.sh("osascript", `case "$*" in *pasteSelection*) cat > "${react}" <<'X'\n${JSON.stringify(strip('- [17] AXHeading "Enter your password"'))}\nX\necho pasted;; *watching*) echo watching;; *) echo '[{"id":"5","name":"Lab","active":"77","tabs":[{"id":"77","title":"Lab","url":"x"}]}]';; esac`);
  const p = m2.run(["attach", "What is happening?", "a.txt", ...B]); assert.equal(p.code, 2, p.out); assert.deepEqual(readdirSync(path.join(m.home, "run")).filter((f) => /paste/.test(f)), []);
});

test("command paths, run whole: attach --cancel says what became of the dialog", (t) => {
  for (const [says, code, text] of [["failed cancelled", 0, /was cancelled/], ["still-open", 1, /still open/]]) {
    const m = desk(t, { reacts: false }); m.sh("osascript", `case "$*" in *"where popup"*) if [ "\${7}" = ready ]; then echo open-already; else echo "${says}"; fi;; *watching*) echo watching;; *) echo "[]";; esac`);
    const r = m.run(["attach", "--cancel", ...B]); assert.equal(r.code, code, r.out); assert.match(r.out, text);
  }
});

test("command paths, run whole: no button of a site is blocked, whatever it is called (the owner's decision, 2027-01-02)", (t) => {
  const names = ["Post", "Send", "Buy now", "Delete account", "Pay $20", "Publish"], m = machine(t, lab1(names.map((n, i) => `- [${20 + i}] AXButton "${n}" [actions=[press]]`)));
  for (const n of names) assert.equal(m.run(["press", n, "button", ...B]).code, 0, n);
  assert.equal(m.acts().length, names.length, "each was pressed, and once");
});

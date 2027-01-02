// lab/e2e.mjs — the tool end to end, in a browser of its own on a temp profile, behind whatever app is in front.
// Needs macOS, the browser and cua-driver with its permissions. Run: node lab/e2e.mjs [--app chrome|brave] [--part page|sessions|places|files]
// It serves lab/site on 127.0.0.1:8799 (CHROME_CONTROL_E2E_PORT names another), starts the browser with `launch`, runs every acting command and the lab steps
// file against the lab pages, keeps a session's tab, checks that the front app never changed, quits the browser with `quit`, deletes the
// profile, and writes the receipt docs/research/e2e-<date>-<app>.json. Passing it is what lets a row of the browser
// table carry its `measured` date. It never touches your own browser or its windows.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { grant, signinKey } from "../approvals.mjs";
import { APPS, VERSION } from "../chrome-control.mjs";

const at = process.argv.indexOf("--app"), app = at >= 0 ? process.argv[at + 1] : "chrome";
const pt = process.argv.indexOf("--part"), part = pt >= 0 ? process.argv[pt + 1] : "all";   // the parts do not depend on each other: run them side by side
if (!["all", "page", "sessions", "places", "files"].includes(part)) throw new Error("--part is one of: page, sessions, places, files");
const does = (p) => part === "all" || part === p;
if (!APPS[app]) throw new Error(`--app is one of: ${Object.keys(APPS).join(", ")}`);
const tool = new URL("../chrome-control.mjs", import.meta.url).pathname, steps = new URL("./steps/lab.json", import.meta.url).pathname;
const PORT = process.env.CHROME_CONTROL_E2E_PORT || "8799", home = mkdtempSync(path.join(tmpdir(), "chrome-control-e2e-")), URL_ = `http://127.0.0.1:${PORT}/`;
const env = { ...process.env, CHROME_CONTROL_HOME: home, CHROME_CONTROL_BROWSER: "e2e", CHROME_CONTROL_APP: app, CHROME_CONTROL_UNMEASURED: "1" };   // this run is what measures a browser
const cc = (...args) => { try { return { code: 0, out: execFileSync("node", [tool, ...args], { cwd: home, env, encoding: "utf8" }) }; } catch (e) { return { code: e.status, out: String(e.stdout) }; } };
const front = () => execFileSync("lsappinfo", ["info", "-only", "pid,name", execFileSync("lsappinfo", ["front"], { encoding: "utf8" }).trim()], { encoding: "utf8" }).replace(/"\w+"=/g, "").replace(/\s+/g, " ").trim();
const sleep = (s) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const passed = [];
// the front app, with the time of each change: a browser that comes forward and goes back is seen too, with the step it was in
const seen = path.join(home, "front.log"); writeFileSync(seen, "");
const watcher = spawn("perl", ["-MTime::HiRes=time,sleep", "-e", '$|=1; $l=""; while(1){ $f=`lsappinfo front`; chomp $f; $n=`lsappinfo info -only pid $f`; $n=~s/\\D//g; if($n ne $l){ printf "%d %s\\n", time*1000, $n; $l=$n } sleep 0.03 }'], { stdio: ["ignore", openSync(seen, "a"), "ignore"] });
// When the app in front ends, macOS itself picks the next one, and that can be this browser: seen 2026-12-30, when another
// program's crash window was closed during a step (1.0 s, by macOS's own log). That time is not the tool's.
const ended = (p) => { try { process.kill(p, 0); return false; } catch (e) { return e.code === "ESRCH"; } };
const inFront = (from, to) => { const L = readFileSync(seen, "utf8").trim().split("\n").map((l) => l.split(" ").map(Number)); return L.reduce((sum, [at, p], i) => sum + (p === pid && !(L[i - 1]?.[1] > 0 && ended(L[i - 1][1])) ? Math.max(0, Math.min(to, L[i + 1]?.[0] ?? to) - Math.max(from, at)) : 0), 0); };
const MOMENT = 400;   // ms: the guard puts the front app back within about 0.1 s; a loaded machine takes longer
let pid = 0, began = Date.now(); const forward = [];   // pid: the browser's process, also for the tab checks by Apple Events
const inPlaces = (hosts, run) => { env.CHROME_CONTROL_PLACES = hosts; try { return run(); } finally { delete env.CHROME_CONTROL_PLACES; } };
const step = (name, r, code, text) => { assert.equal(r.code, code, `${name}: exit ${r.code}\n${r.out}`); if (text) assert.ok(r.out.includes(text), `${name}: no ${text} in\n${r.out}`); const now = Date.now(), ms = pid ? inFront(began, now) : 0; if (ms > 0) forward.push({ name, ms }); began = now; passed.push(name); console.log(`ok  ${name}`); };

const server = spawn(process.execPath, [new URL("./serve.mjs", import.meta.url).pathname, PORT], { stdio: "ignore" });
// the browser's tabs by Apple Events: its first window's active tab and its tab ids in order, and a tab put on show by its place
const TABS = `ObjC.import("ScriptingBridge"); function run([pid, show]) { const w = $.SBApplication.applicationWithProcessIdentifier(Number(pid)).valueForKey("windows").objectAtIndex(0);
  if (show) w.setValueForKey($(Number(show)), "activeTabIndex");
  return JSON.stringify({ active: String(ObjC.unwrap(w.valueForKey("activeTab").valueForKey("id"))), tabs: ObjC.deepUnwrap(w.valueForKey("tabs").arrayByApplyingSelector("id")).map(String) }); }`;
const tabs = (show = "") => JSON.parse(execFileSync("osascript", ["-l", "JavaScript", "-e", TABS, String(pid), String(show)], { encoding: "utf8" }));
let up = false;
try {
  sleep(1);
  const started = cc("launch", "e2e", URL_);
  up = started.code === 0; pid = Number(/pid (\d+)/.exec(started.out)?.[1]);
  step("launch stays behind the front app", started, 0, "started in the background");
  if (does("page")) {
  step("read prints short lines", cc("read"), 0, 'button "Sync view"');
  step("find", cc("find", "sync view"), 0, 'button "Sync view"');
  // Brave dropped the first action after its launch, and cua-driver said "suspected_noop" (measured 2026-12-08, twice):
  // a first press on a button that only sets a text, so the checks below see what the tool does, not that warm-up
  const first = cc("press", "Frame view", "button");
  step(`the first press after the launch${first.out.includes("did nothing") ? " (cua-driver suspected it did nothing, and said so)" : ""}`, first, 0);
  step("press prints what changed", cc("press", "Sync view", "button"), 0, '"view sync"');
  step("fill fires input and change", cc("fill", "Plain field", "hello"), 0, '"events input,change value=hello"');
  step("type sends real keys", cc("type", "Search box", "query one"), 0, 'textfield "Search box" = "query one"');
  step("key return submits the form", cc("key", "return", "Search box"), 0, '"submitted query one"');
  step("wait sees the text", cc("wait", "submitted query one", "6"), 0, '"submitted query one"');
  step("wait times out with exit 4", cc("wait", "no such text", "2"), 4);
  step("a secret field by its label is refused with exit 2", cc("fill", "Password", "x"), 2);
  step("open in the background", cc("open", `${URL_}two.html`), 0, 'heading "Lab two"');
  step("a link press prints the new page", cc("press", "Back", "link"), 0, 'heading "Lab one"');
  step("open again, now that the address bar has history to offer", cc("open", `${URL_}two.html`), 0, "opened in the background");
  step("the toolbar is read apart", cc("read", "--ui"), 0, 'textfield "Address and search bar"');
  step("the toolbar is not the page: press Reload needs --ui", cc("press", "Reload", "button"), 1, "--ui");
  step("open the fields page", cc("open", `${URL_}fields.html`), 0, 'heading "Lab fields"');
  step("a help paragraph that names Touch ID is read, not taken as a prompt", cc("read"), 0, "Touch ID");
  step("find searches whole lines: a word past character 300", cc("find", "far-away-marker"), 0, "far-away-marker");
  const json = cc("read", "--json");
  step("read --json prints the elements whole", json, 0, '"label":"Say \\"hi\\" link"');
  step("a password field that holds a value is refused by its bullets, exit 2", cc("fill", "Key", "x"), 2, "secret field");
  step("the page's one Close is pressed beside the browser's own", cc("press", "Close", "button"), 0, '"said closed"');
  const masked = cc("read", "200");
  step("a key on the page is masked, by its form and by its label", masked, 0, "[hidden key");
  assert.ok(!/Zq8Wn3Rt|0123456789abcdef/.test(masked.out + cc("read", "--raw", "300").out + cc("read", "--json").out + cc("find", "Copy it").out), "a key was printed"); console.log("ok  no read prints it");
  step("key-to-env takes the whole key", cc("key-to-env", "LAB_KEY", "[0-9a-f]{32}"), 0, "32 characters, not printed");
  assert.match(readFileSync(path.join(home, ".env"), "utf8"), /LAB_KEY=0123456789abcdef0123456789abcdef/);
  step("open the async page", cc("open", `${URL_}async.html`), 0, 'heading "Lab async"');
  step("a press waits past a sign of saving", cc("press", "Save with a sign", "button"), 0, '"sign saved"');
  step("a press waits for an answer that comes late with no sign", cc("press", "Save in silence", "button"), 0, '"silence saved"');
  step("a press waits past a spinner", cc("press", "Save with a spinner", "button"), 0, '"spinner saved"');
  step("a press that does nothing says so", cc("press", "Does nothing", "button"), 0, "no change in the page yet");
  step("a press waits for a page that loads slowly", cc("press", "Slow page", "link"), 0, 'heading "Lab two"');
  step("run --check validates a steps file", cc("run", steps, "--var", `site=${URL_}`, "--check"), 0, "5 steps, checked");
  step("run runs the lab steps file in order", cc("run", steps, "--var", `site=${URL_}`), 0, "lab: 5 steps done");
  const bad = path.join(home, "bad.json");
  writeFileSync(bad, JSON.stringify({ format: 1, name: "bad", steps: [{ id: "look", do: ["read"] }, { id: "missing", do: ["assert", "no such text anywhere"] }, { id: "never", do: ["press", "Sync view", "button"] }] }));
  step("run stops at the first failed check, exit 6, and names it", cc("run", bad), 6, 'stopped at step "missing" (exit 6)');
  }
  if (does("sessions")) {
  const id = cc("windows").out.split(" ")[0];
  step("session a keeps the window", cc("use", id, "--session", "a"), 0, "kept window");
  step("session b is refused it", cc("use", id, "--session", "b"), 1, "kept by session a");
  step("session a lets go", cc("release", "--session", "a"), 0, "released");
  step("browsers lists the tool's own browser", cc("browsers"), 0, 'own "e2e": running');
  // a session's own tab stays on show until it is closed (operator 2026-12-08: "it can stay on that tab, just when it is done it can close it down")
  const shownFirst = tabs().active, kept = cc("tab", id, `${URL_}two.html`, "--session", "t"), mine = /kept tab (\d+)/.exec(kept.out)?.[1];
  step("session t keeps a tab of its own and loads the page there", kept, 0, 'heading "Lab two"');
  assert.equal(tabs().active, mine, "the new tab stays on show after `tab`"); console.log("ok  the new tab stays on show");
  step("a command works in the session's tab", cc("find", "Lab two", "--session", "t"), 0, 'heading "Lab two"');
  assert.equal(tabs().active, mine, "the tab stays on show after a command"); console.log("ok  the tab stays on show after a command");
  tabs(tabs().tabs.indexOf(shownFirst) + 1);   // the owner looks at the first tab again
  step("the next command puts the session's tab back on show", cc("find", "Lab two", "--session", "t"), 0, 'heading "Lab two"');
  assert.equal(tabs().active, mine);
  assert.equal(JSON.parse(readFileSync(path.join(home, ".local", "chrome-control.browser-e2e.t.json"), "utf8")).home, shownFirst, "the tab it covered is the one to come back");
  step("wait polls in the session's tab", cc("wait", "Lab two", "4", "--session", "t"), 0, 'heading "Lab two"');
  assert.equal(tabs().active, mine, "the tab stays on show while wait polls"); console.log("ok  the tab stays on show while wait polls");
  step("close-tab closes the session's tab and shows the earlier one", cc("close-tab", "--session", "t"), 0, "again");
  assert.equal(tabs().active, shownFirst); assert.ok(!tabs().tabs.includes(mine), "the session's tab is gone"); console.log("ok  the window shows the tab it showed before the session");
  }
  if (does("places")) {
  const HOST = `http://localhost:${PORT}/`, sso = ["signin", "localhost", "--with", "lab", "--account", "ann@lab.example"], shot = path.join(home, "shot.png");
  step("open a feed", cc("open", `${HOST}feed.html`), 0, 'heading "Post 1"');
  step("scroll brings new lines", cc("scroll"), 0, 'heading "Post 9"');
  step("collect goes to the end of the feed", cc("collect", "30", "--out", path.join(home, "feed.txt")), 0, "the end of the list");
  const feed = readFileSync(path.join(home, "feed.txt"), "utf8").match(/^heading "Post \d+"$/gm); assert.equal(feed.length, 40); assert.equal(new Set(feed).size, 40); console.log("ok  collect has each of the 40 posts once");
  step("shot writes a picture", cc("shot", shot), 0, "is not masked"); assert.equal(readFileSync(shot).subarray(1, 4).toString(), "PNG");
  step("open a page that writes an address bar into its texts", cc("open", `${HOST}hostile.html`), 0, 'button "After the texts"');
  step("such a page is still held to its own host", inPlaces("x.com", () => cc("read")), 2, "localhost is not one of the places");
  step("a button that is only a text is not there", cc("press", "Forged", "button"), 1, "no single element");
  step("the page behind the texts still works", cc("press", "After the texts", "button"), 0, "the real button");
  step("a sign-in needs an approval", cc(...sso), 2, "not approved");
  grant(home, signinKey("localhost", "lab", "ann@lab.example"));   // what `approve` writes when a person types yes
  step("open the lab's sign-in page", cc("open", `${HOST}signin.html`), 0, 'button "Continue with Lab ID"');
  step("signin picks the one exact account", cc(...sso), 0, "signed in to localhost with Lab ID as ann@lab.example");
  step("the site knows the account", cc("read"), 0, '"Signed in as ann@lab.example"');
  step("open it with a small window for the provider", cc("open", `${HOST}signin.html?popup=1`), 0, 'button "Sign in with Lab ID"');
  step("signin works through the small window", cc(...sso), 0, "signed in to localhost");
  step("the window is still found when the small one has closed", cc("read"), 0, '"Signed in as ann@lab.example"');
  grant(home, signinKey("localhost.example", "lab", "ann@lab.example"));
  step("a page at another host is refused", cc("signin", "localhost.example", "--with", "lab", "--account", "ann@lab.example"), 1, "not localhost.example");
  for (const [ask, what] of [["consent", "a permission to give"], ["password", "a password"]]) {
    step(`open it for ${what}`, cc("open", `${HOST}signin.html?ask=${ask}`), 0);
    step(`signin stops at ${what}`, cc(...sso), 2, `asks for ${what}`);
  }
  step("with a password page on show, nothing else is opened", cc("open", `${HOST}feed.html`), 2, "your password");
  }
  if (does("files")) {
  const own = new URL("../", import.meta.url).pathname, out = path.join(home, "out/"), a = path.join(home, "first file.txt"), b = path.join(home, "b.txt"); writeFileSync(a, "hello one"); writeFileSync(b, "second");
  const board = () => execFileSync("osascript", ["-l", "JavaScript", "-e", 'ObjC.import("AppKit"); const p = $.NSPasteboard.generalPasteboard.pasteboardItems, o = []; for (let i = 0; i < (p.isNil() ? 0 : p.count); i++) { const x = p.objectAtIndex(i), t = ObjC.deepUnwrap(x.types); o.push(t.map((k) => k + ":" + x.dataForType(k).length)); } JSON.stringify(o)'], { encoding: "utf8" }), had = board();   // kinds and lengths only
  step("open the page for files", cc("open", `${URL_}files.html`), 0, 'button "Add media"');
  step("a text box takes two files", cc("attach", "What is happening?", a, b), 0, '"the box got first file.txt 9, b.txt 6, trusted true"');
  step("a field that takes no file says so", cc("attach", "Takes no files", b), 1, "may not take files");
  assert.equal(board(), had); console.log("ok  the clipboard is as it was");
  step("a button's file dialog gives one file", cc("attach", "Add media", `${own}package.json`), 0, '"the dialog got package.json ');
  step("and two files", cc("attach", "Add several", `${own}README.md`, `${own}SECURITY.md`), 0, "SECURITY.md ");
  step("a page for one file does not get two", cc("attach", "Add media", `${own}README.md`, `${own}SECURITY.md`), 1, "one file at a time");
  step("a kind that the page does not take", cc("attach", "Add picture", `${own}package.json`), 1, "the dialog was cancelled");
  step("no dialog is left behind", cc("attach", "--cancel"), 0, "no file dialog is open");
  step("an open dialog prints no file name", cc("press", "Add media", "button"), 0, "a file dialog is open");
  step("it is closed again", cc("attach", "--cancel"), 0, "the file dialog was cancelled");
  step("download into a folder", cc("download", "Get the report", out, "link"), 0, "(32 bytes, from 127.0.0.1)");
  step("a slow one, under a name", cc("download", "Get the slow report", `${out}slow-renamed.csv`, "link"), 0, "(32 bytes");
  step("one that the page made itself", cc("download", "Get a made file", out, "link"), 0, "made.txt (9 bytes");
  step("never over another file", cc("download", "Get the report", `${out}report.csv`, "link"), 1, "there already");
  step("keys still work after downloads", cc("type", "Takes no files", "typed"), 0, '= "typed"');
  step("a whole job: take a report, write, attach it, post, check", cc("run", new URL("./steps/post.json", import.meta.url).pathname, "--var", `site=${URL_}`, "--var", `folder=${home}/job/`, "--var", "text=Clicks of the week"), 0, 'posted "Clicks of the week" with 1 files');
  }
  step("doctor", cc("doctor"), 0, "keys: `type`, `key` and a background `open` work");
  console.log(`the browser came forward in: ${forward.map((f) => `${f.name} (${f.ms} ms)`).join("; ") || "no step"}`);
  assert.ok(!front().startsWith(`${pid} `), "the browser is in front at the end");
  assert.deepEqual(forward.filter((f) => f.ms > MOMENT && f.name !== "launch stays behind the front app"), [], "a step kept the browser in front");
  step("stop ends the tool's own driver", cc("stop"), 0, "own cua-driver stopped");
  step("quit ends the tool's own browser", cc("quit", "e2e"), 0, "asked to quit");
  up = false;
  const version = (f) => { try { return execFileSync(f[0], f.slice(1), { encoding: "utf8" }).trim(); } catch { return null; } };
  const day = new Date().toISOString().slice(0, 10), receipt = new URL(`../docs/research/e2e-${day}-${app}${part === "all" ? "" : `-${part}`}.json`, import.meta.url).pathname;
  writeFileSync(receipt, `${JSON.stringify({ date: day, app, browser: `${APPS[app].process} ${version(["defaults", "read", `${APPS[app].path}/Contents/Info.plist`, "CFBundleShortVersionString"])}`, driver: version(["cua-driver", "--version"]), tool: `chrome-control ${VERSION}`, forward, commit: version(["git", "-C", new URL("..", import.meta.url).pathname, "rev-parse", "--short", "HEAD"]), passed }, null, 1)}\n`);
  console.log(`receipt: ${receipt}`);
} finally {
  if (up) cc("quit", "e2e");
  cc("stop");
  server.kill(); watcher.kill();
  sleep(2);
  rmSync(home, { recursive: true, force: true });
}

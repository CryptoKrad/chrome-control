// lab/e2e.mjs — the tool end to end, in a browser of its own on a temp profile, behind whatever app is in front.
// Needs macOS, the browser, cua-driver with its permissions and python3. Run: node lab/e2e.mjs [--app chrome|brave]
// It serves lab/site on 127.0.0.1:8799 (CHROME_CONTROL_E2E_PORT names another), starts the browser with `launch`, runs every acting command and the lab steps
// file against the lab pages, keeps a session's tab, checks that the front app never changed, quits the browser with `quit`, deletes the
// profile, and writes the receipt docs/research/e2e-<date>-<app>.json. Passing it is what lets a row of the browser
// table carry its `measured` date. It never touches your own browser or its windows.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { APPS, VERSION } from "../chrome-control.mjs";

const at = process.argv.indexOf("--app"), app = at >= 0 ? process.argv[at + 1] : "chrome";
if (!APPS[app]) throw new Error(`--app is one of: ${Object.keys(APPS).join(", ")}`);
const tool = new URL("../chrome-control.mjs", import.meta.url).pathname, site = new URL("./site/", import.meta.url).pathname, steps = new URL("./steps/lab.json", import.meta.url).pathname;
const PORT = process.env.CHROME_CONTROL_E2E_PORT || "8799", home = mkdtempSync(path.join(tmpdir(), "chrome-control-e2e-")), URL_ = `http://127.0.0.1:${PORT}/`;
const env = { ...process.env, CHROME_CONTROL_HOME: home, CHROME_CONTROL_BROWSER: "e2e", CHROME_CONTROL_APP: app, CHROME_CONTROL_UNMEASURED: "1" };   // this run is what measures a browser
const cc = (...args) => { try { return { code: 0, out: execFileSync("node", [tool, ...args], { cwd: home, env, encoding: "utf8" }) }; } catch (e) { return { code: e.status, out: String(e.stdout) }; } };
const front = () => execFileSync("lsappinfo", ["info", "-only", "pid,name", execFileSync("lsappinfo", ["front"], { encoding: "utf8" }).trim()], { encoding: "utf8" }).replace(/"\w+"=/g, "").replace(/\s+/g, " ").trim();
const sleep = (s) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const passed = [];
const step = (name, r, code, text) => { assert.equal(r.code, code, `${name}: exit ${r.code}\n${r.out}`); if (text) assert.ok(r.out.includes(text), `${name}: no ${text} in\n${r.out}`); passed.push(name); console.log(`ok  ${name}`); };

const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1"], { cwd: site, stdio: "ignore" });
// the browser's tabs by Apple Events: its first window's active tab and its tab ids in order, and a tab put on show by its place
const TABS = `ObjC.import("ScriptingBridge"); function run([pid, show]) { const w = $.SBApplication.applicationWithProcessIdentifier(Number(pid)).valueForKey("windows").objectAtIndex(0);
  if (show) w.setValueForKey($(Number(show)), "activeTabIndex");
  return JSON.stringify({ active: String(ObjC.unwrap(w.valueForKey("activeTab").valueForKey("id"))), tabs: ObjC.deepUnwrap(w.valueForKey("tabs").arrayByApplyingSelector("id")).map(String) }); }`;
const tabs = (show = "") => JSON.parse(execFileSync("osascript", ["-l", "JavaScript", "-e", TABS, String(pid), String(show)], { encoding: "utf8" }));
const before = front();
let up = false, pid = 0;   // the browser's process, for the tab checks by Apple Events
try {
  sleep(1);
  const started = cc("launch", "e2e", URL_);
  up = started.code === 0; pid = Number(/pid (\d+)/.exec(started.out)?.[1]);
  step("launch stays behind the front app", started, 0, "started in the background");
  sleep(4);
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
  step("run --check validates a steps file", cc("run", steps, "--var", `site=${URL_}`, "--check"), 0, "5 steps, checked");
  step("run runs the lab steps file in order", cc("run", steps, "--var", `site=${URL_}`), 0, "lab: 5 steps done");
  const bad = path.join(home, "bad.json");
  writeFileSync(bad, JSON.stringify({ format: 1, name: "bad", steps: [{ id: "look", do: ["read"] }, { id: "missing", do: ["assert", "no such text anywhere"] }, { id: "never", do: ["press", "Sync view", "button"] }] }));
  step("run stops at the first failed check, exit 6, and names it", cc("run", bad), 6, 'stopped at step "missing" (exit 6)');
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
  step("doctor", cc("doctor"), 0, "keys: `type`, `key` and a background `open` work");
  assert.equal(front(), before, "the front app changed during the run (if you switched apps yourself, run it again)");
  console.log(`ok  the front app stayed ${before}`);
  step("quit ends the tool's own browser", cc("quit", "e2e"), 0, "asked to quit");
  up = false;
  const version = (f) => { try { return execFileSync(f[0], f.slice(1), { encoding: "utf8" }).trim(); } catch { return null; } };
  const day = new Date().toISOString().slice(0, 10), receipt = new URL(`../docs/research/e2e-${day}-${app}.json`, import.meta.url).pathname;
  writeFileSync(receipt, `${JSON.stringify({ date: day, app, browser: `${APPS[app].process} ${version(["defaults", "read", `${APPS[app].path}/Contents/Info.plist`, "CFBundleShortVersionString"])}`, driver: version(["cua-driver", "--version"]), tool: `chrome-control ${VERSION}`, commit: version(["git", "-C", new URL("..", import.meta.url).pathname, "rev-parse", "--short", "HEAD"]), passed }, null, 1)}\n`);
  console.log(`receipt: ${receipt}`);
} finally {
  if (up) cc("quit", "e2e");
  server.kill();
  sleep(2);
  rmSync(home, { recursive: true, force: true });
}

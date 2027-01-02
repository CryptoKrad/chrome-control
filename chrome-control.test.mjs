// chrome-control: it finds the profile's own Chrome window, presses an element only by a label that is on the page
// once, never fills a secret field, stops at a password or passkey prompt, writes a key into .env only when exactly one
// text on the page is that key, refuses to act on a tree Chrome has not updated, opens a page only in a new tab of the
// kept window and never puts an app back in front. It prints a page as short lines and an action as what it changed,
// refuses a window Chrome treats as hidden, and keeps one window or one tab for one session; a session's tab stays on
// show until it is closed.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { machine, lab1, B, CHROME } from "./machine.mjs";
import { stripOf, eventWindowOf, sameTab, holdsPage, tabClaims, windowOf, keptWindow, elementOf, withoutColumns, onlyMatch, withEnv, tabOf, OWNER_STEP, ownChrome, pageOf, sameTitle, rowOf, ofProfile, profileOf, shownName, ownerStepOf, staleOf, stillStale, suggestionOf, searchBoxOf, profilesOf, oneLine, compact, changed, covered, claim, lock, FLAG, USAGE,
  FRONT_GUARD, listedIn, staleRef, movedOf, driverOf, pageLines, secretOf, SECRET_FIELD, labelled, treeOf, elementsOf, cutOf, answerOf, refusalOf, doneOf, APPS, userDataDirOf, mainOf, ownBrowserOf, browserList,
  claimsOf, homeOf, envOf, planOf, runSteps, StepRefusal, argsOf, VERSION, EXIT, unmeasured, around, findTab, homeTabOf, windowsLike } from "./chrome-control.mjs";

const src = readFileSync(new URL("./chrome-control.mjs", import.meta.url), "utf8");
const tree = [
  '- [0] AXWindow "API access - Google Chrome - Sam (Work)"',
  '  - [24] AXWebArea "Home - Example Console"',
  '    - [39] AXButton "Generate API Key" (Generate API Key) [actions=[press]]',
  '    - [40] AXStaticText = "0123456789abcdef0123456789abcdef"',
  '    - [41] AXLink "Learn more" (Learn more)',
  '    - [42] AXLink "Learn more" (Learn more)',
].join("\n");

test("the profile's window is the one whose title ends with the name Chrome shows for it; two or none is no window", () => {
  const ws = [{ window_id: 1, title: "Mail - Google Chrome - Alex" }, { window_id: 2, title: "Console - Google Chrome - Sam (Work)" }];
  assert.equal(windowOf(ws, "Sam (Work)").window_id, 2);
  assert.equal(windowOf([...ws, { window_id: 3, title: "X - Google Chrome - Sam (Work)" }], "Sam (Work)"), null);   // two: no guess
  assert.equal(windowOf(ws, "Home"), null);
  // a profile with no one signed in is named alone; with one profile, Chrome may name no one
  assert.equal(ofProfile("Mail - Google Chrome - Work", "Work"), true);
  assert.equal(ofProfile("Mail - Google Chrome - Sam (Work)", "Sam (Work)"), true);
  assert.equal(ofProfile("Mail - Google Chrome - Sam (Home)", "Sam (Work)"), false);
  // two profiles named "Work" (measured 2026-12-07): one shows "Sam (Work)", the other, whose given name is "Work", shows "Work"
  assert.equal(ofProfile("Mail - Google Chrome - Sam (Work)", "Work"), false);
  assert.equal(ofProfile("Mail - Google Chrome - Work", "Sam (Work)"), false);
  assert.equal(ofProfile("Mail - Google Chrome - Network", "Work"), false);   // a name that only ends like it
  assert.equal(ofProfile("Mail - Google Chrome", "Work"), false);
  assert.equal(ofProfile("Mail - Google Chrome", "Work", true), true);
  assert.equal(windowOf([{ window_id: 5, title: "Mail - Google Chrome" }], "Person 1", true).window_id, 5);
});

test("the profile is the folder named, or the only one Chrome has; several and none named is no profile", () => {
  const cache = { Default: { name: "Person 1" }, "Profile 1": { name: "Work" } };
  assert.deepEqual(profileOf(cache, "Profile 1"), { dir: "Profile 1", name: "Work", shown: "Work", only: false, twins: [] });
  assert.equal(profileOf(cache, ""), null);
  assert.equal(profileOf(cache, "Profile 9"), null);
  assert.deepEqual(profileOf({ Default: { name: "Person 1" } }, undefined), { dir: "Default", name: "Person 1", shown: "Person 1", only: true, twins: [] });
  assert.equal(profileOf(undefined, "Default"), null);
});

test("the name a profile shows in window titles follows Chrome's rule, and profiles that show the same name are told", () => {
  // measured 2026-12-07 (names changed): two profiles named "Work"; the given name of one is "Sam", of the other "Work"
  const cache = { "Profile 1": { name: "Work", gaia_given_name: "Sam", gaia_name: "Sam Lee", is_using_default_name: false },
    "Profile 16": { name: "Work", gaia_given_name: "Work", gaia_name: "Work Lee", is_using_default_name: false } };
  assert.equal(shownName(cache, "Profile 1"), "Sam (Work)");
  assert.equal(shownName(cache, "Profile 16"), "Work");
  assert.deepEqual(profileOf(cache, "Profile 1").twins, []);
  assert.equal(shownName({ a: { name: "Work", gaia_name: "Sam Lee" } }, "a"), "Sam Lee (Work)");   // no given name: the full name
  assert.equal(shownName({ a: { name: "work", gaia_given_name: "Work" } }, "a"), "Work");   // the same name in another case shows once
  assert.equal(shownName({ a: { name: "Work" } }, "a"), "Work");   // no one signed in
  // a name Chrome gave ("Person 1") shows only the given name, unless another profile shows that given name alone or also has a given name
  const two = { a: { name: "Person 1", gaia_given_name: "Sam", is_using_default_name: true }, b: { name: "Person 2", gaia_given_name: "Sam", is_using_default_name: true } };
  assert.equal(shownName({ a: two.a }, "a"), "Sam");
  assert.equal(shownName(two, "a"), "Sam (Person 1)");
  assert.equal(shownName({ ...two, b: { name: "Sam", gaia_given_name: "Sam", is_using_default_name: false } }, "a"), "Sam (Person 1)");
  assert.equal(shownName({ ...two, b: { name: "Home", gaia_given_name: "Sam", is_using_default_name: false } }, "a"), "Sam");
  assert.equal(shownName(cache, "Profile 9"), null);
  // two profiles that show the same name: their windows cannot be told apart, so the tool refuses and does not guess
  assert.deepEqual(profileOf({ a: { name: "Work" }, b: { name: "Work" }, c: { name: "Home" } }, "a").twins, ["b"]);
  assert.match(src, /if \(p\.twins\.length\) throw new CantRun\(/);
  assert.match(src, /\)\)\.filter\(\(w\) => ofProfile\(w\.title, shown, only\)\);/);
});

test("a sign-in phrase on the page or in a dialog is the owner's step; the same words in Chrome's menus are not", () => {
  // measured 2026-12-07: a tab titled "Verify it’s you" somewhere in Chrome, listed in the History and Window menus
  const menus = ['- [0] AXApplication "Google Chrome"', "  - [1] AXMenuBar", '    - [2] AXMenuBarItem "History"', "      - [3] AXMenu",
    '        - [4] AXMenuItem "Verify it’s you"', '    - [5] AXMenuBarItem "Window"', "      - [6] AXMenu", '        - [7] AXMenuItem "Verify it’s you"'].join("\n");
  const page = ['- [10] AXWindow "Tailscale - Google Chrome - Sam (Work)"', '  - [11] AXWebArea "Tailscale"', '    - [12] AXStaticText = "Log in"'].join("\n");
  assert.equal(ownerStepOf(`${menus}\n${page}`), null);
  assert.equal(ownerStepOf(`${menus}\n${page}\n    - [13] AXStaticText = "Verify it’s you"`), "Verify it’s you");   // on the page
  assert.equal(ownerStepOf(`${page}\n  - [14] AXSheet\n    - [15] AXStaticText = "Use Touch ID to sign in"`), "Touch ID");   // a dialog
  assert.equal(ownerStepOf('- [1] AXWebArea "Sign in"\n  - [2] AXStaticText = "Enter your password"'), "Enter your password");
  assert.equal(ownerStepOf(""), null);
  assert.match(src, /if \(ownerStepOf\(s\.tree_markdown\)\) \{ console\.log\(ownerStep\); process\.exit\(2\); \}/);   // every read stops there
});

test("the kept window is used while it is open and the profile's; otherwise the one-window rule", () => {
  const ws = [{ window_id: 431, title: "Mail - Google Chrome - Sam (Work)" }, { window_id: 977, title: "Docs - Google Chrome - Sam (Work)" }];
  assert.equal(keptWindow(ws, { window_id: 431 }, "Sam (Work)").window_id, 431);
  assert.equal(keptWindow(ws, { window_id: 9 }, "Sam (Work)"), null);   // closed since, and two are open: no guess
  assert.equal(keptWindow(ws.slice(1), { window_id: 9 }, "Sam (Work)").window_id, 977);
  assert.equal(keptWindow([{ window_id: 431, title: "Mail - Google Chrome - Alex" }], { window_id: 431 }, "Sam (Work)"), null);   // another profile now
  assert.equal(keptWindow([{ window_id: 431, title: "Mail - Google Chrome - Work" }], { window_id: 431 }, "Sam (Work)"), null);   // a profile of the same name
});

test("an element is pressed only by a label that is on the page once, and a press can name the role", () => {
  assert.equal(elementOf(tree, "Generate API Key"), 39);
  assert.equal(elementOf(tree, "Learn more"), null);
  assert.equal(elementOf(tree, "Delete"), null);
  // the window's tree also holds Chrome's menu bar: two "New Tab" menu items beside the tab strip's button
  const menus = ['  - [266] AXButton "New Tab" (New Tab) [actions=[press,showmenu]]', '      - [364] AXMenuItem "New Tab" [id=commandDispatch: actions=[cancel,press,pick]]', '          - [424] AXMenuItem "New Tab" [id=openHistoryMenuItem: actions=[cancel,press,pick]]'].join("\n");
  assert.equal(elementOf(menus, "New Tab", "AXButton"), 266);
  assert.equal(elementOf(menus, "New Tab"), null);
  // a scope picker that shows only its value (Cloudflare's token policy, 2026-11-14): named by role and value, or by value alone when one of the lines can be pressed
  const scope = ['    - [101] AXComboBox = "Entire Account" [actions=[press]]', '      - [102] AXStaticText = "Entire Account" [actions=[showmenu]]'].join("\n");
  assert.equal(elementOf(scope, "Entire Account", "AXComboBox"), 101);
  assert.equal(elementOf(scope, "Entire Account"), 101);   // of two lines, only one can be pressed
  const domains = ['      - [107] AXStaticText = "example.ca" [actions=[press,showmenu,scrolltovisible]]', '        - [108] AXStaticText = "example.ca" [actions=[showmenu,scrolltovisible]]'].join("\n");
  assert.equal(elementOf(domains, "example.ca", "AXStaticText"), 107);
  assert.equal(elementOf(menus.replace("AXButton", "AXMenuItem"), "New Tab"), null);   // three that can be pressed: none
  assert.equal(elementOf(menus, "New Tab", "button"), 266);   // the role as `read` prints it
  // a settings table (WordPress theme options, 2026-11-16): the cell's field again under the AXColumn copy is not a second field
  const table = ['    - [480] AXTable [actions=[showmenu]]', '      - [481] AXRow [actions=[showmenu]]', '        - [484] AXCell [actions=[showmenu]]',
    '          - [485] AXTextArea "Header Scripts" [actions=[press,showmenu]]', '      - [507] AXColumn [actions=[showmenu]]', '        - [508] AXCell [actions=[showmenu]]',
    '          - [509] AXTextArea "Header Scripts" [actions=[press,showmenu]]', '    - [523] AXButton "Save Changes" [actions=[press]]'].join("\n");
  assert.equal(elementOf(table, "Header Scripts", "textarea"), 485);
  assert.equal(elementOf(table, "Save Changes"), 523);   // a line after the column is kept
  assert.equal(withoutColumns(table).length, 5);
  assert.equal(elementOf(menus, "New Tab", "axbutton"), 266);
  assert.equal(elementOf(tree, "Generate API\u2026"), 39);   // a label `read` cut at 160 characters
  assert.equal(elementOf(menus, "New\u2026"), null);   // an opening on three lines: none
  assert.match(src, /const label = cmd === "key" \? b : a, role = \(cmd === "press" \? b : c\) \?\? ""/);
  assert.match(src, /const idx = label \? elementOf\(scope, label, role\) : null/);
});

test("a key goes to .env only when exactly one text is the key, and the other lines stay", () => {
  assert.equal(onlyMatch(tree, "[0-9a-f]{32}"), "0123456789abcdef0123456789abcdef");
  assert.equal(onlyMatch(tree + '\n- [50] AXStaticText = "ffffffffffffffffffffffffffffffff"', "[0-9a-f]{32}"), null);
  assert.equal(withEnv("A=1\nEXAMPLE_API_KEY=old\n", "EXAMPLE_API_KEY", "new"), "A=1\nEXAMPLE_API_KEY=new\n");
  assert.equal(withEnv("", "PW", "abcd efgh"), "PW='abcd efgh'\n");   // spaced values stay one shell word
});

test("a tab is closed only by a title on one tab, and only once it is the active tab", () => {
  // the tab strip as Chrome gives it (labels carry the memory note inside the quotes)
  const strip = [
    '    - [720] AXRadioButton "URL Inspection - Memory usage - 268 MB" (URL Inspection - Memory usage - 268 MB)',
    '    - [728] AXRadioButton "Account - Inactive tab - 51.6 MB freed up" (Account - Inactive tab - 51.6 MB freed up)',
    '    - [736] AXRadioButton "Overview - Memory usage - 206 MB" (Overview - Memory usage - 206 MB)',
    '    - [737] AXRadioButton "Overview of reports - Memory usage - 40 MB" (Overview of reports - Memory usage - 40 MB)',
    '    - [739] AXRadioButton "Notes - Inactive tab - 161 MB freed up" (Notes - Inactive tab)',
    '    - [740] AXRadioButton "Notes - Inactive tab - 133 MB freed up" (Notes - Inactive tab)',
  ].join("\n");
  assert.equal(tabOf(strip, "URL Inspection"), 720);
  assert.equal(tabOf(strip, "Account"), 728);
  assert.equal(tabOf(strip, "Overview"), 736);   // not "Overview of reports"
  assert.equal(tabOf(strip, "Notes"), null);   // two tabs of one title: neither is closed
  assert.equal(tabOf(strip, "Mail"), null);
  assert.match(src, /if \(!forms\(a\)\.includes\(titleOf\(s\)\)\) refuse\(/);
  assert.equal(tabOf('  - [9] AXWebArea "P"\n    - [10] AXRadioButton "Mail" [actions=[press]]', "Mail"), null, "a radio button of the page is no tab");
});

test("a password or passkey prompt is the user's step, and a secret field is never filled", () => {
  assert.match("Complete sign-in using your passkey", OWNER_STEP);
  assert.match("Enter your password", OWNER_STEP);
  assert.doesNotMatch("Choose an account", OWNER_STEP);
  assert.match("Enter the verification code", OWNER_STEP); assert.match("Enter your 6-digit code", OWNER_STEP); assert.doesNotMatch("Enter your code", OWNER_STEP, "a voucher is not a sign-in");
  assert.doesNotMatch(src, /Cookies|Login Data|cpSync|copyFile/);   // nothing is copied from a profile
  // the only Chrome the tool starts is its own, on an empty folder of its own, in the background
  assert.equal(src.match(/--user-data-dir=/g).length, 2);   // the one the tool starts with, and the one it parses
  assert.match(src, /const dir = path\.join\(BROWSERS, a\);/);
  assert.match(src, /additional_arguments: \[`--user-data-dir=\$\{dir\}`, "--no-first-run", "--no-default-browser-check", FLAG,/);
  assert.match(src, /const mine = ownBrowserOf\(procs, path\.join\(BROWSERS, browser\)\);/);
});

test("open reaches only your own Chrome by pid, as a new tab of the kept window; nothing is put back", () => {
  // measured: a launch raised Chrome, a menu item is delivered in the foreground, and JavaScript for Automation's
  // Application(<pid>) reached the default Chrome, not the pid it was given
  assert.doesNotMatch(src.replace(/export const FRONT_GUARD = `[^`]*`;/, ""), /"-na"|--new-window|bring_to_front|activate|invoke_menu|"-a", "Google Chrome"|application id|\bApplication\(/);
  assert.equal(src.match(/"launch_app"/g).length, 1);   // only `launch`, a new instance on the tool's own folder: your own Chrome is never launched into
  assert.match(src, /cua\("launch_app", \{ bundle_id: APP\.bundle, creates_new_application_instance: true,/);
  // the address goes into a new tab's bar, and the bar's own suggestion for it is pressed in the suggestions' window: no
  // key is sent. The list as the lab gave it, 2026-11-14:
  const list = ['- [0] AXWindow [actions=[raise]]', '  - [1] AXWebArea "Omnibox Popup" [actions=[showmenu,scrolltovisible]]', '    - [2] AXList [actions=[showmenu,scrolltovisible]]',
    '      - [3] AXStaticText = "http://127.0.0.1:8765/index.html, 1 of 2" [actions=[press,showmenu,scrolltovisible]]',
    '      - [4] AXStaticText = "http://127.0.0.1:8765/index.html search, 2 of 2" [actions=[press,showmenu,scrolltovisible]]'].join("\n");
  assert.equal(suggestionOf(list, "http://127.0.0.1:8765/index.html"), 3);
  assert.equal(suggestionOf(list, "http://127.0.0.1:8765/"), null);   // another address is never pressed
  assert.equal(suggestionOf(list.replace(/^.*1 of 2.*\n/m, ""), "http://127.0.0.1:8765/index.html"), null);   // the search row alone is not the address
  assert.equal(suggestionOf('      - [3] AXStaticText = "https://example.com, 1 of 2" [actions=[press,showmenu]]', "https://example.com/"), 3);   // a bare origin is listed without its slash
  assert.equal(suggestionOf(`${list}\n${list}`, "http://127.0.0.1:8765/index.html"), null);   // offered twice: none
  assert.equal(suggestionOf(list.replace(/press,/g, ""), "http://127.0.0.1:8765/index.html"), null);
  assert.match(src, /const row = listedIn\(list\.tree_markdown, url\);/);
  assert.match(src, /if \(rows\.length === 1\) go = \(\) => \{ const now = offered\(\); return begin\("click", \{ \.\.\.\(now\.length === 1 \? now : rows\)\[0\], action: "press" \}\); \};\n\s+else if \(/);
  assert.match(src, /if \(bar === null \|\| \(!own && titleOf\(s\) !== "New Tab"\)\) \{[^\n]*return 1/);
  assert.match(src, /const id = own\?\.win \?\? known\?\.id \?\? appleEvent\("id", t\.pid, "New Tab"\), r = own \? appleEvent\("goTab", t\.pid, id, own\.tab, url\) : \/\^\\d\+\$\/\.test\(id\) \? appleEvent\("go", t\.pid, id, url\) : id;/);   // by ids when known, so several windows titled New Tab do not stop it
  assert.match(src, /applicationWithProcessIdentifier\(Number\(pid\)\)/);
  assert.match(src, /if \(hits\.length !== 1\) return/);
  assert.match(src, /if \(!String\(ObjC\.unwrap\(tab\.valueForKey\("URL"\)\)\)\.startsWith\("chrome:\/\/newtab"\)\) return/);   // only a new tab is navigated
  assert.match(src, /elementOf\(outsideOf\(s\.tree_markdown\), "New Tab", "AXButton"\)/);
  assert.match(src, /process\.on\("exit", \(\) => \{ const now = front\(\); if \(now !== before\)/);
  assert.equal(pageOf("Overview - Google Chrome - Sam (Work)"), "Overview");
  assert.equal(pageOf("A - Google Chrome - B - Google Chrome - Sam (Work)"), "A - Google Chrome - B");
  assert.equal(pageOf("Overview - Google Chrome"), "Overview");   // one profile: no one named
});

test("a press can be held to the one table row that holds a text (a table is also exposed by column)", () => {
  const table = [
    '    - [94] AXTable [actions=[showmenu]]',
    '      - [95] AXRow [actions=[showmenu]]',
    '          - [98] AXLink "old-token" (old-token) [actions=[press,showmenu]]',
    '          - [110] AXPopUpButton "Token actions" (Token actions) [actions=[press,showmenu]]',
    '      - [127] AXRow [actions=[showmenu]]',
    '          - [130] AXLink "new-token" (new-token) [actions=[press,showmenu]]',
    '          - [150] AXPopUpButton "Token actions" (Token actions) [actions=[press,showmenu]]',
    '      - [199] AXColumn [actions=[showmenu]]',
    '          - [206] AXLink "new-token" (new-token) [actions=[press,showmenu]]',
    '          - [300] AXPopUpButton "Token actions" (Token actions) [actions=[press,showmenu]]',
  ].join("\n");
  assert.equal(elementOf(table, "Token actions", "AXPopUpButton"), null);
  assert.equal(elementOf(rowOf(table, "new-token"), "Token actions", "AXPopUpButton"), 150);
  assert.equal(elementOf(rowOf(table, "old-token"), "Token actions", "AXPopUpButton"), 110);
  assert.equal(rowOf(table, "missing"), null);
  assert.equal(rowOf(table + '\n      - [400] AXRow [actions=[showmenu]]\n          - [401] AXLink "new-token"', "new-token"), null);   // two rows: none
});

test("Chrome's elided window name matches the full title only by its opening, its ending and its pieces in order", () => {
  const full = "Tokens | sam.k@example.com's Account | Example";
  assert.equal(sameTitle("Tokens | sam.k\u2026mple.com's Account | Example", full), true);
  assert.equal(sameTitle(full, full), true);
  assert.equal(sameTitle("Tokens | sam.k\u2026mple.com's Account | Other", full), false);
  assert.equal(sameTitle("Keys | sam.k\u2026mple.com's Account | Example", full), false);
  assert.equal(sameTitle("Tokens | sam.k\u2026Account\u2026Example", full), true);
  assert.equal(sameTitle("Tokens | sam.k\u2026Example\u2026Account | Example", full), false);   // pieces out of order
  assert.equal(sameTitle("Tokens | sam.k\u2026Billing\u2026Example", full), false);   // a piece the title does not hold
  assert.equal(sameTitle("Tokens | sam.k@example", full), false);   // no ellipsis: equal or nothing
  assert.match(src, /sameTitle\(String\(ObjC\.unwrap\(w\.valueForKey\("name"\)\)\), key\)/);
});

test("your Chrome is the one without its own --user-data-dir (an automation Chrome has one)", () => {
  const own = { pid: 4242, args: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" };
  const bot = { pid: 4242, args: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --user-data-dir=/tmp/agent-profile --remote-debugging-port=0" };
  assert.equal(ownChrome([own, bot]), 4242);
  assert.equal(ownChrome([bot, own]), 4242);
  assert.equal(ownChrome([bot]), null);
  assert.equal(ownChrome([own, { ...own, pid: 9 }]), null);
});

test("a tree Chrome has not updated is told by the tab's title, and no press, fill, click or key is read off it", () => {
  // a window covered by an editor, as read: the tab had moved on to the inspection, its tree had not
  const stale = ['- [0] AXWindow "URL Inspection - Google Chrome - Sam (Work)" [actions=[raise]]', '  - [24] AXWebArea "Performance on Search generative AI features" [actions=[showmenu,scrolltovisible]]'].join("\n");
  assert.deepEqual(staleOf(stale), { tab: "URL Inspection", page: "Performance on Search generative AI features" });
  assert.equal(staleOf(['- [0] AXWindow "Overview - Google Chrome - Sam (Work)"', '  - [24] AXWebArea "Overview"'].join("\n")), null);
  assert.equal(staleOf(['- [0] AXWindow "New Tab - Google Chrome"', '  - [22] AXWebArea "New Tab"', '    - [23] AXWebArea'].join("\n")), null);
  assert.equal(staleOf(['- [0] AXWindow "example.com/a - Google Chrome - Sam (Work)"', '  - [22] AXWebArea [actions=[showmenu]]'].join("\n")), null);   // a page with no title
  assert.deepEqual(staleOf(tree), { tab: "API access", page: "Home - Example Console" });
  assert.match(src, /acts = \["press", "fill", "type", "key", "click", "key-to-env", "wait", "scroll", "collect", "signin", "attach", "download"\]\.includes\(cmd\)/);
  // a page whose title ticks (the lab's, every second) is read between two ticks: old only when a second read, a second later, holds the same page
  const tick = (tab, page) => staleOf([`- [0] AXWindow "lab t${tab} - Google Chrome"`, `  - [7] AXWebArea "lab t${page}"`].join("\n"));
  assert.equal(stillStale(tick(52, 51), tick(53, 53)), null);
  assert.equal(stillStale(tick(52, 51), tick(53, 52)), null);   // the tree moved: live
  assert.deepEqual(stillStale(tick(52, 2), tick(53, 2)), { tab: "lab t53", page: "lab t2" });   // the hidden lab page: its tree stayed at t2
  assert.match(src, /for \(let look = 0; stale && look < 4; look\+\+\) \{ sleep\(0\.3\); s = snapshot\(t\); stale = stillStale\(stale, staleOf\(s\.tree_markdown\)\); \}/);
  assert.match(src, /if \(stale && acts\) \{ console\.log\(STALE\(stale\)\); process\.exit\(3\); \}/);
});

// the lab page of docs/research/background-2026-11-14.md as cua-driver gave it, with a toolbar and an extension's button
const lab = [
  '- [0] AXWindow "Lab - Google Chrome - Sam (Work)" [actions=[raise]]',
  '    - [1] AXButton "Reload" (Reload) [actions=[press,showmenu]]',
  '    - [3] AXTextField "Address and search bar" = "127.0.0.1:8765" (Address and search bar) [actions=[press,showmenu]]',
  '    - [7] AXPopUpButton "Open Helper',
  'Has access to this site" (Open Helper',
  'Has access to this site) [actions=[press,showmenu]]',
  '    - [8] AXPopUpButton "Extensions" (Extensions) [actions=[press,showmenu]]',
  '  - [9] AXWebArea "Lab" [actions=[showmenu,scrolltovisible]]',
  '    - [10] AXHeading "Lab one" [actions=[showmenu,scrolltovisible]]',
  '      - [11] AXStaticText = "Lab one" [actions=[showmenu,scrolltovisible]]',
  '    - AXGroup',
  '      - [12] AXStaticText = "timer 16" [actions=[showmenu,scrolltovisible]]',
  '    - [13] AXTextField "Plain field" [actions=[press,showmenu,scrolltovisible]]',
  '    - [18] AXButton "Sync view" [actions=[press,showmenu,scrolltovisible]]',
  '    - [21] AXLink "Second page" (Second page) [actions=[press,showmenu,scrolltovisible]]',
  '      - [22] AXStaticText = "Second page" [actions=[showmenu,scrolltovisible]]',
  '    - [30] AXTable [actions=[showmenu]]',
  '      - [31] AXRow [actions=[showmenu]]',
  '        - [32] AXCell',
  '          - [33] AXStaticText = "alpha" [actions=[showmenu,scrolltovisible]]',
  '      - [34] AXColumn',
  '        - [35] AXCell',
  '          - [36] AXStaticText = "alpha" [actions=[showmenu,scrolltovisible]]',
  '  - [26] AXButton "New Tab" (New Tab) [actions=[press,showmenu]]',
  '      - [364] AXMenuItem "New Tab" [id=commandDispatch: actions=[cancel,press,pick]]',
].join("\n");

test("a page prints as short lines: no index, action list, repeated label, unnamed group or column copy of a table", () => {
  const page = compact(oneLine(lab));
  assert.deepEqual(page, ['heading "Lab one"', '"timer 16"', 'textfield "Plain field"', 'button "Sync view"', 'link "Second page"', "table", " row", '  "alpha"']);
  assert.ok(page.join("\n").length < oneLine(lab).length / 4);   // the same page for a quarter of the characters
  // the browser's own controls are asked for apart, with an extension's two-line button name on one line, and no menu
  assert.deepEqual(compact(oneLine(lab), true), ['button "Reload"', 'textfield "Address and search bar" = "127.0.0.1:8765"', 'popupbutton "Open Helper Has access to this site"', 'popupbutton "Extensions"', 'button "New Tab"']);
  assert.equal(elementOf(oneLine(lab), "Open Helper Has access to this site", "popupbutton"), 7);
  assert.equal(elementOf(lab, "Open Helper Has access to this site"), null);   // unjoined, the label is on no line
  // a page's own menu is the page's: only the browser's menus are left out
  assert.deepEqual(compact(['- [0] AXWindow "A"', '  - [1] AXWebArea "A"', '    - [2] AXMenu "Actions"', '      - [3] AXMenuItem "Rename"'].join("\n")), ['menu "Actions"', ' menuitem "Rename"']);
  const long = compact(['- [0] AXWindow "A"', '  - [1] AXWebArea "A"', `    - [2] AXLink "${"x".repeat(200)}"`].join("\n"))[0];
  assert.equal(long.length, 160);
  assert.ok(long.endsWith("\u2026"));
  assert.equal(elementOf(`    - [2] AXLink "${"x".repeat(200)}" [actions=[press]]`, long.slice(6)), 2);   // what was printed presses it
  assert.deepEqual(compact('- [0] AXWindow "A"'), []);   // no page read yet
  // a form as the lab page gave it: a label's text names the field after it, and a text with nothing in it says nothing
  const form = ['- [0] AXWindow "A"', '  - [7] AXWebArea "A"', '    - [12] AXStaticText = "Plain field" [actions=[showmenu]]', '    - [13] AXTextField "Plain field" = "hello" [actions=[press]]', '    - [14] AXStaticText = "events none" [actions=[showmenu]]', '    - [16] AXTextField "Search box" [actions=[press]]', '    - [26] AXStaticText [actions=[showmenu,scrolltovisible]]'].join("\n");
  assert.deepEqual(compact(form), ['textfield "Plain field" = "hello"', '"events none"', 'textfield "Search box"']);
  assert.match(src, /if \(waited >= 8 \|\| compact\(s\.tree_markdown\)\.length\) break;/);   // a new browser's first reads come back empty: asked again, eight seconds at most
});

test("an action prints what it changed, not the page again", () => {
  const before = ['heading "Lab one"', '"view start"', 'button "Sync view"', '"row"', '"row"'];
  assert.deepEqual(changed(before, ['heading "Lab one"', '"view sync"', 'button "Sync view"', '"row"']), { added: ['"view sync"'], gone: 2 });
  assert.deepEqual(changed(before, before), { added: [], gone: 0 });
  assert.deepEqual(changed(['"row"'], [' "row"', '"row"']), { added: ['"row"'], gone: 0 });   // a line twice is two lines; indent is not a change
  assert.match(src, /if \(addressOf\(s\) !== was\.address\) return head\(t, s\);/);   // another address: the new page's head, 25 lines (a title may tick)
  assert.match(src, /const done = settle\(t, s, was, LIMIT\[cmd\], act\)[\s\S]{0,900}report\(t, was, done\); process\.exit\(0\);/);   // after every action
  assert.match(src, /const limit = Math\.min\(Number\(b\) \|\| 20, 300\);/);   // wait is bounded
  assert.match(src, /if \(waited >= limit\) \{[^\n]*process\.exit\(4\); \}/);
  assert.match(USAGE, /exit: 0 done, 1 refused by a rule, 2 your step \(password, passkey, secret field\), 3 the page is paused or its tree is old, 4 wait timed out, 5 the tool cannot run here \(setup, permissions, a fault\), 6 a check of `run` failed/);
});

test("a window fully under other windows of the same Chrome is hidden to Chrome, and nothing is read off or pressed in it", () => {
  const screen = { x: 0, y: 0, width: 1728, height: 1117 }, popup = { x: 0, y: 148, width: 1200, height: 969 };
  // the three lab readings of 2026-11-14: inside the popup the page went hidden; a strip past the screen's left edge did
  // not bring it back; under a smaller popup it stayed live
  assert.equal(covered({ x: 200, y: 154, width: 800, height: 600 }, [popup], screen), true);
  assert.equal(covered({ x: -60, y: 200, width: 800, height: 600 }, [popup], screen), true);
  assert.equal(covered({ x: -60, y: 200, width: 800, height: 600 }, [popup], null), false);   // the strip counts only when the screen is not asked
  assert.equal(covered({ x: 22, y: 55, width: 1200, height: 1040 }, [{ x: 420, y: 52, width: 500, height: 400 }], screen), false);
  assert.equal(covered({ x: 0, y: 33, width: 1728, height: 1084 }, [], screen), false);   // the front window
  // two windows that cover it between them, and two that leave a strip
  assert.equal(covered({ x: 0, y: 0, width: 100, height: 100 }, [{ x: 0, y: 0, width: 60, height: 100 }, { x: 60, y: 0, width: 40, height: 100 }], screen), true);
  assert.equal(covered({ x: 0, y: 0, width: 100, height: 100 }, [{ x: 0, y: 0, width: 60, height: 100 }, { x: 61, y: 0, width: 39, height: 100 }], screen), false);
  assert.equal(covered({ x: 3000, y: 0, width: 800, height: 600 }, [], screen), false);   // on another display: asked whole
  assert.match(src, /if \(hidden === "covered" && acts\) \{ console\.log\(COVERED\(t\.window_id\)\); process\.exit\(3\); \}/);
  // 2026-12-08: a covered window is first raised above Chrome's other windows by an Apple Event; the front app stayed
  // and the page woke in each lab run, so the refusal is left for a window the raise did not wake
  assert.match(src, /const hid = cmd === "open" \? null : hiddenOf\(t\), raised = hid === "covered" && raiseWindow\(\);/);
  const raiseAt = src.indexOf("raised = hid === \"covered\" && raiseWindow();"), showAt = src.indexOf('let s = myTab ? enter() : cmd === "signin" || cmd === "shot" ? noDebugging(readTree(t)) : snapshot(t)');
  assert.ok(raiseAt > 0 && raiseAt < showAt, "the window is raised before its tab is shown");
  assert.match(src, /const hidden = raised \? hiddenOf\(t\) : hid,/, "after a raise the window is asked again");
  assert.match(src, /if \(mode === "raise"\) \{ const w = ws\.objectWithID\(key\); if \(ObjC\.unwrap\(w\.valueForKey\("id"\)\) === undefined\) return "no such window"; w\.setValueForKey\(\$\(1\), "index"\); return "raised"; \}/, "by its id, and only its place among Chrome's windows");
  assert.match(src, /if \(!ev \|\| appleEvent\("raise", t\.pid, ev\) !== "raised"\) return false;/);
  assert.match(src, /function hiddenOf\(t\) \{\n  if \(t\.flag\) return null;/);   // with the flag Chrome hides no covered page (measured)
  assert.match(src, /filter\(\(w\) => w\.pid === t\.pid\)/);   // only the same Chrome's windows: behind another app the page stayed live
  assert.equal(FLAG, "--disable-backgrounding-occluded-windows");
});

test("a window is one session's: a second session is refused it until the first lets go, and one command acts at a time", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "chrome-control-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const one = { session: "default", cwd: "/a" }, two = { session: "agent-2", cwd: "/a" };
  assert.equal(claim(dir, "4242-7", one), null);
  assert.equal(claim(dir, "4242-7", one), null);   // mine already
  assert.deepEqual(claim(dir, "4242-7", two), one);
  assert.deepEqual(claim(dir, "4242-7", { session: "default", cwd: "/b" }), one);   // the same name in another project is another session
  assert.equal(claim(dir, "4242-8", two), null);   // another window is free
  assert.equal(claim(dir, "4242-7", two, true), null);   // --take
  assert.deepEqual(claim(dir, "4242-7", one), two);
  const free = lock(dir, 4242, 0);
  assert.equal(typeof free, "function");
  assert.equal(lock(dir, 4242, 0), null);   // held by a live process (this one): not taken
  free();
  const again = lock(dir, 4242, 0);
  assert.equal(typeof again, "function");
  writeFileSync(path.join(dir, "4242.lock", "pid"), "999999999");   // a holder that is gone
  assert.equal(typeof lock(dir, 4242, 0), "function");
  assert.match(src, /const hold = \(pid, wait\) => \{ free = lock\(CLAIMS, pid, wait\); if \(!free\) refuse/);   // one acting command at a time
  assert.match(src, /process\.on\("exit", leave\)/);
  assert.match(src, /else if \(\["press", "fill", "type", "key", "click", "open", "close-tab", "scroll", "collect", "signin", "attach", "download"\]\.includes\(cmd\)\) \{ hold\(t\.pid, 30\); taken\(\); \}/);
  assert.ok(src.includes('const KEPT = session === "default" && !where ? state : state.replace(/\\.json$/, `${where}${session === "default" ? "" : `.${session}`}.json`);'));   // a kept window is a session's, in one browser
});

test("a background key that cua-driver refuses is said, never sent another way", () => {
  assert.match(src, /if \(no\) \{ console\.log\(no === "same_pid_keyboard_ambiguity" \? KEYS\(t\.all\.length\)/);
  assert.doesNotMatch(src, /delivery_mode|foreground/);   // no key is ever sent by fronting the window
});

test("with several windows, open tries the new tab page's search box before the Apple Event that brings Chrome forward", () => {
  // the new tab page's own list, as measured 2026-11-17 with 10 windows open: an unvisited address, then one from history
  const page = ['- [0] AXWindow [actions=[raise]]', '  - [1] AXWebArea "New Tab" [actions=[showmenu,scrolltovisible]]',
    '    - [33] AXTextArea = "Ask Google" [actions=[press,showmenu,scrolltovisible]]',
    '      - [35] AXStaticText = "https://example.org/a, 1 of 2" [actions=[press,showmenu,scrolltovisible]]',
    '      - [36] AXStaticText = "https://example.org/a search, 2 of 2" [actions=[press,showmenu,scrolltovisible]]'].join("\n");
  assert.equal(searchBoxOf(page), 33);
  assert.equal(searchBoxOf(page.replace(/AXTextArea/, "AXTextField")), null);   // no box: the Apple Event is next
  assert.equal(searchBoxOf(`${page}\n    - [40] AXTextArea = "x" [actions=[press]]`), null);   // two boxes: no guess
  assert.equal(suggestionOf(page, "https://example.org/a"), 35);
  const history = '      - [7] AXStaticText = "dash.example.com, press Tab then Enter to Remove Suggestion., 1 of 8" [actions=[press,showmenu,scrolltovisible]]';
  assert.equal(suggestionOf(history, "dash.example.com"), 7);
  assert.equal(suggestionOf(history, "dash.example"), null);   // a shorter address is never matched by a prefix
  const box = src.indexOf("const box = !own"), event = src.indexOf('appleEvent("id", t.pid, "New Tab")');
  assert.ok(box > 0 && event > box, "the search box comes first, the Apple Event last");
});

test("profiles names each folder with the account signed in to it, so the profile is chosen by account", () => {
  const cache = { Default: { name: "Person 1" }, "Profile 1": { name: "Work", user_name: "sam@example.com" }, "Profile 2": { name: "Home", user_name: "" } };
  assert.deepEqual(profilesOf(cache), ['Default | Person 1 | - | shows "Person 1"', 'Profile 1 | Work | sam@example.com | shows "Work"', 'Profile 2 | Home | - | shows "Home"']);
  assert.deepEqual(profilesOf(undefined), []);
});

// One tab for each session (measured 2026-11-18, docs/research/tabs-2026-11-18.md): Accessibility reads only a window's
// active tab, so a tab session's command shows its own tab under the lock, checks the page, acts and puts the tab back.
const stripTree = [
  '- [0] AXWindow "Docs - Google Chrome - Sam (Work)"',
  '  - [3] AXRadioButton "Docs - Memory usage - 80 MB" [actions=[press]]',
  '    - [4] AXButton "Close" [actions=[press]]',
  '  - [5] AXRadioButton "New Tab"',
  '  - [9] AXWebArea "Docs"',
  '    - [10] AXRadioButton "Monthly" [actions=[press]]',
  '  - [11] AXRadioButton "Mail - Inactive tab - 12 MB freed up"',
].join("\n");

test("the tab strip is read in order, without the page's own radio buttons or Chrome's notes", () => {
  assert.deepEqual(stripOf(stripTree), [{ index: 3, title: "Docs" }, { index: 5, title: "New Tab" }, { index: 11, title: "Mail" }]);
  assert.deepEqual(stripOf(`${stripTree}\n  - [20] AXWebArea "Side panel"\n    - [21] AXRadioButton "Option"`).length, 3, "a side panel's buttons are not tabs");
  assert.equal(pageOf("Docs - Inactive tab - 52.8 MB freed up - Google Chrome - Sam (Work)"), "Docs");
});

test("a window is matched to Apple Events by title and tabs, and two that look the same are refused", () => {
  const strip = stripOf(stripTree), tabs = [{ id: "1", title: "Docs" }, { id: "2", title: "New Tab" }, { id: "3", title: "Mail" }];
  const same = { id: "w1", name: "Docs", tabs }, other = { id: "w2", name: "Docs", tabs: tabs.slice(0, 2) };
  assert.equal(eventWindowOf([same, other], "Docs", strip).id, "w1");
  assert.equal(eventWindowOf([same, { ...same, id: "w3" }], "Docs", strip), null, "never a guess between two equal windows");
  assert.equal(eventWindowOf([other], "Docs", strip), null);
});

// Measured 2026-12-07 in a window of 31 tabs and one of 11: each was refused ("cannot be told from another window")
// because one tab's name carried a note the tool did not know, or a title held a double quote the tree prints unescaped.
const notedTree = [
  '- [0] AXWindow "Feed - Google Chrome - Sam (Work)"',
  '  - [3] AXRadioButton "Docs - Network error" (Docs - Network error) [actions=[press,showmenu]]',
  '  - [5] AXRadioButton "Feed - High memory usage - 838 MB" (Feed - High memory usage - 838 MB) [actions=[press,showmenu]]',
  '  - [7] AXRadioButton "Post: "we have a while" / X - Memory usage - 50 MB" (Post: "we have a while" / X - Memory usage - 50 MB) [actions=[press,showmenu]]',
].join("\n");

test("a tab is one tab with a note Chrome adds after its title, or with its name cut at a double quote", () => {
  assert.equal(sameTab("Docs", "Docs - Network error"), true);
  assert.equal(sameTab("Feed", "Feed - High memory usage - 838 MB"), true);
  assert.equal(sameTab('Post: "we have a while" / X', "Post: "), true, "the tree cut the name at the first quote");
  assert.equal(sameTab("Docs", "Docs2"), false, "a longer title is another tab");
  assert.equal(sameTab("Docs", "Doc"), false);
  assert.equal(sameTab('Say "hi"', "Say hi"), false, "only a cut at the quote itself");
  assert.equal(sameTab("", "Docs"), true, "an empty title says nothing");
  assert.equal(pageOf("Feed - High memory usage - 838 MB - Google Chrome - Sam (Work)"), "Feed");
  assert.equal(pageOf("Docs - Network error - Google Chrome - Sam (Work)"), "Docs");
  assert.equal(pageOf("Mail - Inactive tab - Google Chrome - Sam (Work)"), "Mail");
});

test("a window whose tabs carry new notes or quoted titles is matched, and two equal ones still are not", () => {
  const strip = stripOf(notedTree);
  assert.deepEqual(strip.map((t) => t.title), ["Docs", "Feed", "Post: "]);
  const w = { id: "w1", name: "Feed", tabs: [{ id: "1", title: "Docs" }, { id: "2", title: "Feed" }, { id: "3", title: 'Post: "we have a while" / X' }] };
  assert.equal(eventWindowOf([w], "Feed", strip).id, "w1");
  assert.equal(eventWindowOf([w, { ...w, id: "w2" }], "Feed", strip), null, "never a guess between two equal windows");
  assert.equal(eventWindowOf([{ ...w, tabs: [w.tabs[0], { id: "2", title: "Feeds" }, w.tabs[2]] }], "Feed", strip), null, "another tab is another window");
  assert.equal(eventWindowOf([{ ...w, name: "Mail" }], "Feed", strip), null, "a window of another name is another window");
  assert.equal(tabOf(notedTree, "Docs"), 3, "a tab with a network error can be closed by its title");
  assert.equal(tabOf(notedTree, "Feed"), 5, "and one with high memory usage");
  assert.equal(tabOf('  - [9] AXRadioButton "Plain" [actions=[press]]', "Plain"), 9, "and one with no note");
});

test("a command acts in its tab only when the tree holds that tab's page", () => {
  assert.equal(holdsPage(stripTree, "Docs"), true);
  assert.equal(holdsPage(stripTree, "Mail"), false, "another tab's tree is not this tab's");
  assert.equal(holdsPage('- [0] AXWindow "x"', "Docs"), false, "an unloaded tab has no page");
  assert.equal(holdsPage('  - [1] AXWebArea "Token"', "Token Sale"), false, "a title that only begins the same is another page");
  const untitled = '  - [4] AXTextField "Address and search bar" = "example.com/a"\n  - [9] AXWebArea ""';
  assert.equal(holdsPage(untitled, "x", "https://example.com/a"), true);
  assert.equal(holdsPage(untitled, "x", "https://example.com/b"), false, "an untitled page is told by its address");
});

test("tab claims are read per Chrome, and one session's tab refuses another's", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "cc-tabs-")), a = { session: "a", cwd: "/x", window_id: 7 }, b = { session: "b", cwd: "/y", window_id: 7 };
  try {
    assert.equal(claim(dir, "9-tab-101", a), null);
    assert.equal(claim(dir, "9-tab-102", b), null);
    assert.equal(claim(dir, "8-tab-103", b), null);
    assert.equal(claim(dir, "9-tab-101", b).session, "a");
    assert.deepEqual(tabClaims(dir, 9).map((c) => [c.tab_id, c.session]).sort(), [["101", "a"], ["102", "b"]]);
    assert.deepEqual(tabClaims(path.join(dir, "none"), 9), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a link whose label its own text repeats is one element, and two separate links stay refused", () => {
  const link = ['  - [5] AXLink "Admin" [actions=[press]]', '    - [6] AXStaticText = "Admin" [actions=[press]]'].join("\n");
  assert.equal(elementOf(link, "Admin"), 5);
  assert.equal(elementOf(`${link}\n${link.replace("[5]", "[7]").replace("[6]", "[8]")}`, "Admin"), null);
});

/** Both texts stand in the source, in this order. */
const inOrder = (first, then) => src.includes(first) && src.includes(then) && src.indexOf(first) < src.indexOf(then);
test("a tab session holds the lock for each command, its tab stays on show between commands, and the window's earlier tab comes back only when it is closed", () => {
  assert.match(src, /if \(myTab\) hold\(t\.pid, 60\);/);
  assert.match(src, /let s = myTab \? enter\(\) : cmd === "signin" \|\| cmd === "shot" \? noDebugging\(readTree\(t\)\) : snapshot\(t\)/);
  assert.match(src, /if \(holdsPage\(treeOf\(now\), r\.title, r\.url\)\) return snapshot\(t\)/);
  assert.match(src, /if \(myTab\) \{ leave\(\); sleep\(2\); hold\(t\.pid, 60\); s = enter\(\); \}/);
  // operator 2026-12-08: "it should be intelligently tracking what tab it has, and it can stay on that tab"
  assert.doesNotMatch(src, /shown \?\?=/, "a command does not plan to put the window's earlier tab back");
  assert.ok(src.indexOf("shown = null;   // kept: the new tab stays on show") > src.indexOf("tab_id: now[0].id, event_window: win.id, home: homeTabOf(") && src.includes("home: homeTabOf("), "a kept tab stays on show, and the tab to come back is saved first");
  assert.match(src, /if \(prev && prev !== tab\) appleEvent\("show", pid, win, prev\)/, "a `tab` that kept nothing puts the window's tab back");
  assert.match(src, /if \(r\.index === undefined && !r\.moved\) \{ sleep\(1\); r = show\(\); \}/, "a tab is called closed only after a second look");
  assert.match(src, /if \(r\.prev !== myTab\.tab_id\) \{[^\n]*\n\s+const home = homeTabOf\(myTab, r\.prev, /, "each time the tab has to be put on show again, the tab it covers becomes the one to come back");
  assert.match(src, /if \(JSON\.parse\(appleEvent\("where", t\.pid, myTab\.event_window, myTab\.tab_id\)\)\.win\) refuse\(/, "close-tab lets go of the tab only once it is gone");
  assert.match(src, /const back = myTab\.home \? JSON\.parse\(appleEvent\("show", t\.pid, myTab\.event_window, myTab\.home\)\) : \{\};/, "close-tab shows the window's earlier tab again");
  assert.match(src, /has tabs of session \$\{c\.session\}/, "a session without a tab is refused a window that has other sessions' tabs");
  assert.match(src, /other tabs are not its to close/);
  assert.match(src, /const box = !own \|\| titleOf\(s\) === "New Tab" \? searchBoxOf/, "a kept tab's own form field never receives the address");
  assert.ok(inOrder('shown = { pid: t.pid, win: win.id, prev: win.active, tab: null }', 'element_index: add'), "the previous tab is due back before the click");
  assert.ok(inOrder('claim(CLAIMS, `${t.pid}-tab-${now[0].id}`', 'letGo();   // the old claim goes only once the new one holds'), "a refused claim keeps the old one");
});

// ---- 0.5.0: the page scope, the answers of cua-driver, exit 5, run, the browser table, and command paths run whole ----

test("a page command reads and acts in the page and its dialogs, never in the browser's own window controls or menus", () => {
  const tree = ['- [0] AXWindow "Lab - Google Chrome"', '  - [7] AXWebArea "Lab"', '    - [25] AXButton "Close" [actions=[press]]', '  - [26] AXSheet', '    - [27] AXStaticText = "A sheet"',
    '  - [30] AXRadioButton "Lab - Memory usage - 16 MB" [actions=[press]]', '    - [31] AXButton "Close" [actions=[press]]', '  - [32] AXButton [actions=[press]]', '  - [33] AXMenuBar', '    - [34] AXMenuItem "Close" [actions=[press]]'].join("\n");
  assert.deepEqual(pageLines(tree).split("\n"), ['  - [7] AXWebArea "Lab"', '    - [25] AXButton "Close" [actions=[press]]', '  - [26] AXSheet', '    - [27] AXStaticText = "A sheet"']);
  assert.equal(elementOf(pageLines(tree), "Close", "button"), 25, "the page's one Close (measured 2026-12-08: the tab's Close stood beside it)");
  assert.equal(elementOf(tree, "Close", "button"), null, "the whole window has two");
  assert.deepEqual(compact(tree), ['button "Close"', "sheet", ' "A sheet"']);
  assert.equal(pageLines('- [0] AXWindow "A"\n  - [1] AXButton "New Tab"'), "", "a window with no page has no page lines");
});

test("a sign-in prompt is a heading, a field, a button, a dialog's text or a short text of the page; a paragraph, a tab and a menu are not", () => {
  const win = '- [0] AXWindow "Help - Google Chrome"', web = '  - [9] AXWebArea "Help"';
  const para = `    - [10] AXStaticText = "Your Mac can use Touch ID to unlock apps and to fill passwords, and this help page says so in a long paragraph that is not a prompt."`;
  assert.equal(ownerStepOf([win, web, para].join("\n")), null, "the lab's help paragraph (measured 2026-12-08: 0.4.3 stopped `read` on it with exit 2)");
  assert.equal(ownerStepOf([win, web, '    - [11] AXHeading "Use Touch ID to sign in"'].join("\n")), "Touch ID");
  assert.equal(ownerStepOf([win, web, '    - [12] AXTextField "Enter your password"'].join("\n")), "Enter your password");
  assert.equal(ownerStepOf([win, web, '    - [13] AXStaticText = "Saisissez votre mot de passe"'].join("\n")), "Saisissez votre mot de passe");
  assert.equal(ownerStepOf([win, web, "  - [14] AXSheet", para.replace("[10]", "[15]")].join("\n")), "Touch ID", "a dialog's text counts whatever its length");
  assert.equal(ownerStepOf([win, '  - [20] AXRadioButton "Verify it’s you - Memory usage - 9 MB"', web, '    - [21] AXStaticText = "Docs"'].join("\n")), null, "another tab's title in the strip is not this page");
});

test("a secret field is told by the label asked for, by its own label, by a secure role, or by a value of bullets", () => {
  for (const l of ["Password", "API key", "Client secret", "Recovery code", "Passphrase", "Mot de passe", "Code de vérification", "Access token"]) assert.ok(SECRET_FIELD.test(l), l);
  for (const l of ["Token name", "Keyword", "Search box", "Plain field", "Display name"]) assert.ok(!SECRET_FIELD.test(l), l);
  assert.equal(secretOf("Key", '    - [17] AXTextField "Key" = "•••" [actions=[press]]'), true, "how Chrome shows a password field that holds a value (measured 2026-12-08)");
  assert.equal(secretOf("Key", '    - [17] AXSecureTextField "Key" [actions=[press]]'), true);
  assert.equal(secretOf("Login", '    - [17] AXTextField "Password" [actions=[press]]'), true, "the field's own label");
  assert.equal(secretOf("Key", '    - [17] AXTextField "Key" = "abc" [actions=[press]]'), false);
  assert.equal(secretOf("Key", '    - [17] AXTextField "Key" [actions=[press]]'), false, "an empty password field with a plain label cannot be told on cua-driver 0.24.0");
});

test("every answer shape of cua-driver is read, and a refusal in either shape is a refusal", () => {
  assert.deepEqual(answerOf('{"effect":"unverifiable"}'), { effect: "unverifiable" });
  assert.deepEqual(answerOf("AX action AXPress performed on [66] AXRow"), { text: "AX action AXPress performed on [66] AXRow" }, "the coordinator's press on a table row, 2026-12-08");
  assert.deepEqual(answerOf(""), { text: "" });
  assert.deepEqual(answerOf("[1,2]"), { text: "[1,2]" });
  assert.equal(refusalOf({ code: "window_target_not_found", effect: "refused" }), "window_target_not_found");
  assert.equal(refusalOf({ status: "refused", refusal: { code: "invalid_snapshot_id", message: "click: snapshot_id has invalid format" } }), "invalid_snapshot_id", "measured 2026-12-08: 0.4.3 read this as done");
  assert.equal(refusalOf({ effect: "unverifiable", route: "accessibility" }), null);
  assert.equal(refusalOf({ text: "AX action" }), null);
  assert.equal(doneOf({ text: "AX action AXPress performed\nmore" }), "cua-driver: AX action AXPress performed");
  assert.match(doneOf({ effect: "suspected_noop" }), /did nothing/);
  assert.equal(doneOf({ effect: "unverifiable" }), null);
});

test("Brave's names, printed only as a description, are put in quotes from the structured elements, so every finder reads them", () => {
  // Brave 1.86 in a lab browser, 2026-12-08: a toolbar button, the address bar, a tab and a link
  const md = ['- [0] AXWindow "lab fields - Brave"', '    - [4] AXTextField = "127.0.0.1:8799/fields.html" (Address and search bar) [actions=[press,showmenu]]', '  - [14] AXWebArea "lab fields"',
    '    - [19] AXLink (Say "hi" link) [actions=[press,showmenu,scrolltovisible]]', '  - [37] AXButton (Close) [actions=[press]]', '    - [38] AXRadioButton (lab fields) [actions=[press,showmenu]]', '    - [40] AXButton (New Tab) [actions=[press,showmenu]]', '    - AXButton (Back)'].join("\n");
  const els = [{ element_index: 4, label: "Address and search bar" }, { element_index: 19, label: 'Say "hi" link' }, { element_index: 38, label: "lab fields" }, { element_index: 40, label: "New Tab" }];
  const L = labelled(md, els);
  assert.equal(elementOf(L, "New Tab", "AXButton"), 40);
  assert.equal(elementOf(L, "Address and search bar", "AXTextField"), 4);
  assert.equal(elementOf(md, "New Tab", "AXButton"), null, "unlabelled, Brave's button is found by no finder");
  assert.deepEqual(stripOf(L).map((x) => x.title), ["lab fields"]);
  assert.match(L, /AXTextField "Address and search bar" = "127\.0\.0\.1:8799\/fields\.html"/);
  assert.equal(labelled('- [1] AXButton "Reload" (Reload)', [{ element_index: 1, label: "Reload" }]), '- [1] AXButton "Reload" (Reload)', "Chrome's lines stay as they are");
  assert.equal(labelled('- [2] AXImage (logo)', [{ element_index: 2, label: "other" }]), '- [2] AXImage (logo)', "only the name that is the description");
  assert.equal(treeOf({ tree_markdown: md, elements: els }), oneLine(L));
  assert.equal(pageOf("lab fields - Brave", APPS.brave.title), "lab fields");
  assert.equal(ofProfile("Mail - Brave - Work", "Work", false, APPS.brave.title), true);
  assert.equal(ofProfile("Mail - Brave", "Work", true, APPS.brave.title), true);
  assert.equal(ofProfile("Mail - Google Chrome - Work", "Work", false, APPS.brave.title), false);
});

test("the browser table is the only place that names a browser, and a process is a browser's main one only by its own program", () => {
  for (const name of ['"Google Chrome"', "com.google.Chrome", "Google/Chrome", '" - Google Chrome"', '"Brave Browser"', "com.brave.Browser", "BraveSoftware", '" - Brave"']) assert.equal(src.split(name).length - 1, 1, name);
  assert.deepEqual(Object.keys(APPS), ["chrome", "brave"], "Edge, Arc and Chromium are not installed here, so they have no row");
  assert.equal(mainOf(APPS.chrome, CHROME), true);
  assert.equal(mainOf(APPS.chrome, `${CHROME} --user-data-dir=/x`), true);
  assert.equal(mainOf(APPS.chrome, "/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Framework.framework/Helpers/Google Chrome Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --type=renderer"), false);
  assert.equal(mainOf(APPS.chrome, "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary"), false);
  assert.equal(mainOf(APPS.brave, "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser --user-data-dir=/x"), true);
  assert.equal(mainOf(APPS.chrome, `/Users/someone${CHROME}`), true, "an app folder of one user");
  for (const other of [`/usr/bin/python3 /opt/bin/yt-dlp --exec ${CHROME}`, `node run.mjs --chrome=${CHROME} --headless`, `/bin/zsh -c ls "${CHROME}"`]) assert.equal(mainOf(APPS.chrome, other), false, "a command that only names the path: " + other);
  assert.deepEqual(browserList([{ pid: 1, args: CHROME }, { pid: 2, args: `/usr/bin/python3 /opt/bin/yt-dlp --exec ${CHROME}` }], "/h/browsers").find((b) => b.app === "chrome").owner, [1], "the owner has one Chrome");
});

test("a browser of the tool's own is reached only by its exact data folder, and the list tells yours, the tool's own and others", () => {
  const own = (dir) => `${CHROME} --user-data-dir=${dir} --no-first-run ${FLAG}`;
  assert.equal(userDataDirOf(own("/h/browsers/ai")), "/h/browsers/ai");
  assert.equal(userDataDirOf(`${CHROME} --user-data-dir=/h/browsers/ai`), "/h/browsers/ai");
  assert.equal(userDataDirOf(CHROME), null);
  const procs = [{ pid: 1, args: CHROME }, { pid: 2, args: own("/h/browsers/ai") }, { pid: 3, args: own("/h/browsers/ai-2") }, { pid: 4, args: `${CHROME} --user-data-dir=/tmp/playwright --remote-debugging-port=0` },
    { pid: 5, args: `/Applications/Brave Browser.app/Contents/MacOS/Brave Browser --user-data-dir=/h/browsers/br` }, { pid: 6, args: "/x/Google Chrome Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --user-data-dir=/h/browsers/ai" }];
  assert.deepEqual(ownBrowserOf(procs, "/h/browsers/ai"), { pid: 2, app: "chrome" }, "not ai-2, whose folder only begins the same, and not the helper");
  assert.deepEqual(ownBrowserOf(procs, "/h/browsers/br"), { pid: 5, app: "brave" });
  assert.equal(ownBrowserOf(procs, "/tmp/playwright-other"), null);
  assert.equal(ownBrowserOf(procs, "/h/browsers"), null);
  assert.deepEqual(browserList(procs, "/h/browsers"), [{ app: "chrome", owner: [1], own: [{ name: "ai", pid: 2 }, { name: "ai-2", pid: 3 }], other: 1 }, { app: "brave", owner: [], own: [{ name: "br", pid: 5 }], other: 0 }]);
});

test("the claims and the lock live in the tool's own folder, the same whatever $TMPDIR a shell has", () => {
  assert.equal(claimsOf({ CHROME_CONTROL_HOME: "/h", TMPDIR: "/a" }), "/h/claims");
  assert.equal(claimsOf({ CHROME_CONTROL_HOME: "/h", TMPDIR: "/b" }), "/h/claims");
  assert.match(claimsOf({}), /\.chrome-control\/claims$/);
  assert.equal(homeOf({}), path.join(process.env.HOME ?? "", ".chrome-control"));
  assert.doesNotMatch(src, /tmpdir/, "nothing of the tool follows $TMPDIR");
});

test("only the tool's own names are taken from .env; a repo's other keys stay out of every child's environment", () => {
  assert.deepEqual(envOf("OTHER_KEY=x\nOWNER_CHROME_PROFILE=\"Profile 1\"\nCHROME_CONTROL_SESSION=a\nCLOUDFLARE_TOKEN=y\n"), { OWNER_CHROME_PROFILE: "Profile 1", CHROME_CONTROL_SESSION: "a" });
  assert.deepEqual(envOf(""), {});
});

test("the command line: options that take a value, bare flags, and the rest in order", () => {
  assert.deepEqual(argsOf(["press", "Close", "button", "--ui", "--session", "a", "--app", "brave"]), { opts: { vars: [], session: "a", app: "brave" }, flags: new Set(["--ui"]), pos: ["press", "Close", "button"] });
  assert.deepEqual(argsOf(["run", "f.json", "--var", "url=https://x/?a=b", "--var", "n=1", "--check"]).opts.vars, ["url=https://x/?a=b", "n=1"]);
});

test("a steps file is checked whole before anything acts", () => {
  const f = (steps, vars) => ({ format: 1, name: "lab", ...(vars ? { vars } : {}), steps });
  const plan = planOf(f([{ id: "go", do: ["open", "{url}"] }, { id: "fill", do: ["fill", "Plain field", "hello"] }, { id: "see", do: ["assert", "hello"] }, { id: "w", do: ["wait", "done", 30] }, { id: "r", do: ["read", "--json"] }], { url: "https://[a-z.]+/\\S*" }), { url: "https://example.com/a" });
  assert.deepEqual(plan.steps.map((s) => s.argv), [["open", "https://example.com/a"], ["fill", "Plain field", "hello"], ["find", "hello"], ["wait", "done", "30"], ["read", "--json"]]);
  const refused = (file, given, code = 1) => assert.throws(() => planOf(file, given), (e) => e instanceof StepRefusal && e.code === code, JSON.stringify(file).slice(0, 120));
  refused(f([{ id: "a", do: ["fill", "Password", "x"] }]), {}, 2);
  refused(f([{ id: "a", do: ["type", "API key", "x"] }]), {}, 2);
  refused(f([{ id: "a", do: ["read"] }], { api_key: ".*" }), { api_key: "x" }, 2);
  refused(f([{ id: "a", do: ["click", "1", "2"] }]), {});
  refused(f([{ id: "a", do: ["press"] }]), {});
  refused(f([{ id: "a", do: ["press", "x", "--session", "b"] }]), {});
  refused(f([{ id: "a", do: ["open", "{url}"] }], { url: "https://example\\.com/.*" }), { url: "https://evil.com/" });
  refused(f([{ id: "a", do: ["open", "{url}"] }], { url: ".*" }), {});
  refused(f([{ id: "a", do: ["open", "{other}"] }], { url: ".*" }), { url: "https://x/" });
  refused(f([{ id: "a", do: ["read"] }]), { url: "x" });
  refused(f([{ id: "a", do: ["open", "file:///etc/passwd"] }]), {});
  refused(f([{ id: "a", do: ["wait", "x", 301] }]), {});
  refused(f([{ id: "a", do: ["read"] }, { id: "a", do: ["read"] }]), {});
  refused(f([{ id: "a", do: ["toString"] }]), {});
  refused({ format: 2, steps: [{ do: ["read"] }] }, {});
  refused(f([]), {});
});

test("a run stops at the first step that fails, with that step's exit code, and names the step", () => {
  const plan = planOf({ format: 1, name: "lab", steps: [{ id: "a", do: ["read"] }, { id: "b", do: ["assert", "x"] }, { id: "c", do: ["press", "Go", "button"] }] });
  const go = (codes, from = null) => { const ran = [], said = [], rows = []; const r = runSteps(plan, { from, exec: (argv) => { ran.push(argv[0]); return { code: codes[ran.length - 1] ?? 0, out: "" }; }, say: (l) => said.push(l), row: (x) => rows.push(x) }); return { ...r, ran, said, rows }; };
  const ok = go([0, 0, 0]);
  assert.deepEqual({ ...ok, rows: ok.rows.map(({ seconds, ...r }) => r) }, { code: 0, stopped: null, ran: ["read", "find", "press"], said: ["step a: read", "step b: assert x", "step c: press Go button", "lab: 3 steps done"],
    rows: [{ id: "a", do: ["read"], code: 0, out: [""] }, { id: "b", do: ["assert", "x"], code: 0, out: [""] }, { id: "c", do: ["press", "Go", "button"], code: 0, out: [""] }] }, "the rows of this run, without wall time");
  assert.ok(ok.rows.every((r) => typeof r.seconds === "number" && r.seconds >= 0), "each row says how long its step took");
  const stop = go([0, 1, 0]);
  assert.equal(stop.code, 6, "an assert that does not hold is a failed check");
  assert.deepEqual(stop.ran, ["read", "find"], "nothing after the failure runs");
  assert.match(stop.said.at(-1), /stopped at step "b" \(exit 6\)/);
  for (const code of [1, 2, 3, 4, 5]) assert.equal(go([code]).code, code, `exit ${code} passes through`);
  assert.match(go([2]).said.at(-1), /the owner's step\. When it is done: run <file> --from a/);
  assert.deepEqual(go([0, 0], "b").ran, ["find", "press"], "--from starts at that step");
  assert.equal(go([], "zz").code, 1);
  assert.deepEqual(go([0, 0, 0]).rows.map((r) => [r.id, r.code]), [["a", 0], ["b", 0], ["c", 0]], "one row for each step taken");
});

test("a row's seconds is the time its own step took, read from the clock around that step", () => {
  const plan = planOf({ format: 1, name: "lab", steps: [{ id: "a", do: ["read"] }, { id: "b", do: ["read"] }, { id: "c", do: ["read"] }] });
  const real = Date.now, took = [1500, 0, 250];
  let now = 1000, k = 0;
  Date.now = () => now;
  try {
    const rows = [];
    runSteps(plan, { exec: () => { now += took[k++]; return { code: 0, out: "" }; }, say: () => {}, row: (x) => rows.push(x) });
    assert.deepEqual(rows.map((r) => [r.id, r.seconds]), [["a", 1.5], ["b", 0], ["c", 0.25]]);
  } finally { Date.now = real; }
});

test("a long hit of find and wait is printed around the match, so the reader sees what was found", () => {
  const line = `"She said "stop here" and ${"went on ".repeat(40)}far-away-marker and more"`;
  const hit = around(line, "far-away-marker");
  assert.ok(hit.length <= 160 && hit.includes("far-away-marker") && hit.startsWith("…"), hit);
  assert.equal(around(line, "she said"), `${line.slice(0, 159)}…`, "a match before the cut prints the opening");
  assert.equal(around("short line", "x"), "short line");
  assert.ok(around(`${"a".repeat(300)}end`, "end").endsWith("aend"), "a match at the end has no trailing …");
});

test("the walk's cut is said, and find and wait search whole lines", () => {
  assert.match(cutOf({ tree_markdown: '- [0] AXWindow "A"\n⚠️  AX tree truncated at 4000 nodes (app has a very large accessibility tree' }), /read the first 4000 elements/);
  assert.match(cutOf({ tree_markdown: "", elements: [{ depth: 25 }] }), /depth 25/);
  assert.equal(cutOf({ tree_markdown: '- [0] AXWindow "A"', elements: [{ depth: 3 }] }), null);
  const long = ['- [0] AXWindow "A"', '  - [1] AXWebArea "A"', `    - [2] AXStaticText = "${"w ".repeat(150)}far-away-marker"`].join("\n");
  assert.ok(compact(long)[0].length === 160 && !compact(long)[0].includes("far-away-marker"));
  assert.ok(compact(long, false, 0)[0].endsWith('far-away-marker"'));
  const answer = { tree_markdown: ['- [0] AXWindow "A - Google Chrome"', '  - [1] AXButton "Reload"', '  - [7] AXWebArea "A"', '    - [12] AXLink "Say "hi" link"', '  - [30] AXMenuBar'].join("\n"),
    elements: [{ element_index: 0, depth: 0, role: "AXWindow", label: "A" }, { element_index: 1, depth: 1, role: "AXButton", label: "Reload" }, { element_index: 7, depth: 1, role: "AXWebArea", label: "A" }, { element_index: 12, depth: 2, role: "AXLink", label: 'Say "hi" link' }, { element_index: 30, depth: 1, role: "AXMenuBar" }] };
  assert.deepEqual(elementsOf(answer), [{ i: 7, depth: 1, role: "AXWebArea", label: "A" }, { i: 12, depth: 2, role: "AXLink", label: 'Say "hi" link' }]);
  assert.deepEqual(elementsOf(answer, true), [{ i: 1, depth: 1, role: "AXButton", label: "Reload" }]);
  assert.deepEqual(onlyMatch(["key 1", "abcd"], "[a-d]{4}"), "abcd");
  assert.equal(onlyMatch(['Say "hi"', 'Say "hi"'], 'Say "hi"'), 'Say "hi"', "one text twice is one text");
});

test("a browser with no lab run is not driven, except by the lab run that measures it", () => {
  assert.match(unmeasured({ process: "Some Browser", measured: null }, {}), /Some Browser is not measured yet: run node lab\/e2e\.mjs/);
  assert.equal(unmeasured({ process: "Some Browser", measured: null }, { CHROME_CONTROL_UNMEASURED: "1" }), null);
  assert.equal(unmeasured(APPS.chrome, {}), null, "Google Chrome is measured");
});

test("an unmeasured browser is refused before anything is asked of it", () => {
  assert.match(src, /function measured\(\) \{ const why = unmeasured\(APP\); if \(why\) throw new CantRun\(why\); \}/);
  assert.match(src, /APP = APPS\[mine\.app\]; measured\(\);/); assert.match(src, /\n  measured\(\);\n  const mains = /); assert.match(src, /if \(cmd === "launch"\) \{[^\n]*\n\s+measured\(\);/);
});

test("a session's tab is found by its id in any window, the kept window first; a tab in no window is closed", () => {
  // 2026-12-08: the search went by each window's place, Chrome lists windows front to back, and a raised window moved
  // the kept one, so an open tab was called closed and its claim was dropped
  const ws = [{ id: "front", tabs: ["7", "8"] }, { id: "kept", tabs: ["1", "2", "3"] }];
  assert.deepEqual(findTab(ws, "kept", "3"), { win: "kept", index: 3 });
  assert.deepEqual(findTab([...ws].reverse(), "kept", "3"), { win: "kept", index: 3 }, "the order Chrome lists its windows in does not matter");
  assert.deepEqual(findTab(ws, "kept", "8"), { win: "front", index: 2 }, "a tab dragged to another window is found there");
  assert.equal(findTab(ws, "kept", "9"), null, "a tab in no window is closed");
  assert.equal(findTab([], "kept", "3"), null);
  assert.match(src, /\$\{findTab\.toString\(\)\}/, "the Apple Events script asks the same function");
  const show = src.slice(src.indexOf('if (mode === "show" || mode === "goTab" || mode === "where")'), src.indexOf('return JSON.stringify({ prev, index: at.index'));
  assert.match(show, /arrayByApplyingSelector\("id"\)/, "each list of ids is one Apple Event");
  assert.match(show, /const w = ws\.objectWithID\(key\), tab = w\.valueForKey\("tabs"\)\.objectWithID\(url\);/, "the window and the tab are reached by their ids");
  assert.doesNotMatch(show, /objectAtIndex/, "never by their places");
  assert.match(show, /if \(at\.win !== key\) return mode === "show" \? JSON\.stringify\(\{ moved: at\.win \}\)/, "a tab in another window is said, not shown there");
});

test("the tab that comes back when a session's tab closes is the window's own last tab, never a session's tab", () => {
  const kept = { tab_id: "5", home: "1" };
  assert.equal(homeTabOf(kept, "2", []), "2", "the tab on show before the session's tab is the one to come back");
  assert.equal(homeTabOf(kept, "5", []), "1", "the session's own tab is never the one to come back");
  assert.equal(homeTabOf(kept, "6", ["5", "6"]), "1", "another session's tab is never the one to come back");
  assert.equal(homeTabOf(kept, undefined, []), "1");
  assert.equal(homeTabOf({ tab_id: "5" }, "6", ["6"]), null, "none known: none");
});

test("tab: a window that matches none is read once more before it is refused, and none is not called two (2026-12-08)", () => {
  // e2e 2026-12-08: a page still loading matched no window, and the refusal said two windows looked the same
  const strip = [{ title: "Lab" }], w = (id, name) => ({ id, name, tabs: [{ title: "Lab" }] });
  assert.deepEqual(windowsLike([w("1", "Lab"), w("2", "Other")], "Lab", strip).map((x) => x.id), ["1"]);
  assert.equal(windowsLike([w("1", "Lab"), w("2", "Lab")], "Lab", strip).length, 2);
  assert.equal(windowsLike([w("1", "Loading")], "Lab", strip).length, 0);
  const timer = (id, n, m) => ({ id, name: `Lab t${n}`, tabs: [{ title: `Lab t${n}` }, { title: `Mail (${m})` }] }), read = [{ title: "Lab t10" }, { title: "Mail (4)" }];
  assert.deepEqual(windowsLike([timer("1", 9, 3), w("2", "Lab")], "Lab t10", read).map((x) => x.id), ["1"], "a title that counts is the same tab");
  assert.deepEqual(windowsLike([timer("1", 9, 3), timer("2", 10, 4)], "Lab t10", read).map((x) => x.id), ["2"], "an exact match goes first");
  const src = readFileSync(new URL("./chrome-control.mjs", import.meta.url), "utf8");
  assert.match(src, /for \(let look = 0; !like\.length && look < 5; look\+\+\) \{ sleep\(0\.3\); s = snapshot\(t, ask\);/, "more looks before the refusal: a title that counts seconds may move between two reads");
  assert.ok(src.indexOf("if (like.length > 1) refuse(") > 0 && src.indexOf("if (!like.length) refuse(`window ${a} changed while it was read") > 0, "two and none have their own words");
});

test("the page has settled when something real changed, and a clock, a spinner or a loading tab is told apart (2026-12-29)", () => {
  const was = { address: "example.com", lines: ['heading "Orders"', '"timer 9"', 'button "Save"', 'progressindicator "Quota"'] };
  const at = (lines, bar = "Reload", address = "example.com") => movedOf(was, `- [0] AXWindow "x"\n  - [1] AXButton "${bar}"\n  - [2] AXWebArea "x"`, lines, address);
  const same = at([...was.lines]);
  assert.deepEqual([same.changed, same.real, same.loading], [false, false, false], "a progress bar that was there before is no sign of waiting");
  const tick = at(['heading "Orders"', '"timer 10"', 'button "Save"', 'progressindicator "Quota"']);
  assert.deepEqual([tick.changed, tick.real], [true, false], "a clock counts by itself");
  assert.equal(tick.sign, same.sign, "and does not keep the page from coming to rest");
  assert.equal(at([...was.lines, '"Saved"']).real, true);
  assert.equal(at([...was.lines, '"Saving…"']).loading, true);
  assert.equal(at([...was.lines, 'busyindicator']).loading, true);
  assert.equal(at([...was.lines, '"Saving accounts and loans from your bank"']).loading, false, "a sentence that begins like one is not a sign of waiting");
  assert.equal(at([...was.lines], "Stop").loading, true, "the browser shows Stop while a page loads");
  assert.equal(at([...was.lines], "Reload", "example.com/next").real, true);
});

test("the tool has a cua-driver of its own, with a socket path that macOS takes", () => {
  assert.equal(driverOf({ CHROME_CONTROL_HOME: "/Users/someone/.chrome-control" }), "/Users/someone/.chrome-control/driver.sock");
  const long = driverOf({ CHROME_CONTROL_HOME: `/Users/someone/${"deep/".repeat(30)}` });
  assert.ok(long.length <= 103 && long.startsWith("/tmp/chrome-control-"), long);
  assert.match(src, /"serve", "--no-overlay", "--socket", DRIVER/);
  assert.equal(src.split('"--socket", DRIVER').length - 1, 3, "every call, the start and the stop name it");
  assert.match(src, /cua-driver call "\$0" "\$1" --socket "\$2"/);
});

test("the address bar's list is read in both of its forms, and only the row that is exactly the address is taken (2026-12-29)", () => {
  const url = "http://127.0.0.1:8811/two.html", list = (rows, top = "AXWindow [actions=[raise]]") => [`- [0] ${top}`, "  - [1] AXList [actions=[press]]", ...rows.map((x, i) => `    - [${i + 2}] AXStaticText = "${x}" [actions=[press]]`), "- [9] AXMenuBar [actions=[cancel]]", `  - [10] AXStaticText = "${url}" [actions=[press]]`].join("\n");
  assert.equal(listedIn(list([url, `${url} search`]), url), 2);
  assert.equal(listedIn(list([`${url} search`, `${url}?x=1`]), url), null, "a row that only begins like it is a search or another page");
  assert.equal(listedIn(list(["https://example.com"]), "https://example.com/"), 2);
  assert.equal(listedIn(list([`${url} search`, `${url}, press Tab then Enter to Remove Suggestion.`]).replace("    - [3]", '      - [8] AXStaticText = "Remove Suggestion button" [actions=[press]]\n    - [3]'), url), 3, "an address from the history");
  assert.equal(listedIn(list([url, url]), url), null);
  assert.equal(listedIn(list([url], 'AXWindow "Mail" [actions=[raise]]'), url), null, "a window with a title is not the list");
  assert.equal(listedIn(`- [0] AXWindow [actions=[raise]]\n  - [1] AXGroup\n    - [2] AXStaticText = "${url}" [actions=[press]]`, url), null);
  assert.equal(listedIn(`- [0] AXWindow\n  - [1] AXWebArea "Omnibox Popup"\n    - [2] AXStaticText = "${url}, 1 of 2" [actions=[press]]`, url), 2);
  assert.equal(listedIn("", url), null);
});

test("the front guard puts the app back that was in front, follows the person to another app, and ends by itself (2026-12-29)", () => {
  // `front(t)` names the app in front at time t; the guard's own activation overrules it until the browser takes the front again
  const run = (front, { parentEnds = 1, who = "50", first = 10 } = {}) => {
    let t = 0, over = null, last = null; const put = [], told = [];
    const app = (p) => ({ processIdentifier: p, isNil: () => false, bundleIdentifier: p >= 50 ? "the.browser" : "an.app", activateWithOptions: () => { put.push(p); over = p; } });
    const $ = Object.assign((x) => ({ dataUsingEncoding: () => x }), { NSFileHandle: { fileHandleWithStandardOutput: { writeData: (x) => { told.push(x); } } }, NSRunningApplication: { runningApplicationWithProcessIdentifier: app }, NSWorkspace: { sharedWorkspace: { get frontmostApplication() { const p = front(t); if (p !== last) { last = p; over = null; } return app(over ?? p); } } }, NSRunLoop: { currentRunLoop: { runUntilDate: (s) => { t += s; } } }, NSDate: { dateWithTimeIntervalSinceNow: (s) => s }, getppid: () => (t < parentEnds ? 7 : 1) });
    const said = new Function("ObjC", "$", `${FRONT_GUARD}; return run;`)({ import() {}, bindFunction() {}, unwrap: (x) => x, deepUnwrap: (x) => x }, $)([who, "7", String(first), "50"]);
    return { put, said, t, told };
  };
  assert.deepEqual(run((t) => (t < 0.3 ? 10 : 50)).put, [10], "the app that was in front comes back, once");
  assert.deepEqual(run((t) => (t < 0.2 ? 10 : t < 0.5 ? 11 : 50)).put, [11], "the person moved to another app meanwhile: that one comes back");
  const already = run(() => 50, { first: 50 }); assert.deepEqual(already.put, [], "the browser was in front already: nothing is moved"); assert.deepEqual(already.told, ["watching"], "and the command does not wait for nothing");
  assert.deepEqual(run(() => 50).put, [10], "it came forward before this script had started: the app that was in front is known from the command");
  assert.deepEqual(run((t) => (t < 1.2 ? 10 : 50)).put, [10], "a browser that comes forward just after the command is still caught");
  assert.deepEqual(run((t) => (t < 2 ? 10 : 50)).put, [], "later than that it was the person");
  assert.equal(run((t) => (Math.floor(t * 4) % 2 ? 50 : 10), { parentEnds: 99 }).put.length, 3, "a person who insists wins");
  assert.ok(run(() => 10, { parentEnds: 99 }).t <= 91, "it never stays for good");
  assert.deepEqual(run((t) => (t < 0.3 ? 10 : 60), { who: "the.browser" }).put, [10], "a browser that is being started is known by its bundle");
  assert.deepEqual(run((t) => (t < 0.3 ? 10 : 50), { who: "the.browser" }).put, [], "the person's own browser of the same kind ran before: it may come forward");
  const src = readFileSync(new URL("./chrome-control.mjs", import.meta.url), "utf8");
  assert.ok(src.indexOf("guardFront(APP.bundle, before,") > 0 && src.indexOf("guardFront(APP.bundle, before,") < src.indexOf('cua("launch_app"'));
  assert.match(src, /if \(cmd === "open" \|\| cmd === "close-tab" \|\| cmd === "signin" \|\| cmd === "attach" \|\| cmd === "download" \|\| \(flags\.has\("--ui"\)[^\n]*guardFront\(t\.pid, before\);/);
  assert.ok(src.indexOf("guardFront(p.pid, before);") > 0 && src.indexOf("guardFront(p.pid, before);") < src.indexOf("const add = elementOf("), "`tab` is guarded before it presses New Tab");
});

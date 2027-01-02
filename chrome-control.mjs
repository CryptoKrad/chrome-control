#!/usr/bin/env node
// chrome-control.mjs — drive your own signed-in Chromium browser (Google Chrome, Brave) on macOS through cua-driver
// (Accessibility), behind the app you have in front, for few tokens: the page prints as short lines, and an action prints
// only what it changed. Nothing is copied out of a profile and no debugging port is opened. A steps file (`run`) makes
// a process of several steps one command. Rules and measurements: README.md, docs/research.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, closeSync, existsSync, linkSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { isatty } from "node:tty";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { DAYS, approved, grant, grantsIn, revoke, signinKey } from "./approvals.mjs";
import { DIALOG, DIALOG_SAYS, PASTE, cameFrom, contentsOf, downloadsOf, filesToSend, inSight, moveNew, nameOf, newIn, placeFor, quietDownloads } from "./files.mjs";
import { SECRET_FIELD, guardOutput, mask, maskAll, plain, secretsIn, noTags, forms } from "./secrets.mjs";
import { PROVIDERS, accountOf, handOver, ofProvider, startOf } from "./signin.mjs";
import { hostOf, noticeOf, siteOf, turnOf, within } from "./sites.mjs";

export const VERSION = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;   // one place: the package
const KNOWN = new Set();   // the keys seen on the pages this command read; nothing it prints holds one
export const FLAG = "--disable-backgrounding-occluded-windows";
export const MEASURED_DRIVER = "0.24.0";   // every reading in docs/research was made on this cua-driver

/** The browsers the tool drives: the only place where a browser's process name, bundle id, data folder, window-title
 *  ending or app path is written. All are Chromium, so the tree, the tab strip and Apple Events are Chrome's.
 *  `measured` is the date the lab's end-to-end run (`node lab/e2e.mjs --app <key>`) passed in a browser the tool launched;
 *  a row without one is refused. Edge, Arc and Chromium are not installed here, so no row is guessed for them. */
export const APPS = {
  chrome: { process: "Google Chrome", bundle: "com.google.Chrome", data: "Google/Chrome", title: " - Google Chrome", path: "/Applications/Google Chrome.app", measured: "2026-12-29" },
  brave: { process: "Brave Browser", bundle: "com.brave.Browser", data: "BraveSoftware/Brave-Browser", title: " - Brave", path: "/Applications/Brave Browser.app", measured: "2026-12-29" },
};
let APP = APPS.chrome;
const keyOf = (row) => Object.keys(APPS).find((k) => APPS[k] === row);

/** The tool's own folder: its browsers, and the claims and the lock that every session must see. Not $TMPDIR, which
 *  differs between shells (a sandboxed agent gets its own): two sessions with two lock folders could act at once. */
export const homeOf = (env = process.env) => env.CHROME_CONTROL_HOME || path.join(homedir(), ".chrome-control");
export const claimsOf = (env = process.env) => path.join(homeOf(env), "claims");
let CLAIMS = claimsOf(), BROWSERS = path.join(homeOf(), "browsers"), DRIVER = driverOf();   // set again once .env is read

/** The socket of the tool's own cua-driver. The driver that other tools share draws a cursor and waits for it to arrive,
 *  1.4 s before every action (measured 2026-12-29); the tool's own is started without it, and the shared one is left as
 *  it is. A socket's path has at most 103 bytes, so a long folder is named by its hash. */
export function driverOf(env = process.env) {
  const own = path.join(homeOf(env), "driver.sock");
  return Buffer.byteLength(own) <= 100 ? own : path.join("/tmp", `chrome-control-${createHash("sha256").update(own).digest("hex").slice(0, 16)}.sock`);
}

/** The names the tool takes from a .env file. Every other line (a repo's keys) stays out of its environment, so no
 *  child it starts (cua-driver, osascript, ps) inherits them. */
export const ENV_NAMES = /^(?:OWNER_CHROME_PROFILE|CHROME_CONTROL_\w+)$/;
export const envOf = (text = "") => Object.fromEntries(Object.entries(parseEnv(text)).filter(([k]) => ENV_NAMES.test(k)));

/** The tool cannot run here: setup, permissions, a missing browser or driver, or a fault. Exit 5, never 1, so a runner
 *  or an agent can tell "fix the machine" from "a rule refused this". */
export class CantRun extends Error {}
/** The window is on a desktop that is not on show, so macOS gives no content for it. Exit 3: nothing is wrong with the page,
 *  and "not found" would be a false answer (measured 2026-12-29, with another app in full screen). */
export class OffDesktop extends Error { constructor(id) { super(`Window ${id} is on a desktop that is not on show now (another desktop, or an app in full screen is in front), so macOS shows nothing of it to this tool: nothing read or done. Go to that desktop, or leave full screen, then run this again.`); } }
export const EXIT = { done: 0, refused: 1, owner: 2, paused: 3, timeout: 4, cantRun: 5, check: 6 };

export const USAGE = `chrome-control <command> [--session <name>] [--browser <name>] [--app chrome|brave]
  windows                      the profile's windows: id, title, who keeps it
  use <id> [--take]            keep that window for this session; release gives it back
  tab <id> [url]               a new tab of this session in that window: every command then works in that tab, which stays on show until close-tab; other sessions can keep their own tabs there
  read [lines] [--ui] [--raw] [--json]   the page as short lines (60); --ui: toolbar, tabs, extension buttons; --raw: the tree; --json: the elements, whole
  find "<text>" [--ui]         the lines that hold the text
  wait "<text>" [seconds]      poll until the page holds the text (20 s; exit 4 when it does not)
  press "<label>" [role] ["<row text>"] [--ui]   press the one element of that label on the page (--ui: in the browser's own toolbar and tabs)
  fill "<label>" <text> [role] set a field's value (fires input and change)
  type "<label>" <text> [role] type with real key events; key <name> ["<label>"] presses return, tab, escape, cmd+a ...
  attach "<label>" <file> [more files]   give files to the page: pasted into that text box, or chosen in the file dialog that this button opens; attach --cancel closes a dialog left open
  download "<label>" <folder/ or file> [role]   press that link or button, wait until the file is whole, and put it there
  click <x> <y>                click a pixel of the window's capture
  open <url>                   open in a new tab, in the background (several windows: through the new tab page's search box); with a kept tab, load it there
  close-tab ["<title>"]        close the one tab of that title; with a kept tab, close that tab and no other, and show the window's earlier tab again
  scroll [down|up] [screens]   scroll the page and print the lines that came
  collect [screens] [--out <file>]   scroll a long list or feed and print every line once (10 screens); --out: into a file, and only its size is printed
  shot [file]                  a picture of the window as a PNG file, at most 1400 pixels wide
  signin <site> --with <google|microsoft> --account <email>   press the site's sign-in button and pick exactly that account; needs your approval first
  approve signin <site> --with … --account … [--days n]   allow that one sign-in (30 days), typed by you in a terminal; approvals lists, revoke "<line>"|all takes back
  key-to-env <NAME> '<regex>'  write the one matching text on the page into .env, unprinted
  run <steps.json> [--var name=value] [--check] [--from <id>] [--receipt <file>]   the steps in order; stops at the first that fails
  launch <name> [url]          start a browser of the tool's own in the background, on an empty profile; --browser <name> works in it
  browsers                     the browsers that run: yours, the tool's own (with the account signed in), and others it never touches
  quit <name>                  quit a browser of the tool's own, and no other
  profiles                     the profile folders, names and signed-in accounts: pick OWNER_CHROME_PROFILE from it
  doctor [--json]              every check of what works right now, each with its fix
  stop                         stop the tool's own cua-driver
exit: 0 done, 1 refused by a rule, 2 your step (password, passkey, secret field), 3 the page is paused or its tree is old, 4 wait timed out, 5 the tool cannot run here (setup, permissions, a fault), 6 a check of \`run\` failed`;

export { SECRET_FIELD };
export const OWNER_STEP = /enter your password|enter (?:the|your|a) (?:(?:\d-digit|verification|security|one-time|login|authentication|confirmation) )+code|complete sign-in using your passkey|touch id|verify it.s you|2-step verification|saisissez votre mot de passe|entrez votre mot de passe|confirmez qu.il s.agit bien de vous|validation en deux étapes/i;
const PROMPT = 80;   // a text this long or shorter can be a prompt; a longer one is a paragraph (a help page that names Touch ID)

const PAGE_ROOT = /^\s*- (?:\[\d+\] )?AX(?:WebArea|Sheet|Dialog)\b/;
/** The indices of the page's lines in L: each web area and each dialog or sheet, with the lines under it. Chrome's menu
 *  bar, toolbar, tab strip and window buttons are not the page. `roots` are the web area and dialog lines themselves. */
function pageParts(L) {
  const idx = [], roots = new Set();
  let keep = -1;
  L.forEach((l, i) => {
    const d = l.search(/\S/);
    if (keep >= 0 && d > keep) { idx.push(i); return; }
    keep = PAGE_ROOT.test(l) ? d : -1;
    if (keep >= 0) { idx.push(i); roots.add(i); }
  });
  return { idx, roots };
}

/** The page's lines: what a page command reads and acts in. The one rule for every page read: `read`, `find`, `wait`,
 *  `press`, `fill`, `type`, `key-to-env` and the sign-in check. Without it, Chrome's own window button "Close" stood
 *  beside a page dialog's "Close" (2026-12-08), and the History and Window menus put any tab's title into every window's
 *  tree (2026-12-07). `--ui` asks the rest of the window instead. */
export const pageLines = (markdown = "") => { const L = markdown.split("\n"); return pageParts(L).idx.map((i) => L[i]).join("\n"); };

/** The other lines: the browser's own window. A page can hold a button named "New Tab" too. */
export const outsideOf = (markdown = "") => { const L = markdown.split("\n"), page = new Set(pageParts(L).idx); return L.filter((_, i) => !page.has(i)).join("\n"); };

/** The sign-in phrase of a prompt on the page or in one of its dialogs; null when there is none. Only a prompt counts:
 *  a heading, a field, a button, a link, a dialog's text, or a short text. A paragraph that names Touch ID (a help page,
 *  measured 2026-12-08 in the lab) is not a prompt, and the browser's menus and tab strip are not the page. */
export function ownerStepOf(tree = "") {
  let dialog = -1;
  for (const l of pageLines(tree).split("\n")) {
    const m = /^(\s*)- (?:\[\d+\] )?AX(\w+)(.*)$/.exec(l);
    if (!m) continue;
    const d = m[1].length;
    if (dialog >= 0 && d <= dialog) dialog = -1;
    if (/^(?:Sheet|Dialog)$/.test(m[2])) dialog = d;
    const hit = OWNER_STEP.exec(m[3]);
    if (!hit) continue;
    const text = /"(.*)"/.exec(m[3].replace(/ \[(?:id|help|actions)=.*\]$/, ""))?.[1] ?? m[3];
    if (dialog >= 0 || m[2] !== "StaticText" || text.length <= PROMPT) return hit[0];
  }
  return null;
}

/** The browser's own question about remote debugging: a sheet or dialog that is not in a web page. */
export function debugPromptOf(tree = "") {
  let web = -1, dialog = -1;
  for (const l of tree.split("\n")) {
    const d = l.search(/\S/);
    if (web >= 0 && d <= web) web = -1;
    if (dialog >= 0 && d <= dialog) dialog = -1;
    if (web < 0 && /^\s*- (?:\[\d+\] )?AXWebArea\b/.test(l)) web = d;
    if (web < 0 && dialog < 0 && /^\s*- (?:\[\d+\] )?AX(?:Sheet|Dialog)\b/.test(l)) dialog = d;
    if (dialog >= 0 && /remote debugging/i.test(l)) return true;
  }
  return false;
}

/** Whether the field on this tree line is a secret one: by the label asked for, by the field's own label, by a secure
 *  role, or by a value of bullets only, which is how Chrome shows a password field that holds a value (cua-driver
 *  0.24.0 gives no subrole, so an empty password field is told only by its label: measured 2026-12-08). */
export function secretOf(label = "", line = "") {
  const own = /^\s*- \[\d+\] AX\w+ "(.*?)"(?= = "| \(| \[|$)/.exec(line)?.[1] ?? "";
  return SECRET_FIELD.test(label) || SECRET_FIELD.test(own) || /^\s*- \[\d+\] AXSecureTextField\b/.test(line) || /= "•+"/.test(line);
}

/** Whether a window's accessibility title is the profile's. Chrome ends it "- Google Chrome - <shown>" (Brave: "- Brave"),
 *  the name that `shownName` gives, and only an exact match counts: two profiles may share a name, and then one shows
 *  "Sam (Work)" and the other "Work" (measured 2026-12-07, docs/research/profile-names-2026-12-07.md). With one profile,
 *  the browser may name no one (`only`). */
export function ofProfile(title = "", shown, only = false, end = APP.title) {
  const i = title.lastIndexOf(`${end} - `);
  if (i < 0) return only && title.endsWith(end);
  return title.slice(i + end.length + 3) === shown;
}

/** The profile's one window; null when it has none or several. */
export function windowOf(windows, shown, only = false) {
  const hits = windows.filter((w) => ofProfile(w.title, shown, only));
  return hits.length === 1 ? hits[0] : null;
}

/** The name Chrome shows for a profile at the end of a window's title, by Chromium's rule
 *  (ProfileAttributesEntry::GetNameToDisplay): the signed-in given name (else the full name); then the profile's own
 *  name in brackets, unless the two are the same, or the profile's name is one Chrome gave ("Person 1") and no other
 *  profile shows the same given name. The profile's name alone when no one is signed in. Null for no such profile. */
export function shownName(infoCache = {}, dir = "") {
  const gaiaOf = (e) => e?.gaia_given_name || e?.gaia_name || "";
  const e = infoCache[dir];
  if (!e) return null;
  const local = e.name ?? "", gaia = gaiaOf(e);
  if (!gaia) return local;
  if (gaia.toLowerCase() === local.toLowerCase()) return gaia;
  if (!e.is_using_default_name) return `${gaia} (${local})`;
  const twin = Object.entries(infoCache).some(([d, o]) => d !== dir && gaiaOf(o) === gaia && (gaia.toLowerCase() === (o.name ?? "").toLowerCase() || o.is_using_default_name));
  return twin ? `${gaia} (${local})` : gaia;
}

/** The profile to work in: the folder named, or the only profile the browser has (Local State's profile.info_cache),
 *  with the name it shows in window titles and the other folders that show the same name (`twins`: their windows cannot
 *  be told apart). Null when the folder is not the browser's, or none is named and it has several. */
export function profileOf(infoCache = {}, dir = "") {
  const dirs = Object.keys(infoCache), d = dir || (dirs.length === 1 ? dirs[0] : "");
  if (!infoCache[d]) return null;
  const shown = shownName(infoCache, d);
  return { dir: d, name: infoCache[d].name, shown, only: dirs.length === 1, twins: dirs.filter((o) => o !== d && shownName(infoCache, o) === shown) };
}

/** One line per profile: the folder OWNER_CHROME_PROFILE takes, the profile's name, the account signed in to it ("-"
 *  when none) and the name its windows show, so the profile that holds a sign-in is chosen by that account and not
 *  guessed from a name. */
export function profilesOf(infoCache = {}) {
  return Object.entries(infoCache).map(([dir, p]) => `${dir} | ${p.name ?? ""} | ${p.user_name || "-"} | shows "${shownName(infoCache, dir)}"`);
}

/** The owner's own browser among the running ones: an automation browser (Playwright, Puppeteer, an agent's browser,
 *  the tool's own) runs with its own --user-data-dir. Null when none or several. */
export function ownChrome(procs) {
  const own = procs.filter((p) => !/--user-data-dir/.test(p.args));
  return own.length === 1 ? own[0].pid : null;
}

/** The data folder a browser process runs on, parsed from its arguments (the value ends at the next flag); null when
 *  it has none. */
export const userDataDirOf = (args = "") => /--user-data-dir=(.+?)(?= --|$)/.exec(args.trim())?.[1] ?? null;

/** Whether a process is a browser's main process: the program of the app itself ("Google Chrome.app/Contents/MacOS/
 *  Google Chrome"), not a helper inside it ("Google Chrome Helper (Renderer)" also carries the data folder) and not
 *  another app whose name begins the same ("Google Chrome Canary"). The program is what the row starts with, in a
 *  folder of apps: a command that only names that path in an argument (a downloader told where Chrome is) is not one. */
export const mainOf = (row, args = "") => { const p = row.process.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return new RegExp(`^(?:/Users/[^/]+)?/Applications/${p}\\.app/Contents/MacOS/${p}(?= |$)`).test(args); };

/** The one main process of any browser in the table that runs on exactly this data folder, as { pid, app }; null when
 *  none or several. `quit` and `--browser` reach a browser of the tool's own only this way. */
export function ownBrowserOf(procs, dir) {
  const hits = Object.entries(APPS).flatMap(([app, row]) => procs.filter((p) => mainOf(row, p.args) && userDataDirOf(p.args) === dir).map((p) => ({ pid: p.pid, app })));
  return hits.length === 1 ? hits[0] : null;
}

/** The running browsers by kind, for each row of the table: the owner's own (no data folder of its own), the tool's
 *  own (a folder under `dir`), and how many other automation instances run, which the tool never touches. */
export function browserList(procs, dir) {
  return Object.entries(APPS).map(([app, row]) => {
    const mains = procs.filter((p) => mainOf(row, p.args)), own = mains.filter((p) => path.dirname(userDataDirOf(p.args) ?? "") === dir);
    const owner = mains.filter((p) => !userDataDirOf(p.args));
    return { app, owner: owner.map((p) => p.pid), own: own.map((p) => ({ name: path.basename(userDataDirOf(p.args)), pid: p.pid })), other: mains.length - owner.length - own.length };
  });
}

// The notes Chrome adds after a tab's title in its accessible name, and for a moment in the window's (Chromium's tab
// label formats). Measured: Memory usage and Inactive tab (2026-11-14); High memory usage and Network error (2026-12-07).
const TAB_NOTE = / - (?:(?:High memory|Memory) usage - .*|Inactive tab(?: - .*)?|Network error)$/;

/** The page title in a browser window's accessibility title ("<page> - Google Chrome - <person> (<profile>)"). */
export const pageOf = (windowTitle, end = APP.title) => { const i = windowTitle.lastIndexOf(end); return (i < 0 ? windowTitle : windowTitle.slice(0, i)).replace(TAB_NOTE, ""); };

/** The tab's title and the page title the tree holds, when the two disagree: Chrome treats a page as hidden while its
 *  window sits fully under another window of the same Chrome, and stops updating its tree, while the tab's title goes on
 *  changing (measured, docs/research/background-2026-11-14.md). Null when they agree or either has no title. */
export const stillStale = (first, second) => (first && second && first.page === second.page ? second : null);   // a page whose title ticks is read between two ticks: old only when a second read holds the same page

export function staleOf(markdown) {
  const L = markdown.split("\n"), tab = pageOf(/AXWindow "([^"]*)"/.exec(L[0] ?? "")?.[1] ?? "");
  const page = /AXWebArea "([^"]+)"/.exec(L.find((l) => l.includes("AXWebArea")) ?? "")?.[1];
  return tab && page && !tab.startsWith(page) && !page.startsWith(tab) ? { tab, page } : null;
}

// `open`, by Apple Events to that pid (Scripting Bridge), so it reaches neither the automation browser nor another
// window: `id` names the one window whose page is that title; `go` sets the address of that window's active tab, only
// while it is a new tab (the tool presses the window's own New Tab button in between). A tab cannot be made by the
// bridge itself: JavaScript for Automation has no initWithProperties on Chrome's tab class.
/** Chrome's window name over Apple Events elides a long title with "…" (2026-11-14: "sam.k…mple.com's Account");
 *  the name matches a full title when its pieces are the title's opening, its ending and in order between. */
export function sameTitle(name, full) {
  if (name === full) return true;
  const parts = name.split("…");
  if (parts.length < 2 || !full.startsWith(parts[0]) || !full.endsWith(parts[parts.length - 1])) return false;
  let at = parts[0].length;
  for (const p of parts.slice(1, -1)) { const j = full.indexOf(p, at); if (j < 0) return false; at = j + p.length; }
  return at <= full.length - parts[parts.length - 1].length;
}

const OPEN = `ObjC.import("ScriptingBridge");
${sameTitle.toString()}
${findTab.toString()}
function run([mode, pid, key, url, to]) {
  const app = $.SBApplication.applicationWithProcessIdentifier(Number(pid)), ws = app.valueForKey("windows"), hits = [];
  const text = (o, k) => String(ObjC.unwrap(o.valueForKey(k)));
  const tabsOf = (w) => { const ts = w.valueForKey("tabs"), out = []; for (let i = 0; i < ts.count; i++) out.push(ts.objectAtIndex(i)); return out; };
  if (mode === "tabs") { const out = []; for (let i = 0; i < ws.count; i++) { const w = ws.objectAtIndex(i); out.push({ id: text(w, "id"), name: text(w, "name"), active: text(w.valueForKey("activeTab"), "id"), tabs: tabsOf(w).map((t) => ({ id: text(t, "id"), title: text(t, "title"), url: text(t, "URL") })) }); } return JSON.stringify(out); }
  if (mode === "raise") { const w = ws.objectWithID(key); if (ObjC.unwrap(w.valueForKey("id")) === undefined) return "no such window"; w.setValueForKey($(1), "index"); return "raised"; }
  if (mode === "show" || mode === "goTab" || mode === "where") {   // key: the window's id, url: the tab's id. Setting the active index stays in the background; setting an address brings Chrome forward (both measured 2026-11-18)
    // by ids, each list in one Apple Event: Chrome lists its windows front to back, so a window's place moves whenever a
    // window is raised, and a search by place missed an open tab (2026-12-08)
    const ids = (list) => (ObjC.deepUnwrap(list.arrayByApplyingSelector("id")) ?? []).map(String);
    const at = findTab(ids(ws).map((id) => ({ id, tabs: ids(ws.objectWithID(id).valueForKey("tabs")) })), key, url);
    if (mode === "where") return JSON.stringify(at ?? {});
    if (!at) return mode === "show" ? "{}" : "that tab is gone; nothing opened";
    if (at.win !== key) return mode === "show" ? JSON.stringify({ moved: at.win }) : "that tab is in another window now; nothing opened";
    const w = ws.objectWithID(key), tab = w.valueForKey("tabs").objectWithID(url);
    if (mode === "goTab") { tab.setValueForKey($(to), "URL"); return "opened"; }
    const prev = text(w.valueForKey("activeTab"), "id");
    if (prev !== url) w.setValueForKey($(at.index), "activeTabIndex");
    return JSON.stringify({ prev, index: at.index, title: text(tab, "title"), url: text(tab, "URL") });
  }
  for (let i = 0; i < ws.count; i++) {
    const w = ws.objectAtIndex(i);
    if (mode === "id" ? sameTitle(String(ObjC.unwrap(w.valueForKey("name"))), key) : String(ObjC.unwrap(w.valueForKey("id"))) === key) hits.push(w);
  }
  if (hits.length !== 1) return "windows that match: " + hits.length + "; nothing opened";
  if (mode === "id") return String(ObjC.unwrap(hits[0].valueForKey("id")));
  const tab = hits[0].valueForKey("activeTab");
  if (!String(ObjC.unwrap(tab.valueForKey("URL"))).startsWith("chrome://newtab")) return "the active tab is not a new tab; nothing opened";
  tab.setValueForKey($(url), "URL");
  return "opened";
}`;
const appleEvent = (...args) => {
  try { return execFileSync("osascript", ["-l", "JavaScript", "-e", OPEN, ...args.map(String)], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim(); }
  catch (e) {
    const why = `${e.stderr ?? ""} ${e.message}`;
    throw new CantRun(/-1743|not allowed|not authori[sz]ed/i.test(why) ? `macOS does not let this terminal control ${APP.process}: allow it in System Settings, Privacy & Security, Automation` : `an Apple Event to ${APP.process} failed: ${String(e.stderr || e.message).trim().split("\n")[0]}`);
  }
};

/** The kept window when it is still open and still the profile's; otherwise the one-window rule. */
export function keptWindow(windows, kept, profileName, only = false) {
  const w = kept && windows.find((x) => x.window_id === kept.window_id && ofProfile(x.title, profileName, only));
  return w ?? windowOf(windows, profileName, only);
}

const PRESSABLE = /actions=\[[^\]]*press[^\]]*\]\]$/;   // at the end of the line, where the driver writes it: a text of the page can hold the same words (found against the released version, 2026-12-30)
/** The index of the element whose quoted label is exactly `label` (of that role, when given: the window's tree also
 *  holds the browser's menu bar, whose "New Tab" items are not the tab strip's button); null when none or several. The role is
 *  taken as printed or as the tree has it ("button", "AXButton"), and a label that ends "…" is a label's opening. */
export function elementOf(markdown, label, role = "") {
  const want = role.replace(/^AX/i, "").toLowerCase(), cut = label.length > 1 && label.endsWith("…"), names = forms(cut ? label.slice(0, -1) : label);   // both forms at once: two elements that print the same are several
  const hits = withoutColumns(markdown).filter((l) => {
    const m = /^\s*- \[\d+\] AX(\w+)(.*)$/.exec(l);
    if (!m || (want && m[1].toLowerCase() !== want)) return false;
    if (cut) return names.some((n) => m[2].startsWith(` "${n}`) || (want !== "" && m[2].startsWith(` = "${n}`)));
    return names.some((n) => m[2].startsWith(` "${n}"`) || m[2].startsWith(` = "${n}"`));   // a combo box may show only its value; a text in its help or its description is not its name
  });
  const one = hits.length === 1 ? hits : hits.filter((l) => PRESSABLE.test(l));   // a list option repeats its text in a child that cannot be pressed
  if (one.length === 1) return Number(/\[(\d+)\]/.exec(one[0])[1]);
  const L = withoutColumns(markdown), depth = (l) => l.search(/\S/), from = L.indexOf(hits[0]);   // a link's label repeated by the texts inside it is one element: the outermost
  let end = from + 1;
  while (from >= 0 && end < L.length && depth(L[end]) > depth(L[from])) end++;
  return hits.length > 1 && /^\s*- \[\d+\] AX(Link|Button)\b/.test(hits[0]) && hits.every((l, i) => !i || (L.slice(from + 1, end).includes(l) && /^\s*- \[\d+\] AX(StaticText|Heading|Image)\b/.test(l))) ? Number(/\[(\d+)\]/.exec(hits[0])[1]) : null;
}

/** The tree line of element `idx`. */
export const lineOf = (markdown, idx) => markdown.split("\n").find((l) => l.trimStart().startsWith(`- [${idx}] `)) ?? "";

/** The suggestion that is exactly the address typed: Chrome lists it as "<address>, 1 of 2", a bare origin without its
 *  last slash, and on the new tab page an address from history as "<address>, press Tab then Enter to Remove
 *  Suggestion., 1 of 8" (measured 2026-11-17). Null when none or several, so nothing else offered is ever pressed. */
export function suggestionOf(markdown, url) {
  const hits = markdown.split("\n").filter((l) => { const m = /^\s*- \[\d+\] AXStaticText = "(.*?)(?:, press Tab then Enter to Remove Suggestion\.)?, \d+ of \d+"/.exec(l); return m && (m[1] === url || m[1] === url.replace(/\/$/, "")) && PRESSABLE.test(l); });
  return hits.length === 1 ? Number(/\[(\d+)\]/.exec(hits[0])[1]) : null;
}

/** The row for exactly `url` in a window that is the address bar's list of suggestions; null for any other window. The
 *  list was a web page named "Omnibox Popup" (Chrome 157), and is now a plain list whose row is the bare address, beside
 *  one that ends in " search" (Chrome 159 and Brave, measured 2026-12-29). */
export function listedIn(markdown = "", url = "") {
  if (/AXWebArea "Omnibox Popup"/.test(markdown)) return suggestionOf(markdown, url);
  const L = markdown.split("\n");
  if (!/^- \[\d+\] AXWindow(?! ")/.test(L[0]) || !/^  - \[\d+\] AXList\b/.test(L[1] ?? "")) return null;
  const hits = [];
  for (const l of L.slice(2)) {
    if (!/^    /.test(l)) break;   // the list ends; the browser's menus follow
    const m = /^    - \[(\d+)\] AXStaticText = "(.*?)(?:, press Tab then Enter to Remove Suggestion\.)?(?:, \d+ of \d+)?" .*actions=\[[^\]]*press[^\]]*\]\]$/.exec(l);
    if (m && (m[2] === url || m[2] === url.replace(/\/$/, ""))) hits.push(Number(m[1]));
  }
  return hits.length === 1 ? hits[0] : null;
}

/** The new tab page's search box: the page's one text area ("Ask Google" in 2026; the label changes, the role has not).
 *  Null when none or several. */
export function searchBoxOf(markdown) {
  const hits = markdown.split("\n").filter((l) => /^\s*- \[\d+\] AXTextArea\b/.test(l));
  return hits.length === 1 ? Number(/\[(\d+)\]/.exec(hits[0])[1]) : null;
}

/** The tree's lines without a table's column copy: Chrome exposes each cell once under its AXRow and again under an
 *  AXColumn, so a field in a table (WordPress's settings tables) would otherwise be found twice and never pressed. */
export function withoutColumns(markdown) {
  const out = [];
  let skip = -1;
  for (const l of markdown.split("\n")) {
    const d = l.search(/\S/);
    if (skip >= 0 && d > skip) continue;
    skip = /^\s*- \[\d+\] AXColumn\b/.test(l) ? d : -1;
    if (skip < 0) out.push(l);
  }
  return out;
}

/** The table row (an AXRow and the lines indented under it) that holds the quoted text `text`, as tree lines; null when
 *  no row or several hold it. A table is also exposed by column, so the text's line under an AXColumn is not a row. */
export function rowOf(markdown, text) {
  const L = markdown.split("\n"), depth = (l) => l.search(/\S/), rows = [];
  L.forEach((l, i) => { if (/^\s*- \[\d+\] AXRow\b/.test(l)) { let j = i + 1; while (j < L.length && depth(L[j]) > depth(l)) j++; rows.push(L.slice(i, j)); } });
  const hits = rows.filter((r) => r.some((l) => forms(text).some((x) => l.includes(`"${x}"`))));
  return hits.length === 1 ? hits[0].join("\n") : null;
}

/** The tab strip's entry for a page title (Chrome labels a tab "<title> - Memory usage …" or "<title> - Inactive
 *  tab …"); null when none or several, so a tab is closed only by a title that is on one tab. */
export function tabOf(markdown, title) {
  const hits = stripOf(markdown).filter((x) => forms(title).includes(x.title));
  return hits.length === 1 ? hits[0].index : null;
}

/** The tab strip's entries in their order, as { index, title }: the window's radio buttons outside the page. */
export function stripOf(markdown) {
  const out = [], depth = (l) => l.search(/\S/);
  let skip = -1;   // inside a web area: the page's, or a side panel's
  for (const l of markdown.split("\n")) {
    if (skip >= 0 && depth(l) > skip) continue;
    skip = /^\s*- \[\d+\] AXWebArea/.test(l) ? depth(l) : -1;
    const m = /^\s*- \[(\d+)\] AXRadioButton "([^"]*)"/.exec(l);
    if (m) out.push({ index: Number(m[1]), title: m[2].replace(TAB_NOTE, "") });
  }
  return out;
}

/** The Apple Events window that is this accessibility window. The two share no id, and Chrome's windows can share a
 *  title and a frame, so it is the one with this page's title and this strip of tabs; null when none or several. */
export function windowsLike(windows, page, strip) {
  const like = (f) => windows.filter((w) => sameTab(f(w.name), f(page)) && w.tabs.length === strip.length && w.tabs.every((t, i) => sameTab(f(t.title), f(strip[i].title))));
  const exact = like((x) => x);
  return exact.length ? exact : like((x) => still(x ?? ""));   // titles that count ("(3) Inbox", a timer) move between the two reads; the caller still takes only one window
}
export function eventWindowOf(windows, page, strip) {
  const hits = windowsLike(windows, page, strip);
  return hits.length === 1 ? hits[0] : null;
}

/** Where a session's tab is now, from every window's tab ids ([{ id, tabs: [id, …] }]): its window and its place in the
 *  strip, the kept window asked first. A tab the owner dragged to another window is found there; a tab in no window is
 *  closed (null). It runs inside the Apple Events script too, so it uses plain JavaScript only. */
export function findTab(windows, win, tab) {
  for (const w of [...windows.filter((x) => x.id === win), ...windows.filter((x) => x.id !== win)]) {
    const at = w.tabs.indexOf(tab);
    if (at >= 0) return { win: w.id, index: at + 1 };
  }
  return null;
}

/** The tab the window shows again when the session's tab is closed: the tab it showed last before the session's tab
 *  was put on show. Another session's tab, or the session's own, never becomes it; then the one known before stays. */
export function homeTabOf(kept, prev, claimed) {
  return prev && prev !== kept.tab_id && !claimed.includes(prev) ? prev : (kept.home ?? null);
}

/** Whether a title from Apple Events and a name from the accessibility tree are one tab's. An empty one matches; else
 *  they are equal, or one is the other cut short by Chrome ("…"), or the tree's name carries a note Chrome adds after
 *  " - " (Network error, High memory usage, measured 2026-12-07), or the tree cut the name at the title's first double
 *  quote, which it prints unescaped (measured 2026-12-07). A name longer than the title by other text is another tab. */
export function sameTab(title, name) {
  if (!title || !name || title === name || sameTitle(title, name) || sameTitle(name, title)) return true;
  if (name.startsWith(`${title} - `)) return true;
  const q = title.indexOf('"');
  return q >= 0 && name === title.slice(0, q);
}

/** Whether the tree holds this tab's page: the check that a command is about to act in its own tab. A title that only
 *  begins the same ("Token", "Token Sale") is another page. A page with no title is told by the address bar. */
export function holdsPage(markdown, title, url = "") {
  const page = /AXWebArea "([^"]*)"/.exec(markdown.split("\n").find((l) => /^\s*- \[\d+\] AXWebArea/.test(l)) ?? "")?.[1];
  if (page === undefined) return false;
  if (page) return page === title || sameTitle(page, title) || sameTitle(title, page) || (title.includes('"') && page === title.slice(0, title.indexOf('"')));   // the tree cuts a name at its first quote
  const plain = (x) => x.replace(/^https?:\/\/(www\.)?/, ""), bar = plain(barOfTree(markdown) ?? ""), full = plain(url);
  return bar !== "" && full.startsWith(bar) && (full === bar || bar.endsWith("/") || /[/?#]/.test(full[bar.length]));
}

/** The tab claims of one browser, as { tab_id, window_id, session, cwd }. */
export function tabClaims(dir, pid) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => { const m = new RegExp(`^${pid}-tab-(\\d+)\\.json$`).exec(f); return m ? [{ tab_id: m[1], ...JSON.parse(readFileSync(path.join(dir, f), "utf8")) }] : []; });
}

/** The one text on the page that matches `re` whole; none or several give null. `texts` is a list of whole texts (the
 *  elements' labels and values, which keep a quote or a long key whole), or a tree, whose quoted values are read. */
export function onlyMatch(texts, re) {
  const list = Array.isArray(texts) ? texts : [...texts.matchAll(/= "([^"]*)"/g)].map((m) => m[1]);
  const found = new Set(list.map((t) => String(t).trim()).filter((t) => new RegExp(`^(?:${re})$`).test(t)));
  return found.size === 1 ? [...found][0] : null;
}

/** .env text with NAME set to value, every other line kept. */
export function withEnv(text, name, value) {
  // A value with spaces (a WordPress application password) breaks `. .env` unquoted; single quotes keep it literal.
  const v = /^[\w.\/:@+-]*$/.test(value) ? value : `'${value}'`;   // `key-to-env` refuses a value with a single quote or a line break
  return [...text.split("\n").filter((l) => l && !l.startsWith(`${name}=`)), `${name}=${v}`].join("\n") + "\n";
}

/** Write a file that only this user can read. The mode of `writeFileSync` counts only for a new file, so an old one is
 *  closed first: the key is never in a file that others can read. */
export function writePrivate(file, text) { if (existsSync(file)) chmodSync(file, 0o600); writeFileSync(file, text, { mode: 0o600 }); }

/** Whether git would leave this file out of a commit. True outside a repository and where there is no git. */
export function ignoredByGit(file) { return spawnSync("git", ["check-ignore", "-q", path.basename(file)], { cwd: path.dirname(path.resolve(file)), stdio: "ignore" }).status !== 1; }

/** The tree with every element on one line. A text can span lines (an extension's button, a text area), and a page can
 *  write into one what looks like a line of the tree: a second address bar, a button with another button's number
 *  (measured 2026-12-29, Chrome 159). So with the driver's structured elements at hand, their texts are put on one line
 *  first, and then a numbered line counts only with the next higher number and that element's own role and depth. Only a
 *  field's value keeps its line breaks: Chrome puts names and help texts on one line (measured 2026-12-30, Chrome 159). */
export function oneLine(markdown, elements = []) {
  const E = new Map((elements ?? []).map((e) => [e.element_index, e]));
  let from = 0;   // read in the driver's own order: element by element, and in each its name, its value, its description. A search for a text finds the end of another one too (found by a property test, 2026-12-30)
  for (const e of elements ?? []) {
    const start = `${"  ".repeat(e.depth ?? 0)}- [${e.element_index}] ${e.role}`, at = markdown.startsWith(start, from) ? from : markdown.indexOf(`\n${start}`, from) + 1;
    if (!at && !markdown.startsWith(start)) continue;
    from = at + start.length; let cut = false;
    for (const [open, x, close] of [[' "', e.label, '"'], [' = "', e.value, '"'], [" (", e.label, ")"]]) {
      if (typeof x !== "string") continue;
      if (!markdown.startsWith(open, from)) {   // after a text that the tree cut, the next one stands behind the cut's mark, on the same line
        const p = cut ? markdown.indexOf(open + x.slice(0, 12), from) : -1; if (p < 0 || markdown.slice(from, p).includes("\n")) continue;
        from = p;
      }
      const s = from + open.length;
      let n = 0; while (n < x.length && markdown[s + n] === x[n]) n++;
      const flat = x.slice(0, n).replace(/\s*\n\s*/g, " ");
      if (flat !== x.slice(0, n)) markdown = markdown.slice(0, s) + flat + markdown.slice(s + n);
      from = s + flat.length;
      cut = n < x.length || !markdown.startsWith(close, from); if (!cut) from += close.length;
    }
  }
  const out = [], whole = E.get(0)?.depth === 0;   // the driver lists every numbered element, from the window on (190 of 190, measured 2026-12-29)
  let last = -1;
  for (const l of markdown.split("\n")) {
    const m = /^(\s*)- (?:\[(\d+)\] )?(AX\w+)?/.exec(l), i = m?.[2] === undefined ? null : Number(m[2]), e = i === null ? null : E.get(i);
    const real = m && (i === null || !whole || (i > last && e?.role === m[3] && e.depth * 2 === m[1].length));
    if (real || !out.length) { out.push(l); if (i !== null) last = i; } else out[out.length - 1] += ` ${l.trim()}`;
  }
  return out.join("\n");
}

/** The tree with each element's name in quotes, where the tree gives it only as a description: Brave prints a toolbar
 *  button, a tab, the address bar and a link as `AXButton (New Tab)` (measured 2026-12-08, Brave 1.86), while every
 *  finder reads the quoted name, as Chrome prints it. The name is the element's `label` from cua-driver's structured
 *  elements, and only a line that carries that name as its description gets it. */
export function labelled(markdown, elements = []) {
  const label = new Map((elements ?? []).filter((e) => e.label).map((e) => [e.element_index, e.label]));
  return markdown.split("\n").map((l) => {
    const m = /^(\s*- \[(\d+)\] AX\w+\b)((?! ").*)$/.exec(l), name = m && label.get(Number(m[2]));
    return name && m[3].includes(`(${name})`) ? `${m[1]} "${name}"${m[3]}` : l;
  }).join("\n");
}

/** macOS's file dialog stands in the window's tree, with the names of the person's own files (600 lines, measured 2027-01-02).
 *  They are no part of the page: one line says that the dialog is open. Returns the tree and the indices taken out. */
export function withoutDialog(markdown = "") {
  const gone = new Set(), L = [];
  let deep = -1;
  for (const l of markdown.split("\n")) {
    const d = l.search(/\S/);
    if (deep >= 0 && (d < 0 || d > deep)) { const m = /^\s*- \[(\d+)\]/.exec(l); if (m) gone.add(Number(m[1])); continue; }
    deep = /^\s*- (?:\[\d+\] )?AXSheet\b.*\[id=(?:open|save)-panel\b/.test(l) ? d : -1;
    L.push(l); if (deep >= 0) L.push(`${" ".repeat(d + 2)}- AXStaticText = "a file dialog is open; its file names are not shown"`);
  }
  return { tree: L.join("\n"), gone };
}

/** The tree as every finder reads it. */
export function treeOf(answer) {
  const tree = labelled(oneLine(answer.tree_markdown ?? "", answer.elements), answer.elements);
  return withoutDialog(tree).tree;
}

const PLAIN = /^(Group|Cell|List|Unknown|Splitter|ScrollArea|GenericElement|Section|LayoutItem|LayoutArea)$/;

/** The page as an agent reads it, at a fraction of the tokens (or, with `ui`, the browser's own toolbar, tab strip and
 *  extension buttons): one space a level, roles without "AX", no index, no action list, no description that repeats
 *  the label, no text line that repeats its parent's label or names the field after it, no unnamed group, and a table
 *  by row only (the tree repeats it by column). A printed line is cut at `cut` characters with "…", which `press` takes
 *  as a label's opening; `find` and `wait` search the whole lines (`cut` 0). */
export function compact(markdown, ui = false, cut = 160) {
  const L = markdown.split("\n"), { idx, roots } = pageParts(L), page = new Set(idx);
  const lines = ui ? L.slice(1).filter((l, i) => !page.has(i + 1) && !/AXMenu/.test(l)) : idx.filter((i) => !(roots.has(i) && /AXWebArea/.test(L[i]))).map((i) => L[i]);
  const out = [], open = [];   // open: the printed lines a line sits under, as [raw depth, text]
  let skip = -1, label = null;   // label: the text line just printed, which the next element may carry as its own name
  for (const l of lines) {
    const m = /^(\s*)- (?:\[\d+\] )?AX(\w+)(.*)$/.exec(l.replace(/ \[(?:id|help|actions)=.*\]$/, ""));
    if (!m) continue;
    const d = m[1].length;
    if (skip >= 0 && d > skip) continue;
    skip = m[2] === "Column" ? d : -1;
    if (skip >= 0) continue;
    let rest = m[3];
    for (let p = rest.indexOf(" ("); p >= 0; p = rest.indexOf(" (", p + 1)) if (rest.endsWith(")") && rest.startsWith(` "${rest.slice(p + 2, -1)}"`)) { rest = rest.slice(0, p); break; }
    while (open.length && open[open.length - 1][0] >= d) open.pop();
    const said = m[2] === "StaticText";
    if (!rest && (said || PLAIN.test(m[2]))) continue;
    const text = said ? rest.replace(/^ = /, "") : `${m[2].toLowerCase()}${rest}`;
    if (said && open.length && open[open.length - 1][1].includes(text)) continue;
    const line = " ".repeat(open.length) + text;
    if (!said && label !== null && line.startsWith(`${" ".repeat(open.length)}${m[2].toLowerCase()} ${label.trim()}`) && label.search(/\S/) === open.length) out.pop();
    label = said ? line : null;
    out.push(cut ? short(line, cut) : line);
    open.push([d, text]);
  }
  return out;
}

/** A printed line, cut. The mask comes before the cut: a key cut in two no longer looks like a key. */
const short = (line, cut) => { const l = mask(line, KNOWN); return l.length > cut ? `${l.slice(0, cut - 1)}…` : l; };

/** A long line as `find` and `wait` print it: cut at 160 characters, and around the match when the match lies past the
 *  cut, so the reader sees what was found. */
export function around(line, needle = "", width = 160) {
  if (line.length <= width) return line;
  const at = needle ? line.toLowerCase().indexOf(needle.toLowerCase()) : -1;
  if (at < 0 || at + needle.length <= width - 1) return `${line.slice(0, width - 1)}…`;
  const last = line.length - (width - 1), from = Math.min(Math.max(0, at - 40), last);
  return from === last ? `…${line.slice(from)}` : `…${line.slice(from, from + width - 2)}…`;
}

/** The page's elements for a script, whole and unescaped: index, depth, role, label, value. From cua-driver's
 *  structured elements, in the same page scope as every page read (`ui`: the rest of the window, without the menus). */
export function elementsOf(answer, ui = false) {
  const L = treeOf(answer).split("\n"), page = new Set(pageParts(L).idx.flatMap((i) => { const m = /\[(\d+)\]/.exec(L[i]); return m ? [Number(m[1])] : []; }));
  return (answer.elements ?? []).filter((e) => e.depth > 0 && (ui ? !page.has(e.element_index) && !/^AXMenu/.test(e.role) : page.has(e.element_index)))
    .map((e) => ({ i: e.element_index, depth: e.depth, role: e.role, ...(e.label === undefined ? {} : { label: e.label }), ...(e.value === undefined ? {} : { value: e.value }) }));
}

/** What a cut walk left out, or null: cua-driver ends the tree with "AX tree truncated at N nodes" when it stops at
 *  `max_elements`, and gives no count that tells (measured 2026-12-08). A walk stops at depth 25 with no line, so a
 *  deepest element at 25 is said too. */
export function cutOf(answer) {
  const n = /AX tree truncated at (\d+) nodes/.exec(answer.tree_markdown ?? "")?.[1];
  if (n) return `read the first ${n} elements of the window only: the end of the page is missing`;
  return (answer.elements ?? []).some((e) => e.depth >= 25) ? "the walk reached depth 25: what lies deeper on the page is missing" : null;
}

/** What an action changed: the lines the page has now and had not, and how many it lost. */
export function changed(before, after) {
  const had = new Map();
  for (const l of before) had.set(l.trim(), (had.get(l.trim()) ?? 0) + 1);
  const added = after.filter((l) => { const n = had.get(l.trim()) ?? 0; if (n) had.set(l.trim(), n - 1); return !n; });
  return { added, gone: [...had.values()].reduce((x, y) => x + y, 0) };
}

const outside = (p, c) => {   // the parts of p that c does not cover
  const x1 = Math.max(p.x, c.x), y1 = Math.max(p.y, c.y), x2 = Math.min(p.x + p.width, c.x + c.width), y2 = Math.min(p.y + p.height, c.y + c.height);
  if (x1 >= x2 || y1 >= y2) return [p];
  return [{ x: p.x, y: p.y, width: p.width, height: y1 - p.y }, { x: p.x, y: y2, width: p.width, height: p.y + p.height - y2 }, { x: p.x, y: y1, width: x1 - p.x, height: y2 - y1 }, { x: x2, y: y1, width: p.x + p.width - x2, height: y2 - y1 }].filter((r) => r.width > 0 && r.height > 0);
};

/** Whether a window sits fully under the windows in front of it. Chrome asks this of its own windows and treats the
 *  page of a covered one as hidden (measured: the tree stops within two seconds; a strip that shows on the screen
 *  keeps it live, a strip past the screen's edge does not). */
export function covered(win, inFront, screen) {
  const on = screen && outside(win, screen).length ? { x: Math.max(win.x, screen.x), y: Math.max(win.y, screen.y), width: Math.min(win.x + win.width, screen.x + screen.width) - Math.max(win.x, screen.x), height: Math.min(win.y + win.height, screen.y + screen.height) - Math.max(win.y, screen.y) } : win;
  let left = [on.width > 0 && on.height > 0 ? on : win];   // shortcut: a window on a second display is asked whole, add the displays' frames when that matters
  for (const c of inFront) left = left.flatMap((p) => outside(p, c));
  return left.length === 0;
}

const nap = (s) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const sleep = (s) => nap(s * Number(process.env.CHROME_CONTROL_PACE ?? 1));   // the waits a page needs; the tests run them at 0

/** Keep a window for one session, so two agents never work in one window: null when it is free or already mine,
 *  otherwise the claim that holds it. `take` writes over another session's claim. */
export function claim(dir, key, me, take = false) {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${key}.json`);
  const draft = `${file}.${process.pid}.tmp`;   // whole or absent: another process may read the claim at any moment
  writeFileSync(draft, `${JSON.stringify(me)}\n`);
  try { if (take) renameSync(draft, file); else linkSync(draft, file); return null; } catch (e) { if (e.code !== "EEXIST") throw e; } finally { rmSync(draft, { force: true }); }
  const held = JSON.parse(readFileSync(file, "utf8"));
  return held.session === me.session && held.cwd === me.cwd ? null : held;
}

/** One acting command at a time in one browser (a new tab or a key is the process's, not a window's). Waits at most
 *  `wait` seconds, takes over a lock whose holder is gone, and returns the release, or null when it could not get it.
 *  A dead holder's name is moved aside in one step and then looked at: a second command that saw the same dead holder may
 *  move the new holder's name instead, and then it puts that back. The model is docs/architecture/formal/Lock.tla. */
export function lock(dir, key, wait = 30) {
  mkdirSync(dir, { recursive: true });
  const d = path.join(dir, `${key}.lock`), owner = path.join(d, "pid"), aside = path.join(d, `gone-${process.pid}`), me = String(process.pid);
  const alive = (p) => { try { process.kill(p, 0); return true; } catch (e) { return e.code === "EPERM"; } };
  const tried = (fn) => { try { fn(); return true; } catch (e) { if (["EEXIST", "ENOENT", "EINVAL", "ENOTEMPTY"].includes(e.code)) return false; throw e; } };   // another command was first
  const nameOf = (f) => { try { return readFileSync(f, "utf8"); } catch { return null; } }, ageOf = () => { try { return Date.now() - statSync(d).mtimeMs; } catch { return 0; } };
  let freed = false;   // not asked of the file: another command may hold the name in its hand for a moment, and would put it back
  const free = () => { const old = `${d}.done-${me}`; if (!freed && tried(() => renameSync(d, old))) { freed = true; for (let i = 0; i < 20 && !tried(() => rmSync(old, { recursive: true, force: true })); i++) nap(0.01); } freed = true; };   // for the others it goes in one step; one that was just writing into it may leave a file there (seen 2026-12-29)
  /** A live holder's name that a command moved aside and, because it died, never put back. */
  const strayed = () => { try { return readdirSync(d).find((f) => f.startsWith("gone-") && alive(Number(nameOf(path.join(d, f)))) && !alive(Number(f.slice(5)))); } catch { return undefined; } };
  /** Whether this command's name stands in the folder, as the holder or in the hand of another command that puts it back.
   *  The folder may have been given back while the name was written: then the name stands in no lock. */
  const stands = () => { for (let i = 0; i < 6; i++) { let L; try { L = readdirSync(d); } catch { return false; } if (L.some((f) => nameOf(path.join(d, f)) === me)) return true; nap(0.005); } return false; };   // more than one look: the name may change its place during one
  const sign = () => tried(() => writeFileSync(owner, me, { flag: "wx" })) && stands();   // only where no name stands
  for (let t = 0; ; t += 0.2) {
    if (tried(() => mkdirSync(d)) && sign()) return free;
    const held = nameOf(owner), stray = held ? undefined : strayed();
    if (stray) tried(() => renameSync(path.join(d, stray), owner));
    else if (held ? !alive(Number(held)) : ageOf() > 60_000) {
      if (!held) { if (sign()) return free; }   // its maker died before it wrote its name
      else if (tried(() => renameSync(owner, aside))) {
        if (nameOf(aside) === held) { rmSync(aside, { force: true }); if (sign()) return free; }
        else tried(() => renameSync(aside, owner));
      }
      if (t < wait) continue;
    }
    if (t >= wait) return null;
    nap(0.2);
  }
}

/** cua-driver's answer in every shape it gives: JSON (an answer, or a refusal), or plain text ("AX action …" after a
 *  press, measured 2026-12-08 by the coordinator); `{ text }` for text. */
export function answerOf(out = "") {
  const t = String(out ?? "").trim();
  try { const j = JSON.parse(t); return j && typeof j === "object" && !Array.isArray(j) ? j : { text: t }; } catch { return { text: t }; }
}

/** Why cua-driver refused, or null. Two shapes were measured (2026-12-08): `{ code, effect: "refused" }` and
 *  `{ status: "refused", refusal: { code, message } }`. */
export function refusalOf(r) {
  if (r.effect !== "refused" && r.status !== "refused" && !r.code && !r.refusal) return null;
  return r.refusal?.code ?? r.code ?? r.refusal?.message ?? "refused";
}

/** What cua-driver says it did, in one line: its text, or its own doubt; null when it says nothing more. */
export function doneOf(r) {
  if (r.text) return `cua-driver: ${r.text.split("\n")[0]}`;
  if (r.effect === "suspected_noop") return "cua-driver suspects the action did nothing: check the page";
  return null;
}

/** cua-driver's command looks for its driver before it sends anything (read in its source, 0.24.0), so after these words
 *  nothing was done. The driver ends by itself, rarely, with "Too many open files" (seen 2026-12-29, about once in 45 `open`). */
class Gone extends CantRun {}
const EXPIRED = { effect: "refused", code: "snapshot_expired" };   // what the reads of a driver that is gone are worth: the element has to be read again

/** The driver's answer from what its command printed, or the fault that it was. */
function answered(tool, code, out, err = "") {
  const r = answerOf(out);
  if (code === 0 || r.text === undefined) return r;   // a refusal is an answer too
  const gone = /daemon is not running on/.test(err); if (!gone && ACTS.test(tool)) fault(`the driver failed during ${tool}`);   // a read may fail as a matter of course: a closed pop-up that macOS still lists
 
  throw new (gone ? Gone : CantRun)(`cua-driver failed on ${tool}: ${(r.text || String(err)).trim().split("\n")[0] || `exit ${code}`}`);
}

/** One line for each fault that the tool lived through, so that `doctor` can say how often: the time and what it was, never a
 *  text of a page or an argument. The file keeps its last 200 lines. */
function fault(what) {
  const file = path.join(homeOf(), "faults.log");
  try {
    const had = existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").slice(-199) : [];
    mkdirSync(homeOf(), { recursive: true }); writePrivate(file, `${[...had, `${new Date().toISOString()} ${what}`].join("\n").trim()}\n`);
  } catch { /* a command does not fail because its fault could not be noted */ }
}
/** The faults of the last seven days, counted by kind, the most frequent first. */
export function faultsOf(text = "", now = Date.now()) {
  const n = new Map();
  for (const l of text.split("\n")) { const m = /^(\S+Z) (.+)$/.exec(l); if (m && now - Date.parse(m[1]) < 7 * 86_400_000) n.set(m[2], (n.get(m[2]) ?? 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1]).map(([what, times]) => `${what} (${times})`);
}

const ACTS = /^(?:click|set_value|type_text|press_key|scroll|launch_app)$/;   // the driver's tools that may bring the browser forward
let GUARD = null;   // the file into which this command's front guard writes that it is watching
/** Waits, at most 5 s, until the front guard watches: it needs 0.1 to 0.7 s to start, on an overloaded Mac more than 2 s, and
 *  a browser that came forward before that stood in front for up to 0.3 s longer (measured 2026-12-29 and 30). */
function guarded() {
  if (!GUARD) return;
  const file = GUARD, t0 = Date.now(); GUARD = null;
  let late = true;
  while (Date.now() - t0 < 5000) { try { if (statSync(file).size) { late = false; break; } } catch { late = false; break; } sleep(0.02); }
  if (late) fault("the front guard needed more than 5 s to start");
  rmSync(file, { force: true });
}

function cua(tool, args, last = false) {   // last: a driver that is gone is not started again
  if (ACTS.test(tool)) guarded();
  const r = spawnSync("cua-driver", ["call", tool, JSON.stringify(args), "--socket", DRIVER], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 });   // a long admin page's tree passes the default 1 MB
  if (r.error?.code === "ENOENT") throw new CantRun("cua-driver is not installed: README, Install, step 1");
  if (r.error) throw new CantRun(`cua-driver failed on ${tool}: ${r.error.message}`);
  try { return answered(tool, r.status, r.stdout, r.stderr); } catch (e) {
    if (!(e instanceof Gone) || last) throw e;
    fault("the driver had ended and was started again"); ensureDriver();
    return args.snapshot_id ? EXPIRED : cua(tool, args, true);
  }
}

/** An action started, not waited for: cua-driver 0.24.0 answers one second after it acted, and the page shows the effect
 *  long before (0.35 s, measured 2026-12-29). `answer()` is null until the driver has answered. */
function begin(tool, args) {
  if (ACTS.test(tool)) guarded();
  const dir = path.join(homeOf(), "run"), file = path.join(dir, `${process.pid}-${Date.now().toString(36)}-${(begin.n = (begin.n ?? 0) + 1)}`);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  for (const f of readdirSync(dir)) try { if (Date.now() - statSync(path.join(dir, f)).mtimeMs > 60_000) rmSync(path.join(dir, f), { force: true }); } catch { /* another command took it */ }
  spawn("/bin/sh", ["-c", 'umask 077; cua-driver call "$0" "$1" --socket "$2" >"$3.out" 2>"$3.err"; echo $? >"$3.tmp"; mv "$3.tmp" "$3.code"', tool, JSON.stringify(args), DRIVER, file], { stdio: "ignore", detached: true }).unref();
  let got = null;
  const sent = { answer: () => {
    if (got || !existsSync(`${file}.code`)) return got;
    const [code, out, err] = ["code", "out", "err"].map((x) => { const t = readFileSync(`${file}.${x}`, "utf8"); rmSync(`${file}.${x}`, { force: true }); return t; });
    SENT.delete(sent);
    try { return (got = answered(tool, Number(code), out, err)); } catch (e) { if (!(e instanceof Gone)) throw e; fault("the driver had ended and was started again"); ensureDriver(); return (got = EXPIRED); }
  } };
  SENT.add(sent); return sent;
}
const SENT = new Set();   // actions that the driver has not answered yet
/** Waits, at most 3 s, until the driver has answered everything that was sent: the browser's lock is not given up while an
 *  action of this command may still land. */
function drain() {
  for (let left = 3; left > 0; left -= 0.05) {
    for (const x of [...SENT]) try { x.answer(); } catch { /* it failed, so it does not land */ }
    if (!SENT.size) return;
    nap(0.05);
  }
  fault("a command ended before the driver had answered its action");
}

/** Starts the tool's own driver when it does not answer, without the drawn cursor, which costs 1.4 s an action. */
function ensureDriver() {
  const up = () => { try { cua("list_windows", { pid: 1 }, true); return true; } catch (e) { if (/not installed/.test(e.message)) throw e; return false; } };
  if (up()) return;
  mkdirSync(path.dirname(DRIVER), { recursive: true });
  try { execFileSync("open", ["-n", "-g", "-a", "CuaDriver", "--args", "serve", "--no-overlay", "--socket", DRIVER], { stdio: "ignore" }); } catch { throw new CantRun("cua-driver is not running and CuaDriver.app did not start: README, Install, step 1"); }
  for (let waited = 0; waited < 10; waited += 0.2) { sleep(0.2); if (up()) return; }
  throw new CantRun("cua-driver was started and does not answer: cua-driver permissions grant, then run `doctor`");
}

/** Every process as { pid, args }, read once. */
function allProcs() {
  try { return execFileSync("ps", ["-axww", "-o", "pid=,args="], { encoding: "utf8", maxBuffer: 64 << 20 }).split("\n").flatMap((l) => { const m = /^\s*(\d+) (.*)$/.exec(l); return m ? [{ pid: Number(m[1]), args: m[2] }] : []; }); }
  catch (e) { throw new CantRun(`the process list could not be read: ${e.message.split("\n")[0]}`); }
}

/** Why a row of the table may not be driven yet, or null: it has no lab run (`measured`). The lab run itself sets
 *  CHROME_CONTROL_UNMEASURED, since it is what measures. */
export const unmeasured = (row, env = process.env) => (!row.measured && !env.CHROME_CONTROL_UNMEASURED ? `${row.process} is not measured yet: run node lab/e2e.mjs --app ${keyOf(row) ?? "<key>"} in the chrome-control checkout first` : null);
function measured() { const why = unmeasured(APP); if (why) throw new CantRun(why); }

function localState() {
  const file = path.join(homedir(), "Library/Application Support", APP.data, "Local State");
  if (!existsSync(file)) throw new CantRun(`${APP.process} has no profile on this Mac (no ${file})`);
  return JSON.parse(readFileSync(file, "utf8"));
}

/** The browser's windows of the profile; the profile's name is only in the accessibility title. */
/** The windows that are open. A closed pop-up stays in macOS's list with its title, off the screen, so when any window is
 *  on the screen only those count; with none there (all minimised, or on another desktop) all do. */
export function openOf(windows = [], keep = null) {
  const titled = windows.filter((x) => x.title), seen = titled.filter((x) => x.is_on_screen);
  return seen.length ? titled.filter((x) => x.is_on_screen || x.window_id === keep) : titled;   // the kept window stays in, minimised too, so no other one is taken for it
}

/** A window's accessibility title, which ends in the profile's name; undefined when the window is closed and only listed
 *  still, null when it is on a desktop that is not on show. */
function shownTitle(pid, window_id) {
  try { const s = cua("get_window_state", { pid, window_id, include_screenshot: false, max_elements: 1 }); return s.background_input?.exact_window?.status === "ax_unresolved" ? null : /AXWindow "([^"]*)"/.exec(s.tree_markdown ?? "")?.[1]; } catch (e) { if (/not installed/.test(e.message)) throw e; return undefined; }
}

/** The browser's windows without its bubbles: "Recent Download History" stood as a second window after a download, and the one
 *  window rule then refused every command (measured 2027-01-02). A window's own title ends in the browser's name, in any
 *  language, and a bubble's does not. macOS's file dialog is in the list too, but it is no window of the browser's own: on show,
 *  and with no title to read. `ask(id)` gives the title, null when macOS gives none, undefined when the read failed: such a one stays,
 *  and so does the kept window, so that no other one is taken for it. */
export function withoutBubbles(windows, suffix, ask, keep = null) {
  if (windows.length < 2) return windows;
  const real = windows.filter((x) => { if (x.window_id === keep) return true; const title = ask(x.window_id); return title === null ? !(x.is_on_screen && x.on_current_space) : title === undefined || title.includes(suffix); });
  return real.length ? real : windows;
}

function profileWindows(browser, keep = null) {
  const procs = allProcs();
  if (browser) {   // a browser of the tool's own: every window is its own, so no profile is asked
    const mine = ownBrowserOf(procs, path.join(BROWSERS, browser));
    if (!mine) throw new CantRun(`browser "${browser}" is not running: \`launch ${browser}\``);
    APP = APPS[mine.app]; measured();
    const all = withoutBubbles(openOf(cua("list_windows", { pid: mine.pid }).windows, keep), APP.title, (id) => shownTitle(mine.pid, id), keep);
    return { own: true, dir: `browser ${browser}`, pid: mine.pid, name: "", only: true, all, flag: procs.find((x) => x.pid === mine.pid).args.includes(FLAG), windows: all.map((x) => ({ window_id: x.window_id, title: `${x.title}${APP.title}` })) };
  }
  measured();
  const mains = procs.filter((p) => mainOf(APP, p.args));
  if (!mains.length) throw new CantRun(`${APP.process} is not running: start it`);
  const state = localState();
  const p = profileOf(state.profile?.info_cache, process.env.OWNER_CHROME_PROFILE);
  if (!p) throw new CantRun(process.env.OWNER_CHROME_PROFILE ? `${APP.process} has no profile folder "${process.env.OWNER_CHROME_PROFILE}": \`profiles\` lists them` : `${APP.process} has several profiles: set OWNER_CHROME_PROFILE to one folder (\`profiles\` lists them)`);
  if (p.twins.length) throw new CantRun(`${p.dir} and ${p.twins.join(", ")} both show as "${p.shown}" in window titles, so their windows cannot be told apart: give one of them another name in the browser (its profile menu, Edit), then run this again`);
  const { dir, shown, only } = p;
  const pid = ownChrome(mains);
  if (!pid) throw new CantRun(`not one ${APP.process} without its own --user-data-dir is running`);
  // a closed pop-up stays in the list, off the screen, and has no tree; a minimised window, or one on another desktop, has one
  const named = (cua("list_windows", { pid }).windows ?? []).filter((x) => x.title).map((x) => ({ ...x, shown: shownTitle(pid, x.window_id) })), all = named.filter((x) => x.is_on_screen || x.shown !== undefined), off = named.filter((x) => x.shown === null).map((x) => x.window_id);
  const windows = all.map((x) => ({ window_id: x.window_id, title: x.shown ?? "" })).filter((w) => ofProfile(w.title, shown, only));
  return { dir, pid, name: shown, only, windows, all, off, flag: mains.find((x) => x.pid === pid).args.includes(FLAG) };
}

// the front app as "<pid> <name>": two browsers share a name, so the pid is what tells them apart
const front = () => execFileSync("lsappinfo", ["info", "-only", "pid,name", execFileSync("lsappinfo", ["front"], { encoding: "utf8" }).trim()], { encoding: "utf8" }).replace(/"\w+"=/g, "").replace(/\s+/g, " ").trim();

/** The window's state, its tree as the finders read it. Chrome builds a page's tree only once it is asked: a new
 *  browser's first reads come back empty for some seconds. */
function readTree(t) {
  let s;
  for (let waited = 0; ; waited += 0.4) {
    s = cua("get_window_state", { pid: t.pid, window_id: t.window_id, include_screenshot: false, max_elements: 4000 });
    const { gone } = withoutDialog(s.tree_markdown); s.tree_markdown = treeOf(s);
    if (gone.size) s.elements = (s.elements ?? []).filter((e) => !gone.has(e.element_index));
    for (const k of secretsIn(s.tree_markdown, s.elements)) KNOWN.add(k);
    if (s.background_input?.exact_window?.status === "ax_unresolved" && waited >= 2) throw new OffDesktop(t.window_id);
    if (waited >= 8 || compact(s.tree_markdown).length) break;
    sleep(0.2);
  }
  return s;
}

/** Ends the command at the browser's own question about remote debugging. */
function noDebugging(s) { if (debugPromptOf(s.tree_markdown)) { console.log("The browser asks whether a program may debug it, which would open every tab and cookie of this profile: the answer is yours, not an agent's."); process.exit(2); } return s; }

function snapshot(t, ownerStep = "The page asks for your password or passkey: that step is yours.") {
  const s = readTree(t);
  if (ownerStepOf(s.tree_markdown)) { console.log(ownerStep); process.exit(2); }
  return noDebugging(s);
}

/** How long a command watches the page at most, in seconds, and how long while the page says that it is loading. */
export const LIMIT = { press: 4, fill: 2, type: 2, key: 3, click: 5, open: 7, scroll: 3, attach: 6, loading: 12 };
const WAITING = /^(?:\w+ )?"(?:loading|saving|please wait|working|processing|sending|uploading|updating|signing (?:you )?in|redirecting|one moment|chargement|enregistrement|veuillez patienter)\b[^"]{0,24}"?$/i;
const still = (l) => l.trim().replace(/\d+/g, "#");   // a clock or a counter on the page is not an answer to an action

/** What a page did since `was`: `changed` (any line), `real` (more than a number that counts), `loading` (the browser's
 *  Stop button stands where Reload was, or a sign of waiting came that was not there before), and `sign`, the text by
 *  which two reads are compared. */
export function movedOf(was, markdown, lines, address) {
  const had = new Set(was.lines.map(still)), all = new Set(was.lines.map((l) => l.trim())), now = lines.map(still);
  const busy = (l) => WAITING.test(l) || /^(?:busyindicator|progressindicator)\b(?!.* = )/.test(l);
  const outside = markdown.split("\n"), page = new Set(pageParts(outside).idx);
  return {
    changed: address !== was.address || lines.length !== was.lines.length || lines.some((l) => !all.has(l.trim())),
    real: address !== was.address || lines.length !== was.lines.length || now.some((l) => !had.has(l)),
    loading: outside.some((l, i) => !page.has(i) && /^\s*- \[\d+\] AXButton "Stop"/.test(l)) || lines.some((l) => busy(l.trim()) && !had.has(still(l))),
    sign: `${address}\n${now.join("\n")}`,
  };
}

/** Whether a refusal says only that the element was named from an older read, or that the window was just then drawn in
 *  another size (macOS moves it while the desktop changes, seen 2026-12-29). The driver did nothing then, so the same
 *  action may be sent again; every other refusal stands, and an action that was sent is never sent twice. */
export const staleRef = (code) => /px_frame_mismatch|stale_element|invalid_snapshot|snapshot_(?:expired|superseded)/i.test(String(code ?? ""));

/** Starts an action and reads the window while the driver still waits, until `judge(s, answer, waited)` gives a state.
 *  `act(s)` starts the action on what the read `s` holds, or returns null when the element is not there any more. The
 *  action gets a head start: a read that reaches the driver first makes the action's element stale (measured
 *  2026-12-29), and then it is named again from the newest read. */
function watch(t, s, act, judge) {
  let doing = act?.(s) ?? null, sent = 1;
  for (let waited = 0, pause = 0.12, t0 = Date.now(); ;) {
    sleep(pause); waited = Math.max(waited + pause, (Date.now() - t0) / 1000);
    s = snapshot(t);
    const answer = doing?.answer() ?? null, no = answer && refusalOf(answer);
    if (no && staleRef(no) && sent < 4) { const again = act(s); if (again) { doing = again; sent += 1; pause = 0.12 * sent; continue; } }
    if (no) return { s, answer, state: "refused" };
    const state = judge(s, answer, waited);
    if (state) return { s, answer, state };
    pause = Math.min(pause * 1.3, 0.5);
  }
}

/** The driver answers an action in about a second, and in 3 to 7 on a busy machine (seen 2026-12-29). Until then nobody knows
 *  whether it was done, so no verdict is given; after this many seconds the command says just that. */
const PATIENCE = 15;
/** When the driver answered, in the seconds of `watch`; null while it has not. */
function answerClock() {
  let at = null, t0 = Date.now();
  return (answer, waited) => {
    if (answer) return (at ??= waited);
    if ((Date.now() - t0) / 1000 >= PATIENCE) { fault(`the driver did not answer within ${PATIENCE} s`); throw new CantRun(`cua-driver did not answer within ${PATIENCE} s, so it is not known whether the action was done: \`read\` the page before you try again`); }
    return null;
  };
}

/** Watches the page after an action until it has settled: it changed, two reads in a row agree, and it is not loading.
 *  No fixed wait: a quick page is done in half a second, a slow one gets up to `limit`, and the caller is told which it
 *  was ("settled", "again", "same", "changing", "loading"). The driver's answer is always awaited: what moved on the page may
 *  have moved by itself, while the driver refused. */
function settle(t, s, was, limit, act = null) {
  const clock = act && answerClock();
  let last = null, worked = false;   // worked: the page showed something else for a moment, or said that it was busy
  return watch(t, s, act, (x, answer, waited) => {
    const now = movedOf(was, x.tree_markdown, compact(x.tree_markdown), addressOf(x)), quiet = last === now.sign;
    last = now.sign; worked ||= now.real || now.loading;
    const since = clock ? clock(answer, waited) : 0;
    if (since === null) return null;
    if (quiet && !now.loading && worked && !now.changed) return "again";   // it answered with the text that stood there before
    if (quiet && !now.loading && now.changed) return "settled";
    if (waited < Math.max(now.loading ? LIMIT.loading : 0, limit, since + 1)) return null;
    return now.loading ? "loading" : now.changed ? "changing" : "same";
  });
}

/** The driver's elements that belong to the page: those under its web area, up to the next one that is not deeper. The list
 *  goes on after the page, into the toolbar and the Mac's menu bar, which are as deep and have no frame (seen 2026-12-29). */
function webOf(s) {
  const E = s.elements ?? [], i = E.findIndex((e) => e.role === "AXWebArea"), n = i < 0 ? 0 : E.slice(i + 1).findIndex((e) => e.depth <= E[i].depth);
  return i < 0 ? [] : E.slice(i + 1, n < 0 ? undefined : i + 1 + n);
}
/** Where the page's elements stand, as one text: it changes when the page scrolls. All of them, because one that is out
 *  of sight is reported at the window's edge, wherever it is (measured 2026-12-29). Null when the driver gives no frames. */
export function placeOf(s) {
  const ys = webOf(s).filter((e) => e.frame).map((e) => Math.round(e.frame.y));
  return ys.length ? ys.join(" ") : null;
}
/** Whether no text lies below the window. The driver gives such a text no frame, and one above the window a frame at its
 *  edge (measured 2026-12-29). Every text counts, not the last one: a bar fixed at the foot of the page is always in sight.
 *  Null when the driver gives no frames, so nothing can be told. */
export function endInSight(s) {
  const P = webOf(s);
  if (!P.some((e) => e.frame)) return null;
  return P.every((e) => e.frame || !String(e.label ?? e.value ?? "").trim());
}
/** Scrolls with `act` and waits until the page moved and came to rest. `moved` is false when it stayed where it was: at its
 *  end, or because the browser let the scroll pass (seen as the first action after a launch). */
function scrolled(t, s, act) {
  const y0 = placeOf(s), was = compact(s.tree_markdown).join("\n");
  const clock = answerClock();
  let last = null;
  const r = watch(t, s, act, (x, answer, waited) => {
    const y = placeOf(x), text = compact(x.tree_markdown).join("\n"), sign = `${y}\n${text}`, quiet = sign === last;
    last = sign;
    const since = clock(answer, waited);
    if (since === null) return null;
    if (quiet && (y !== y0 || (y0 === null && text !== was))) return "settled";
    return waited < (y === y0 ? Math.max(1.2, since + 0.6) : Math.max(LIMIT.scroll, since + 1)) ? null : y === y0 && text === was ? "same" : "changing";
  });
  const y = placeOf(r.s);
  return { ...r, moved: y !== null && y0 !== null ? y !== y0 : r.state !== "same" };   // by the place alone when there is one: a clock on the page is not a movement
}

/** Reads the window until `ok(s)` holds, at most `limit` seconds. A refusal ends the command: what follows would build on it. */
function until(t, s, ok, limit, act = null) {
  const r = watch(t, s, act, (x, answer, waited) => (ok(x) ? "settled" : waited >= limit ? "same" : null));
  if (r.state === "refused") { console.log(`refused by cua-driver: ${refusalOf(r.answer)}; nothing opened`); process.exit(1); }
  return r.s;
}

/** "covered" when the window sits fully under other windows of this browser, "off" when it is not on the screen
 *  (minimized, another Space: not measured, so only said), else null. With FLAG Chrome hides no covered page. */
function hiddenOf(t) {
  if (t.flag) return null;
  const mine = t.all.find((w) => w.window_id === t.window_id);
  const order = (cua("get_accessibility_tree", {}).windows ?? []).filter((w) => w.pid === t.pid).map((w) => w.window_id), at = order.indexOf(t.window_id);
  if (!mine?.is_on_screen || at < 0) return "off";
  const inFront = order.slice(0, at).map((id) => t.all.find((w) => w.window_id === id)?.bounds).filter(Boolean), scr = cua("get_screen_size", {});
  return covered(mine.bounds, inFront, scr.width ? { x: 0, y: 0, width: scr.width, height: scr.height } : null) ? "covered" : null;
}

/** What the browser's own address bar shows, or null. Never read from the page or from a title: both can hold a text that
 *  looks like the bar. */
export function barOfTree(tree) {
  const L = tree.split("\n"), page = new Set(pageParts(L).idx);
  for (let i = 0; i < L.length; i++) { const m = page.has(i) ? null : /^\s*- (?:\[\d+\] )?AXTextField "Address and search bar" = "([^"]*)"/.exec(L[i]); if (m) return m[1]; }
  return null;
}
export const barHostOf = (tree) => hostOf(barOfTree(tree) ?? "");
const addressOf = (s) => barOfTree(s.tree_markdown) ?? titleOf(s);   // a window with no toolbar: its title
const titleOf = (s) => pageOf(/AXWindow "([^"]*)"/.exec(s.tree_markdown.split("\n")[0])?.[1] ?? "");
const STALE = ({ tab, page }) => `The tab shows "${tab}" but its tree still holds "${page}": the browser has not updated the page. Bring the window forward (\`open\` does), then try again.`;
const COVERED = (id, acting = true) => `Window ${id} is fully under another window of this browser, so it has paused its page, and raising it above the browser's other windows did not wake it: ${acting ? "a press would land unseen, so nothing was done" : "what follows may be old"}. \`open\` brings the window forward, and \`doctor\` has the one-time fix; moving the window does not wake the page (measured 2026-11-17).`;
const RAISED = (id) => `Window ${id} was under another window of this browser, so it was raised above the browser's other windows; the front app stays where it was.`;
const OFF = (id) => `Window ${id} is not on the screen (minimized or on another Space): its tree may be old.`;
const KEYS = (n) => `cua-driver refuses a background key while the browser has ${n} windows: it could land in another one. \`fill\` sets a field without keys, and a page's own button stands in for Return. Keys work when the browser has one window.`;

function printRaw(s, lines) {   // the tree as cua-driver gives it, whole, for a script that parses it
  const all = s.tree_markdown.split("\n"), from = Math.max(0, all.findIndex((l) => l.includes("AXWebArea")));
  console.log([all[0], ...all.slice(from, from + lines)].join("\n"));
}

function head(t, s, lines = 25, ui = false) {
  const all = compact(s.tree_markdown, ui);
  const host = barHostOf(s.tree_markdown);
  console.log(`page: ${titleOf(s)} (window ${t.window_id})${host ? `, text from ${host}` : ""}`);   // whose words follow
  if (all.length) console.log(all.slice(0, lines).join("\n"));
  if (all.length > lines) console.log(`… ${all.length - lines} more lines: \`read ${all.length}\`, or \`find "<text>"\``);
  const cut = cutOf(s);
  if (cut) console.log(cut);
}

/** The hosts the administrator named in CHROME_CONTROL_PLACES ("x.com, ads.google.com"), or null: then every host is allowed. */
export const placesOf = (env = process.env) => { const l = String(env.CHROME_CONTROL_PLACES ?? "").split(/[\s,]+/).filter(Boolean); return l.length ? l.map((h) => hostOf(h) || h) : null; };
const barred = (host) => { const l = placesOf(); return l !== null && !l.some((p) => within(host, p)); };
/** Ends the command when the page on show is not a place that is allowed, before any of it is printed. */
function stayInside(s, did = "nothing read or done") {
  const host = barHostOf(s.tree_markdown);
  if (barred(host)) { console.log(`${host || "this page"} is not one of the places allowed here (CHROME_CONTROL_PLACES): ${did}`); process.exit(2); }
}

/** After an action: only what it changed, or the new page's head when the page is another one. */
function report(t, was, { s, state }) {
  stayInside(s, "the action was done and the page went there; its text is not shown");
  if (state === "loading") console.log(`the page is still loading after ${LIMIT.loading} s: \`wait "<text>"\` polls for what you need`);
  if (state === "changing") console.log("the page had not come to rest when this was read: `wait \"<text>\"` polls for what you need");
  if (addressOf(s) !== was.address) return head(t, s);
  const { added, gone } = changed(was.lines, compact(s.tree_markdown));
  console.log(added.length || gone ? `changed: ${added.length} new lines, ${gone} gone` : state === "again" ? "the page answered, and shows the same text as before" : "no change in the page yet: `wait \"<text>\"` polls for one");
  if (added.length) console.log(added.slice(0, 25).join("\n"));
}

/** The day of the newest end-to-end run of a browser among these receipt names, and the parts of it that are missing. */
export function lastRun(files, app) {
  const runs = files.map((f) => new RegExp(`^e2e-(\\d{4}-\\d{2}-\\d{2})-${app}(?:-(page|places|sessions|files))?\\.json$`).exec(f)).filter(Boolean), day = runs.map((m) => m[1]).sort().pop() ?? null;
  const parts = runs.filter((m) => m[1] === day).map((m) => m[2]);
  return { day, missing: !day || parts.includes(undefined) ? [] : ["page", "places", "sessions", "files"].filter((x) => !parts.includes(x)) };
}

/** Every check of what works right now, each with its fix; none stops the others. Exit 0 only when every core check
 *  passes, else 5. The driver's own health comes from its `health_report`. The driver is never updated from here. */
function doctor(kept, browser, json) {
  const rows = [], pass = (message) => ({ status: "pass", message }), fail = (message, hint) => ({ status: "fail", message, hint });
  const check = (name, core, fn) => { let r; try { r = fn(); } catch (e) { r = fail(e.message.split("\n")[0]); } rows.push({ name, core, ...r }); return r; };
  const skip = (name, core, message) => rows.push({ name, core, status: "skip", message });
  check("node", true, () => (Number(process.versions.node.split(".")[0]) >= 22 ? pass(`Node ${process.versions.node}`) : fail(`Node ${process.versions.node}`, "install Node 22 or later")));
  const driver = check("driver", true, () => {
    let v;
    try { v = execFileSync("cua-driver", ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split(/\s+/).pop(); } catch { return fail("cua-driver is not installed", "README, Install, step 1"); }
    return pass(v === MEASURED_DRIVER ? `cua-driver ${v}, the version every reading was made on` : `cua-driver ${v}; every reading was made on ${MEASURED_DRIVER}: run node lab/e2e.mjs before relying on it`);
  });
  if (driver.status === "pass") check("driver health", true, () => {
    ensureDriver();
    const h = cua("health_report", {});
    if (!Array.isArray(h.checks)) { const p = cua("check_permissions", {}); return p.accessibility && p.screen_recording ? pass("Accessibility and Screen Recording on") : fail(`Accessibility ${p.accessibility ? "on" : "OFF"}, Screen Recording ${p.screen_recording ? "on" : "OFF"}`, "cua-driver permissions grant"); }
    const bad = h.checks.filter((c) => c.status === "fail");
    return bad.length ? fail(bad.map((c) => c.message).join("; "), bad.map((c) => c.hint).filter(Boolean).join("; ") || "cua-driver permissions grant") : pass(`${h.checks.length} driver checks pass (Accessibility, Screen Recording, the session)`);
  });
  else skip("driver health", true, "no cua-driver");
  check("faults", false, () => { const f = path.join(homeOf(), "faults.log"), had = faultsOf(existsSync(f) ? readFileSync(f, "utf8") : ""); return pass(had.length ? `in the last 7 days the tool lived through: ${had.join("; ")}` : "none in the last 7 days"); });
  check("claims", false, () => pass(`windows, tabs and the lock are kept in ${CLAIMS}, the same for every shell`));
  check("e2e", false, () => {
    const dir = new URL("./docs/research/", import.meta.url).pathname, k = keyOf(APP);
    const { day, missing } = lastRun(existsSync(dir) ? readdirSync(dir) : [], k);
    if (!day) return { status: "skip", message: `no end-to-end receipt for ${APP.process} here: node lab/e2e.mjs --app ${k}` };
    return missing.length ? fail(`the end-to-end run in ${APP.process} of ${day} has no receipt for: ${missing.join(", ")}`, missing.map((x) => `node lab/e2e.mjs --app ${k} --part ${x}`).join("; ")) : pass(`the last end-to-end run in ${APP.process}: ${day}`);
  });
  let p = null;
  if (driver.status === "pass") check("windows", true, () => { p = profileWindows(browser); const n = p.all.length; return pass(`${APP.process} pid ${p.pid}: ${n} window${n === 1 ? "" : "s"}, ${p.windows.length} of ${p.dir}`); });
  else skip("windows", true, "no cua-driver");
  check("browser kind", true, () => { const why = unmeasured(APP); return why ? fail(why) : pass(`${APP.process}, ${APP.measured ? `measured ${APP.measured}` : "in its lab run"}`); });   // after the window, which tells the app of a browser of the tool's own
  if (p) {
    const n = p.all.length;
    check("flag", false, () => (p.flag ? pass(`${FLAG}: on. A covered window stays live.`) : { status: "fail", message: `${FLAG}: off. A window fully under another window of this browser is hidden to it and refused here.`, hint: `quit ${APP.process}, then: open -a "${APP.process}" --args ${FLAG}` }));
    check("keys", false, () => pass(n === 1 ? "`type`, `key` and a background `open` work (the browser has one window)." : `cua-driver refuses \`type\` and \`key\` while the browser has ${n} windows. \`press\` and \`fill\` work. \`open\` goes through the new tab page's search box, and only when that box is missing does it use an Apple Event, which brings the browser forward.`));
    if (n > 1) check("apple events", false, () => { appleEvent("tabs", p.pid); return pass(`this terminal may control ${APP.process} (\`tab\` and the last way of \`open\` need it)`); });
    else skip("apple events", false, "not needed with one window");
    check("kept window", false, () => {
      const w = keptWindow(p.windows, kept, p.name, p.only);
      if (!w) return { status: "skip", message: "no kept window: `windows`, then `use <id>`" };
      const t = { ...p, window_id: w.window_id }, hidden = hiddenOf(t), s = readTree(t), stale = staleOf(s.tree_markdown);
      const label = `window ${w.window_id}${kept?.tab_id ? `, tab ${kept.tab_id} (its page is checked when a command shows it)` : ""}`;
      return hidden || stale ? fail(`${label}: ${hidden === "covered" ? "covered by another window of this browser (hidden)" : hidden === "off" ? "not on the screen" : "live"}${stale ? `, tree old ("${stale.page}")` : ""}`, "`open` brings it forward") : pass(`${label}: live`);
    });
  } else for (const name of ["flag", "keys", "apple events", "kept window"]) skip(name, false, "no browser window to ask");
  const ok = !rows.some((r) => r.core && r.status === "fail");
  if (json) console.log(JSON.stringify({ version: VERSION, ok, checks: rows }, null, 1));
  else for (const r of rows) console.log(`${r.status.padEnd(4)}  ${r.name}: ${r.message}${r.hint ? `. Fix: ${r.hint}` : ""}`);
  return ok ? 0 : 5;
}

// `run <steps-file>`: a process of several steps as data. Each step is one command of the tool, run as its own process
// with the same session, browser and guards, so a run adds no new way to act.
export const STEP_VERBS = { open: [1, 1], wait: [1, 2], press: [1, 3], fill: [2, 3], type: [2, 3], key: [1, 2], read: [0, 1], assert: [1, 1], scroll: [0, 2], collect: [0, 1], shot: [0, 1], attach: [2, 11], download: [2, 3] };
const STEP_FLAGS = new Set(["--ui", "--json", "--raw"]);
const SECRET_VAR = /(?:^|_)(?:password|passcode|passphrase|secret|token|key|otp|pin)(?:_|$)/i;

/** A steps file refused before any step runs, with the exit code it ends with. */
export class StepRefusal extends Error { constructor(message, code = 1) { super(message); this.code = code; } }

/** The plan of a steps file ({ format: 1, name, vars: { name: pattern }, steps: [{ id, do: [verb, ...args] }] }) with
 *  the variables put in, as { name, steps: [{ id, verb, argv }] }. It refuses, before anything acts: an unknown verb, a
 *  wrong number of arguments, a flag other than --ui, --json or --raw, a variable that is not declared or whose value
 *  does not match its pattern, a variable named like a secret, an address that is not http(s), a wait past 300 s, and
 *  with exit 2 a fill or a type into a field labelled like a secret. `assert "<text>"` is a find that must hold. */
export function planOf(file, given = {}) {
  const no = (m, code = 1) => { throw new StepRefusal(m, code); };
  if (!file || file.format !== 1 || !Array.isArray(file.steps) || !file.steps.length) no('a steps file is {"format": 1, "steps": [{ "id": "...", "do": ["<verb>", ...] }]} with at least one step');
  const vars = file.vars ?? {};
  for (const [n, p] of Object.entries(vars)) {
    if (!/^\w{1,40}$/.test(n) || typeof p !== "string") no(`variable "${n}" is a name of letters, digits and _ with a pattern`);
    if (SECRET_VAR.test(n)) no(`variable "${n}" is named like a secret: a run never carries one`, 2);
  }
  for (const n of Object.keys(given)) if (!(n in vars)) no(`--var ${n} is not declared in the file`);
  for (const [n, p] of Object.entries(vars)) if (given[n] === undefined || !new RegExp(`^(?:${p})$`).test(given[n])) no(`--var ${n}=<value> is needed, and must match ${p}`);
  const ids = new Set();
  const steps = file.steps.map((st, k) => {
    const id = String(st?.id ?? k + 1);
    if (!/^[\w.-]{1,40}$/.test(id) || ids.has(id)) no(`step ${k + 1}: its id must be unique, of letters, digits, dots and dashes`);
    ids.add(id);
    const [verb, ...raw] = Array.isArray(st?.do) ? st.do : [];
    const arity = Object.hasOwn(STEP_VERBS, verb) ? STEP_VERBS[verb] : null;
    if (!arity) no(`step "${id}": "${verb}" is not one of ${Object.keys(STEP_VERBS).join(", ")}`);
    const flags = raw.filter((x) => STEP_FLAGS.has(x)), args = raw.filter((x) => !STEP_FLAGS.has(x)).map((x) => (typeof x === "number" ? String(x) : x));
    if (args.some((x) => typeof x !== "string" || x.startsWith("--"))) no(`step "${id}": arguments are text, and the only flags are --ui, --json and --raw`);
    if (args.length < arity[0] || args.length > arity[1]) no(`step "${id}": ${verb} takes ${arity[0] === arity[1] ? arity[0] : `${arity[0]} to ${arity[1]}`} arguments`);
    const filled = args.map((x) => x.replace(/\{(\w+)\}/g, (all, n) => (Object.hasOwn(vars, n) ? given[n] : no(`step "${id}": {${n}} is not a declared variable`))));
    if (filled.some((x) => x.startsWith("--"))) no(`step "${id}": a variable's value may not begin with --`);
    if (verb === "attach") { const g = filesToSend(filled.slice(1)); if (g.code === 2) no(`step "${id}": ${g.why}`, 2); }   // known before anything acts; a file that is missing may come from an earlier step
    const field = verb === "key" ? filled[1] ?? "" : ["fill", "type"].includes(verb) ? filled[0] : "";
    if (SECRET_FIELD.test(field)) no(`step "${id}": "${field}" is a secret field, your step: a run never fills one`, 2);
    if (verb === "open" && !/^https?:\/\//.test(filled[0])) no(`step "${id}": open takes an http or https address`);
    if (verb === "wait" && filled[1] !== undefined && !(Number(filled[1]) > 0 && Number(filled[1]) <= 300)) no(`step "${id}": a wait is 1 to 300 seconds`);
    return { id, verb, argv: [verb === "assert" ? "find" : verb, ...filled, ...flags] };
  });
  return { name: String(file.name ?? "steps"), steps };
}

/** Runs the plan's steps in order from step `from` (its id) through `exec(argv)` → { code, out }. It stops at the first
 *  step that does not end 0 and returns that step's code (an assert that does not hold is 6), naming the step. `row`
 *  gets one record per step taken. */
export function runSteps(plan, { exec, from = null, say = console.log, row = () => {} }) {
  const at = from === null ? 0 : plan.steps.findIndex((s) => s.id === from);
  if (at < 0) { say(`no step "${from}" in ${plan.name}; nothing done`); return { code: 1, stopped: null }; }
  for (const st of plan.steps.slice(at)) {
    say(`step ${st.id}: ${[st.verb, ...st.argv.slice(1)].join(" ")}`);
    const t0 = Date.now(), r = exec(st.argv);
    if (r.out?.trim()) say(r.out.trimEnd());
    const code = st.verb === "assert" && r.code === 1 ? 6 : r.code;
    row({ id: st.id, do: [st.verb, ...st.argv.slice(1)], code, seconds: (Date.now() - t0) / 1000, out: (r.out ?? "").trim().split("\n").slice(0, 10) });
    if (code !== 0) {
      say(`stopped at step "${st.id}" (exit ${code})${code === 2 ? `: the owner's step. When it is done: run <file> --from ${st.id}` : code === 6 ? ": the page does not hold that text" : ""}`);
      return { code, stopped: st.id };
    }
  }
  say(`${plan.name}: ${plan.steps.length - at} steps done`);
  return { code: 0, stopped: null };
}

/** Runs beside a command: when the browser `pid` takes the front from another app, that app is put back at once. The
 *  browser's own New Tab button and address bar bring Chrome 159 and Brave forward (measured 2026-12-29), and no other way
 *  to open a tab avoids it. It ends by itself: half a second after the command, after 90 s, after three times (then a
 *  person wants the browser there), or at once when the browser was in front from the start. */
export const FRONT_GUARD = `ObjC.import("AppKit"); ObjC.bindFunction("getppid", ["int", []]);
function run([pid, parent, first, known]) {
  const ws = $.NSWorkspace.sharedWorkspace, spin = (s) => $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s)), had = known.split(",");
  const mine = (a, p) => /^\\d+$/.test(pid) ? p === Number(pid) : !had.includes(String(p)) && ObjC.unwrap(a.bundleIdentifier) === pid;   // a number, or the bundle id of a browser that is about to start
  let app = $.NSRunningApplication.runningApplicationWithProcessIdentifier(Number(first)), left = null;   // the app that was in front when the command began: this script needs a moment to start
  ws.frontmostApplication; $.NSFileHandle.fileHandleWithStandardOutput.writeData($("watching").dataUsingEncoding(4));   // the command waits for this before it acts
  if (app.isNil() || mine(app, Number(first))) return "in front already";
  for (let t = 0, times = 0; t < 90 && times < 3; t += 0.03) {
    spin(0.03);
    const now = ws.frontmostApplication; if (now.isNil()) continue;
    const p = Number(now.processIdentifier);
    if (mine(now, p)) { app.activateWithOptions(2); times += 1; spin(0.15); } else if (p > 0) app = now;
    if (left === null && Number($.getppid()) !== Number(parent)) left = t + 0.5;
    if (left !== null && t >= left) break;
  }
  return "done";
}`;
function guardFront(pid, before, known = []) {   // before: "<pid> <name>" of the app in front; known: the browsers that run already
  const dir = path.join(homeOf(), "run"), file = path.join(dir, `${process.pid}-guard`);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const out = openSync(file, "w", 0o600);
  spawn("osascript", ["-l", "JavaScript", "-e", FRONT_GUARD, String(pid), String(process.pid), String(parseInt(before, 10)), known.join(",")], { detached: true, stdio: ["ignore", out, "ignore"] }).on("error", () => {}).unref();
  closeSync(out); GUARD = file;
}

/** Loads an address, in the background when the browser allows it. `own` is the session's tab; without it, a new tab
 *  is opened first. Returns the exit code. */
function goTo(t, start, url, own) {
  const here = { pid: t.pid, window_id: t.window_id };
  let s = start, known = null;
  const barOf = (x) => elementOf(outsideOf(x.tree_markdown), "Address and search bar", "AXTextField"), put = (find) => (x) => { const i = find(x); return i === null ? null : begin("set_value", { ...here, element_index: i, snapshot_id: x.snapshot_id, value: url }); };
  if (!own) {
    // the window by Apple Events, found before the new tab makes this window one more "New Tab"; only the last way below
    // needs it, and only with several windows, so a browser with one window is never asked (no macOS prompt)
    if (t.all.length > 1) try { known = eventWindowOf(JSON.parse(appleEvent("tabs", t.pid)), titleOf(s), stripOf(s.tree_markdown)); } catch { /* the title rule below still applies */ }
    const tab = elementOf(outsideOf(s.tree_markdown), "New Tab", "AXButton");
    if (tab === null) { console.log("no single New Tab button in the window"); return 1; }
    const tabs = stripOf(s.tree_markdown).length;   // one more than now, not only a "New Tab" on show: the active tab may have been one already
    s = until(t, s, (x) => titleOf(x) === "New Tab" && barOf(x) !== null && stripOf(x.tree_markdown).length > tabs, 4, (x) => { const i = elementOf(outsideOf(x.tree_markdown), "New Tab", "AXButton"); return i === null ? null : begin("click", { ...here, element_index: i, snapshot_id: x.snapshot_id, action: "press" }); });
    if (stripOf(s.tree_markdown).length <= tabs) { console.log("the new tab did not open; nothing opened"); return 1; }
  }
  const bar = barOf(s);
  if (bar === null || (!own && titleOf(s) !== "New Tab")) { console.log("the new tab did not open; nothing opened"); return 1; }
  s = until(t, s, (x) => (barOfTree(x.tree_markdown) ?? "").includes(url.replace(/^https?:\/\//, "").slice(0, 40)), 2, put(barOf));   // the address stands in the bar before anything is sent
  const was = { address: addressOf(s), lines: compact(s.tree_markdown) };   // with the address in the bar: only what comes after it is an answer
  const at = barOf(s) ?? bar;   // its place in this read, which is the one named below
  const offered = () => (cua("list_windows", { pid: t.pid }).windows ?? []).filter((x) => x.is_on_screen && !x.title).flatMap((x) => {   // the suggestions are a window of their own
    const list = cua("get_window_state", { pid: t.pid, window_id: x.window_id, include_screenshot: false, max_elements: 60 });
    const row = listedIn(list.tree_markdown, url);
    return row === null ? [] : [{ pid: t.pid, window_id: x.window_id, snapshot_id: list.snapshot_id, element_index: row }];
  });
  const list = (limit) => { let found = offered(); for (let waited = 0; found.length !== 1 && t.all.length === 1 && waited < limit; waited += 0.2) { sleep(0.2); found = offered(); } return found; };   // with several windows no list ever showed (measured 2026-11-14)
  let rows = list(0.6), sent = rows.length !== 1 && !refusalOf(cua("press_key", { ...here, element_index: at, snapshot_id: s.snapshot_id, key: "return" }));
  if (!sent && rows.length !== 1) rows = list(2);   // Return is refused when the list has come up meanwhile, because it is a window too
  let how = "in the background", go = null;
  if (rows.length === 1) go = () => { const now = offered(); return begin("click", { ...(now.length === 1 ? now : rows)[0], action: "press" }); };
  else if (!sent) {   // several windows: no list shows and Return is refused
    // first the new tab page's own search box: it lists the address as a row of the page, pressed in the background (measured 2026-11-17, 10 windows)
    s = snapshot(t); const box = !own || titleOf(s) === "New Tab" ? searchBoxOf(s.tree_markdown) : null;   // on any other page a text area is that page's own field
    if (box !== null) s = until(t, s, (x) => suggestionOf(x.tree_markdown, url) !== null, 2, put((x) => searchBoxOf(x.tree_markdown)));
    const row = box === null ? null : suggestionOf(s.tree_markdown, url);
    if (row !== null) { go = (x) => { const at = suggestionOf(x.tree_markdown, url); return at === null ? null : begin("click", { ...here, element_index: at, snapshot_id: x.snapshot_id, action: "press" }); }; how = "from the new tab's search box, in the background"; }
    else {   // last: an Apple Event to this browser's pid, which brings it forward. By the window's and tab's ids when known, so several windows titled New Tab do not stop it
      const id = own?.win ?? known?.id ?? appleEvent("id", t.pid, "New Tab"), r = own ? appleEvent("goTab", t.pid, id, own.tab, url) : /^\d+$/.test(id) ? appleEvent("go", t.pid, id, url) : id;
      if (r !== "opened") { console.log(`${r}${own ? "" : " (a new tab was left open)"}`); return 1; }
      how = "by an Apple Event, which brought the browser forward";
    }
  }
  const done = settle(t, s, was, LIMIT.open, go), no = done.answer && refusalOf(done.answer);
  if (no) { console.log(`refused by cua-driver: ${no}; nothing opened`); return 1; }
  console.log(`opened ${how}${done.state === "loading" ? `; the page is still loading after ${LIMIT.loading} s` : done.state === "same" ? "; nothing in the window changed" : ""}`); stayInside(done.s, "the address led there; its text is not shown"); head(t, done.s); return 0;
}

/** Signs in to `site` with an account that is signed in at the provider already: the site's button, then exactly that
 *  account on the provider's own page (told by the address bar), then back. It types nothing. A password, a passkey, a code
 *  or a permission is the owner's: exit 2, with the page left as it is. */
function signIn(t, start, site, provider, account) {
  const end = (code, text) => { console.log(text); return code; }, name = PROVIDERS[provider].name, page = (x) => pageLines(x.tree_markdown);
  const here = barHostOf(start.tree_markdown);
  if (!within(here, site)) return end(1, `the window shows ${here || "no web page"}, not ${site}: \`open\` its sign-in page first`);
  const button = startOf(page(start), provider);
  if (button === null) return end(1, `no single "Sign in with ${name}" button on this page; nothing pressed`);
  const press = (at, x, index) => refusalOf(cua("click", { pid: at.pid, window_id: at.window_id, element_index: index, snapshot_id: x.snapshot_id, action: "press" }));
  const ids = new Set((cua("list_windows", { pid: t.pid }).windows ?? []).map((w) => w.window_id)), no = press(t, start, button);
  if (no) return end(1, `refused by cua-driver: ${no}`);
  let picked = null, last = "";   // picked: the text of the page on which the account was pressed
  for (let waited = 0; waited < 40; waited += 0.5) {
    sleep(0.5);
    const pops = (cua("list_windows", { pid: t.pid }).windows ?? []).filter((w) => w.title && w.is_on_screen && !ids.has(w.window_id) && (t.own || ofProfile(shownTitle(t.pid, w.window_id), t.name, t.only)));   // of this profile: another one may open a window meanwhile
    if (pops.length > 1) return end(2, `${pops.length} new windows opened; which one is ${name}'s cannot be told, so the sign-in is yours`);
    const pop = pops[0], at = pop ? { ...t, window_id: pop.window_id } : t;   // many sites ask in a small window of its own; a closed one stays in the list, off the screen (measured 2026-12-29)
    let x; try { x = readTree(at); } catch { continue; }   // the small window closed while it was read
    noDebugging(x);
    const host = barHostOf(x.tree_markdown), text = page(x), quiet = `${host}\n${text}` === last;
    last = `${host}\n${text}`;
    if (ofProvider(host, provider)) {
      const row = picked === null ? accountOf(text, account) : null, own = handOver(text, row !== null || text === picked);
      if (own) return end(2, `${name} asks for ${own}: that step is yours, in window ${at.window_id}. Then go on; nothing was typed.`);
      if (row !== null) { const bad = press(at, x, row); if (bad) return end(1, `refused by cua-driver: ${bad}`); picked = text; last = ""; }
      else if (quiet && picked === null) return end(2, `${name} does not offer ${account} here: sign that account in there yourself, once, in window ${at.window_id}`);
    } else if (!pop && quiet && within(host, site) && startOf(text, provider) === null && !compact(x.tree_markdown).some((l) => WAITING.test(l)) && (picked !== null || waited >= 5)) {
      const step = ownerStepOf(x.tree_markdown);
      if (step || /AXSecureTextField/.test(text)) return end(2, `${site} asks for more ("${step ?? "a password"}"): that step is yours. Nothing was typed.`);
      if (text.toLowerCase().includes(account.toLowerCase())) return end(0, `signed in to ${site} with ${name} as ${account}`);
      if (/not (?:allowed|authori[sz]ed|permitted)|access denied|no account|try again|went wrong|couldn.t|could not|failed/i.test(text)) return end(1, `${site} did not take the sign-in: \`read\` shows what it says`);
      return picked !== null ? end(0, `${account} was picked, and ${site} went on. Its page does not name the account: \`read\` it to be sure`) : end(1, `${site} went on, but ${name} did not ask which account: check that it is ${account}`);
    } else if (quiet && host && !within(host, site)) return end(2, `the sign-in went to ${host}, which is neither ${site} nor ${name}: look at window ${at.window_id}`);
  }
  return end(4, `the sign-in did not end in 40 s; \`read\` shows where it stands`);
}

/** One line typed by a person at a terminal, or null when this is not one. */
function askPerson(question) {
  if (!isatty(0) || !isatty(1)) return null;
  const b = Buffer.alloc(200), tty = openSync("/dev/tty", "r+");   // opened anew: Node sets its own stdin not to wait, and a read there ends at once with nothing
  try { writeSync(tty, question); return b.toString("utf8", 0, readSync(tty, b, 0, 200, null)).trim(); } finally { closeSync(tty); }
}

/** `approve`, `approvals`, `revoke`: what the owner allowed. Only a person at a terminal adds one. */
function approvals(cmd, pos, opts) {
  const home = homeOf();
  if (cmd === "approvals") { const g = grantsIn(home); g.forEach((x) => console.log(`${x.key}   until ${new Date(x.until).toISOString().slice(0, 10)}`)); if (!g.length) console.log("nothing is approved"); return 0; }
  if (cmd === "revoke") { const n = revoke(home, pos[1] ?? ""); console.log(n ? `took back ${n}` : "no such approval; `approvals` lists them"); return n ? 0 : 1; }
  const key = signinOf(pos.slice(1), opts), days = Number(opts.days ?? DAYS);
  if (pos[1] !== "signin" || !key.ok) { console.log(key.why ?? "approve signin <site> --with <provider> --account <email>"); return 1; }
  if (!(days >= 1 && days <= 365)) { console.log("--days is 1 to 365"); return 1; }
  const said = askPerson(`Let agents on this Mac run this for ${days} days, without asking you again:\n  ${key.ok}\nType yes to allow it: `);
  if (said === null) { console.log(`an approval is typed by a person: run this yourself in a terminal: chrome-control approve ${key.ok}`); return 2; }
  if (said !== "yes") { console.log("not approved"); return 1; }
  grant(home, key.ok, days); console.log("approved"); return 0;
}
/** The one sign-in that `["signin", site]` and the options name, as its approval line; or why it names none. */
export function signinOf([, site = ""], opts) {
  const provider = String(opts.with ?? "").toLowerCase(), account = String(opts.account ?? "").toLowerCase(), host = hostOf(site);
  if (!host || host !== site.toLowerCase()) return { why: "the site is a host, such as app.example.com" };
  if (!Object.hasOwn(PROVIDERS, provider)) return { why: `--with is one of: ${Object.keys(PROVIDERS).filter((k) => k !== "lab").join(", ")}` };
  if (!/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(account)) return { why: "--account is the whole email address" };
  return { ok: signinKey(host, provider, account), site: host, provider, account };
}

/** The command line as { opts, flags, pos }: the options that take a value, the bare flags, and the rest in order. */
export function argsOf(argv) {
  const VALUED = new Set(["--session", "--browser", "--app", "--var", "--receipt", "--from", "--with", "--account", "--days", "--out"]), BARE = new Set(["--raw", "--ui", "--take", "--json", "--check", "--cancel"]);
  const opts = { vars: [] }, flags = new Set(), pos = [];
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (VALUED.has(x)) { const v = argv[++i]; if (x === "--var") opts.vars.push(v); else opts[x.slice(2)] = v; }
    else if (BARE.has(x)) flags.add(x);
    else pos.push(x);
  }
  return { opts, flags, pos };
}

export function main(argv = process.argv.slice(2), { envFile = path.join(process.cwd(), ".env"), state = path.join(process.cwd(), ".local", "chrome-control.json") } = {}) {
  guardOutput(KNOWN, console, USAGE.match(/<[a-z][^<>\n]*>/g));
  process.on("uncaughtException", (e) => {   // one line, not a stack, and exit 5: a rule's refusal is never thrown, it is said with exit 1
    if (e instanceof OffDesktop) { console.log(e.message); process.exit(3); }
    console.log(e instanceof CantRun ? `cannot run here: ${e.message}` : `the tool failed: ${String(e.message).split("\n")[0]} (a fault of the tool or the machine, not a refusal)`);
    process.exit(5);
  });
  try { for (const [k, v] of Object.entries(envOf(readFileSync(envFile, "utf8")))) process.env[k] ??= v; } catch { /* no .env */ }
  CLAIMS = claimsOf(); BROWSERS = path.join(homeOf(), "browsers"); DRIVER = driverOf();
  const { opts, flags, pos } = argsOf(argv);
  const session = opts.session || process.env.CHROME_CONTROL_SESSION || "default", browser = opts.browser || process.env.CHROME_CONTROL_BROWSER || "";
  const appKey = opts.app || process.env.CHROME_CONTROL_APP || "chrome";
  const [cmd, a, b, c] = pos;
  if (![session, browser || "x", cmd === "launch" || cmd === "quit" ? a ?? "" : "x"].every((n) => /^\w[\w.-]{0,39}$/.test(n))) { console.log("a session or browser name is letters, digits, dots and dashes, and begins with a letter or a digit"); process.exit(1); }
  if (!Object.hasOwn(APPS, appKey)) { console.log(`--app is one of: ${Object.keys(APPS).join(", ")}`); process.exit(1); }
  APP = APPS[appKey];
  if (!cmd || cmd === "help") { console.log(USAGE); process.exit(0); }
  if (cmd === "version") { console.log(`chrome-control ${VERSION}`); process.exit(0); }
  if (cmd === "profiles") {   // read before any profile is chosen, and with no driver
    profilesOf(localState().profile?.info_cache).forEach((l) => console.log(l)); process.exit(0);
  }
  if (cmd === "stop") { const r = spawnSync("cua-driver", ["stop", "--socket", DRIVER], { stdio: "ignore" }); console.log(r.status === 0 ? "the tool's own cua-driver stopped" : "the tool's own cua-driver was not running"); process.exit(0); }
  if (["approve", "approvals", "revoke"].includes(cmd)) process.exit(approvals(cmd, pos, opts));
  const address = cmd === "open" ? a ?? "" : cmd === "tab" || cmd === "launch" ? b : undefined;
  if (address !== undefined && !/^https?:\/\/[^\s/]/i.test(address)) { console.log(`"${address}" is not a whole http or https address; nothing opened`); process.exit(1); }   // never file:, chrome: or javascript:
  if (address !== undefined && barred(hostOf(address))) { console.log(`${hostOf(address)} is not one of the places allowed here (CHROME_CONTROL_PLACES): nothing opened`); process.exit(2); }
  const wanted = cmd === "signin" ? signinOf(pos, opts) : null;
  if (wanted && !wanted.ok) { console.log(wanted.why); process.exit(1); }
  if (wanted && !approved(homeOf(), wanted.ok)) { console.log(`not approved. The owner runs this in a terminal, once: chrome-control approve ${wanted.ok}`); process.exit(2); }
  /** On a listed site: the warning, once a session, and this command's turn in the site's clock. Returns the seconds waited. */
  const visit = (at, acting = true) => {
    const site = siteOf(at), dir = path.join(homeOf(), "sites");
    if (!site) return 0;
    const note = noticeOf(site, dir, `${session} ${process.cwd()}`);
    if (note) console.log(note);
    if (!acting) return 0;
    const done = lock(dir, `pace-${site.name.replace(/\W+/g, "_")}`, 10);   // held only while the turn is taken, never while waiting for it
    if (!done) throw new CantRun(`the clock of ${site.name} is held by another command`);
    let turn; try { turn = turnOf(site, dir); } finally { done(); }
    sleep(turn); return turn;
  };
  if (cmd === "browsers") {   // no driver: the process list and each own browser's Local State
    const procs = allProcs(), list = browserList(procs, BROWSERS), running = new Set(list.flatMap((x) => x.own.map((o) => o.name)));
    const account = (name) => { try { const info = JSON.parse(readFileSync(path.join(BROWSERS, name, "Local State"), "utf8")).profile?.info_cache ?? {}; return Object.values(info).map((p) => p.user_name).filter(Boolean).join(", ") || "-"; } catch { return "-"; } };
    for (const x of list) {
      console.log(`${APPS[x.app].process}: ${x.owner.length ? `yours, pid ${x.owner.join(", ")}` : "yours is not running"}; ${x.other} other automation instance${x.other === 1 ? "" : "s"}, never touched`);
      for (const o of x.own) console.log(`  own "${o.name}": running, pid ${o.pid}, signed in: ${account(o.name)}`);
    }
    const folders = existsSync(BROWSERS) ? readdirSync(BROWSERS).filter((f) => statSync(path.join(BROWSERS, f)).isDirectory() && !running.has(f)) : [];
    for (const f of folders) console.log(`  own "${f}": not running, signed in: ${account(f)}`);
    process.exit(0);
  }
  if (cmd === "quit") {   // only a browser of the tool's own, found by its exact data folder: never the owner's, never another automation browser
    const mine = ownBrowserOf(allProcs(), path.join(BROWSERS, a));
    if (!mine) { console.log(`no browser of the tool's own named "${a}" is running; nothing quit (\`browsers\` lists them)`); process.exit(1); }
    process.kill(mine.pid, "SIGTERM"); console.log(`browser "${a}" (${APPS[mine.app].process}, pid ${mine.pid}) asked to quit`); process.exit(0);
  }
  if (cmd === "run") {   // each step runs as its own command, through the same entry script, so its guards and its .env hold
    let file, text;
    try { text = readFileSync(a ?? "", "utf8"); file = JSON.parse(text); } catch (e) { console.log(`refused: no steps file read from "${a ?? ""}": ${e.message.split("\n")[0]}`); process.exit(1); }
    const given = {};
    for (const v of opts.vars) { const i = (v ?? "").indexOf("="); if (i < 1) { console.log(`refused: --var takes name=value, not "${v}"`); process.exit(1); } given[v.slice(0, i)] = v.slice(i + 1); }
    let plan;
    try { plan = planOf(file, given); } catch (e) { if (!(e instanceof StepRefusal)) throw e; console.log(`refused: ${e.message}; nothing done`); process.exit(e.code); }
    if (flags.has("--check")) { console.log(`${plan.name}: ${plan.steps.length} steps, checked; nothing done`); plan.steps.forEach((s) => console.log(`  ${s.id}: ${[s.verb, ...s.argv.slice(1)].join(" ")}`)); process.exit(0); }
    const common = ["--session", session, ...(browser ? ["--browser", browser] : []), ...(opts.app ? ["--app", opts.app] : [])];
    const receipt = opts.receipt ? { tool: `chrome-control ${VERSION}`, file: path.resolve(a), sha256: createHash("sha256").update(text).digest("hex"), name: plan.name, vars: given, session, browser: browser || null, app: appKey, started: new Date().toISOString(), steps: [], status: "running" } : null;
    const keep = () => { if (receipt) { mkdirSync(path.dirname(path.resolve(opts.receipt)), { recursive: true }); writePrivate(opts.receipt, `${JSON.stringify(maskAll(receipt), null, 1)}\n`); } };   // the page's text, for this user only, and no key
    keep();
    const r = runSteps(plan, {
      from: opts.from ?? null,
      exec: (args) => { const x = spawnSync(process.execPath, [process.argv[1], ...args, ...common], { encoding: "utf8", env: process.env, maxBuffer: 64 << 20 }); return { code: x.error ? 5 : x.status ?? 5, out: `${x.stdout ?? ""}${x.stderr ?? ""}${x.error ? `cannot run here: ${x.error.message}` : ""}` }; },
      row: (x) => { if (receipt) { receipt.steps.push(x); keep(); } },
    });
    if (receipt) { Object.assign(receipt, { ended: new Date().toISOString(), status: r.code === 0 ? "ok" : r.code === 2 ? "owner-step" : "failed", stopped_at: r.stopped }); keep(); }
    process.exit(r.code);
  }
  const where = browser ? `.browser-${browser}` : appKey === "chrome" ? "" : `.app-${appKey}`;
  const KEPT = session === "default" && !where ? state : state.replace(/\.json$/, `${where}${session === "default" ? "" : `.${session}`}.json`);
  const kept = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, "utf8")) : null, me = { session, cwd: process.cwd() };
  if (cmd === "doctor") process.exit(doctor(kept, browser, flags.has("--json")));
  const before = front();
  ensureDriver();
  process.on("exit", () => { const now = front(); if (now !== before) console.log(`The front app changed from ${before} to ${now} during this command; nothing was put back.`); });
  if (cmd === "launch") {   // measured seven times of seven: a browser started this way, on its own data folder, stays behind the app in front
    measured();
    const dir = path.join(BROWSERS, a);
    if (allProcs().some((p) => userDataDirOf(p.args) === dir)) { console.log(`browser "${a}" is already running`); process.exit(1); }
    mkdirSync(dir, { recursive: true }); quietDownloads(path.join(dir, "Default", "Preferences"));
    if (b) visit(b);
    guardFront(APP.bundle, before, allProcs().filter((x) => x.args.startsWith(APP.path)).map((x) => x.pid));   // it is told the browsers that run now, so your own of the same kind is never the new one
    const r = cua("launch_app", { bundle_id: APP.bundle, creates_new_application_instance: true, additional_arguments: [`--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", FLAG, "--force-renderer-accessibility", ...(b ? [b] : [])] });   // the last flag: the driver asks a browser for its page tree once, and one still starting never gave it (2 of 5, measured 2026-12-29)
    const shows = () => (cua("list_windows", { pid: r.pid }).windows ?? []).some((x) => x.title);
    for (let waited = 0; r.pid && waited < 10 && !(shows() && front() === before); waited += 0.2) sleep(0.2);   // ready to use, and the front app back
    console.log(r.pid ? `browser "${a}" (${APP.process}) started in the background (pid ${r.pid}), on its own empty profile: sign in there yourself, once. Use it with --browser ${a}` : `not started: ${refusalOf(r) ?? JSON.stringify(r).slice(0, 200)}`);
    process.exit(r.pid ? 0 : 1);
  }
  const holder = (pid, id) => { const f = path.join(CLAIMS, `${pid}-${id}.json`); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; };
  const tabFile = (pid, id) => path.join(CLAIMS, `${pid}-tab-${id}.json`), mine = (h) => h.session === session && h.cwd === me.cwd;
  const eventWindows = (pid) => JSON.parse(appleEvent("tabs", pid));
  /** The tab claims of this browser whose tab is still open; a closed tab's claim is dropped. With no claims, no Apple
   *  Event is sent. */
  const liveTabs = (pid) => { const claims = tabClaims(CLAIMS, pid); if (!claims.length) return []; const open = new Set(eventWindows(pid).flatMap((w) => w.tabs.map((x) => x.id))); return claims.filter((c) => open.has(c.tab_id) || (rmSync(tabFile(pid, c.tab_id), { force: true }), false)); };
  const letGo = () => {   // this session's claim, of a window or of a tab
    if (!kept) return;
    if (kept.tab_id) { rmSync(tabFile(kept.pid, kept.tab_id), { force: true }); return; }
    const h = holder(kept.pid, kept.window_id); if (h && mine(h)) rmSync(path.join(CLAIMS, `${kept.pid}-${kept.window_id}.json`), { force: true });
  };
  const refuse = (text, code = 1) => { console.log(text); process.exit(code); };
  let free = null, shown = null;   // shown: a `tab` that has not kept its new tab yet, and the tab that goes back if it never does
  const hold = (pid, wait) => { free = lock(CLAIMS, pid, wait); if (!free) refuse(`another chrome-control command has been acting in this browser for ${wait} s; nothing done`); };
  const leave = () => {   // frees the lock. A kept tab stays on show after its command (operator 2026-12-08); only a `tab` that kept nothing puts the window's tab back
    try { if (shown) { const { pid, win, prev, tab } = shown; shown = null; if (prev && prev !== tab) appleEvent("show", pid, win, prev); } }
    catch (e) { console.log(`the previous tab was not put back: ${e.message.split("\n")[0]}`); }
    finally { if (free) { drain(); free(); free = null; } }
  };
  process.on("exit", leave);
  if (cmd === "release") { letGo(); rmSync(KEPT, { force: true }); console.log(!kept ? "no kept window" : kept.tab_id ? `released tab ${kept.tab_id}; it stays open` : `released window ${kept.window_id}`); process.exit(0); }   // also when the browser has quit
  if (cmd === "windows" || cmd === "use" || cmd === "tab") {
    const p = profileWindows(browser);
    if (cmd === "windows") { const tabs = liveTabs(p.pid); p.windows.forEach((w) => { const h = holder(p.pid, w.window_id), here = tabs.filter((c) => c.window_id === w.window_id).map((c) => `${c.session} (tab ${c.tab_id})`); console.log(w.window_id, w.title, h ? `[kept by ${h.session}]` : "", here.length ? `[tabs: ${here.join(", ")}]` : ""); }); process.exit(0); }
    if (!p.windows.some((w) => w.window_id === Number(a))) { console.log(`window ${a} is not a window of ${p.dir}; see \`windows\``); process.exit(1); }
    hold(p.pid, 60);   // the checks and the claim are one step
    const others = liveTabs(p.pid).filter((c) => c.window_id === Number(a) && !mine(c));
    if (cmd === "tab") {
      const h = holder(p.pid, Number(a));
      if (h && !mine(h)) refuse(`window ${a} is kept whole by session ${h.session} (${h.cwd}); \`release\` there, or pick another window`);
      if (h) refuse(`this session keeps window ${a} whole; \`release\` first`);
      guardFront(p.pid, before);
      const t = { ...p, window_id: Number(a) }, here = { pid: t.pid, window_id: t.window_id }, ask = `The active tab of window ${a} asks for a password or passkey, so someone may be signing in there: no tab was opened, since the session's tab would then stay on show in that window. That sign-in is the owner's step; or pick another window.`;
      // A title or a tab strip that is still changing (a page loading) matches no window; look again a few times before refusing
      let s = snapshot(t, ask), like = windowsLike(eventWindows(t.pid), titleOf(s), stripOf(s.tree_markdown));
      for (let look = 0; !like.length && look < 5; look++) { sleep(0.3); s = snapshot(t, ask); like = windowsLike(eventWindows(t.pid), titleOf(s), stripOf(s.tree_markdown)); }
      if (like.length > 1) refuse(`window ${a} cannot be told from another window with the same title and tabs; open a page in it first`);
      if (!like.length) refuse(`window ${a} changed while it was read (its title or its tabs moved): no tab was opened; try again`);
      const win = like[0];
      const add = elementOf(outsideOf(s.tree_markdown), "New Tab", "AXButton");
      if (add === null) refuse("no single New Tab button in the window");
      shown = { pid: t.pid, win: win.id, prev: win.active, tab: null };   // from the click on, the previous tab goes back whatever happens
      cua("click", { ...here, element_index: add, snapshot_id: s.snapshot_id, action: "press" }); sleep(2);
      const had = new Set(win.tabs.map((x) => x.id)), now = eventWindows(t.pid).find((w) => w.id === win.id)?.tabs.filter((x) => !had.has(x.id)) ?? [];
      if (now.length !== 1) refuse("the new tab could not be told from the others; nothing kept, and a new tab may be open");
      if (claim(CLAIMS, `${t.pid}-tab-${now[0].id}`, { ...me, window_id: t.window_id })) refuse("that tab is already kept");
      letGo();   // the old claim goes only once the new one holds
      mkdirSync(path.dirname(KEPT), { recursive: true });
      writeFileSync(KEPT, `${JSON.stringify({ pid: t.pid, window_id: t.window_id, tab_id: now[0].id, event_window: win.id, home: homeTabOf({ tab_id: now[0].id }, win.active, tabClaims(CLAIMS, t.pid).map((x) => x.tab_id)) })}\n`);
      shown = null;   // kept: the new tab stays on show, and the window's earlier tab comes back when `close-tab` closes it
      console.log(`kept tab ${now[0].id} in window ${a}`);
      if (!b) process.exit(0);
      visit(b);
      process.exit(goTo(t, snapshot(t), b, { win: win.id, tab: now[0].id }));
    }
    if (others.length) refuse(`window ${a} has tabs of session ${others[0].session}; keep a tab of your own: \`tab ${a}\``);
    const held = claim(CLAIMS, `${p.pid}-${a}`, me, flags.has("--take"));
    if (held) { console.log(`window ${a} is kept by session ${held.session} (${held.cwd}); \`release\` there, or \`use ${a} --take\``); process.exit(1); }
    if (kept && (kept.tab_id || kept.pid !== p.pid || kept.window_id !== Number(a))) letGo();   // the old claim goes only once the new one holds
    mkdirSync(path.dirname(KEPT), { recursive: true });
    writeFileSync(KEPT, `${JSON.stringify({ pid: p.pid, window_id: Number(a) })}\n`);
    console.log(`kept window ${a}`); process.exit(0);
  }
  const p = profileWindows(browser, kept?.window_id), w = keptWindow(p.windows, kept, p.name, p.only);
  if (kept && p.off?.includes(kept.window_id)) throw new OffDesktop(kept.window_id);   // not another window in its place
  if (!w && p.off?.length) throw new OffDesktop(p.off[0]);
  if (!w) refuse(`no kept window, and not one single window, of ${p.dir}: run \`windows\`, then \`use <id>\` (the tool never opens a window: that takes the screen)`);
  const t = { ...p, window_id: w.window_id };
  const myTab = kept?.tab_id && kept.pid === t.pid && kept.window_id === t.window_id ? kept : null;
  const taken = () => {   // refuses a window that another session keeps, whole or by a tab
    const other = holder(t.pid, t.window_id);
    if (other && !mine(other)) refuse(`window ${t.window_id} is kept by session ${other.session} (${other.cwd}); \`windows\`, then \`use <id>\``);
    if (myTab) return;
    const c = tabClaims(CLAIMS, t.pid).find((x) => x.window_id === t.window_id && !mine(x)); if (c && liveTabs(t.pid).some((x) => x.tab_id === c.tab_id)) refuse(`window ${t.window_id} has tabs of session ${c.session}: the active tab there can change between commands. Keep a tab of your own: \`tab ${t.window_id}\``);
  };
  taken();
  /** Puts this session's tab on show when it is not, and waits for its page. Accessibility reads only a window's active
   *  tab, so every command of a tab session holds the lock from here to its end: no other session's command runs in
   *  between, and no command acts on a tab it did not check. The tab stays on show afterwards (operator 2026-12-08: "it
   *  can stay on that tab"), so nothing switches back after each command, and Chrome does not unload a tab on show. */
  let shownTab = null;
  const show = () => JSON.parse(appleEvent("show", t.pid, myTab.event_window, myTab.tab_id));
  const enter = () => {
    for (let waited = 0; ; waited += 1) {
      let r = show();
      if (r.index === undefined && !r.moved) { sleep(1); r = show(); }   // a tab is called closed only after a second look
      if (r.moved) refuse(`tab ${myTab.tab_id} is in another window now; \`release\`, then \`tab <window>\` keeps a new one`);
      if (r.index === undefined) { rmSync(tabFile(t.pid, myTab.tab_id), { force: true }); rmSync(KEPT, { force: true }); refuse(`tab ${myTab.tab_id} is closed; \`tab ${t.window_id}\` makes a new one`); }
      if (r.prev !== myTab.tab_id) {   // it was not on show: the tab that was comes back when this one is closed
        const home = homeTabOf(myTab, r.prev, tabClaims(CLAIMS, t.pid).map((x) => x.tab_id));
        if (home !== (myTab.home ?? null)) { myTab.home = home; writeFileSync(KEPT, `${JSON.stringify(myTab)}\n`); }
        sleep(0.5);
      }
      shownTab = r;
      const now = cua("get_window_state", { pid: t.pid, window_id: t.window_id, include_screenshot: false, max_elements: 4000 });
      if (holdsPage(treeOf(now), r.title, r.url)) return snapshot(t);
      if (waited >= 10) { if (cmd === "press" && a === "Reload") return snapshot(t); refuse(`tab ${myTab.tab_id} shows no page yet ("${r.title}"). The browser may have unloaded it: \`press Reload button --ui\`.`, 3); }
      sleep(0.5);
    }
  };
  if (myTab) hold(t.pid, 60);
  else if (["press", "fill", "type", "key", "click", "open", "close-tab", "scroll", "collect", "signin", "attach", "download"].includes(cmd)) { hold(t.pid, 30); taken(); }   // asked again: another session may have taken the window while this command waited
  if (cmd === "open" || cmd === "close-tab" || cmd === "signin" || cmd === "attach" || cmd === "download" || (flags.has("--ui") && ["press", "fill", "type", "key"].includes(cmd))) guardFront(t.pid, before);   // these work the browser's own toolbar and tabs, or open a dialog of macOS
  /** A window fully under other windows of this Chrome is raised above them first, by an Apple Event that sets its place
   *  among Chrome's windows: the front app stays, and the page wakes within about a second (measured 2026-12-08). It is
   *  done before the tab is shown, because the tree of a covered window does not change. */
  const raiseWindow = () => {
    const ev = myTab?.event_window ?? ((s0) => eventWindowOf(eventWindows(t.pid), titleOf(s0), stripOf(s0.tree_markdown))?.id)(snapshot(t));
    if (!ev || appleEvent("raise", t.pid, ev) !== "raised") return false;
    sleep(1.5); return true;
  };
  const hid = cmd === "open" ? null : hiddenOf(t), raised = hid === "covered" && raiseWindow();
  let s = myTab ? enter() : cmd === "signin" || cmd === "shot" ? noDebugging(readTree(t)) : snapshot(t), stale = staleOf(s.tree_markdown);
  for (let look = 0; stale && look < 4; look++) { sleep(0.3); s = snapshot(t); stale = stillStale(stale, staleOf(s.tree_markdown)); }
  const hidden = raised ? hiddenOf(t) : hid, acts = ["press", "fill", "type", "key", "click", "key-to-env", "wait", "scroll", "collect", "signin", "attach", "download"].includes(cmd);
  if (raised && !hidden) console.log(RAISED(t.window_id));
  if (hidden === "covered" && acts) { console.log(COVERED(t.window_id)); process.exit(3); }
  if (stale && acts) { console.log(STALE(stale)); process.exit(3); }   // an index or a value read off an old tree is a guess
  let was = { title: titleOf(s), address: addressOf(s), lines: compact(s.tree_markdown) };
  const here = { pid: t.pid, window_id: t.window_id };
  const ui = flags.has("--ui"), page = () => (ui ? outsideOf : pageLines)(s.tree_markdown);   // a page command acts in the page, never in the browser's own window controls, and --ui the other way round
  if (cmd !== "open" && cmd !== "close-tab") stayInside(s);
  const waited = visit(cmd === "open" ? a : addressOf(s), ["press", "fill", "type", "key", "click", "open", "scroll", "collect", "signin", "attach", "download"].includes(cmd));
  if (waited > 0) { s = myTab ? enter() : cmd === "signin" ? readTree(t) : snapshot(t); if (cmd !== "open") stayInside(s); was = { title: titleOf(s), address: addressOf(s), lines: compact(s.tree_markdown) }; }   // the page may have moved meanwhile
  if (cmd === "signin") process.exit(signIn(t, s, wanted.site, wanted.provider, wanted.account));
  if (cmd === "shot") {
    const file = path.resolve(a ?? path.join(homeOf(), "shots", `${new Date().toISOString().replace(/[:.]/g, "-")}.png`));
    if (!/\.png$/i.test(file)) refuse("a picture is a .png file");
    mkdirSync(path.dirname(file), { recursive: true }); writePrivate(file, "");
    const p = cua("get_window_state", { ...here, include_accessibility_tree: false, max_image_dimension: 1400, screenshot_out_file: file });
    if (existsSync(file)) chmodSync(file, 0o600);   // again: the driver may have put a new file there
    if (!existsSync(file) || !statSync(file).size) refuse(`no picture: ${refusalOf(p) ?? "cua-driver wrote none (`doctor` checks the Screen Recording permission)"}`);
    console.log(`${file} (${p.screenshot_width ?? "?"} x ${p.screenshot_height ?? "?"}); a picture is not masked, so it may show a key`); process.exit(0);
  }
  // the wheel turns at the middle of the window: the page element's own middle is out of sight on a long page (measured 2026-12-29)
  const box = t.all.find((w) => w.window_id === t.window_id)?.bounds, scroll = (x, dir, n = 1) => (x !== s && stayInside(x), begin)("scroll", { ...here, direction: dir, by: "page", amount: n, ...(box ? { x: Math.round(box.width / 2), y: Math.round(box.height * 0.6) } : {}) });
  if (cmd === "scroll") {
    const [dir, n] = /^(?:up|down)$/.test(a ?? "") ? [a, b] : ["down", a], times = Number(n ?? 1);
    if (!(times >= 1 && times <= 20)) refuse("scroll [down|up] [1 to 20 screens]");
    let done = scrolled(t, s, (x) => scroll(x, dir, times));
    const atEnd = () => dir === "down" && endInSight(done.s);
    if (done.state !== "refused" && !done.moved && !atEnd()) { s = done.s; done = scrolled(t, s, (x) => scroll(x, dir, times)); }
    const no = done.answer && refusalOf(done.answer);
    if (no) refuse(`refused by cua-driver: ${no}`);
    stayInside(done.s);
    if (!done.moved) { console.log(atEnd() ? "the page is at its end: it did not move" : `the page did not move ${dir}, asked twice`); process.exit(0); }
    const { added } = changed(was.lines, compact(done.s.tree_markdown));
    console.log(added.length ? `scrolled; ${added.length} new lines\n${added.slice(0, 25).join("\n")}` : "scrolled; no new lines (the page held them already)"); process.exit(0);
  }
  if (cmd === "collect") {   // each line once, in the order it came; it ends when no text lies below the window and the page does not move, looked at twice because a feed may still be loading
    const most = Number(a ?? 10), seen = new Set(), lines = [];
    if (!(most >= 1 && most <= 100)) refuse("collect [1 to 100 screens]");
    if (opts.out) { mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true }); writePrivate(path.resolve(opts.out), ""); }   // a place that cannot be written is known before the first screen
    const add = (x) => { for (const l of compact(x.tree_markdown, false, 0).map((y) => y.trim())) if (!seen.has(l)) { seen.add(l); lines.push(noTags(plain(mask(l, KNOWN)))); } };
    add(s);
    let i = 0, none = 0;
    const ended = () => none >= 2 && endInSight(s) !== false;
    for (; i < most && none < 5 && !ended(); i++) {
      if (i) visit(addressOf(s));
      const done = scrolled(t, s, (x) => scroll(x, "down", 1)), no = done.answer && refusalOf(done.answer);
      if (no) refuse(`refused by cua-driver: ${no}`);
      s = done.s; stayInside(s, "the page went there while it was collected"); add(s); none = done.moved ? 0 : none + 1;
    }
    const all = lines.join("\n"), end = ended() ? "the end of the list" : none >= 5 ? "the page does not move any more, but its end is not in sight: more may follow" : `stopped after ${i} screens; more may follow`;
    if (opts.out) { writePrivate(path.resolve(opts.out), `${all}\n`); console.log(`${lines.length} lines (${all.length} characters) in ${path.resolve(opts.out)}; ${end}`); }
    else console.log(`${all}\n${lines.length} lines; ${end}`);
    process.exit(0);
  }
  if (cmd === "open") process.exit(goTo(t, s, a, myTab ? { win: myTab.event_window, tab: myTab.tab_id } : null));
  if (cmd === "press" || cmd === "fill" || cmd === "type" || cmd === "key") {
    const label = cmd === "key" ? b : a, role = (cmd === "press" ? b : c) ?? "";
    const scope = cmd === "press" && c ? rowOf(page(), c) : page();   // press "<label>" <role> "<row text>"
    if (scope === null) { console.log(`no single table row holds "${c}"`); process.exit(1); }
    const writes = cmd !== "press", types = cmd === "key" && !label && /^(?:.|(?:cmd|ctrl|shift)\+v)$/i.test(a ?? "");   // a letter, or a paste, into whatever has the focus
    if (writes && label && SECRET_FIELD.test(label)) { console.log(`refused: "${label}" is a secret field, your step`); process.exit(2); }
    if (types && s.tree_markdown.split("\n").some((l) => /^\s*- \[\d+\] AX(?:Secure)?TextField\b/.test(l) && secretOf("", l))) { console.log("refused: this page has a secret field, which may have the focus. Name the field: key <name> \"<label>\""); process.exit(2); }
    const idx = label ? elementOf(scope, label, role) : null;   // a key may go to whatever has the focus
    if (label && idx === null) { console.log(`no single element labelled "${label}"${role ? ` of role ${role}` : ""}${ui ? "" : " on the page (`--ui` asks the browser's own toolbar and tabs)"}`); process.exit(1); }
    if (writes && idx !== null && secretOf(label, lineOf(scope, idx))) { console.log(`refused: element ${idx} ("${label}") is a secret field, your step`); process.exit(2); }
    const send = { press: ["click", { action: "press" }], fill: ["set_value", { value: b }], type: ["type_text", { text: b }], key: ["press_key", { key: String(a).toLowerCase().split("+").pop(), modifiers: String(a).toLowerCase().split("+").slice(0, -1) }] }[cmd];
    const act = (x) => {   // the element as the read `x` holds it: the first time the one checked above, later the same label found again
      if (x !== s) stayInside(x);   // named again from a newer read: the page may have gone elsewhere
      const tree = (ui ? outsideOf : pageLines)(x.tree_markdown), i = x === s ? idx : label ? elementOf((cmd === "press" && c ? rowOf(tree, c) : tree) ?? "", label, role) : null;
      if (label && (i === null || (writes && secretOf(label, lineOf(tree, i))))) return null;
      return begin(send[0], { ...here, snapshot_id: x.snapshot_id, ...(i === null ? {} : { element_index: i }), ...send[1] });
    };
    const done = settle(t, s, was, LIMIT[cmd], act), no = done.answer && refusalOf(done.answer);
    if (no) { console.log(no === "same_pid_keyboard_ambiguity" ? KEYS(t.all.length) : `refused by cua-driver: ${no}`); process.exit(1); }
    const said = done.answer && doneOf(done.answer);
    if (said) console.log(said);
    report(t, was, done); process.exit(0);
  }
  if (cmd === "attach" || cmd === "download") {
    const dialog = (...args) => { try { return execFileSync("osascript", ["-l", "JavaScript", "-e", DIALOG, String(t.pid), /AXWindow "([^"]*)"/.exec(s.tree_markdown)?.[1] ?? "", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 90_000 }).trim(); } catch (e) { throw new CantRun(`the file dialog's script failed: ${String(e.stderr || e.message).trim().split("\n")[0]}`); } };
    if (cmd === "attach" && flags.has("--cancel")) { const x = dialog("ready"); const y = x === "open-already" ? dialog("cancel") : x; console.log(y === "ready" ? "no file dialog is open" : DIALOG_SAYS[y] ?? y); process.exit(y === "no-permission" ? 5 : y === "still-open" ? 1 : 0); }
    if (!a || !b) refuse(cmd === "attach" ? 'attach "<label>" <file> [more files]' : 'download "<label>" <folder/ or file> [role]');
    const role = cmd === "download" ? c ?? "" : "", idx = elementOf(page(), a, role), line = idx === null ? "" : lineOf(page(), idx);
    if (idx === null) refuse(`no single element labelled "${a}"${role ? ` of role ${role}` : ""} on the page`);
    /** Presses the element and waits for the driver's answer, not for the page: a dialog or a download comes instead. */
    const pressIt = () => {
      const clock = answerClock(), t0 = Date.now(), go = (i, y) => begin("click", { ...here, element_index: i, snapshot_id: y.snapshot_id, action: "press" });
      let x = s, doing = go(idx, s);
      for (let sent = 1; ; sleep(0.05)) {
        const answer = doing.answer(), no = answer && refusalOf(answer);
        if (staleRef(no) && sent < 4) { x = snapshot(t); stayInside(x); const i = elementOf(pageLines(x.tree_markdown), a, role); if (i !== null) { doing = go(i, x); sent += 1; continue; } }
        if (no) refuse(`refused by cua-driver: ${no}`);
        if (clock(answer, (Date.now() - t0) / 1000) !== null) return;
      }
    };
    if (cmd === "attach") {
      const given = filesToSend(pos.slice(2)); if (given.why) refuse(given.why, given.code);
      const names = `${given.files.length} file${given.files.length === 1 ? "" : "s"}`;
      let done, how;
      if (/^\s*- \[\d+\] AX(?:TextArea|TextField|ComboBox)\b/.test(line)) {
        if (SECRET_FIELD.test(a) || secretOf(a, line)) refuse(`refused: "${a}" is a secret field, your step`, 2);
        const windowNow = () => {   // a tab's title may change between the two reads (a clock, "(3) Inbox"): then both are read again; one window is that one
          for (let look = 0, x = s; look < 4; look++, x = snapshot(t)) { const all = eventWindows(t.pid), w = all.length === 1 ? all[0] : eventWindowOf(all, titleOf(x), stripOf(x.tree_markdown)); if (w) return { win: w.id, tab: w.active }; }
          return null;
        };
        const at = myTab ? { win: myTab.event_window, tab: myTab.tab_id } : windowNow();
        if (!at?.tab) refuse("the window cannot be told from the browser's other windows; keep a tab of your own: `tab <id>`");
        pressIt();   // the box has the focus now, and a paste goes to the focus
        s = settle(t, s, was, 0.4).s; was = { title: titleOf(s), address: addressOf(s), lines: compact(s.tree_markdown) };   // what the focus alone changed is no sign that the file was taken
        const dir = path.join(homeOf(), "run"); mkdirSync(dir, { recursive: true, mode: 0o700 });
        const board = lock(dir, "clipboard", 30); if (!board) refuse("another command has been using the clipboard for 30 s; nothing attached");
        const flag = path.join(dir, `${process.pid}-paste`), tidy = () => { rmSync(flag, { force: true }); rmSync(`${flag}.out`, { force: true }); }; process.on("exit", tidy);   // also when a rule ends the command: the person's clipboard goes back at once
        const out = openSync(`${flag}.out`, "w", 0o600); writePrivate(flag, "");
        try {
          spawn("osascript", ["-l", "JavaScript", "-e", PASTE, String(t.pid), at.win, at.tab, flag, ...given.files], { stdio: ["ignore", out, out], detached: true }).unref(); closeSync(out);
          let said = ""; for (const end = Date.now() + 10_000; !said && Date.now() < end; sleep(0.03)) said = readFileSync(`${flag}.out`, "utf8").trim();
          if (said !== "pasted") { if (!said) throw new CantRun("the paste did not start within 10 s; it is not known whether it will: `read` the page before you try again"); refuse(`nothing pasted: ${said.split("\n")[0]}`); }
          done = settle(t, s, was, LIMIT.attach); how = "pasted";
        } finally { tidy(); board(); }
      } else {
        const ready = dialog("ready"); if (ready !== "ready") refuse(DIALOG_SAYS[ready] ?? ready, ready === "no-permission" ? 5 : 1);
        const { files, copied } = inSight(given.files, homedir());
        if (copied) console.log(`the file dialog does not list that folder, or the files lie in several: a copy is in ${path.dirname(files[0])} for a day`);
        pressIt();
        const r = dialog("pick", ...files);
        if (r === "no-dialog") { report(t, was, settle(t, s, was, 1)); refuse(DIALOG_SAYS[r]); }
        if (r !== "attached") refuse(DIALOG_SAYS[r] ?? `the file dialog: ${r}`);
        done = settle(t, s, was, LIMIT.attach); how = "chosen in the file dialog";
      }
      const now = compact(done.s.tree_markdown), had = new Set(was.lines), took = movedOf(was, done.s.tree_markdown, now, addressOf(done.s)).real || now.some((l) => !had.has(l) && given.files.some((f) => l.includes(path.basename(f))));   // a clock on the page is no sign, and a file's name is one
      console.log(took ? `${names} ${how}` : `${names} ${how}, and the page shows no change${how === "pasted" ? ": this box may not take files. Use the page's own attach button" : " yet"}`);
      report(t, was, done); process.exit(took ? 0 : 1);
    }
    const from = downloadsOf(path.join(t.own ? path.join(BROWSERS, browser, "Default") : path.join(homedir(), "Library/Application Support", APP.data, t.dir), "Preferences"), homedir(), APP === APPS.brave), where = "this browser asks where to save each file: switch that off in its settings, Downloads";
    if (from.asks) refuse(where, 2);
    if (!b.endsWith("/") && existsSync(path.resolve(b)) && !statSync(path.resolve(b)).isDirectory()) refuse(`${path.resolve(b)} is there already; nothing pressed`);
    let had; try { mkdirSync(from.dir, { recursive: true }); had = contentsOf(from.dir); } catch (e) { if (!e.code) throw e; throw new CantRun(`the browser's download folder ${from.dir} cannot be read (${e.code}): allow this terminal in System Settings, Privacy & Security, Files and Folders`); }
    const host = barHostOf(s.tree_markdown), asked = () => (cua("list_windows", { pid: t.pid }).windows ?? []).filter((w) => w.is_on_screen && String(w.title ?? "").includes(`//${host}`)).length;
    // neither a press nor a background key is an act of a person to Chrome, so from a page's second file on it asks whether the site may download several (measured 2027-01-02)
    const asks = `the browser asks in a small window whether ${host} may download several files: answer it once, and it does not ask again for this site`;
    if (asked()) refuse(`${asks}. Nothing pressed`, 2);
    pressIt();
    let only = null, looked = false, x = newIn(from.dir, had), last = "", since = Date.now(), file = null, origin = [];
    for (; ; sleep(0.15)) {
      x = newIn(from.dir, had, only);
      const sign = JSON.stringify(x), rest = (Date.now() - since) / 1000;
      if (sign !== last) { last = sign; since = Date.now(); continue; }
      const all = x.done.map((f) => ({ ...f, from: cameFrom(path.join(from.dir, f.name)) })), ours = all.filter((f) => f.from.some((u) => within(hostOf(u.replace(/^blob:/, "")), host)));
      const one = ours.length === 1 ? ours[0] : all.length === 1 && !all[0].from.length && !x.coming.length && rest > 3 ? all[0] : null;   // one with no origin: only when it stays the only one
      if (one && rest > 0.3) { file = one.name; origin = one.from; break; }
      if (ours.length > 1 && !x.coming.length && rest > 1) refuse(`${ours.length} files came, and it is not clear which one is meant; they are in ${from.dir}: ${ours.map((f) => f.name).join(", ")}`);
      if (all.length && !ours.length && !x.coming.length && rest > 4) refuse(`what came names another site or no one file, so it was left in ${from.dir}: ${all.map((f) => `${f.name}${f.from.length ? ` (from ${hostOf(f.from[0])})` : ""}`).join(", ")}`);
      if (!x.coming.length && !all.length && rest > 2 && asked()) refuse(asks, 2);
      if (!x.coming.length && !all.length && rest > 2 && !looked && (looked = true) && dialog("ready") === "open-already") { dialog("cancel"); refuse(`${where}. Its dialog was cancelled`, 2); }
      if (!x.coming.length && !all.length && rest > 10) { report(t, was, settle(t, s, was, 1)); refuse("no download started within 10 s"); }
      if (x.coming.length && rest > 60) refuse(`the download has not grown for 60 s; the browser may ask whether to keep it. It is in ${from.dir}`, 4);
      if (x.coming.length && free) { only = new Set([...x.coming, ...x.done].map((f) => f.ino)); leave(); }   // a long download does not keep the other sessions waiting, and what they start is theirs
    }
    const to = placeFor(b, nameOf(file, had.names)); let size;
    try { moveNew(path.join(from.dir, file), to); size = statSync(to).size; } catch (e) { refuse(`downloaded, and left in ${path.join(from.dir, file)}: ${e.message}`); }
    console.log(`saved ${to} (${size} bytes${origin.length ? `, from ${hostOf(origin[0]) || "the page itself"}` : ""})`); process.exit(0);
  }
  if (cmd === "click") {
    cua("get_window_state", { ...here, include_accessibility_tree: false });   // pixels are read off this capture
    const done = settle(t, s, was, LIMIT.click, (x) => (x === s ? begin("click", { ...here, x: Number(a), y: Number(b) }) : null)), no = done.answer && refusalOf(done.answer);
    if (no) refuse(`refused by cua-driver: ${no}`);
    if (done.answer && doneOf(done.answer)) console.log(doneOf(done.answer));
    report(t, was, done); process.exit(0);
  }
  const closeOf = (l) => { const m = /^\s*- \[(\d+)\] AXButton "Close"/.exec(l ?? ""); return m && Number(m[1]); };
  const press = (i) => { const no = refusalOf(cua("click", { ...here, element_index: i, snapshot_id: s.snapshot_id, action: "press" })); if (no) refuse(`refused by cua-driver: ${no}; nothing closed`); };
  if (cmd === "close-tab" && myTab) {   // the session's own tab, found by its place in the strip, and no other
    if (a) refuse(`this session keeps tab ${myTab.tab_id}: \`close-tab\` with no title closes it, and other tabs are not its to close`);
    const entry = stripOf(s.tree_markdown)[shownTab.index - 1], L = s.tree_markdown.split("\n"), at = entry && sameTab(shownTab.title, entry.title) ? L.indexOf(lineOf(s.tree_markdown, entry.index)) : -2;   // the tabs may have moved meanwhile
    const close = closeOf(L[at + 1]);
    if (close === null) refuse("no Close button on this session's tab; nothing closed");
    press(close); sleep(1);
    if (JSON.parse(appleEvent("where", t.pid, myTab.event_window, myTab.tab_id)).win) refuse(`tab ${myTab.tab_id} did not close; it is still this session's`);
    rmSync(tabFile(t.pid, myTab.tab_id), { force: true }); rmSync(KEPT, { force: true });
    const back = myTab.home ? JSON.parse(appleEvent("show", t.pid, myTab.event_window, myTab.home)) : {};   // the window as it was before this session
    console.log(`closed tab ${myTab.tab_id}${back.index ? `; the window shows "${back.title}" again` : ""}`); process.exit(0);
  }
  if (cmd === "close-tab") {   // only the active tab shows its Close button: make it active, check the window's title, close
    let idx = tabOf(s.tree_markdown, a);
    if (idx === null) { console.log(`no single tab titled "${a}"`); process.exit(1); }
    const closeAfter = () => { const L = s.tree_markdown.split("\n"), i = tabOf(s.tree_markdown, a); return i === null ? null : closeOf(L[L.indexOf(lineOf(s.tree_markdown, i)) + 1]); };
    if (closeAfter() === null) { press(idx); sleep(2); s = snapshot(t); }
    if (!forms(a).includes(titleOf(s))) refuse(`"${a}" did not become the active tab; nothing closed`);
    stayInside(s, "nothing closed");
    idx = closeAfter();
    if (idx === null) refuse(`no Close button on "${a}"`);
    const tabs = stripOf(s.tree_markdown).length;
    press(idx);
    let left = tabs;
    for (let look = 0; look < 6 && left >= tabs; look++) { sleep(0.4); const w = (cua("list_windows", { pid: t.pid }).windows ?? []).find((x) => x.window_id === t.window_id); left = !w || !w.is_on_screen && tabs === 1 ? 0 : stripOf(readTree(t).tree_markdown).length; }
    if (left >= tabs) refuse(`"${a}" is still open: the page may be asking whether to leave it`);
    console.log(`closed "${a}"`); process.exit(0);
  }
  if (cmd === "key-to-env") {
    const value = onlyMatch(s.elements ? elementsOf(s).flatMap((e) => [e.value].filter((x) => typeof x === "string")) : pageLines(s.tree_markdown), b);
    if (!value) { console.log(`not exactly one text on the page matches ${b}`); process.exit(1); }
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(a ?? "") || ENV_NAMES.test(a)) refuse(`refused: "${a ?? ""}" is not a name for a key (letters, digits and _; the tool's own settings are not written from a page)`);
    if (/['\u0000-\u001f\u007f\u2028\u2029]/.test(value)) refuse("refused: the text holds a single quote or a line break, which a .env file cannot hold safely: copy this one yourself");
    if (!ignoredByGit(envFile)) refuse(`refused: git does not ignore ${path.basename(envFile)} here, so the key could be committed. Add it to .gitignore (and \`git rm --cached\` it if it is tracked), then run this again`);
    writePrivate(envFile, withEnv(existsSync(envFile) ? readFileSync(envFile, "utf8") : "", a, value));
    console.log(`${a} written to .env (${value.length} characters, not printed)`); process.exit(0);
  }
  const holds = () => compact(s.tree_markdown, ui, 0).flatMap((l) => { const x = forms(a).find((y) => l.toLowerCase().includes(y.toLowerCase())); return x === undefined ? [] : [around(mask(l.trim(), KNOWN), x)]; });   // the whole lines are searched; a long hit prints around the match
  if (cmd === "wait") {   // bounded: 20 s unless told, never past 300
    const limit = Math.min(Number(b) || 20, 300);
    for (let waited = 0; ; waited += 2) {
      const hits = holds();
      if (hits.length) { console.log(hits.slice(0, 5).join("\n")); process.exit(0); }
      if (waited >= limit) { console.log(`"${a}" is not on the page after ${limit} s${cutOf(s) ? `; ${cutOf(s)}` : ""}`); process.exit(4); }
      if (myTab) { leave(); sleep(2); hold(t.pid, 60); s = enter(); } else { sleep(2); s = snapshot(t); }   // between polls the window is free for other sessions
      stayInside(s);
    }
  }
  if (hidden) console.log(hidden === "covered" ? COVERED(t.window_id, false) : OFF(t.window_id));
  if (stale) console.log(STALE(stale));
  if (cmd === "find") { const hits = holds(); console.log(hits.length ? hits.slice(0, 20).join("\n") : `nothing on the page holds "${a}"${cutOf(s) ? `; ${cutOf(s)}` : ""}`); process.exit(hits.length ? 0 : 1); }
  if (cmd !== "read") { console.log(`unknown command "${cmd}"\n${USAGE}`); process.exit(1); }
  if (flags.has("--json")) { console.log(JSON.stringify(maskAll({ page: titleOf(s), window: t.window_id, cut: cutOf(s), elements: elementsOf(s, ui) }, KNOWN)).replaceAll("<", "\\u003c")); process.exit(0); }
  if (flags.has("--raw")) printRaw(s, Number(a) || 60); else head(t, s, Number(a) || 60, ui);
}

// by the real path: `npm link` starts the tool through a symlink, and a folder name may hold a space
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();

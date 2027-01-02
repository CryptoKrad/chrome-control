// files.mjs — a file into a page (`attach`) and out of it (`download`), with the browser behind the app in front.
// Two ways in, both measured on Chrome 159 (2027-01-02): a text box takes a pasted file, by the browser's own Apple Event to one
// exact tab, and the page sees a real paste; a button opens macOS's file dialog, which cua-driver cannot work in the
// background, so a short script works it through Accessibility. The names in that dialog are never printed.
import { execFileSync } from "node:child_process";
import { chmodSync, closeSync, constants, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { KEY_FORMATS } from "./secrets.mjs";

const CREDENTIAL = /^(?:\.env(?:\.(?!example$|sample$|template$).*)?|\.envrc|\.npmrc|\.pypirc|\.netrc|\.git-credentials|\.pgpass|id_(?:rsa|dsa|ecdsa|ed25519)|credentials(?:\.json)?|client_secret.*\.json|.*\.(?:pem|key|p8|p12|pfx|jks|keystore|kdbx|ovpn|keychain(?:-db)?))$/i;
const KEPT = /\/\.(?:ssh|aws|gnupg|kube|docker|azure|config\/gcloud)\//i;

/** Why a file is not given to a page, or null. It is the file behind a link that counts. This keeps keys on the Mac; it is no
 *  rule about the page. */
export function credentialOf(file) {
  const real = realpathSync.native(file);   // the name as the disk has it: "~/.SSH" is "~/.ssh" on a Mac
  if (/\.key$/i.test(real) && piece(real, 0, 4).startsWith("PK\x03\x04")) return keyIn(real);   // a Keynote presentation
  if (CREDENTIAL.test(path.basename(real)) || CREDENTIAL.test(path.basename(file)) || KEPT.test(real)) return "it is a file that holds keys";
  return keyIn(real);
}
const piece = (file, at, size) => { const fd = openSync(file, "r"), b = Buffer.alloc(size); try { return b.toString("latin1", 0, readSync(fd, b, 0, size, at)); } finally { closeSync(fd); } };
/** Whether a known key stands in a file. A text is searched whole, in pieces that overlap, and also when two bytes make a
 *  letter (UTF-16); of a picture or a film only the first 4 MB. */
export function keyIn(file, step = 4 << 20, lap = 8192) {
  const size = statSync(file).size, start = piece(file, 0, 65_536), zeros = start.split("\0").length - 1, wide = /^(?:\xff\xfe|\xfe\xff)/.test(start) || (zeros > start.length * 0.3 && zeros <= start.length * 0.55), text = zeros === 0 || wide;
  for (let at = 0; at < size && (text || at === 0); at += step) {
    const raw = piece(file, at, step + lap), x = wide ? raw.replace(/\0/g, "") : raw;
    if (KEY_FORMATS.some((f) => new RegExp(f.source, f.flags.replace("g", "")).test(x))) return "a key stands in it";
  }
  return null;
}

/** The files as { files } with their real, whole paths, or { why, code }. */
export function filesToSend(list, cwd = process.cwd()) {
  const files = [];
  for (const f of list) {
    const file = path.resolve(cwd, f);
    if (!existsSync(file) || !statSync(file).isFile()) return { why: `"${f}" is not a file; nothing attached`, code: 1 };
    if (!statSync(file).size) return { why: `"${f}" is empty; nothing attached`, code: 1 };
    const no = credentialOf(file);
    if (no) return { why: `"${f}" is not attached: ${no}. That step is yours`, code: 2 };
    files.push(realpathSync.native(file));
  }
  return { files };
}

/** Whether the file dialog lists this path: it leaves out hidden folders, such as /private/tmp and ~/.config. */
export const listed = (file, home) => !file.split("/").some((x) => x.startsWith(".")) && !/^\/(?:private|tmp|var|etc|usr|bin|sbin|opt|cores|dev)\//.test(file) && !file.startsWith(`${home}/Library/`);

/** The files at places that the dialog lists. One in a hidden folder gets a copy in `dir`, for this user only; copies older
 *  than a day go. A page may read a file as late as its Post button, so a copy is not taken away at once. */
export function inSight(files, home, dir = path.join(home, "chrome-control-files")) {
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^\d{13}-\d+$/.test(f) && Date.now() - Number(f.slice(0, 13)) > 86_400_000) rmSync(path.join(dir, f), { recursive: true, force: true });
  if (files.every((f) => listed(f, home)) && new Set(files.map((f) => path.dirname(f))).size === 1) return { files, copied: false };
  const to = path.join(dir, `${Date.now()}-${process.pid}`); mkdirSync(to, { recursive: true, mode: 0o700 });
  const names = new Set(), nameFor = (f) => { const { name, ext } = path.parse(f); for (let n = 1; ; n++) { const x = n === 1 ? `${name}${ext}` : `${name} ${n}${ext}`; if (!names.has(x.toLowerCase())) { names.add(x.toLowerCase()); return x; } } };   // two files of one name
  return { copied: true, files: files.map((f) => { const c = path.join(to, nameFor(f)); copyFileSync(f, c, constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE); chmodSync(c, 0o600); return realpathSync.native(c); }) };
}

/** Where the browser puts a download: the profile's own setting, else ~/Downloads. `asks`: it asks for a place each time,
 *  which Brave does when nothing is set (measured 2027-01-02). */
export function downloadsOf(preferences, home, byDefault = false) {
  let p = {}; try { p = JSON.parse(readFileSync(preferences, "utf8")); } catch { /* a new profile has none yet */ }
  return { dir: p.download?.default_directory || path.join(home, "Downloads"), asks: p.download?.prompt_for_download ?? byDefault };
}

/** For a browser of the tool's own, before it starts, and never for the person's: "Show downloads when they're done" is off,
 *  a download goes to its folder without a question, and a site may download several files. That bubble and that question are windows that stay up behind another app; while
 *  one is there cua-driver refuses every key, and the question stops the second file (measured 2027-01-02). */
export function quietDownloads(preferences) {
  let p = {}; if (existsSync(preferences)) try { p = JSON.parse(readFileSync(preferences, "utf8")); } catch { return; }   // not ours to repair
  const values = p.profile?.default_content_setting_values;
  if (p.download_bubble?.partial_view_enabled === false && values?.automatic_downloads && p.download?.prompt_for_download !== undefined) return;   // 2, "block", is a choice of the person: it stays
  p.download_bubble = { ...p.download_bubble, partial_view_enabled: false };
  p.download = { prompt_for_download: false, ...p.download };
  p.profile = { ...p.profile, default_content_setting_values: { automatic_downloads: 1, ...values } };
  mkdirSync(path.dirname(preferences), { recursive: true, mode: 0o700 }); writeFileSync(`${preferences}.new`, JSON.stringify(p), { mode: 0o600 }); renameSync(`${preferences}.new`, preferences);
}

/** The addresses a downloaded file came from, as macOS keeps them on the file: its own, then the page's. */
export function cameFrom(file) {
  try {
    const hex = execFileSync("xattr", ["-px", "com.apple.metadata:kMDItemWhereFroms", file], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).replace(/\s+/g, "");
    return JSON.parse(execFileSync("plutil", ["-convert", "json", "-o", "-", "-"], { input: Buffer.from(hex, "hex"), encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] })).filter(Boolean);
  } catch { return []; }
}

/** What a folder holds: the names, and each file's own number, which stays when a download gets its final name. */
export function contentsOf(dir) {
  const names = new Set(readdirSync(dir)), inodes = new Set();
  for (const f of names) try { inodes.add(statSync(path.join(dir, f)).ino); } catch { /* gone meanwhile */ }
  return { names, inodes };
}
/** What came into the folder since `before`: files still on their way, and finished ones. A download that was on its way
 *  before is not one of them, whatever its name becomes. With `only`, no file but these numbers. */
export function newIn(dir, before, only = null) {
  const now = readdirSync(dir).filter((f) => !f.startsWith(".") && !before.names.has(f)).flatMap((f) => { try { const s = statSync(path.join(dir, f)); return s.isFile() && !before.inodes.has(s.ino) && (!only || only.has(s.ino)) ? [{ name: f, size: s.size, ino: s.ino }] : []; } catch { return []; } });
  const coming = now.filter((f) => f.name.endsWith(".crdownload"));
  return { coming, done: now.filter((f) => !f.name.endsWith(".crdownload") && !coming.some((c) => c.name === `${f.name}.crdownload`)) };
}

/** The file's name without the number that the browser adds when its folder holds the name already. */
export const nameOf = (file, names) => { const m = /^(.*?) \(\d+\)(\.[^ ]*)?$/.exec(file), plain = m && `${m[1]}${m[2] ?? ""}`; return plain && names.has(plain) ? plain : file; };

/** Where a download goes: `to` is a folder (there already, or written with a / at its end) or a whole file name. */
export const placeFor = (to, name, cwd = process.cwd()) => { const p = path.resolve(cwd, to); return to.endsWith("/") || (existsSync(p) && statSync(p).isDirectory()) ? path.join(p, name) : p; };

/** Moves a file and never writes over another one. */
export function moveNew(from, to) {
  mkdirSync(path.dirname(to), { recursive: true });
  if (existsSync(to)) throw new Error(`${to} is there already`);
  try { renameSync(from, to); } catch (e) { if (e.code !== "EXDEV") throw e; copyFileSync(from, to, constants.COPYFILE_EXCL); rmSync(from); }
}

/** Pastes files into one tab: args pid, window id, tab id (the browser's own), the flag file, the files. The clipboard goes
 *  back as it was when the flag file is gone, or after 20 s, and not when the person copied something meanwhile. The files
 *  are marked as passing, so a clipboard history does not keep them. */
export const PASTE = `ObjC.import("AppKit"); ObjC.import("ScriptingBridge");
function run([pid, win, tab, flag, ...files]) {
  const say = (x) => $.NSFileHandle.fileHandleWithStandardOutput.writeData($(x + "\\n").dataUsingEncoding(4));
  const at = $.SBApplication.applicationWithProcessIdentifier(Number(pid)).valueForKey("windows").objectWithID(win).valueForKey("activeTab");
  if (String(ObjC.unwrap(at.valueForKey("id"))) !== tab) return say("another tab is on show");
  const pb = $.NSPasteboard.generalPasteboard, keep = [], had = pb.pasteboardItems, n = had.isNil() ? 0 : had.count;
  for (let i = 0; i < n; i++) { const from = had.objectAtIndex(i), to = $.NSPasteboardItem.alloc.init; for (let j = 0; j < from.types.count; j++) { const k = from.types.objectAtIndex(j), v = from.dataForType(k); if (!v.isNil()) to.setDataForType(v, k); } keep.push(to); }
  pb.clearContents;
  pb.writeObjects($(files.map((f) => { const x = $.NSPasteboardItem.alloc.init; x.setStringForType($.NSURL.fileURLWithPath(f).absoluteString, "public.file-url"); x.setStringForType("", "org.nspasteboard.TransientType"); return x; })));
  const mine = pb.changeCount;
  try { at.performSelector("pasteSelection"); say("pasted"); }
  finally {
    for (let t = 0; t < 20 && $.NSFileManager.defaultManager.fileExistsAtPath(flag); t += 0.05) $.NSThread.sleepForTimeInterval(0.05);
    if (pb.changeCount === mine) { pb.clearContents; if (keep.length) pb.writeObjects($(keep)); }
  }
}`;

/** Works the file dialog that the page has opened in the window of this title, and no other window's, through Accessibility: "ready" says whether that is allowed and no dialog is
 *  open yet; "pick" goes to the folder, selects exactly the files, and presses Open. Rows are known by their whole path, not
 *  by the name they show. Whatever fails, the dialog is cancelled. It prints one word, and then a reason with no file name. */
export const DIALOG = `ObjC.import("AppKit");
ObjC.bindFunction("AXIsProcessTrusted", ["bool", []]); ObjC.bindFunction("AXUIElementCreateApplication", ["id", ["int"]]);
ObjC.bindFunction("AXUIElementCopyAttributeValue", ["int", ["id", "id", "id*"]]); ObjC.bindFunction("AXUIElementSetAttributeValue", ["int", ["id", "id", "id"]]); ObjC.bindFunction("AXUIElementPerformAction", ["int", ["id", "id"]]);
const of = (e, k) => { const r = Ref(); return $.AXUIElementCopyAttributeValue(e, $(k), r) === 0 ? r[0] : null; }, list = (v) => { const x = []; if (v) for (let i = 0; i < v.count; i++) x.push(v.objectAtIndex(i)); return x; };
const text = (e, k) => { const v = of(e, k), s = v ? ObjC.unwrap(v) : ""; return typeof s === "string" ? s : ""; }, press = (e, how) => $.AXUIElementPerformAction(e, $(how || "AXPress"));
const nap = (s) => $.NSThread.sleepForTimeInterval(s), till = (f, s) => { for (const end = Date.now() + s * 1000; ;) { const v = f(); if (v) return v; if (Date.now() > end) return null; nap(0.03); } };
const find = (root, ok, most) => { const q = [root]; for (let n = 0; q.length && n < most; n++) { const e = q.shift(); if (ok(e)) return e; q.push(...list(of(e, "AXChildren"))); } return null; }, named = (id) => (e) => text(e, "AXIdentifier") === id;
const up = (p) => p.slice(0, Math.max(1, p.lastIndexOf("/"))) || "/", steps = (p) => p.split("/").filter(Boolean);
function run([pid, title, what, ...files]) {
  if (!$.AXIsProcessTrusted()) return "no-permission";
  const app = $.AXUIElementCreateApplication(Number(pid)), same = (x) => x.replace(/[0-9]+/g, "#"), sheets = () => list(of(app, "AXWindows")).filter((w) => same(text(w, "AXTitle")).startsWith(same(title))).flatMap((w) => list(of(w, "AXChildren"))).filter((e) => text(e, "AXRole") === "AXSheet" && /^(?:open|save)-panel$/.test(text(e, "AXIdentifier")));
  if (what === "ready") return sheets().length ? "open-already" : "ready";
  const sheet = till(() => sheets()[0], 5); if (!sheet) return "no-dialog";
  const fail = (why) => { const c = find(sheet, named("CancelButton"), 400); if (c) press(c); return till(() => !sheets().length, 3) ? "failed " + why : "still-open"; };
  if (what === "cancel") return fail("cancelled");
  const pop = () => find(sheet, named("where popup"), 400), view = () => find(sheet, named("ListView"), 400);
  const rows = () => { const v = view(); return v ? list(of(v, "AXRows")) : []; };
  const pathOf = (row) => { const c = list(of(row, "AXChildren"))[0]; for (const f of c ? list(of(c, "AXChildren")) : []) { const u = of(f, "AXURL"); if (u) { const p = ObjC.unwrap(u.filePathURL.path); if (p) return p; } } return ""; };
  const whereAt = () => { const some = rows().slice(0, 3).map(pathOf).filter(Boolean).map(up); return some.length && some.every((x) => x === some[0]) ? some[0] : ""; };
  const row = (p) => till(() => rows().find((r) => pathOf(r) === p), 5), pick = (r) => $.AXUIElementSetAttributeValue(r, $("AXSelected"), $.NSNumber.numberWithBool(true));
  const open = () => till(() => { const b = find(sheet, named("OKButton"), 400); return b && ObjC.unwrap(of(b, "AXEnabled")) ? b : null; }, 1.5);
  const menu = (n) => { const p = pop(); if (!p) return false; press(p, "AXShowMenu"); const m = till(() => find(p, (e) => text(e, "AXRole") === "AXMenu", 30), 2); const it = m && list(of(m, "AXChildren"))[n]; if (!it) { if (m) press(m, "AXCancel"); return false; } press(it); return true; };
  const side = (name) => { const o = find(sheet, (e) => text(e, "AXRole") === "AXOutline" && text(e, "AXIdentifier") !== "ListView", 400); const r = o && list(of(o, "AXRows")).find((x) => find(x, (e) => text(e, "AXValue") === name, 8)); if (r) pick(r); return !!r; };
  if (!till(view, 3)) return fail("view");
  const goal = up(files[0]), home = ObjC.unwrap($.NSHomeDirectory()), shown = (p) => ObjC.unwrap($.NSFileManager.defaultManager.displayNameAtPath(p));
  let at = till(whereAt, 1) || "";
  for (let n = 0, lost = 0; at !== goal; n++) {
    if (n > 40) return fail("folder");
    const was = at;
    if (!at) {   // an empty folder, or a list such as Recents: one folder up, then a place of the side bar
      const go = lost === 0 ? menu(1) : side(shown(home + ["/Documents", "/Desktop", "/Downloads", ""][lost - 1]));
      if (++lost > 5) return fail("folder"); if (!go) continue;
    } else if (at === "/" || goal.startsWith(at + "/")) {
      const r = row((at === "/" ? "" : at) + "/" + steps(goal)[steps(at).length]); if (!r) return fail("folder"); pick(r);
      const b = open(); if (!b) return fail("folder"); press(b);
    } else {
      const a = steps(at), g = steps(goal); let same = 0; while (same < a.length && a[same] === g[same]) same++;
      if (!menu(a.length - same)) return fail("folder");
    }
    at = till(() => { const x = whereAt(); return x && x !== was ? x : null; }, 3) || "";
  }
  const hits = files.map(row); if (hits.some((x) => !x)) return fail("file");
  if (hits.length === 1) pick(hits[0]); else $.AXUIElementSetAttributeValue(view(), $("AXSelectedRows"), $(hits));
  const chosen = () => { const s = list(of(view(), "AXSelectedRows")).map(pathOf).sort(); return s.length === files.length && s.every((x, i) => x === [...files].sort()[i]); };
  if (!till(chosen, 1)) return fail(files.length > 1 ? "several" : "file");
  const b = open(); if (!b) return fail("kind");
  press(b); return till(() => !sheets().length, 5) ? "attached" : fail("open");
}`;
/** The reasons of the dialog's script, in words. */
export const DIALOG_SAYS = {
  "no-permission": "this terminal may not use Accessibility, which the file dialog needs: allow it in System Settings, Privacy & Security, Accessibility",
  "open-already": "a file dialog is open in this browser already: close it first (`attach --cancel`)",
  "still-open": "the file dialog is still open: it did not close when it was cancelled",
  "no-dialog": "no file dialog came up within 5 s",
  "failed view": "the file dialog does not show its files as a list: choose the list view in it once",
  "failed folder": "the folder could not be reached in the file dialog; the dialog was cancelled",
  "failed file": "the dialog does not let this file be chosen: the page may not take this kind, or the file is hidden; the dialog was cancelled",
  "failed several": "the page takes one file at a time; the dialog was cancelled",
  "failed kind": "the page does not take this kind of file; the dialog was cancelled",
  "failed open": "the file dialog did not close, so it was cancelled",
  "failed cancelled": "the file dialog was cancelled",
};

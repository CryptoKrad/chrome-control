#!/usr/bin/env python3
"""Removal proofs: each guard of chrome-control.mjs is taken out in turn and `node --test` must fail.
Run from the repo root: python3 lab/proofs.py [word ...]. Each proof runs on a copy of the files in a temp folder, several at
once, so the checkout is never edited and a proof never sees another proof's change."""
import contextlib, os, re, signal, subprocess, sys, tempfile, threading
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = "chrome-control.mjs"
FILES = [f for f in os.listdir(ROOT) if f.endswith(".mjs")] + ["package.json", "sites.json"]   # what `node --test` needs in a copy
source = {f: open(os.path.join(ROOT, f)).read() for f in FILES}
MUTATIONS = [
    ("covered: a strip left over still counts as covered", "return left.length === 0;", "return left.length <= 1;"),
    ("covered: the screen's edge is not asked", "const on = screen && outside(win, screen).length ?", "const on = false && outside(win, screen).length ?"),
    ("claim: a second session may write over it", "if (take) renameSync(draft, file); else linkSync(draft, file);", "renameSync(draft, file);"),
    ("claim: another project's default session is the same", "held.session === me.session && held.cwd === me.cwd ? null : held", "held.session === me.session ? null : held"),
    ("lock: a live holder's lock is taken", "if (held ? !alive(Number(held)) :", "if (held ? true :"),
    ("lock: a dead holder's lock is kept", "if (held ? !alive(Number(held)) :", "if (held ? false :"),
    ("lock: a name that was moved aside is not looked at", "if (nameOf(aside) === held) {", "if (true) {"),
    ("lock: a name in a folder that is gone counts as a lock", '{ flag: "wx" })) && stands();', '{ flag: "wx" }));'),
    ("lock: only the holder's place is looked at", "L.some((f) => nameOf(path.join(d, f)) === me)", "nameOf(owner) === me"),
    ("lock: a release gives up when the folder is not empty", "i < 20 && !tried(() => rmSync(old, { recursive: true, force: true })); i++) nap(0.01);", "i < 1; i++) rmSync(old, { recursive: true, force: true });"),
    ("lock: a taker writes over a name", 'writeFileSync(owner, me, { flag: "wx" })', "writeFileSync(owner, me)"),
    ("stale: one read is enough", "first && second && first.page === second.page ? second : null", "first && second ? second : null"),
    ("stale: a tab and a page that differ are not told", "return tab && page && !tab.startsWith(page) && !page.startsWith(tab) ? { tab, page } : null;", "return null;"),
    ("compact: the column copy is printed", 'skip = m[2] === "Column" ? d : -1;', "skip = -1;"),
    ("compact: an empty text prints a line", "if (!rest && (said || PLAIN.test(m[2]))) continue;", "if (!rest && PLAIN.test(m[2])) continue;"),
    ("compact: a label's text stays before its field", "=== open.length) out.pop();", "=== open.length) out.length;"),
    ("compact: the browser's menus are printed", "!page.has(i + 1) && !/AXMenu/.test(l))", "!page.has(i + 1))"),
    ("elementOf: the role is asked as typed", "m[1].toLowerCase() !== want", 'm[1] !== role.replace(/^AX/, "")'),
    ("elementOf: a cut label matches nothing", "if (cut) return names", "if (false) return names"),
    ("elementOf: a label on several lines is pressed", "if (one.length === 1) return Number(", "if (one.length >= 1) return Number("),
    ("oneLine: a two-line label stays on two lines", "else out[out.length - 1] += ` ${l.trim()}`;", "else out.push(l);"),
    ("changed: a line twice counts once", "if (n) had.set(l.trim(), n - 1); return !n;", "return !n;"),
    ("a covered window is acted in", 'if (hidden === "covered" && acts) {', 'if (false && acts) {'),
    ("the flag is not asked", "if (t.flag) return null;", ""),
    ('a secret field is typed into', 'if (writes && label && SECRET_FIELD.test(label))', 'if (false)'),
    ("open: a suggestion that is not the address is pressed", 'return m && (m[1] === url || m[1] === url.replace(/\\/$/, "")) && PRESSABLE', "return m && PRESSABLE"),
    ("open: of several suggestions one is pressed", "return hits.length === 1 ? Number(/\\[(\\d+)\\]/.exec(hits[0])[1]) : null;\n}\n\n/** The row for exactly", "return hits.length >= 1 ? Number(/\\[(\\d+)\\]/.exec(hits[0])[1]) : null;\n}\n\n/** The row for exactly"),
    ("open: a window that is not the suggestions' is pressed in", '|| !/^  - \\[\\d+\\] AXList\\b/.test(L[1] ?? "")) return null;', ') return null;'),
    ("open: the search row is taken for the address", 'if (m && (m[2] === url || m[2] === url.replace(/\\/$/, ""))) hits', 'if (m && m[2].startsWith(url)) hits'),
    ("open: Apple Events are asked with one window", "if (t.all.length > 1) try { known", "try { known"),
    ("wait has no bound", "Math.min(Number(b) || 20, 300)", "Number(b) || 20"),
    ("another session's window is used", 'if (other && !mine(other)) refuse(', 'if (false) refuse('),
    ("two commands act at once", "free = lock(CLAIMS, pid, wait);", "free = () => {};"),
    ("your own Chrome may be one with its own data folder", "const own = procs.filter((p) => !/--user-data-dir/.test(p.args));", "const own = procs;"),
    ("sameTab: a note Chrome adds makes another tab", "if (name.startsWith(`${title} - `)) return true;", ""),
    ("sameTab: a longer title is the same tab", "if (name.startsWith(`${title} - `)) return true;", "if (name.startsWith(title)) return true;"),
    ("sameTab: a name cut at a quote is another tab", "return q >= 0 && name === title.slice(0, q);", "return false;"),
    ("sameTab: any name of a quoted title matches", "return q >= 0 && name === title.slice(0, q);", "return q >= 0;"),
    ("eventWindowOf: the window's name is not asked", "sameTab(f(w.name), f(page)) && ", ""),
    ("TAB_NOTE: high memory usage stays in the title", "(?:High memory|Memory) usage", "Memory usage"),
    ("TAB_NOTE: a network error stays in the title", "|Network error)$/", ")$/"),
    ('NOTES: high memory usage is not a note', '(?:High memory|Memory) usage', 'Memory usage'),
    ('tabOf: a tab with no note is not found', 'filter((x) => forms(title).includes(x.title))', 'filter((x) => false)'),
    ("ofProfile: a window whose name ends in the profile's name in brackets is taken (the 0.4.1 rule)", "return title.slice(i + end.length + 3) === shown;", "return title.slice(i + end.length + 3) === shown || title.endsWith(`(${shown})`);"),
    ("shownName: the full name is asked before the given name", "e?.gaia_given_name || e?.gaia_name", "e?.gaia_name || e?.gaia_given_name"),
    ("shownName: a given name that is the profile's name shows twice", "if (gaia.toLowerCase() === local.toLowerCase()) return gaia;", ""),
    ("shownName: the same name in another case shows twice", "if (gaia.toLowerCase() === local.toLowerCase())", "if (gaia === local)"),
    ("shownName: a name the person chose is not shown", "if (!e.is_using_default_name) return `${gaia} (${local})`;", ""),
    ("shownName: another profile with the same given name is not asked", "return twin ? `${gaia} (${local})` : gaia;", "return gaia;"),
    ("profileOf: two profiles that show the same name are not told", "twins: dirs.filter((o) => o !== d && shownName(infoCache, o) === shown)", "twins: []"),
    ("profileWindows: two profiles that show the same name are acted in", "if (p.twins.length) throw new CantRun(", "if (false) throw new CantRun("),
    ("profileWindows: windows are matched by the profile's own name", "})).filter((w) => ofProfile(w.title, shown, only));", "})).filter((w) => ofProfile(w.title, p.name, only));"),
    ("snapshot: a window that asks for a password is acted in", "if (ownerStepOf(s.tree_markdown)) { console.log(ownerStep); process.exit(2); }", ""),
    # 0.5.0: one page scope for every page read (CC-18, CC-19)
    ("pageLines: a dialog or a sheet is not the page", "AX(?:WebArea|Sheet|Dialog)\\b/;", "AX(?:WebArea)\\b/;"),
    ("pageLines: the whole window is the page", 'export const pageLines = (markdown = "") => { const L = markdown.split("\\n"); return pageParts(L).idx.map((i) => L[i]).join("\\n"); };', 'export const pageLines = (markdown = "") => markdown;'),
    ("press, fill and type act in the browser's own controls", 'page = () => (ui ? outsideOf : pageLines)(s.tree_markdown);', 'page = () => s.tree_markdown;'),
    ("ownerStepOf: the menus and the tab strip count as the page", 'for (const l of pageLines(tree).split("\\n")) {', 'for (const l of tree.split("\\n")) {'),
    # the owner's step and secret fields (CC-3)
    ("ownerStepOf: a paragraph that names Touch ID is a prompt", 'if (dialog >= 0 || m[2] !== "StaticText" || text.length <= PROMPT) return hit[0];', "return hit[0];"),
    ("ownerStepOf: a prompt on the page is not found", 'if (dialog >= 0 || m[2] !== "StaticText" || text.length <= PROMPT) return hit[0];', ""),
    ("ownerStepOf: a dialog's long text is not a prompt", "if (/^(?:Sheet|Dialog)$/.test(m[2])) dialog = d;", ""),
    ("ownerStepOf: French prompts are not read", "|saisissez votre mot de passe", ""),
    ("SECRET_FIELD: an API key field is filled", "|api key", "", "secrets.mjs"),
    ("secretOf: a field of bullets is filled", ' || /= "•+"/.test(line)', ""),
    ('secretOf: a secure text field is filled', ' || /^\\s*- \\[\\d+\\] AXSecureTextField\\b/.test(line)', ''),
    ("secretOf: the field's own label is not read", "|| SECRET_FIELD.test(own) ", ""),
    ('fill and type do not check the field they found', 'if (writes && idx !== null && secretOf(label, lineOf(scope, idx)))', 'if (false)'),
    # the answers of cua-driver (CC-17)
    ("answerOf: a plain-text answer breaks the command", "catch { return { text: t }; }", "catch { throw new Error(`${t} is not valid JSON`); }"),
    ("refusalOf: the status-refused shape is read as done", 'if (r.effect !== "refused" && r.status !== "refused" && !r.code && !r.refusal) return null;', 'if (r.effect !== "refused" && !r.code) return null;'),
    ("what cua-driver did is not said", "if (said) console.log(said);", ""),
    ("cua: a text answer with an error exit is taken as an answer", "if (code === 0 || r.text === undefined) return r;", "return r;"),
    # exit 5 apart from exit 1 (CC-6)
    ("a fault ends with exit 1, like a refusal", "process.exit(5);\n  });", "process.exit(1);\n  });"),
    ("a missing cua-driver is not named", 'if (r.error?.code === "ENOENT") throw new CantRun("cua-driver is not installed: README, Install, step 1");', ""),
    # doctor (CC-7, CC-14)
    ("doctor stops at the first check that fails", 'let r; try { r = fn(); } catch (e) { r = fail(e.message.split("\\n")[0]); }', "let r = fn();"),
    ("doctor exits 0 when a core check fails", "return ok ? 0 : 5;", "return 0;"),
    ("doctor does not ask the driver's health report", 'const h = cua("health_report", {});', "const h = {};"),
    # claims and .env (CC-8, CC-15)
    ("the claims follow $TMPDIR", 'export const claimsOf = (env = process.env) => path.join(homeOf(env), "claims");', 'export const claimsOf = (env = process.env) => path.join(env.TMPDIR ?? "/tmp", "chrome-control");'),
    ("every key of .env goes into the environment", ".filter(([k]) => ENV_NAMES.test(k))", ""),
    ("windows asks Apple Events with no tab claims", "if (!claims.length) return [];", ""),
    # run (CC-5)
    ("run goes on after a step fails", "if (code !== 0) {", "if (false) {"),
    ("run: an assert that does not hold is exit 1", 'const code = st.verb === "assert" && r.code === 1 ? 6 : r.code;', "const code = r.code;"),
    ('run: a secret field is filled', 'if (SECRET_FIELD.test(field)) no(', 'if (false) no('),
    ("run: a variable named like a secret is carried", "if (SECRET_VAR.test(n)) no(", "if (false) no("),
    ("run: a value that does not match its pattern is used", '!new RegExp(`^(?:${p})$`).test(given[n])', "false"),
    ("run: an address that is not http(s) is opened", 'if (verb === "open" && !/^https?:\\/\\//.test(filled[0])) no(', "if (false) no("),
    ("run: an unknown verb is run", "const arity = Object.hasOwn(STEP_VERBS, verb) ? STEP_VERBS[verb] : null;", "const arity = STEP_VERBS[verb] ?? [0, 9];"),
    ("run --check acts", 'if (flags.has("--check")) {', "if (false) {"),
    # the browser table and the tool's own browsers (CC-11, CC-16)
    ("mainOf: an app whose name begins the same is the browser", "/Applications/${p}\\\\.app/Contents/MacOS/", "/.*/Contents/MacOS/"),
    ("mainOf: a command that names the browser's path is the browser", "`^(?:/Users/[^/]+)?/Applications/${p}", "`/Applications/${p}"),
    ("find and wait print a long hit cut before the match", "if (at < 0 || at + needle.length <= width - 1) return", "if (true) return"),
    ("ownBrowserOf: a folder that begins the same is the browser", "mainOf(row, p.args) && userDataDirOf(p.args) === dir)", "mainOf(row, p.args) && (userDataDirOf(p.args) ?? \"\").startsWith(dir))"),
    ("unmeasured: a browser with no lab run is driven", "!row.measured && !env.CHROME_CONTROL_UNMEASURED ?", "false ?"),
    ("labelled: any name is put in quotes", "return name && m[3].includes(`(${name})`) ?", "return name ?"),
    ("Brave's names are not put in quotes", 'labelled(oneLine(answer.tree_markdown ?? "", answer.elements), answer.elements);', 'oneLine(answer.tree_markdown ?? "", answer.elements);'),
    # whole lines and cut walks (CC-4, CC-13)
    ("find and wait search cut lines", "compact(s.tree_markdown, ui, 0)", "compact(s.tree_markdown, ui)"),
    ("read --raw cuts each line", 'console.log([all[0], ...all.slice(from, from + lines)].join("\\n"));', 'console.log([all[0], ...all.slice(from, from + lines)].map((l) => l.slice(0, 180)).join("\\n"));'),
    ("a cut walk is not said", "if (n) return `read the first ${n} elements", "if (false) return `read the first ${n} elements"),
    ("findTab: only the kept window is asked", "for (const w of [...windows.filter((x) => x.id === win), ...windows.filter((x) => x.id !== win)]) {", "for (const w of [...windows.filter((x) => x.id === win)]) {"),
    ("findTab: the first tab is place 0", "if (at >= 0) return { win: w.id, index: at + 1 };", "if (at >= 0) return { win: w.id, index: at };"),
    ("show: the window is reached by its place", 'const w = ws.objectWithID(key), tab = w.valueForKey("tabs").objectWithID(url);', 'const w = ws.objectAtIndex(0), tab = w.valueForKey("tabs").objectWithID(url);'),
    ("show: a tab in another window is shown there", 'if (at.win !== key) return mode === "show" ? JSON.stringify({ moved: at.win })', 'if (false) return mode === "show" ? JSON.stringify({ moved: at.win })'),
    ("homeTabOf: another session's tab comes back", " && !claimed.includes(prev)", ""),
    ("homeTabOf: the session's own tab comes back", "prev && prev !== kept.tab_id && ", "prev && "),
    ("a tab is called closed after one look", "if (r.index === undefined && !r.moved) { sleep(1); r = show(); }", ""),
    ("a kept tab is put back after its command", "      shown = null;   // kept: the new tab stays on show", "      // kept: the new tab stays on show"),
    ("close-tab leaves the window on any tab", 'const back = myTab.home ? JSON.parse(appleEvent("show", t.pid, myTab.event_window, myTab.home)) : {};', "const back = {};"),
    ("tab: a window that matches none is refused at once", "for (let look = 0; !like.length && look < 5; look++) { sleep(0.3); s = snapshot(t, ask); like = windowsLike(eventWindows(t.pid), titleOf(s), stripOf(s.tree_markdown)); }", ""),
    ("tab: none is called two", "if (like.length > 1) refuse(", "if (like.length !== 1) refuse("),
    ("close-tab lets go of a tab that did not close", 'if (JSON.parse(appleEvent("where", t.pid, myTab.event_window, myTab.tab_id)).win) refuse(', "if (false) refuse("),
    ("a covered window is not raised", 'raised = hid === "covered" && raiseWindow();', "raised = false;"),
    ("a covered window is raised after its tab is shown", 'const hid = cmd === "open" ? null : hiddenOf(t), raised = hid === "covered" && raiseWindow();\n  let s = myTab ? enter() : cmd === "signin" || cmd === "shot" ? noDebugging(readTree(t)) : snapshot(t), stale = staleOf(s.tree_markdown);', 'let s = myTab ? enter() : cmd === "signin" || cmd === "shot" ? noDebugging(readTree(t)) : snapshot(t), stale = staleOf(s.tree_markdown);\n  const hid = cmd === "open" ? null : hiddenOf(t), raised = hid === "covered" && raiseWindow();'),
    ("a raised window is not asked again", "const hidden = raised ? hiddenOf(t) : hid,", "const hidden = raised ? null : hid,"),
    ("raise: a window that is not there is raised", 'if (ObjC.unwrap(w.valueForKey("id")) === undefined) return "no such window"; ', ""),
    ("mask: output is not guarded", "  guardOutput(KNOWN, console, USAGE.match(/<[a-z][^<>\\n]*>/g));\n", ""),
    ("mask: a known key format is printed", "for (const re of KEY_FORMATS) t = t.replace(re, hidden);", "", "secrets.mjs"),
    ('mask: a key told by its label is printed', 'for (const k of secretsIn(s.tree_markdown, s.elements)) KNOWN.add(k);', ''),
    ("mask: a token in an address is printed", "return t.replace(IN_ADDRESS,", "return t; t.replace(IN_ADDRESS,", "secrets.mjs"),
    ("mask: a line is cut before it is masked", "const l = mask(line, KNOWN); return l.length > cut", "const l = line; return l.length > cut"),
    ("mask: a hit is cut before it is masked", "around(mask(l.trim(), KNOWN), x)", "around(l.trim(), x)"),
    ("mask: a receipt holds a key", "JSON.stringify(maskAll(receipt), null, 1)", "JSON.stringify(receipt, null, 1)"),
    ("key-to-env: a key goes into a file that git would commit", "if (!ignoredByGit(envFile)) refuse(", "if (false) refuse("),
    ('private files: an old file keeps its mode', 'export function writePrivate(file, text) { if (existsSync(file)) chmodSync(file, 0o600);', 'export function writePrivate(file, text) {'),
    ("the tool does not start through a symlink", "realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)", "process.argv[1] === fileURLToPath(import.meta.url)"),
    ("settle: a clock on the page counts as an answer", "now.some((l) => !had.has(l)),", "lines.some((l) => !all.has(l.trim())),"),
    ("settle: a page that loads is taken as done", '\\] AXButton "Stop"/.test(l)) ||', '\\] AXButton "Stop"/.test("")) ||'),
    ("settle: a spinner that was there before counts as waiting", "busy(l.trim()) && !had.has(still(l))", "busy(l.trim())"),
    ("an action is not named again when its element went stale", "if (no && staleRef(no) && sent < 4)", "if (false)"),
    ("an action that was refused is sent again", "if (no && staleRef(no) && sent < 4)", "if (no && sent < 4)"),
    ("windowsLike: a title that counts is another window", 'like((x) => still(x ?? ""))', "[]"),
    ("front guard: an action goes out before it watches", "  if (ACTS.test(tool)) guarded();\n  const dir", "  const dir"),
    ("front guard: a launch goes out before it watches", "  if (ACTS.test(tool)) guarded();\n  const r = spawnSync", "  const r = spawnSync"),
    ("front guard: the app in front is not put back", "app.activateWithOptions(2); times += 1;", "times += 1;"),
    ('front guard: a person cannot take the browser', 't < 90 && times < 3', 't < 90 && times < 99'),
    ("front guard: open runs without it", 'if (cmd === "open" || cmd === "close-tab" ||', 'if (cmd === "close-tab" ||'),
    ("front guard: your own browser is taken for the new one", "!had.includes(String(p)) && ", ""),
    ('front guard: launch runs without it', 'guardFront(APP.bundle, before, allProcs().filter((x) => x.args.startsWith(APP.path)).map((x) => x.pid)); ', ''),
    ('front guard: tab runs without it', '      guardFront(p.pid, before);\n', ''),
    ("sites: a name inside another host is the site", "host === site || host.endsWith(`.${site}`)", "host.includes(site)", "sites.mjs"),
    ("sites: every command warns again", "if (now - read(f) < 12 * 3600_000) return null;", "", "sites.mjs"),
    ("sites: two sessions act at once on a site", "String(at + site.pace * 1000)", "String(at)", "sites.mjs"),
    ("sites: the pace is not kept", "sleep(turn); return turn;", "return turn;"),
    ("wait: a page at another host is read", "between polls the window is free for other sessions\n      stayInside(s);", "between polls the window is free for other sessions"),
    ("a key in one text with its label is printed", "if (SECRET_FIELD.test(near))", "if (false)", "secrets.mjs"),
    ("a private key is printed line by line", "if (pem) for", "if (false) for", "secrets.mjs"),
    ("collect: a clock is a movement", 'y !== null && y0 !== null ? y !== y0 : r.state !== "same"', 'r.state !== "same"'),
    ("sign-in: a refusal of the site is a success", "if (/not (?:allowed", "if (false && /not (?:allowed"),
    ("a minimised kept window is passed over", "x.is_on_screen || x.window_id === keep", "x.is_on_screen"),
    ("open: any address is opened", "if (address !== undefined && !/^https?", "if (false && !/^https?"),
    ("the debugging question is answered by an agent", "if (debugPromptOf(s.tree_markdown)) {", "if (false) {"),
    ("terminal codes are printed", "plain(mask(x, known))", "mask(x, known)", "secrets.mjs"),
    ("approve: a program approves", "if (!isatty(0) || !isatty(1)) return null;", "return 'yes';"),
    ("approve: an approval never ends", "&& Number(x.until) > now", "", "approvals.mjs"),
    ("sign-in runs without an approval", "if (wanted && !approved(homeOf(), wanted.ok))", "if (false)"),
    ("sign-in: a field in the page is taken for the address bar", "L.filter((_, i) => !page.has(i))", "L"),
    ("sign-in: a new account is made", "(?:sign in|log in", "(?:sign in|sign up|log in", "signin.mjs"),
    ('sign-in: another account that ends the same is taken', 'words(h).includes(a) &&', 'words(h).some((w) => w.endsWith(a)) &&', 'signin.mjs'),
    ('sign-in: a permission is given for the owner', 'souhaite accéder/i.test(text)) return "a permission to give";', 'souhaite accéder/i.test(text)) return null;', 'signin.mjs'),
    ("scroll: the wheel turns at the middle of the page", "...(box ? { x:", "...(false ? { x:"),
    ("collect: it ends on a repeated text", "none = done.moved ? 0 : none + 1;", "none = 2;"),
    ("a closed pop-up counts as a window", "return seen.length ? titled.filter(", "return false ? titled.filter("),
    ("places: any address is opened", "if (address !== undefined && barred(hostOf(address))) {", "if (false) {"),
    ("places: any page is read", 'if (cmd !== "open" && cmd !== "close-tab") stayInside(s);', ""),
    ("settle: a page that answers with the same text is waited for", "worked && !now.changed)", "false)"),
    ('hostile: a text with line breaks makes lines', '(i > last && e?.role === m[3] && e.depth * 2 === m[1].length)', 'true'),
    ('hostile: only the numbers are compared, not the text', 'if (typeof x !== "string") continue;', 'continue;'),
    ('hostile: the page can hold the address bar', 'const m = page.has(i) ? null : /^\\s*- (?:\\[\\d+\\] )?AXTextField "Address', 'const m = /AXTextField "Address'),
    ('elementOf: a number inside a text is taken', 'const m = /^\\s*- \\[\\d+\\] AX(\\w+)(.*)$/.exec(l);', 'const m = /\\[\\d+\\] AX(\\w+)(.*)$/.exec(l);'),
    ('elementOf: a lone … is any element', 'label.length > 1 && label.endsWith("…")', 'label.endsWith("…")'),
    ('lineOf: a number inside a text is taken', 'l.trimStart().startsWith(`- [${idx}] `)', 'l.includes(`[${idx}] `)'),
    ('holdsPage: a longer host is the same page', '&& (full === bar || bar.endsWith("/") || /[/?#]/.test(full[bar.length]))', ''),
    ('lock: a release asks the file first', 'if (!freed && tried(', 'if (!freed && nameOf(owner) === me && tried('),
    ('lock: a name that was never put back is lost', 'if (stray) tried(', 'if (false) tried('),
    ('claims are not asked again under the lock', '{ hold(t.pid, 30); taken(); }', '{ hold(t.pid, 30); }'),
    ('the lock goes while an action may still land', '{ drain(); free(); free = null; }', '{ free(); free = null; }'),
    ('places: an action is named again on another host', 'if (x !== s) stayInside(x);   // named', '// named'),
    ('places: close-tab closes anywhere', '    stayInside(s, "nothing closed");\n', ''),
    ('close-tab: a refusal is a success', 'if (no) refuse(`refused by cua-driver: ${no}; nothing closed`)', 'if (false) refuse(`refused by cua-driver: ${no}; nothing closed`)'),
    ('close-tab: an open tab is said to be closed', 'if (left >= tabs) refuse(', 'if (false) refuse('),
    ('key-to-env: a line break or a quote is written', "if (/['\\u0000-", "if (false && /['\\u0000-"),
    ('key-to-env: any name is written', '|| ENV_NAMES.test(a)) refuse(', ') refuse('),
    ('key: a paste goes into a secret field that has the focus', 'if (types && s.tree_markdown', 'if (false && s.tree_markdown'),
    ("run: a variable's value becomes an option", 'if (filled.some((x) => x.startsWith("--"))) no(', 'if (false) no('),
    ("sign-in: the site's own code is overlooked", 'if (step || /AXSecureTextField/.test(text)) return', 'if (false) return'),
    ('sign-in: a consent beside the account is small print', 'handOver(text, row !== null || text === picked);\n      if (own)', 'handOver(text, row !== null || text === picked);\n      if (own && row === null)'),
    ('sign-in: a button that does something else with the account is a choice', ' && !NOT_A_CHOICE.test(h.text.join(" "))', '', 'signin.mjs'),
    ("sign-in: another account's name in the entry is overlooked", '!words(h).some((w) => w !== a &&', '!words(h).some((w) => false && w !== a &&', 'signin.mjs'),
    ("a secret field's short value is printed", 'value.trim().length >= 6', 'value.trim().length >= 20', 'secrets.mjs'),
    ('a wrapper parts a key from its label', 'if (!texts.some(Boolean)) continue;', 'if (false) continue;', 'secrets.mjs'),
    ("the elements' whole texts are not asked for keys", 'look((elements ?? []).map(', 'look([].map(', 'secrets.mjs'),
    ('collect: letters that no person can see are written', 'lines.push(noTags(plain(mask(l, KNOWN))))', 'lines.push(noTags(mask(l, KNOWN)))'),
    ('a browser may be named ..', '/^\\w[\\w.-]{0,39}$/', '/^[\\w.-]{1,40}$/'),
    ('a picture stays open to others', 'if (existsSync(file)) chmodSync(file, 0o600);   // again', ';   // again'),
    ('a closed pop-up counts in your own browser', 'named.filter((x) => x.is_on_screen || x.shown !== undefined)', 'named'),
    ('front guard: the app in front is asked too late', 'if (app.isNil() || mine(app, Number(first)))', 'app = ws.frontmostApplication; if (mine(app, Number(app.processIdentifier)))'),
    ("a window on another desktop is read as an empty page", "if (s.background_input?.exact_window?.status === \"ax_unresolved\" && waited >= 2) throw", "if (false) throw"),
    ("another window is used in place of one on another desktop", "if (kept && p.off?.includes(kept.window_id)) throw", "if (false) throw"),
    ("a click by pixels is sent twice", "(x) => (x === s ? begin(\"click\", { ...here, x: Number(a), y: Number(b) }) : null)", "() => begin(\"click\", { ...here, x: Number(a), y: Number(b) })"),
    ("a verdict is given before the driver has answered", "    if (since === null) return null;\n    if (quiet && !now.loading && worked", "    if (quiet && !now.loading && worked"),
    ("scroll: a driver that is slow to answer is the end of the page", "    if (since === null) return null;\n    if (quiet && (y", "    if (since === null && waited < 3) return null;\n    if (quiet && (y"),
    ("a driver that never answers is taken for done", "if ((Date.now() - t0) / 1000 >= PATIENCE) {", "if ((Date.now() - t0) / 1000 >= PATIENCE) return waited; if (false) {"),
    ("collect: a bar fixed at the foot passes for the end", "return P.every((e) => e.frame ||", "return P.slice(-1).every((e) => e.frame ||"),
    ("collect: the menu bar counts as a part of the page", "E.slice(i + 1, n < 0 ? undefined : i + 1 + n)", "E.slice(i + 1)"),
    ("collect: the end is said while more lies below", "none >= 2 && endInSight(s) !== false", "none >= 2"),
    ("scroll: a scroll that the browser let pass is not sent again", "if (done.state !== \"refused\" && !done.moved && !atEnd())", "if (false)"),
    ("a driver that ended is not started again for a read", "if (!(e instanceof Gone) || last) throw e;", "throw e;"),
    ("a driver that ended is not started again for an action", "if (!(e instanceof Gone)) throw e; fault(\"the driver had ended and was started again\"); ensureDriver(); return (got = EXPIRED);", "throw e;"),
    ("an old reference is sent to a new driver", "return args.snapshot_id ? EXPIRED : cua(tool, args, true);", "return cua(tool, args, true);"),
    ("the shared driver is used", '"--socket", DRIVER], { encoding: "utf8"', '], { encoding: "utf8"'),
    ("page text can hold a tag", "noTags(plain(mask(x, known)), own)", "plain(mask(x, known))", "secrets.mjs"),
    ("an invisible letter carries a tag past the guard", "noTags(plain(mask(x, known)), own)", "plain(noTags(mask(x, known), own))", "secrets.mjs"),
    ("a key with a tag's sign is not known any more", "noTags(plain(mask(x, known)), own)", "plain(mask(noTags(x, own), known))", "secrets.mjs"),
    ("the tool's own <text> is changed", "own.some((o) => all.startsWith(o, at))", "false", "secrets.mjs"),
    ("read --json holds a tag's sign", '.replaceAll("<", "\\\\u003c")', ""),
    ("a row's text copied from a print is not found", "forms(text).some((x) => l.includes(`\"${x}\"`))", "l.includes(`\"${text}\"`)"),
    ("two buttons that print the same are one", "names = forms(cut ? label.slice(0, -1) : label);", "names = [cut ? label.slice(0, -1) : label];"),
    ("a name that the tree cut hides what follows", "const p = cut ? markdown.indexOf(open + x.slice(0, 12), from) : -1;", "const p = -1;"),
    ("a read that fails counts as a fault", "if (!gone && ACTS.test(tool)) fault(", "if (!gone) fault("),
    ("page text does not say whose it is", "${host ? `, text from ${host}` : \"\"}", ""),
    ("the mark of a button is read from a page's text", r"const PRESSABLE = /actions=\[[^\]]*press[^\]]*\]\]$/;", r"const PRESSABLE = /actions=\[[^\]]*press/;"),
    ("a text's line break stays when nothing gets shorter", "if (flat !== x.slice(0, n)) markdown", "if (flat.length < n) markdown"),
    ("the driver's texts are not read in their order", "from += close.length;", "from = at + start.length;"),
    ("an action is sent again after any refusal", "if (no && staleRef(no) && sent < 4)", "if (no && sent < 4)"),
    ("a driver that died in the middle counts as gone", "const gone = /daemon is not running on/.test(err);", "const gone = true;"),
    ("a fault is not noted for a read", 'fault("the driver had ended and was started again"); ensureDriver();\n', 'ensureDriver();\n'),
    ("a fault is not noted for an action", 'fault("the driver had ended and was started again"); ensureDriver(); return', 'ensureDriver(); return'),
    ("a driver that dies in the middle is not noted", "if (!gone && ACTS.test(tool)) fault(`the driver failed during ${tool}`);", ""),
    ("old faults are counted", "now - Date.parse(m[1]) < 7 * 86_400_000", "true"),
    ("a file of keys may be attached", "if (CREDENTIAL.test(path.basename(real)) || CREDENTIAL.test(path.basename(file)) || KEPT.test(real)) return", "if (false) return", "files.mjs"),
    ("a file is known by the link's name only", "const real = realpathSync.native(file);", "const real = file;", "files.mjs"),
    ("a key in a file's text is not looked for", 'if (KEY_FORMATS.some((f) => new RegExp(f.source, f.flags.replace("g", "")).test(x))) return "a key stands in it";', "", "files.mjs"),
    ("a copy of a hidden file is open to others", "chmodSync(c, 0o600); return", "chmodSync(c, 0o644); return", "files.mjs"),
    ("old copies stay for ever", "> 86_400_000) rmSync(path.join(dir, f), { recursive: true, force: true });", "> 86_400_000) void 0;", "files.mjs"),
    ("a folder of someone else is cleared with the copies", "if (/^\\d{13}-\\d+$/.test(f) && Date.now() - Number(f.slice(0, 13)) > 86_400_000)", "if (!(Date.now() - Number(f.slice(0, 13)) <= 86_400_000))", "files.mjs"),
    ("a large text is searched at its start only", "at < size && (text || at === 0)", "at < size && at === 0", "files.mjs"),
    ("a key across two pieces is missed", "piece(file, at, step + lap)", "piece(file, at, step)", "files.mjs"),
    ("a key in a text of two bytes a letter is missed", 'wide ? raw.replace(/\\0/g, "") : raw', "raw", "files.mjs"),
    ("a Keynote presentation counts as a key", 'if (/\\.key$/i.test(real) && piece(real, 0, 4).startsWith("PK\\x03\\x04")) return keyIn(real);', "", "files.mjs"),
    ("two files of one name get one place", "if (!names.has(x.toLowerCase()))", "if (true)", "files.mjs"),
    ("a download that had begun before is taken", "!before.inodes.has(s.ino) &&", "", "files.mjs"),
    ("what another session downloads is taken", "&& (!only || only.has(s.ino))", "", "files.mjs"),
    ("a file from another site is taken", "all.length === 1 && !all[0].from.length &&", "all.length === 1 &&"),
    ("the kept window is dropped as a bubble", "if (x.window_id === keep) return true; const title", "const title"),
    ("what the focus changed counts as taken", "s = settle(t, s, was, 0.4).s; was = {", "void {"),
    ("the clipboard goes back only when the command ends well", 'process.on("exit", tidy);', ""),
    ("a dialog that stays open is called cancelled", 'y === "still-open" ? 1 : 0', "0"),
    ("a download that is still coming counts as done", "&& !coming.some((c) => c.name === `${f.name}.crdownload`)", "", "files.mjs"),
    ("a download goes over another file", "if (existsSync(to)) throw new Error(`${to} is there already`);", "", "files.mjs"),
    ("a person's block of downloads is undone", "{ automatic_downloads: 1, ...values }", "{ ...values, automatic_downloads: 1 }", "files.mjs"),
    ("Brave's own way to ask for a place is not known", "p.download?.prompt_for_download ?? byDefault", "p.download?.prompt_for_download === true", "files.mjs"),
    ("a person's wish to be asked for a place is undone", "{ prompt_for_download: false, ...p.download }", "{ ...p.download, prompt_for_download: false }", "files.mjs"),
    ("the names in the file dialog are printed", "if (deep >= 0 && (d < 0 || d > deep)) {", "if (false) {"),
    ("a bubble counts as a window", "const real = windows.filter((x) => { if (x.window_id === keep) return true; const title = ask(x.window_id); return title === null ? !(x.is_on_screen && x.on_current_space) : title === undefined || title.includes(suffix); });", "const real = windows;"),
    ("the file dialog counts as a window", "title === null ? !(x.is_on_screen && x.on_current_space) :", "title === null ? true :"),
    ("a steps file may attach a file of keys", "if (g.code === 2) no(`step \"${id}\": ${g.why}`, 2);", ""),
    ("a file is pasted into a secret field", "if (SECRET_FIELD.test(a) || secretOf(a, line)) refuse(", "if (false) refuse("),
    ("the clipboard is never told to go back", "tidy = () => { rmSync(flag, { force: true });", "tidy = () => {"),
    ("attach says done when the page took nothing", "report(t, was, done); process.exit(took ? 0 : 1);", "report(t, was, done); process.exit(0);"),
    ("a target that is there is known only after the press", "if (!b.endsWith(\"/\") && existsSync(path.resolve(b)) && !statSync(path.resolve(b)).isDirectory()) refuse(", "if (false) refuse("),
]

SLOW = "/run whole|real terminal|one process at a time/"; MANY = {"property.test.mjs", "chaos.test.mjs"}; LONG = "whatever the driver does"   # minutes of whole commands: last, and by itself
TESTS = sorted(f for f in FILES if f.endswith(".test.mjs"))
# the fastest first, for the first test that fails is enough: single rules, then thousands of made-up pages, then whole commands
STAGES = [[f"--test-skip-pattern={SLOW}", *(f for f in TESTS if f not in MANY)], [f"--test-skip-pattern={SLOW}", *sorted(MANY)], [f"--test-name-pattern={SLOW}", f"--test-skip-pattern=/{LONG}/"], [f"--test-name-pattern=/{LONG}/", "chaos.test.mjs"]]
WHOLE = threading.Semaphore(3)   # whole commands wait for a (made-up) driver, with time limits: too many at once and they fail by themselves

def proof(m):
    name, old, new, file = (*m, SRC)[:4]   # a guard of another module names its file fourth
    if source[file].count(old) != 1:
        return name, "NOT ONE", ""
    by = fails(file, old, new)
    if by is None:
        return name, "MISSED", ""
    # The same test has to pass now with nothing taken out. On a busy Mac a test can fail by its time limit, and that
    # passed for a proof: eight unchanged copies were all "caught" (seen 2026-12-31).
    return name, "UNSURE" if fails(SRC, "", "", by) else "caught", by

def fails(file, old, new, test=None):
    """The name of the first test that fails in a copy of the files with this one change, or None. `test`: only that one."""
    with tempfile.TemporaryDirectory(prefix="cc-proof-") as d:
        for f in FILES:
            open(os.path.join(d, f), "w").write(source[f].replace(old, new) if f == file else source[f])
        for folder in ("docs", "lab", "skills", "REVIEW.md"):   # read by tests, never written
            os.symlink(os.path.join(ROOT, folder), os.path.join(d, folder))
        def alone(test):
            if test.startswith("exit "):
                return STAGES[0]
            return [test] if test.endswith(".mjs") else ["--test-name-pattern=^" + re.sub(r"([.*+?^${}()|\[\]\\/])", r"\\\1", test) + "$"]
        def run(only, sure=False):
            p = subprocess.Popen(["node", "--test", "--test-reporter=tap", *only], cwd=d, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, start_new_session=True)
            for line in p.stdout:
                if line.lstrip().startswith("not ok"):
                    by = re.sub(r"\\(.)", r"\1", re.sub(r"^\s*not ok \d+ - ", "", line).strip())
                    # It has to fail again by itself. One test ran out of time beside the others, and so "caught" 30 rules
                    # that it has nothing to do with (seen 2027-01-02).
                    if not sure or run(alone(by)):
                        with contextlib.suppress(ProcessLookupError, PermissionError):   # it ended meanwhile; macOS says "not permitted" then
                            os.killpg(p.pid, signal.SIGTERM)
                        p.stdout.close(); p.wait()
                        return by
            return f"exit {p.returncode}" if p.wait() and not sure else None
        if test:
            with WHOLE:
                return run(alone(test))
        for n, stage in enumerate(STAGES):
            with (WHOLE if n > 1 else contextlib.nullcontext()):
                by = run(stage, sure=True)
            if by: return by

only = [w for w in sys.argv[1:] if w != "--check"]   # words: run the proofs whose name holds one of them
none = [w for w in only if not any(w in m[0] for m in MUTATIONS)]
if none:   # nothing taken out is nothing proved
    sys.exit("no proof has a name with: " + ", ".join(none))   # and before the next check, or this script's own test would fail in every copy, and so catch every proof (seen 2026-12-31)
old = [m[0] for m in MUTATIONS if source[(*m, SRC)[3]].count(m[1]) != 1]
if old:   # known in a moment, not after an hour
    sys.exit("these proofs name a text that is not in the code exactly once, so they prove nothing: " + "; ".join(old))
if "--check" in sys.argv:
    print(f"{len(MUTATIONS)} proofs, each names one text of the code"); sys.exit(0)
if fails(SRC, "", ""):   # in a copy like every proof's: a test that fails there for another reason would "catch" everything
    sys.exit("the tests fail before any guard is removed: fix that first")
MUTATIONS = [m for m in MUTATIONS if not only or any(w in m[0] for w in only)]
missed = 0
with ThreadPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) // 2)) as pool:
    for name, verdict, by in pool.map(proof, MUTATIONS):
        print(f"{verdict:8}{name}{f'   <- {by}' if by else ''}", flush=True)
        missed += verdict != "caught"
print(f"{len(MUTATIONS)} proofs, {missed} missed or unsure")
sys.exit(1 if missed else 0)

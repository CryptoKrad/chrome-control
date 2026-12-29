#!/usr/bin/env python3
"""Removal proofs: each guard of chrome-control.mjs is taken out in turn and `node --test` must fail.
Run from the repo root: python3 lab/proofs.py. Each proof runs on a copy of the two files in a temp folder, several at
once, so the checkout is never edited and a proof never sees another proof's change."""
import os, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, TEST = "chrome-control.mjs", "chrome-control.test.mjs"
src = open(os.path.join(ROOT, SRC)).read()
MUTATIONS = [
    ("covered: a strip left over still counts as covered", "return left.length === 0;", "return left.length <= 1;"),
    ("covered: the screen's edge is not asked", "const on = screen && outside(win, screen).length ?", "const on = false && outside(win, screen).length ?"),
    ("claim: a second session may write over it", "if (take) renameSync(draft, file); else linkSync(draft, file);", "renameSync(draft, file);"),
    ("claim: another project's default session is the same", "held.session === me.session && held.cwd === me.cwd ? null : held", "held.session === me.session ? null : held"),
    ("lock: a live holder's lock is taken", "if (held ? !alive(held) :", "if (held ? true :"),
    ("lock: a dead holder's lock is kept", "if (held ? !alive(held) :", "if (held ? false :"),
    ("stale: one read is enough", "first && second && first.page === second.page ? second : null", "first && second ? second : null"),
    ("stale: a tab and a page that differ are not told", "return tab && page && !tab.startsWith(page) && !page.startsWith(tab) ? { tab, page } : null;", "return null;"),
    ("compact: the column copy is printed", 'skip = m[2] === "Column" ? d : -1;', "skip = -1;"),
    ("compact: an empty text prints a line", "if (!rest && (said || PLAIN.test(m[2]))) continue;", "if (!rest && PLAIN.test(m[2])) continue;"),
    ("compact: a label's text stays before its field", "=== open.length) out.pop();", "=== open.length) out.length;"),
    ("compact: the browser's menus are printed", "!page.has(i + 1) && !/AXMenu/.test(l))", "!page.has(i + 1))"),
    ("elementOf: the role is asked as typed", "m[1].toLowerCase() !== want", 'm[1] !== role.replace(/^AX/, "")'),
    ("elementOf: a cut label matches nothing", "if (cut !== null) return", "if (cut === undefined) return"),
    ("elementOf: a label on several lines is pressed", "if (one.length === 1) return Number(", "if (one.length >= 1) return Number("),
    ("oneLine: a two-line label stays on two lines", "else out[out.length - 1] += ` ${l.trim()}`;", "else out.push(l);"),
    ("changed: a line twice counts once", "if (n) had.set(l.trim(), n - 1); return !n;", "return !n;"),
    ("a covered window is acted in", 'if (hidden === "covered" && acts) {', 'if (false && acts) {'),
    ("the flag is not asked", "if (t.flag) return null;", ""),
    ("a secret field is typed into", '(cmd === "fill" || cmd === "type") && SECRET_FIELD.test(a)', 'cmd === "fill" && SECRET_FIELD.test(a)'),
    ("open: a suggestion that is not the address is pressed", 'return m && (m[1] === url || m[1] === url.replace(/\\/$/, "")) && /actions', "return m && /actions"),
    ("open: of several suggestions one is pressed", "return hits.length === 1 ? Number(/\\[(\\d+)\\]/.exec(hits[0])[1]) : null;\n}\n\n/** The new tab page's", "return hits.length >= 1 ? Number(/\\[(\\d+)\\]/.exec(hits[0])[1]) : null;\n}\n\n/** The new tab page's"),
    ("open: a window that is not the suggestions' is pressed in", 'const row = /AXWebArea "Omnibox Popup"/.test(list.tree_markdown ?? "") ? suggestionOf', 'const row = true ? suggestionOf'),
    ("open: Apple Events are asked with one window", "if (t.all.length > 1) try { known", "try { known"),
    ("wait has no bound", "Math.min(Number(b) || 20, 300)", "Number(b) || 20"),
    ("another session's window is used", "if (other && (other.session !== session || other.cwd !== me.cwd)) {", "if (false) {"),
    ("two commands act at once", "free = lock(CLAIMS, pid, wait);", "free = () => {};"),
    ("your own Chrome may be one with its own data folder", "const own = procs.filter((p) => !/--user-data-dir/.test(p.args));", "const own = procs;"),
    ("sameTab: a note Chrome adds makes another tab", "if (name.startsWith(`${title} - `)) return true;", ""),
    ("sameTab: a longer title is the same tab", "if (name.startsWith(`${title} - `)) return true;", "if (name.startsWith(title)) return true;"),
    ("sameTab: a name cut at a quote is another tab", "return q >= 0 && name === title.slice(0, q);", "return false;"),
    ("sameTab: any name of a quoted title matches", "return q >= 0 && name === title.slice(0, q);", "return q >= 0;"),
    ("eventWindowOf: the window's name is not asked", "sameTab(w.name, page) && ", ""),
    ("TAB_NOTE: high memory usage stays in the title", "(?:High memory|Memory) usage", "Memory usage"),
    ("TAB_NOTE: a network error stays in the title", "|Network error)$/", ")$/"),
    ("NOTES: high memory usage is not a note", '" - High memory usage - ", ', ""),
    ("tabOf: a tab with no note is not found", "['\"', ...NOTES]", "NOTES"),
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
    ("press, fill and type act in the browser's own controls", "page = () => (ui ? s.tree_markdown : pageLines(s.tree_markdown));", "page = () => s.tree_markdown;"),
    ("ownerStepOf: the menus and the tab strip count as the page", 'for (const l of pageLines(tree).split("\\n")) {', 'for (const l of tree.split("\\n")) {'),
    # the owner's step and secret fields (CC-3)
    ("ownerStepOf: a paragraph that names Touch ID is a prompt", 'if (dialog >= 0 || m[2] !== "StaticText" || text.length <= PROMPT) return hit[0];', "return hit[0];"),
    ("ownerStepOf: a prompt on the page is not found", 'if (dialog >= 0 || m[2] !== "StaticText" || text.length <= PROMPT) return hit[0];', ""),
    ("ownerStepOf: a dialog's long text is not a prompt", "if (/^(?:Sheet|Dialog)$/.test(m[2])) dialog = d;", ""),
    ("ownerStepOf: French prompts are not read", "|saisissez votre mot de passe", ""),
    ("SECRET_FIELD: an API key field is filled", "|api key", ""),
    ("secretOf: a field of bullets is filled", ' || /= "•+"/.test(line)', ""),
    ("secretOf: a secure text field is filled", " || /\\] AXSecureTextField\\b/.test(line)", ""),
    ("secretOf: the field's own label is not read", "|| SECRET_FIELD.test(own) ", ""),
    ("fill and type do not check the field they found", '(cmd === "fill" || cmd === "type") && secretOf(a, lineOf(scope, idx))', "false && secretOf(a, lineOf(scope, idx))"),
    # the answers of cua-driver (CC-17)
    ("answerOf: a plain-text answer breaks the command", "catch { return { text: t }; }", "catch { throw new Error(`${t} is not valid JSON`); }"),
    ("refusalOf: the status-refused shape is read as done", 'if (r.effect !== "refused" && r.status !== "refused" && !r.code && !r.refusal) return null;', 'if (r.effect !== "refused" && !r.code) return null;'),
    ("what cua-driver did is not said", "if (said) console.log(said);", ""),
    ("cua: a text answer with an error exit is taken as an answer", "if (r.text === undefined) return r;", "return r;"),
    # exit 5 apart from exit 1 (CC-6)
    ("a fault ends with exit 1, like a refusal", "process.exit(5);\n  });", "process.exit(1);\n  });"),
    ("a missing cua-driver is not named", 'if (e.code === "ENOENT") throw new CantRun("cua-driver is not installed: README, Install, step 1");', ""),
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
    ("run: a secret field is filled", '(verb === "fill" || verb === "type") && SECRET_FIELD.test(filled[0])', "false"),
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
    ("Brave's names are not put in quotes", 'export const treeOf = (answer) => labelled(oneLine(answer.tree_markdown ?? ""), answer.elements);', 'export const treeOf = (answer) => oneLine(answer.tree_markdown ?? "");'),
    # whole lines and cut walks (CC-4, CC-13)
    ("find and wait search cut lines", "compact(s.tree_markdown, ui, 0)", "compact(s.tree_markdown, ui)"),
    ("read --raw cuts each line", '  console.log([all[0], ...all.slice(from, from + lines)].join("\\n"));', '  console.log([all[0], ...all.slice(from, from + lines)].map((l) => l.slice(0, 180)).join("\\n"));'),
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
    ("tab: a window that matches none is refused at once", "if (!like.length) { sleep(1); s = snapshot(t, ask); like = windowsLike(eventWindows(t.pid), titleOf(s), stripOf(s.tree_markdown)); }", ""),
    ("tab: none is called two", "if (like.length > 1) refuse(", "if (like.length !== 1) refuse("),
    ("close-tab lets go of a tab that did not close", 'if (JSON.parse(appleEvent("where", t.pid, myTab.event_window, myTab.tab_id)).win) refuse(', "if (false) refuse("),
    ("a covered window is not raised", 'raised = hid === "covered" && raiseWindow();', "raised = false;"),
    ("a covered window is raised after its tab is shown", 'const hid = cmd === "open" ? null : hiddenOf(t), raised = hid === "covered" && raiseWindow();\n  let s = myTab ? enter() : snapshot(t), stale = staleOf(s.tree_markdown);', 'let s = myTab ? enter() : snapshot(t), stale = staleOf(s.tree_markdown);\n  const hid = cmd === "open" ? null : hiddenOf(t), raised = hid === "covered" && raiseWindow();'),
    ("a raised window is not asked again", "const hidden = raised ? hiddenOf(t) : hid,", "const hidden = raised ? null : hid,"),
    ("raise: a window that is not there is raised", 'if (ObjC.unwrap(w.valueForKey("id")) === undefined) return "no such window"; ', ""),
]

def proof(m):
    name, old, new = m
    if src.count(old) != 1:
        return name, "NOT ONE"
    with tempfile.TemporaryDirectory(prefix="cc-proof-") as d:
        open(os.path.join(d, SRC), "w").write(src.replace(old, new))
        shutil.copy(os.path.join(ROOT, TEST), os.path.join(d, TEST))
        caught = subprocess.run(["node", "--test"], cwd=d, capture_output=True).returncode != 0
    return name, "caught" if caught else "MISSED"

if subprocess.run(["node", "--test"], cwd=ROOT, capture_output=True).returncode != 0:
    sys.exit("the tests fail before any guard is removed: fix that first")
missed = 0
with ThreadPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) // 2)) as pool:
    for name, verdict in pool.map(proof, MUTATIONS):
        print(f"{verdict:8}{name}")
        missed += verdict != "caught"
print(f"{len(MUTATIONS)} proofs, {missed} missed")
sys.exit(1 if missed else 0)

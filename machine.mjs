import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { FLAG } from "./chrome-control.mjs";

// A fake machine for the command paths: cua-driver, ps, lsappinfo, osascript and open as small shell scripts first on
// PATH. They answer from files and log every driver call, so a test runs the real `main`, with its exits, and sees what
// reached the driver. Their folder is the whole PATH: a command that outlives its test, whose folder is gone, finds no
// `open` at all. With /usr/bin behind it, such a command started the real driver (seen 2026-12-30).
export const TOOL = new URL("./chrome-control.mjs", import.meta.url).pathname;
export function machine(t, make) {
  const dir = mkdtempSync(path.join(tmpdir(), "cc-machine-")), bin = path.join(dir, "bin"), home = path.join(dir, "home"), cwd = path.join(dir, "cwd"), ans = path.join(dir, "answers");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const d of [bin, cwd, ans]) mkdirSync(d, { recursive: true });
  const sh = (name, body) => writeFileSync(path.join(bin, name), `#!/bin/sh\nPATH=/usr/bin:/bin\n${body}\n`, { mode: 0o755 });
  sh("cua-driver", `[ "$1" = "--version" ] && { cat "${dir}/version" 2>/dev/null || echo "cua-driver 0.24.0"; exit 0; }
[ "$1" = "call" ] || exit 0
printf '%s\\t%s\\t%s\\n' "$2" "$3" "$(env | cut -d= -f1 | tr '\\n' ',')" >> "${dir}/calls.log"
[ -f "${ans}/$2.slow" ] && sleep "$(cat "${ans}/$2.slow")"
n=$(cat "${ans}/$2.n" 2>/dev/null || echo 0); echo $((n + 1)) > "${ans}/$2.n"
if [ -f "${ans}/$2.$n.err" ]; then cat "${ans}/$2.$n.err" >&2; exit 1; elif [ -f "${ans}/$2.$n.of" ]; then cat "${ans}/$2.$n.of"; elif [ -f "${ans}/$2" ]; then cat "${ans}/$2"; else echo '{}'; fi
if [ -f "${ans}/$2.exit" ]; then exit "$(cat "${ans}/$2.exit")"; fi
exit 0`);
  sh("ps", `cat "${dir}/procs" 2>/dev/null`);
  sh("lsappinfo", `[ "$1" = "front" ] && echo "ASN:0x0-0x1:" || echo '"pid"=1 "LSDisplayName"="Terminal"'`);
  sh("osascript", `printf 'osascript\\t{}\\t\\n' >> "${dir}/calls.log"; cat "${dir}/osascript" 2>/dev/null || echo "[]"`);
  sh("open", "exit 0"); for (const [name, real] of [["git", "/usr/bin/git"], ["mv", "/bin/mv"]]) sh(name, `exec ${real} "$@"`);
  const set = (sc) => {
    if (sc.procs) writeFileSync(path.join(dir, "procs"), sc.procs.map((p) => `${p.pid} ${p.args}`).join("\n") + "\n");
    for (const [tool, a] of Object.entries(sc.answers ?? {})) writeFileSync(path.join(ans, tool), typeof a === "string" ? `${a}\n` : JSON.stringify(a));
    for (const [tool, seconds] of Object.entries(sc.slow ?? {})) writeFileSync(path.join(ans, `${tool}.slow`), String(seconds));   // a driver that takes its time
    // seq: the first answers of a tool, one a call ({ dies: "words" }: it fails with them); after them its plain answer
    for (const [tool, list] of Object.entries(sc.seq ?? {})) { rmSync(path.join(ans, `${tool}.n`), { force: true }); list.forEach((a, i) => (a?.dies ? writeFileSync(path.join(ans, `${tool}.${i}.err`), `${a.dies}\n`) : writeFileSync(path.join(ans, `${tool}.${i}.of`), typeof a === "string" ? a : JSON.stringify(a)))); }
    if (sc.env) writeFileSync(path.join(cwd, ".env"), sc.env);
  };
  set(make(home));
  const env0 = { PATH: bin, HOME: home, CHROME_CONTROL_HOME: home, CHROME_CONTROL_PACE: "0" };
  const run = (args, env = {}) => { const r = spawnSync(process.execPath, [TOOL, ...args], { cwd, encoding: "utf8", env: { ...env0, ...env } }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  const calls = () => (existsSync(path.join(dir, "calls.log")) ? readFileSync(path.join(dir, "calls.log"), "utf8").trim().split("\n").filter(Boolean).map((l) => { const [tool, args, env] = l.split("\t"); return { tool, args: JSON.parse(args || "{}"), env: env.split(",") }; }) : []);
  const acts = () => calls().filter((c) => ["click", "set_value", "type_text", "press_key", "launch_app"].includes(c.tool));
  return { run, calls, acts, set, sh, env: env0, dir, bin, home, cwd };
}
export const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/** A browser of the tool's own, "lab", with one window whose page holds `body` (lines under the web area). */
export const lab1 = (body, { extra = [], elements } = {}) => (home) => ({
  procs: [{ pid: 4242, args: `${CHROME} --user-data-dir=${home}/browsers/lab --no-first-run ${FLAG}` }, { pid: 4243, args: `/Applications/Google Chrome.app/Contents/Frameworks/Google Chrome Framework.framework/Versions/144/Helpers/Google Chrome Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --type=renderer --user-data-dir=${home}/browsers/lab` }],
  answers: {
    list_windows: { windows: [{ window_id: 7, title: "Lab", is_on_screen: true, bounds: { x: 0, y: 0, width: 800, height: 600 } }] },
    get_window_state: { snapshot_id: "s1", ...(elements ? { elements } : {}), tree_markdown: ['- [0] AXWindow "Lab - Google Chrome" [actions=[raise]]', '    - [1] AXButton "Reload" (Reload) [actions=[press,showmenu]]',
      '    - [3] AXTextField "Address and search bar" = "127.0.0.1:8799" (Address and search bar) [actions=[press,showmenu]]', '  - [9] AXWebArea "Lab" [actions=[showmenu,scrolltovisible]]', ...body.map((l) => `    ${l}`), ...extra].join("\n") },
    click: { delivery: { mode: "background" }, effect: "unverifiable", route: "accessibility" },
    set_value: { effect: "unverifiable" },
  },
});
export const B = ["--browser", "lab"];

// lab/review-items.mjs — the rules of REVIEW.md that a diff touches, and what a reviewer should know about its commits.
// Run: node lab/review-items.mjs [base ref, else origin/main]. The rules are read from the base, so a change cannot loosen
// the ones that judge it. It only tells, it never fails a build: it is new, and has to show first that it is right.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** The rows of the rules' table: [pattern, look at]. */
export const rulesOf = (text) => text.split("\n").flatMap((l) => { const c = l.split(/(?<!\\)\|/).map((x) => x.trim()), m = /^`(.+)`$/.exec(c[1] ?? ""); return m && c.length === 6 ? [{ when: new RegExp(m[1].replaceAll("\\|", "|")), look: c[2], what: c[3] }] : []; });
/** The rules that a diff touches: by a changed path, or by an added or removed line. */
export const touched = (rules, diff) => { const L = diff.split("\n").flatMap((l) => (/^(?:\+\+\+|---) [ab]\/(.*)/.exec(l) ? [l.slice(6)] : /^[+-](?![+-]{2} )/.test(l) ? [l.slice(1)] : [])); return rules.filter((r) => L.some((l) => r.when.test(l))); };
/** The files that judge a change. */
const JUDGES = /^(?:REVIEW\.md|\.github\/|lab\/(?:proofs\.py|differential\.mjs|verify\.mjs|review-items\.mjs)|docs\/architecture\/)/;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv[2] ?? "origin/main", root = fileURLToPath(new URL("..", import.meta.url)), git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] });
  const say = (text) => console.log(process.env.GITHUB_ACTIONS ? `::notice::${text}` : text);
  let rules, from = base;
  try { rules = git("show", `${base}:REVIEW.md`); } catch { rules = readFileSync(new URL("../REVIEW.md", import.meta.url), "utf8"); from = "this change itself, because the base has none yet"; }
  const hits = touched(rulesOf(rules), git("diff", `${base}...HEAD`));
  console.log(`${hits.length} rules for this diff, from ${from}, for commit ${git("rev-parse", "--short", "HEAD").trim()}:`);
  for (const h of hits) say(`${h.look} What happened: ${h.what}`);
  const judges = git("diff", "--name-only", `${base}...HEAD`).split("\n").filter((f) => JUDGES.test(f));
  if (judges.length) say(`This change also changes what judges it, so a person should look at: ${judges.join(", ")}`);
  const none = git("log", "--no-merges", "--format=%h%x00%B%x01", `${base}..HEAD`).split("\x01").map((x) => x.trim().split("\0")).filter(([h, b]) => h && !/^Checked: /m.test(b ?? "")).map(([h]) => h);
  if (none.length) say(`Commits that do not say how they were checked (a line "Checked: …", or "Checked: not"): ${none.join(", ")}`);
}

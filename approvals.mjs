// approvals.mjs — what the owner allowed, by hand, for a time. A grant is one exact thing: this site, this identity
// provider, this account. It is a guard against an agent that goes too far, not a wall: a program that runs as you could
// write the file itself.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

export const DAYS = 30;
const DAY = 86_400_000;
export const approvalsFile = (home) => path.join(home, "approvals.json");
/** Every grant that still holds. A file that cannot be read holds none. */
export function grantsIn(home, now = Date.now()) {
  try { const g = JSON.parse(readFileSync(approvalsFile(home), "utf8")).grants; return Array.isArray(g) ? g.filter((x) => typeof x?.key === "string" && Number(x.until) > now) : []; } catch { return []; }
}
const save = (home, grants) => {
  mkdirSync(home, { recursive: true });
  const f = approvalsFile(home), draft = `${f}.${process.pid}.tmp`;
  writeFileSync(draft, `${JSON.stringify({ grants }, null, 1)}\n`, { mode: 0o600 }); renameSync(draft, f);
};
export const signinKey = (site, provider, account) => `signin ${site.toLowerCase()} --with ${provider.toLowerCase()} --account ${account.toLowerCase()}`;
export const approved = (home, key, now = Date.now()) => grantsIn(home, now).some((g) => g.key === key);
export function grant(home, key, days = DAYS, now = Date.now()) { save(home, [...grantsIn(home, now).filter((g) => g.key !== key), { key, at: now, until: now + days * DAY }]); }
/** Takes grants back: one by its text, or "all". Returns how many. */
export function revoke(home, key, now = Date.now()) {
  const had = grantsIn(home, now), left = key === "all" ? [] : had.filter((g) => g.key !== key);
  if (had.length !== left.length) save(home, left);
  return had.length - left.length;
}

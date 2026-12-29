// sites.mjs — what a site's own rules say about automated access, said once a session, and the time kept between two
// actions there. The owner's decision (2026-12-29): warn, do not refuse. The clock of a site is one file for all
// sessions, so several agents together are not faster than one.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const SITES = JSON.parse(readFileSync(new URL("./sites.json", import.meta.url), "utf8")).sites;

/** The host of an address as the address bar shows it (with or without https://); "" for anything that has none. */
export function hostOf(address = "") {
  const t = String(address).trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^https?:\/\//i.test(t) && !/^[\w.-]+:\d+(?:\/|$)/.test(t)) return "";
  try { const h = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`).hostname.toLowerCase(); return /^[a-z0-9.-]+$/.test(h) && (h.includes(".") || h === "localhost") ? h.replace(/\.$/, "") : ""; } catch { return ""; }
}
/** Whether `host` is `site` or a part of it: "ads.x.com" is of "x.com", "netflix.com" is not. */
export const within = (host, site) => host === site || host.endsWith(`.${site}`);

/** The listed site of an address, the most exact host first, or null. */
export function siteOf(address, sites = SITES) {
  const host = hostOf(address);
  return host ? sites.flatMap((s) => s.hosts.filter((h) => within(host, h)).map((h) => [h.length, s])).sort((a, b) => b[0] - a[0])[0]?.[1] ?? null : null;
}
const file = (dir, ...name) => path.join(dir, `${name.join("-").replace(/[^\w.-]+/g, "_")}`);
const read = (f) => { try { return Number(readFileSync(f, "utf8")) || 0; } catch { return 0; } };

/** The warning for this session, or null when it was given in the last 12 hours. */
export function noticeOf(site, dir, session, now = Date.now()) {
  const f = file(dir, "said", site.name, createHash("sha256").update(session).digest("hex").slice(0, 16));   // a folder's path can be longer than a file name may be
  if (now - read(f) < 12 * 3600_000) return null;
  mkdirSync(dir, { recursive: true }); writeFileSync(f, String(now));
  return `note: ${site.name}: ${site.rule} (${site.source}). Your account carries that risk. Official way: ${site.official}`;
}
/** Takes the next place in the site's clock and returns how long to wait for it, in seconds. Call it under a lock. */
export function turnOf(site, dir, now = Date.now()) {
  const f = file(dir, "next", site.name), at = Math.max(now, Math.min(read(f), now + 60_000));   // a clock that was set wrong never holds a command for more than a minute
  mkdirSync(dir, { recursive: true }); writeFileSync(f, String(at + site.pace * 1000));
  return (at - now) / 1000;
}

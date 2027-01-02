// secrets.mjs — what the tool never prints. A page can show an API key, and everything the tool prints goes into an
// agent's context and into its logs. So one mask stands at the one place where output leaves (`guardOutput`), and the
// finders before it still work on the whole text: `find` and `key-to-env` see the key, the reader does not.
import { createHash } from "node:crypto";

/** A field whose label reads like a secret is the owner's step. "token" alone is not one: a "Token name" field is not. */
export const SECRET_FIELD = /password|passcode|passphrase|\bpin\b|one-time|verification code|security code|recovery code|backup code|2-step|secret|api key|api token|access token|private key|\botp\b|\b2fa code|\bmfa code|authentication code|login code|mot de passe|code de vérification|code de validation|code de sécurité/i;

/** Keys that are known by their own form, whatever stands beside them. A public identifier (an Analytics G- id, a
 *  Stripe pk_ key, a site-verification value) is not one. */
export const KEY_FORMATS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\bsk-[A-Za-z0-9_-]{16,}/g,                                   // OpenAI, Anthropic and others
  /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/g,                // Stripe
  /\bwhsec_[A-Za-z0-9+/=]{16,}/g,                               // webhook signing
  /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{16,})/g,
  /\bAIza[0-9A-Za-z_-]{30,}/g,                                  // Google API key
  /\bGOCSPX-[A-Za-z0-9_-]{16,}/g,                               // Google OAuth client secret
  /\bya29\.[A-Za-z0-9_-]{20,}/g,                                // Google OAuth access token
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,                             // AWS
  /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/g,                          // Slack
  /\b(?:hf|npm)_[A-Za-z0-9]{24,}/g,
  /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}/g,              // SendGrid
  /\bshp(?:at|ca|pa|ss)_[A-Fa-f0-9]{24,}/g,                     // Shopify
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,   // a JSON web token
];
/** A token carried in an address: the name stays, the value goes. */
const IN_ADDRESS = /([?&#](?:access_token|id_token|refresh_token|token|api_?key|key|code|sig|signature|secret|client_secret|password)=)([^&#\s"'…]{8,})/gi;

/** A text that can be a key with no known form: one unbroken run of 16 characters or more with a letter and a digit, or
 *  groups of four (a WordPress application password). */
const TOKEN = /^(?=.*[A-Za-z])(?=.*\d)(?:[^\s"]{16,}|\w{4}(?: \w{4}){3,})$/;
/** The same, as a part of a text: long, unbroken, with a letter and a digit. */
const LOOSE = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9_.~+/-]{16,}$/;
const NEAR = 3;   // how many lines a label may stand above its value

/** The texts on a page that a label beside them calls a secret: the element's own label, or a short text at most NEAR
 *  lines above. A dashboard shows a new key this way, often with no prefix that tells it. The value of a field that is
 *  itself labelled like a secret counts in any form, from 6 characters. `elements` are the driver's own, whose texts are whole
 *  where the tree cuts them. */
export function secretsIn(tree = "", elements = []) {
  const out = new Set();
  const rows = tree.split("\n").flatMap((l) => {
    const m = /^\s*- (?:\[\d+\] )?AX(\w+)(.*)$/.exec(l);
    if (!m) return [];
    const rest = m[2].replace(/ \[(?:id|help|actions)=.*\]$/, ""), own = /^(?: "(.*?)")?(?: = "(.*?)")?(?= \(|$)/.exec(rest);
    return [{ role: m[1], label: own?.[1], value: own?.[2], texts: [...rest.matchAll(/"([^"]*)"/g)].map((x) => x[1].trim()) }];
  });
  look(rows, out);
  look((elements ?? []).map((e) => ({ role: String(e.role ?? "").replace(/^AX/, ""), label: e.label, value: e.value, texts: [e.label, e.value].filter((x) => typeof x === "string").map((x) => x.trim()) })), out);
  return out;
}
function look(rows, out) {
  let since = Infinity, pem = false;
  for (const { role, label, value, texts } of rows) {
    if (/^(?:SecureTextField|TextField|TextArea|ComboBox)$/.test(role) && typeof value === "string" && (role === "SecureTextField" || SECRET_FIELD.test(label ?? "")) && value.trim().length >= 6 && !/^(?:[•*]+$|https?:)/.test(value.trim())) out.add(value.trim());
    for (const x of texts) {   // a private key that is shown line by line: every line from BEGIN to END
      if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(x)) pem = true;
      if (pem) for (const y of x.split(/\s+/)) if (/^[A-Za-z0-9+/=]{8,}$/.test(y)) out.add(y);
      if (/-----END [A-Z ]*PRIVATE KEY-----/.test(x)) pem = false;
      const parts = x.split(/[\s:="']+/), near = parts.filter((y) => !LOOSE.test(y)).join(" ").replace(/[_-]+/g, " ");   // "API key: 9f8e…" and "API_KEY=9f8e…" in one text
      if (SECRET_FIELD.test(near)) parts.filter((y) => LOOSE.test(y)).forEach((y) => out.add(y));
    }
    if (!texts.some(Boolean)) continue;   // a group with no text of its own does not stand between a label and its value
    const tokens = texts.filter((x) => TOKEN.test(x) && !/^https?:/.test(x)), labels = texts.filter((x) => !tokens.includes(x) && x.length <= 80);
    since = labels.some((x) => SECRET_FIELD.test(x)) ? 0 : since + 1;
    if (since <= NEAR) tokens.forEach((x) => out.add(x));
  }
}

/** What stands in place of a key. The four characters are of its hash, not of the key: they tell two keys apart, so a
 *  key that was rolled is still seen as a change. */
const hidden = (key) => `[hidden key ${createHash("sha256").update(key).digest("hex").slice(0, 4)}, ${key.length} characters: use key-to-env]`;

/** `text` with every key replaced. `known` holds the keys that a label on the page gave away. */
export function mask(text, known = []) {
  let t = String(text);
  for (const k of [...known].sort((a, b) => b.length - a.length)) if (t.includes(k)) t = t.split(k).join(hidden(k));
  for (const re of KEY_FORMATS) t = t.replace(re, hidden);
  return t.replace(IN_ADDRESS, (all, name, value) => `${name}${hidden(value)}`);
}

/** A value and everything in it, masked: for a receipt and for `read --json`. */
export const maskAll = (x, known = []) => (typeof x === "string" ? mask(x, known) : Array.isArray(x) ? x.map((y) => maskAll(y, known)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, maskAll(v, known)])) : x);

/** Page text without what a terminal would obey or a reader cannot see: escape sequences, control codes, codes that turn
 *  the writing direction, and the invisible "tag" letters in which a page can hide an order to an agent. */
export const plain = (text) => text.replace(/\u001b(?:\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\)?)/g, "").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]|\udb40[\udc00-\udc7f]/g, "");

/** Page text in which nothing looks like a tag. A page can write `</tool_result>` or `<system-reminder>` into its text, and an
 *  agent reads what this tool prints between tags of that kind (platform.claude.com, "Handle async tool output safely").
 *  It goes last: an invisible letter that is taken out later would close the tag again. `own`: the tool's own `<text>`. */
export const noTags = (text, own = []) => String(text).replace(/<(?=[/!?]?[A-Za-z])/g, (x, at, all) => (own.some((o) => all.startsWith(o, at)) ? x : "&lt;"));
/** A text as it may have been copied from what this tool printed: as it is, and with the tags' sign put back. */
export const forms = (text) => [...new Set([text, String(text).replaceAll("&lt;", "<")])];

/** Every line this process prints goes through here: no key, nothing invisible, no tag. So a new command cannot forget it. */
export function guardOutput(known, target = console, own = []) {
  for (const name of ["log", "error", "warn", "info"]) { const out = target[name].bind(target); target[name] = (...a) => out(...a.map((x) => (typeof x === "string" ? noTags(plain(mask(x, known)), own) : x))); }
}

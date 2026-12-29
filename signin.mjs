// signin.mjs — the rules of an SSO sign-in: which button, which page is the provider's, which account, and where the
// owner takes over. Pure functions on the text of a page; the pressing is in chrome-control.mjs.
import { within } from "./sites.mjs";

/** `lab` is the test page of this repo: it can only ever be this machine. */
export const PROVIDERS = {
  google: { name: "Google", hosts: ["accounts.google.com"] },
  microsoft: { name: "Microsoft", hosts: ["login.microsoftonline.com", "login.live.com"] },
  lab: { name: "Lab ID", hosts: ["127.0.0.1"] },
};
export const ofProvider = (host, provider) => PROVIDERS[provider].hosts.some((h) => within(host, h));

const LINE = /^\s*- \[(\d+)\] AX(Button|Link|RadioButton|MenuItem|Cell|Group|StaticText)\b(.*)$/;
const pressable = (tree) => tree.split("\n").map((l) => LINE.exec(l)).filter((m) => m && /actions=\[[^\]]*press/.test(m[3])).map((m) => ({ index: Number(m[1]), role: m[2], text: [...m[3].matchAll(/"([^"]*)"|\(([^()]*)\)/g)].map((x) => (x[1] ?? x[2]).trim()).filter(Boolean) }));
const only = (hits) => { const best = ["Button", "Link"].map((r) => hits.filter((h) => h.role === r)).find((g) => g.length) ?? hits; return best.length === 1 ? best[0].index : null; };

/** The page's one button that starts the sign-in with the provider ("Sign in with Google", "Continue with Google",
 *  "Google"). "Sign up with" makes a new account, so it is not one. Null when there is none, or more than one. */
export function startOf(tree, provider) {
  const name = PROVIDERS[provider].name.toLowerCase();
  return only(pressable(tree).filter((h) => h.text.some((t) => { const x = t.toLowerCase().replace(/\s+/g, " "); return x === name || new RegExp(`^(?:sign in|log in|login|continue|se connecter|continuer) (?:with|using|via|avec) ${name}$`).test(x); })));
}
/** A button that names the account and does something else with it. */
const NOT_A_CHOICE = /\b(?:continue|allow|authori[sz]e|accept|agree|remove|forget|delete|manage|switch|sign ?out|log ?out|continuer|autoriser|supprimer|se déconnecter)\b/i;
/** The provider's one entry for exactly this account. "ann@example.com" is not found in "joann@example.com" or in "ann@example.com.example". */
export function accountOf(tree, account) {
  const a = account.toLowerCase(), words = (h) => h.text.join(" ").toLowerCase().split(/[\s,;()<>]+/);
  const hits = pressable(tree).filter((h) => words(h).includes(a) && !words(h).some((w) => w !== a && /^[^\s@]+@[^\s@]+\.\w+$/.test(w)) && !NOT_A_CHOICE.test(h.text.join(" "))), main = hits.filter((h) => h.role === "Button" || h.role === "Link");
  return main.length ? (main.length === 1 ? main[0].index : null) : only(hits);
}
/** Why the owner must take over on the provider's page, or null: a permission to give, or something only they have.
 *  `choosing`: the page is the choice of the account, whose small print ("Google will share your name …") asks for nothing
 *  beyond the sign-in that was approved. A page that asks for access is never that. */
export function handOver(tree, choosing = false) {
  const text = tree.split("\n").map((l) => /AX\w+(.*)$/.exec(l)?.[1] ?? "").join("\n");
  if (/AXSecureTextField|enter your password|\bpassword\b|mot de passe/i.test(tree)) return "a password";
  if (/passkey|touch id|security key|clé d.accès/i.test(text)) return "a passkey";
  if (/verification code|enter (?:the|a) code|2-step|two-step|authenticator|check your phone|approve sign.?in|code de validation/i.test(text)) return "a code or a second device";
  if (/captcha|not a robot|unusual (?:traffic|activity)|couldn.t sign you in|suspicious/i.test(text)) return "a check by the provider";
  if (/wants (?:additional )?(?:access|to access)|will be able to|permissions? requested|authori[sz]e|grant access|allow .{0,40} to |souhaite accéder/i.test(text)) return "a permission to give";
  if (!choosing && /will share your|by continuing|you.re signing (?:in|back in) to/i.test(text)) return "a permission to give";
  return null;
}

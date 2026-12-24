/**
 * Draft triage rules. NOT clinically validated: a clinician must review them.
 * They deliberately over-alert: a wrong alert costs a phone call, a missed sign can cost a life.
 */
import type { Lang, ReportLevel, Risk, Sign } from "./types.ts";

export const RISK_ORDER: Record<Risk, number> = { RED: 2, AMBER: 1, GREEN: 0 };

export const SIGN_RISK: Record<Sign, "RED" | "AMBER"> = {
  bleeding: "RED", convulsions: "RED", headache: "RED", baby: "RED",
  fever: "RED", breathing: "RED", abdominal: "RED",
  swelling: "AMBER", vomiting: "AMBER", dizziness: "AMBER", urination: "AMBER",
};
/** Order matches the numbers on the USSD menus. */
export const RED_MENU: Sign[] = ["bleeding", "convulsions", "headache", "baby", "fever", "breathing", "abdominal"];
export const AMBER_MENU: Sign[] = ["swelling", "vomiting", "dizziness", "urination"];

export function assess(signs: Sign[]): { riskLevel: Risk; ruleTriggered: string } {
  const red = signs.find((s) => SIGN_RISK[s] === "RED");
  if (red) return { riskLevel: "RED", ruleTriggered: `RED:${red}` };
  if (signs.length) return { riskLevel: "AMBER", ruleTriggered: `AMBER:${signs[0]}` };
  return { riskLevel: "GREEN", ruleTriggered: "GREEN:no-danger-sign" };
}

const PATTERNS: Array<[Sign, Lang, RegExp]> = [
  ["bleeding", "sw", /\bdamu\b/],
  ["bleeding", "en", /bleed|blood|\bbled\b/],
  ["convulsions", "sw", /kifafa|degedege|zimia|zirai/],
  ["convulsions", "en", /convuls|seizure|\bfits?\b|faint|unconscious|passed out/],
  ["headache", "sw", /kichwa|(kuona|naona) (vibaya|giza|ukungu)|\bsioni\b/],
  ["headache", "en", /headache|\bhead\b|blurr|vision|(can ?t|cannot|can not) see/],
  ["baby", "sw", /mtoto.*(hachez|hajachez|hasong|hajasong|hapig|hajapig)|(hachez|hajachez|hasong|hajasong).*mtoto/],
  ["baby", "en", /baby.*(not|n t|stop\w*|less|no|never|hardly) (been )?(mov|kick)|(no|less|not) (mov|kick)\w*.*baby|(not|n t) (feel|felt).*baby/],
  ["fever", "sw", /\bhoma\b|joto (kali|jingi|sana)/],
  ["fever", "en", /fever|high temperature/],
  ["breathing", "sw", /pumua|pumzi/],
  ["breathing", "en", /breath/],
  ["abdominal", "sw", /tumbo/],
  ["abdominal", "en", /abdom|stomach|belly|tummy/],
  ["swelling", "sw", /vimb/],
  ["swelling", "en", /swell|swollen/],
  ["vomiting", "sw", /tapik/],
  ["vomiting", "en", /vomit|throwing up/],
  ["dizziness", "sw", /kizunguzungu/],
  ["dizziness", "en", /dizz/],
  ["urination", "sw", /mkojo|kojoa/],
  ["urination", "en", /urin|\bpee(ing)?\b/],
];
const TYPO_WORDS = [
  "damu", "kifafa", "degedege", "kichwa", "tumbo", "kupumua", "kizunguzungu", "kutapika", "kuvimba",
  "bleeding", "convulsions", "seizure", "headache", "fever", "breathing", "stomach", "dizzy", "swelling", "vomiting",
];
const FINE = /^(niko (sawa|salama)|nipo salama|sina dalili( yoyote)?|hakuna dalili( ya hatari| hatari)?|i ?a?m (fine|ok|okay|well)|no (danger )?(signs?|symptoms?))$/;

export const normalizeText = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim().slice(0, 480);

function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [ra, rb] = [a.slice(i), b.slice(i)];
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) ||
    (ra.length > 1 && ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}
const fixTypo = (word: string) =>
  word.length < 4 ? word : TYPO_WORDS.find((k) => k[0] === word[0] && oneEditApart(word, k)) ?? word;

/**
 * Finds danger signs in free text. Negation is not interpreted: "no bleeding" still alerts,
 * because guessing wrong the other way would hide an emergency.
 */
export function readSymptoms(text: string): {
  signs: Sign[]; riskLevel: ReportLevel; ruleTriggered: string; lang?: Lang;
} {
  const clean = normalizeText(text);
  const fixed = clean.split(" ").map(fixTypo).join(" ");
  const hits = PATTERNS.filter(([, , pattern]) => pattern.test(clean) || pattern.test(fixed));
  const signs = [...new Set(hits.map(([sign]) => sign))];
  const langs = new Set(hits.map(([, lang]) => lang));
  const lang = langs.size === 1 ? [...langs][0] : undefined;
  if (!signs.length && !FINE.test(clean)) {
    return { signs, riskLevel: "UNCLEAR", ruleTriggered: "UNCLEAR:no-match" };
  }
  return { signs, ...assess(signs), lang };
}

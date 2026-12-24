/**
 * Africa's Talking sends every answer so far on each request ("1*2*Asha"), so the screen is
 * worked out by replaying those answers. Nothing is stored for a half-finished registration.
 */
import { AREAS, areaById } from "./areas.ts";
import { hmac, normalizePhone, phoneId } from "./crypto.ts";
import { fill, USSD } from "./messages.ts";
import { isActive, registerMother, reportSymptoms, requestTransport, type Ctx } from "./service.ts";
import { AMBER_MENU, assess, RED_MENU } from "./triage.ts";
import type { Lang, Mother, Sign } from "./types.ts";

type Screen = "language" | "consent" | "name" | "months" | "area" | "confirm" | "menu" | "signs" | "moreSigns" | "red" | "changeLanguage";
type End = "declined" | "register" | "amber" | "green" | "transportYes" | "transportNo" | "visit" | "help" | "setLanguage";
interface State {
  screen: Screen; end?: End; signs?: Sign[]; invalid?: boolean; previous?: State;
  lang: Lang; name: string; months: number; areaId: string;
}

function answer(s: State, raw: string): State {
  const input = raw.trim();
  const go = (screen: Screen, extra: Partial<State> = {}): State => ({ ...s, invalid: false, signs: undefined, previous: s, screen, ...extra });
  const end = (kind: End, extra: Partial<State> = {}): State => ({ ...s, invalid: false, signs: undefined, end: kind, ...extra });
  const bad = (): State => ({ ...s, invalid: true, signs: undefined });
  if (s.end) return s;
  // The report is already saved on the red screen, so "back" there returns to the signs menu.
  if (input === "0") return s.previous ? { ...s.previous, invalid: false, signs: undefined } : { ...s, invalid: false };

  switch (s.screen) {
    case "language":
      return input === "1" ? go("consent", { lang: "sw" }) : input === "2" ? go("consent", { lang: "en" }) : bad();
    case "consent":
      return input === "1" ? go("name") : input === "2" ? end("declined") : bad();
    case "name":
      return /^\p{L}[\p{L}\p{M} '’-]{0,29}$/u.test(input) ? go("months", { name: input }) : bad();
    case "months":
      return /^[1-9]$/.test(input) ? go("area", { months: Number(input) }) : bad();
    case "area": {
      const area = /^\d$/.test(input) ? AREAS[Number(input) - 1] : undefined;
      return area ? go("confirm", { areaId: area.id }) : bad();
    }
    case "confirm":
      return input === "1" ? end("register") : input === "2" ? { ...(s.previous ?? s), invalid: false } : bad();
    case "menu":
      return input === "1" ? go("signs") : input === "2" ? end("visit") : input === "3" ? go("changeLanguage")
        : input === "4" ? end("help") : bad();
    case "signs": {
      if (input === "8") return go("moreSigns");
      const sign = /^[1-7]$/.test(input) ? RED_MENU[Number(input) - 1] : undefined;
      return sign ? go("red", { signs: [sign] }) : bad();
    }
    case "moreSigns": {
      if (input === "5") return end("green", { signs: [] });
      const sign = /^[1-4]$/.test(input) ? AMBER_MENU[Number(input) - 1] : undefined;
      if (!sign) return bad();
      return assess([sign]).riskLevel === "RED" ? go("red", { signs: [sign] }) : end("amber", { signs: [sign] });
    }
    case "red":
      return input === "1" ? end("transportYes") : input === "2" ? end("transportNo") : bad();
    case "changeLanguage":
      return input === "1" ? end("setLanguage", { lang: "sw" }) : input === "2" ? end("setLanguage", { lang: "en" }) : bad();
  }
}

export async function handleUssd(c: Ctx, req: { sessionId: string; phoneNumber: string; text: string }): Promise<string> {
  const phone = normalizePhone(req.phoneNumber);
  if (!phone) return `END ${fill(USSD.error, "sw")}`;
  const found = await c.t.get("mothers", phoneId(phone));
  const mother: Mother | undefined = isActive(found) ? found : undefined;
  // The gateway may repeat the last registration request. Without this check its answers
  // would be read as the registered menu and could report a symptom nobody has.
  if (mother && req.text && mother.registeredInSession === req.sessionId) {
    return `END ${fill(USSD.registered, mother.language)}`;
  }
  const answers = req.text === "" ? [] : req.text.slice(0, 1000).split("*");
  let s: State = {
    screen: mother ? "menu" : "language", lang: mother?.language ?? "sw", name: "", months: 0, areaId: mother?.areaId ?? "area-a",
  };
  for (const a of answers) s = answer(s, a);

  if (mother && s.signs) {
    await reportSymptoms(c, mother, {
      id: hmac("report", `${phone}:${req.sessionId}:${answers.length}`).slice(0, 32), channel: "ussd", signs: s.signs,
    });
  }
  const area = areaById(s.areaId);
  const chp = await c.t.get("chps", area.chpId);
  const vars = {
    facility: area.facility, chp: chp?.name ?? area.chpName, phone: chp?.phone ?? "999", date: mother?.nextVisitDate ?? "",
    areas: AREAS.map((a, i) => `${i + 1} ${a.name}`).join("\n"),
  };
  const say = (pair: { sw: string; en: string }) => fill(pair, s.lang, vars);
  if (!s.end) return `CON ${s.invalid ? say(USSD.invalid) : ""}${say(USSD[s.screen])}`;

  switch (s.end) {
    case "register":
      await registerMother(c, { phone, firstName: s.name, months: s.months, areaId: s.areaId, language: s.lang, sessionId: req.sessionId });
      return `END ${say(USSD.registered)}`;
    case "setLanguage":
      if (mother) c.t.set("mothers", { ...mother, language: s.lang });
      return `END ${say(USSD.languageChanged)}`;
    case "transportYes":
      if (mother) await requestTransport(c, mother, mother.id);
      return `END ${say(USSD.transportYes)}`;
    case "visit":
      return `END ${say(mother?.nextVisitDate ? USSD.visit : USSD.noVisit)}`;
    default:
      return `END ${say(USSD[s.end])}`;
  }
}

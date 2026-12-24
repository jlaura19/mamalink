/** Every word users see on USSD and SMS. All Kiswahili is a draft until a native speaker reviews it. */
import type { Lang, Sign } from "./types.ts";

export const SIGN_LABEL: Record<Sign, Record<Lang, string>> = {
  bleeding: { sw: "damu inatoka", en: "bleeding" },
  convulsions: { sw: "kifafa au kuzimia", en: "fits or fainting" },
  headache: { sw: "kichwa kuuma sana au kuona vibaya", en: "severe headache or blurred vision" },
  baby: { sw: "mtoto hachezi", en: "baby not moving" },
  fever: { sw: "homa", en: "fever" },
  breathing: { sw: "shida ya kupumua", en: "trouble breathing" },
  abdominal: { sw: "tumbo kuuma sana", en: "severe belly pain" },
  swelling: { sw: "uso au mikono kuvimba", en: "swollen face or hands" },
  vomiting: { sw: "kutapika sana", en: "severe vomiting" },
  dizziness: { sw: "kizunguzungu", en: "dizziness" },
  urination: { sw: "maumivu ya kukojoa", en: "painful urination" },
};

type Vars = Record<string, string | number>;
type Pair = { sw: string; en: string };

export const USSD = {
  language: { sw: "Karibu MamaLink / Welcome\n1 Kiswahili\n2 English", en: "Karibu MamaLink / Welcome\n1 Kiswahili\n2 English" },
  consent: {
    sw: "MamaLink itahifadhi taarifa zako za afya ili kukusaidia wewe na mhudumu wako wa afya. Ni hiari.\n1 Nakubali\n2 Sikubali\n0 Rudi",
    en: "MamaLink will store your health details to help you and your health worker. It is your choice.\n1 I agree\n2 I do not agree\n0 Back",
  },
  declined: {
    sw: "Sawa. Hatujahifadhi taarifa zako. Ukihisi dalili za hatari nenda kituo cha afya. Dharura: 999 au 112.",
    en: "OK. We have not stored anything. If you feel unwell go to a health facility. Emergency: 999 or 112.",
  },
  name: { sw: "Jina lako la kwanza?\n0 Rudi", en: "What is your first name?\n0 Back" },
  months: { sw: "Una mimba ya miezi mingapi? Andika nambari 1 hadi 9\n0 Rudi", en: "How many months pregnant are you? Enter 1 to 9\n0 Back" },
  area: { sw: "Chagua eneo:\n{areas}\n0 Rudi", en: "Choose your area:\n{areas}\n0 Back" },
  confirm: {
    sw: "Kituo chako: {facility}. Mhudumu wako: {chp}.\n1 Sawa\n2 Badilisha\n0 Rudi",
    en: "Your facility: {facility}. Your health worker: {chp}.\n1 OK\n2 Change\n0 Back",
  },
  registered: { sw: "Umesajiliwa. Utapokea SMS ya uthibitisho.", en: "You are registered. You will get a confirmation SMS." },
  menu: {
    sw: "MamaLink:\n1 Ripoti dalili\n2 Kliniki yangu\n3 Lugha\n4 Msaada",
    en: "MamaLink:\n1 Report symptoms\n2 My clinic\n3 Language\n4 Help",
  },
  signs: {
    sw: "Una dalili gani?\n1 Damu inatoka\n2 Kifafa/kuzimia\n3 Kichwa kuuma sana/kuona vibaya\n4 Mtoto hachezi\n5 Homa\n6 Shida kupumua\n7 Tumbo kuuma sana\n8 Nyingine\n0 Rudi",
    en: "What is wrong?\n1 Bleeding\n2 Fits/fainting\n3 Bad headache/blurred vision\n4 Baby not moving\n5 Fever\n6 Trouble breathing\n7 Severe belly pain\n8 Other\n0 Back",
  },
  moreSigns: {
    sw: "Dalili nyingine:\n1 Uso au mikono kuvimba\n2 Kutapika sana\n3 Kizunguzungu\n4 Maumivu ya kukojoa\n5 Hakuna dalili hatari\n0 Rudi",
    en: "Other signs:\n1 Swollen face or hands\n2 Severe vomiting\n3 Dizziness\n4 Painful urination\n5 No danger sign\n0 Back",
  },
  red: {
    sw: "DHARURA: Nenda kituo cha afya SASA. Tunamjulisha mhudumu wako. Simu: 999/112.\nUnahitaji usafiri?\n1 Ndiyo\n2 Hapana",
    en: "EMERGENCY: Go to a health facility NOW. We are alerting your health worker. Call 999/112.\nNeed transport?\n1 Yes\n2 No",
  },
  amber: {
    sw: "Tembelea kituo cha afya leo au kesho. Ukijisikia vibaya zaidi nenda mara moja. Dharura: 999 au 112.",
    en: "Visit a health facility today or tomorrow. If you feel worse go at once. Emergency: 999 or 112.",
  },
  green: {
    sw: "Asante. Endelea na kliniki zako. Dalili ikitokea nenda kituo cha afya. Dharura: 999 au 112.",
    en: "Thank you. Keep going to clinic. If a sign appears go to a health facility. Emergency: 999 or 112.",
  },
  transportYes: {
    sw: "Tunatafuta dereva. Utapokea SMS. Usisubiri ukiweza kwenda sasa. Dharura: 999 au 112.",
    en: "We are looking for a driver. You will get an SMS. Do not wait if you can go now. Emergency: 999 or 112.",
  },
  transportNo: {
    sw: "Sawa. Nenda kituo cha afya SASA. Dharura: 999 au 112.",
    en: "OK. Go to a health facility NOW. Emergency: 999 or 112.",
  },
  visit: { sw: "Kliniki yako ijayo: {date}, {facility}.", en: "Your next clinic visit: {date}, {facility}." },
  noVisit: { sw: "Hakuna tarehe ya kliniki bado. Muulize mhudumu wako: {chp}.", en: "No clinic date is set yet. Ask your health worker: {chp}." },
  changeLanguage: { sw: "Chagua lugha:\n1 Kiswahili\n2 English\n0 Rudi", en: "Choose language:\n1 Kiswahili\n2 English\n0 Back" },
  languageChanged: { sw: "Sasa utatumia Kiswahili.", en: "You will now use English." },
  help: { sw: "Mhudumu wako: {chp}, {phone}. Dharura: 999 au 112.", en: "Your health worker: {chp}, {phone}. Emergency: 999 or 112." },
  invalid: { sw: "Si sahihi. ", en: "Not valid. " },
  error: {
    sw: "Samahani, kuna hitilafu. Jaribu tena. Dharura: 999 au 112. / Sorry, please try again.",
    en: "Sorry, something went wrong. Try again. Emergency: 999 or 112.",
  },
} satisfies Record<string, Pair>;

export const SMS = {
  registered: {
    sw: "Karibu MamaLink, {name}. Kituo chako ni {facility}. Mhudumu wako ni {chp}. Tuma dalili zozote kwa ujumbe huu. Kuacha: tuma ACHA.",
    en: "Welcome to MamaLink, {name}. Your facility is {facility}. Your health worker is {chp}. Text any symptoms to this number. To stop: text STOP.",
  },
  red: {
    sw: "DHARURA: Dalili ulizotaja ni hatari. Nenda kituo cha afya SASA. Tunamjulisha mhudumu wako. Jibu USAFIRI kupata usafiri. Dharura: 999 au 112.",
    en: "EMERGENCY: These signs are dangerous. Go to a health facility NOW. We are alerting your health worker. Reply USAFIRI for transport. Emergency: 999 or 112.",
  },
  amber: {
    sw: "Dalili hizi zinahitaji kuonwa na mhudumu wa afya. Tembelea kituo leo au kesho. Ukijisikia vibaya zaidi, nenda mara moja. Dharura: 999 au 112.",
    en: "These signs need to be checked by a health worker. Visit a facility today or tomorrow. If you feel worse, go immediately. Emergency: 999 or 112.",
  },
  green: USSD.green,
  unclear: {
    sw: 'Samahani, hatukuelewa. Tuma dalili kwa maneno mafupi, mfano "damu inatoka". Ukiwa na dalili za hatari nenda kituo cha afya. Dharura: 999 au 112.',
    en: 'Sorry, we didn\'t understand. Text your symptom in a few words, for example "bleeding". If you are in danger go to a health facility. Emergency: 999 or 112.',
  },
  invite: {
    sw: "MamaLink: Nambari hii haijasajiliwa. Piga {code} kujisajili. / Not registered. Dial {code}. 999/112.",
    en: "MamaLink: Nambari hii haijasajiliwa. Piga {code} kujisajili. / Not registered. Dial {code}. 999/112.",
  },
  stopped: {
    sw: "Umeondoka MamaLink. Jina na nambari yako vimefutwa. Piga {code} kurudi. Dharura: 999 au 112.",
    en: "You have left MamaLink. Your name and number were erased. Dial {code} to rejoin. Emergency: 999 or 112.",
  },
  transportRequested: USSD.transportYes,
  transportExists: {
    sw: "Ombi lako la usafiri tayari linashughulikiwa. Usisubiri ukiweza kwenda sasa. Dharura: 999 au 112.",
    en: "Your transport request is already being handled. Do not wait if you can go now. Emergency: 999 or 112.",
  },
  transportNotRed: {
    sw: "Usafiri ni kwa dharura tu. Tuma dalili zako kwanza, mfano \"damu inatoka\". Dharura: 999 au 112.",
    en: "Transport is for emergencies only. Text your symptom first, for example \"bleeding\". Emergency: 999 or 112.",
  },
  driverFound: {
    sw: "Dereva wako ni {driver}, {phone}. Anakuja. Dharura: 999 au 112.",
    en: "Your driver is {driver}, {phone}. They are on the way. Emergency: 999 or 112.",
  },
  noDriver: {
    sw: "Hatujapata dereva. Mpigie mhudumu wako {chp}, {phone}, au nenda kituo cha afya kwa njia yoyote SASA. Dharura: 999 au 112.",
    en: "We have not found a driver. Call your health worker {chp}, {phone}, or go to a facility any way you can NOW. Emergency: 999 or 112.",
  },
  paymentFailedMother: {
    sw: "Malipo ya usafiri yamechelewa. Dereva asipofika, mpigie {chp}, {phone}. Dharura: 999 au 112.",
    en: "The transport payment is delayed. If the driver does not come, call {chp}, {phone}. Emergency: 999 or 112.",
  },
  // Driver messages never contain the mother's name or symptoms.
  driverOffer: {
    sw: "MamaLink: Safari ya dharura kwa mama {area}. Jibu NDIO {code} kukubali. Malipo: KSh {amount}.",
    en: "MamaLink: Emergency trip for a mother in {area}. Reply YES {code} to accept. Payment: KSh {amount}.",
  },
  driverAccepted: {
    sw: "MamaLink: Safari ni yako. Eneo: {area}. Peleka: {facility}. Piga {chp}, {phone} kwa maelekezo.",
    en: "MamaLink: The trip is yours. Pick up: {area}. Take to: {facility}. Call {chp}, {phone} for directions.",
  },
  driverTaken: { sw: "MamaLink: Safari hii haipatikani tena. Asante.", en: "MamaLink: This trip is no longer available. Thank you." },
  driverBadCode: { sw: "MamaLink: Nambari si sahihi. Jibu NDIO na nambari ya safari.", en: "MamaLink: That code is not valid. Reply YES and the trip code." },
  chpRed: {
    sw: "MAMALINK RED: {name}, {area}, dalili: {signs}. Mpigie sasa.",
    en: "MAMALINK RED: {name}, {area}, signs: {signs}. Call now.",
  },
  chpNoDriver: {
    sw: "MAMALINK: Hakuna dereva kwa {name}, {area}. Panga usafiri mwingine sasa.",
    en: "MAMALINK: No driver for {name}, {area}. Arrange other transport now.",
  },
  chpPaymentFailed: {
    sw: "MAMALINK: Malipo ya dereva wa {name} yameshindwa. Hakikisha usafiri sasa.",
    en: "MAMALINK: Driver payment for {name} failed. Check her transport now.",
  },
} satisfies Record<string, Pair>;

export function fill(pair: Pair, lang: Lang, vars: Vars = {}): string {
  return pair[lang].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

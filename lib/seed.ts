/** Fictional people for the demo. Never put real numbers or names here. */
import { clock } from "./config.ts";
import { hashPin, phoneId } from "./crypto.ts";
import { getDb } from "./db.ts";
import { act, registerMother, reportSymptoms } from "./service.ts";

export const DEMO = {
  chps: [
    { id: "chp-mary", name: "Mary W.", phone: "+254700000001", areaIds: ["area-a", "area-b"], pin: "2468" },
    { id: "chp-john", name: "John K.", phone: "+254700000002", areaIds: ["area-c"], pin: "1357" },
  ],
  drivers: [
    { id: "drv-otieno", name: "Otieno", phone: "+254700000101", areaId: "area-a", verified: true },
    { id: "drv-kamau", name: "Kamau", phone: "+254700000102", areaId: "area-a", verified: true },
    { id: "drv-baraka", name: "Baraka", phone: "+254700000103", areaId: "area-b", verified: true },
    { id: "drv-juma", name: "Juma", phone: "+254700000104", areaId: "area-a", verified: false },
    { id: "drv-ali", name: "Ali", phone: "+254700000105", areaId: "area-c", verified: true },
  ],
  mothers: [
    { firstName: "Grace", phone: "+254700000202", months: 7, areaId: "area-b", visit: 6 },
    { firstName: "Amina", phone: "+254700000203", months: 3, areaId: "area-a", visit: 12 },
    { firstName: "Zawadi", phone: "+254700000204", months: 6, areaId: "area-c", visit: 9 },
  ],
  /** Not registered: used for the live registration in the demo. */
  newMother: "+254700000201",
};

export async function seedDemo(): Promise<void> {
  // The confirmation texts are dropped on purpose: seeding must not send anything.
  await act(async (c) => {
    for (const { pin, ...chp } of DEMO.chps) c.t.set("chps", { ...chp, pinHash: hashPin(pin), failedLogins: 0 });
    for (const d of DEMO.drivers) c.t.set("drivers", { ...d, mpesaNumber: d.phone });
    for (const m of DEMO.mothers) {
      const mother = await registerMother(c, { ...m, language: "sw", sessionId: `seed-${m.firstName}` });
      const date = new Date(clock.now() + m.visit * 86_400_000).toISOString().slice(0, 10);
      c.t.set("mothers", { ...mother, nextVisitDate: date });
    }
    const grace = await c.t.get("mothers", phoneId(DEMO.mothers[0].phone));
    if (grace) await reportSymptoms(c, grace, { id: "seed-report-grace", channel: "sms", signs: ["dizziness"], text: "kizunguzungu" });
    for (const w of c.t.pending()) {
      if (w.col === "messages") c.t.set("messages", { ...(w.data as never as import("./types.ts").Message), deliveryStatus: "demo data" });
    }
  });
}

/** Fills an empty store so the demo works straight away. */
export async function ensureSeeded(): Promise<void> {
  const empty = await (await getDb()).tx(async (t) => !(await t.get("chps", DEMO.chps[0].id)));
  if (empty) await seedDemo();
}

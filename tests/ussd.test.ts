import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { fill, USSD } from "../lib/messages.ts";
import { all, dial, HALIMA, id, register, reset, texts } from "./helpers.ts";

beforeEach(reset);
const halima = async () => (await all("mothers", "consentGivenAt")).filter((m) => m.id === id(HALIMA));
const reports = async () => (await all("symptomReports", "reportedAt")).filter((r) => r.motherId === id(HALIMA));

test("U01 U02 first dial shows languages, English applies afterwards", async () => {
  assert.match((await dial(HALIMA, "")).screen, /1 Kiswahili\n2 English/);
  assert.match((await dial(HALIMA, "2")).screen, /I agree/);
  assert.match((await dial(HALIMA, "2*1")).screen, /first name/);
});
test("U03 declining consent stores nothing", async () => {
  const before = (await all("messages", "sentAt")).length;
  const r = await dial(HALIMA, "1*2");
  assert.match(r.screen, /^END/);
  assert.equal((await halima()).length, 0);
  assert.equal((await all("messages", "sentAt")).length, before);
});
test("U04 registering stores one mother and pregnancy and confirms by SMS", async () => {
  const r = await register();
  assert.match(r.screen, /^END Umesajiliwa/);
  const [m] = await halima();
  assert.equal(m.chpId, "chp-mary");
  assert.ok(!JSON.stringify(m).includes("700000201"), "phone number is not stored in the clear");
  assert.equal((await all("pregnancies", "createdAt")).filter((p) => p.motherId === m.id && p.months === 5).length, 1);
  assert.match(texts(r.effects, HALIMA)[0], /Karibu MamaLink, Halima/);
});
test("a repeated final registration request never becomes a symptom report", async () => {
  const r = await register();
  const again = await dial(HALIMA, "1*1*Halima*5*1*1", r.sessionId);
  assert.match(again.screen, /^END Umesajiliwa/);
  assert.equal((await reports()).length, 0);
  assert.equal(again.effects.length, 0);
});
test("U05 U06 invalid months and areas ask again", async () => {
  for (const bad of ["10", "12", "abc", "", "-1", "5.5"]) {
    assert.match((await dial(HALIMA, `2*1*Halima*${bad}`)).screen, /^CON Not valid.*months/s, bad);
  }
  for (const bad of ["9", "4", "x", ""]) assert.match((await dial(HALIMA, `2*1*Halima*5*${bad}`)).screen, /^CON Not valid.*area/s, bad);
  assert.match((await dial(HALIMA, "2*1*Halima*12*5")).screen, /^CON Choose your area/);
});
test("U07 changing the facility returns to areas without a duplicate", async () => {
  assert.match((await dial(HALIMA, "2*1*Halima*5*1*2")).screen, /^CON Choose your area/);
  await dial(HALIMA, "2*1*Halima*5*1*2*3*1");
  const found = await halima();
  assert.equal(found.length, 1);
  assert.equal(found[0].areaId, "area-c");
});
test("U08 a registered mother gets the main menu", async () => {
  await register();
  assert.match((await dial(HALIMA, "")).screen, /1 Ripoti dalili/);
});
test("U09 signs 1 to 7 are RED and ask about transport", async () => {
  await register(HALIMA, 1, 2);
  for (let i = 1; i <= 7; i++) assert.match((await dial(HALIMA, `1*${i}`)).screen, /^CON EMERGENCY.*NOW.*transport/s);
  assert.ok((await reports()).every((r) => r.riskLevel === "RED"));
  assert.equal((await reports()).length, 7);
});
test("U10 U11 other signs are AMBER, none is GREEN without an alert", async () => {
  await register(HALIMA, 1, 2);
  assert.match((await dial(HALIMA, "1*8*5")).screen, /^END Thank you.*999/);
  assert.equal((await halima())[0].openAlertId, undefined);
  for (let i = 1; i <= 4; i++) assert.match((await dial(HALIMA, `1*8*${i}`)).screen, /^END Visit a health facility.*999/);
  const alert = (await all("alerts", "createdAt")).find((a) => a.motherId === id(HALIMA));
  assert.equal(alert?.riskLevel, "AMBER");
});
test("U12 U13 transport only when asked, and the RED report is saved once", async () => {
  await register();
  const red = await dial(HALIMA, "1*1");
  assert.equal(texts(red.effects, "+254700000001").length, 1, "the CHP is alerted before the transport answer");
  assert.match((await dial(HALIMA, "1*1*2", red.sessionId)).screen, /^END/);
  assert.equal((await all("vouchers", "requestedAt")).length, 0);
  await dial(HALIMA, "1*1*1", red.sessionId);
  assert.equal((await all("vouchers", "requestedAt")).length, 1);
  assert.equal((await reports()).length, 1);
});
test("U14 zero goes back one screen", async () => {
  assert.match((await dial(HALIMA, "2*0")).screen, /1 Kiswahili/);
  assert.match((await dial(HALIMA, "2*1*Halima*0")).screen, /first name/);
  assert.match((await dial(HALIMA, "2*1*Halima*5*1*0")).screen, /Choose your area/);
  assert.match((await dial(HALIMA, "0")).screen, /1 Kiswahili/);
  await register(HALIMA, 1, 2);
  assert.match((await dial(HALIMA, "1*8*0")).screen, /What is wrong/);
});
test("U15 garbage never crashes", async () => {
  for (const g of ["***", "💥", "a".repeat(900), "1*1*<b>*5", " ", "1*1*Halima*5*1*1*1*1", "%00"]) await dial("+254700000209", g);
});
test("U16 an abandoned session leaves nothing behind", async () => {
  await dial(HALIMA, "1*1*Halima*5");
  assert.equal((await halima()).length, 0);
  await register();
  assert.equal((await halima()).length, 1);
});
test("U17 U18 U19 language, clinic and help", async () => {
  await register();
  assert.match((await dial(HALIMA, "2")).screen, /Hakuna tarehe/);
  assert.match((await dial(HALIMA, "3*2")).screen, /English/);
  assert.match((await dial(HALIMA, "")).screen, /Report symptoms/);
  assert.match((await dial(HALIMA, "4")).screen, /Mary W.*999/);
  assert.match((await dial("+254700000202", "2")).screen, /2027-01-03, Area B Dispensary/);
});
test("U20 screens stay short enough for USSD", () => {
  const vars = { facility: "Area A Health Centre", chp: "Mary W.", phone: "+254700000001", date: "2027-01-03", areas: "1 Area A\n2 Area B\n3 Area C" };
  for (const [name, pair] of Object.entries(USSD)) {
    for (const lang of ["sw", "en"] as const) {
      const length = fill(pair, lang, vars).length;
      assert.ok(length <= 165, `${name}.${lang} is ${length}`);
    }
  }
});

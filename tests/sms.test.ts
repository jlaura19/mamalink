import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { SMS } from "../lib/messages.ts";
import { readSymptoms } from "../lib/triage.ts";
import { all, HALIMA, id, register, reset, sms, texts, wait } from "./helpers.ts";

beforeEach(async () => { await reset(); });
const MARY = "+254700000001";

test("S01 S03 danger signs get a RED reply in the language used, and alert the CHP", async () => {
  await register();
  const a = await sms(HALIMA, "damu inatoka");
  assert.match(texts(a.effects, HALIMA)[0], /^DHARURA/);
  assert.match(texts(a.effects, MARY)[0], /MAMALINK RED: Halima, Area A, signs: bleeding/);
  assert.match(texts((await sms(HALIMA, "Bleeding!")).effects, HALIMA)[0], /^EMERGENCY/);
});
test("S02 S04 S05 S06 free text", () => {
  const level = (t: string) => readSymptoms(t).riskLevel;
  for (const t of ["damu inatoka sana", "dammu", "DAMU", "homa na kichwa kuuma sana", "bleedng", "my baby isn't moving",
    "baby stopped kicking", "mtoto hachezi", "nimezimia", "sioni vizuri", "I can't see", "nimekizunguzungu na damu", "headach"]) {
    assert.equal(level(t), "RED", t);
  }
  for (const t of ["nimekizunguzungu", "natapika sana", "my hands are swollen", "maumivu ya kukojoa", "dizzy"]) assert.equal(level(t), "AMBER", t);
  for (const t of ["asdf", "", "habari", "nina hamu ya chakula", "???"]) assert.equal(level(t), "UNCLEAR", t);
  for (const t of ["niko sawa", "I'm fine", "hakuna dalili"]) assert.equal(level(t), "GREEN", t);
  assert.equal(level("not fine"), "UNCLEAR");
});
test("S06 unclear text gets a safety line and is shown to the CHP, without lowering an open case", async () => {
  await register();
  await sms(HALIMA, "damu");
  assert.match(texts((await sms(HALIMA, "asdf")).effects, HALIMA)[0], /hatukuelewa.*999/);
  await sms(HALIMA, "niko sawa");
  const alert = (await all("alerts", "createdAt")).find((a) => a.motherId === id(HALIMA))!;
  assert.deepEqual([alert.riskLevel, alert.status], ["RED", "open"]);
});
test("S07 P04 unregistered numbers get an invitation, no advice, and nothing is stored", async () => {
  const before = (await all("messages", "sentAt")).length;
  const r = await sms(HALIMA, "damu inatoka");
  assert.equal(r.result, "invited");
  assert.match(texts(r.effects)[0], /haijasajiliwa/);
  assert.equal((await all("messages", "sentAt")).length, before);
  assert.equal((await sms("not a number", "damu")).effects.length, 0);
});
test("S08 S09 transport only after RED", async () => {
  await register();
  assert.equal((await sms(HALIMA, "USAFIRI")).result, "not_red");
  await sms(HALIMA, "kizunguzungu");
  assert.equal((await sms(HALIMA, "usafiri")).result, "not_red");
  assert.equal((await sms(HALIMA, "damu inatoka, nataka usafiri")).result, "created");
  assert.equal((await sms(HALIMA, "USAFIRI")).result, "exists");
});
test("S10 opting out erases the name and number, and messages stop", async () => {
  await register();
  await sms(HALIMA, "damu");
  assert.equal((await sms(HALIMA, " Acha. ")).result, "withdrawn");
  const m = (await all("mothers", "consentGivenAt")).find((x) => x.id === id(HALIMA))!;
  assert.deepEqual([m.firstName, m.encryptedPhone, m.openAlertId], ["", "", undefined]);
  assert.ok(!JSON.stringify(await all("alerts", "createdAt")).includes("Halima"));
  assert.equal((await sms(HALIMA, "damu")).result, "invited");
  await register();
  assert.equal((await sms(HALIMA, "damu")).result, "RED");
});
test("S11 a flood of texts limits replies but never hides a new danger sign", async () => {
  await register();
  let replies = 0;
  for (let i = 0; i < 20; i++) replies += texts((await sms(HALIMA, "asdf")).effects).length;
  assert.equal(replies, 5);
  assert.match(texts((await sms(HALIMA, "damu")).effects, HALIMA)[0], /^DHARURA/);
  wait(61_000);
  assert.equal(texts((await sms(HALIMA, "asdf")).effects).length, 1);
});
test("a message delivered twice is handled once", async () => {
  await register();
  await sms(HALIMA, "damu", "at-1");
  assert.deepEqual([(await sms(HALIMA, "damu", "at-1")).result], ["duplicate"]);
});
test("P01 every risk reply has facility advice and emergency numbers", () => {
  for (const key of ["red", "amber", "green", "unclear"] as const) {
    assert.match(SMS[key].sw, /kituo.*999 au 112/i);
    assert.match(SMS[key].en, /facility.*999 or 112/i);
  }
});

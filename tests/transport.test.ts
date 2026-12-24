import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { checkLogin } from "../lib/auth-check.ts";
import { hashPin, makeSession, normalizePhone, readSession } from "../lib/crypto.ts";
import { clock } from "../lib/config.ts";
import { act, chpAction, expireVouchers, motherDetail, paymentResult, worklist, type ChpAction } from "../lib/service.ts";
import { all, codeIn, HALIMA, id, JUMA, KAMAU, OTIENO, register, reset, sms, texts, wait } from "./helpers.ts";

beforeEach(reset);
const MARY = "+254700000001";
let n = 0;
const chp = (type: ChpAction["type"], extra: Partial<ChpAction> = {}, chpId = "chp-mary") =>
  act((c) => chpAction(c, chpId, { id: `action-${++n}-xxxx`, motherId: id(HALIMA), type, at: clock.now(), ...extra }));
const list = (chpId = "chp-mary") => act(async (c) => worklist(c, (await c.t.get("chps", chpId))!));
const detail = async (chpId = "chp-mary") => (await act((c) => motherDetail(c, chpId, id(HALIMA)))).result;
const voucher = async () => (await all("vouchers", "requestedAt"))[0];
const redWithTrip = async () => { await register(); await sms(HALIMA, "damu"); return (await sms(HALIMA, "USAFIRI")).effects; };

test("D01 a RED report goes to the top of the CHP's list as new", async () => {
  await register();
  await sms(HALIMA, "damu");
  const { result } = await list();
  assert.deepEqual(result.map((m) => [m.name, m.risk]), [["Halima", "RED"], ["Grace", "AMBER"], ["Amina", "GREEN"]]);
  assert.equal(result[0].isNew, true);
  assert.equal(result[0].months, 5);
  await chp("seen");
  assert.equal((await list()).result[0].isNew, false);
});
test("D07 P02 only verified drivers in the area are asked, and learn nothing about the mother", async () => {
  const effects = await redWithTrip();
  assert.equal(texts(effects, OTIENO).length, 1);
  assert.equal(texts(effects, KAMAU).length, 1);
  assert.equal(texts(effects, JUMA).length, 0);
  const code = codeIn(effects);
  assert.equal((await sms(JUMA, `NDIO ${code}`)).result, "ignored");
  const accepted = await sms(OTIENO, `NDIO ${code}`);
  for (const t of [...texts(effects, OTIENO), ...texts(accepted.effects, OTIENO)]) assert.doesNotMatch(t, /Halima|damu|bleed|700000201/i);
});
test("D03 D04 D05 first valid reply wins, wrong codes change nothing, and payment is requested once", async () => {
  const code = codeIn(await redWithTrip());
  const wrong = code === "1000" ? "1001" : "1000";
  assert.equal((await sms(OTIENO, `NDIO ${wrong}`)).result, "bad_code");
  assert.equal((await voucher()).status, "searching");
  const both = await Promise.all([sms(OTIENO, `ndio ${code}`), sms(KAMAU, `YES ${code}`)]);
  assert.deepEqual(both.map((r) => r.result).sort(), ["accepted", "taken"]);
  const winner = both.find((r) => r.result === "accepted")!;
  assert.equal(winner.effects.filter((e) => e.type === "pay").length, 1);
  assert.match(texts(winner.effects, HALIMA)[0], /Dereva wako/);
  const phone = (await voucher()).driverId === "drv-otieno" ? OTIENO : KAMAU;
  assert.equal((await sms(phone, `NDIO ${code}`)).effects.length, 0, "a repeated reply does not pay again");
});
test("D06 a second RED in the same case adds no second voucher", async () => {
  await redWithTrip();
  await sms(HALIMA, "homa");
  await sms(HALIMA, "USAFIRI");
  await chp("transport");
  assert.equal((await all("vouchers", "requestedAt")).length, 1);
});
test("D08 a failed payment warns the CHP and mother; a late success corrects it; paid stays paid", async () => {
  await sms(OTIENO, `NDIO ${codeIn(await redWithTrip())}`);
  const v = await voucher();
  const failed = await act((c) => paymentResult(c, v.id, false, "timeout"));
  assert.equal(texts(failed.effects, MARY).length, 1);
  assert.equal(texts(failed.effects, HALIMA).length, 1);
  assert.equal((await act((c) => paymentResult(c, v.id, false, "timeout"))).effects.length, 0);
  await act((c) => paymentResult(c, v.id, true, "REF1"));
  await act((c) => paymentResult(c, v.id, false, "late"));
  assert.equal((await voucher()).payment, "paid");
});
test("D09 nobody accepts: CHP and mother are told once, and late replies are refused", async () => {
  const code = codeIn(await redWithTrip());
  assert.equal((await act(expireVouchers)).result, 0);
  wait(10 * 60_000);
  assert.equal((await sms(OTIENO, `NDIO ${code}`)).result, "taken");
  const { effects } = await list();
  assert.match(texts(effects, MARY)[0], /No driver for Halima/);
  assert.match(texts(effects, HALIMA)[0], /Hatujapata dereva/);
  assert.equal((await list()).effects.length, 0);
});
test("D10 D11 arrival closes the case, with a full audit trail", async () => {
  await sms(OTIENO, `NDIO ${codeIn(await redWithTrip())}`);
  await chp("visited");
  assert.equal((await list()).result[0].risk, "RED", "a visit does not close a case with a trip under way");
  await chp("arrived");
  assert.equal((await list()).result.find((m) => m.name === "Halima")!.risk, "GREEN");
  const log = await all("auditLog", "createdAt");
  for (const action of ["symptom_reported", "risk_changed", "voucher_requested", "voucher_accepted", "chp_arrived", "case_closed"]) {
    const entry = log.find((a) => a.action === action);
    assert.ok(entry?.actorId && entry.createdAt, action);
  }
});
test("D02 offline actions sync once, and cannot close a case reported after them", async () => {
  await register();
  await sms(HALIMA, "damu");
  const visitedAt = clock.now();
  wait(30 * 60_000);
  await sms(HALIMA, "kichwa kinauma sana");
  await chp("visited", { id: "same-id-1234", at: visitedAt, text: "seen at home" });
  await chp("visited", { id: "same-id-1234", at: visitedAt, text: "seen at home" });
  assert.equal((await list()).result[0].risk, "RED");
  assert.equal((await detail())!.timeline.filter((t) => t.title === "Visited").length, 1);
  await chp("visited");
  assert.equal((await detail())!.risk, "GREEN");
});
test("P03 a CHP cannot read or change another CHP's mothers", async () => {
  await register();
  assert.ok((await list("chp-john")).result.every((m) => m.name === "Zawadi"));
  assert.equal(await detail("chp-john"), null);
  assert.equal((await chp("note", { text: "x" }, "chp-john")).result.ok, false);
  assert.ok(await detail());
});
test("sign-in checks the PIN, locks after five failures, and sessions cannot be forged", async () => {
  assert.equal((await checkLogin("0700000001", "2468") as { id: string }).id, "chp-mary");
  assert.equal(await checkLogin("0700000009", "2468"), null);
  for (let i = 0; i < 4; i++) assert.equal(await checkLogin(MARY, "0000"), null);
  assert.equal(await checkLogin(MARY, "0000"), "locked");
  assert.equal(await checkLogin(MARY, "2468"), "locked");
  wait(16 * 60_000);
  assert.notEqual(await checkLogin(MARY, "2468"), "locked");
  const token = makeSession("chp-mary", 1000);
  assert.equal(readSession(token, 2000), "chp-mary");
  assert.equal(readSession(token.replace("mary", "john"), 2000), null);
  assert.equal(readSession(token, 1000 + 13 * 3_600_000), null);
  assert.notEqual(hashPin("1"), hashPin("1"));
  assert.deepEqual(["0712345678", "254112345678", "12345", ""].map(normalizePhone), ["+254712345678", "+254112345678", null, null]);
});

# MamaLink manual test matrix

Record each test as Pass or Fail with date and, for failures, a screenshot.
Before testing, prepare one registered mother, one unregistered number, one CHP,
and one verified and one unverified driver.

## Results, December 24, 2026

34 automated tests pass (`npm test`), on the local store and on the Firestore emulator. A browser run
of the full demo also passed: registration, RED alert in 5 to 6 seconds, driver, simulated payment, offline note, arrival.

| Tests | Result |
| --- | --- |
| U01-U20, S01-S11, D01-D11, P01-P04 | Pass, automated, with simulated SMS and payments |
| P05 Screenshots and logs | Pending: check the final video |
| P06 Kiswahili review | Pending: [review sheet](REVIEW_KISWAHILI.md) |
| Repeat on Africa's Talking and Daraja sandboxes | Pending: accounts needed |

## USSD tests

| ID | Scenario | Inputs | Expected result |
| --- | --- | --- | --- |
| U01 | First dial, unregistered | Dial code | Language screen appears first |
| U02 | Choose English | `2` | Following screens use English |
| U03 | Decline consent | Language, `2` at consent | Polite close; nothing stored |
| U04 | Register | Language, consent, name, 5 months, area 1, confirm | Confirmation SMS; one mother and pregnancy stored |
| U05 | Invalid months | `0`, `10`, `12`, letters, blank | Re-prompt with hint |
| U06 | Invalid area | `0`, `9`, letters | Re-prompt area menu |
| U07 | Change facility | Confirm screen, `2` | Return to area selection; no duplicate |
| U08 | Registered user dials | Dial code | Main menu; no language screen |
| U09 | Main RED signs | Report signs 1-7 | RED result and transport question |
| U10 | Other AMBER signs | Sign 8, then 1-4 | AMBER result and CHP notification |
| U11 | No danger sign | Sign 8, then 5 | Reassurance and facility/emergency safety line; no alert |
| U12 | Transport yes | RED, then `1` | Driver search, SMS, alert |
| U13 | Transport no | RED, then `2` | CHP alert without voucher |
| U14 | Back option | `0` at every screen | Previous step, no lost or duplicated data |
| U15 | Garbage input | Letters, symbols, long text, blank | Re-prompt, no crash |
| U16 | Session drop | Start, abandon, dial again | Resume/restart cleanly; one record |
| U17 | Language switch | Main menu `3`, choose other language | Screens and next SMS switch language |
| U18 | Clinic visit absent | Main menu `2` | Clear no-date message |
| U19 | Help | Main menu `4` | CHP name and 999/112 |
| U20 | Screen length | Read every screen | Approximately 160 characters or less |

## SMS tests

| ID | Scenario | Text | Expected result |
| --- | --- | --- | --- |
| S01 | Kiswahili danger sign | `damu inatoka` | RED reply and CHP alert |
| S02 | Typo/variation | `damu inatoka sana`, `dammu` | RED or documented fallback |
| S03 | English | `bleeding` | RED reply in English |
| S04 | Multiple signs | `homa na kichwa kuuma sana` | Highest RED wins |
| S05 | AMBER | `nimekizunguzungu` | AMBER reply; no RED banner |
| S06 | Nonsense | `asdf` | Unclear reply and safety line |
| S07 | Unregistered | Any text | Registration invitation; no risk advice |
| S08 | Transport after RED | `USAFIRI` | Voucher request |
| S09 | Transport without RED | `USAFIRI` | Polite no-voucher reply |
| S10 | Opt-out | `ACHA` or `STOP` | Withdraw consent and stop specified messages |
| S11 | Repeated texts | 20 texts in one minute | Service remains stable; apply a documented rate limit |

## Downstream tests

| ID | Scenario | Expected result |
| --- | --- | --- |
| D01 | RED report | Dashboard alert in target time, about 10 seconds |
| D02 | CHP offline | Alert arrives on reconnect with original report time |
| D03 | Driver accepts | Voucher accepted and paid; mother receives driver details |
| D04 | Wrong code | Rejected; voucher unchanged |
| D05 | Two drivers reply | First valid reply wins |
| D06 | Second RED in same case | No second voucher |
| D07 | Unverified driver | Never receives an offer |
| D08 | Payment fails/times out | Failed status; CHP and mother receive fallback instruction |
| D09 | Nobody accepts | CHP receives timeout alert and arranges alternate transport |
| D10 | CHP marks arrival | Case closes and audit entry is added |
| D11 | Audit trail | Report, alert, voucher step, and risk change record actor and time |

## Safety and privacy tests

| ID | Check |
| --- | --- |
| P01 | Every RED/AMBER reply includes facility advice |
| P02 | Driver SMS contains no mother name or symptoms |
| P03 | CHP A cannot read CHP B's mothers |
| P04 | Unregistered users receive no risk advice |
| P05 | Public screenshots and logs contain no real phone numbers |
| P06 | All Kiswahili text has native-speaker review |

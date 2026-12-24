# MamaLink Phase 2 design freeze

**Phase:** 2 - design and setup  
**Design freeze target:** December 1, 2026  
**Prototype status:** working app; SMS and payments are simulated until sandbox keys are added

## Changes made while building (December 24, 2026)

- **AMBER and unclear SMS now include 999/112.** The drafts below left them out, against the safety rule.
- **RED messages say "we are alerting your health worker"**, not "has been told", because delivery is not yet known.
- **CHP sign-in uses phone and PIN checked by our server**, not Firebase Authentication. Browsers never reach Firestore directly.
- **The dashboard checks for new alerts every 5 seconds** instead of using a live Firestore connection.
- **Opting out erases the name and phone number.**
- Current wording is in `lib/messages.ts`; the templates below are the original drafts.

## Design decisions

| Decision | Frozen default |
| --- | --- |
| Languages | Kiswahili and English |
| Mother to CHP matching | Seeded area match |
| Voucher trigger | Mother or CHP, RED only |
| Voucher amount | Placeholder transport cap; final value requires local validation |
| Arrival confirmation | CHP marks arrived and closes the case |
| Timestamps | East Africa Time |
| Safety text | Every risk response advises immediate or prompt facility care and Kenya emergency lines 999/112 |

## USSD flow

### First-time mother

1. `Karibu MamaLink / Welcome. 1 Kiswahili 2 English`
2. Consent:
   - Kiswahili: `MamaLink itahifadhi taarifa zako za afya ili kukusaidia wewe na mhudumu wako wa afya. 1 Nakubali 2 Sikubali`
   - English equivalent must preserve that consent is optional and that declining stores nothing.
3. `Jina lako la kwanza?`
4. `Una mimba ya miezi mingapi? Andika nambari 1 hadi 9`
5. `Chagua eneo: 1 (area A) 2 (area B) 3 (area C)`
6. `Kituo chako: (jina). Mhudumu wako: (jina). 1 Sawa 2 Badilisha`
7. `Umesajiliwa. Utapokea SMS ya uthibitisho.`

Use `0` to move back one step. Re-prompt invalid values. Do not create duplicate
mothers when the session is retried.

### Registered mother menu

`MamaLink: 1 Ripoti dalili 2 Kliniki yangu 3 Lugha 4 Msaada`

- `1`: symptom menu
- `2`: next clinic visit, if set
- `3`: switch language
- `4`: CHP name and 999/112

### Symptom menu

1. `Una dalili gani? 1 Damu inatoka 2 Kifafa au kuzimia 3 Kichwa kuuma sana au kuona vibaya 4 Mtoto hachezi 5 Homa 6 Shida ya kupumua 7 Tumbo kuuma sana 8 Nyingine`
2. If `8`: `1 Uso au mikono kuvimba 2 Kutapika sana 3 Kizunguzungu 4 Maumivu ya kukojoa 5 Hakuna dalili hatari`

The transport question follows a RED result. An AMBER result is clinic follow-up
within the next day. Multiple reports keep the highest risk level.

## SMS templates

| Type | Kiswahili draft | English draft |
| --- | --- | --- |
| Registration | `Karibu MamaLink, {jina}. Kituo chako ni {kituo}. Mhudumu wako ni {chp}. Tuma dalili zozote kwa ujumbe huu.` | `Welcome to MamaLink, {name}. Your facility is {facility}. Your health worker is {chp}. Text any symptoms to this number.` |
| RED | `DHARURA: Dalili ulizotaja ni hatari. Nenda kituo cha afya SASA. Mhudumu wako amearifiwa. Jibu USAFIRI kupata usafiri. Dharura: 999 au 112.` | `EMERGENCY: These signs are dangerous. Go to a health facility NOW. Your health worker has been told. Reply USAFIRI for transport. Emergency: 999 or 112.` |
| AMBER | `Dalili hizi zinahitaji kuonwa na mhudumu wa afya. Tembelea kituo leo au kesho. Ukijisikia vibaya zaidi, nenda mara moja.` | `These signs need to be checked by a health worker. Visit a facility today or tomorrow. If you feel worse, go immediately.` |
| Unclear | `Samahani, hatukuelewa. Tuma dalili kwa maneno mafupi, mfano "damu inatoka". Dharura: 999 au 112.` | `Sorry, we didn't understand. Text your symptom in a few words, for example "bleeding". Emergency: 999 or 112.` |
| Driver request | `MamaLink: Safari ya dharura kwa mama {eneo}. Jibu NDIO {nambari} kukubali. Malipo: KSh {kiasi}.` | `MamaLink: Emergency trip for a mother in {area}. Reply YES {code} to accept. Payment: KSh {amount}.` |
| CHP alert | `MAMALINK RED: {jina}, {eneo}, dalili: {dalili}. Mpigie sasa.` | `MAMALINK RED: {name}, {area}, signs: {signs}. Call now.` |

All Kiswahili text remains a draft until native-speaker review.

## Firestore design

| Collection | MVP fields | Access |
| --- | --- | --- |
| `mothers` | firstName, encryptedPhone, language, consentGivenAt, areaId, facilityId, chpId | CHP reads assigned mothers only |
| `pregnancies` | motherId, months, estimatedDueDate, status, nextVisitDate | CHP reads assigned mother only |
| `symptomReports` | motherId, pregnancyId, channel, signs, riskLevel, ruleTriggered, reportedAt | Server writes; CHP reads assigned report |
| `alerts` | motherSnapshot, chpId, status, createdAt, seenAt | Live read for assigned CHP |
| `chps` | name, phone, areaId, facilityId | Authenticated matching access |
| `facilities` | name, areaId, roughLocation | Seeded demo data |
| `drivers` | name, phone, mpesaNumber, areaId, verified | Server only |
| `vouchers` | reportId, alertId, driverId, amount, status, step timestamps | CHP limited to action fields |
| `messages` | direction, text, phoneRef, deliveryStatus, sentAt | Server only |
| `auditLog` | actorId, action, subjectId, metadata, createdAt | Append-only server access |

Use the default Firestore database in `africa-south1` only after Firebase setup.
Do not store real patient data or exact addresses in the prototype.

## Dashboard screens

The design prototype implements the following interactive states:

- Sign-in with phone/PIN and sync status
- Risk-ranked mother worklist
- Mother detail and symptom timeline
- Transport status
- Offline status and pending local changes

The app uses fictional mothers, checks a PIN and saves its data.

## Architecture

```mermaid
flowchart LR
    M[Mother: feature phone] -->|USSD/SMS| AT[Africa's Talking]
    AT --> API[Next.js backend callbacks]
    API --> TRIAGE[Triage rules]
    TRIAGE --> FS[(Cloud Firestore)]
    FS --> DASH[Offline-capable CHP dashboard]
    TRIAGE --> ALERT[CHP alert and SMS]
    API --> MPESA[Daraja B2C sandbox]
    MPESA -->|Payment status| API
    API -->|Transport offer| DRIVER[Verified driver SMS]
    DRIVER -->|YES code| API
```

## Phase 2 exit evidence

The following items remain to be evidenced before calling Phase 2 complete:

- [ ] Hosted Firebase, Africa's Talking, Daraja, and Vercel sandbox accounts tested
- [ ] Native Kiswahili speaker review recorded
- [ ] Optional Figma/paper wireframes replaced or linked if more detail is needed
- [ ] 60-second demo flow rehearsal
- [ ] Final matrix of records and access rules approved

The written screens, test matrix, data design, architecture, and interactive
dashboard prototype are now implemented in this repository.

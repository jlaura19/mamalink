# MamaLink

MamaLink helps pregnant women in underserved areas of Kenya report danger signs from any phone, by
USSD or SMS. Their Community Health Promoter (CHP) sees who needs help first and can arrange
emergency transport.

**Status:** working hackathon prototype with fictional data. Triage rules are not clinically
validated and the Kiswahili is a draft. Not for real patients.

## Try it

```bash
npm install
npm run dev
```

Needs Node.js 22.18 or newer. No accounts are needed; SMS and payments are simulated.

1. Open http://localhost:3000/simulator, choose **New mother**, and dial. Register, then text `damu inatoka`.
2. Open http://localhost:3000 beside it. Sign in with `0700000001`, PIN `2468`.
3. Open the RED alert and request transport. In the simulator, switch to **Otieno** and reply `NDIO` and the code.

## What it does

- USSD registration with consent, symptom reports, language choice and help, in Kiswahili and English
- SMS symptom reports with simple typo handling
- Fixed triage rules that over-alert on purpose; every reply gives facility and 999/112 advice
- A risk-ranked CHP list that updates within seconds, with notes that work offline
- Transport offers to verified drivers, one voucher per RED case, payment status, and an audit trail

## How it works

```mermaid
flowchart LR
    M[Mother: any phone] -->|USSD or SMS| AT[Africa's Talking sandbox]
    SIM[Built-in simulator] --> API
    AT --> API[Next.js API]
    API --> TRIAGE[Triage rules] --> DB[(Firestore, or a local file)]
    DB --> DASH[CHP dashboard]
    API -->|SMS| CHP[CHP and drivers]
    API --> PAY[Daraja sandbox]
```

| Path | Contents |
| --- | --- |
| `lib/triage.ts` | Danger signs and risk rules |
| `lib/messages.ts` | Every USSD and SMS text |
| `lib/service.ts` | Cases, vouchers and CHP actions |
| `lib/ussd.ts`, `lib/sms.ts` | Phone conversations |
| `app/` | Dashboard, simulator and API routes |

## Tests

`npm test` runs 34 tests on the flows in the [test matrix](docs/TEST_CASES.md). `npm run build` checks types and builds.

## Safety and privacy

MamaLink supports decisions; it does not diagnose. Nothing is stored without consent. Phone numbers
of mothers are encrypted, CHPs reach only their assigned mothers, drivers never see a name or
symptom, and texting ACHA or STOP erases the name and number. To work offline, the dashboard keeps the CHP's list on
their phone until they sign out. A real pilot would need clinical, legal and data-protection review.

## Documents

[Setup](docs/SETUP.md) · [Plan](docs/PROJECT_PLAN.md) · [Brief](docs/PROJECT_BRIEF.md) ·
[Design](docs/PHASE_2_DESIGN.md) · [Clinical review](docs/REVIEW_CLINICIAN.md) ·
[Kiswahili review](docs/REVIEW_KISWAHILI.md) · [Demo script](docs/DEMO_SCRIPT.md) · [Submission draft](docs/SUBMISSION.md)

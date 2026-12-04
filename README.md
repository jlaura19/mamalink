# MamaLink

MamaLink is a hackathon prototype to help pregnant women in underserved areas of
Kenya report symptoms by USSD or SMS, help Community Health Promoters (CHPs)
prioritize follow-up, and reduce transport barriers for urgent referrals.

**Project status:** Phase 2 design prototype complete. Live backend and
integrations begin in Phase 3, scheduled for December 2, 2026.

## Demo path

1. A mother registers by USSD and consents to the use of her information.
2. She reports a symptom by USSD or SMS and receives a safety-focused response.
3. Her CHP sees the report on a risk-ranked worklist.
4. For a RED report, a transport request can be sent through the Daraja sandbox.

The attached design references describe the planned CHP sign-in, worklist, mother
detail, transport status, and offline states. They are design targets, not
implemented features.

## Planned stack

- Next.js and TypeScript for the dashboard and callback API
- Firebase Authentication and Cloud Firestore
- Africa's Talking sandbox for USSD and SMS
- Safaricom Daraja sandbox for business-to-customer transport payments
- Vercel for hosting; ngrok for local callback testing

No accounts, credentials, integrations, or application code have been set up yet.
Use fictional data only in the prototype. Never commit secrets or real patient
information.

## Safety and privacy

MamaLink is decision support, not diagnosis. Triage rules are based on the
project's WHO-derived research notes, have not been clinically validated, and
must be reviewed by a clinician before any real-world use. Safety messages must
direct people to a health facility and emergency services. The prototype must
collect consent, minimize health data, restrict CHP access to assigned mothers,
and keep driver messages free of mothers' names and symptoms.

## Project documents

- [Project brief, MVP decisions, and research notes](docs/PROJECT_BRIEF.md)
- [Dated plan and Phase 1 checklist](docs/PROJECT_PLAN.md)

## Local setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The dashboard is an interactive fictional-data
prototype for the sign-in, worklist, mother detail, transport, and offline
screens. It does not yet authenticate, call Firebase, or send SMS/payments.

## Phase 2 documents

- [Design freeze and architecture](docs/PHASE_2_DESIGN.md)
- [Manual USSD, SMS, downstream, and privacy test matrix](docs/TEST_CASES.md)

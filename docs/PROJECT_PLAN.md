# MamaLink project plan

**Plan based on:** supplied project research pack  
**Today:** November 24, 2026  
**Hackathon deadline:** January 15, 2027, 5:00pm PKT (3:00pm in Kenya), according to a web search of the
[Devpost page](https://code-for-humanity.devpost.com/); confirm on the page itself

## Status on December 24, 2026

Phases 3 to 6 are built and tested with simulated SMS and payments. This replaces the dates below.

| Dates | Goal | Owner action |
| --- | --- | --- |
| Dec 24-27 | Rules and eligibility confirmed; review sheets sent; accounts created | Yes |
| Dec 28-Jan 3 | Hosted on Vercel with Firestore; Africa's Talking sandbox connected | Yes, with [SETUP.md](SETUP.md) |
| Jan 4-7 | Review corrections applied; Daraja connected or left simulated | Reviewers |
| Jan 8-10 | Test matrix repeated on the hosted app | Yes |
| Jan 11-13 | Video recorded and submission text finished | Yes |
| Jan 14 | Submit, leaving one day spare | Yes |

Cut from the demo: weekly stage-based messages and clinic reminders.

## Phase 1 closeout - November 18-24

| Task | Status | Notes |
| --- | --- | --- |
| Create repository and starter README | Done | Repository is `jlaura19/mamalink`; initial documentation is in place. |
| Read hackathon rules and record judging/submission requirements | Blocked | Rules page and final deadline details require owner confirmation. |
| Verify key statistics against primary sources | Pending | Research leads and discrepancies are recorded in the project brief. |
| Interview a CHP, nurse, or midwife | Pending | Requires a real conversation; do not invent findings. |
| Request clinician review of triage draft | Pending | Safety-critical; no rules should be presented as clinically validated. |
| Freeze the MVP | Done | Scope and exclusions are recorded in the project brief. |
| Create a GitHub Projects task board | Pending | Suggested columns: Backlog, This week, Doing, Blocked, Done. Labels: plan, build, test, ship, risk, blocked. |

## Phase 2 completion - November 25-29

| Task | Status | Evidence |
| --- | --- | --- |
| USSD and registered-user flows | Done | [PHASE_2_DESIGN.md](PHASE_2_DESIGN.md) |
| Bilingual SMS templates | Done, review pending | [PHASE_2_DESIGN.md](PHASE_2_DESIGN.md) |
| Firestore records and access rules | Done | [PHASE_2_DESIGN.md](PHASE_2_DESIGN.md) |
| Architecture | Done | [PHASE_2_DESIGN.md](PHASE_2_DESIGN.md) |
| CHP dashboard wireframe prototype | Done | Interactive Next.js implementation in `app/page.tsx` |
| Manual test matrix | Done | [TEST_CASES.md](TEST_CASES.md) |

## Delivery timeline

| Dates | Phase | Exit outcome |
| --- | --- | --- |
| Nov 25-Dec 1 | Design and setup | Final bilingual USSD/SMS flows, reviewed wording, data/access design, dashboard sketches, architecture, and sandbox accounts. Freeze design on Dec 1. |
| Dec 2-8 | First build | USSD simulator round trip; consented registration persisted; inbound SMS logged. |
| Dec 9-15 | Triage | Tested conservative triage, safe replies, and CHP alerts. Keep the end-to-end demo path working from Dec 15 onward. |
| Dec 16-29 | CHP dashboard | Sign-in, risk-ranked assigned-mother worklist, details/notes, offline and sync behavior. Holiday slowdown expected; keep scope simple. |
| Dec 30-Jan 5 | Transport voucher | Verified demo drivers, voucher rules, Daraja sandbox path, audit trail, and seed data. |
| Jan 6-10 | Testing | Repeat demo, failure and offline tests, usability checks, and native Kiswahili review. |
| Jan 11-15 | Ship | Demo and backup video, pitch deck, polished README, five rehearsals; target submission Jan 14 with Jan 15 as buffer. |

Dates beyond Phase 1 are the supplied plan and should be adjusted if the
hackathon rules or team availability require it.

## Original Phase 2 schedule, November 25-December 1

- **Nov 25:** Finalize the USSD screens in English and draft Kiswahili.
- **Nov 26:** Finalize SMS templates and request native-speaker review.
- **Nov 27:** Finalize Firestore document design and role-based access rules.
- **Nov 28:** Sketch the CHP dashboard and document the architecture.
- **Nov 29-30:** Create sandbox, Firebase, and hosting accounts; check access.
- **Dec 1:** Review against the MVP and freeze the design.

Phase 2 is complete only when the demo screens and data/access design are
written down, sandbox accounts are accessible, Kiswahili wording has been
reviewed, and the end-to-end flow can be explained clearly.

## Working agreements

- Keep the working demo path intact; cut optional features before compromising
  safety or the core flow.
- Use fictional test data only. Never commit credentials or health information.
- Move work to Done only when its matching check passes.
- Record limitations honestly, especially pending clinical validation, sandbox
  behavior, and unverified research.

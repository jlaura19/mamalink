# MamaLink project brief

**Working phase:** Phase 1 - research and MVP scope  
**Scope frozen:** November 24, 2026  
**Hackathon deadline in the research pack:** January 15, 2027 (time zone and
submission rules still need confirmation)

## Problem and intended outcome

Pregnant women in underserved Kenyan communities may face distance, transport
cost, or uncertainty about warning signs when deciding whether to seek care.
CHPs need a quick way to identify which assigned mothers need follow-up first.
MamaLink is intended to connect a mother's report to her CHP and, for urgent
cases, a transport option. It complements existing services; it is not a
replacement for eCHIS, a clinical service, or a diagnosis.

## Users to validate

These are hypothetical composites from the supplied research pack, not interview
participants.

| User | Current need | Design implication |
| --- | --- | --- |
| Halima, expectant mother in Tana River | Use a basic phone and her preferred language to report a concern and understand what to do next, despite distance and transport cost. | Keep USSD menus short, offer SMS, obtain consent, and include a clear facility/emergency safety instruction. |
| Mary, Community Health Promoter in Kiambu | Quickly find which assigned mothers need attention, including when connectivity is unreliable. | Provide a risk-ranked, offline-aware worklist and restrict access to her assigned mothers. |
| Nurse Otieno, health-centre in-charge | Receive timely, useful referral context before a high-risk mother arrives. | Make alerts actionable and avoid presenting the prototype's risk flag as a diagnosis. |

Interview at least one CHP, nurse, or midwife and replace or revise these
hypotheses with permissioned, anonymized findings.

## MVP scope - frozen November 24

### Must have: the demo path

1. Mother registers by USSD in Kiswahili or English and gives explicit consent.
2. Mother reports a symptom by USSD or SMS and gets a conservative risk response
   with safety instructions.
3. Her CHP sees a risk-ranked alert with the reported symptom and area.
4. For a RED case, a transport request can be demonstrated with the Daraja
   sandbox.

### Should have

- Weekly stage-based messages and clinic reminders
- Voucher audit history
- Offline dashboard behavior and visible sync state

### Future, not part of the demo build

- More languages, eCHIS/DHIS2 integration, AI interpretation of free text,
  postnatal follow-up, and county dashboards

## Design references from the supplied images

The attached images establish intended later-phase dashboard behavior:

- CHP sign-in with phone/PIN and online/offline sync status
- Worklist sorted by risk, a prominent new RED alert, and call actions
- Mother detail with symptom timeline, visit note, call, transport, and visited
  actions
- Transport progress through driver acceptance, sandbox payment, and arrival
  confirmation
- Offline worklist that marks local changes as pending and explains that new
  alerts cannot arrive until reconnection
- Architecture from mother's phone through Africa's Talking, backend, and
  database to the CHP dashboard and driver/payment flow

These are targets for the design phase, not claims about existing functionality.

## Research notes and validation status

Figures below are leads from the supplied research pack, not verified claims for
a pitch or a clinical decision. Verify every figure against its original source
before publication.

| Claim in supplied pack | Source named in pack | Status |
| --- | --- | --- |
| Maternal mortality ratio of 355 per 100,000, based on the 2019 census estimate | BMC Pregnancy and Childbirth (2025), study on county trends in facility maternal mortality and stillbirths, PMC12427102 | Supported by a search summary of the [study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12427102): 2019 census module, county range 67 (Nyeri) to 641 (Garissa). Read the paper once before quoting. Do not label it a 2022 DHS estimate. |
| Newer estimates reported as 263 or 287 per 100,000 | Recent KNBS survey, as reported by Nation Africa | Conflicting figures; find the original KNBS report before using either. |
| About 9.5% reach eight antenatal visits; facility births about 91% | Recent KNBS survey, as reported by Nation Africa | Verify against the original survey and definitions. |
| Postpartum haemorrhage, obstructed labour, and eclampsia reported as leading causes | KHIS figures, as reported by Business Daily Africa | Verify the dataset, period, and cause definitions. |
| Around 107,000 CHPs, about 100 households each; eCHIS deployment and usage reports differ | Ministry announcements and Kenyan media named in the pack | Confirm current MoH figures and describe dates/context. |

The research pack identifies WHO-derived danger-sign guidance (including
NCBI Bookshelf NBK304178 and the Family Planning Handbook) as the basis for
future triage rules. The draft rules are pending clinician review and must not be
treated as clinically validated.

## Positioning and alternatives

- **eCHIS:** MamaLink should complement the Ministry of Health CHP system, not
  replace it. The proposed gap is a focused risk alert and transport workflow.
- **Jacaranda Health PROMPTS:** SMS maternal-health support already exists at
  scale. MamaLink's proposed distinction is the CHP risk worklist and
  emergency-transport coordination, not generic SMS tips.
- **MomConnect:** A South African programme; compare only with country context
  and verified sources.

Competitor figures and claims in the supplied pack also need source verification
before external use.

## Technical and data decisions

- Next.js with TypeScript; Cloud Firestore; Firebase Authentication; Africa's
  Talking sandbox; Daraja B2C sandbox; Vercel; ngrok for local callbacks.
- Create only the default Firestore database, in Johannesburg (`africa-south1`),
  if confirmed during setup. Document cross-border data considerations; use
  fictional data only.
- Collect only the minimum needed. Do not collect national ID or exact home
  address for the demo.
- A CHP may access only assigned mothers. Drivers receive trip details only,
  never a mother's name or health details.
- Require verified drivers, one voucher per RED case, a per-trip cap, and an
  audit trail. The voucher amount and trip assumptions remain to be validated.
- Keep secrets in local environment files or hosting settings, never in Git.

## Unresolved real-world work

- Read the Code for Humanity hackathon rules and record the exact deadline,
  judging rubric, required deliverables, submission process, and tool limits.
- Verify high-impact statistics against primary sources.
- Speak with a CHP, nurse, or midwife; request permission before using any quote.
- Ask a native Kiswahili speaker to review every user-facing message.
- Seek clinician review of triage rules; state clearly if validation is still
  pending.
- Confirm production/pilot legal, privacy, and ODPC requirements with qualified
  reviewers. The prototype is not for real patient data.

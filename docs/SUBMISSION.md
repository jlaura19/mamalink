# Submission draft

Edit this into your own words. Fill in every [bracket] and remove any claim that is not true on the day.

**Name:** MamaLink
**Tagline:** Any phone can call for help: danger-sign alerts and emergency transport for pregnant women in Kenya.

## Inspiration

Kenya's 2019 census put maternal mortality at 355 per 100,000 live births, with county estimates
from 67 to 641 ([study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12427102)). Knowing the danger
signs, reaching a health worker and paying for a ride can each delay care. [Your own reason.]

## What it does

A mother registers by USSD in Kiswahili or English, on any phone and without internet. When she reports a
danger sign by USSD or SMS, she gets clear safety advice, and her Community Health Promoter sees
her at the top of a live list. In an emergency, verified local drivers are offered the trip and
paid by M-Pesa ([simulated / sandbox] in this prototype).

## How we built it

Next.js and TypeScript, Cloud Firestore, Africa's Talking for USSD and SMS, and Daraja for payments
[remove any that are not connected]. Triage uses fixed rules, not AI, so a clinician can check
every one. [State the AI coding tools you used if the rules ask.]

## Challenges

- USSD gateways can repeat a request. A repeated registration could have been read as a symptom
  report, so every step is safe to repeat.
- Two drivers can accept at the same moment. Only one gets the trip, and it is paid once.
- A visit logged offline must not close an emergency reported after it.

## Accomplishments

The whole path works, from a USSD registration to a closed case, including without a connection
for the health worker. 34 automated tests cover the flows, privacy and failure cases.

## What we learned

[Your interviews, reviews and own lessons.]

## Limits and what's next

Fictional data only. The rules are [not yet clinically validated / reviewed by a ...]. Kiswahili is
[a draft / reviewed by a ...]. Next: clinical validation, a data-protection review, and a pilot with
health promoters that complements eCHIS.

# Demo script

Target: under 3 minutes. Check the video limit in the hackathon rules.

**Before:** open `/simulator` and `/` side by side, choose **Reset demo data**, and sign in as Mary
(`0700000001`, PIN `2468`). Keep a recorded backup.

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | Title | "In Kenya's 2019 census, 355 mothers died for every 100,000 live births. Distance and transport cost can delay care, and many women have only a basic phone." |
| 0:20 | Simulator, new mother: dial, `1`, `1`, `Halima`, `5`, `1`, `1` | "Halima registers with no internet and no smartphone, in Kiswahili. If she says no to consent, nothing is stored." |
| 0:50 | Text `damu inatoka` | "She texts 'I am bleeding'. She is told at once to go to a facility and call 999 or 112." |
| 1:05 | Dashboard: RED alert | "Seconds later her health worker, Mary, sees her at the top of the list, and gets an SMS too." |
| 1:20 | See details, Request transport | "Mary asks for transport." |
| 1:30 | Simulator, Otieno: text `NDIO` and the code | "Verified local drivers get an offer. They never see her name or symptoms. The first to reply gets the trip." |
| 1:50 | See transport | "The driver is paid through M-Pesa." Say "simulated" or "sandbox", whichever is true. |
| 2:05 | Turn off Wi-Fi, reload, add a note, turn it on | "Mary often loses signal. Her list still opens, and her notes sync later." (Use the hosted or `npm start` version.) |
| 2:25 | Mark arrived | "Halima has arrived. The case closes, and every step is on record." |
| 2:35 | Closing | "MamaLink works alongside the ministry's eCHIS. It alerts and connects; it does not diagnose. Next: clinical review and a small pilot." |

## Likely questions

- **How is this different from PROMPTS?** PROMPTS is an SMS service for mothers. MamaLink focuses on the health worker's list and emergency transport.
- **Why not AI for triage?** Fixed rules can be checked by a clinician and never invent an answer.
- **Is it clinically validated?** No. Say who has reviewed it, if anyone.
- **What about false alarms?** It over-alerts on purpose. A false alarm costs a phone call.
- **Privacy?** Consent first, encrypted phone numbers, each CHP sees only their own mothers, and texting ACHA erases the name and number.
- **Who pays for trips?** Not solved yet. The KSh 500 is a placeholder; a county or partner fund is one option to test.

# Kiswahili review sheet

**For:** a fluent Kiswahili speaker, ideally one who knows maternal health
**About:** 30 minutes

MamaLink is a hackathon prototype. Pregnant women in Kenya use it on basic phones to report danger
signs. Please check that each Kiswahili text is correct, polite and clear to someone with little
schooling. A confusing word could delay care, so please be strict.

- Write your correction in the last column, or OK.
- Words in {braces} are filled in by the system. Please keep them.
- USSD screens must stay under about 160 characters.
- Please look hardest at the emergency texts and the names of the danger signs.

## USSD screens

| ID | Kiswahili | English meaning | Correction or OK |
| --- | --- | --- | --- |
| language | Karibu MamaLink / Welcome<br>1 Kiswahili<br>2 English | Karibu MamaLink / Welcome<br>1 Kiswahili<br>2 English | |
| consent | MamaLink itahifadhi taarifa zako za afya ili kukusaidia wewe na mhudumu wako wa afya. Ni hiari.<br>1 Nakubali<br>2 Sikubali<br>0 Rudi | MamaLink will store your health details to help you and your health worker. It is your choice.<br>1 I agree<br>2 I do not agree<br>0 Back | |
| declined | Sawa. Hatujahifadhi taarifa zako. Ukihisi dalili za hatari nenda kituo cha afya. Dharura: 999 au 112. | OK. We have not stored anything. If you feel unwell go to a health facility. Emergency: 999 or 112. | |
| name | Jina lako la kwanza?<br>0 Rudi | What is your first name?<br>0 Back | |
| months | Una mimba ya miezi mingapi? Andika nambari 1 hadi 9<br>0 Rudi | How many months pregnant are you? Enter 1 to 9<br>0 Back | |
| area | Chagua eneo:<br>{areas}<br>0 Rudi | Choose your area:<br>{areas}<br>0 Back | |
| confirm | Kituo chako: {facility}. Mhudumu wako: {chp}.<br>1 Sawa<br>2 Badilisha<br>0 Rudi | Your facility: {facility}. Your health worker: {chp}.<br>1 OK<br>2 Change<br>0 Back | |
| registered | Umesajiliwa. Utapokea SMS ya uthibitisho. | You are registered. You will get a confirmation SMS. | |
| menu | MamaLink:<br>1 Ripoti dalili<br>2 Kliniki yangu<br>3 Lugha<br>4 Msaada | MamaLink:<br>1 Report symptoms<br>2 My clinic<br>3 Language<br>4 Help | |
| signs | Una dalili gani?<br>1 Damu inatoka<br>2 Kifafa/kuzimia<br>3 Kichwa kuuma sana/kuona vibaya<br>4 Mtoto hachezi<br>5 Homa<br>6 Shida kupumua<br>7 Tumbo kuuma sana<br>8 Nyingine<br>0 Rudi | What is wrong?<br>1 Bleeding<br>2 Fits/fainting<br>3 Bad headache/blurred vision<br>4 Baby not moving<br>5 Fever<br>6 Trouble breathing<br>7 Severe belly pain<br>8 Other<br>0 Back | |
| moreSigns | Dalili nyingine:<br>1 Uso au mikono kuvimba<br>2 Kutapika sana<br>3 Kizunguzungu<br>4 Maumivu ya kukojoa<br>5 Hakuna dalili hatari<br>0 Rudi | Other signs:<br>1 Swollen face or hands<br>2 Severe vomiting<br>3 Dizziness<br>4 Painful urination<br>5 No danger sign<br>0 Back | |
| red | DHARURA: Nenda kituo cha afya SASA. Tunamjulisha mhudumu wako. Simu: 999/112.<br>Unahitaji usafiri?<br>1 Ndiyo<br>2 Hapana | EMERGENCY: Go to a health facility NOW. We are alerting your health worker. Call 999/112.<br>Need transport?<br>1 Yes<br>2 No | |
| amber | Tembelea kituo cha afya leo au kesho. Ukijisikia vibaya zaidi nenda mara moja. Dharura: 999 au 112. | Visit a health facility today or tomorrow. If you feel worse go at once. Emergency: 999 or 112. | |
| green | Asante. Endelea na kliniki zako. Dalili ikitokea nenda kituo cha afya. Dharura: 999 au 112. | Thank you. Keep going to clinic. If a sign appears go to a health facility. Emergency: 999 or 112. | |
| transportYes | Tunatafuta dereva. Utapokea SMS. Usisubiri ukiweza kwenda sasa. Dharura: 999 au 112. | We are looking for a driver. You will get an SMS. Do not wait if you can go now. Emergency: 999 or 112. | |
| transportNo | Sawa. Nenda kituo cha afya SASA. Dharura: 999 au 112. | OK. Go to a health facility NOW. Emergency: 999 or 112. | |
| visit | Kliniki yako ijayo: {date}, {facility}. | Your next clinic visit: {date}, {facility}. | |
| noVisit | Hakuna tarehe ya kliniki bado. Muulize mhudumu wako: {chp}. | No clinic date is set yet. Ask your health worker: {chp}. | |
| changeLanguage | Chagua lugha:<br>1 Kiswahili<br>2 English<br>0 Rudi | Choose language:<br>1 Kiswahili<br>2 English<br>0 Back | |
| languageChanged | Sasa utatumia Kiswahili. | You will now use English. | |
| help | Mhudumu wako: {chp}, {phone}. Dharura: 999 au 112. | Your health worker: {chp}, {phone}. Emergency: 999 or 112. | |
| invalid | Si sahihi.  | Not valid.  | |
| error | Samahani, kuna hitilafu. Jaribu tena. Dharura: 999 au 112. / Sorry, please try again. | Sorry, something went wrong. Try again. Emergency: 999 or 112. | |

## SMS messages

| ID | Kiswahili | English meaning | Correction or OK |
| --- | --- | --- | --- |
| registered | Karibu MamaLink, {name}. Kituo chako ni {facility}. Mhudumu wako ni {chp}. Tuma dalili zozote kwa ujumbe huu. Kuacha: tuma ACHA. | Welcome to MamaLink, {name}. Your facility is {facility}. Your health worker is {chp}. Text any symptoms to this number. To stop: text STOP. | |
| red | DHARURA: Dalili ulizotaja ni hatari. Nenda kituo cha afya SASA. Tunamjulisha mhudumu wako. Jibu USAFIRI kupata usafiri. Dharura: 999 au 112. | EMERGENCY: These signs are dangerous. Go to a health facility NOW. We are alerting your health worker. Reply USAFIRI for transport. Emergency: 999 or 112. | |
| amber | Dalili hizi zinahitaji kuonwa na mhudumu wa afya. Tembelea kituo leo au kesho. Ukijisikia vibaya zaidi, nenda mara moja. Dharura: 999 au 112. | These signs need to be checked by a health worker. Visit a facility today or tomorrow. If you feel worse, go immediately. Emergency: 999 or 112. | |
| green | Asante. Endelea na kliniki zako. Dalili ikitokea nenda kituo cha afya. Dharura: 999 au 112. | Thank you. Keep going to clinic. If a sign appears go to a health facility. Emergency: 999 or 112. | |
| unclear | Samahani, hatukuelewa. Tuma dalili kwa maneno mafupi, mfano "damu inatoka". Ukiwa na dalili za hatari nenda kituo cha afya. Dharura: 999 au 112. | Sorry, we didn't understand. Text your symptom in a few words, for example "bleeding". If you are in danger go to a health facility. Emergency: 999 or 112. | |
| invite | MamaLink: Nambari hii haijasajiliwa. Piga {code} kujisajili. / Not registered. Dial {code}. 999/112. | MamaLink: Nambari hii haijasajiliwa. Piga {code} kujisajili. / Not registered. Dial {code}. 999/112. | |
| stopped | Umeondoka MamaLink. Jina na nambari yako vimefutwa. Piga {code} kurudi. Dharura: 999 au 112. | You have left MamaLink. Your name and number were erased. Dial {code} to rejoin. Emergency: 999 or 112. | |
| transportRequested | Tunatafuta dereva. Utapokea SMS. Usisubiri ukiweza kwenda sasa. Dharura: 999 au 112. | We are looking for a driver. You will get an SMS. Do not wait if you can go now. Emergency: 999 or 112. | |
| transportExists | Ombi lako la usafiri tayari linashughulikiwa. Usisubiri ukiweza kwenda sasa. Dharura: 999 au 112. | Your transport request is already being handled. Do not wait if you can go now. Emergency: 999 or 112. | |
| transportNotRed | Usafiri ni kwa dharura tu. Tuma dalili zako kwanza, mfano "damu inatoka". Dharura: 999 au 112. | Transport is for emergencies only. Text your symptom first, for example "bleeding". Emergency: 999 or 112. | |
| driverFound | Dereva wako ni {driver}, {phone}. Anakuja. Dharura: 999 au 112. | Your driver is {driver}, {phone}. They are on the way. Emergency: 999 or 112. | |
| noDriver | Hatujapata dereva. Mpigie mhudumu wako {chp}, {phone}, au nenda kituo cha afya kwa njia yoyote SASA. Dharura: 999 au 112. | We have not found a driver. Call your health worker {chp}, {phone}, or go to a facility any way you can NOW. Emergency: 999 or 112. | |
| paymentFailedMother | Malipo ya usafiri yamechelewa. Dereva asipofika, mpigie {chp}, {phone}. Dharura: 999 au 112. | The transport payment is delayed. If the driver does not come, call {chp}, {phone}. Emergency: 999 or 112. | |
| driverOffer | MamaLink: Safari ya dharura kwa mama {area}. Jibu NDIO {code} kukubali. Malipo: KSh {amount}. | MamaLink: Emergency trip for a mother in {area}. Reply YES {code} to accept. Payment: KSh {amount}. | |
| driverAccepted | MamaLink: Safari ni yako. Eneo: {area}. Peleka: {facility}. Piga {chp}, {phone} kwa maelekezo. | MamaLink: The trip is yours. Pick up: {area}. Take to: {facility}. Call {chp}, {phone} for directions. | |
| driverTaken | MamaLink: Safari hii haipatikani tena. Asante. | MamaLink: This trip is no longer available. Thank you. | |
| driverBadCode | MamaLink: Nambari si sahihi. Jibu NDIO na nambari ya safari. | MamaLink: That code is not valid. Reply YES and the trip code. | |
| chpRed | MAMALINK RED: {name}, {area}, dalili: {signs}. Mpigie sasa. | MAMALINK RED: {name}, {area}, signs: {signs}. Call now. | |
| chpNoDriver | MAMALINK: Hakuna dereva kwa {name}, {area}. Panga usafiri mwingine sasa. | MAMALINK: No driver for {name}, {area}. Arrange other transport now. | |
| chpPaymentFailed | MAMALINK: Malipo ya dereva wa {name} yameshindwa. Hakikisha usafiri sasa. | MAMALINK: Driver payment for {name} failed. Check her transport now. | |

## Danger sign names

| ID | Kiswahili | English meaning | Correction or OK |
| --- | --- | --- | --- |
| bleeding | damu inatoka | bleeding | |
| convulsions | kifafa au kuzimia | fits or fainting | |
| headache | kichwa kuuma sana au kuona vibaya | severe headache or blurred vision | |
| baby | mtoto hachezi | baby not moving | |
| fever | homa | fever | |
| breathing | shida ya kupumua | trouble breathing | |
| abdominal | tumbo kuuma sana | severe belly pain | |
| swelling | uso au mikono kuvimba | swollen face or hands | |
| vomiting | kutapika sana | severe vomiting | |
| dizziness | kizunguzungu | dizziness | |
| urination | maumivu ya kukojoa | painful urination | |

## Words mothers might text

The system looks for these words: damu, kifafa, degedege, kuzimia, kuzirai, kichwa, kuona vibaya/giza,
mtoto hachezi/hasongi/hapigi, homa, joto kali, kupumua, pumzi, tumbo, kuvimba, kutapika, kizunguzungu,
mkojo, kukojoa.

What other words, slang or Sheng would a mother use for these problems?


## Reviewer

Name (or initials): ____________  Date: ____________  May we credit you? Yes / No

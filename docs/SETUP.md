# Setup guide

The app runs fully on one computer with no accounts: `npm install`, `npm run dev`, then open
`/simulator` and `/` side by side. SMS and payments are simulated until you add the keys below.

Set keys in `.env.local` on your computer, or in Vercel under Settings > Environment Variables.
[.env.example](../.env.example) lists them all. Never commit real values. Menu names below may
differ slightly from what you see.

## 1. Firebase (needed for hosting)

1. At console.firebase.google.com create a project, then create a **Firestore database**: Standard,
   default name, location `africa-south1`, **production mode**. The location cannot be changed later.
2. Under Rules, paste [firestore.rules](../firestore.rules) and publish.
3. Project settings > Service accounts > Generate new private key. Keep the file outside this folder.
4. Turn it into one line and use that as `FIREBASE_SERVICE_ACCOUNT`:
   `node -e "console.log(require('fs').readFileSync(process.argv[1]).toString('base64'))" path/to/key.json`

## 2. Vercel

1. Push the code to GitHub, then import the repository at vercel.com.
2. Add `APP_SECRET`, `CALLBACK_SECRET` (a new random value each), `FIREBASE_SERVICE_ACCOUNT` and
   `ENABLE_SIMULATOR=true`. Deploy.
3. Set `APP_URL` to the address you get, then redeploy.
4. Open `/simulator`. The first visit loads the demo data.

To reset the hosted demo: `curl -X POST APP_URL/api/sim -H "Content-Type: application/json" -d "{\"op\":\"reset\",\"key\":\"CALLBACK_SECRET\"}"`

## 3. Africa's Talking sandbox

1. Sign up at africastalking.com, open the **Sandbox** app and create an API key: `AT_API_KEY`.
2. Create a USSD service code. Callback: `APP_URL/api/ussd?key=CALLBACK_SECRET`. Put the code in `USSD_CODE`.
3. Create an SMS short code and put it in `AT_SENDER`. Incoming messages callback:
   `APP_URL/api/sms?key=CALLBACK_SECRET`.
4. Redeploy, open their simulator, and dial the code. Use one simulator phone as the mother
   (`+254700000201`) and one as a driver (`+254700000101`).

## 4. Daraja sandbox (optional)

1. At developer.safaricom.co.ke create an app with **B2C**. Copy the consumer key and secret.
2. From the test credentials page copy the initiator name, short code and generated security credential.
3. Fill in the `DARAJA_` values and redeploy. If it fails, clear `DARAJA_CONSUMER_KEY`: payments
   go back to simulated and the demo still works.

## Good to know

- The SMS and payment code has not yet run against the real sandboxes. Test it before the video.
- The app only contacts sandbox addresses, so it cannot send real SMS or money.
- "No driver after 10 minutes" is checked whenever a CHP dashboard is open. To check with none
  open, have a scheduler call `APP_URL/api/cron?key=CALLBACK_SECRET` every minute.
- The demo PINs are public in this repository. Use fictional data only.

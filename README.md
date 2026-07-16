# Order Packed Cron

Node.js cron server that sends the `order_confirmed_with_cta` WhatsApp template to Orang Utan Organics customers at **8:00 AM** and **8:00 PM IST** every day.

## What it does

1. On schedule, reads `/customers` from Firebase Realtime Database.
2. Filters customers where `orderPackedMsgSent === false`.
3. Sends the WhatsApp template via Meta Cloud API for each.
4. Sets `orderPackedMsgSent: true` after a successful send (prevents duplicates).

## Setup

```bash
cp .env.example .env
# fill in the values in .env
npm install
```

### Test once (without waiting for cron)

```bash
npm run run-once
```

### Start the cron server

```bash
npm start
```

## Environment variables

| Var | Purpose |
| --- | --- |
| `FIREBASE_API_KEY` | Used as `?auth=` on the Realtime DB REST calls |
| `FIREBASE_DATABASE_URL` | e.g. `https://xxx-default-rtdb.firebaseio.com` |
| `FIREBASE_PROJECT_ID` | For reference |
| `META_ACCESS_TOKEN` | Meta system-user access token |
| `META_PHONE_NUMBER_ID` | WhatsApp business phone number id |
| `META_TEMPLATE_NAME` | `order_confirmed_with_cta` |
| `META_TEMPLATE_LANGUAGE` | `en` (or whatever your template is approved in, e.g. `en_US`) |
| `META_HEADER_IMAGE_MEDIA_ID` | Media id for the header image |
| `META_API_VERSION` | Default `v21.0` |
| `SEND_DELAY_MS` | Delay between sends to avoid rate limits (default 800) |

> Firebase DB rules must permit read+write from the REST API using the API key, or you must switch to `firebase-admin` with a service account. If you'd rather use a service account, say the word and I'll swap it in.

## Template mapping

Body variables:

| Placeholder | Field from DB |
| --- | --- |
| `{{1}}` | `greeting` |
| `{{2}}` | `customerName` |
| `{{3}}` | `orderId` |
| `{{4}}` | `productName` |
| `{{5}}` | `quantity` |
| `{{6}}` | `eta` |

Buttons:

- **Button 0 (dynamic URL)** → suffix is the customer's AWB (the DB key, e.g. `2661020001001`)
- **Button 1 (static URL)** → `https://www.instagram.com/p/DVmE2vzDO9G/` — no parameters needed

## Hosting on EC2

### Recommendation: run the cron **inside** the EC2 process (do NOT use cron-job.org)

Reasons:

- **Self-contained.** No public HTTP endpoint needed, no SSL cert, no security group hole. The server only makes outbound calls.
- **No external dependency.** cron-job.org going down = your customers don't get notified.
- **Secrets stay put.** With cron-job.org you'd need to expose a trigger URL and protect it with a shared secret — one more thing to leak.
- **Timezone handling is exact.** `node-cron` runs with `timezone: 'Asia/Kolkata'` — no drift regardless of the EC2 instance clock.

Use cron-job.org only if you also want a manual "trigger now" button from anywhere, or if you plan to run the server on something serverless without an always-on process.

### Deploy steps on EC2 (Amazon Linux 2023 / Ubuntu)

```bash
# 1. Install Node 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs        # or: sudo dnf install -y nodejs

# 2. Clone / scp the project, then:
cd /home/ec2-user/order-packed-cron
npm ci --omit=dev
cp .env.example .env
nano .env                              # fill in secrets

# 3. Keep it alive with PM2
sudo npm i -g pm2
pm2 start src/index.js --name order-packed-cron
pm2 save
pm2 startup                            # follow the printed command
```

Logs: `pm2 logs order-packed-cron`

### One extra safety net (optional)

Add a Linux cron as a backup that runs `node src/runOnce.js` at 08:05 and 20:05 IST — that way if the Node process crashed you still get a send. Skip it if you'd rather keep things simple.

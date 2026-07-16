const { getPendingCustomers, markSent } = require('./firebase');
const { sendOrderPackedMessage } = require('./whatsapp');

const SEND_DELAY_MS = Number(process.env.SEND_DELAY_MS || 800);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const REQUIRED_FIELDS = [
  'phone',
  'greeting',
  'customerName',
  'orderId',
  'productName',
  'quantity',
  'eta',
];

function missingFields(customer) {
  return REQUIRED_FIELDS.filter((f) => !customer[f]);
}

async function run() {
  const startedAt = new Date().toISOString();
  console.log(`[${startedAt}] Job started`);

  let pending;
  try {
    pending = await getPendingCustomers();
  } catch (err) {
    console.error('Failed to fetch customers:', err.message);
    return;
  }

  if (pending.length === 0) {
    console.log('No pending customers.');
    return;
  }

  console.log(`Found ${pending.length} pending customer(s).`);

  let sent = 0;
  let failed = 0;

  for (const customer of pending) {
    const missing = missingFields(customer);
    if (missing.length) {
      console.warn(
        `Skipping ${customer.awb} — missing fields: ${missing.join(', ')}`,
      );
      failed++;
      continue;
    }

    try {
      const res = await sendOrderPackedMessage(customer);
      const messageId = res?.messages?.[0]?.id;
      console.log(`Sent to ${customer.awb} (${customer.phone}) — ${messageId}`);

      await markSent(customer.awb);
      sent++;
    } catch (err) {
      const detail = err.response?.data
        ? JSON.stringify(err.response.data)
        : err.message;
      console.error(`Failed for ${customer.awb}: ${detail}`);
      failed++;
    }

    if (SEND_DELAY_MS > 0) await sleep(SEND_DELAY_MS);
  }

  console.log(
    `[${new Date().toISOString()}] Job finished — sent: ${sent}, failed: ${failed}`,
  );
}

module.exports = { run };

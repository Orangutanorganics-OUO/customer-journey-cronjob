const axios = require('axios');
const { getAllCustomers, deleteCustomer } = require('./firebase');

const DELHIVERY_API_URL = 'https://track.delhivery.com/api/v1/packages/json/';
const BATCH_SIZE = 10;

async function checkBatch(awbs) {
  const token = process.env.DELHIVERY_TOKEN;
  const { data } = await axios.get(DELHIVERY_API_URL, {
    params: { waybill: awbs.join(','), token },
    headers: { Accept: 'application/json' },
    timeout: 15000,
  });

  const results = {};
  for (const entry of data?.ShipmentData || []) {
    const s = entry?.Shipment;
    if (s?.AWB) results[s.AWB] = s.Status?.Status || null;
  }
  return results;
}

async function run() {
  const startedAt = new Date().toISOString();
  console.log(`[${startedAt}] Delivery check job started`);

  if (!process.env.DELHIVERY_TOKEN) {
    console.error('DELHIVERY_TOKEN is not set — skipping delivery check');
    return;
  }

  let customers;
  try {
    customers = await getAllCustomers();
  } catch (err) {
    console.error('Failed to fetch customers:', err.message);
    return;
  }

  if (customers.length === 0) {
    console.log('No customers to check.');
    return;
  }

  console.log(`Checking delivery status for ${customers.length} AWB(s).`);

  let deleted = 0;
  let failed = 0;

  // Process in batches — Delhivery supports comma-separated AWBs
  for (let i = 0; i < customers.length; i += BATCH_SIZE) {
    const batch = customers.slice(i, i + BATCH_SIZE);
    const awbs = batch.map((c) => c.awb);

    let statusMap;
    try {
      statusMap = await checkBatch(awbs);
    } catch (err) {
      const detail = err.response?.data
        ? JSON.stringify(err.response.data)
        : err.message;
      console.error(`Delhivery API error for batch [${awbs.join(',')}]: ${detail}`);
      failed += batch.length;
      continue;
    }

    for (const awb of awbs) {
      const status = statusMap[awb];
      if (status === 'Delivered') {
        try {
          await deleteCustomer(awb);
          console.log(`Deleted ${awb} — Delivered`);
          deleted++;
        } catch (err) {
          console.error(`Failed to delete ${awb}: ${err.message}`);
          failed++;
        }
      } else {
        console.log(`${awb} — ${status || 'unknown'}`);
      }
    }
  }

  console.log(
    `[${new Date().toISOString()}] Delivery check done — deleted: ${deleted}, failed: ${failed}`,
  );
}

module.exports = { run };

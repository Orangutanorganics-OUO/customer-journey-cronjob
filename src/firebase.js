const axios = require('axios');

const DB_URL = process.env.FIREBASE_DATABASE_URL;
const API_KEY = process.env.FIREBASE_API_KEY;

if (!DB_URL) {
  throw new Error('FIREBASE_DATABASE_URL is not set');
}

function buildUrl(path) {
  const base = DB_URL.replace(/\/$/, '');
  const suffix = API_KEY ? `?auth=${API_KEY}` : '';
  return `${base}/${path}.json${suffix}`;
}

async function getPendingCustomers() {
  const url = buildUrl('customers');
  const { data } = await axios.get(url);
  if (!data) return [];

  return Object.entries(data)
    .filter(([, c]) => c && c.orderPackedMsgSent === false)
    .map(([awb, customer]) => ({ awb, ...customer }));
}

async function markSent(awb) {
  const url = buildUrl(`customers/${awb}`);
  await axios.patch(url, { orderPackedMsgSent: true });
}

async function getAllCustomers() {
  const url = buildUrl('customers');
  const { data } = await axios.get(url);
  if (!data) return [];
  return Object.entries(data).map(([awb, customer]) => ({ awb, ...customer }));
}

async function deleteCustomer(awb) {
  const url = buildUrl(`customers/${awb}`);
  await axios.delete(url);
}

module.exports = { getPendingCustomers, markSent, getAllCustomers, deleteCustomer };

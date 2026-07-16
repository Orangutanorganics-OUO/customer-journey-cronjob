const axios = require('axios');

const {
  META_ACCESS_TOKEN,
  META_PHONE_NUMBER_ID,
  META_TEMPLATE_NAME,
  META_TEMPLATE_LANGUAGE,
  META_HEADER_IMAGE_MEDIA_ID,
  META_API_VERSION,
} = process.env;

const API_VERSION = META_API_VERSION || 'v21.0';
const LANGUAGE = META_TEMPLATE_LANGUAGE || 'en';

function buildPayload(customer) {
  return {
    messaging_product: 'whatsapp',
    to: customer.phone,
    type: 'template',
    template: {
      name: META_TEMPLATE_NAME,
      language: { code: LANGUAGE },
      components: [
        {
          type: 'header',
          parameters: [
            { type: 'image', image: { id: META_HEADER_IMAGE_MEDIA_ID } },
          ],
        },
        {
          type: 'body',
          parameters: [
            { type: 'text', text: String(customer.greeting) },
            { type: 'text', text: String(customer.customerName) },
            { type: 'text', text: String(customer.orderId) },
            { type: 'text', text: String(customer.productName) },
            { type: 'text', text: String(customer.quantity) },
            { type: 'text', text: String(customer.eta) },
          ],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: String(customer.awb) }],
        },
      ],
    },
  };
}

async function sendOrderPackedMessage(customer) {
  const url = `https://graph.facebook.com/${API_VERSION}/${META_PHONE_NUMBER_ID}/messages`;
  const payload = buildPayload(customer);

  const { data } = await axios.post(url, payload, {
    headers: {
      Authorization: `Bearer ${META_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });

  return data;
}

module.exports = { sendOrderPackedMessage };

const crypto = require('crypto');
const https = require('https');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_SYWdhdhp8T3sJn';
const keySecret = process.env.RAZORPAY_KEY_SECRET || 'NgcsEYi9945RzxUsKOgZiJQC';

function requestRazorpay(method, path, body) {
  const payload = body ? JSON.stringify(body) : null;
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const options = {
    hostname: 'api.razorpay.com',
    port: 443,
    path,
    method,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        const parsed = data ? JSON.parse(data) : {};
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(parsed);
          return;
        }
        reject(new Error(parsed.error?.description || parsed.message || 'Razorpay request failed.'));
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function createOrder({ amountInPaise, currency = 'INR', receipt, notes }) {
  return requestRazorpay('POST', '/v1/orders', {
    amount: amountInPaise,
    currency,
    receipt,
    notes
  });
}

function fetchPayment(paymentId) {
  return requestRazorpay('GET', `/v1/payments/${paymentId}`);
}

function verifySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return expectedSignature === razorpaySignature;
}

module.exports = {
  keyId,
  createOrder,
  fetchPayment,
  verifySignature
};

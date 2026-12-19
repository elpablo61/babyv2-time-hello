// x402 paid endpoint: 0.001 USDC (1000 atomic units) on Base mainnet.
// No payment header -> HTTP 402 with PAYMENT-REQUIRED (x402 v2).
// Payment header -> facilitator verify + settle, only then HTTP 200.
const PAY_TO = process.env.X402_PAY_TO || '0x45673f46bf151C08E9c5DD20828C310a01A06ea8';
const AMOUNT = process.env.X402_AMOUNT || '1000';
const ASSET = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const FACILITATOR = process.env.X402_FACILITATOR_URL || 'https://facilitator.payai.network';
function b64(obj) { return Buffer.from(JSON.stringify(obj)).toString('base64'); }
function resourceUrl(req) { return 'https://' + (req.headers['x-forwarded-host'] || req.headers.host) + '/api/time'; }
function requirements(req, version) {
  const base = { scheme: 'exact', asset: ASSET, payTo: PAY_TO, maxTimeoutSeconds: 60, extra: { name: 'USD Coin', version: '2' } };
  if (version === 1) return Object.assign({}, base, { network: 'base', maxAmountRequired: AMOUNT, resource: resourceUrl(req), description: 'babyv2-time-hello paid time endpoint', mimeType: 'application/json' });
  return Object.assign({}, base, { network: 'eip155:8453', amount: AMOUNT });
}
function paymentRequired(req, error) {
  return { x402Version: 2, error: error || 'Payment required', resource: { url: resourceUrl(req), description: 'babyv2-time-hello paid time endpoint', mimeType: 'application/json' }, accepts: [requirements(req, 2)] };
}
function send402(req, res, error) {
  const body = paymentRequired(req, error);
  res.setHeader('PAYMENT-REQUIRED', b64(body));
  return res.status(402).json(body);
}
async function facilitator(path, version, payload, reqs) {
  const r = await fetch(FACILITATOR + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ x402Version: version, paymentPayload: payload, paymentRequirements: reqs }) });
  return r.json();
}
module.exports = async (req, res) => {
  const header = req.headers['payment-signature'] || req.headers['x-payment'];
  if (!header) return send402(req, res);
  let payload;
  try { payload = JSON.parse(Buffer.from(header, 'base64').toString('utf8')); } catch (e) { return send402(req, res, 'Invalid payment header'); }
  const version = payload.x402Version === 1 ? 1 : 2;
  const reqs = requirements(req, version);
  try {
    const verify = await facilitator('/verify', version, payload, reqs);
    if (!verify.isValid) return send402(req, res, verify.invalidReason || 'Payment verification failed');
    const settle = await facilitator('/settle', version, payload, reqs);
    if (!settle.success) return send402(req, res, settle.errorReason || 'Payment settlement failed');
    res.setHeader('PAYMENT-RESPONSE', b64(settle));
    res.setHeader('X-PAYMENT-RESPONSE', b64(settle));
    return res.status(200).json({ message: 'Hello!', project: 'babyv2-time-hello', paid: true, time: new Date().toISOString() });
  } catch (e) { return send402(req, res, 'Payment facilitator unavailable'); }
};

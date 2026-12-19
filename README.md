# babyv2-time-hello

Hello page with an x402 paid time endpoint, deployed on Vercel Hobby.

## Paid endpoint

`GET https://babyv2-time-hello.vercel.app/api/time`

- Without payment: HTTP `402` with a `PAYMENT-REQUIRED` header (x402 v2) and JSON body.
- Price: `1000` atomic units = 0.001 USDC on Base mainnet (`eip155:8453`).
- Asset: USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- Pay to: `0x45673f46bf151C08E9c5DD20828C310a01A06ea8`
- With a valid `PAYMENT-SIGNATURE` (or legacy `X-PAYMENT`) header, the server verifies and settles via the facilitator, then returns `200` with `{ message, project, paid, time }` and a `PAYMENT-RESPONSE` header.

Optional env overrides: `X402_PAY_TO`, `X402_AMOUNT`, `X402_FACILITATOR_URL`.

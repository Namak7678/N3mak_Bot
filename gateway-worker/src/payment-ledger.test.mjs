const test = require("node:test");
const assert = require("node:assert/strict");
const {
  normalizeAmount, amountToMinorUnits, minorUnitsToAmount,
  summarizePaymentRows, normalizeWhopPayment, recordWhopPayment,
} = require("./payment-ledger.mjs");

test("normalizes exact decimal amounts without floating point conversion", () => {
  assert.equal(normalizeAmount("50", 2), "50.00");
  assert.equal(normalizeAmount("0.09", 2), "0.09");
  assert.equal(normalizeAmount("1.234", 2), null);
  assert.equal(minorUnitsToAmount(amountToMinorUnits("999999999999.99", 2), 2), "999999999999.99");
});

test("records only settled successful Whop payments and reads current variant id", () => {
  const result = normalizeWhopPayment({
    id: "pay_123", status: "paid", substatus: "succeeded",
    membership_id: "mem_123", variant_id: "plan_abc", currency: "usd",
    amount_charged: { amount: "50.00", currency: "usd", decimals: 2 },
    amount_after_fees: { amount: "47.50", currency: "usd", decimals: 2 },
  });
  assert.deepEqual(result, {
    ok: true, paymentId: "pay_123", membershipId: "mem_123", planId: "plan_abc",
    currency: "USD", decimals: 2, grossAmount: "50.00", netAmount: "47.50", paidAt: null,
  });
  assert.deepEqual(normalizeWhopPayment({
    id: "pay_bad", status: "open", substatus: "pending",
    amount_charged: { amount: "50.00", currency: "usd", decimals: 2 },
  }), { ok: false, error: "PAYMENT_NOT_SETTLED" });
});

test("rejects zero, malformed and cross-currency payment amounts", () => {
  const base = { id: "pay_1", status: "paid", substatus: "succeeded", currency: "usd",
    amount_charged: { amount: "0.00", currency: "usd", decimals: 2 } };
  assert.equal(normalizeWhopPayment(base).error, "PAYMENT_AMOUNT_NOT_POSITIVE");
  assert.equal(normalizeWhopPayment({ ...base, amount_charged: { amount: "NaN", currency: "usd", decimals: 2 } }).error, "PAYMENT_AMOUNT_OR_ID_INVALID");
  assert.equal(normalizeWhopPayment({ ...base, amount_charged: { amount: "10.00", currency: "usd", decimals: 2 }, amount_after_fees: { amount: "9.00", currency: "eur", decimals: 2 } }).error, "PAYMENT_CURRENCY_MISMATCH");
});

test("aggregates each currency exactly and keeps gross separate from net", () => {
  const summary = summarizePaymentRows([
    { currency: "USD", decimals: 2, gross_amount: "50.10", net_amount: "47.50" },
    { currency: "USD", decimals: 2, gross_amount: "0.20", net_amount: "0.19" },
    { currency: "EUR", decimals: 2, gross_amount: "12.00", net_amount: null },
  ]);
  assert.deepEqual(summary, [
    { currency: "EUR", decimals: 2, transactions: 1, gross_total: "12.00", net_total: null, net_amounts_available: 0 },
    { currency: "USD", decimals: 2, transactions: 2, gross_total: "50.30", net_total: "47.69", net_amounts_available: 2 },
  ]);
});

test("uses payment ID idempotency and inserts exact amount values once", async () => {
  const inserts = [];
  const env = { DB: { prepare(sql) {
    return { bind(...args) { return { async run() { inserts.push({ sql, args }); return { meta: { changes: inserts.length === 1 ? 1 : 0 } }; } }; } };
  } } };
  const payment = { id: "pay_123", status: "paid", substatus: "succeeded", membership_id: "mem_123",
    variant_id: "plan_abc", amount_charged: { amount: "50.00", currency: "usd", decimals: 2 },
    amount_after_fees: { amount: "47.50", currency: "usd", decimals: 2 } };
  const first = await recordWhopPayment(env, payment, "msg_1");
  const second = await recordWhopPayment(env, payment, "msg_2");
  assert.equal(first.inserted, true);
  assert.equal(second.inserted, false);
  assert.equal(inserts.length, 2);
  assert.equal(inserts[0].args[0], "pay_123");
  assert.equal(inserts[0].args[6], "50.00");
  assert.equal(inserts[0].args[7], "47.50");
});

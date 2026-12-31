function normalizeAmount(value, decimals) {
  const text = String(value ?? "").trim();
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  if (fraction.length > decimals) return null;
  return decimals === 0 ? whole : whole + "." + fraction.padEnd(decimals, "0");
}

function amountToMinorUnits(value, decimals) {
  const normalized = normalizeAmount(value, decimals);
  if (normalized === null) throw new Error("Invalid monetary amount");
  const [whole, fraction = ""] = normalized.split(".");
  return BigInt(whole) * (10n ** BigInt(decimals)) + BigInt(fraction || "0");
}

function minorUnitsToAmount(value, decimals) {
  const amount = BigInt(value);
  const scale = 10n ** BigInt(decimals);
  const whole = amount / scale;
  if (decimals === 0) return whole.toString();
  return whole.toString() + "." + (amount % scale).toString().padStart(decimals, "0");
}

function summarizePaymentRows(rows) {
  const groups = new Map();
  for (const row of rows || []) {
    const currency = String(row.currency || "").toUpperCase();
    const decimals = Number(row.decimals);
    if (!currency || !Number.isInteger(decimals) || decimals < 0 || decimals > 8) continue;
    const key = currency + ":" + decimals;
    if (!groups.has(key)) groups.set(key, { currency, decimals, transactions: 0, grossMinor: 0n, netMinor: 0n, netCount: 0 });
    const group = groups.get(key);
    group.transactions += 1;
    group.grossMinor += amountToMinorUnits(row.gross_amount, decimals);
    if (row.net_amount !== null && row.net_amount !== undefined && row.net_amount !== "") {
      group.netMinor += amountToMinorUnits(row.net_amount, decimals);
      group.netCount += 1;
    }
  }
  return [...groups.values()].map((group) => ({
    currency: group.currency,
    decimals: group.decimals,
    transactions: group.transactions,
    gross_total: minorUnitsToAmount(group.grossMinor, group.decimals),
    net_total: group.netCount === group.transactions ? minorUnitsToAmount(group.netMinor, group.decimals) : null,
    net_amounts_available: group.netCount,
  })).sort((a, b) => a.currency.localeCompare(b.currency));
}

function normalizeWhopPayment(data) {
  if (!data || data.status !== "paid" || data.substatus !== "succeeded") {
    return { ok: false, error: "PAYMENT_NOT_SETTLED" };
  }
  const paymentId = typeof data.id === "string" ? data.id.trim() : "";
  const amount = data.amount_charged || data.total;
  const decimals = Number(amount && amount.decimals !== undefined ? amount.decimals : 2);
  const currency = String((amount && amount.currency) || data.currency || "").trim().toUpperCase();
  const grossAmount = normalizeAmount(amount && amount.amount, decimals);
  if (!paymentId || !currency || !Number.isInteger(decimals) || decimals < 0 || decimals > 8 || grossAmount === null) {
    return { ok: false, error: "PAYMENT_AMOUNT_OR_ID_INVALID" };
  }
  if (amountToMinorUnits(grossAmount, decimals) <= 0n) return { ok: false, error: "PAYMENT_AMOUNT_NOT_POSITIVE" };

  const netObject = data.amount_after_fees;
  let netAmount = null;
  if (netObject && netObject.amount !== null && netObject.amount !== undefined) {
    if (String(netObject.currency || currency).toUpperCase() !== currency) {
      return { ok: false, error: "PAYMENT_CURRENCY_MISMATCH" };
    }
    netAmount = normalizeAmount(netObject.amount, Number(netObject.decimals ?? decimals));
    if (netAmount === null || Number(netObject.decimals ?? decimals) !== decimals) {
      return { ok: false, error: "PAYMENT_NET_AMOUNT_INVALID" };
    }
  }

  return {
    ok: true,
    paymentId,
    membershipId: data.membership_id ? String(data.membership_id) : null,
    planId: String(data.variant_id || data.plan_id || (data.plan && data.plan.id) || (typeof data.plan === "string" ? data.plan : "")),
    currency,
    decimals,
    grossAmount,
    netAmount,
    paidAt: data.paid_at || data.created_at || null,
  };
}

async function recordWhopPayment(env, data, webhookId) {
  const payment = normalizeWhopPayment(data);
  if (!payment.ok) return payment;
  if (!env || !env.DB || typeof env.DB.prepare !== "function" || !webhookId) {
    return { ok: false, error: "PAYMENT_LEDGER_UNAVAILABLE" };
  }
  const result = await env.DB.prepare(
    "INSERT OR IGNORE INTO payment_ledger (payment_id, webhook_id, membership_id, plan_id, currency, decimals, gross_amount, net_amount, status, paid_at, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)"
  ).bind(
    payment.paymentId,
    String(webhookId),
    payment.membershipId,
    payment.planId,
    payment.currency,
    payment.decimals,
    payment.grossAmount,
    payment.netAmount,
    "succeeded",
    payment.paidAt,
    new Date().toISOString(),
  ).run();
  const changes = Number(result && result.meta && result.meta.changes || 0);
  return { ok: true, inserted: changes > 0, paymentId: payment.paymentId, currency: payment.currency, grossAmount: payment.grossAmount, netAmount: payment.netAmount };
}

async function getWhopPaymentSummary(env) {
  const result = await env.DB.prepare(
    "SELECT currency, decimals, gross_amount, net_amount FROM payment_ledger WHERE status = 'succeeded' ORDER BY created_at"
  ).all();
  return summarizePaymentRows(result && result.results || []);
}

export {
  normalizeAmount,
  amountToMinorUnits,
  minorUnitsToAmount,
  summarizePaymentRows,
  normalizeWhopPayment,
  recordWhopPayment,
  getWhopPaymentSummary,
};

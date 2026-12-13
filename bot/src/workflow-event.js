const crypto = require('node:crypto');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createSignature(secret, body) {
  if (!secret) return undefined;
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

async function dispatchWorkflowEvent({
  url,
  secret,
  event,
  idempotencyKey,
  timeoutMs = 3000,
  maxRetries = 2,
}) {
  if (!url) return { skipped: true, reason: 'N8N_WEBHOOK_URL_NOT_CONFIGURED' };
  if (!idempotencyKey) throw new Error('idempotencyKey is required');

  const body = JSON.stringify(event);
  const signature = createSignature(secret, body);
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = {
        'content-type': 'application/json',
        'idempotency-key': idempotencyKey,
      };
      if (signature) headers['x-n8n-signature'] = `sha256=${signature}`;

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body,
        signal: controller.signal,
      });

      if (response.ok) {
        const text = await response.text();
        let payload = null;
        if (text) {
          try {
            payload = JSON.parse(text);
          } catch {
            payload = { raw: text };
          }
        }
        return { delivered: true, payload };
      }

      const error = new Error(`n8n returned HTTP ${response.status}`);
      error.status = response.status;
      error.retryable = response.status === 408 || response.status === 429 || response.status >= 500;
      if (!error.retryable || attempt === maxRetries) throw error;
      lastError = error;
    } catch (error) {
      const timeoutOrNetwork =
        error?.name === 'AbortError' ||
        error?.code === 'ECONNRESET' ||
        error?.code === 'ETIMEDOUT';
      if (!(error?.retryable || timeoutOrNetwork) || attempt === maxRetries) throw error;
      lastError = error;
    } finally {
      clearTimeout(timer);
    }

    await sleep(250 * (2 ** attempt));
  }

  throw lastError || new Error('n8n workflow request failed');
}

module.exports = { dispatchWorkflowEvent, createSignature };

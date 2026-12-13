const { context, propagation } = require('@opentelemetry/api');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizedBaseUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

async function postJsonWithRetry({
  baseUrl,
  path,
  secret,
  payload,
  idempotencyKey,
  timeoutMs = 3000,
  maxRetries = 2,
}) {
  const base = normalizedBaseUrl(baseUrl);
  if (!base) throw new Error('BACKEND_API_URL is not configured');
  if (!secret) throw new Error('N3MAK_INTERNAL_SERVICE_SECRET is not configured');
  if (!idempotencyKey) throw new Error('idempotencyKey is required');

  const normalizedPath = String(path || '').startsWith('/') ? path : `/${path}`;
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const traceHeaders = {};
      propagation.inject(context.active(), traceHeaders, {
        set(carrier, key, value) {
          if (key === 'traceparent' || key === 'tracestate') carrier[key] = value;
        },
      });
      const response = await fetch(`${base}${normalizedPath}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-n3mak-service-key': secret,
          'idempotency-key': idempotencyKey,
          ...traceHeaders,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const text = await response.text();
      let body = null;
      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          body = { raw: text };
        }
      }

      if (!response.ok) {
        const error = new Error(body?.message || `API returned HTTP ${response.status}`);
        error.status = response.status;
        error.retryable = response.status === 408 || response.status === 429 || response.status >= 500;
        if (!error.retryable || attempt === maxRetries) throw error;
        lastError = error;
      } else {
        return body;
      }
    } catch (error) {
      const timeoutOrNetwork =
        error?.name === 'AbortError' ||
        error?.code === 'ECONNRESET' ||
        error?.code === 'ETIMEDOUT';
      const retryable = error?.retryable || timeoutOrNetwork;
      if (!retryable || attempt === maxRetries) throw error;
      lastError = error;
    } finally {
      clearTimeout(timer);
    }

    await sleep(250 * (2 ** attempt));
  }

  throw lastError || new Error('API request failed');
}

module.exports = { postJsonWithRetry };

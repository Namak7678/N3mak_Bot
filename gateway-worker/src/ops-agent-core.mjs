const DEFAULT_TIMEOUT_MS = 10_000;

export async function checkHealthTarget(target, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(target.url, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    let payload = null;
    try {
      payload = await response.json();
    } catch (_) {
      // A successful HTTP status without a valid JSON health payload is not healthy.
    }
    const healthy = response.ok && payload && (payload.ok === true || ["ok", "ready", "healthy"].includes(payload.status));
    return {
      name: target.name,
      status: healthy ? 'healthy' : 'unhealthy',
      http_status: response.status,
      ...(healthy ? {} : { error: response.ok ? 'invalid_health_payload' : 'http_error' }),
    };
  } catch (_) {
    return { name: target.name, status: 'unhealthy', http_status: null, error: 'network_error' };
  }
}

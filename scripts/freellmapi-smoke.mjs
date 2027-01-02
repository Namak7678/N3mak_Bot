const base = (process.env.FREELLMAPI_BASE_URL || 'http://127.0.0.1:3001/v1').replace(/\/$/, '');
const key = process.env.FREELLMAPI_API_KEY;
if (!key) {
  console.error('FAIL: FREELLMAPI_API_KEY is not set.');
  process.exit(2);
}
const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}: ${body?.error?.message || body?.error || 'request failed'}`);
  return { response, body };
}

try {
  const models = await request('/models');
  const count = Array.isArray(models.body.data) ? models.body.data.length : 0;
  console.log(`PASS /models HTTP 200; visible model entries: ${count}`);

  const chat = await request('/chat/completions', {
    method: 'POST',
    body: JSON.stringify({
      model: 'auto',
      messages: [{ role: 'user', content: 'Reply with exactly: N3mak FreeLLMAPI pilot OK' }],
      max_tokens: 40,
      temperature: 0
    })
  });
  const answer = chat.body?.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('Chat endpoint returned an empty answer.');
  console.log('PASS /chat/completions HTTP 200; non-empty answer received.');
  console.log(`Routed via: ${chat.response.headers.get('x-routed-via') || 'not reported by upstream'}`);
  console.log(`Answer: ${answer.trim().slice(0, 200)}`);
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
}

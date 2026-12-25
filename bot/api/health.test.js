'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

process.env.TELEGRAM_BOT_TOKEN = '123456:health-test-token';
const { createHealthHandler } = require('./health');

function responseRecorder() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('public health response never exposes the Telegram webhook URL or error text', async () => {
  const webhookUrl = 'https://bot.example.invalid/webhook/sensitive-path-token';
  const errorText = 'Webhook request failed for sensitive-path-token';
  const handler = createHealthHandler({
    bot: {
      telegram: {
        getWebhookInfo: async () => ({
          url: webhookUrl,
          pending_update_count: 2,
          last_error_message: errorText,
        }),
      },
    },
    botToken: '123456:health-test-token',
  });
  const response = responseRecorder();

  await handler({}, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.webhook.configured, true);
  assert.equal(response.body.webhook.lastErrorPresent, true);
  assert.equal(response.body.webhook.pending, 2);
  assert.equal(JSON.stringify(response.body).includes(webhookUrl), false);
  assert.equal(JSON.stringify(response.body).includes(errorText), false);
  assert.equal(JSON.stringify(response.body).includes('sensitive-path-token'), false);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

process.env.TELEGRAM_BOT_TOKEN = '123456:setup-url-test-token';
const { publicBaseUrl } = require('./setup-webhook');

test('configured public URL takes precedence over Vercel generated hostname', () => {
  assert.equal(
    publicBaseUrl({
      PUBLIC_URL: 'https://bot.n3mak.nastu.net',
      VERCEL_PROJECT_PRODUCTION_URL: 'n3mak-bot-sl69.vercel.app',
    }),
    'https://bot.n3mak.nastu.net',
  );
});

test('Vercel hostname remains a fallback when no public URL is configured', () => {
  assert.equal(
    publicBaseUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'n3mak-bot-sl69.vercel.app' }),
    'https://n3mak-bot-sl69.vercel.app',
  );
});

test('rejects non-HTTPS configured public URLs', () => {
  assert.equal(publicBaseUrl({ PUBLIC_URL: 'http://bot.n3mak.nastu.net' }), null);
});

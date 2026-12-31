'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const starsPayments = require('./starsPayments');

test('parsePayload accepts a valid wallet deposit payload', () => {
  assert.deepEqual(starsPayments.parsePayload('n3mak:wallet:123456789:25'), {
    telegramId: 123456789,
    usd: 25,
  });
});

test('parsePayload rejects malformed, unsafe, and unsupported payloads', () => {
  assert.equal(starsPayments.parsePayload('n3mak:wallet:abc:25'), null);
  assert.equal(starsPayments.parsePayload('n3mak:wallet:123:999'), null);
  assert.equal(starsPayments.parsePayload('n3mak:wallet:9007199254740992:25'), null);
  assert.equal(starsPayments.parsePayload(''), null);
});

test('validatePayment checks Telegram identity and exact Stars amount', () => {
  assert.deepEqual(starsPayments.validatePayment('n3mak:wallet:123:25', 123, 100), {
    telegramId: 123,
    usd: 25,
    stars: 100,
  });
  assert.equal(starsPayments.validatePayment('n3mak:wallet:123:25', 456, 100), null);
  assert.equal(starsPayments.validatePayment('n3mak:wallet:123:25', 123, 250), null);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { postOnce, getDailyPostSlot } = require('./scheduler');

test('daily Vercel cron rotation is deterministic across separate invocations', () => {
  assert.equal(getDailyPostSlot(new Date('1970-01-01T00:00:00Z')), 0);
  assert.equal(getDailyPostSlot(new Date('1970-01-02T00:00:00Z')), 1);
  assert.equal(getDailyPostSlot(new Date('1970-01-03T00:00:00Z')), 2);
  assert.equal(getDailyPostSlot(new Date('1970-01-04T00:00:00Z')), 0);
});

test('postOnce publishes Cyber Pulse on the daily cyber slot without external network access', async () => {
  const sent = [];
  const persisted = [];
  const bot = {
    telegram: {
      sendMessage: async (...args) => { sent.push(args); return { message_id: 42 }; },
    },
  };
  const items = [{
    id: 'CVE-2026-136716',
    vendor: 'Drupal',
    product: 'Core',
    title: 'Improper check',
    dateAdded: '2026-11-27',
    dueDate: '2026-11-30',
    exploitation: 'confirmed',
    ransomwareUse: 'unknown',
    description: 'Public description',
    sourceUrl: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  }];

  const result = await postOnce(bot, {
    channelId: '@n3makradar24',
    now: new Date('1970-01-03T12:00:00Z'),
    snapshot: null,
    fetchKevEntries: async () => items,
    saveItems: async (records) => { persisted.push(...records); return { saved: records.length }; },
  });

  assert.deepEqual(result, { posted: true, type: 'cyber', slot: 2 });
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], '@n3makradar24');
  assert.match(sent[0][1], /CVE-2026-136716/);
  assert.match(sent[0][1], /Unknown.*does NOT mean ransomware use is confirmed/);
  assert.equal(persisted.length, 1);
  assert.equal(sent[0][2].reply_markup.inline_keyboard.length, 3);
});

test('postOnce defaults to the existing public Radar24 channel when no channel ID is configured', async () => {
  const previous = process.env.TELEGRAM_CHANNEL_ID;
  delete process.env.TELEGRAM_CHANNEL_ID;
  const sent = [];
  const bot = { telegram: { sendMessage: async (...args) => { sent.push(args); } } };
  try {
    const result = await postOnce(bot, { snapshot: null, slot: 0 });
    assert.equal(result.posted, true);
    assert.equal(sent[0][0], '@n3makradar24');
  } finally {
    if (previous === undefined) delete process.env.TELEGRAM_CHANNEL_ID;
    else process.env.TELEGRAM_CHANNEL_ID = previous;
  }
});

const assert = require('node:assert/strict');
const { test, beforeEach, afterEach } = require('node:test');
const { isAuthorized, metricsSummary } = require('./management-agents');

const originalAdminIds = process.env.ADMIN_TELEGRAM_IDS;

beforeEach(() => {
  process.env.ADMIN_TELEGRAM_IDS = '123,456';
});

afterEach(() => {
  if (originalAdminIds === undefined) delete process.env.ADMIN_TELEGRAM_IDS;
  else process.env.ADMIN_TELEGRAM_IDS = originalAdminIds;
});

test('management commands are restricted to configured admin Telegram IDs', () => {
  assert.equal(isAuthorized({ from: { id: 123 } }), true);
  assert.equal(isAuthorized({ from: { id: 999 } }), false);
});

test('management metrics produce operator-safe counts only', () => {
  const summary = metricsSummary({
    users: 12,
    tasks: { open: 3, blocked: 1 },
    realtorLeads: { new: 4, done: 2 },
    cyberLeads: { new: 1 },
  });

  assert.match(summary, /users: 12/);
  assert.match(summary, /active tasks: 4/);
  assert.match(summary, /realtor leads: 6/);
  assert.match(summary, /new leads: 5/);
});

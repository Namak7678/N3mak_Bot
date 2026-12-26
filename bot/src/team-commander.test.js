const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyAgentRole, resolveAgent, isAuthorized } = require('./team-commander');

test('routes Arabic and English task descriptions to specialist agents', () => {
  assert.equal(classifyAgentRole('إصلاح خطأ في الكود'), 'dev');
  assert.equal(classifyAgentRole('find customers and sales leads'), 'business');
  assert.equal(classifyAgentRole('إعداد فيديو وحملة تسويق'), 'marketing');
  assert.equal(classifyAgentRole('ابحث وحلل فرصة جديدة'), 'research');
  assert.equal(classifyAgentRole('فحص أمان النظام'), 'qa');
  assert.equal(classifyAgentRole('مراجعة المدفوعات'), 'finance');
  assert.equal(classifyAgentRole('مراقبة الخدمات والتشغيل'), 'operations');
});

test('supports explicit agent aliases', () => {
  assert.equal(resolveAgent('مطور').role, 'dev');
  assert.equal(resolveAgent('sales').role, 'business');
  assert.equal(resolveAgent('qa').role, 'qa');
  assert.equal(resolveAgent('unknown'), null);
});

test('authorizes the configured owner when ADMIN_TELEGRAM_IDS is absent', () => {
  const previousAdmins = process.env.ADMIN_TELEGRAM_IDS;
  const previousOwner = process.env.OWNER_TELEGRAM_ID;
  try {
    delete process.env.ADMIN_TELEGRAM_IDS;
    process.env.OWNER_TELEGRAM_ID = '123456789';
    assert.equal(isAuthorized({ from: { id: 123456789 } }), true);
    assert.equal(isAuthorized({ from: { id: 987654321 } }), false);
  } finally {
    if (previousAdmins === undefined) delete process.env.ADMIN_TELEGRAM_IDS;
    else process.env.ADMIN_TELEGRAM_IDS = previousAdmins;
    if (previousOwner === undefined) delete process.env.OWNER_TELEGRAM_ID;
    else process.env.OWNER_TELEGRAM_ID = previousOwner;
  }
});


test('task receipt does not claim automatic execution before a worker is connected', () => {
  const { taskReceiptMessage } = require('./team-commander');
  const message = taskReceiptMessage({ id: 42, status: 'open' }, 'Dev Agent');
  assert.match(message, /تم تسجيل المهمة #42/);
  assert.match(message, /لم يبدأ التنفيذ الآلي بعد/);
  assert.doesNotMatch(message, /طابور التنفيذ/);
});

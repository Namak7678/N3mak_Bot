const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyAgentRole, resolveAgent } = require('./team-commander');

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

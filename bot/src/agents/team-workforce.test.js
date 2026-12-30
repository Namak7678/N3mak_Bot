'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildWorkforceTask, resolveTeamRoute, createTeamWorkforceHandler, registerTeamWorkforce } = require('./team-workforce');

test('maps each team specialist to roles and task types supported by Workforce Core', () => {
  assert.deepEqual(resolveTeamRoute('dev').roles, ['developer', 'reviewer']);
  assert.equal(resolveTeamRoute('dev').taskType, 'development');
  assert.deepEqual(resolveTeamRoute('business').roles, ['analyst', 'reviewer']);
  assert.equal(resolveTeamRoute('marketing').taskType, 'marketing');
  assert.deepEqual(resolveTeamRoute('research').roles, ['researcher', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('operations').roles, ['secretary', 'reviewer']);
  assert.equal(resolveTeamRoute('finance').taskType, 'analysis');
  assert.deepEqual(resolveTeamRoute('qa').roles, ['developer', 'reviewer']);
  assert.equal(resolveTeamRoute('qa').taskType, 'development');
  assert.equal(resolveTeamRoute('unknown'), null);
});

test('exposes SARA as CEO Office Manager and maps every department to an existing specialist safely', () => {
  assert.equal(resolveTeamRoute('sara').label, 'SARA — CEO Office Manager');
  assert.deepEqual(resolveTeamRoute('sara').roles, ['secretary', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('cto').roles, ['developer', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('sre').roles, ['developer', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('cfo').roles, ['analyst', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('cro').roles, ['analyst', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('cmo').roles, ['marketing', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('hr').roles, ['secretary', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('support').roles, ['support', 'reviewer']);
  assert.deepEqual(resolveTeamRoute('records').roles, ['secretary', 'reviewer']);
});

test('builds a bounded, idempotent Workforce envelope for a Telegram request', () => {
  const now = new Date('2026-12-27T12:00:00.000Z');
  const task = buildWorkforceTask({
    role: 'dev',
    objective: 'Review the bot code',
    userId: 12345,
    messageId: 77,
    chatId: 888,
    now,
    taskId: 'task-123',
  });
  assert.equal(task.taskId, 'task-123');
  assert.equal(task.idempotencyKey, 'telegram:12345:77');
  assert.equal(task.taskType, 'development');
  assert.deepEqual(task.roles, ['developer', 'reviewer']);
  assert.equal(task.approvalPolicy, 'human_required');
  assert.equal(task.dataClassification, 'internal');
  assert.equal(task.budget.maxModelCalls, 2);
  assert.equal(Date.parse(task.expiresAt) - Date.parse(task.createdAt), 10 * 60 * 1000);
});

test('does not create a Workforce task when the free model route is disabled', async () => {
  let created = false;
  const handler = createTeamWorkforceHandler({
    store: { ensureSchema: async () => {}, createTask: async () => { created = true; } },
    createOrchestrator: () => ({ submit: async () => ({ created: true }), run: async () => ({ status: 'completed' }) }),
    runAgent: async () => ({}),
    isFreeEnabled: () => false,
    clock: () => new Date('2026-12-27T12:00:00.000Z'),
  });
  const replies = [];
  await handler({
    role: 'dev',
    objective: 'Review the bot code',
    ctx: {
      from: { id: 12345 },
      message: { message_id: 77 },
      reply: async (message) => replies.push(message),
      sendChatAction: async () => {},
    },
  });
  assert.equal(created, false);
  assert.match(replies[0], /مسار الذكاء المجاني غير مفعّل/);
});

test('submits and runs the existing orchestrator, reporting its real status', async () => {
  const calls = [];
  const task = { taskId: 'task-456' };
  const handler = createTeamWorkforceHandler({
    store: {
      ensureSchema: async () => calls.push('schema'),
      createTask: async (value) => { calls.push(['create', value]); },
    },
    createOrchestrator: ({ store, runAgent }) => ({
      submit: async (value) => { calls.push(['submit', value]); return { created: true, task: { task_id: value.taskId } }; },
      run: async (id) => { calls.push(['run', id]); return { taskId: id, status: 'completed', summary: 'Draft ready', agentDrafts: [] }; },
    }),
    runAgent: async () => ({}),
    isFreeEnabled: () => true,
    clock: () => new Date('2026-12-27T12:00:00.000Z'),
    taskId: () => task.taskId,
  });
  const replies = [];
  await handler({
    role: 'marketing',
    objective: 'Draft a campaign',
    ctx: {
      from: { id: 12345 },
      message: { message_id: 78 },
      reply: async (message) => replies.push(message),
      sendChatAction: async () => {},
    },
  });
  assert.equal(calls[0], 'schema');
  assert.equal(calls[1][0], 'submit');
  assert.equal(calls[1][1].taskType, 'marketing');
  assert.deepEqual(calls[1][1].roles, ['marketing', 'reviewer']);
  assert.deepEqual(calls[2], ['run', 'task-456']);
  assert.match(replies[0], /Workforce: completed/);
  assert.match(replies[0], /لم يتم تنفيذ أي إجراء خارجي/);
});


test('shows the SARA CEO Office route in the Telegram team help', async () => {
  const commands = new Map();
  registerTeamWorkforce({ command: (name, handler) => commands.set(name, handler) }, { authorize: () => true });
  const replies = [];
  await commands.get('team')({
    message: { text: '/team help' },
    reply: async (message) => replies.push(message),
  });
  assert.match(replies[0], /\/team sara <المهمة>/);
});

'use strict';

const { randomUUID } = require('crypto');
const defaultStore = require('./agent-task-store');
const { createOrchestrator: defaultCreateOrchestrator } = require('./orchestrator');
const { runN3makAgent: defaultRunAgent } = require('./llm-agent-adapter');
const { isStructuredFreeEnabled: defaultIsFreeEnabled } = require('../llm');

const TEAM_ROUTES = Object.freeze({
  dev: {
    label: 'Dev Agent', taskType: 'development', roles: ['developer', 'reviewer'],
    allowedTools: ['repo:read', 'tests:run', 'code:propose', 'audit:read'],
    aliases: ['dev', 'developer', 'تطوير', 'مطور', 'برمجة', 'كود', 'code', 'bug', 'خطأ'],
  },
  business: {
    label: 'Business & Sales Agent', taskType: 'analysis', roles: ['analyst', 'reviewer'],
    allowedTools: ['knowledge:read', 'evidence:verify', 'report:draft', 'audit:read'],
    aliases: ['business', 'sales', 'مبيعات', 'بيع', 'عملاء', 'عميل', 'ربح', 'إيراد'],
  },
  marketing: {
    label: 'Marketing & Media Agent', taskType: 'marketing', roles: ['marketing', 'reviewer'],
    allowedTools: ['knowledge:read', 'content:draft', 'audit:read'],
    aliases: ['marketing', 'تسويق', 'محتوى', 'فيديو', 'نشر', 'حملة', 'social'],
  },
  research: {
    label: 'Research & Opportunities Agent', taskType: 'research', roles: ['researcher', 'reviewer'],
    allowedTools: ['knowledge:read', 'web:search', 'evidence:attach', 'audit:read'],
    aliases: ['research', 'بحث', 'دراسة', 'فرصة', 'منافسين'],
  },
  operations: {
    label: 'Operations & Integrations Agent', taskType: 'operations', roles: ['secretary', 'reviewer'],
    allowedTools: ['task:read', 'report:draft', 'audit:read'],
    aliases: ['ops', 'operations', 'تشغيل', 'عمليات', 'خدمات', 'ربط', 'مراقبة'],
  },
  sara: {
    label: 'SARA — CEO Office Manager', taskType: 'operations', roles: ['secretary', 'reviewer'],
    allowedTools: ['task:read', 'report:draft', 'audit:read'],
    aliases: ['sara', 'ceo', 'ceo office', 'مكتب الرئيس التنفيذي', 'سارا', 'سارة', 'مديرة المكتب'],
  },
  cto: {
    label: 'CTO & Engineering Agent', taskType: 'development', roles: ['developer', 'reviewer'],
    allowedTools: ['repo:read', 'tests:run', 'code:propose', 'audit:read'],
    aliases: ['cto', 'engineering', 'هندسة', 'مدير التقنية', 'تقنية'],
  },
  sre: {
    label: 'SRE & DevOps Agent', taskType: 'operations', roles: ['developer', 'reviewer'],
    allowedTools: ['repo:read', 'tests:run', 'code:propose', 'audit:read'],
    aliases: ['sre', 'devops', 'تشغيل الخوادم', 'موثوقية', 'استضافة'],
  },
  cfo: {
    label: 'CFO & Finance Agent', taskType: 'analysis', roles: ['analyst', 'reviewer'],
    allowedTools: ['knowledge:read', 'evidence:verify', 'report:draft', 'audit:read'],
    aliases: ['cfo', 'finance', 'مدير مالي', 'مالية', 'محاسبة', 'تحصيل'],
  },
  cro: {
    label: 'CRO & Sales Agent', taskType: 'analysis', roles: ['analyst', 'reviewer'],
    allowedTools: ['knowledge:read', 'evidence:verify', 'report:draft', 'audit:read'],
    aliases: ['cro', 'sales', 'مبيعات', 'مدير المبيعات', 'عملاء', 'عقود'],
  },
  cmo: {
    label: 'CMO & Growth Agent', taskType: 'marketing', roles: ['marketing', 'reviewer'],
    allowedTools: ['knowledge:read', 'content:draft', 'audit:read'],
    aliases: ['cmo', 'growth', 'مدير التسويق', 'نمو', 'حملات'],
  },
  hr: {
    label: 'HR & People Operations Agent', taskType: 'operations', roles: ['secretary', 'reviewer'],
    allowedTools: ['task:read', 'report:draft', 'audit:read'],
    aliases: ['hr', 'موارد بشرية', 'موظفين', 'توظيف', 'تقييم أداء'],
  },
  support: {
    label: 'Customer Support Agent', taskType: 'operations', roles: ['support', 'reviewer'],
    allowedTools: ['knowledge:read', 'customer:reply_draft', 'audit:read'],
    aliases: ['support', 'دعم', 'خدمة العملاء', 'شكاوى', 'دعم فني'],
  },
  records: {
    label: 'Records & Digital Office Agent', taskType: 'operations', roles: ['secretary', 'reviewer'],
    allowedTools: ['task:read', 'report:draft', 'audit:read'],
    aliases: ['records', 'سجلات', 'أرشفة', 'مستندات', 'إدارة مكتبية'],
  },
  finance: {
    label: 'Finance & Revenue Control Agent', taskType: 'analysis', roles: ['analyst', 'reviewer'],
    allowedTools: ['knowledge:read', 'evidence:verify', 'report:draft', 'audit:read'],
    aliases: ['finance', 'مالي', 'مالية', 'محاسبة', 'مدفوعات', 'تسوية', 'رصيد'],
  },
  qa: {
    label: 'QA & Security Agent', taskType: 'development', roles: ['developer', 'reviewer'],
    allowedTools: ['repo:read', 'tests:run', 'code:propose', 'audit:read'],
    aliases: ['qa', 'security', 'اختبار', 'فحص', 'أمان', 'أمني', 'مراجعة'],
  },
});

function resolveTeamRoute(role) {
  return TEAM_ROUTES[String(role || '').toLowerCase()] || null;
}

function classifyTeamRole(objective) {
  const value = String(objective || '').toLowerCase();
  const matches = Object.entries(TEAM_ROUTES).map(([role, route]) => ({
    role,
    score: route.aliases.reduce((score, alias) => score + (value.includes(alias.toLowerCase()) ? 1 : 0), 0),
  })).sort((a, b) => b.score - a.score);
  return matches[0]?.score > 0 ? matches[0].role : 'operations';
}

function buildWorkforceTask({ role, objective, userId, messageId, now = new Date(), taskId = randomUUID() }) {
  const route = resolveTeamRoute(role);
  if (!route) throw new TypeError('unknown_team_role');
  const cleanObjective = String(objective || '').trim();
  if (!cleanObjective || cleanObjective.length > 4000) throw new TypeError('invalid_team_objective');
  if (userId === undefined || userId === null || !String(userId).trim()) throw new TypeError('invalid_team_user');
  if (messageId === undefined || messageId === null || !String(messageId).trim()) throw new TypeError('invalid_team_message');
  const createdAt = now.toISOString();
  return {
    taskId,
    idempotencyKey: `telegram:${userId}:${messageId}`,
    requester: { userId: `telegram:${userId}` },
    objective: cleanObjective,
    taskType: route.taskType,
    priority: 'normal',
    dataClassification: 'internal',
    approvalPolicy: 'human_required',
    roles: [...route.roles],
    allowedTools: [...route.allowedTools],
    budget: { maxTokens: 2400, timeoutMs: 45000, maxModelCalls: route.roles.length },
    evidenceIds: [],
    createdAt,
    expiresAt: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
  };
}

function formatWorkforceResult(result, label) {
  const status = result?.status || 'unknown';
  const lines = [
    `N3mak ${label} — Workforce: ${status}`,
    result?.summary ? String(result.summary).slice(0, 1800) : '',
  ].filter(Boolean);
  const drafts = Array.isArray(result?.agentDrafts) ? result.agentDrafts : [];
  for (const draft of drafts.slice(0, 2)) {
    lines.push(`مسودة ${draft.role || 'agent'} (للمراجعة):`);
    lines.push(String(draft.summary || '').slice(0, 900));
  }
  if (status === 'needs_evidence') lines.push('المطلوب: إضافة مصادر موثقة باستخدام /evidence_add ثم إعادة المهمة.');
  lines.push('لم يتم تنفيذ أي إجراء خارجي أو نشر أو تعديل مستودع.');
  return lines.join('\n');
}

function createTeamWorkforceHandler({
  store = defaultStore,
  createOrchestrator = defaultCreateOrchestrator,
  runAgent = defaultRunAgent,
  isFreeEnabled = defaultIsFreeEnabled,
  clock = () => new Date(),
  taskId = randomUUID,
} = {}) {
  return async function handleTeamWorkforce({ role, objective, ctx } = {}) {
    const route = resolveTeamRoute(role);
    if (!route) {
      await ctx.reply('الوحدة غير معروفة. استخدم: sara, cto, sre, cfo, cro, cmo, hr, support, records, dev, business, marketing, research, operations, finance, qa.');
      return;
    }
    const cleanObjective = String(objective || '').trim();
    if (!cleanObjective || cleanObjective.length > 4000) {
      await ctx.reply('اكتب وصف المهمة. الحد الأقصى 4000 حرف.');
      return;
    }
    if (!isFreeEnabled()) {
      await ctx.reply('مسار الذكاء المجاني غير مفعّل؛ لم يتم إنشاء المهمة أو استهلاك أي رصيد.');
      return;
    }
    try {
      await store.ensureSchema();
      const task = buildWorkforceTask({
        role,
        objective: cleanObjective,
        userId: ctx.from?.id,
        messageId: ctx.message?.message_id,
        now: clock(),
        taskId: taskId(),
      });
      const orchestrator = createOrchestrator({ store, runAgent });
      const submitted = await orchestrator.submit(task);
      if (!submitted.created) {
        const existing = submitted.task || {};
        await ctx.reply(`هذه المهمة مسجلة مسبقاً: ${existing.task_id || task.taskId} — الحالة: ${existing.status || 'unknown'}`);
        return;
      }
      if (typeof ctx.sendChatAction === 'function') await ctx.sendChatAction('typing').catch(() => {});
      const result = await orchestrator.run(task.taskId);
      await ctx.reply(formatWorkforceResult(result, route.label));
    } catch (error) {
      console.error('[team-workforce] failed:', error.code || error.message);
      await ctx.reply('تعذّر تشغيل الوحدة. لم يتم تنفيذ أي إجراء خارجي.');
    }
  };
}

function registerTeamWorkforce(bot, options = {}) {
  const authorize = options.authorize || ((ctx) => {
    const ids = [
      ...String(process.env.ADMIN_TELEGRAM_IDS || '').split(',').map((value) => value.trim()).filter(Boolean),
      String(process.env.OWNER_TELEGRAM_ID || '').trim(),
    ].filter(Boolean);
    return ids.includes(String(ctx.from?.id || ''));
  });
  const handler = createTeamWorkforceHandler(options);

  bot.command('team', async (ctx) => {
    if (!authorize(ctx)) {
      await ctx.reply('هذا الأمر مقصور على مديري منظومة N3mak.');
      return;
    }
    const raw = String(ctx.message?.text || '').replace(/^\/team(?:@\S+)?\s*/i, '').trim();
    if (!raw || raw.toLowerCase() === 'help') {
      await ctx.reply(
        'مركز قيادة N3mak — تنفيذ عبر Workforce الحالي\n' +
        '/team <المهمة> — توجيه تلقائي\n' +
        '/team dev <المهمة> — التطوير\n' +
        '/team business <المهمة> — الأعمال والمبيعات\n' +
        '/team marketing <المهمة> — التسويق\n' +
        '/team research <المهمة> — البحث\n' +
        '/team operations <المهمة> — التشغيل\n' +
        '/team sara <المهمة> — مكتب الرئيس التنفيذي (SARA)\n' +
        '/team finance <المهمة> — المالية\n' +
        '/team qa <المهمة> — الاختبار والأمان\n' +
        '/team_status — آخر مهام Workforce'
      );
      return;
    }
    const firstSpace = raw.indexOf(' ');
    const firstToken = firstSpace < 0 ? raw : raw.slice(0, firstSpace);
    const explicit = resolveTeamRoute(firstToken);
    const objective = explicit && firstSpace >= 0 ? raw.slice(firstSpace + 1).trim() : raw;
    const role = explicit ? firstToken.toLowerCase() : classifyTeamRole(objective);
    await handler({ role, objective, ctx });
  });

  bot.command('team_status', async (ctx) => {
    if (!authorize(ctx)) {
      await ctx.reply('هذا الأمر مقصور على مديري منظومة N3mak.');
      return;
    }
    try {
      const store = options.store || defaultStore;
      await store.ensureSchema();
      const tasks = await store.listRecentTasks({ limit: 10 });
      if (!tasks.length) {
        await ctx.reply('لا توجد مهام Workforce مسجلة.');
        return;
      }
      const lines = tasks.map((task) =>
        `• ${task.task_id} [${task.status}] ${task.task_type || 'task'} — priority: ${task.priority || 'normal'}`
      );
      await ctx.reply(`آخر مهام Workforce:\n${lines.join('\n')}`);
    } catch (error) {
      console.error('[team-workforce] status failed:', error.message);
      await ctx.reply('تعذّر تحميل سجل مهام Workforce.');
    }
  });
}

module.exports = {
  TEAM_ROUTES,
  resolveTeamRoute,
  classifyTeamRole,
  buildWorkforceTask,
  formatWorkforceResult,
  createTeamWorkforceHandler,
  registerTeamWorkforce,
};

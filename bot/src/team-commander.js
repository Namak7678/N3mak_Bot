const {
  createManagementTask,
  listManagementTasks,
  updateManagementTask,
} = require('./db');

const AGENTS = {
  dev: { role: 'dev', label: 'Dev Agent', aliases: ['dev', 'developer', 'تطوير', 'مطور', 'برمجة', 'كود', 'code', 'bug', 'خطأ'] },
  business: { role: 'business', label: 'Business Agent', aliases: ['business', 'sales', 'مبيعات', 'بيع', 'عملاء', 'عميل', 'ربح', 'إيراد', 'business'] },
  marketing: { role: 'marketing', label: 'Marketing Agent', aliases: ['marketing', 'تسويق', 'محتوى', 'فيديو', 'نشر', 'حملة', 'social'] },
  research: { role: 'research', label: 'Research Agent', aliases: ['research', 'بحث', 'تحليل', 'دراسة', 'فرصة', 'منافسين'] },
  operations: { role: 'operations', label: 'Operations Agent', aliases: ['ops', 'operations', 'تشغيل', 'عمليات', 'خدمات', 'ربط', 'مراقبة'] },
  finance: { role: 'finance', label: 'Finance Agent', aliases: ['finance', 'مالي', 'مالية', 'محاسبة', 'مدفوعات', 'تسوية', 'رصيد'] },
  qa: { role: 'qa', label: 'QA & Security Agent', aliases: ['qa', 'security', 'اختبار', 'فحص', 'أمان', 'أمني', 'مراجعة'] },
};

function classifyAgentRole(text) {
  const value = String(text || '').toLowerCase();
  const scores = Object.values(AGENTS).map((agent) => ({
    role: agent.role,
    score: agent.aliases.reduce((score, alias) => score + (value.includes(alias.toLowerCase()) ? 1 : 0), 0),
  }));
  scores.sort((a, b) => b.score - a.score);
  return scores[0]?.score > 0 ? scores[0].role : 'operations';
}

function resolveAgent(value) {
  const key = String(value || '').toLowerCase();
  return AGENTS[key] || Object.values(AGENTS).find((agent) => agent.aliases.includes(key)) || null;
}

function isAuthorized(ctx) {
  const ids = [
    ...String(process.env.ADMIN_TELEGRAM_IDS || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    String(process.env.OWNER_TELEGRAM_ID || '').trim(),
  ].filter(Boolean);
  return ids.includes(String(ctx.from?.id || ''));
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function taskReceiptMessage(task, agentLabel) {
  return `تم تسجيل المهمة #${task.id}\\nالوحدة المسؤولة: ${agentLabel}\\nالحالة: ${task.status}\\n\\nتم حفظ المهمة في سجل N3mak. لم يبدأ التنفيذ الآلي بعد؛ سيبدأ بعد توصيل منفذ الوحدة والتحقق من جاهزيته.`;
}

function registerTeamCommander(bot) {
  bot.command('team', async (ctx) => {
    if (!isAuthorized(ctx)) {
      await ctx.reply('هذا الأمر مقصور على مديري منظومة N3mak.');
      return;
    }

    const raw = String(ctx.message?.text || '').replace(/^\/team(?:@\S+)?\s*/i, '').trim();
    if (!raw || raw.toLowerCase() === 'help') {
      await ctx.reply(
        'مركز قيادة N3mak\n' +
        '/team <المهمة> — توزيع تلقائي\n' +
        '/team dev <المهمة> — للمطور\n' +
        '/team business <المهمة> — للأعمال والمبيعات\n' +
        '/team marketing <المهمة> — للتسويق\n' +
        '/team research <المهمة> — للبحث\n' +
        '/team operations <المهمة> — للتشغيل\n' +
        '/team finance <المهمة> — للمالية\n' +
        '/team qa <المهمة> — للاختبار والأمان\n' +
        '/team status — المهام المفتوحة'
      );
      return;
    }

    if (raw.toLowerCase() === 'status') {
      const tasks = await listManagementTasks(20);
      const lines = tasks.map((task) =>
        `#${task.id} [${task.status}] ${task.role}: ${escapeHtml(task.title)}`
      );
      await ctx.reply(lines.length ? `مهام فريق N3mak:\n${lines.join('\n')}` : 'لا توجد مهام مفتوحة حالياً.');
      return;
    }

    const firstSpace = raw.indexOf(' ');
    const firstToken = firstSpace === -1 ? raw : raw.slice(0, firstSpace);
    const explicitAgent = resolveAgent(firstToken);
    const title = explicitAgent && firstSpace !== -1 ? raw.slice(firstSpace + 1).trim() : raw;
    const role = explicitAgent ? explicitAgent.role : classifyAgentRole(title);
    if (!title) {
      await ctx.reply('اكتب وصف المهمة بعد اسم الوحدة.');
      return;
    }

    const task = await createManagementTask({
      role,
      title: title.slice(0, 500),
      owner: AGENTS[role]?.label || role,
      source: 'telegram-team-commander',
      externalKey: `team:${ctx.chat.id}:${ctx.message.message_id}`,
      createdBy: ctx.from.id,
    });

    await ctx.reply(taskReceiptMessage(task, AGENTS[role]?.label || role));
  });

  bot.command('team_done', async (ctx) => {
    if (!isAuthorized(ctx)) return ctx.reply('هذا الأمر مقصور على مديري منظومة N3mak.');
    const id = Number(String(ctx.message?.text || '').match(/(\d+)/)?.[1]);
    if (!Number.isInteger(id)) return ctx.reply('الاستخدام: /team_done رقم_المهمة');
    const task = await updateManagementTask(id, 'done', 'N3mak Commander');
    await ctx.reply(task ? `تم إغلاق المهمة #${task.id}.` : `لم توجد مهمة #${id}.`);
  });

  bot.command('team_block', async (ctx) => {
    if (!isAuthorized(ctx)) return ctx.reply('هذا الأمر مقصور على مديري منظومة N3mak.');
    const text = String(ctx.message?.text || '').replace(/^\/team_block(?:@\S+)?\s*/i, '').trim();
    const id = Number(text.match(/^(\d+)/)?.[1]);
    if (!Number.isInteger(id)) return ctx.reply('الاستخدام: /team_block رقم_المهمة');
    const task = await updateManagementTask(id, 'blocked', 'N3mak Commander');
    await ctx.reply(task ? `تم تعليق المهمة #${task.id} للمراجعة.` : `لم توجد مهمة #${id}.`);
  });
}

module.exports = { AGENTS, classifyAgentRole, resolveAgent, isAuthorized, taskReceiptMessage, registerTeamCommander };

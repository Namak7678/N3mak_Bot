const cron = require('node-cron');
const {
  pool,
  getAgentMetrics,
  createManagementTask,
  listManagementTasks,
  updateManagementTask,
  recordAgentRun,
  getPlatformRevenue,
  reconcileFinanceReadOnly,
} = require('./db');
const { isFullyConfigured, sendToTopic } = require('./topics');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function authorizedAdminIds() {
  return new Set([
    ...String(process.env.ADMIN_TELEGRAM_IDS || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
    String(process.env.OWNER_TELEGRAM_ID || '').trim(),
  ].filter(Boolean));
}

function isAuthorized(ctx) {
  const userId = String(ctx.from?.id || '');
  return authorizedAdminIds().has(userId);
}

function metricsSummary(metrics) {
  const taskCount = Object.values(metrics.tasks || {}).reduce((sum, value) => sum + value, 0);
  const openLeads = (metrics.realtorLeads?.new || 0) + (metrics.cyberLeads?.new || 0);
  return [
    `👥 users: ${metrics.users || 0}`,
    `📋 active tasks: ${taskCount}`,
    `🏠 realtor leads: ${Object.values(metrics.realtorLeads || {}).reduce((sum, value) => sum + value, 0)}`,
    `🛡 cyber leads: ${Object.values(metrics.cyberLeads || {}).reduce((sum, value) => sum + value, 0)}`,
    `📥 new leads: ${openLeads}`,
  ].join('\n');
}

async function denyIfUnauthorized(ctx) {
  if (isAuthorized(ctx)) return true;
  await ctx.reply('هذا الأمر مقصور على مديري المنظومة المضافين عبر ADMIN_TELEGRAM_IDS.');
  return false;
}

function registerOperationsAgents(bot) {
  bot.command('ops_status', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    try {
      const metrics = await getAgentMetrics();
      await ctx.reply(`🤖 <b>Operations Agent</b>\n${escapeHtml(metricsSummary(metrics))}`, { parse_mode: 'HTML' });
      await recordAgentRun('operations', 'completed', 'status checked', metrics);
    } catch (error) {
      await ctx.reply(`تعذر فحص المشغل: ${escapeHtml(error.message)}`);
      await recordAgentRun('operations', 'failed', error.message, {});
    }
  });

  bot.command('ops_task', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    const title = String(ctx.message?.text || '').replace(/^\/ops_task(?:@\S+)?\s*/i, '').trim();
    if (!title) {
      await ctx.reply('استخدم: /ops_task عنوان المهمة');
      return;
    }
    try {
      const task = await createManagementTask({
        role: 'operations',
        title: title.slice(0, 500),
        owner: 'Ops agent',
        source: 'telegram',
        externalKey: `telegram-task:${ctx.chat.id}:${Date.now()}`,
        createdBy: ctx.from.id,
      });
      await ctx.reply(`✅ تم إنشاء المهمة #${task.id}\n${escapeHtml(title)}`);
      await recordAgentRun('operations', 'completed', `task ${task.id} created`, { taskId: task.id });
    } catch (error) {
      await ctx.reply(`تعذر إنشاء المهمة: ${escapeHtml(error.message)}`);
    }
  });

  bot.command('ops_done', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    const id = Number(String(ctx.message?.text || '').match(/(\d+)/)?.[1]);
    if (!Number.isInteger(id)) {
      await ctx.reply('استخدم: /ops_done رقم_المهمة');
      return;
    }
    const task = await updateManagementTask(id, 'done', 'Ops agent');
    await ctx.reply(task ? `✅ المهمة #${task.id} مكتملة` : `لم توجد مهمة #${id}`);
  });

  bot.command('ops_block', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    const text = String(ctx.message?.text || '').replace(/^\/ops_block(?:@\S+)?\s*/i, '').trim();
    const id = Number(text.match(/^(\d+)/)?.[1]);
    if (!Number.isInteger(id)) {
      await ctx.reply('استخدم: /ops_block رقم_المهمة سبب_الإيقاف');
      return;
    }
    const task = await updateManagementTask(id, 'blocked', 'Ops agent');
    await ctx.reply(task ? `⛔ المهمة #${task.id} مؤشّرة كمقفلة` : `لم توجد مهمة #${id}`);
  });

  bot.command('sales_status', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    try {
      const [metrics, tasks] = await Promise.all([getAgentMetrics(), listManagementTasks(10)]);
      const salesTasks = tasks.filter((task) => task.role === 'sales');
      const lines = [
        '💼 <b>Sales Agent</b>',
        `🏠 realtor leads: ${Object.values(metrics.realtorLeads || {}).reduce((sum, value) => sum + value, 0)}`,
        `🛡 cyber leads: ${Object.values(metrics.cyberLeads || {}).reduce((sum, value) => sum + value, 0)}`,
        '',
        'مهام المتابعة:',
        ...(salesTasks.length
          ? salesTasks.map((task) => `#${task.id} ${task.status}: ${escapeHtml(task.title)}`)
          : ['لا مهام متابعة جديدة']),
      ];
      await ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
      await recordAgentRun('sales', 'completed', 'lead pipeline checked', metrics);
    } catch (error) {
      await ctx.reply(`تعذر فحص المبيعات: ${escapeHtml(error.message)}`);
    }
  });

  bot.command('risk_status', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    try {
      const checks = await Promise.all([
        pool.query('SELECT 1').then(() => ['PostgreSQL', true]).catch(() => ['PostgreSQL', false]),
        fetchWithTimeout(process.env.BACKEND_API_URL ? `${process.env.BACKEND_API_URL.replace(/\/+$/, '')}/health/ready` : '', 3000)
          .then((response) => ['N3mak API', response.ok])
          .catch(() => ['N3mak API', false]),
        fetchWithTimeout(process.env.PUBLIC_URL ? `${process.env.PUBLIC_URL.replace(/\/+$/, '')}/health` : '', 3000)
          .then((response) => ['Telegram Bot', response.ok])
          .catch(() => ['Telegram Bot', false]),
      ]);
      const lines = [
        '🛡 <b>Risk Agent</b>',
        ...checks.map(([name, ok]) => `${ok ? '✅' : '❌'} ${escapeHtml(name)}`),
        '',
        'لا تعرض مفاتيح أو أسرار في التقرير.',
      ];
      await ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
      await recordAgentRun('risk', 'completed', 'risk checks completed', { checks });
    } catch (error) {
      await ctx.reply(`تعذر فحص المخاطر: ${escapeHtml(error.message)}`);
    }
  });

  bot.command('profit_status', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    try {
      const revenue = await getPlatformRevenue();
      const lines = [
        '💰 <b>Finance Agent</b>',
        `إجمالي الإيداعات: $${Number(revenue.total_deposited).toFixed(2)}`,
        `رسوم المنصة: $${Number(revenue.total_fees).toFixed(2)}`,
        `حركات الإيداع: ${revenue.deposit_count}`,
        '',
        'عرض قراءة فقط؛ لا تُنفذ مصروفات أو تحولات أو تغييرات سعرية.',
      ];
      await ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });
      await recordAgentRun('finance', 'completed', 'revenue snapshot checked', {
        totalDeposited: Number(revenue.total_deposited),
        totalFees: Number(revenue.total_fees),
        depositCount: revenue.deposit_count,
      });
    } catch (error) {
      await ctx.reply(`تعذر فحص الإيرادات: ${escapeHtml(error.message)}`);
      await recordAgentRun('finance', 'failed', error.message, {});
    }
  });

  bot.command('profit_reconcile', async (ctx) => {
    if (!(await denyIfUnauthorized(ctx))) return;
    try {
      const snapshot = await reconcileFinanceReadOnly();
      const lines = [
        `💰 <b>Finance Reconciliation</b>`,
        `الحالة: ${snapshot.status === 'healthy' ? '✅ healthy' : '⚠️ attention'}`,
        `رصيد سالب: ${snapshot.negativeBalances}`,
        `فروق رسوم: ${snapshot.feeMismatches}`,
        `دفعات غير مكتملة: ${snapshot.incompleteDeposits}`,
        `جلسات مكررة: ${snapshot.duplicateSessions}`,
        '',
        'الفحص قراءة فقط؛ لا تعديل مالي آلي.',
      ];
      await ctx.reply(lines.join('\n'), { parse_mode: 'HTML' });

      if (snapshot.status === 'attention') {
        await createManagementTask({
          role: 'finance',
          title: `مراجعة مالية بشرية مطلوبة: ${snapshot.negativeBalances + snapshot.feeMismatches + snapshot.incompleteDeposits + snapshot.duplicateSessions} انحرافاً`,
          owner: 'Finance agent',
          source: 'financial-reconciliation',
          externalKey: `finance-reconcile:${new Date().toISOString().slice(0, 13)}`,
          createdBy: ctx.from.id,
        });
      }
      await recordAgentRun('finance', 'completed', 'financial reconciliation completed', snapshot);
    } catch (error) {
      await ctx.reply(`تعذر الموازنة المالية: ${escapeHtml(error.message)}`);
      await recordAgentRun('finance', 'failed', error.message, {});
    }
  });

  if (isFullyConfigured()) {
    cron.schedule('0 */6 * * *', async () => {
      try {
        const metrics = await getAgentMetrics();
        await sendToTopic(bot.telegram, 'quality', `🛡 <b>Risk scan</b>\n${escapeHtml(metricsSummary(metrics))}`, { parse_mode: 'HTML' });
      } catch (error) {
        console.error('[management-agents] risk scan failed:', error.message);
      }
    }, { timezone: 'UTC' });
  }

  cron.schedule('15 */6 * * *', async () => {
    try {
      const snapshot = await reconcileFinanceReadOnly();
      await recordAgentRun('finance', 'completed', 'scheduled reconciliation', snapshot);

      if (snapshot.status === 'attention') {
        await createManagementTask({
          role: 'finance',
          title: `مراجعة مالية مجدولة: ${snapshot.negativeBalances + snapshot.feeMismatches + snapshot.incompleteDeposits + snapshot.duplicateSessions} انحرافاً`,
          owner: 'Finance agent',
          source: 'scheduled-financial-reconciliation',
          externalKey: `finance-scheduled:${new Date().toISOString().slice(0, 13)}`,
          createdBy: null,
        });
        if (isFullyConfigured()) {
          await sendToTopic(
            bot.telegram,
            'boardroom',
            `⚠️ <b>Finance reconciliation requires human review</b>\nnegative balances: ${snapshot.negativeBalances}\nfee mismatches: ${snapshot.feeMismatches}\nincomplete deposits: ${snapshot.incompleteDeposits}\nduplicate sessions: ${snapshot.duplicateSessions}`,
            { parse_mode: 'HTML' },
          );
        }
      }
    } catch (error) {
      await recordAgentRun('finance', 'failed', error.message, {});
      console.error('[management-agents] scheduled finance reconciliation failed:', error.message);
    }
  }, { timezone: 'UTC' });
}

async function fetchWithTimeout(url, timeoutMs) {
  if (!url) throw new Error('URL not configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { registerOperationsAgents, isAuthorized, metricsSummary };

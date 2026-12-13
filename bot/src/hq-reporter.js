// D14 — Timed HQ reporting into the operations room topics.
// 20:00 UTC daily: executive report -> #war-room
// 09:00 UTC daily: health check -> #quality
// Contract: if TOPIC_IDS/OPERATIONS_GROUP_ID are not configured, the
// reporter stays silent (disabled) instead of crashing the bot —
// but it logs once so the ops team knows it is off.
const cron = require('node-cron');
const { sendToTopic, isFullyConfigured } = require('./topics');
const { getAgentMetrics } = require('./db');

function todayLabel() {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date());
}

function buildDailyReport({ completed, inProgress, blocked, numbers }) {
  const lines = [
    '📢 التقرير اليومي — N3mak AI Systems',
    todayLabel(),
    '',
    '✅ تسليمات اليوم:',
    ...(completed.length ? completed.map((s) => `• ${s}`) : ['• (لا تسليمات مؤرشفة اليوم)']),
    '',
    '⏳ قيد التنفيذ:',
    ...(inProgress.length ? inProgress.map((s) => `• ${s}`) : ['• (لا شيء)']),
    '',
    '⛔ معيقات (تُصعَّد لـ Issa عند تجاوز 24 ساعة):',
    ...(blocked.length ? blocked.map((s) => `• ${s}`) : ['• لا شيء']),
  ];
  if (numbers && Object.keys(numbers).length) {
    lines.push('', '📊 أرقام اليوم:');
    for (const [k, v] of Object.entries(numbers)) lines.push(`• ${k}: ${v}`);
  }
  lines.push('', '— مرفوع آلياً بموجب قاعدة «بلا دليل لا يُعد تسليماً»');
  return lines.join('\n');
}

function buildHealthCheck(checks) {
  const lines = ['🩺 الفحص الصحي اليومي 09:00 UTC', todayLabel(), ''];
  for (const [name, ok] of checks) {
    lines.push(`${ok ? '✅' : '❌'} ${name}`);
  }
  lines.push('', '— البوت التشغيلي');
  return lines.join('\n');
}

async function probeUrl(url, label) {
  if (!url) return [label, false];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    return [label, response.ok];
  } catch {
    return [label, false];
  } finally {
    clearTimeout(timer);
  }
}

function startHqReporter(bot) {
  if (!isFullyConfigured()) {
    console.log('[hq-reporter] topics not configured (TOPIC_IDS/OPERATIONS_GROUP_ID) — reporter disabled');
    return;
  }

  // 20:00 UTC executive report -> #war-room
  cron.schedule('0 20 * * *', async () => {
    try {
      let report = process.env.HQ_DAILY_REPORT_TEXT;
      if (!report) {
        const metrics = await getAgentMetrics();
        report = buildDailyReport({
          completed: ['فحص المنظومة مجدول'],
          inProgress: [`متابعة ${Object.values(metrics.realtorLeads || {}).reduce((sum, value) => sum + value, 0)} عميل عقاري`],
          blocked: Object.entries(metrics.tasks || {})
            .filter(([status]) => status === 'blocked')
            .map(([status, count]) => `${count} مهمة ${status}`),
          numbers: {
            users: metrics.users,
            tasks: Object.values(metrics.tasks || {}).reduce((sum, value) => sum + value, 0),
          },
        });
      }
      await sendToTopic(bot.telegram, 'war-room', report);
      console.log('[hq-reporter] 20:00 UTC report posted to #war-room');
    } catch (err) {
      console.error('[hq-reporter] report failed:', err.message);
    }
  });

  // 09:00 UTC health check -> #quality
  cron.schedule('0 9 * * *', async () => {
    try {
      const checks = await Promise.all([
        probeUrl(process.env.PUBLIC_URL ? `${process.env.PUBLIC_URL.replace(/\/+$/, '')}/health` : '', 'السيرفر والبوت'),
        probeUrl(process.env.BACKEND_API_URL ? `${process.env.BACKEND_API_URL.replace(/\/+$/, '')}/health/ready` : '', 'API والـ Redis/DB'),
        Promise.resolve(['مواضيع الغرفة مكتملة', isFullyConfigured()]),
      ]);
      await sendToTopic(bot.telegram, 'quality', buildHealthCheck(checks));
      console.log('[hq-reporter] 09:00 UTC health check posted to #quality');
    } catch (err) {
      console.error('[hq-reporter] health check failed:', err.message);
    }
  });

  console.log('[hq-reporter] enabled (09:00 + 20:00 UTC into operations topics)');
}

module.exports = { startHqReporter, buildDailyReport, buildHealthCheck };

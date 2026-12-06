import { WorkflowEntrypoint } from 'cloudflare:workers';
import { checkHealthTarget } from './ops-agent-core.mjs';

const ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export class N3makOpsAgent extends WorkflowEntrypoint {
  async run(event, step) {
    const baseUrl = (this.env.PUBLIC_BASE_URL || 'https://n3mak-gateway.n3mak.workers.dev/v1')
      .replace(/\/v1\/?$/, '');

    const gateway = await step.do(
      'check-gateway-health',
      { retries: { limit: 2, delay: '10 seconds', backoff: 'exponential' } },
      async () => checkHealthTarget({ name: 'gateway', url: baseUrl + '/health' }),
    );

    // Ping the existing Railway bot before D1 state checks. This request wakes
    // a sleeping free-tier service; it does not restart or modify the bot.
    const railwayBot = await step.do(
      'check-railway-bot-health',
      { retries: { limit: 2, delay: '10 seconds', backoff: 'exponential' } },
      async () => checkHealthTarget({
        name: 'railway_bot',
        url: this.env.RAILWAY_BOT_HEALTH_URL || 'https://n3mak-bot-production.up.railway.app/health',
      }),
    );

    const database = await step.do('check-d1-database', async () => {
      try {
        const row = await this.env.DB.prepare('SELECT 1 AS ok').first();
        return { name: 'database', status: row && row.ok === 1 ? 'healthy' : 'unhealthy' };
      } catch (_) {
        return { name: 'database', status: 'unhealthy', error: 'database_unavailable' };
      }
    });

    const checks = [gateway, railwayBot, database];
    const status = checks.every((check) => check.status === 'healthy') ? 'healthy' : 'unhealthy';
    const checkedAt = new Date().toISOString();
    const details = {
      status,
      checked_at: checkedAt,
      checks,
      schedule: event.schedule ? event.schedule.cron : null,
    };

    const alertState = await step.do('persist-monitor-state', async () => {
      const previous = await this.env.DB.prepare(
        "SELECT status, last_alert_at FROM ops_agent_state WHERE id = 'singleton'",
      ).first();
      const lastAlertMs = previous && previous.last_alert_at ? Date.parse(previous.last_alert_at) : 0;
      const shouldAlert = status === 'unhealthy' && (
        !previous || previous.status !== 'unhealthy' || !lastAlertMs || Date.now() - lastAlertMs >= ALERT_COOLDOWN_MS
      );
      const lastAlertAt = shouldAlert ? checkedAt : (previous && previous.last_alert_at) || null;
      await this.env.DB.prepare(
        `INSERT INTO ops_agent_state (id, status, checked_at, last_alert_at, details_json)
         VALUES ('singleton', ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           checked_at = excluded.checked_at,
           last_alert_at = excluded.last_alert_at,
           details_json = excluded.details_json`,
      ).bind(status, checkedAt, lastAlertAt, JSON.stringify(details)).run();
      return { should_alert: shouldAlert };
    });

    if (alertState.should_alert) {
      await step.do('notify-owner-on-failure', async () => {
        const token = this.env.TELEGRAM_BOT_TOKEN;
        const chatId = this.env.OWNER_TELEGRAM_ID;
        if (!token || !chatId) return { sent: false, reason: 'telegram_not_configured' };
        const failed = checks.filter((check) => check.status !== 'healthy')
          .map((check) => check.name + (check.error ? ': ' + check.error : ''))
          .join(', ');
        try {
          const response = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: 'N3mak Ops Agent alert\nStatus: UNHEALTHY\nFailed checks: ' + failed + '\nChecked: ' + checkedAt,
              disable_web_page_preview: true,
            }),
            signal: AbortSignal.timeout(10_000),
          });
          return { sent: response.ok };
        } catch (_) {
          return { sent: false, reason: 'telegram_request_failed' };
        }
      });
    }

    return details;
  }
}

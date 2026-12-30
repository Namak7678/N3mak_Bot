const { bot, BOT_TOKEN } = require('../src/bot-instance');
const { deriveTelegramWebhookSecret } = require('../src/webhook-security');

function createHealthHandler({ bot, botToken }) {
  return async (_req, res) => {
    let webhook = {
      ok: false,
      configured: false,
      pending: 0,
      lastErrorPresent: true,
      hasSecret: Boolean(deriveTelegramWebhookSecret(botToken)),
    };
    if (!botToken) {
      return res.status(200).json({
        status: 'ok',
        paths: {
          health: '/api/health',
          telegram: '/api/telegram',
          webhook: '/webhook',
          stripe: '/api/stripe-webhook',
        },
        webhook: { ...webhook, botTokenMissing: true },
      });
    }

    try {
      const info = await bot.telegram.getWebhookInfo();
      webhook = {
        ok: true,
        configured: Boolean(info.url),
        pending: info.pending_update_count ?? 0,
        lastErrorPresent: Boolean(info.last_error_message),
        hasSecret: Boolean(deriveTelegramWebhookSecret(botToken)),
      };
    } catch (error) {
      console.error('[health] webhook status failed:', error?.message || 'unknown error');
    }

    return res.status(200).json({
      status: 'ok',
      paths: {
        health: '/api/health',
        telegram: '/api/telegram',
        webhook: '/webhook',
        stripe: '/api/stripe-webhook',
      },
      webhook,
    });
  };
}

module.exports = createHealthHandler({ bot, botToken: BOT_TOKEN });
module.exports.createHealthHandler = createHealthHandler;

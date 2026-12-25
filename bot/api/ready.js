'use strict';

const { pool } = require('./_init');
const { redis } = require('../src/redis');

function createReadyHandler(dependencies) {
  return async (_req, res) => {
    const [database, cache] = await Promise.allSettled([
      dependencies.pool.query('SELECT 1'),
      dependencies.redis ? dependencies.redis.ping() : Promise.resolve('disabled'),
    ]);
    if (database.status === 'rejected') {
      console.error('[ready] database probe failed:', database.reason?.message || 'unknown error');
    }
    if (dependencies.redis && cache.status === 'rejected') {
      console.error('[ready] Redis probe failed:', cache.reason?.message || 'unknown error');
    }
    const checks = {
      database: database.status === 'fulfilled' ? 'ready' : 'unavailable',
      redis: !dependencies.redis ? 'disabled' : cache.status === 'fulfilled' ? 'ready' : 'unavailable',
    };
    const ready = checks.database === 'ready' && checks.redis !== 'unavailable';

    return res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      service: 'n3mak-bot',
      checks,
      time: new Date().toISOString(),
    });
  };
}

module.exports = createReadyHandler({ pool, redis });
module.exports.createReadyHandler = createReadyHandler;

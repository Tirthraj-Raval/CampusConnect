const { createRedis } = require('../../config/redis');
let client;
async function connection() {
  if (!client) client = createRedis('cache');
  if (client.status === 'wait') await client.connect();
  return client;
}
const prefix = () => (process.env.REDIS_PREFIX || 'campusconnect') + ':cache:';
module.exports = {
  async get(key) { const value = await (await connection()).get(prefix() + key); return value === null ? null : JSON.parse(value); },
  async set(key, value, ttlSeconds = 60) {
    if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1) throw new Error('Cache TTL must be positive');
    await (await connection()).set(prefix() + key, JSON.stringify(value), 'EX', ttlSeconds);
  },
  async remove(key) { await (await connection()).del(prefix() + key); },
};

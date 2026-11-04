const Redis = require('ioredis');
const { createClient } = require('redis');
const { required } = require('./environment');
const clients = new Set();
function createRedis(label, worker = false) {
  const client = new Redis(required('REDIS_URL'), {
    lazyConnect: true, maxRetriesPerRequest: worker ? null : 1,
    enableOfflineQueue: worker, connectTimeout: 10000,
  });
  client.on('error', () => console.warn('[redis] ' + label + ' connection error'));
  clients.add(client);
  return client;
}
function createSessionClient() {
  const client = createClient({ url: required('REDIS_URL'), disableOfflineQueue: true,
    socket: { connectTimeout: 10000 } });
  client.on('error', () => console.warn('[redis] session connection error'));
  return client;
}
async function closeRedis() {
  await Promise.all([...clients].map(async client => {
    if (client.status !== 'ready') { client.disconnect(); return; }
    try { await client.quit(); } catch { client.disconnect(); }
  }));
  clients.clear();
}
module.exports = { createRedis, createSessionClient, closeRedis };

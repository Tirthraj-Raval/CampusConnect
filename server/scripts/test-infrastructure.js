process.env.ENV_FILE = require('path').join(__dirname, 'no-env-file');
// Uses only local Redis/Azurite, never reads .env or connects to Postgres.
process.env.REDIS_URL = 'redis://127.0.0.1:6380';
process.env.REDIS_PREFIX = 'campusconnect-test-' + Date.now();
process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
process.env.AZURE_STORAGE_CONTAINER = 'campusconnect-test';
process.env.NODE_ENV = 'test';
const assert = require('node:assert/strict');
const { RedisStore } = require('connect-redis');
const { Worker, QueueEvents } = require('bullmq');
const { createSessionClient, createRedis, closeRedis } = require('../config/redis');
const { getQueue, closeQueue, queueName, prefix } = require('../queues');
const storage = require('../services/storage');
const cache = require('../services/cache');
const key = 'certificates/test-' + Date.now() + '.pdf';
let sessions, worker, events;
const timer = setTimeout(() => { console.error('Infrastructure check timed out'); process.exit(1); }, 30000);
async function main() {
  sessions = createSessionClient(); await sessions.connect();
  const options = { client: sessions, prefix: process.env.REDIS_PREFIX + ':session:' };
  const store = new RedisStore(options);
  await new Promise((resolve,reject) => store.set('test', { cookie: { maxAge: 60000 }, passport: { user: { id: 'test' } } }, error => error ? reject(error) : resolve()));
  await sessions.close();
  sessions = createSessionClient(); await sessions.connect();
  const restoredStore = new RedisStore({ ...options, client: sessions });
  const restored = await new Promise((resolve,reject) => restoredStore.get('test', (error,value) => error ? reject(error) : resolve(value)));
  assert.equal(restored.passport.user.id, 'test');
  await new Promise((resolve,reject) => restoredStore.destroy('test', error => error ? reject(error) : resolve()));
  await cache.set('example', { ok: true }, 60); assert.deepEqual(await cache.get('example'), { ok: true }); await cache.remove('example');
  await storage.initializeStorage(); await storage.uploadBuffer(key, Buffer.from('%PDF-test'), 'application/pdf');
  const blob = await storage.download(key); const chunks = []; for await (const chunk of blob.readableStreamBody) chunks.push(chunk);
  assert.equal(Buffer.concat(chunks).toString(), '%PDF-test');
  worker = new Worker(queueName, async job => ({ name: job.name }), { connection: createRedis('test-worker', true), prefix: prefix() });
  events = new QueueEvents(queueName, { connection: createRedis('test-events', true), prefix: prefix() });
  await events.waitUntilReady();
  const job = await getQueue().add('ping', {});
  assert.deepEqual(await job.waitUntilFinished(events, 10000), { name: 'ping' });
  console.log('PASS: persisted sessions, cache, Blob upload/download and queue worker');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
  if (worker) await worker.close(); if (events) await events.close();
  if (sessions?.isOpen) await sessions.close();
  await storage.remove(key).catch(() => {});
  await closeQueue(); await closeRedis(); clearTimeout(timer);
});

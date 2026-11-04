require('../config/environment');
const { Worker } = require('bullmq');
const { createRedis, closeRedis } = require('../config/redis');
const { queueName, prefix } = require('./index');
const { auditInfrastructure } = require('../services/audit');
const worker = new Worker(queueName, async job => {
  if (job.name !== 'ping') throw new Error('Unknown job: ' + job.name);
  return { ok: true };
}, { connection: createRedis('worker', true), prefix: prefix(), concurrency: 2 });
worker.on('ready', () => auditInfrastructure('worker-ready'));
worker.on('error', () => console.error('[worker] connection error'));
worker.on('failed', job => console.warn('[worker] job failed', job?.id));
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  const timer = setTimeout(() => process.exit(1), 15000); timer.unref();
  await worker.close(); await closeRedis(); clearTimeout(timer);
}
process.on('SIGTERM', stop); process.on('SIGINT', stop);

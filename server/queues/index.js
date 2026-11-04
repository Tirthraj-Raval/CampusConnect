const { Queue } = require('bullmq');
const { createRedis } = require('../config/redis');
const queueName = 'infrastructure';
const prefix = () => (process.env.REDIS_PREFIX || 'campusconnect') + ':jobs';
let queue;
function getQueue() {
  if (!queue) {
    queue = new Queue(queueName, { connection: createRedis('queue'), prefix: prefix(),
    defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: { count: 100 }, removeOnFail: { count: 100 } } });
    queue.on('error', () => console.warn('[queue] connection error'));
  }
  return queue;
}
async function closeQueue() { if (queue) await queue.close(); }
module.exports = { getQueue, closeQueue, queueName, prefix };

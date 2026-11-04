const path = require('path');
process.env.ENV_FILE = path.join(__dirname, '../.env.local');
require('../config/environment');
const target = process.argv[2];
if (!['api', 'worker'].includes(target)) throw new Error('Choose api or worker');
require(target === 'api' ? '../src/index' : '../queues/worker');

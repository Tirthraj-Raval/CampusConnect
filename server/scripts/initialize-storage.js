require('../config/environment');
require('../services/storage').initializeStorage().then(() => console.log('Blob container ready')).catch(() => { console.error('Blob initialization failed'); process.exitCode = 1; });

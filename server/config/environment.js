const path = require('path');
require('dotenv').config({ path: process.env.ENV_FILE || path.join(__dirname, '../.env') });
function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(name + ' is required');
  return value;
}
module.exports = { required };

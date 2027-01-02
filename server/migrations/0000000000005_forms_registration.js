const { readSql } = require('./support/sql');
exports.up = pgm => pgm.sql(readSql('06_forms_registration.sql'));
exports.down = false;

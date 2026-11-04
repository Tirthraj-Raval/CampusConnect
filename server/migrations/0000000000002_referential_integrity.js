const { readSql } = require('./support/sql');
exports.up = pgm => pgm.sql(readSql('02_referential_integrity.sql'));
exports.down = false;

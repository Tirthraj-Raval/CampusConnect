const { readSql } = require('./support/sql');
exports.up = pgm => pgm.sql(readSql('05_committee_audit.sql'));
exports.down = false;

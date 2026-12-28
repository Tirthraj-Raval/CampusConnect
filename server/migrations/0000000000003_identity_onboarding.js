const { readSql } = require('./support/sql');
exports.up = pgm => pgm.sql(readSql('04_identity_onboarding.sql'));
exports.down = false;

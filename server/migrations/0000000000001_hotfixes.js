const { readSql } = require('./support/sql');
exports.up = pgm => pgm.sql(readSql('01_hotfixes.sql'));
exports.down = false;

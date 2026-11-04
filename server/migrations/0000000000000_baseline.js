const { readSql } = require('./support/sql');
exports.up = pgm => {
  const sql = readSql('00_baseline.sql');
  const sequences = [...sql.matchAll(/nextval[(]'([a-z_]+)'::regclass[)]/g)].map(match => match[1]);
  for (const name of new Set(sequences)) pgm.sql('CREATE SEQUENCE public.' + name);
  pgm.sql(sql);
};
exports.down = false;

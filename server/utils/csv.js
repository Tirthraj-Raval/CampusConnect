// CSV built in memory for downloads. Writing to a fixed file on disk (the old
// way) let two clubs exporting at the same moment receive each other's file.
//
// Every cell is quoted, and text starting with = + - @ (or a tab / carriage
// return) gets a leading apostrophe, so a student who names themselves
// "=HYPERLINK(...)" cannot run a formula on the club's computer when the
// export is opened in Excel or Sheets.
function cell(value) {
  if (value == null) return '""';
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

/** columns: [{ key, title }]. Returns CSV text with a BOM so Excel reads UTF-8 names. */
function toCsv(columns, rows) {
  const lines = [columns.map((c) => cell(c.title)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => cell(row[c.key])).join(','));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function sendCsv(res, filename, columns, rows) {
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${filename.replace(/[^\w.-]/g, '_')}"`);
  res.set('Cache-Control', 'no-store');
  res.send(toCsv(columns, rows));
}

module.exports = { toCsv, sendCsv, cell };

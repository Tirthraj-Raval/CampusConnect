function certificateUrl(value) {
  if (!value || !value.startsWith('blob:')) return value;
  const base = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/$/, '');
  return base + '/api/files/' + value.slice(5).split('/').map(encodeURIComponent).join('/');
}
function withCertificateUrl(row) { return { ...row, certificate_url: certificateUrl(row.certificate_url) }; }
module.exports = { certificateUrl, withCertificateUrl };

// Phase 1 service boundary. Durable audit records arrive with committee/audit work.
// Do not use this diagnostic logger as a substitute for the future audit table.
function auditInfrastructure(action, fields = {}) {
  console.info(JSON.stringify({ component: 'infrastructure', action, ...fields, at: new Date().toISOString() }));
}
module.exports = { auditInfrastructure };

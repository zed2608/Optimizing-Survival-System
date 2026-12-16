// The report presents actual API values. Null/unknown stays unavailable, not an assumed zero.
const display = (value) => value == null || value === '' ? 'Not recorded' : String(value)
const list = (value) => Array.isArray(value) && value.length ? value.join('; ') : 'Not recorded'

export function reportRows(report) {
  const w = report?.what_when_where ?? {}
  const c = w.campaign ?? {}
  const s = report?.survival?.summary
  const t = report?.survival?.threshold
  const cut = report?.aging?.cut_and_replace
  const checked = Number(s?.points_checked ?? 0)
  const hasObservations = Number.isFinite(checked) && checked > 0
  const monitoringStatus = hasObservations
    ? 'Field observations recorded for confirmed blocks'
    : report?.survival?.reason ?? 'No field observations recorded for confirmed blocks'
  return [
    ['Campaign', 'Plan ID', display(report?.plan_id)],
    ['Campaign', 'Name', display(c.name)],
    ['Campaign', 'Responsible unit', display(c.unit)],
    ['Campaign', 'Planting start (planned)', display(c.start)],
    ['Campaign', 'Planting end (planned)', display(c.end)],
    ['Campaign', 'Purpose', display(w.purpose)],
    ['Campaign', 'Layout', display(w.layout_mode)],
    ['Campaign', 'Species', list(w.species)],
    ['Campaign', 'Barangays', list(w.barangays)],
    ['Planting', 'Trees requested', display(w.trees_requested)],
    ['Planting', 'Trees assigned in plan', display(w.trees_planned)],
    ['Planting', 'Trees confirmed planted', display(w.trees_confirmed_planted)],
    ['Survival', 'Monitoring status', monitoringStatus],
    ['Survival', 'Confirmed blocks checked', display(s?.points_checked)],
    ['Survival', 'Confirmed blocks not yet checked', display(s?.points_not_yet_checked)],
    ['Survival', 'Trees alive (latest recorded checks)', display(hasObservations ? s.trees_alive_latest : null)],
    ['Survival', 'Trees dead (latest recorded checks)', display(hasObservations ? s.trees_dead_latest : null)],
    ['Survival', 'Provisional threshold (%)', display(t?.threshold_pct)],
    ['Survival', 'Measured rate at threshold round (%)', display(hasObservations ? t?.measured_pct : null)],
    ['Survival', 'Threshold evaluation', !hasObservations || t?.met == null ? 'Not evaluated' : t.met ? 'Met for checked blocks' : 'Below threshold for checked blocks'],
    ['Survival', 'Threshold coverage', hasObservations ? (t?.note ?? 'Coverage not recorded') : 'No confirmed monitoring data'],
    ['Survival', 'Threshold basis', t?.basis ?? 'Not recorded'],
    ['Survival', 'Replacement events', display(s?.replacement_events)],
    ['Long-term', 'Recorded trees cut', display(cut?.trees_cut_total)],
    ['Long-term', 'Required replacement seedlings', display(cut?.replacement_seedlings_required_total)],
    ['Long-term', 'Monitoring note', display(report?.aging?.note)],
    ['Report', 'Generated at (UTC)', display(report?.generated_at)],
  ]
}

// Excel/Sheets-compatible CSV; neutralize formula injection from user-entered campaign names.
function csvCell(value) {
  let text = String(value ?? '')
  if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
export function reportCsv(report) {
  return '\uFEFF' + [['Section', 'Field', 'Value'], ...reportRows(report)].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

// Filters apply only to the disjoint allocation breakdown, not the campaign-wide
// request or survival threshold. Unknown barangays remain selectable.
export const barangayLabel = (value) => value ?? 'Barangay not recorded'
export const barangayKey = (value) => JSON.stringify(value ?? null)
export function filterAllocations(rows, species = '', barangay = '') {
  return rows.filter((r) => (!species || String(r.species_id) === species) &&
    (!barangay || barangayKey(r.barangay) === barangay))
}
export function allocationTotals(rows) {
  return {
    assigned: rows.reduce((sum, r) => sum + r.trees_assigned, 0),
    confirmed: rows.length && rows.every((r) => r.trees_confirmed_planted != null)
      ? rows.reduce((sum, r) => sum + r.trees_confirmed_planted, 0) : null,
  }
}
export function allocationCsv(report, rows) {
  const headers = ['Plan ID', 'Generated at (UTC)', 'Barangay', 'Species ID', 'Species', 'Trees assigned', 'Trees confirmed planted']
  const data = rows.map((r) => [report.plan_id, display(report.generated_at), barangayLabel(r.barangay),
    r.species_id, r.species, r.trees_assigned, display(r.trees_confirmed_planted)])
  return '\uFEFF' + [headers, ...data].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

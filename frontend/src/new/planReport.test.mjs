import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reportRows, reportCsv } from './planReport.js'
const base = { plan_id: 'P1', what_when_where: { campaign: { name: '=2+2', unit: 'A, B' }, trees_requested: 50, trees_planned: 35, trees_confirmed_planted: 0, species: ['Narra'], barangays: ['Maly'] }, survival: { available: false, reason: 'No confirmed planting' }, aging: { note: 'No long-term data' } }
const row = (report, label) => reportRows(report).find(([, key]) => key === label)[2]
test('reports requested, assigned and confirmed planted separately; absent survival is not zero', () => {
  assert.equal(row(base, 'Trees requested'), '50')
  assert.equal(row(base, 'Trees assigned in plan'), '35')
  assert.equal(row(base, 'Trees confirmed planted'), '0')
  assert.equal(row(base, 'Trees alive (latest recorded checks)'), 'Not recorded')
  assert.equal(row(base, 'Threshold evaluation'), 'Not evaluated')
})
test('no observed checks does not show an assumed survival count', () => {
  const r = { ...base, survival: { summary: { points_checked: 0, trees_alive_latest: 0, trees_dead_latest: 0 }, threshold: { measured_pct: null, met: null } } }
  assert.equal(row(r, 'Trees alive (latest recorded checks)'), 'Not recorded')
  assert.equal(row(r, 'Measured rate at threshold round (%)'), 'Not recorded')
})
test('CSV quotes commas and blocks spreadsheet formula injection', () => {
  const csv = reportCsv(base)
  assert.ok(csv.includes('"Name","\'=2+2"'))
  assert.ok(csv.includes('"Responsible unit","A, B"'))
  assert.ok(csv.includes('"Trees requested","50"'))
})

test('zero checked blocks are not described as available field observations', () => {
  const report = { ...base, survival: { summary: { points_checked: 0, points_not_yet_checked: 3, trees_alive_latest: 0, trees_dead_latest: 0 } } }
  assert.equal(row(report, 'Monitoring status'), 'No field observations recorded for confirmed blocks')
  assert.equal(row(report, 'Trees alive (latest recorded checks)'), 'Not recorded')
  assert.equal(row(report, 'Trees dead (latest recorded checks)'), 'Not recorded')
})
test('positive checked block count distinguishes actual observation from absent checks', () => {
  const report = { ...base, survival: { summary: { points_checked: 1, trees_alive_latest: 8, trees_dead_latest: 2 } } }
  assert.equal(row(report, 'Monitoring status'), 'Field observations recorded for confirmed blocks')
  assert.equal(row(report, 'Trees alive (latest recorded checks)'), '8')
  assert.equal(row(report, 'Trees dead (latest recorded checks)'), '2')
})
test('missing plan ID is represented as unrecorded instead of an empty UI cell', () => {
  assert.equal(row({ ...base, plan_id: null }, 'Plan ID'), 'Not recorded')
})

test('a stale positive threshold result is suppressed when no blocks were checked', () => {
  const report = { ...base, survival: { summary: { points_checked: 0 }, threshold: { threshold_pct: 70, measured_pct: 100, met: true, note: 'Stale coverage' } } }
  assert.equal(row(report, 'Threshold evaluation'), 'Not evaluated')
  assert.equal(row(report, 'Measured rate at threshold round (%)'), 'Not recorded')
  assert.equal(row(report, 'Threshold coverage'), 'No confirmed monitoring data')
  assert.equal(row(report, 'Provisional threshold (%)'), '70')
})
test('incomplete campaign report payload is displayed without crashing', () => {
  const rows = reportRows({ plan_id: 'P2' })
  assert.ok(rows.some(([, key, value]) => key === 'Plan ID' && value === 'P2'))
  assert.equal(row({}, 'Trees requested'), 'Not recorded')
  assert.equal(row({}, 'Threshold evaluation'), 'Not evaluated')
})
test('unparseable checked-block count cannot imply field observations', () => {
  const report = { ...base, survival: { summary: { points_checked: 'unknown', trees_alive_latest: 5 } } }
  assert.equal(row(report, 'Monitoring status'), 'No field observations recorded for confirmed blocks')
  assert.equal(row(report, 'Trees alive (latest recorded checks)'), 'Not recorded')
})

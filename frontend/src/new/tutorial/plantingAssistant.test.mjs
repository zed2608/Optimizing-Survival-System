import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answerPlantingQuestion as answer } from './plantingAssistant.js'
const species = { status: 'ok', data: { species: [
  { species_id: 1, common_name: 'Narra', scientific_name: 'Pterocarpus indicus', planting_months: '5;6;7', elev_min_m: 0, elev_max_m: 600, max_slope_pct: 30, season: { status: 'partly' } },
  { species_id: 2, common_name: 'Molave', scientific_name: 'Vitex parviflora', planting_months: null },
] }}
test('answers from recorded species fields and current window', () => {
  const result = answer('When can I plant Narra?', species)
  assert.match(result.text, /May, June, July/)
  assert.match(result.text, /0–600 m/)
  assert.match(result.text, /Partly in season/)
  assert.match(result.source, /\/species/)
  assert.equal(result.scope, 'species-records')
  assert.deepEqual(result.sources, [{ kind: 'api', label: 'Narra', ref: '/species/1' }])

})
test('scientific name and missing fields', () => {
  assert.match(answer('Tell me about Vitex parviflora', species).text, /Best planting months: not recorded/)
})
test('does not match parts of words or guess unknown species', () => {
  assert.match(answer('narrative', species).text, /could not identify/)
  assert.match(answer('Narra and Molave', species).text, /more than one/)
})
test('uses loaded dataset count and distinguishes offline', () => {
  assert.match(answer('How many species are there?', species).text, /2 species/)
  assert.match(answer('How many species?', { status: 'wait' }).text, /unavailable/)
  assert.match(answer('How many native species?', species).text, /could not identify/)
  assert.match(answer('How many species are in season?', species).text, /unavailable/)
  const seasonal = { status: 'ok', data: { species: [{ season: { status: 'in_season' } }, { season: { status: 'partly' } }] } }
  assert.match(answer('How many species are in season?', seasonal).text, /1 of 2 species are fully in season/)
})
test('counts block trees rather than block locations', () => {
  const plan = { layout_mode: 'blocks', plan: [{ species_id: 1, species: 'Narra', trees_planned: 5 }, { species_id: 2, species: 'Molave', trees_planned: 3 }] }
  assert.match(answer('Summarize my planting plan', species, plan).text, /8 planned tree\(s\) across 2 block/)
  assert.match(answer('How many trees in my plan?', species, { layout_mode: 'blocks', plan: [{ species_id: 1 }] }).text, /complete tree counts/)
  assert.match(answer('How many trees in my plan?', species).text, /No planting plan/)
  const denied = answer('How many trees in my plan?', species)
  assert.equal(denied.scope, 'loaded-plan-denied')
  assert.deepEqual(denied.sources, [{ kind: 'scope', label: 'No plan is loaded', ref: 'no-plan' }])

})
test('counts individual points without inferring survival', () => {
  const plan = { layout_mode: 'spaced', plan: [{ species_id: 1 }, { species_id: 1 }] }
  assert.match(answer('How many trees in my plan?', species, plan).text, /2 planned tree/)
  assert.match(answer('How many trees survived in my plan?', species, plan).text, /dated field observations/)
})
test('declines site recommendations without selected-location calculation', () => {
  assert.match(answer('Where should Narra be planted?', species).text, /selected location/)
})

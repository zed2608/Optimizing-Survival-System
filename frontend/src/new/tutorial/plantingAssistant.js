import { monthsTextFull, parseMonths, SEASON_WORDS } from '../season.js'

const normalized = (value) => String(value ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const has = (text, word) => word && (' ' + text + ' ').includes(' ' + word + ' ')
const reply = (text, source = '', scope = 'out-of-scope', sources = []) => ({ text, source, scope, sources })
const speciesSource = 'System species records (/species). Recorded ranges are screening guidance, not field validation.'
const planSource = 'Currently loaded planting plan. Planned counts are not planted or surviving trees.'
export const ASSISTANT_SCOPE = {
  title: 'Local, read-only scope',
  allowed: 'Recorded species fields and the currently loaded planting plan only.',
  denied: 'No login data, external knowledge, site access outside the selected location, or survival inference.',
}
const available = (n) => typeof n === 'number' && Number.isFinite(n)

// Deliberately bounded, local lookup. It neither generates new ecological recommendations nor transmits questions.
export function answerPlantingQuestion(question, speciesApi, plan) {
  const q = normalized(question)
  const species = speciesApi?.status === 'ok' && Array.isArray(speciesApi.data?.species) ? speciesApi.data.species : null
  if (!q) return reply('Enter a question about a species, its planting season, or the loaded planting plan.')

  if (/\b(surviv\w*|mortality|alive|dead|guarantee|guaranteed)\b/.test(q)) {
    return reply('Suitability and planned trees do not establish actual survival or guarantee survival. Survival requires dated field observations of planted trees. Use the survival monitoring view to inspect available observations.', 'System methodology and survival-monitoring workflow.', 'system-disclosure', [{ kind: 'system', label: 'Survival monitoring workflow', ref: '/survival-checks' }])
  }

  if (/\b(plan|planned|allocation|allocated|assigned)\b/.test(q) && /\b(how many|count|total|summary|summarize|species|trees|allocated|assigned)\b/.test(q)) {
    if (!Array.isArray(plan?.plan)) return reply('No planting plan is currently loaded. Create or open a saved plan first.', 'Loaded-plan access boundary.', 'loaded-plan-denied', [{ kind: 'scope', label: 'No plan is loaded', ref: 'no-plan' }])
    const blocks = plan.layout_mode === 'blocks'
    if (blocks && plan.plan.some((item) => !Number.isInteger(item.trees_planned) || item.trees_planned < 1)) {
      return reply('This block plan does not have complete tree counts, so I cannot report a reliable total.', planSource)
    }
    const bySpecies = new Map()
    for (const item of plan.plan) {
      const name = item.species || species?.find((s) => s.species_id === item.species_id)?.common_name || `Species ID ${item.species_id}`
      bySpecies.set(name, (bySpecies.get(name) || 0) + (blocks ? item.trees_planned : 1))
    }
    const total = [...bySpecies.values()].reduce((sum, count) => sum + count, 0)
    const breakdown = [...bySpecies].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name}: ${count}`).join('; ')
    return reply(`The loaded plan contains ${total} planned tree(s) across ${plan.plan.length} ${blocks ? 'block(s)' : 'assigned point(s)'} and ${bySpecies.size} species.${breakdown ? ' ' + breakdown + '.' : ''}`, planSource, 'loaded-plan', [{ kind: 'plan', label: 'Currently loaded planting plan', ref: plan.plan_id ? `/plans/${plan.plan_id}` : 'in-memory loaded plan' }])
  }

  if (/\b(where|which site|which barangay|best site|best location|recommend|suitable for|suitability score)\b/.test(q)) {
    return reply('A site-specific recommendation requires a selected location and the suitability/matching workflow. I cannot infer suitability from a species name or its planting months alone. Select an area or point on the map to obtain the system’s calculated results.')
  }

  if (!species) return reply('The species records are unavailable or still loading. Try again once the API is connected.')
  if (/\b(how many|count|total|number of)\b/.test(q) && /\bspecies\b/.test(q) && /\bin season\b/.test(q)) {
    if (species.some((s) => !s.season)) return reply('The current planting-window status is unavailable for some species.', speciesSource)
    const count = species.filter((s) => s.season.status === 'in_season').length
    return reply(`${count} of ${species.length} species are fully in season for the current planting window. This is not a site-suitability count.`, speciesSource, 'species-records', [{ kind: 'api', label: 'Species records and planting window', ref: '/species?start=&end=&season_filter=' }])
  }
  if (/^(how many species( are there| are in the dataset| are in the loaded dataset)?|count species|total species|number of species( in the dataset)?)$/.test(q)) {
    return reply(`The loaded dataset contains ${species.length} species.`, speciesSource, 'species-records', [{ kind: 'api', label: 'Species records', ref: '/species' }])
  }

  const matches = species.filter((s) => [s.common_name, s.scientific_name].some((name) => has(q, normalized(name))))
  if (matches.length > 1) return reply(`I found more than one species: ${matches.map((s) => s.common_name).join(', ')}. Please ask about one species using its full common or scientific name.`, speciesSource)
  if (matches.length === 1) {
    const s = matches[0]
    const months = parseMonths(s.planting_months)
    const elevation = available(s.elev_min_m) && available(s.elev_max_m) ? `${s.elev_min_m}–${s.elev_max_m} m` : 'not recorded'
    const slope = available(s.max_slope_pct) ? `${s.max_slope_pct}%` : 'not recorded'
    const season = s.season ? SEASON_WORDS[s.season.status]?.word : null
    return reply(`${s.common_name} (${s.scientific_name || 'scientific name not recorded'}). Best planting months: ${months ? monthsTextFull([...new Set(months)].sort((a, b) => a - b)) : 'not recorded'}.${season ? ' For your current planting window: ' + season + '.' : ''} Recorded elevation range: ${elevation}. Maximum recorded slope: ${slope}.`, speciesSource, 'species-records', [{ kind: 'api', label: s.common_name, ref: `/species/${s.species_id}` }])
  }

  return reply('I could not identify a supported question or a species in the loaded records. Try “When can I plant Narra?”, “How many species are in the dataset?”, or “Summarize my planting plan.” Use a full common or scientific name. I do not answer general questions outside these records.')
}

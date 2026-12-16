import Icon from './Icon.jsx'
import HelpTip from './HelpTip.jsx'
import { BEST_MONTHS_NOTE, monthsTextFull, SEASON_WORDS } from './season.js'

// The season of one species for the chosen dates: a badge with words and a symbol.
// `season` is the season object of the API. Full names remain in optional explanatory text.
export default function SeasonBadge({ season, strip = true, best = strip, className = '' }) {
  if (!season) return null
  const w = SEASON_WORDS[season.status] ?? SEASON_WORDS.unknown
  return (
    <span className={`nw-season-wrap ${className}`}>
      <span className={`nw-season nw-season-${season.status}`}>
        <Icon name={w.glyph} size={14} /> {w.word}
      </span>
      {strip && (
        <HelpTip label="Planting months, spelled out">
          {season.species_months.length ? `Planting months: ${monthsTextFull(season.species_months)}.` : 'No planting months are recorded for this species.'}{' '}
          {season.window_months.length ? `Your dates cover ${monthsTextFull(season.window_months)}.` : null}
        </HelpTip>
      )}
      {best && season.status === 'out_of_season' && <span className="nw-bestmonths">Best months: {monthsTextFull(season.species_months)}</span>}
    </span>
  )
}

// The same in full sentences, for the species detail ("Why this score?").
export function SeasonDetail({ season }) {
  if (!season) return null
  const w = SEASON_WORDS[season.status] ?? SEASON_WORDS.unknown
  return (
    <div className="nw-seasondetail">
      <h4>Planting window</h4>
      <p>
        <span className={`nw-season nw-season-${season.status}`}>
          <Icon name={w.glyph} size={14} /> {w.word}
        </span>
      </p>
      <p>
        {season.species_months.length ? `Planting months: ${monthsTextFull(season.species_months)}.` : 'No planting months are recorded for this species, so its season is not guessed.'} Your dates cover{' '}
        {monthsTextFull(season.window_months)}
        {season.months_in_window.length ? `; ${monthsTextFull(season.months_in_window)} can be planted.` : '.'}
      </p>
      <p className="muted">{BEST_MONTHS_NOTE}</p>
    </div>
  )
}

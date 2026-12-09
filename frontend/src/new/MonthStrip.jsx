import { MONTH_FULL, MONTH_SHORT, monthsText } from './season.js'

// Twelve small cells. `filled` = the months a species can be planted (cell filled); `ring` = the months of the planting window (cell ringed).
// The meaning is also given in words for screen readers, so colour is never the only signal.
//
// Both sizes use unambiguous three-letter month labels; compact rows wrap when necessary.
export default function MonthStrip({ filled = null, ring = null, size = 'small', label = '', tourId }) {
  const f = new Set(filled ?? [])
  const r = new Set(ring ?? [])
  const parts = []
  if (filled !== null) parts.push(`Planting months: ${monthsText([...f].sort((a, b) => a - b))}.`)
  if (ring !== null) parts.push(`Your dates cover: ${monthsText([...r].sort((a, b) => a - b))}.`)
  const glyphs = MONTH_SHORT
  return (
    <span className={`nw-months nw-months-${size}`} role="img" aria-label={label || parts.join(' ')} data-tour={tourId}>
      {glyphs.map((l, i) => (
        <span key={i} className={`nw-mo ${f.has(i + 1) ? 'is-filled' : ''} ${r.has(i + 1) ? 'is-ring' : ''}`} title={MONTH_FULL[i]} aria-hidden="true">
          {l}
        </span>
      ))}
    </span>
  )
}

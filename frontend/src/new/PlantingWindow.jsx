import { useState } from 'react'
import { addDays, bestSeasonWindow, formatSpan, MAX_DAYS, MONTH_SHORT, parseMonths, windowMonths } from './season.js'

// Step 3: the planting window (start and end date), the 12-month strip of the months it covers, the
// button that jumps to the next planting season (the best window of NEXT_SEASON_DAYS days that starts today or later).
export default function PlantingWindow({ win, species }) {
  const [jumped, setJumped] = useState('')
  const months = windowMonths(win.applied.start, win.applied.end)
  const startMonth = months.length ? MONTH_SHORT[months[0] - 1] : null
  const endMonth = months.length ? MONTH_SHORT[months[months.length - 1] - 1] : null
  const monthRange = startMonth && endMonth
    ? (startMonth === endMonth ? startMonth : `${startMonth} - ${endMonth}`)
    : 'None selected'
  const list = species.status === 'ok' ? species.data.species : null

  const jump = () => {
    if (!list) return
    const best = bestSeasonWindow(list.map((s) => parseMonths(s.planting_months)), win.today)
    win.setRange(best.start, best.end)
    setJumped(`Set to ${formatSpan(best.start, best.end)}: ${best.count} of ${best.total} species in season`)
  }

  return (
    <div>
      <p className="nw-hint">Choose the dates when planting is planned. Compare the highlighted months with each species’ recommended planting season.</p>
      <div className="nw-dates" data-tour="s-dates">
        <div>
          <label className="nw-label" htmlFor="nw-start">
            Planting start
          </label>
          <input id="nw-start" type="date" className="nw-input" min={win.today} value={win.raw.start} aria-invalid={!!win.error} aria-describedby={win.error ? 'nw-window-error' : undefined} onChange={(e) => { setJumped(''); win.setStart(e.target.value) }} />
        </div>
        <div>
          <label className="nw-label" htmlFor="nw-end">
            Planting end
          </label>
          <input
            id="nw-end"
            type="date"
            className="nw-input"
            min={win.raw.start || win.today}
            max={win.raw.start ? addDays(win.raw.start, MAX_DAYS - 1) : undefined}
            value={win.raw.end}
            aria-invalid={!!win.error}
            aria-describedby={win.error ? 'nw-window-error' : undefined}
            onChange={(e) => { setJumped(''); win.setEnd(e.target.value) }}
          />
        </div>
      </div>
      {win.error && (
        <p id="nw-window-error" className="nw-error" role="alert">
          {win.error}
        </p>
      )}
      <div className="nw-month-range" data-tour="s-months">
        <span className="nw-month-range-label">Planting months</span>
        <strong>{monthRange}</strong>
      </div>
      <button type="button" className="nw-btn nw-btn-wide" onClick={jump} disabled={!list} data-tour="s-jump">
        Jump to the next planting season
      </button>
      <p className="nw-hint nw-jumped" role="status">
        {jumped}
      </p>
    </div>
  )
}

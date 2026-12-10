import { useMemo, useState } from 'react'
import Icon from './Icon.jsx'
import HelpTip from './HelpTip.jsx'
import { ErrorBox, Loading } from '../v2/components/Status.jsx'
import { useApi } from '../v2/useApi.js'
import { apiPost } from './apiPost.js'
import { formatDay } from './season.js'

import { ROUND_WORDS, STATE_WORDS, STATE_ICON, STATUS_WORDS, CAUSE_WORDS, CUT_ORIGIN_WORDS, CUT_REASON_WORDS, DENR_RATIOS } from './survivalLabels.js'

export function Schedule({ rows }) {
  return (
    <ul className="nw-counts nw-pcounts" aria-label="Monitoring schedule">
      {rows.map((r) => (
        <li key={r.round_label}>
          <Icon name={STATE_ICON[r.state]} /> {ROUND_WORDS[r.round_label] ?? r.round_label}: <strong>{STATE_WORDS[r.state]}</strong>
          {r.state !== 'done' && <span className="muted"> (due {formatDay(r.due_date, true)})</span>}
        </li>
      ))}
    </ul>
  )
}

// The panel's "survival threshold" ask: is this plan meeting the benchmark rate (currently 85% at 1 year - DENR's own
// National Greening Program requirement, used here as a provisional starting point; see GET /plans/{id}/survival's
// `threshold.basis`), shown plainly with the caveat that it's not yet confirmed for this project's own species and sites.
export function ThresholdLine({ t }) {
  if (!t) return null
  const label = ROUND_WORDS[t.round_label] ?? t.round_label
  return (
    <p className={`nw-threshold ${t.met === true ? 'is-met' : t.met === false ? 'is-below' : 'is-pending'}`}>
      <Icon name={t.met === true ? 'check' : t.met === false ? 'warn' : 'calendar'} />{' '}
      {t.measured_pct == null ? (
        <>
          Survival threshold ({t.threshold_pct}% at {label}): not yet due or checked. {t.note}
        </>
      ) : (
        <>
          Survival at {label}: <strong>{t.measured_pct}%</strong> against a {t.threshold_pct}% threshold — {t.met ? 'meets it' : 'below it'}.
        </>
      )}
      <HelpTip label="About this threshold">{t.basis} It is one provisional benchmark to report against, not a measured standard for San Mateo's species or sites.</HelpTip>
    </p>
  )
}

export function LogForm({ planId, blocks, onSaved }) {
  const [pointId, setPointId] = useState(blocks[0]?.point_id ?? '')
  const [roundLabel, setRoundLabel] = useState('3_month')
  const [status, setStatus] = useState('survived')
  const [alive, setAlive] = useState('')
  const [dead, setDead] = useState('0')
  const [cause, setCause] = useState('')
  const [cut, setCut] = useState('0')
  const [cutOrigin, setCutOrigin] = useState('')
  const [cutReason, setCutReason] = useState('')
  const [observer, setObserver] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const block = blocks.find((b) => b.point_id === Number(pointId))
  const cutPreview = status === 'cut' && cutOrigin && Number(cut) > 0 ? Number(cut) * (DENR_RATIOS[cutOrigin] ?? 0) : null

  async function submit(e) {
    e.preventDefault()
    setProblem('')
    setBusy(true)
    try {
      const body = {
        plan_id: planId, point_id: Number(pointId), round_label: roundLabel, status, observer,
        trees_total: block?.trees_planted ?? 0, trees_alive: alive === '' ? 0 : Number(alive), trees_dead: dead === '' ? 0 : Number(dead),
        cause: cause || null, note: note || null,
        trees_cut: status === 'cut' ? (cut === '' ? 0 : Number(cut)) : null,
        cut_tree_origin: status === 'cut' ? cutOrigin || null : null,
        cut_reason: status === 'cut' ? cutReason || null : null,
      }
      await apiPost('/survival-checks', body)
      setNote('')
      onSaved()
    } catch (err) {
      setProblem(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="nw-survival-form" onSubmit={submit} aria-label="Log a survival check">
      <label className="nw-label" htmlFor="sv-point">
        Block
      </label>
      <select id="sv-point" className="nw-select" value={pointId} onChange={(e) => setPointId(e.target.value)}>
        {blocks.map((b) => (
          <option key={b.point_id} value={b.point_id}>
            {b.species} - {b.trees_planted} trees (point {b.point_id})
          </option>
        ))}
      </select>
      <div className="nw-row">
        <div>
          <label className="nw-label" htmlFor="sv-round">
            Round
          </label>
          <select id="sv-round" className="nw-select" value={roundLabel} onChange={(e) => setRoundLabel(e.target.value)}>
            {Object.entries(ROUND_WORDS).map(([k, w]) => (
              <option key={k} value={k}>
                {w}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="nw-label" htmlFor="sv-status">
            Status
          </label>
          <select id="sv-status" className="nw-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATUS_WORDS).map(([k, w]) => (
              <option key={k} value={k}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="nw-row">
        <div>
          <label className="nw-label" htmlFor="sv-alive">
            Trees alive{block ? ` (of ${block.trees_planted})` : ''}
          </label>
          <input id="sv-alive" className="nw-input" type="number" min="0" value={alive} onChange={(e) => setAlive(e.target.value)} />
        </div>
        <div>
          <label className="nw-label" htmlFor="sv-dead">
            Trees dead
          </label>
          <input id="sv-dead" className="nw-input" type="number" min="0" value={dead} onChange={(e) => setDead(e.target.value)} />
        </div>
      </div>
      {Number(dead) > 0 && (
        <>
          <label className="nw-label" htmlFor="sv-cause">
            Cause
          </label>
          <select id="sv-cause" className="nw-select" value={cause} onChange={(e) => setCause(e.target.value)}>
            <option value="">Choose a cause</option>
            {Object.entries(CAUSE_WORDS).map(([k, w]) => (
              <option key={k} value={k}>
                {w}
              </option>
            ))}
          </select>
        </>
      )}
      {status === 'cut' && (
        <>
          <div className="nw-row">
            <div>
              <label className="nw-label" htmlFor="sv-cut">
                Trees cut
              </label>
              <input id="sv-cut" className="nw-input" type="number" min="1" value={cut} onChange={(e) => setCut(e.target.value)} />
            </div>
            <div>
              <label className="nw-label" htmlFor="sv-cut-origin">
                Tree origin
              </label>
              <select id="sv-cut-origin" className="nw-select" value={cutOrigin} onChange={(e) => setCutOrigin(e.target.value)}>
                <option value="">Choose the origin</option>
                {Object.entries(CUT_ORIGIN_WORDS).map(([k, w]) => (
                  <option key={k} value={k}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="nw-label" htmlFor="sv-cut-reason">
            Reason for cutting
          </label>
          <select id="sv-cut-reason" className="nw-select" value={cutReason} onChange={(e) => setCutReason(e.target.value)}>
            <option value="">Choose a reason</option>
            {Object.entries(CUT_REASON_WORDS).map(([k, w]) => (
              <option key={k} value={k}>
                {w}
              </option>
            ))}
          </select>
          {cutPreview != null && (
            <p className="nw-hint">
              Required replacement seedlings: <strong>{cutPreview}</strong>
              <HelpTip label="About this figure">
                DENR Memorandum Order No. 2012-02: 100 seedlings per naturally growing tree cut, 50 per deliberately planted tree, 0 within a registered tree plantation or titled
                land for timber production. The server computes and saves the final figure.
              </HelpTip>
            </p>
          )}
        </>
      )}
      <label className="nw-label" htmlFor="sv-observer">
        Observer
      </label>
      <input id="sv-observer" className="nw-input" value={observer} onChange={(e) => setObserver(e.target.value)} placeholder="Your name" required />
      <label className="nw-label" htmlFor="sv-note">
        Note (optional)
      </label>
      <textarea id="sv-note" className="nw-input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      <button
        type="submit"
        className="btn btn-primary"
        disabled={busy || !pointId || !observer.trim() || (status === 'cut' && (!Number(cut) || !cutOrigin || !cutReason))}
      >
        {busy ? 'Saving…' : 'Save check'}
      </button>
      {problem && (
        <p className="fc-bad" role="alert">
          {problem}
        </p>
      )}
    </form>
  )
}

// Survival monitoring of one plan (round 22): the due/overdue/upcoming/done schedule per block, current status, and a form
// to log a new check. Only shown for plans made in blocks mode with at least one confirmed-planted block (the API says so in
// plain words otherwise - that is shown here, not hidden).
export default function SurvivalPanel({ planId, full = false }) {
  const [version, setVersion] = useState(0)
  const api = useApi(`/plans/${planId}/survival?v=${version}`)
  const [showForm, setShowForm] = useState(false)
  const rows = useMemo(() => (api.status === 'ok' ? api.data.blocks : []), [api])

  if (api.status === 'loading') return <Loading what="Loading survival monitoring" />
  if (api.status === 'error') {
    if (api.error.status === 400) {
      return (
        <p className="nw-hint" data-role="survival-unavailable">
          {api.error.message}
        </p>
      )
    }
    return <ErrorBox error={api.error} onRetry={api.retry} title="Could not load survival monitoring" brief />
  }
  if (api.status !== 'ok') return null
  const d = api.data
  const s = d.summary

  return (
    <div className="nw-survival" aria-label="Survival monitoring">
      <p className="muted">
        Periodic re-checks of what was actually planted, so this plan can show survival over time - 3 months, 6 months, 1 year, 5 years, and (as a placeholder, once there is anything to
        report) 10 and 50 years. <HelpTip label="About survival monitoring">Nothing here changes a score. A block with no check yet is shown as not yet checked, never assumed to have
        survived or died. A dead tree's check is kept forever; a replacement is logged as its own, separate check.</HelpTip>
      </p>
      <ul className="nw-counts nw-pcounts">
        <li>
          Checked: <strong>{s.points_checked}</strong> of {s.points_planned} planted blocks
        </li>
        <li>
          Survived: <strong>{s.points_survived}</strong>
        </li>
        <li>
          Dead: <strong>{s.points_dead}</strong>
        </li>
        {s.points_not_found > 0 && (
          <li>
            Not found: <strong>{s.points_not_found}</strong>
          </li>
        )}
        {s.replacement_events > 0 && (
          <li>
            Replanted after dying: <strong>{s.replacement_events}</strong>
          </li>
        )}
        {s.cut?.cut_events > 0 && (
          <li>
            Cut (removed): <strong>{s.cut.trees_cut_total}</strong> trees - <strong>{s.cut.replacement_seedlings_required_total}</strong> replacement seedlings required
            <HelpTip label="About this figure">{s.cut.basis}</HelpTip>
          </li>
        )}
      </ul>
      <ThresholdLine t={d.threshold} />
      <h4 className="nw-subhead">Overall schedule</h4>
      <Schedule rows={d.schedule_overall} />
      {!showForm ? (
        <button type="button" className="btn" onClick={() => setShowForm(true)}>
          Log a survival check
        </button>
      ) : (
        <LogForm
          planId={planId}
          blocks={d.blocks.map((b) => ({ point_id: b.point_id, species: b.species, trees_planted: b.trees_planted }))}
          onSaved={() => {
            setShowForm(false)
            setVersion((v) => v + 1)
          }}
        />
      )}
      <details className="nw-pdetails" open={full || undefined}>
        <summary>Blocks ({rows.length})</summary>
        <table className="nw-table">
          <thead>
            <tr>
              <th scope="col">Block</th>
              <th scope="col">Species</th>
              <th scope="col">Trees</th>
              <th scope="col">Latest check</th>
              <th scope="col">Next due</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const next = b.schedule.find((r) => r.state === 'due' || r.state === 'overdue') ?? b.schedule.find((r) => r.state === 'upcoming')
              return (
                <tr key={b.point_id}>
                  <th scope="row">{b.point_id}</th>
                  <td>{b.species}</td>
                  <td>{b.trees_planted}</td>
                  <td>{b.current ? `${STATUS_WORDS[b.current.status]} (${ROUND_WORDS[b.current.round_label] ?? b.current.round_label})` : 'Not yet checked'}</td>
                  <td>{next ? `${ROUND_WORDS[next.round_label]} - ${next.state === 'overdue' ? 'overdue' : formatDay(next.due_date, true)}` : '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </details>
    </div>
  )
}

import Callout from './ui/Callout.jsx'
import Icon from './Icon.jsx'

const VARIANTS = [
  ['baseline_hungarian', 'Baseline Hungarian'],
  ['spatial_experimental', 'Spatial adjustment · experimental'],
]

function metric(metrics, key) {
  return Number(metrics?.[key] ?? 0).toLocaleString('en-US')
}

export default function PlanComparison({
  comparison, variant, onVariant, reason, onReason, onCompare, onSave, onShowChanged,
  disabledReason, comparing, saving, error,
}) {
  const selected = comparison?.variants?.[variant]
  return (
    <section className="nw-pcard nw-compare" aria-label="Compare planting plans">
      <div className="nw-pcard-head">
        <h3>Compare planting plans</h3>
      </div>
      <p className="muted">
        Both options use the same campaign inputs and field-check snapshot. The spatial adjustment is experimental; compare its score and block coverage before choosing.
      </p>
      {!comparison ? (
        <button type="button" className="nw-btn nw-btn-go nw-btn-wide" disabled={!!disabledReason || comparing} onClick={onCompare} data-role="create-plan" data-tour="p-create" data-tour-unsafe>
          {comparing ? 'Running both options…' : 'Run comparison'}
        </button>
      ) : (
        <>
          <p className="nw-hint" role="status">
            Preview only. The map shows the selected option; nothing is saved until you choose and save it. This comparison expires in 30 minutes and cannot be saved if its input snapshot changes.
          </p>
          <div className="nw-compare-options" role="group" aria-label="Select an allocation to inspect">
            {VARIANTS.map(([id, label]) => {
              const metrics = comparison.variants[id].metrics
              return (
                <button key={id} type="button" className={`nw-btn nw-compare-option ${variant === id ? 'nw-btn-go' : ''}`} aria-pressed={variant === id} onClick={() => onVariant(id)}>
                  <strong>{label}</strong>
                  <span>{metric(metrics, 'assigned')} / {metric(metrics, 'requested')} trees assigned</span>
                  {metrics.blocks != null && <span>{metric(metrics, 'blocks')} blocks · {metric(metrics, 'coverage_pct')}% coverage</span>}
                  <span>Total match score: {Number(metrics.total_W).toFixed(2)} W</span>
                  <span>{metric(metrics, 'same_species_clustered_blocks')} blocks with nearby same-species planting</span>
                </button>
              )
            })}
          </div>
          <p className="nw-hint">
            Changed locations: {comparison.changed_count}
            {comparison.changed_blocks_truncated ? ' · Showing the first 200' : ''}
            {selected && ` · Inspecting ${selected.label}`}
          </p>
          {comparison.changed_blocks.length > 0 && (
            <ul className="nw-compare-changes" aria-label="Changed planting locations">
              {comparison.changed_blocks.slice(0, 20).map((item) => (
                <li key={item.point_id}>
                  <button type="button" className="nw-linkbtn" onClick={() => onShowChanged([item])}>
                    <Icon name="pin" size={14} /> Square {item.point_id} · {item.status}
                  </button>
                  <span>
                    {item.baseline?.species ?? 'No block'} → {item.spatial?.species ?? 'No block'}
                    {item.baseline?.trees_planned != null || item.spatial?.trees_planned != null
                      ? ` · ${item.baseline?.trees_planned ?? 0} → ${item.spatial?.trees_planned ?? 0} trees`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {comparison.changed_count === 0 && <p className="nw-hint">The two options chose the same blocks, species and tree counts.</p>}
          <label className="nw-label" htmlFor="nw-plan-decision-reason">Why are you choosing this option?</label>
          <textarea id="nw-plan-decision-reason" className="nw-input" rows="2" maxLength="500" value={reason} onChange={(event) => onReason(event.target.value)} aria-required="true" />
          <button type="button" className="nw-btn nw-btn-go nw-btn-wide" disabled={reason.trim().length < 3 || saving} onClick={onSave} data-role="save-comparison">
            {saving ? 'Saving selected allocation…' : `Save ${selected?.label ?? 'selected option'}`}
          </button>
        </>
      )}
      {disabledReason && !comparison && <p className="nw-hint" role="status">{disabledReason}</p>}
      {error && (
        <Callout tone="error" role="alert">
          {error}
        </Callout>
      )}
    </section>
  )
}

import Callout from './ui/Callout.jsx'

function AllocationRows({ variant }) {
  return (
    <details className="nw-comparison-allocation">
      <summary>Review all {variant.allocation.length} allocation rows</summary>
      <div className="nw-comparison-rows">
        {variant.allocation.map((row) => (
          <div className="nw-comparison-row" key={row.point_id}>
            <strong>Grid {row.point_id}</strong>
            <span>{row.species}</span>
            <span>S {Math.round((row.S ?? 0) * 100)}% · P {Math.round((row.P ?? 0) * 100)}% · W {Math.round((row.W ?? 0) * 100)}%</span>
            <span>{row.trees_planned != null ? `${row.trees_planned} trees` : '1 tree'}</span>
            <small>{row.zone_desc ?? 'Zone unavailable'} · {row.lat}, {row.lon}{row.spacing_m != null ? ` · ${row.spacing_m} m spacing` : ''}</small>
            {row.flags?.length > 0 && <small>Flags: {row.flags.join(', ')}</small>}
          </div>
        ))}
      </div>
    </details>
  )
}

function VariantCard({ variant, variantId, selected, onSelect, disabled }) {
  const metrics = variant.metrics
  const spatial = variant.spatial_report
  return (
    <section className={`nw-pcard nw-comparison-card ${selected ? 'is-selected' : ''}`} aria-label={variant.label}>
      <label className="nw-comparison-choice">
        <input type="radio" name="plan-comparison-choice" value={variantId} checked={selected} disabled={disabled} onChange={() => onSelect(variantId)} />
        <span>
          <strong>{variant.label}</strong>
          <small>{variant.experimental ? 'Experimental only; not independently validated.' : 'Manuscript-aligned method.'}</small>
        </span>
      </label>
      <dl className="nw-comparison-metrics">
        <div><dt>Placed</dt><dd>{metrics.placed_trees} / {metrics.requested_trees}</dd></div>
        <div><dt>Squares</dt><dd>{metrics.allocation_count}</dd></div>
        <div><dt>Total W</dt><dd>{Number(metrics.total_W ?? 0).toFixed(2)}</dd></div>
        <div><dt>Mean W</dt><dd>{metrics.mean_W == null ? 'Unavailable' : `${Math.round(metrics.mean_W * 100)}%`}</dd></div>
      </dl>
      {spatial && (
        <p className="nw-hint">
          Spatial penalty: {spatial.violations_before} nearby same-species squares before, {spatial.violations_after} after ({spatial.iterations} solver pass{spatial.iterations === 1 ? '' : 'es'}).
        </p>
      )}
      <AllocationRows variant={variant} />
    </section>
  )
}

function ChangeDetails({ differences }) {
  const { counts } = differences
  const nChanged = counts.added + counts.removed + counts.reassigned
  return (
    <details className="nw-comparison-differences">
      <summary>Review changed grid IDs ({nChanged})</summary>
      {nChanged === 0 ? <p>No grid-ID allocation differences.</p> : (
        <ul>
          {differences.added.map((change) => <li key={`a-${change.point_id}`}>Added grid {change.point_id}: {change.experimental.species}</li>)}
          {differences.removed.map((change) => <li key={`r-${change.point_id}`}>Removed grid {change.point_id}: {change.baseline.species}</li>)}
          {differences.reassigned.map((change) => <li key={`x-${change.point_id}`}>Grid {change.point_id}: {change.baseline.species} to {change.experimental.species}</li>)}
        </ul>
      )}
      <p className="nw-hint">{differences.unchanged.length} grid IDs are unchanged.</p>
    </details>
  )
}

export default function PlanComparison({
  comparison,
  stale,
  selectedVariant,
  onSelect,
  decisionReason,
  onDecisionReason,
  onCompare,
  onSave,
  canCompare,
  canSave,
  comparing,
  saving,
  error,
}) {
  const data = comparison?.data
  return (
    <section className="nw-plan-comparison" aria-label="Compare planting plans">
      <button type="button" className="nw-btn nw-btn-wide" data-tour="p-create" data-tour-unsafe disabled={!canCompare || comparing || saving} onClick={onCompare}>
        {comparing ? 'Comparing…' : data ? 'Compare again' : 'Compare plans'}
      </button>
      {error && <Callout tone="error" role="alert">{error}</Callout>}
      {data && stale && (
        <Callout tone="warning" role="alert">
          These alternatives are out of date because the planting request or field-check view changed. Compare again before choosing or saving.
        </Callout>
      )}
      {data && (
        <>
          <p className="nw-hint">
            {data.context.area.display_name} · {data.context.purpose} · {data.context.layout_mode} · {data.context.effective_suitability_source} suitability · {data.context.slope_mode ?? 'slope mode unavailable'}
          </p>
          <p className="nw-hint">
            {data.context.season ? `${data.context.season.start} to ${data.context.season.end}` : 'No planting window'} · {data.context.field_checks.excluded_points} squares excluded by field checks
          </p>
          <div className="nw-comparison-grid">
            <VariantCard variant={data.baseline} variantId="baseline" selected={selectedVariant === 'baseline'} onSelect={onSelect} disabled={stale || saving} />
            <VariantCard variant={data.experimental} variantId="experimental" selected={selectedVariant === 'experimental'} onSelect={onSelect} disabled={stale || saving} />
          </div>
          <section className="nw-pcard" aria-label="Allocation differences">
            <h3>Grid-square differences</h3>
            <p>Added {data.differences.counts.added} · removed {data.differences.counts.removed} · reassigned {data.differences.counts.reassigned} · unchanged {data.differences.counts.unchanged}</p>
            <ChangeDetails differences={data.differences} />
            <p className="nw-hint">{data.difference_note}</p>
            <p className="nw-hint">W is the per-square match score; the mean and total use one row per block in blocks mode or per tree in points mode.</p>
          </section>
          <label className="nw-label" htmlFor="nw-comparison-reason">Why did you choose this allocation?</label>
          <textarea id="nw-comparison-reason" className="nw-input nw-comparison-reason" rows="3" maxLength="500" value={decisionReason} disabled={stale || saving} onChange={(event) => onDecisionReason(event.target.value)} />
          <p className="nw-hint">Saved with the plan as the planner&apos;s decision reason.</p>
          <button type="button" className="nw-btn nw-btn-go nw-btn-wide" data-role="save-compared-plan" disabled={!canSave || stale || saving || comparing} onClick={onSave}>
            {saving ? 'Saving selected plan…' : 'Save selected plan'}
          </button>
        </>
      )}
    </section>
  )
}

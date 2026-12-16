import { useState } from 'react'
import { useApi } from '../v2/useApi.js'
import { ErrorBox, Loading } from '../v2/components/Status.jsx'
import { reportCsv, reportRows, allocationCsv, allocationTotals, filterAllocations, barangayKey, barangayLabel } from './planReport.js'

export default function PlanReport({ planId, version = 0 }) {
  const api = useApi(`/plans/${encodeURIComponent(planId)}/report?v=${version}`)
  if (api.status === 'loading') return <Loading what="Loading campaign report" />
  if (api.status === 'error') return <ErrorBox error={api.error} onRetry={api.retry} title="Could not load the campaign report" brief />
  if (api.status !== 'ok') return null
  const report = api.data
  const rows = reportRows(report)
  const sections = [...new Set(rows.map(([section]) => section))]
  return (
    <>
      <section className="nw-pcard" aria-label="Campaign report">
        <h3>Campaign report</h3>
        <p className="nw-hint">A snapshot of planned allocations, confirmed planting and recorded survival. Missing observations are not treated as dead or surviving trees.</p>
        <button type="button" className="nw-btn nw-btn-go" onClick={() => downloadCsv(reportCsv(report), `planting-report-${planId}.csv`)}>Download report (CSV)</button>
        {' '}<button type="button" className="nw-btn" onClick={api.retry}>Refresh report</button>
      </section>
      <AllocationBreakdown key={planId} report={report} />
      {sections.map((section) => (
        <section className="nw-pcard" key={section} aria-label={section}>
          <h3>{section}</h3>
          <dl className="nw-report-fields">
            {rows.filter(([name]) => name === section).map(([, label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      ))}
    </>
  )
}

function downloadCsv(csv, filename) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function AllocationBreakdown({ report }) {
  const [species, setSpecies] = useState('')
  const [barangay, setBarangay] = useState('')
  const all = report.allocation_breakdown
  if (!Array.isArray(all)) return <section className="nw-pcard"><h3>Allocation breakdown</h3><p className="nw-hint">Breakdown unavailable from this version of the service.</p></section>
  const speciesOptions = [...new Map(all.map((r) => [String(r.species_id), r.species])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const barangayOptions = [...new Map(all.map((r) => [barangayKey(r.barangay), barangayLabel(r.barangay)])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const rows = filterAllocations(all, species, barangay)
  const { assigned, confirmed } = allocationTotals(rows)
  return (
    <section className="nw-pcard" aria-label="Allocation breakdown">
      <h3>Allocation breakdown</h3>
      <p className="nw-hint">Filter assigned and confirmed-planted trees by species and barangay. Campaign totals and survival above or below this section are not filtered.</p>
      <div className="nw-report-filters">
        <label><span className="nw-label">Species</span><select className="nw-select" value={species} onChange={(e) => setSpecies(e.target.value)}><option value="">All species</option>{speciesOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label><span className="nw-label">Barangay</span><select className="nw-select" value={barangay} onChange={(e) => setBarangay(e.target.value)}><option value="">All barangays</option>{barangayOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <button type="button" className="nw-btn" disabled={!species && !barangay} onClick={() => { setSpecies(''); setBarangay('') }}>Clear filters</button>
      </div>
      <p aria-live="polite"><strong>{assigned.toLocaleString()} assigned</strong> · {confirmed == null ? 'Confirmed planting not recorded' : `${confirmed.toLocaleString()} confirmed planted`} · {rows.length} groups</p>
      {rows.length ? <div className="nw-report-table-scroll" role="region" aria-label="Filtered allocation table" tabIndex={0}><table className="nw-report-table">
        <thead><tr><th scope="col">Barangay</th><th scope="col">Species</th><th scope="col">Assigned</th><th scope="col">Confirmed planted</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={JSON.stringify([r.species_id, r.barangay])}><td>{barangayLabel(r.barangay)}</td><td>{r.species}</td><td>{r.trees_assigned}</td><td>{r.trees_confirmed_planted ?? 'Not recorded'}</td></tr>)}</tbody>
      </table></div> : <p className="nw-hint">No allocated trees match these filters.</p>}
      <button type="button" className="nw-btn" disabled={!rows.length} onClick={() => downloadCsv(allocationCsv(report, rows), `planting-breakdown-${report.plan_id}.csv`)}>Download filtered breakdown (CSV)</button>
    </section>
  )
}

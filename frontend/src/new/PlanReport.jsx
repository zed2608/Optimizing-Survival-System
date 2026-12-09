import { useApi } from '../v2/useApi.js'
import { ErrorBox, Loading } from '../v2/components/Status.jsx'
import { reportCsv, reportRows } from './planReport.js'

export default function PlanReport({ planId, version = 0 }) {
  const api = useApi(`/plans/${encodeURIComponent(planId)}/report?v=${version}`)
  if (api.status === 'loading') return <Loading what="Loading campaign report" />
  if (api.status === 'error') return <ErrorBox error={api.error} onRetry={api.retry} title="Could not load the campaign report" brief />
  if (api.status !== 'ok') return null
  const report = api.data
  const rows = reportRows(report)
  const sections = [...new Set(rows.map(([section]) => section))]
  const download = () => {
    const url = URL.createObjectURL(new Blob([reportCsv(report)], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `planting-report-${planId}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <section className="nw-pcard" aria-label="Campaign report">
        <h3>Campaign report</h3>
        <p className="nw-hint">A snapshot of planned allocations, confirmed planting and recorded survival. Missing observations are not treated as dead or surviving trees.</p>
        <button type="button" className="nw-btn nw-btn-go" onClick={download}>Download report (CSV)</button>
        {' '}<button type="button" className="nw-btn" onClick={api.retry}>Refresh report</button>
      </section>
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

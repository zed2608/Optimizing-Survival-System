import { useRef, useState } from 'react'
import { answerPlantingQuestion, ASSISTANT_SCOPE } from './plantingAssistant.js'
import { apiPost } from '../apiPost.js'

export default function PlantingAssistant({ species, plan, pointId = null, point = null, area = null, purpose = null }) {
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState([])
  const [pending, setPending] = useState(false)
  const nextEntryId = useRef(0)
  const example = species?.data?.species?.[0]?.common_name
  const examples = [example ? `When can I plant ${example}?` : 'When can I plant Narra?', 'How many species are in the dataset?', 'Summarize my planting plan', 'Summarize the selected point', 'Summarize this area analytics']
  async function ask(value) {
    const clean = value.trim()
    if (!clean || pending) return
    const local = answerPlantingQuestion(clean, species, plan)
    const entryId = ++nextEntryId.current
    setPending(true)
    setHistory((previous) => [...previous.slice(-4), { id: entryId, question: clean, ...local }])
    setQuestion('')
    try {
      const ai = await apiPost('/assistant/query', {
        question: clean,
        plan_id: plan?.plan_id || null,
        point_id: pointId || null,
        barangay: point?.barangay || point?.barangay_display || null,
        purpose: purpose || null,
        area_kind: area?.kind || null,
        area_name: area?.name || null,
      })
      setHistory((previous) => previous.map((entry) => entry.id === entryId ? { ...entry, text: ai.text, source: ai.source, scope: ai.scope, sources: ai.sources } : entry))
    } catch {
      // The verified local lookup remains visible when Gemini is unavailable or out of quota.
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="nw-assistant" aria-labelledby="nw-assistant-title">
      <h3 id="nw-assistant-title">Planting assistant <span className="nw-assistant-tag">Prototype</span></h3>
      <p className="nw-hint"><strong>{ASSISTANT_SCOPE.title}:</strong> {ASSISTANT_SCOPE.allowed} {ASSISTANT_SCOPE.denied}</p>
      <div className="nw-assistant-examples" aria-label="Example questions">
        {examples.map((example) => <button className="nw-btn" type="button" key={example} onClick={() => ask(example)}>{example}</button>)}
      </div>
      <form className="nw-assistant-form" onSubmit={(event) => { event.preventDefault(); ask(question) }}>
        <div>
          <label className="nw-label" htmlFor="nw-assistant-question">Your question</label>
          <input id="nw-assistant-question" className="nw-input" maxLength={250} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about a species or plan…" autoComplete="off" />
        </div>
        <button type="submit" className="nw-btn nw-btn-go" disabled={!question.trim() || pending}>{pending ? 'Asking...' : 'Ask'}</button>
      </form>
      <div aria-live="polite" aria-relevant="additions text">
        {history.map((entry, index) => (
          <article key={entry.id || `${index}-${entry.question}`} className="nw-assistant-answer">
            <p><strong>You:</strong> {entry.question}</p>
            <p>{entry.text}</p>
            {entry.source && <p className="nw-hint"><strong>Basis:</strong> {entry.source}</p>}
            {entry.sources?.length > 0 && (
              <ul className="nw-assistant-sources" aria-label="Answer sources">
                {entry.sources.map((source) => <li key={`${source.kind}-${source.ref}`}><strong>{source.label}:</strong> <code>{source.ref}</code></li>)}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

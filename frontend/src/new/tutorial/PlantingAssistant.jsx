import { useState } from 'react'
import { answerPlantingQuestion } from './plantingAssistant.js'

export default function PlantingAssistant({ species, plan }) {
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState([])
  const example = species?.data?.species?.[0]?.common_name
  const examples = [example ? `When can I plant ${example}?` : 'When can I plant Narra?', 'How many species are in the dataset?', 'Summarize my planting plan']
  function ask(value) {
    const clean = value.trim()
    if (!clean) return
    setHistory((previous) => [...previous.slice(-4), { question: clean, ...answerPlantingQuestion(clean, species, plan) }])
    setQuestion('')
  }
  return (
    <section className="nw-assistant" aria-labelledby="nw-assistant-title">
      <h3 id="nw-assistant-title">Planting assistant <span className="nw-assistant-tag">Prototype</span></h3>
      <p className="nw-hint">Ask in English about recorded species, planting months or your loaded plan. This is a local data lookup, not a generative AI service or a new suitability model.</p>
      <div className="nw-assistant-examples" aria-label="Example questions">
        {examples.map((example) => <button className="nw-btn" type="button" key={example} onClick={() => ask(example)}>{example}</button>)}
      </div>
      <form className="nw-assistant-form" onSubmit={(event) => { event.preventDefault(); ask(question) }}>
        <div>
          <label className="nw-label" htmlFor="nw-assistant-question">Your question</label>
          <input id="nw-assistant-question" className="nw-input" maxLength={250} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about a species or plan…" autoComplete="off" />
        </div>
        <button type="submit" className="nw-btn nw-btn-go" disabled={!question.trim()}>Ask</button>
      </form>
      <div aria-live="polite" aria-relevant="additions text">
        {history.map((entry, index) => (
          <article key={`${index}-${entry.question}`} className="nw-assistant-answer">
            <p><strong>You:</strong> {entry.question}</p>
            <p>{entry.text}</p>
            {entry.source && <p className="nw-hint"><strong>Basis:</strong> {entry.source}</p>}
          </article>
        ))}
      </div>
    </section>
  )
}

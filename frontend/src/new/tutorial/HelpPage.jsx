import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import PlantingAssistant from './PlantingAssistant.jsx'
import { matchFaq } from './faqSearch.js'
import { FAQ, GLOSSARY, SCREENS, faqAnswer } from './tutorialContent.js'
import { guideTours } from '../tours/guideText.js'

// The whole guide as one clean page, shown only when printing (the "Print this guide" button).
function PrintGuide() {
  return (
    <section className="nw-printguide" aria-hidden="true">
      <h1>Tree Planting Decision Support: user guide</h1>
      <p>San Mateo, Rizal. Municipal Environment and Natural Resources Office (MENRO).</p>
      <h2>The tours, step by step</h2>
      {guideTours().map((tour) => (
        <div key={tour.id}>
          <h3>{tour.title}</h3>
          <p>{tour.blurb}</p>
          {tour.sections.map((sec) => (
            <div key={sec.id}>
              <h4>{sec.title}</h4>
              {sec.steps.map((s) => (
                <div key={s.id} className="nw-print-step">
                  <h5>{s.title}</h5>
                  <p>{s.text}</p>
                  {s.watch && (
                    <p>
                      <strong>Watch for:</strong> {s.watch}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
      <h2>Questions and answers</h2>
      {FAQ.map((f) => (
        <div key={f.id} className="nw-print-step">
          <h4>{f.q}</h4>
          <p>{f.a}</p>
        </div>
      ))}
      <h2>Glossary</h2>
      <dl>
        {GLOSSARY.map((g) => (
          <div key={g.term} className="nw-print-step">
            <dt>
              <strong>{g.term}</strong>
            </dt>
            <dd>{g.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// The Help page (full screen): searchable questions and answers, a short glossary, the tour buttons and "Print this guide".
export default function HelpPage({ initialFaq, screen, onClose, onTour, onQuickTour, usingRules = false, species, plan, selectedContext = null }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(initialFaq ?? null)
  const closeRef = useRef(null)
  const listRef = useRef(null)
  const shown = useMemo(() => FAQ.filter((f) => matchFaq(f, query)), [query])

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (initialFaq) {
      setTimeout(() => listRef.current?.querySelector(`[data-faq="${initialFaq}"]`)?.scrollIntoView({ block: 'start' }), 60)
    }
  }, [initialFaq])

  const topics = [...new Set(shown.map((f) => f.topic))]
  return (
    <div className="nw-helppage" role="dialog" aria-modal="true" aria-label="Help">
      <div className="nw-helppage-bar">
        <h2>Help</h2>
        <div className="nw-helppage-btns">
          <button type="button" className="nw-btn nw-btn-go" onClick={onTour} data-tour="help-tour">
            <Icon name="target" /> Take the tour of this page
          </button>
          <button type="button" className="nw-btn" onClick={onQuickTour} data-tour="help-alltours">
            All tours
          </button>
          <button type="button" className="nw-btn" onClick={() => window.print()} data-tour="help-print">
            <Icon name="printer" /> Print this guide
          </button>
          <button type="button" className="nw-btn nw-btn-ghost" onClick={onClose} ref={closeRef}>
            <Icon name="close" /> Close
          </button>
        </div>
      </div>
      <div className="nw-helppage-body">
        <PlantingAssistant
          species={species}
          plan={plan}
          pointId={selectedContext?.pointId || null}
          point={selectedContext?.point || null}
          area={selectedContext?.area || null}
          purpose={selectedContext?.purpose || null}
          rank={selectedContext?.rank || null}
        />
        <p className="nw-helppage-lead">The tour of this page explains {SCREENS[screen]?.name ?? 'the page that is open'}. All tours lists a tour for every page and a short one for every section.</p>
        <label className="nw-label" htmlFor="nw-help-search">
          Search the questions
        </label>
        <input id="nw-help-search" data-tour="help-search" className="nw-input" type="search" placeholder="For example: check code, nursery, grey point" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        <p className="muted nw-helppage-count" role="status">
          {shown.length === 0 ? 'No question matches. Try one other word.' : `${shown.length} of ${FAQ.length} questions`}
        </p>
        <div className="nw-faqlist" ref={listRef} data-tour="help-faq">
          {topics.map((t) => (
            <section key={t} aria-label={t}>
              <h3>{t}</h3>
              {shown
                .filter((f) => f.topic === t)
                .map((f) => (
                  <div key={f.id} className={`nw-faq ${open === f.id ? 'is-open' : ''}`} data-faq={f.id}>
                    <button type="button" className="nw-faq-q" aria-expanded={open === f.id} aria-controls={`nw-faq-${f.id}`} onClick={() => setOpen(open === f.id ? null : f.id)}>
                      {f.q}
                    </button>
                    {open === f.id && (
                      <p className="nw-faq-a" id={`nw-faq-${f.id}`}>
                        {faqAnswer(f, usingRules)}
                      </p>
                    )}
                  </div>
                ))}
            </section>
          ))}
        </div>
        <section aria-label="Glossary" className="nw-glossary" data-tour="help-glossary">
          <h3>Glossary</h3>
          <dl>
            {GLOSSARY.map((g) => (
              <div key={g.term}>
                <dt>{g.term}</dt>
                <dd>{g.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <PrintGuide />
    </div>
  )
}

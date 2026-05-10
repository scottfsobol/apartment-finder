import { useState } from 'react'

const QUESTIONS = [
  {
    id: 'budget',
    question: "What's your monthly budget?",
    type: 'single',
    options: [
      { label: 'Under $950', value: { min: 0, max: 950 } },
      { label: '$950 – $1,500', value: { min: 950, max: 1500 } },
      { label: '$1,500 – $2,000', value: { min: 1500, max: 2000 } },
      { label: '$2,000 – $2,500', value: { min: 2000, max: 2500 } },
      { label: '$2,500+', value: { min: 2500, max: Infinity } },
    ],
  },
  {
    id: 'bedrooms',
    question: 'How many bedrooms do you need?',
    subtitle: 'Select all that apply, or skip if flexible.',
    type: 'multi',
    options: [
      { label: 'Studio', value: 0 },
      { label: '1 Bedroom', value: 1 },
      { label: '2 Bedrooms', value: 2 },
      { label: '3+ Bedrooms', value: 3 },
    ],
  },
  {
    id: 'neighborhood',
    question: 'Which neighborhood?',
    subtitle: 'Select all that apply, or skip if open to anything.',
    type: 'multi',
    options: [
      { label: 'Oakland', value: 'Oakland' },
      { label: 'Shadyside', value: 'Shadyside' },
      { label: 'Squirrel Hill', value: 'Squirrel Hill' },
    ],
  },
  {
    id: 'amenities',
    question: 'What are your make-or-breaks?',
    subtitle: 'Select everything your apartment must have. Missing any of these will push a listing down.',
    type: 'multi',
    options: [
      { label: '🚗 Parking', value: 'parking' },
      { label: '🐱 Cats Allowed', value: 'cats' },
      { label: '🐶 Dogs Allowed', value: 'dogs' },
      { label: '🪵 Hardwood / Vinyl Floors', value: 'hardwood' },
      { label: '❄️ Air Conditioning', value: 'ac' },
      { label: '🍽️ Dishwasher', value: 'dishwasher' },
    ],
  },
  {
    id: 'moveIn',
    question: 'When do you need to move in?',
    type: 'single',
    options: [
      { label: 'ASAP', value: 'now' },
      { label: '📅 Select a date', value: 'pick-date' },
    ],
  },
]

function labelFor(q, value) {
  if (value === undefined) return null
  if (q.type === 'multi') {
    if (!value || value.length === 0) return null
    return value.map((v) => q.options.find((o) => o.value === v)?.label).filter(Boolean).join(', ')
  }
  if (value === null) return q.options.find((o) => o.value === null)?.label ?? null
  // date string
  if (q.id === 'moveIn' && value !== 'now' && value !== 'pick-date') {
    return new Date(value + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }
  return q.options.find((o) => JSON.stringify(o.value) === JSON.stringify(value))?.label ?? null
}



export default function Quiz({ onComplete, initialAnswers, initialStep }) {
  const [step, setStep] = useState(initialStep ?? 0)
  const [answers, setAnswers] = useState(initialAnswers ?? {
    budget: undefined,
    bedrooms: [],
    neighborhood: [],
    amenities: [],
    moveIn: undefined,
  })

  const q = QUESTIONS[step]
  const current = answers[q.id]
  const isMulti = q.type === 'multi'

  const isSelected = (val) => {
    if (isMulti) return (current || []).includes(val)
    if (current === undefined) return false
    if (val === null) return current === null
    return JSON.stringify(current) === JSON.stringify(val)
  }

  // Multi can always advance; single needs a real selection (not the pick-date sentinel)
  const canAdvance = isMulti ? true : current !== undefined && current !== 'pick-date'

  const showDatePicker = q.id === 'moveIn' && current !== undefined && current !== 'now'

  function select(val) {
    if (isMulti) {
      const prev = current || []
      const next = prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val]
      setAnswers((a) => ({ ...a, [q.id]: next }))
    } else {
      setAnswers((a) => ({ ...a, [q.id]: val }))
    }
  }

  function next() {
    if (step < QUESTIONS.length - 1) {
      setStep((s) => s + 1)
    } else {
      onComplete(answers, step)
    }
  }

  function back() {
    if (step > 0) setStep((s) => s - 1)
  }

  const progress = ((step + 1) / QUESTIONS.length) * 100

  const previousAnswers = QUESTIONS.slice(0, step)
    .map((pq, i) => ({ index: i, label: pq.question.replace(/\?$/, ''), value: labelFor(pq, answers[pq.id]) }))
    .filter((a) => a.value !== null)

  return (
    <div className="quiz-container">
      {previousAnswers.length > 0 && (
        <div className="prev-answers">
          {previousAnswers.map((a) => (
            <button key={a.index} className="prev-answer-chip" onClick={() => setStep(a.index)}>
              <span className="prev-answer-label">{a.label}:</span>
              <span className="prev-answer-value">{a.value}</span>
              <span className="prev-answer-edit">✎</span>
            </button>
          ))}
        </div>
      )}

      <div className="progress-bar-track">
        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
      </div>

      <p className="step-label">Question {step + 1} of {QUESTIONS.length}</p>
      <h2 className="question-text">{q.question}</h2>
      {q.subtitle && <p className="question-subtitle">{q.subtitle}</p>}

      <div className={`options-grid ${q.options.length > 4 ? 'options-grid--wide' : ''}`}>
        {q.options.map((opt) => (
          <button
            key={JSON.stringify(opt.value)}
            className={`option-btn ${isSelected(opt.value) ? 'option-btn--selected' : ''}`}
            onClick={() => select(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {showDatePicker && (
        <div className="date-picker-wrap">
          <input
            type="date"
            className="date-picker-input"
            min={new Date().toISOString().split('T')[0]}
            value={current !== 'pick-date' ? current : ''}
            onChange={(e) => e.target.value && setAnswers((a) => ({ ...a, moveIn: e.target.value }))}
            autoFocus
          />
        </div>
      )}

      <div className="quiz-nav">
        {step > 0 && (
          <button className="btn-secondary" onClick={back}>
            ← Back
          </button>
        )}
        <button
          className="btn-primary"
          onClick={next}
          disabled={!canAdvance}
          style={{ marginLeft: step === 0 ? 'auto' : undefined }}
        >
          {step === QUESTIONS.length - 1 ? 'Find My Apartments →' : 'Next →'}
        </button>
      </div>
    </div>
  )
}

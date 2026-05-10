import { useState } from 'react'
import Quiz from './components/Quiz'
import Results from './components/Results'
import LobosLogo from './components/LobosLogo'
import { apartments } from './data/apartments'
import { rankApartments } from './utils/scoring'

function Header() {
  return (
    <header className="site-header">
      <LobosLogo height={36} />
    </header>
  )
}

export default function App() {
  const [phase, setPhase] = useState('intro') // 'intro' | 'quiz' | 'results'
  const [results, setResults] = useState([])
  const [savedAnswers, setSavedAnswers] = useState(null)
  const [lastStep, setLastStep] = useState(0)

  function handleComplete(answers, step) {
    setSavedAnswers(answers)
    setLastStep(step)
    const ranked = rankApartments(apartments, answers)
    setResults(ranked)
    setPhase('results')
  }

  function restart() {
    setResults([])
    setSavedAnswers(null)
    setLastStep(0)
    setPhase('intro')
  }

  function backToQuiz() {
    setPhase('quiz')
  }

  if (phase === 'quiz') {
    return (
      <>
        <Header />
        <div className="app">
          <Quiz onComplete={handleComplete} initialAnswers={savedAnswers} initialStep={lastStep} />
        </div>
      </>
    )
  }

  if (phase === 'results') {
    return (
      <>
        <Header />
        <div className="app">
          <Results results={results} onRestart={restart} onBack={backToQuiz} />
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="app">
        <div className="intro-container">
          <div className="intro-logo">
            <LobosLogo height={80} />
          </div>
          <h1 className="intro-title">Find Your Perfect Apartment</h1>
          <p className="intro-subtitle">
            Answer a few quick questions and we'll match you with the best Lobos Management listings.
          </p>
          <button className="btn-primary btn-primary--large" onClick={() => setPhase('quiz')}>
            Get Started →
          </button>
          <p className="intro-note">Takes about 60 seconds</p>
        </div>
      </div>
    </>
  )
}

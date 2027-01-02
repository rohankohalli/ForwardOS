import { Link } from 'react-router-dom'
import SiteNavbar from './SiteNavbar.jsx'

const STEPS = [
  {
    step: 'STEP 01',
    title: 'Pick a goal and one core skill',
    detail: 'Every goal grows Strength, Focus, or Vitality. Keeping skills focused ensures your pilot clearly reflects what you practice.',
  },
  {
    step: 'STEP 02',
    title: 'Attach good habits (1–7 days/week)',
    detail: 'Set a weekly target that fits your current season. You can log today or yesterday in your account time zone—once per local date.',
  },
  {
    step: 'STEP 03',
    title: 'Earn permanent XP & streak bonuses',
    detail: 'Each log awards 20 XP plus +10% per completed streak week (capped at 5 weeks / 30 XP). Level thresholds scale at 100 × level. Missed weeks step streaks down by 2 instead of wiping you to zero.',
  },
  {
    step: 'STEP 04',
    title: 'Review habits you want to reduce',
    detail: 'Bad habits use a calm self-reported check-in after each Monday–Sunday week ends. Reviews never remove XP or penalize your level.',
  },
  {
    step: 'STEP 05',
    title: 'Correct mistakes cleanly',
    detail: 'Logged a habit by accident? Undoing writes a reversing ledger entry so your history stays auditable and append-only.',
  },
]

export default function HowItWorksPage({ user, theme, onThemeChange, onSignOut }) {
  return (
    <div className="public-shell">
      <SiteNavbar user={user} theme={theme} onThemeChange={onThemeChange} onSignOut={onSignOut} />

      <main className="landing-main guide-main">
        <section className="guide-header">
          <p className="eyebrow">ADVENTURER GUIDE · RULES V1</p>
          <h1 className="landing-title">How ForwardOS works</h1>
          <p className="landing-lead">
            Clear, predictable mechanics built to keep you moving forward—never punishing an imperfect week.
          </p>
        </section>

        <ol className="guide-steps">
          {STEPS.map((item) => (
            <li className="guide-step-card" key={item.step}>
              <p className="eyebrow">{item.step}</p>
              <h2>{item.title}</h2>
              <p>{item.detail}</p>
            </li>
          ))}
        </ol>

        <section className="guide-cta">
          <div>
            <p className="eyebrow">READY FOR LIFTOFF</p>
            <h2>Start your first goal in under a minute.</h2>
          </div>
          <div className="landing-actions">
            <Link className="primary-button landing-primary" to={user ? '/app' : '/signup'}>
              {user ? 'Open Command Deck' : 'Create an account'} <span>→</span>
            </Link>
            <Link className="ghost-button" to="/">
              ← Back to overview
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}

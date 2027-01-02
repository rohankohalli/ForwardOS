import { Link } from 'react-router-dom'
import SiteNavbar from './SiteNavbar.jsx'

export default function NotFoundPage({ user, theme, onThemeChange, onSignOut }) {
  return (
    <div className="public-shell">
      <SiteNavbar user={user} theme={theme} onThemeChange={onThemeChange} onSignOut={onSignOut} />
      <main className="not-found-main">
        <section className="auth-card not-found-card">
          <p className="eyebrow">SIGNAL LOST · 404</p>
          <h1>Sector not found.</h1>
          <p className="auth-copy">
            The route you navigated to isn’t charted in this orbit. Head back to the overview or jump straight into your Command Deck.
          </p>
          <div className="pilot-ready-actions">
            <Link className="primary-button" to="/">Return to overview <span>→</span></Link>
            <Link className="ghost-button" to={user ? '/app' : '/login'}>
              {user ? 'Open Command Deck' : 'Sign in'}
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function AuthScreen({ onSubmit, busy, error, embedded = false, initialMode = 'signup' }) {
  const [createAccount, setCreateAccount] = useState(initialMode !== 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function submit(event) {
    event.preventDefault()
    onSubmit({ email, password, createAccount })
  }

  const card = (
    <section className="auth-card">
      {!embedded && (
        <div className="auth-top-row">
          <Link className="brand auth-brand" to="/"><span className="brand-mark">F<span>✦</span></span><span className="brand-name">forward<span>os</span></span></Link>
          <Link className="auth-back-link" to="/">← Overview</Link>
        </div>
      )}
      <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
      {embedded ? (
        <h2 className="auth-embedded-title">{createAccount ? 'Create your character.' : 'Welcome back.'}</h2>
      ) : (
        <h1>{createAccount ? 'Create your character.' : 'Welcome back.'}</h1>
      )}
      <p className="auth-copy">Small actions. Real momentum. Make progress at your own pace.</p>
      <form className="auth-form" onSubmit={submit}>
        <label>Email<input type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" autoComplete={createAccount ? 'new-password' : 'current-password'} required minLength={createAccount ? 12 : 1} maxLength="128" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {createAccount && <p className="form-hint">Use at least 12 characters. Your progress stays tied to this account.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" disabled={busy}>{busy ? 'Opening your account…' : createAccount ? 'Create account' : 'Sign in'} <span>→</span></button>
      </form>
      {embedded ? (
        <button type="button" className="switch-auth" onClick={() => setCreateAccount((current) => !current)}>
          {createAccount ? 'Already have an account? Sign in' : 'New to ForwardOS? Create an account'}
        </button>
      ) : (
        <Link className="switch-auth" to={createAccount ? '/login' : '/signup'}>
          {createAccount ? 'Already have an account? Sign in' : 'New to ForwardOS? Create an account'}
        </Link>
      )}
    </section>
  )

  if (embedded) return card
  return <main className="auth-screen">{card}</main>
}

import { useState } from 'react'

export default function AuthScreen({ onSubmit, busy, error }) {
  const [createAccount, setCreateAccount] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  function submit(event) {
    event.preventDefault()
    onSubmit({ email, password, createAccount })
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <a className="brand auth-brand" href="#top"><span className="brand-mark">F<span>✦</span></span><span className="brand-name">forward<span>os</span></span></a>
        <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
        <h1>{createAccount ? 'Build your orbit.' : 'Welcome back.'}</h1>
        <p className="auth-copy">Small actions. Real momentum. Make progress at your own pace.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Email<input type="email" autoComplete="email" required maxLength="254" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete={createAccount ? 'new-password' : 'current-password'} required minLength={createAccount ? 12 : 1} maxLength="128" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {createAccount && <p className="form-hint">Use at least 12 characters. Your progress stays tied to this account.</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" disabled={busy}>{busy ? 'Opening your account…' : createAccount ? 'Create account' : 'Sign in'} <span>→</span></button>
        </form>
        <button className="switch-auth" onClick={() => { setCreateAccount(!createAccount); }}>
          {createAccount ? 'Already have an account? Sign in' : 'New to ForwardOS? Create an account'}
        </button>
      </section>
    </main>
  )
}

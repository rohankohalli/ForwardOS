import { useCallback, useEffect, useState } from 'react'
import NavigationSidebar from './components/NavigationSidebar.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import CommandDeck from './components/CommandDeck.jsx'
import { THEMES } from './styles/themes.js'
import { api } from './lib/api.js'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [game, setGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [activeSection, setActiveSection] = useState('bridge')
  const [theme, setTheme] = useState(() => {
    const stored = window.localStorage.getItem('forwardos-theme')
    return THEMES.some((option) => option.id === stored) ? stored : 'aurora'
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('forwardos-theme', theme)
  }, [theme])

  const refresh = useCallback(async () => {
    const payload = await api.state()
    setGame(payload)
  }, [])

  useEffect(() => {
    api.me().then(async (payload) => {
      setUser(payload.user)
      await refresh()
    }).catch(() => {}).finally(() => setLoading(false))
  }, [refresh])

  async function authenticate({ email, password, createAccount }) {
    setBusy(true); setError('')
    try {
      const payload = await api.signIn(email, password, createAccount)
      setUser(payload.user)
      await refresh()
    } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  async function perform(action) {
    setError(''); setBusy(true)
    try { await action(); await refresh() } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  async function signOut() {
    setBusy(true); setError('')
    try { await api.signOut(); setUser(null); setGame(null) } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  function navigateTo(event, section) {
    event.preventDefault()
    setActiveSection(section)
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (loading) return <main className="loading-screen"><span className="brand-mark">F<span>✦</span></span><p>Finding your orbit…</p></main>
  if (!user) return <AuthScreen onSubmit={authenticate} busy={busy} error={error} />

  return (
    <main className="app-shell">
      <NavigationSidebar activeSection={activeSection} onNavigate={navigateTo} user={user} playerState={game?.playerState} onSignOut={signOut} />
      <section className="main-panel" id="bridge">
        <header className="topbar">
          <div className="breadcrumb"><span>SECTOR 01</span><b>/</b><strong>{activeSection.toUpperCase()}</strong></div>
          <div className="topbar-right"><span className="sync-status"><i /> PROGRESS SAVED</span><button className="signout-button" onClick={signOut}><span aria-hidden="true">⇥</span> Sign out</button></div>
        </header>
        {error && <p className="app-alert" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss">×</button></p>}
        <CommandDeck user={user} game={game} busy={busy} theme={theme} onThemeChange={setTheme} onAction={perform} />
      </section>
    </main>
  )
}

export default App

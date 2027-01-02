import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import NavigationSidebar from './components/NavigationSidebar.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import CommandDeck from './components/CommandDeck.jsx'
import LandingPage from './components/LandingPage.jsx'
import HowItWorksPage from './components/HowItWorksPage.jsx'
import NotFoundPage from './components/NotFoundPage.jsx'
import { THEMES } from './styles/themes.js'
import { getStoredCharacterId, setStoredCharacterId } from './lib/character.js'
import { api } from './lib/api.js'
import './App.css'

const VALID_SECTIONS = new Set(['bridge', 'missions', 'habits', 'goals', 'skills', 'logbook'])

function CommandDeckShell({
  user,
  game,
  busy,
  error,
  onDismissError,
  theme,
  onThemeChange,
  characterId,
  onSelectCharacter,
  onAction,
  onSignOut,
}) {
  const { section } = useParams()
  const activeSection = section ?? 'bridge'

  useEffect(() => {
    if (!VALID_SECTIONS.has(activeSection)) return
    if (activeSection === 'bridge') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    document.getElementById(activeSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [activeSection])

  if (!VALID_SECTIONS.has(activeSection)) {
    return <NotFoundPage user={user} theme={theme} onThemeChange={onThemeChange} onSignOut={onSignOut} />
  }

  function handleNavigate(targetSection) {
    if (targetSection === 'bridge') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    document.getElementById(targetSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="app-shell">
      <NavigationSidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        user={user}
        playerState={game?.playerState}
        skills={game?.skills}
        characterId={characterId}
        onSignOut={onSignOut}
      />
      <section className="main-panel" id="bridge">
        <header className="topbar">
          <div className="breadcrumb"><span>CHARACTER DECK</span><b>/</b><strong>{activeSection.toUpperCase()}</strong></div>
          <div className="topbar-right"><span className="sync-status"><i /> PROGRESS SAVED</span><button className="signout-button" onClick={onSignOut}><span aria-hidden="true">⇥</span> Sign out</button></div>
        </header>
        {error && <p className="app-alert" role="alert">{error}<button onClick={onDismissError} aria-label="Dismiss">×</button></p>}
        <CommandDeck
          user={user}
          game={game}
          busy={busy}
          theme={theme}
          onThemeChange={onThemeChange}
          characterId={characterId}
          onSelectCharacter={onSelectCharacter}
          onAction={onAction}
        />
      </section>
    </main>
  )
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState(null)
  const [game, setGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [characterId, setCharacterId] = useState(() => getStoredCharacterId())
  const [theme, setTheme] = useState(() => {
    const stored = window.localStorage.getItem('forwardos-theme')
    return THEMES.some((option) => option.id === stored) ? stored : 'deep-space'
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('forwardos-theme', theme)
  }, [theme])

  useEffect(() => {
    setStoredCharacterId(characterId)
  }, [characterId])

  const refresh = useCallback(async () => {
    const payload = await api.state()
    setGame(payload)
    if (payload?.playerState?.characterId) {
      setCharacterId(payload.playerState.characterId)
    }
  }, [])

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null)
      setGame(null)
    }
    window.addEventListener('forwardos:unauthorized', onUnauthorized)
    api.me().then(async (payload) => {
      setUser(payload.user)
      await refresh()
    }).catch(() => {}).finally(() => setLoading(false))
    return () => window.removeEventListener('forwardos:unauthorized', onUnauthorized)
  }, [refresh])

  async function authenticate({ email, password, createAccount }) {
    setBusy(true); setError('')
    try {
      const payload = await api.signIn(email, password, createAccount, characterId)
      setUser(payload.user)
      await refresh()
      const redirectTo = typeof location.state?.from === 'string' && location.state.from.startsWith('/app')
        ? location.state.from
        : '/app'
      navigate(redirectTo, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSelectCharacter(nextCharacterId) {
    setCharacterId(nextCharacterId)
    if (!user) return
    setError('')
    try {
      await api.updateCharacter(nextCharacterId)
      await refresh()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function perform(action) {
    setError(''); setBusy(true)
    try { await action(); await refresh() } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  async function signOut() {
    setBusy(true); setError('')
    try {
      await api.signOut()
      setUser(null)
      setGame(null)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <main className="loading-screen">
        <span className="brand-mark">F<span>✦</span></span>
        <p>Loading your character…</p>
      </main>
    )
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LandingPage
            user={user}
            game={game}
            theme={theme}
            onThemeChange={setTheme}
            characterId={characterId}
            onSelectCharacter={handleSelectCharacter}
            onAuthenticate={authenticate}
            onSignOut={signOut}
            busy={busy}
            error={error}
          />
        }
      />
      <Route
        path="/how-it-works"
        element={<HowItWorksPage user={user} theme={theme} onThemeChange={setTheme} onSignOut={signOut} />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to="/app" replace /> : <AuthScreen key="login" initialMode="login" onSubmit={authenticate} busy={busy} error={error} />}
      />
      <Route
        path="/signup"
        element={user ? <Navigate to="/app" replace /> : <AuthScreen key="signup" initialMode="signup" onSubmit={authenticate} busy={busy} error={error} />}
      />
      <Route
        path="/app"
        element={
          user ? (
            <CommandDeckShell
              user={user}
              game={game}
              busy={busy}
              error={error}
              onDismissError={() => setError('')}
              theme={theme}
              onThemeChange={setTheme}
              characterId={characterId}
              onSelectCharacter={handleSelectCharacter}
              onAction={perform}
              onSignOut={signOut}
            />
          ) : (
            <Navigate to="/login" replace state={{ from: location.pathname }} />
          )
        }
      />
      <Route
        path="/app/:section"
        element={
          user ? (
            <CommandDeckShell
              user={user}
              game={game}
              busy={busy}
              error={error}
              onDismissError={() => setError('')}
              theme={theme}
              onThemeChange={setTheme}
              characterId={characterId}
              onSelectCharacter={handleSelectCharacter}
              onAction={perform}
              onSignOut={signOut}
            />
          ) : (
            <Navigate to="/login" replace state={{ from: location.pathname }} />
          )
        }
      />
      <Route
        path="*"
        element={<NotFoundPage user={user} theme={theme} onThemeChange={setTheme} onSignOut={signOut} />}
      />
    </Routes>
  )
}

export default App

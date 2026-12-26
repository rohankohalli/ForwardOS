import { useState } from 'react'
import './App.css'

const initialHabits = [
  { id: 'move', name: 'Move your body', detail: 'Strength · 3 / 4 this week', skill: 'Strength', progress: 75, icon: '↗', color: 'coral' },
  { id: 'read', name: 'Read for 20 minutes', detail: 'Focus · 2 / 3 this week', skill: 'Focus', progress: 67, icon: '◉', color: 'violet' },
  { id: 'sleep', name: 'Wind down by 11', detail: 'Vitality · 4 / 5 this week', skill: 'Vitality', progress: 80, icon: '☾', color: 'lime' },
]

const navItems = [
  { icon: '⌂', label: 'Bridge', active: true },
  { icon: '✦', label: 'Missions' },
  { icon: '◈', label: 'Skills' },
  { icon: '▤', label: 'Logbook' },
]

function App() {
  const [habits, setHabits] = useState(initialHabits)
  const [completed, setCompleted] = useState([])

  function completeHabit(id) {
    if (completed.includes(id)) return
    setCompleted((current) => [...current, id])
  }

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="ForwardOS home">
          <span className="brand-mark">F<span>✦</span></span>
          <span className="brand-name">forward<span>os</span></span>
        </a>

        <div className="pilot-card">
          <div className="pilot-avatar" aria-hidden="true"><span>✦</span></div>
          <div>
            <p className="eyebrow">YOUR PILOT</p>
            <strong>Cadet Nova</strong>
            <span className="rank">LEVEL 04 <i /> ORBITAL TRAINEE</span>
          </div>
        </div>

        <nav className="nav-list">
          <p className="eyebrow nav-label">YOUR UNIVERSE</p>
          {navItems.map((item) => (
            <a className={`nav-item ${item.active ? 'active' : ''}`} href={`#${item.label.toLowerCase()}`} key={item.label}>
              <span className="nav-icon">{item.icon}</span>{item.label}
              {item.label === 'Missions' && <span className="nav-count">1</span>}
            </a>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="fuel-pill"><span>◉</span><div><b>34</b><small>FUEL CELLS</small></div><span className="fuel-plus">+</span></div>
          <button className="profile-button"><span className="profile-dot">N</span><span>Nova's profile</span><span className="more">···</span></button>
        </div>
      </aside>

      <section className="main-panel" id="top">
        <header className="topbar">
          <div className="breadcrumb"><span>SECTOR 01</span><b>/</b><strong>COMMAND DECK</strong></div>
          <div className="topbar-right"><span className="sync-status"><i /> ALL SYSTEMS NOMINAL</span><button className="help-button" aria-label="Help">?</button></div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow date-line">MONDAY, DECEMBER 28 <span>·</span> CYCLE 52</p>
              <h1>Good to see you,<br /><em>Nova.</em></h1>
              <p className="welcome-copy">Small actions. Real momentum. Your next chapter starts here.</p>
            </div>
            <div className="streak-card">
              <div className="streak-spark">✦</div>
              <div><p className="eyebrow">CURRENT STREAK</p><div className="streak-number">3 <span>weeks</span></div><p className="streak-note">Your rhythm is building.</p></div>
              <div className="streak-orbit" aria-hidden="true"><span>✦</span></div>
            </div>
          </section>

          <section className="mission-card" id="missions">
            <div className="mission-art" aria-hidden="true">
              <div className="planet-ring ring-one" /><div className="planet-ring ring-two" />
              <div className="planet"><span>✦</span></div><div className="orbit-dot" />
            </div>
            <div className="mission-content">
              <div className="mission-kicker"><span className="live-dot" /> TODAY'S MINI MISSION <span className="mission-id">M-021</span></div>
              <h2>Find your<br /><em>steady orbit.</em></h2>
              <p>Log two focus sessions this week to stabilize your signal and build your Focus skill.</p>
              <div className="mission-progress"><div className="mission-progress-head"><span>MISSION PROGRESS</span><b>1 <small>/ 2 sessions</small></b></div><div className="progress-track"><span style={{ width: '50%' }} /></div></div>
            </div>
            <div className="mission-side"><span className="reward-chip">◉ +10 FUEL</span><div className="mission-actions"><button className="feedback-button" aria-label="Good mission">♡</button><button className="feedback-button" aria-label="Not for me">↻</button></div><span className="mission-feedback-label">GOOD FIT?</span></div>
          </section>

          <section className="section-heading" id="habits">
            <div><p className="eyebrow">YOUR DAILY RHYTHM</p><h2>Habits in orbit <span className="heading-count">03</span></h2></div>
            <button className="text-button" onClick={() => setHabits((current) => [...current, { id: `habit-${current.length + 1}`, name: 'New habit', detail: 'Focus · 0 / 3 this week', skill: 'Focus', progress: 0, icon: '+', color: 'violet' }])}>+ <span>Add a habit</span></button>
          </section>

          <section className="habit-list" aria-label="Your habits">
            {habits.map((habit) => {
              const isDone = completed.includes(habit.id)
              return (
                <article className={`habit-card ${isDone ? 'done' : ''}`} key={habit.id}>
                  <div className={`habit-icon ${habit.color}`}>{isDone ? '✓' : habit.icon}</div>
                  <div className="habit-info"><h3>{habit.name}</h3><p>{isDone ? 'Logged today · nice work' : habit.detail}</p></div>
                  <div className="habit-meter"><div className="habit-meter-label"><span>WEEKLY GOAL</span><b>{isDone ? Math.min(100, habit.progress + 25) : habit.progress}%</b></div><div className="progress-track"><span style={{ width: `${isDone ? Math.min(100, habit.progress + 25) : habit.progress}%` }} /></div></div>
                  <button className="log-button" onClick={() => completeHabit(habit.id)} disabled={isDone}>{isDone ? 'Logged' : 'Log today'} <span>{isDone ? '✓' : '+'}</span></button>
                </article>
              )
            })}
          </section>

          <section className="skills-section" id="skills">
            <div className="section-heading skills-heading"><div><p className="eyebrow">BUILT BY YOUR ACTIONS</p><h2>Skills growing <span className="heading-count">03</span></h2></div><button className="text-button" id="logbook">View logbook <span>↗</span></button></div>
            <div className="skill-grid">
              <SkillCard name="Strength" icon="↗" level="04" progress={68} color="coral" total="680 / 1,000 XP" />
              <SkillCard name="Focus" icon="◉" level="03" progress={42} color="violet" total="420 / 600 XP" />
              <SkillCard name="Vitality" icon="☾" level="02" progress={84} color="lime" total="420 / 500 XP" />
            </div>
          </section>

          <footer className="bottom-note"><span>✦</span> PROGRESS ISN'T A STRAIGHT LINE. EVERY RETURN COUNTS.</footer>
        </div>
      </section>
    </main>
  )
}

function SkillCard({ name, icon, level, progress, color, total }) {
  return <article className="skill-card"><div className={`skill-icon ${color}`}>{icon}</div><div className="skill-main"><div className="skill-title"><h3>{name}</h3><span>LVL {level}</span></div><div className="progress-track"><span className={color} style={{ width: `${progress}%` }} /></div><p>{total}</p></div><span className="skill-chevron">↗</span></article>
}

export default App

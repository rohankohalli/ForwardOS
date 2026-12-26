import { useState } from 'react'
import SkillCard from './SkillCard.jsx'

const starterHabits = [
  { id: 'move', name: 'Move your body', detail: 'Strength · 3 / 4 this week', progress: 75, icon: '↗', color: 'coral' },
  { id: 'read', name: 'Read for 20 minutes', detail: 'Focus · 2 / 3 this week', progress: 67, icon: '◉', color: 'violet' },
  { id: 'sleep', name: 'Wind down by 11', detail: 'Vitality · 4 / 5 this week', progress: 80, icon: '☾', color: 'lime' },
]

function CommandDeck({ onNavigate }) {
  const [habits, setHabits] = useState(starterHabits)
  const [completed, setCompleted] = useState([])

  function completeHabit(id) {
    setCompleted((current) => current.includes(id) ? current : [...current, id])
  }

  function addHabit() {
    setHabits((current) => [...current, {
      id: `habit-${current.length + 1}`,
      name: 'New habit',
      detail: 'Focus · 0 / 3 this week',
      progress: 0,
      icon: '+',
      color: 'violet',
    }])
  }

  return (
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

      <MissionPanel />

      <section className="section-heading" id="habits">
        <div><p className="eyebrow">YOUR DAILY RHYTHM</p><h2>Habits in orbit <span className="heading-count">{String(habits.length).padStart(2, '0')}</span></h2></div>
        <button className="text-button" onClick={addHabit}>+ <span>Add a habit</span></button>
      </section>

      <section className="habit-list" aria-label="Your habits">
        {habits.map((habit) => {
          const isDone = completed.includes(habit.id)
          const progress = isDone ? Math.min(100, habit.progress + 25) : habit.progress
          return (
            <article className={`habit-card ${isDone ? 'done' : ''}`} key={habit.id}>
              <div className={`habit-icon ${habit.color}`}>{isDone ? '✓' : habit.icon}</div>
              <div className="habit-info"><h3>{habit.name}</h3><p>{isDone ? 'Logged today · nice work' : habit.detail}</p></div>
              <div className="habit-meter"><div className="habit-meter-label"><span>WEEKLY GOAL</span><b>{progress}%</b></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div>
              <button className="log-button" onClick={() => completeHabit(habit.id)} disabled={isDone}>{isDone ? 'Logged' : 'Log today'} <span>{isDone ? '✓' : '+'}</span></button>
            </article>
          )
        })}
      </section>

      <section className="skills-section" id="skills">
        <div className="section-heading skills-heading"><div><p className="eyebrow">BUILT BY YOUR ACTIONS</p><h2>Skills growing <span className="heading-count">03</span></h2></div><button className="text-button" onClick={() => onNavigate('logbook')}>View logbook <span>↗</span></button></div>
        <div className="skill-grid">
          <SkillCard name="Strength" icon="↗" level="04" progress={68} color="coral" total="680 / 1,000 XP" />
          <SkillCard name="Focus" icon="◉" level="03" progress={42} color="violet" total="420 / 600 XP" />
          <SkillCard name="Vitality" icon="☾" level="02" progress={84} color="lime" total="420 / 500 XP" />
        </div>
      </section>

      <WeeklyActivity />

      <footer className="bottom-note"><span>✦</span> PROGRESS ISN'T A STRAIGHT LINE. EVERY RETURN COUNTS.</footer>
    </div>
  )
}

function MissionPanel() {
  return (
    <section className="mission-card" id="missions">
      <div className="mission-art" aria-hidden="true"><div className="planet-ring ring-one" /><div className="planet-ring ring-two" /><div className="planet"><span>✦</span></div><div className="orbit-dot" /></div>
      <div className="mission-content">
        <div className="mission-kicker"><span className="live-dot" /> TODAY'S MINI MISSION <span className="mission-id">M-021</span></div>
        <h2>Find your<br /><em>steady orbit.</em></h2>
        <p>Log two focus sessions this week to stabilize your signal and build your Focus skill.</p>
        <div className="mission-progress"><div className="mission-progress-head"><span>MISSION PROGRESS</span><b>1 <small>/ 2 sessions</small></b></div><div className="progress-track"><span style={{ width: '50%' }} /></div></div>
      </div>
      <div className="mission-side"><span className="reward-chip">◉ +10 FUEL</span><div className="mission-actions"><button className="feedback-button" aria-label="Good mission">♡</button><button className="feedback-button" aria-label="Not for me">↻</button></div><span className="mission-feedback-label">GOOD FIT?</span></div>
    </section>
  )
}

function WeeklyActivity() {
  const days = [
    { label: 'M', complete: true, count: 3 },
    { label: 'T', complete: true, count: 2 },
    { label: 'W', complete: true, count: 2 },
    { label: 'T', complete: false, count: 0, today: true },
    { label: 'F', complete: false, count: 0 },
    { label: 'S', complete: false, count: 0 },
    { label: 'S', complete: false, count: 0 },
  ]

  return (
    <section className="weekly-activity" id="logbook">
      <div className="activity-heading"><div><p className="eyebrow">YOUR LOGBOOK</p><h2>This week, in motion</h2></div><span className="activity-total"><b>7</b> actions logged</span></div>
      <div className="activity-days" aria-label="Weekly activity">
        {days.map((day, index) => <div className={`activity-day ${day.complete ? 'complete' : ''} ${day.today ? 'today' : ''}`} key={`${day.label}-${index}`}><span>{day.label}</span><i>{day.complete ? '✦' : day.today ? '·' : ''}</i></div>)}
      </div>
      <p className="activity-note">Three days in a row—your focus and strength are building together.</p>
    </section>
  )
}

export default CommandDeck

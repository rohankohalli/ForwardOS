import { useMemo, useState } from 'react'
import ThemePicker from './ThemePicker.jsx'
import { api } from '../lib/api.js'

const SKILLS = ['Strength', 'Focus', 'Vitality']
const COLORS = { Strength: 'coral', Focus: 'violet', Vitality: 'lime' }
const ICONS = { Strength: '↗', Focus: '◉', Vitality: '☾' }

function localToday(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

function localDateFor(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

function mondayFor(localDate) {
  const date = new Date(`${localDate}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}

function addLocalDays(localDate, amount) {
  const date = new Date(`${localDate}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

function streakBeforeCurrentWeek(habit, logs, today, timeZone) {
  const currentWeek = mondayFor(today)
  const createdWeek = mondayFor(localDateFor(new Date(habit.createdAt), timeZone))
  let week = addLocalDays(createdWeek, 7)
  let streak = 0
  while (week < currentWeek) {
    const weekEnd = addLocalDays(week, 6)
    const completedDates = new Set(logs
      .filter((log) => log.habitId === habit.id && log.kind === 'good' && !log.isUndone && log.localDate >= week && log.localDate <= weekEnd)
      .map((log) => log.localDate))
    streak = completedDates.size >= habit.weeklyTarget ? streak + 1 : Math.max(0, streak - 2)
    week = addLocalDays(week, 7)
  }
  return streak
}

function levelForXp(total) {
  let level = 1
  let xp = Math.max(0, total)
  while (xp >= level * 100) { xp -= level * 100; level += 1 }
  return { level, into: xp, next: level * 100 }
}

function CommandDeck({ user, game, busy, theme, onThemeChange, onAction }) {
  const [goalTitle, setGoalTitle] = useState('')
  const [goalSkill, setGoalSkill] = useState('Strength')
  const [habitTitle, setHabitTitle] = useState('')
  const [habitGoal, setHabitGoal] = useState('')
  const [habitKind, setHabitKind] = useState('good')
  const [target, setTarget] = useState(3)
  const [weeklyLimit, setWeeklyLimit] = useState(2)
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const today = localToday(user.timeZone)
  const logs = game?.recentLogs ?? []
  const habits = game?.habits ?? []
  const goals = game?.goals ?? []
  const goodHabits = habits.filter((habit) => habit.kind === 'good')
  const badHabits = habits.filter((habit) => habit.kind === 'bad')
  const skills = game?.skills ?? []
  const weekDates = useMemo(() => {
    const dates = []
    const base = new Date(`${today}T00:00:00.000Z`)
    base.setUTCDate(base.getUTCDate() - ((base.getUTCDay() + 6) % 7))
    for (let i = 0; i < 7; i += 1) { const date = new Date(base); date.setUTCDate(date.getUTCDate() + i); dates.push(date.toISOString().slice(0, 10)) }
    return dates
  }, [today])
  const weekCounts = weekDates.map((date) => logs.filter((log) => log.localDate === date && log.kind === 'good' && !log.isUndone).length)
  const weekLogCount = weekCounts.reduce((sum, count) => sum + count, 0)
  const previousWeekStart = useMemo(() => { const date = new Date(`${weekDates[0]}T00:00:00.000Z`); date.setUTCDate(date.getUTCDate() - 7); return date.toISOString().slice(0, 10) }, [weekDates])
  const totalXp = game?.playerState?.totalXp ?? 0
  const pilotLevel = levelForXp(totalXp)
  const strongestSkill = [...skills].sort((a, b) => b.xp - a.xp)[0]?.skill ?? 'Strength'
  const firstName = user.email.split('@')[0]

  function createGoal(event) {
    event.preventDefault()
    onAction(async () => { await api.createGoal(goalTitle, goalSkill); setGoalTitle(''); setShowGoalForm(false) })
  }
  function createHabit(event) {
    event.preventDefault()
    const values = habitKind === 'good'
      ? { title: habitTitle, kind: 'good', goalId: habitGoal, weeklyTarget: Number(target) }
      : { title: habitTitle, kind: 'bad', weeklyLimit: Number(weeklyLimit) }
    onAction(async () => { await api.createHabit(values); setHabitTitle(''); setShowHabitForm(false) })
  }

  return (
    <div className="page-content">
      <section className="welcome-row">
        <div><p className="eyebrow date-line">{new Intl.DateTimeFormat('en', { timeZone: user.timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()} <span>·</span> YOUR LOCAL CYCLE</p><h1>Good to see you,<br /><em>{firstName}.</em></h1><p className="welcome-copy">Every action shapes the person you’re becoming.</p></div>
        <div className="streak-card"><div className="streak-spark">✦</div><div><p className="eyebrow">CHARACTER LEVEL</p><div className="streak-number">{String(pilotLevel.level).padStart(2, '0')} <span>· {totalXp} XP</span></div><p className="streak-note">{pilotLevel.next - pilotLevel.into} XP to your next level</p></div><div className="streak-orbit" aria-hidden="true"><span>✦</span></div></div>
      </section>

      <ThemePicker selected={theme} onSelect={onThemeChange} />
      <FlightTelemetry actions={weekLogCount} goals={goals.length} level={pilotLevel.level} nextXp={pilotLevel.next - pilotLevel.into} />
      <CharacterDossier name={firstName} skills={skills} totalXp={totalXp} level={pilotLevel} strongestSkill={strongestSkill} />

      <section className="section-heading" id="habits"><div><p className="eyebrow">YOUR DAILY RHYTHM</p><h2>Habits you’re building <span className="heading-count">{String(habits.length).padStart(2, '0')}</span></h2></div><button className="text-button" onClick={() => setShowHabitForm((open) => !open)}>+ <span>Add a habit</span></button></section>
      {showHabitForm && <form className="inline-form" onSubmit={createHabit}><label>Habit<input required maxLength="100" value={habitTitle} onChange={(event) => setHabitTitle(event.target.value)} placeholder="e.g. Walk after lunch" /></label><label>Habit type<select value={habitKind} onChange={(event) => setHabitKind(event.target.value)}><option value="good">Build a good habit</option><option value="bad">Reduce a habit</option></select></label>{habitKind === 'good' ? <><label>Goal<select required value={habitGoal} onChange={(event) => setHabitGoal(event.target.value)}><option value="">Choose a goal</option>{goals.map((goal) => <option value={goal.id} key={goal.id}>{goal.title} · {goal.skill}</option>)}</select></label><label>Times per week<select value={target} onChange={(event) => setTarget(event.target.value)}>{[1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value}>{value}</option>)}</select></label></> : <label>Weekly limit<select value={weeklyLimit} onChange={(event) => setWeeklyLimit(event.target.value)}>{[0, 1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value}>{value}</option>)}</select></label>}<button className="primary-button" disabled={busy || (habitKind === 'good' && !goals.length)}>Create habit <span>→</span></button>{habitKind === 'good' && !goals.length && <small>Create a goal first to attach this habit.</small>}</form>}
      <section className="habit-list" aria-label="Your habits">
        {goodHabits.length === 0 && <div className="empty-card"><span className="empty-icon">✦</span><div><h3>Your first small action starts here.</h3><p>Create a goal, then attach a habit that helps you move toward it.</p></div>{goals.length ? <button className="text-button" onClick={() => setShowHabitForm(true)}>Add a habit →</button> : <button className="text-button" onClick={() => setShowGoalForm(true)}>Create a goal →</button>}</div>}
        {goodHabits.map((habit) => {
          const habitLogs = logs.filter((log) => log.habitId === habit.id && log.kind === 'good' && !log.isUndone)
          const count = habitLogs.filter((log) => weekDates.includes(log.localDate)).length
          const doneToday = habitLogs.some((log) => log.localDate === today)
          const goal = goals.find((item) => item.id === habit.goalId)
          const progress = Math.min(100, Math.round((count / habit.weeklyTarget) * 100))
          const streak = streakBeforeCurrentWeek(habit, logs, today, user.timeZone)
          return <article className={`habit-card ${doneToday ? 'done' : ''}`} key={habit.id}><div className={`habit-icon ${COLORS[goal?.skill] ?? 'violet'}`}>{doneToday ? '✓' : ICONS[goal?.skill] ?? '✦'}</div><div className="habit-info"><h3>{habit.title}</h3><p>{goal?.skill ?? 'Goal'} · {count} / {habit.weeklyTarget} this week{streak ? ` · ${streak} week streak` : ''}</p></div><div className="habit-meter"><div className="habit-meter-label"><span>WEEKLY GOAL</span><b>{progress}%</b></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div><button className="log-button" onClick={() => onAction(() => api.logHabit(habit.id, today))} disabled={busy || doneToday}>{doneToday ? 'Logged' : 'Log today'} <span>{doneToday ? '✓' : '+'}</span></button></article>
        })}
        {badHabits.map((habit) => <BadHabitCard key={habit.id} habit={habit} weekStart={previousWeekStart} logs={logs} busy={busy} onReview={(count) => onAction(() => api.reviewBadHabit(habit.id, previousWeekStart, count))} />)}
      </section>

      <section className="goals-section" id="goals"><div className="section-heading"><div><p className="eyebrow">WHAT YOU’RE WORKING TOWARD</p><h2>Your goals <span className="heading-count">{String(goals.length).padStart(2, '0')}</span></h2></div><button className="text-button" onClick={() => setShowGoalForm((open) => !open)}>+ <span>Add a goal</span></button></div>
        {showGoalForm && <form className="inline-form" onSubmit={createGoal}><label>Goal<input required maxLength="100" value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="e.g. Feel stronger and more energetic" /></label><label>Grow this skill<select value={goalSkill} onChange={(event) => setGoalSkill(event.target.value)}>{SKILLS.map((skill) => <option key={skill}>{skill}</option>)}</select></label><button className="primary-button" disabled={busy}>Create goal <span>→</span></button></form>}
        <div className="goal-grid">{goals.map((goal) => <article className="goal-card" key={goal.id}><span className={`goal-symbol ${COLORS[goal.skill]}`}>{ICONS[goal.skill]}</span><div><p className="eyebrow">{goal.skill.toUpperCase()} PATH</p><h3>{goal.title}</h3><p>{goodHabits.filter((habit) => habit.goalId === goal.id).length} habits supporting this goal</p></div></article>)}</div>
        {!goals.length && <div className="empty-card goal-empty"><span className="empty-icon">◎</span><div><h3>Give your progress a direction.</h3><p>Choose one thing you want to build toward. You can change course as you learn.</p></div><button className="text-button" onClick={() => setShowGoalForm(true)}>Create your first goal →</button></div>}
      </section>

      <WeeklyActivity dates={weekDates} counts={weekCounts} total={weekLogCount} logs={logs} busy={busy} onUndo={(id) => onAction(() => api.undoLog(id))} />
      <footer className="bottom-note"><span>✦</span> YOUR PROGRESS IS BECOMING PART OF WHO YOU ARE.</footer>
    </div>
  )
}

function FlightTelemetry({ actions, goals, level, nextXp }) {
  const cards = [
    { icon: '✦', label: 'THIS WEEK', value: String(actions).padStart(2, '0'), detail: actions === 1 ? 'action logged' : 'actions logged', color: 'coral' },
    { icon: '◎', label: 'YOUR DIRECTION', value: String(goals).padStart(2, '0'), detail: goals === 1 ? 'active goal' : 'active goals', color: 'violet' },
    { icon: '↗', label: 'CHARACTER LEVEL', value: String(level).padStart(2, '0'), detail: 'built from your actions', color: 'lime' },
    { icon: '⌁', label: 'NEXT LEVEL', value: String(nextXp), detail: 'XP to grow again', color: 'violet' },
  ]
  return <section className="flight-telemetry" aria-label="Character progress"><div className="telemetry-heading"><span className="live-dot" /><span>YOUR PROGRESS, IN VIEW</span><i>UPDATED FROM YOUR LOGS</i></div><div className="telemetry-grid">{cards.map((card) => <article className={`telemetry-card ${card.color}`} key={card.label}><div className={`telemetry-icon ${card.color}`}>{card.icon}</div><div className="telemetry-copy"><span className="eyebrow">{card.label}</span><strong>{card.value}</strong><small>{card.detail}</small></div><span className="telemetry-spark" aria-hidden="true">✧</span></article>)}</div></section>
}

function CharacterDossier({ name, skills, totalXp, level, strongestSkill }) {
  const levelPercent = Math.round((level.into / level.next) * 100)
  return <section className={`character-dossier affinity-${COLORS[strongestSkill]}`} id="skills"><div className="dossier-heading"><div><p className="eyebrow">CHARACTER PROFILE</p><h2>The person you’re becoming</h2></div><span className="dossier-rank">LEVEL {String(level.level).padStart(2, '0')}</span></div><div className="dossier-body"><div className="character-portrait" aria-label={`${name}, character level ${level.level}`} role="img"><div className="portrait-orbit orbit-a" /><div className="portrait-orbit orbit-b" /><div className="portrait-glow" /><div className="portrait-helmet"><i /><b /><span /></div><div className="portrait-shoulders" /><span className="portrait-star">✦</span></div><div className="character-identity"><p className="eyebrow">PILOT · {name.toUpperCase()}</p><h3>{name}</h3><p className="character-flavor">Your strongest signal is <strong>{strongestSkill}</strong>. Each action adds to this character’s story.</p><div className="character-xp"><div><span>LEVEL PROGRESS</span><b>{level.into} / {level.next} XP</b></div><div className="character-xp-track"><i style={{ width: `${levelPercent}%` }} /></div><small>{totalXp} total XP earned</small></div></div><div className="character-attributes"><p className="eyebrow">ATTRIBUTES</p>{SKILLS.map((skill) => { const xp = skills.find((entry) => entry.skill === skill)?.xp ?? 0; const skillLevel = levelForXp(xp); const progress = Math.round((skillLevel.into / skillLevel.next) * 100); return <div className="attribute-row" key={skill}><span className={`attribute-icon ${COLORS[skill]}`}>{ICONS[skill]}</span><div className="attribute-main"><div><strong>{skill}</strong><b>LV {String(skillLevel.level).padStart(2, '0')}</b></div><div className="attribute-track"><i className={COLORS[skill]} style={{ width: `${progress}%` }} /></div><small>{skillLevel.into} / {skillLevel.next} XP</small></div></div> })}</div></div></section>
}

function BadHabitCard({ habit, weekStart, logs, busy, onReview }) {
  const [occurrenceCount, setOccurrenceCount] = useState(0)
  const reviewDate = new Date(`${weekStart}T00:00:00.000Z`)
  reviewDate.setUTCDate(reviewDate.getUTCDate() + 6)
  const reviewed = logs.some((log) => log.habitId === habit.id && log.kind === 'badWeekReview' && log.localDate === reviewDate.toISOString().slice(0, 10))
  return <article className="habit-card bad-habit-card"><div className="habit-icon violet">↘</div><div className="habit-info"><h3>{habit.title}</h3><p>Weekly limit · {habit.weeklyLimit} times</p></div>{reviewed ? <p className="gentle-copy">Last week checked in ✓</p> : <form className="habit-review" onSubmit={(event) => { event.preventDefault(); onReview(Number(occurrenceCount)) }}><label>Last week<input type="number" min="0" max="7" value={occurrenceCount} onChange={(event) => setOccurrenceCount(event.target.value)} /></label><button disabled={busy}>Review week</button></form>}</article>
}

function WeeklyActivity({ dates, counts, total, logs, busy, onUndo }) {
  return <section className="weekly-activity" id="logbook"><div className="activity-heading"><div><p className="eyebrow">YOUR LOGBOOK</p><h2>This week, in motion</h2></div><span className="activity-total"><b>{total}</b> actions logged</span></div><div className="activity-days" aria-label="Weekly activity">{dates.map((date, index) => <div className={`activity-day ${counts[index] ? 'complete' : ''}`} key={date}><span>{new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))}</span><i>{counts[index] ? `✦${counts[index] > 1 ? counts[index] : ''}` : ''}</i></div>)}</div><p className="activity-note">{total ? 'Every logged action is proof that you showed up.' : 'Your first log will light up this week.'}</p><div className="recent-logs">{logs.slice(0, 5).map((log) => <div className={`recent-log ${log.isUndone ? 'undone' : ''}`} key={log.id}><span>✦</span><strong>{log.kind === 'good' ? (log.isUndone ? 'Log corrected' : 'Habit logged') : 'Weekly check-in'}</strong><time>{log.localDate}</time>{log.kind === 'good' && !log.isUndone && <button disabled={busy} onClick={() => onUndo(log.id)}>Undo</button>}</div>)}</div></section>
}

export default CommandDeck

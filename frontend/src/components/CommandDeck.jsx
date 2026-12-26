import { useMemo, useState } from 'react'
import SkillCard from './SkillCard.jsx'
import { api } from '../lib/api.js'

const COLORS = { Strength: 'coral', Focus: 'violet', Vitality: 'lime' }
const ICONS = { Strength: '↗', Focus: '◉', Vitality: '☾' }
const SKILLS = ['Strength', 'Focus', 'Vitality']

function localToday(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

function levelForXp(total) {
  let level = 1; let xp = Math.max(0, total)
  while (xp >= level * 100) { xp -= level * 100; level += 1 }
  return { level, into: xp, next: level * 100 }
}

function CommandDeck({ user, game, busy, onAction, onNavigate }) {
  const [goalTitle, setGoalTitle] = useState('')
  const [goalSkill, setGoalSkill] = useState('Strength')
  const [habitTitle, setHabitTitle] = useState('')
  const [habitGoal, setHabitGoal] = useState('')
  const [habitKind, setHabitKind] = useState('good')
  const [target, setTarget] = useState(3)
  const [weeklyLimit, setWeeklyLimit] = useState(2)
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [expeditionSkill, setExpeditionSkill] = useState('Strength')
  const today = localToday(user.timeZone)
  const logs = game?.recentLogs ?? []
  const habits = game?.habits ?? []
  const goodHabits = habits.filter((habit) => habit.kind === 'good')
  const badHabits = habits.filter((habit) => habit.kind === 'bad')
  const skillMap = useMemo(() => new Map((game?.skills ?? []).map((skill) => [skill.skill, skill])), [game?.skills])
  const weekDates = useMemo(() => {
    const dates = []
    const base = new Date(`${today}T00:00:00.000Z`)
    const mondayOffset = (base.getUTCDay() + 6) % 7
    base.setUTCDate(base.getUTCDate() - mondayOffset)
    for (let i = 0; i < 7; i += 1) { const date = new Date(base); date.setUTCDate(date.getUTCDate() + i); dates.push(date.toISOString().slice(0, 10)) }
    return dates
  }, [today])
  const weekCounts = weekDates.map((date) => logs.filter((log) => log.localDate === date && log.kind === 'good' && !log.isUndone).length)
  const weekLogCount = weekCounts.reduce((sum, count) => sum + count, 0)
  const previousWeekStart = useMemo(() => { const date = new Date(`${weekDates[0]}T00:00:00.000Z`); date.setUTCDate(date.getUTCDate() - 7); return date.toISOString().slice(0, 10) }, [weekDates])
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
        <div><p className="eyebrow date-line">{new Intl.DateTimeFormat('en', { timeZone: user.timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()} <span>·</span> YOUR LOCAL CYCLE</p><h1>Good to see you,<br /><em>{firstName}.</em></h1><p className="welcome-copy">Small actions. Real momentum. Your next chapter starts here.</p></div>
        <div className="streak-card"><div className="streak-spark">✦</div><div><p className="eyebrow">TOTAL EXPERIENCE</p><div className="streak-number">{game?.playerState?.totalXp ?? 0} <span>XP</span></div><p className="streak-note">Every action moves you forward.</p></div><div className="streak-orbit" aria-hidden="true"><span>✦</span></div></div>
      </section>

      <MissionPanel missions={game?.missions ?? []} busy={busy} onFeedback={(id, rating) => onAction(() => api.missionFeedback(id, rating))} />

      <section className="section-heading" id="habits"><div><p className="eyebrow">YOUR DAILY RHYTHM</p><h2>Habits in orbit <span className="heading-count">{String(goodHabits.length + badHabits.length).padStart(2, '0')}</span></h2></div><button className="text-button" onClick={() => setShowHabitForm((open) => !open)}>+ <span>Add a habit</span></button></section>
      {showHabitForm && <form className="inline-form" onSubmit={createHabit}><label>Habit<input required maxLength="100" value={habitTitle} onChange={(event) => setHabitTitle(event.target.value)} placeholder="e.g. Walk after lunch" /></label><label>Habit type<select value={habitKind} onChange={(event) => setHabitKind(event.target.value)}><option value="good">Build a good habit</option><option value="bad">Reduce a habit</option></select></label>{habitKind === 'good' ? <><label>Goal<select required value={habitGoal} onChange={(event) => setHabitGoal(event.target.value)}><option value="">Choose a goal</option>{(game?.goals ?? []).map((goal) => <option value={goal.id} key={goal.id}>{goal.title} · {goal.skill}</option>)}</select></label><label>Times per week<select value={target} onChange={(event) => setTarget(event.target.value)}>{[1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value}>{value}</option>)}</select></label></> : <label>Weekly limit<select value={weeklyLimit} onChange={(event) => setWeeklyLimit(event.target.value)}>{[0, 1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value}>{value}</option>)}</select></label>}<button className="primary-button" disabled={busy || (habitKind === 'good' && !game?.goals?.length)}>Create habit <span>→</span></button>{habitKind === 'good' && !game?.goals?.length && <small>Create a goal first to attach this habit.</small>}</form>}
      <section className="habit-list" aria-label="Your habits">
        {goodHabits.length === 0 && <div className="empty-card"><span className="empty-icon">✦</span><div><h3>Your first small action starts here.</h3><p>Create a goal, then attach a habit that helps you move toward it.</p></div>{game?.goals?.length ? <button className="text-button" onClick={() => setShowHabitForm(true)}>Add a habit →</button> : <button className="text-button" onClick={() => setShowGoalForm(true)}>Create a goal →</button>}</div>}
        {goodHabits.map((habit) => {
          const habitLogs = logs.filter((log) => log.habitId === habit.id && log.kind === 'good' && !log.isUndone)
          const count = habitLogs.filter((log) => weekDates.includes(log.localDate)).length
          const doneToday = habitLogs.some((log) => log.localDate === today)
          const goal = game.goals.find((item) => item.id === habit.goalId)
          const progress = Math.min(100, Math.round((count / habit.weeklyTarget) * 100))
          return <article className={`habit-card ${doneToday ? 'done' : ''}`} key={habit.id}><div className={`habit-icon ${COLORS[goal?.skill] ?? 'violet'}`}>{doneToday ? '✓' : ICONS[goal?.skill] ?? '✦'}</div><div className="habit-info"><h3>{habit.title}</h3><p>{goal?.skill ?? 'Goal'} · {count} / {habit.weeklyTarget} this week</p></div><div className="habit-meter"><div className="habit-meter-label"><span>WEEKLY GOAL</span><b>{progress}%</b></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div><button className="log-button" onClick={() => onAction(() => api.logHabit(habit.id, today))} disabled={busy || doneToday}>{doneToday ? 'Logged' : 'Log today'} <span>{doneToday ? '✓' : '+'}</span></button></article>
        })}
        {badHabits.map((habit) => <BadHabitCard key={habit.id} habit={habit} weekStart={previousWeekStart} logs={logs} busy={busy} onReview={(count) => onAction(() => api.reviewBadHabit(habit.id, previousWeekStart, count))} />)}
      </section>

      <section className="goals-section" id="goals"><div className="section-heading"><div><p className="eyebrow">WHAT YOU’RE WORKING TOWARD</p><h2>Your goals <span className="heading-count">{String(game?.goals?.length ?? 0).padStart(2, '0')}</span></h2></div><button className="text-button" onClick={() => setShowGoalForm((open) => !open)}>+ <span>Add a goal</span></button></div>
        {showGoalForm && <form className="inline-form" onSubmit={createGoal}><label>Goal<input required maxLength="100" value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="e.g. Feel stronger and more energetic" /></label><label>Grow this skill<select value={goalSkill} onChange={(event) => setGoalSkill(event.target.value)}>{SKILLS.map((skill) => <option key={skill}>{skill}</option>)}</select></label><button className="primary-button" disabled={busy}>Create goal <span>→</span></button></form>}
        <div className="goal-grid">{(game?.goals ?? []).map((goal) => <article className="goal-card" key={goal.id}><span className={`goal-symbol ${COLORS[goal.skill]}`}>{ICONS[goal.skill]}</span><div><p className="eyebrow">{goal.skill.toUpperCase()} PATH</p><h3>{goal.title}</h3><p>{goodHabits.filter((habit) => habit.goalId === goal.id).length} habits supporting this goal</p></div></article>)}</div>
        {!game?.goals?.length && <div className="empty-card goal-empty"><span className="empty-icon">◎</span><div><h3>Give your progress a direction.</h3><p>Choose one thing you want to build toward. You can change course as you learn.</p></div><button className="text-button" onClick={() => setShowGoalForm(true)}>Create your first goal →</button></div>}
      </section>

      <section className="skills-section" id="skills"><div className="section-heading skills-heading"><div><p className="eyebrow">BUILT BY YOUR ACTIONS</p><h2>Skills growing <span className="heading-count">03</span></h2></div><button className="text-button" onClick={() => onNavigate('logbook')}>View logbook <span>↗</span></button></div><div className="skill-grid">{SKILLS.map((skill) => { const xp = skillMap.get(skill)?.xp ?? 0; const level = levelForXp(xp); return <SkillCard key={skill} name={skill} icon={ICONS[skill]} level={String(level.level).padStart(2, '0')} progress={Math.round((level.into / level.next) * 100)} color={COLORS[skill]} total={`${level.into} / ${level.next} XP`} /> })}</div></section>

      <WeeklyActivity dates={weekDates} counts={weekCounts} total={weekLogCount} logs={logs} busy={busy} onUndo={(id) => onAction(() => api.undoLog(id))} />
      <ExpeditionPanel expeditions={game?.expeditions ?? []} skills={game?.skills ?? []} playerState={game?.playerState} skill={expeditionSkill} onSkill={setExpeditionSkill} busy={busy} onLaunch={(id, reward) => onAction(() => api.launchExpedition(id, expeditionSkill, reward))} />
      <footer className="bottom-note"><span>✦</span> PROGRESS ISN’T A STRAIGHT LINE. EVERY RETURN COUNTS.</footer>
    </div>
  )
}

function BadHabitCard({ habit, weekStart, logs, busy, onReview }) {
  const [occurrenceCount, setOccurrenceCount] = useState(0)
  const reviewDate = new Date(`${weekStart}T00:00:00.000Z`)
  reviewDate.setUTCDate(reviewDate.getUTCDate() + 6)
  const reviewed = logs.some((log) => log.habitId === habit.id && log.kind === 'badWeekReview' && log.localDate === reviewDate.toISOString().slice(0, 10))
  return <article className="habit-card bad-habit-card"><div className="habit-icon violet">↘</div><div className="habit-info"><h3>{habit.title}</h3><p>Weekly limit · {habit.weeklyLimit} times</p></div>{reviewed ? <p className="gentle-copy">Last week checked in ✓</p> : <form className="habit-review" onSubmit={(event) => { event.preventDefault(); onReview(Number(occurrenceCount)) }}><label>Last week<input type="number" min="0" max="7" value={occurrenceCount} onChange={(event) => setOccurrenceCount(event.target.value)} /></label><button disabled={busy}>Review week</button></form>}</article>
}

function MissionPanel({ missions, busy, onFeedback }) {
  const mission = missions[0]
  return <><section className="mission-card" id="missions"><div className="mission-art" aria-hidden="true"><div className="planet-ring ring-one" /><div className="planet-ring ring-two" /><div className="planet"><span>✦</span></div><div className="orbit-dot" /></div>{mission ? <><div className="mission-content"><div className="mission-kicker"><span className="live-dot" /> THIS WEEK’S MINI MISSION <span className="mission-id">{mission.completedAt ? 'COMPLETE' : 'ACTIVE'}</span></div><h2>{mission.title}</h2><p>{mission.description}</p><div className="mission-progress"><div className="mission-progress-head"><span>MISSION PROGRESS</span><b>{mission.progress} <small>/ {mission.requiredLogs} actions</small></b></div><div className="progress-track"><span style={{ width: `${Math.min(100, mission.progress / mission.requiredLogs * 100)}%` }} /></div></div></div><div className="mission-side"><span className="reward-chip">◉ +{mission.fuelReward} FUEL</span><div className="mission-actions"><button className="feedback-button" disabled={busy} onClick={() => onFeedback(mission.id, 'good')} aria-label="Good mission">♡</button><button className="feedback-button" disabled={busy} onClick={() => onFeedback(mission.id, 'notForMe')} aria-label="Not for me">↻</button></div><span className="mission-feedback-label">GOOD FIT?</span></div></> : <div className="mission-content"><div className="mission-kicker"><span className="live-dot" /> YOUR NEXT MISSION</div><h2>Your orbit is<br /><em>ready to begin.</em></h2><p>Add a goal and a habit. A small mission will be waiting for you.</p></div>}</section>{missions.length > 1 && <div className="mission-roster" aria-label="Other weekly missions">{missions.slice(1).map((entry) => <article className="mission-mini" key={entry.id}><div><p className="eyebrow">{entry.skill ? `${entry.skill.toUpperCase()} MISSION` : 'MOMENTUM MISSION'}</p><h3>{entry.title}</h3><p>{entry.description}</p></div><div className="mission-mini-progress"><b>{entry.progress}/{entry.requiredLogs}</b><div className="progress-track"><span style={{ width: `${Math.min(100, entry.progress / entry.requiredLogs * 100)}%` }} /></div><small>{entry.completedAt ? 'Complete' : `◉ +${entry.fuelReward} fuel`}</small><div className="mission-actions"><button className="feedback-button" disabled={busy} onClick={() => onFeedback(entry.id, 'good')} aria-label={`Good mission: ${entry.title}`}>♡</button><button className="feedback-button" disabled={busy} onClick={() => onFeedback(entry.id, 'notForMe')} aria-label={`Not for me: ${entry.title}`}>↻</button></div></div></article>)}</div>}</>
}

function WeeklyActivity({ dates, counts, total, logs, busy, onUndo }) {
  return <section className="weekly-activity" id="logbook"><div className="activity-heading"><div><p className="eyebrow">YOUR LOGBOOK</p><h2>This week, in motion</h2></div><span className="activity-total"><b>{total}</b> actions logged</span></div><div className="activity-days" aria-label="Weekly activity">{dates.map((date, index) => <div className={`activity-day ${counts[index] ? 'complete' : ''}`} key={date}><span>{new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))}</span><i>{counts[index] ? `✦${counts[index] > 1 ? counts[index] : ''}` : ''}</i></div>)}</div><p className="activity-note">{total ? 'Every logged action is a little proof that you showed up.' : 'Your first log will light up this week.'}</p><div className="recent-logs">{logs.slice(0, 5).map((log) => <div className={`recent-log ${log.isUndone ? 'undone' : ''}`} key={log.id}><span>✦</span><strong>{log.kind === 'good' ? (log.isUndone ? 'Log corrected' : 'Habit logged') : 'Weekly check-in'}</strong><time>{log.localDate}</time>{log.kind === 'good' && !log.isUndone && <button disabled={busy} onClick={() => onUndo(log.id)}>Undo</button>}</div>)}</div></section>
}

function ExpeditionPanel({ expeditions, skills, playerState, skill, onSkill, busy, onLaunch }) {
  const completed = new Set(expeditions.map((entry) => entry.expeditionId))
  const nextId = [1, 2, 3].find((id) => !completed.has(id))
  const xp = skills.find((entry) => entry.skill === skill)?.xp ?? 0
  const level = levelForXp(xp).level
  const cost = nextId ? Math.max(0, nextId * 10 - expeditions.filter((entry) => entry.rewardChoice === 'discount').length * 5) : 0
  return <section className="expedition-panel" id="expeditions"><div><p className="eyebrow">LONGER RANGE</p><h2>Expeditions</h2><p className="expedition-copy">Spend fuel to mark a milestone and choose a permanent upgrade for your future runs.</p></div>{nextId ? <div className="expedition-launch"><div><span className="expedition-number">0{nextId}</span><strong>Expedition {nextId}</strong><small>Requires skill level {nextId} · {cost} fuel</small></div><label>Skill<select value={skill} onChange={(event) => onSkill(event.target.value)}>{SKILLS.map((name) => <option key={name}>{name}</option>)}</select></label><div className="reward-options"><button disabled={busy || level < nextId || (playerState?.fuelBalance ?? 0) < cost} onClick={() => onLaunch(nextId, 'fuelPerMission')}>+5 fuel per mission</button><button disabled={busy || level < nextId || (playerState?.fuelBalance ?? 0) < cost} onClick={() => onLaunch(nextId, 'discount')}>−5 fuel on future expeditions</button></div>{level < nextId && <small className="form-hint">This skill needs level {nextId}. It’s currently level {level}.</small>}{(playerState?.fuelBalance ?? 0) < cost && <small className="form-hint">You need {cost} fuel. Current balance: {playerState?.fuelBalance ?? 0}.</small>}</div> : <div className="expedition-done">All three expeditions complete. Your path is yours to keep building.</div>}<div className="expedition-history">{[1, 2, 3].map((id) => <span className={completed.has(id) ? 'complete' : ''} key={id}>{completed.has(id) ? '✓' : id}</span>)}</div></section>
}

export default CommandDeck

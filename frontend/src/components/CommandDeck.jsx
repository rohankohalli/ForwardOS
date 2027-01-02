import { useState } from 'react'
import ThemePicker from './ThemePicker.jsx'
import CharacterAvatar from './CharacterAvatar.jsx'
import MissionBoard from './MissionBoard.jsx'
import { api } from '../lib/api.js'
import {
  CHARACTER_TIERS,
  PLAYABLE_CHARACTERS,
  SKILL_META,
  characterClassForSkills,
  characterProgressForXp,
  getCharacterById,
  skillRankTitle,
} from '../lib/character.js'

const SKILLS = ['Strength', 'Focus', 'Vitality']

const STARTER_LOADOUTS = {
  kaelen: { goalTitle: 'Build steady strength', skill: 'Strength', habitTitle: 'Move for 20 minutes', weeklyTarget: 3 },
  lyra: { goalTitle: 'Protect deep focus blocks', skill: 'Focus', habitTitle: 'Focus without distractions', weeklyTarget: 4 },
  soren: { goalTitle: 'Restore daily energy', skill: 'Vitality', habitTitle: 'Wind down before sleep', weeklyTarget: 5 },
}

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

function buildWeekDates(today) {
  const dates = []
  const base = new Date(`${today}T00:00:00.000Z`)
  base.setUTCDate(base.getUTCDate() - ((base.getUTCDay() + 6) % 7))
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(base)
    date.setUTCDate(date.getUTCDate() + i)
    dates.push(date.toISOString().slice(0, 10))
  }
  return dates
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

function fallbackMilestones({ totalXp, skills, goalsCount, logsCount, completedMissionsCount, maxStreak }) {
  const progress = characterProgressForXp(totalXp)
  const activeSkills = SKILLS.filter((skill) => (skills.find((entry) => entry.skill === skill)?.xp ?? 0) > 0).length
  return [
    { id: 'first-log', title: 'First Signal', description: 'Log your opening habit action.', unlocked: logsCount >= 1 || totalXp > 0 },
    { id: 'goal-setter', title: 'Chartered Path', description: 'Define at least one active goal.', unlocked: goalsCount >= 1 },
    { id: 'two-week-streak', title: 'Iron Cadence', description: 'Sustain a habit target for 2 completed weeks.', unlocked: maxStreak >= 2 },
    { id: 'mission-bearer', title: 'Mission Bearer', description: 'Complete an adaptive personal mission.', unlocked: completedMissionsCount >= 1 },
    { id: 'triad-balance', title: 'Balanced Triad', description: 'Earn XP across Strength, Focus, and Vitality.', unlocked: activeSkills === 3 },
    { id: 'strider-tier', title: 'Strider Ascent', description: 'Reach Character Level 3 (Strider tier).', unlocked: progress.level >= 3 },
  ]
}

function CommandDeck({ user, game, busy, theme, onThemeChange, characterId = 'kaelen', onSelectCharacter, onAction }) {
  const [goalTitle, setGoalTitle] = useState('')
  const [goalSkill, setGoalSkill] = useState('Strength')
  const [habitTitle, setHabitTitle] = useState('')
  const [habitGoal, setHabitGoal] = useState('')
  const [habitKind, setHabitKind] = useState('good')
  const [target, setTarget] = useState(3)
  const [weeklyLimit, setWeeklyLimit] = useState(2)
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [showHabitForm, setShowHabitForm] = useState(false)
  const [editingHabitId, setEditingHabitId] = useState(null)
  const [habitDraftTitle, setHabitDraftTitle] = useState('')
  const [habitDraftTarget, setHabitDraftTarget] = useState(3)
  const [rewardBanner, setRewardBanner] = useState(null)

  const today = localToday(user.timeZone)
  const yesterday = addLocalDays(today, -1)
  const logs = game?.recentLogs ?? []
  const habits = game?.habits ?? []
  const goals = game?.goals ?? []
  const missions = game?.missions ?? []
  const goodHabits = habits.filter((habit) => habit.kind === 'good')
  const badHabits = habits.filter((habit) => habit.kind === 'bad')
  const skills = game?.skills ?? []

  const weekDates = buildWeekDates(today)
  const weekCounts = weekDates.map((date) => logs.filter((log) => log.localDate === date && log.kind === 'good' && !log.isUndone).length)
  const weekLogCount = weekCounts.reduce((sum, count) => sum + count, 0)
  const previousWeekStart = addLocalDays(weekDates[0], -7)

  const totalXp = game?.playerState?.totalXp ?? 0
  const heroProgress = characterProgressForXp(totalXp)
  const heroClass = characterClassForSkills(skills)
  const activeCharacter = getCharacterById(characterId)
  const firstName = user.email.split('@')[0]
  const starterLoadout = STARTER_LOADOUTS[activeCharacter.id] ?? STARTER_LOADOUTS.kaelen

  const milestones = game?.milestones ?? fallbackMilestones({
    totalXp,
    skills,
    goalsCount: goals.length,
    logsCount: logs.filter((log) => log.kind === 'good' && !log.isUndone).length,
    completedMissionsCount: missions.filter((mission) => mission.status === 'completed').length,
    maxStreak: 0,
  })

  function celebrateXp(xpAwarded, skillLabel, sourceLabel) {
    const prevLevel = heroProgress.level
    const prevTier = heroProgress.tier.tier
    const nextProgress = characterProgressForXp(totalXp + xpAwarded)
    setRewardBanner({
      xpAwarded,
      skill: skillLabel,
      source: sourceLabel,
      leveledUp: nextProgress.level > prevLevel,
      newLevel: nextProgress.level,
      unlockedTier: nextProgress.tier.tier > prevTier ? nextProgress.tier : null,
    })
  }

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

  function launchStarterLoadout() {
    onAction(async () => {
      const goalResponse = await api.createGoal(starterLoadout.goalTitle, starterLoadout.skill)
      await api.createHabit({
        title: starterLoadout.habitTitle,
        kind: 'good',
        goalId: goalResponse.goal.id,
        weeklyTarget: starterLoadout.weeklyTarget,
      })
      await api.generateMission().catch(() => {})
    })
  }

  function logHabitForDate(habit, goal, targetDate) {
    onAction(async () => {
      const result = await api.logHabit(habit.id, targetDate)
      celebrateXp(result?.xpAwarded ?? 20, goal?.skill ?? 'Character', targetDate === yesterday ? 'Yesterday logged' : 'Action logged')
    })
  }

  function beginHabitEdit(habit) {
    setEditingHabitId(habit.id)
    setHabitDraftTitle(habit.title)
    setHabitDraftTarget(habit.kind === 'good' ? habit.weeklyTarget : habit.weeklyLimit)
  }

  function saveHabitEdit(event, habit) {
    event.preventDefault()
    const payload = habit.kind === 'good'
      ? { title: habitDraftTitle, weeklyTarget: Number(habitDraftTarget) }
      : { title: habitDraftTitle, weeklyLimit: Number(habitDraftTarget) }
    onAction(async () => {
      await api.updateHabit(habit.id, payload)
      setEditingHabitId(null)
    })
  }

  return (
    <div className="page-content">
      {rewardBanner && (
        <div className={`levelup-banner ${rewardBanner.leveledUp ? 'is-levelup' : ''}`} role="status" aria-live="polite">
          <span className="levelup-spark" aria-hidden="true">✦</span>
          <div className="levelup-copy">
            {rewardBanner.leveledUp ? (
              <>
                <strong>Level Up! You reached Level {String(rewardBanner.newLevel).padStart(2, '0')}</strong>
                <small>
                  +{rewardBanner.xpAwarded} XP to {rewardBanner.skill} &amp; {activeCharacter.name}
                  {rewardBanner.unlockedTier ? ` · Evolution unlocked: ${rewardBanner.unlockedTier.title} (${rewardBanner.unlockedTier.unlock})!` : ''}
                </small>
              </>
            ) : (
              <>
                <strong>+{rewardBanner.xpAwarded} XP earned · {rewardBanner.source}</strong>
                <small>Added to {rewardBanner.skill} and your character progression.</small>
              </>
            )}
          </div>
          <button type="button" onClick={() => setRewardBanner(null)} aria-label="Dismiss reward notice">×</button>
        </div>
      )}

      <section className="welcome-row">
        <div>
          <p className="eyebrow date-line">
            {new Intl.DateTimeFormat('en', { timeZone: user.timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()} <span>·</span> {activeCharacter.name.toUpperCase()}
          </p>
          <h1>Good to see you,<br /><em>{firstName}.</em></h1>
          <p className="welcome-copy">Every action shapes the character you’re becoming.</p>
        </div>
        <div className="streak-card">
          <div className="streak-spark">✦</div>
          <div>
            <p className="eyebrow">CHARACTER LEVEL · {heroProgress.tier.title.toUpperCase()}</p>
            <div className="streak-number">{String(heroProgress.level).padStart(2, '0')} <span>· {totalXp} XP</span></div>
            <p className="streak-note">{heroProgress.remainingXp} XP to Level {heroProgress.level + 1}</p>
          </div>
          <div className="streak-orbit" aria-hidden="true"><span>✦</span></div>
        </div>
      </section>

      <ThemePicker selected={theme} onSelect={onThemeChange} />
      <CharacterTelemetry actions={weekLogCount} goals={goals.length} level={heroProgress.level} nextXp={heroProgress.remainingXp} />

      <MissionBoard
        missions={missions}
        hasSetup={goals.length > 0 || habits.length > 0}
        busy={busy}
        onGenerate={(replaceId) => onAction(() => api.generateMission(replaceId))}
        onUpdateMission={(id, updates) => onAction(() => api.updateMission(id, updates))}
        onCompleteMission={(mission) => onAction(async () => {
          const result = await api.updateMission(mission.id, { status: 'completed' })
          if (result?.xpAwarded) celebrateXp(result.xpAwarded, mission.skill ?? 'Character', 'Mission completed')
        })}
      />

      <section className="section-heading" id="habits"><div><p className="eyebrow">YOUR DAILY RHYTHM</p><h2>Habits you’re building <span className="heading-count">{String(habits.length).padStart(2, '0')}</span></h2></div><button className="text-button" onClick={() => setShowHabitForm((open) => !open)}>+ <span>Add a habit</span></button></section>
      {showHabitForm && <form className="inline-form" onSubmit={createHabit}><label>Habit<input required maxLength="100" value={habitTitle} onChange={(event) => setHabitTitle(event.target.value)} placeholder="e.g. Walk after lunch" /></label><label>Habit type<select value={habitKind} onChange={(event) => setHabitKind(event.target.value)}><option value="good">Build a good habit</option><option value="bad">Reduce a habit</option></select></label>{habitKind === 'good' ? <><label>Goal<select required value={habitGoal} onChange={(event) => setHabitGoal(event.target.value)}><option value="">Choose a goal</option>{goals.map((goal) => <option value={goal.id} key={goal.id}>{goal.title} · {goal.skill}</option>)}</select></label><label>Times per week<select value={target} onChange={(event) => setTarget(event.target.value)}>{[1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value}>{value}</option>)}</select></label></> : <label>Weekly limit<select value={weeklyLimit} onChange={(event) => setWeeklyLimit(event.target.value)}>{[0, 1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value}>{value}</option>)}</select></label>}<button className="primary-button" disabled={busy || (habitKind === 'good' && !goals.length)}>Create habit <span>→</span></button>{habitKind === 'good' && !goals.length && <small>Create a goal first to attach this habit.</small>}</form>}
      <section className="habit-list" aria-label="Your habits">
        {goodHabits.length === 0 && (
          <div className="empty-card">
            <span className="empty-icon">✦</span>
            <div>
              <h3>Your first small action starts here.</h3>
              <p>Create a goal and habit manually, or equip {activeCharacter.name}’s starter loadout in one click.</p>
            </div>
            <div className="empty-actions">
              {goals.length === 0 && (
                <button type="button" className="primary-button" disabled={busy} onClick={launchStarterLoadout}>
                  Equip {activeCharacter.name.split(' ')[0]}’s loadout <span>→</span>
                </button>
              )}
              {goals.length ? (
                <button className="text-button" onClick={() => setShowHabitForm(true)}>Add a habit →</button>
              ) : (
                <button className="text-button" onClick={() => setShowGoalForm(true)}>Create a goal →</button>
              )}
            </div>
          </div>
        )}
        {goodHabits.map((habit) => {
          const habitLogs = logs.filter((log) => log.habitId === habit.id && log.kind === 'good' && !log.isUndone)
          const serverStat = game?.habitStats?.[habit.id]
          const count = serverStat?.thisWeekCount ?? habitLogs.filter((log) => weekDates.includes(log.localDate)).length
          const streak = serverStat?.streakWeeks ?? streakBeforeCurrentWeek(habit, logs, today, user.timeZone)
          const doneToday = habitLogs.some((log) => log.localDate === today)
          const doneYesterday = habitLogs.some((log) => log.localDate === yesterday)
          const goal = goals.find((item) => item.id === habit.goalId)
          const skillStyle = SKILL_META[goal?.skill] ?? { color: 'violet', icon: '✦' }
          const progress = Math.min(100, Math.round((count / habit.weeklyTarget) * 100))

          return (
            <article className={`habit-card ${doneToday ? 'done' : ''}`} key={habit.id}>
              <div className={`habit-icon ${skillStyle.color}`}>{doneToday ? '✓' : skillStyle.icon}</div>
              <div className="habit-info">
                <h3>{habit.title}</h3>
                <p>
                  {goal?.skill ?? 'Goal'} · {count} / {habit.weeklyTarget} this week
                  {streak ? ` · ${streak} week streak` : ''}
                </p>
                {streak >= 3 && habit.weeklyTarget < 7 && (
                  <button
                    type="button"
                    className="nudge-button"
                    disabled={busy}
                    onClick={() => onAction(() => api.updateHabit(habit.id, { weeklyTarget: habit.weeklyTarget + 1 }))}
                  >
                    {streak}-week streak! Step up to {habit.weeklyTarget + 1}/wk →
                  </button>
                )}
              </div>

              {editingHabitId === habit.id ? (
                <form className="habit-inline-edit" onSubmit={(event) => saveHabitEdit(event, habit)}>
                  <input
                    aria-label="Edit habit title"
                    required
                    maxLength="100"
                    value={habitDraftTitle}
                    onChange={(event) => setHabitDraftTitle(event.target.value)}
                  />
                  <select
                    aria-label="Edit weekly target"
                    value={habitDraftTarget}
                    onChange={(event) => setHabitDraftTarget(event.target.value)}
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((value) => <option key={value} value={value}>{value}/wk</option>)}
                  </select>
                  <button className="primary-button" disabled={busy}>Save</button>
                  <button type="button" className="ghost-button mission-btn" onClick={() => setEditingHabitId(null)}>Cancel</button>
                  <button
                    type="button"
                    className="ghost-button mission-btn"
                    disabled={busy}
                    onClick={() => onAction(async () => { await api.updateHabit(habit.id, { isActive: false }); setEditingHabitId(null) })}
                  >
                    Pause
                  </button>
                </form>
              ) : (
                <>
                  <div className="habit-meter">
                    <div className="habit-meter-label"><span>WEEKLY GOAL</span><b>{progress}%</b></div>
                    <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
                  </div>
                  <div className="habit-controls">
                    <button
                      type="button"
                      className="yesterday-button"
                      onClick={() => logHabitForDate(habit, goal, yesterday)}
                      disabled={busy || doneYesterday}
                      title={`Log yesterday (${yesterday})`}
                    >
                      {doneYesterday ? 'Yest ✓' : 'Yesterday'}
                    </button>
                    <button
                      type="button"
                      className="log-button"
                      onClick={() => logHabitForDate(habit, goal, today)}
                      disabled={busy || doneToday}
                    >
                      {doneToday ? 'Logged' : 'Log today'} <span>{doneToday ? '✓' : '+'}</span>
                    </button>
                    <button type="button" className="icon-edit-btn" disabled={busy} onClick={() => beginHabitEdit(habit)} aria-label={`Edit ${habit.title}`}>
                      Edit
                    </button>
                  </div>
                </>
              )}
            </article>
          )
        })}
        {badHabits.map((habit) => (
          <BadHabitCard
            key={habit.id}
            habit={habit}
            weekStart={previousWeekStart}
            logs={logs}
            busy={busy}
            onReview={(count) => onAction(() => api.reviewBadHabit(habit.id, previousWeekStart, count))}
            onPause={() => onAction(() => api.updateHabit(habit.id, { isActive: false }))}
          />
        ))}
      </section>

      <section className="goals-section" id="goals"><div className="section-heading"><div><p className="eyebrow">WHAT YOU’RE WORKING TOWARD</p><h2>Your goals <span className="heading-count">{String(goals.length).padStart(2, '0')}</span></h2></div><button className="text-button" onClick={() => setShowGoalForm((open) => !open)}>+ <span>Add a goal</span></button></div>
        {showGoalForm && <form className="inline-form" onSubmit={createGoal}><label>Goal<input required maxLength="100" value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="e.g. Feel stronger and more energetic" /></label><label>Grow this skill<select value={goalSkill} onChange={(event) => setGoalSkill(event.target.value)}>{SKILLS.map((skill) => <option key={skill}>{skill}</option>)}</select></label><button className="primary-button" disabled={busy}>Create goal <span>→</span></button></form>}
        <div className="goal-grid">{goals.map((goal) => {
          const skillStyle = SKILL_META[goal.skill] ?? { color: 'violet', icon: '◎' }
          return (
            <article className="goal-card" key={goal.id}>
              <span className={`goal-symbol ${skillStyle.color}`}>{skillStyle.icon}</span>
              <div>
                <p className="eyebrow">{goal.skill.toUpperCase()} PATH</p>
                <h3>{goal.title}</h3>
                <p>{goodHabits.filter((habit) => habit.goalId === goal.id).length} habits supporting this goal</p>
              </div>
            </article>
          )
        })}</div>
        {!goals.length && <div className="empty-card goal-empty"><span className="empty-icon">◎</span><div><h3>Give your progress a direction.</h3><p>Choose one thing you want to build toward. You can change course as you learn.</p></div><button className="text-button" onClick={() => setShowGoalForm(true)}>Create your first goal →</button></div>}
      </section>

      <CharacterDossier
        name={firstName}
        character={activeCharacter}
        onSelectCharacter={onSelectCharacter}
        skills={skills}
        progress={heroProgress}
        heroClass={heroClass}
        milestones={milestones}
      />

      <WeeklyActivity dates={weekDates} counts={weekCounts} total={weekLogCount} logs={logs} busy={busy} onUndo={(id) => onAction(() => api.undoLog(id))} />
      <footer className="bottom-note"><span>✦</span> YOUR PROGRESS IS BECOMING PART OF WHO YOU ARE.</footer>
    </div>
  )
}

function CharacterTelemetry({ actions, goals, level, nextXp }) {
  const cards = [
    { icon: '✦', label: 'THIS WEEK', value: String(actions).padStart(2, '0'), detail: actions === 1 ? 'action logged' : 'actions logged', color: 'coral' },
    { icon: '◎', label: 'YOUR DIRECTION', value: String(goals).padStart(2, '0'), detail: goals === 1 ? 'active goal' : 'active goals', color: 'violet' },
    { icon: '↗', label: 'CHARACTER LEVEL', value: String(level).padStart(2, '0'), detail: 'built from your actions', color: 'lime' },
    { icon: '⌁', label: 'NEXT LEVEL', value: String(nextXp), detail: 'XP to grow again', color: 'violet' },
  ]
  return <section className="flight-telemetry" aria-label="Character progress"><div className="telemetry-heading"><span className="live-dot" /><span>YOUR PROGRESS, IN VIEW</span><i>UPDATED FROM YOUR LOGS</i></div><div className="telemetry-grid">{cards.map((card) => <article className={`telemetry-card ${card.color}`} key={card.label}><div className={`telemetry-icon ${card.color}`}>{card.icon}</div><div className="telemetry-copy"><span className="eyebrow">{card.label}</span><strong>{card.value}</strong><small>{card.detail}</small></div><span className="telemetry-spark" aria-hidden="true">✧</span></article>)}</div></section>
}

function CharacterDossier({ name, character, onSelectCharacter, skills, progress, heroClass, milestones }) {
  const affinityColor = SKILL_META[character.affinity]?.color ?? 'coral'

  return (
    <section className={`character-dossier affinity-${affinityColor}`} id="skills">
      <div className="dossier-heading">
        <div>
          <p className="eyebrow">CHARACTER SHEET · {character.order.toUpperCase()}</p>
          <h2>The person you’re becoming</h2>
        </div>
        <span className="dossier-rank">LV {String(progress.level).padStart(2, '0')} · {progress.tier.title.toUpperCase()}</span>
      </div>

      <div className="preview-controls" role="group" aria-label="Switch active character archetype">
        <div className="preview-control-group">
          {PLAYABLE_CHARACTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`preview-pill ${option.id === character.id ? 'active' : ''}`}
              onClick={() => onSelectCharacter?.(option.id)}
            >
              {SKILL_META[option.affinity].icon} {option.name} · {option.title}
            </button>
          ))}
        </div>
      </div>

      <div className="dossier-body">
        <CharacterAvatar
          characterId={character.id}
          name={name}
          level={progress.level}
          tier={progress.tier.tier}
          affinity={character.affinity}
        />

        <div className="character-identity">
          <p className="eyebrow">{progress.tier.title.toUpperCase()} {heroClass.archetype.toUpperCase()} · {character.title.toUpperCase()}</p>
          <h3>{character.name}</h3>
          <p className="character-flavor">{character.lore}</p>
          <div className="character-xp">
            <div><span>LEVEL {progress.level} PROGRESS</span><b>{progress.intoXp} / {progress.nextLevelXp} XP</b></div>
            <div className="character-xp-track"><i style={{ width: `${progress.progressPercent}%` }} /></div>
            <small>
              {progress.totalXp} total XP earned
              {progress.nextTier ? ` · ${progress.xpToNextTier} XP to ${progress.nextTier.title} (Lv ${progress.nextTier.minLevel})` : ' · Max evolution reached'}
            </small>
          </div>
        </div>

        <div className="character-attributes">
          <p className="eyebrow">ATTRIBUTES</p>
          {SKILLS.map((skill) => {
            const xp = skills.find((entry) => entry.skill === skill)?.xp ?? 0
            const skillProgress = characterProgressForXp(xp)
            const skillStyle = SKILL_META[skill]
            return (
              <div className="attribute-row" key={skill}>
                <span className={`attribute-icon ${skillStyle.color}`}>{skillStyle.icon}</span>
                <div className="attribute-main">
                  <div>
                    <strong>{skill}</strong>
                    <b>LV {String(skillProgress.level).padStart(2, '0')} · {skillRankTitle(skillProgress.level)}</b>
                  </div>
                  <div className="attribute-track"><i className={skillStyle.color} style={{ width: `${skillProgress.progressPercent}%` }} /></div>
                  <small>{skillProgress.intoXp} / {skillProgress.nextLevelXp} XP</small>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="tier-roadmap" aria-label="Character evolution milestones">
        {CHARACTER_TIERS.map((entry) => {
          const unlocked = progress.level >= entry.minLevel
          const isCurrent = progress.tier.tier === entry.tier
          return (
            <div className={`tier-step ${unlocked ? 'unlocked' : ''} ${isCurrent ? 'current' : ''}`} key={entry.tier}>
              <span>LV {String(entry.minLevel).padStart(2, '0')}</span>
              <strong>{entry.title}</strong>
              <small>{entry.unlock}</small>
            </div>
          )
        })}
      </div>

      <div className="milestone-grid" aria-label="Progression milestones">
        {milestones.map((milestone) => (
          <div className={`milestone-chip ${milestone.unlocked ? 'unlocked' : ''}`} key={milestone.id}>
            <span aria-hidden="true">{milestone.unlocked ? '✦' : '○'}</span>
            <div>
              <strong>{milestone.title}</strong>
              <small>{milestone.description}</small>
            </div>
          </div>
        ))}
      </div>

      <div className="chronicle-grid" aria-label="Unlocked character lore chronicles">
        {character.chronicles.map((chapter, index) => {
          const unlocked = progress.level >= chapter.minLevel
          return (
            <article className={`chronicle-card ${unlocked ? 'unlocked' : 'locked'}`} key={chapter.title}>
              <div className="chronicle-head">
                <span>CHAPTER 0{index + 1} · LV {String(chapter.minLevel).padStart(2, '0')}</span>
                <b>{unlocked ? 'UNLOCKED' : 'LOCKED'}</b>
              </div>
              <h4>{chapter.title}</h4>
              <p>{unlocked ? chapter.entry : `Reach Level ${chapter.minLevel} to unlock this chronicle entry.`}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function BadHabitCard({ habit, weekStart, logs, busy, onReview, onPause }) {
  const [occurrenceCount, setOccurrenceCount] = useState(0)
  const reviewDate = new Date(`${weekStart}T00:00:00.000Z`)
  reviewDate.setUTCDate(reviewDate.getUTCDate() + 6)
  const reviewed = logs.some((log) => log.habitId === habit.id && log.kind === 'badWeekReview' && log.localDate === reviewDate.toISOString().slice(0, 10))
  return (
    <article className="habit-card bad-habit-card">
      <div className="habit-icon violet">↘</div>
      <div className="habit-info">
        <h3>{habit.title}</h3>
        <p>Weekly limit · {habit.weeklyLimit} times</p>
      </div>
      {reviewed ? (
        <p className="gentle-copy">Last week checked in ✓</p>
      ) : (
        <form className="habit-review" onSubmit={(event) => { event.preventDefault(); onReview(Number(occurrenceCount)) }}>
          <label>Last week<input type="number" min="0" max="7" value={occurrenceCount} onChange={(event) => setOccurrenceCount(event.target.value)} /></label>
          <button disabled={busy}>Review week</button>
        </form>
      )}
      <button type="button" className="icon-edit-btn" disabled={busy} onClick={onPause}>Pause</button>
    </article>
  )
}

function WeeklyActivity({ dates, counts, total, logs, busy, onUndo }) {
  return <section className="weekly-activity" id="logbook"><div className="activity-heading"><div><p className="eyebrow">YOUR LOGBOOK</p><h2>This week, in motion</h2></div><span className="activity-total"><b>{total}</b> actions logged</span></div><div className="activity-days" aria-label="Weekly activity">{dates.map((date, index) => <div className={`activity-day ${counts[index] ? 'complete' : ''}`} key={date}><span>{new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))}</span><i>{counts[index] ? `✦${counts[index] > 1 ? counts[index] : ''}` : ''}</i></div>)}</div><p className="activity-note">{total ? 'Every logged action is proof that you showed up.' : 'Your first log will light up this week.'}</p><div className="recent-logs">{logs.slice(0, 5).map((log) => <div className={`recent-log ${log.isUndone ? 'undone' : ''}`} key={log.id}><span>✦</span><strong>{log.kind === 'good' ? (log.isUndone ? 'Log corrected' : 'Habit logged') : 'Weekly check-in'}</strong><time>{log.localDate}</time>{log.kind === 'good' && !log.isUndone && <button disabled={busy} onClick={() => onUndo(log.id)}>Undo</button>}</div>)}</div></section>
}

export default CommandDeck

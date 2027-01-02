import { streakBeforeWeek, weekStart } from './habits.js'

/**
 * Derive an adaptive personal mission from the player's own goals, habits,
 * recent logs, and explicit good / notForMe mission feedback.
 * Never mutates the underlying habit targets or imposes XP penalties.
 */
export function suggestAdaptiveMission({
  goals = [],
  habits = [],
  goodLogs = [],
  priorMissions = [],
  todayLocalDate,
  excludeKeys = [],
}) {
  if (!habits.length && !goals.length) return null

  const currentWeek = weekStart(todayLocalDate)
  const excluded = new Set(excludeKeys)
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]))

  // Score preferences solely from explicit player feedback (good vs notForMe).
  const habitScore = new Map()
  const skillScore = new Map()
  const kindScore = new Map()
  for (const mission of priorMissions) {
    const delta = mission.feedback === 'good' ? 2 : mission.feedback === 'notForMe' ? -2 : 0
    if (!delta) continue
    if (mission.habitId) habitScore.set(mission.habitId, (habitScore.get(mission.habitId) ?? 0) + delta)
    if (mission.skill) skillScore.set(mission.skill, (skillScore.get(mission.skill) ?? 0) + delta)
    if (mission.kind) kindScore.set(mission.kind, (kindScore.get(mission.kind) ?? 0) + delta)
  }

  const recentDismissedKeys = new Set(
    priorMissions
      .filter((mission) => mission.status === 'dismissed' && mission.weekStart === currentWeek)
      .map((mission) => mission.idempotencyKey),
  )

  const candidates = []

  for (const habit of habits) {
    if (habit.isActive === false) continue

    if (habit.kind === 'good') {
      const goal = goalsById.get(habit.goalId)
      if (!goal) continue

      const habitLogs = goodLogs
        .filter((log) => log.habitId === habit.id && !log.isUndone)
        .map((log) => log.localDate)
      const thisWeekDates = new Set(habitLogs.filter((date) => weekStart(date) === currentWeek))
      const createdDate = typeof habit.createdAt === 'string'
        ? habit.createdAt.slice(0, 10)
        : new Date(habit.createdAt).toISOString().slice(0, 10)
      const streak = streakBeforeWeek(habitLogs, habit.weeklyTarget, createdDate, currentWeek)

      let targetCount = habit.weeklyTarget
      let difficultyDelta = 0
      let xpReward = 30
      let title = `Complete ${habit.weeklyTarget} days of ${habit.title}`
      let description = `Stay on pace for your ${goal.title} goal (${thisWeekDates.size}/${habit.weeklyTarget} logged this week).`

      if (streak >= 2 && thisWeekDates.size >= habit.weeklyTarget && habit.weeklyTarget < 7) {
        targetCount = Math.min(7, habit.weeklyTarget + 1)
        difficultyDelta = 1
        xpReward = 35
        title = `Stretch: reach ${targetCount} days of ${habit.title}`
        description = `You’ve held a ${streak}-week streak. Optional bonus step toward ${goal.skill}—your base target stays ${habit.weeklyTarget}.`
      } else if (thisWeekDates.size === 0 && streak === 0) {
        targetCount = Math.min(2, habit.weeklyTarget)
        difficultyDelta = -1
        xpReward = 25
        title = `Spark momentum: ${targetCount} ${targetCount === 1 ? 'log' : 'logs'} of ${habit.title}`
        description = `Start small this week to grow ${goal.skill} without pressure.`
      }

      const key = `mission:good:${habit.id}:${currentWeek}:${difficultyDelta}`
      const score = (habitScore.get(habit.id) ?? 0)
        + (skillScore.get(goal.skill) ?? 0)
        + (kindScore.get('build') ?? 0)
        + (thisWeekDates.size < targetCount ? 2 : 0)
        - (excluded.has(key) || recentDismissedKeys.has(key) ? 100 : 0)

      candidates.push({
        score,
        goalId: goal.id,
        habitId: habit.id,
        skill: goal.skill,
        kind: 'build',
        title,
        description,
        targetCount,
        progressCount: Math.min(targetCount, thisWeekDates.size),
        xpReward,
        difficultyDelta,
        weekStart: currentWeek,
        candidateKey: key,
      })
    } else if (habit.kind === 'bad') {
      const targetCount = Math.max(0, habit.weeklyLimit)
      const key = `mission:reduce:${habit.id}:${currentWeek}`
      const score = (habitScore.get(habit.id) ?? 0)
        + (kindScore.get('reduce') ?? 0)
        - (excluded.has(key) || recentDismissedKeys.has(key) ? 100 : 0)

      candidates.push({
        score,
        goalId: null,
        habitId: habit.id,
        skill: null,
        kind: 'reduce',
        title: `Steady boundary: ${habit.title}`,
        description: `Aim to keep "${habit.title}" at ${targetCount} or fewer times this week and check in calmly when the week closes.`,
        targetCount: 1,
        progressCount: 0,
        xpReward: 25,
        difficultyDelta: 0,
        weekStart: currentWeek,
        candidateKey: key,
      })
    }
  }

  for (const goal of goals) {
    const hasHabit = habits.some((habit) => habit.isActive !== false && habit.goalId === goal.id)
    if (hasHabit) continue

    const key = `mission:goal:${goal.id}:${currentWeek}`
    const score = (skillScore.get(goal.skill) ?? 0)
      + (kindScore.get('build') ?? 0)
      + 1
      - (excluded.has(key) || recentDismissedKeys.has(key) ? 100 : 0)

    candidates.push({
      score,
      goalId: goal.id,
      habitId: null,
      skill: goal.skill,
      kind: 'build',
      title: `Take one first step on "${goal.title}"`,
      description: `Attach a small weekly habit to ${goal.title} and log your opening action in ${goal.skill}.`,
      targetCount: 1,
      progressCount: 0,
      xpReward: 25,
      difficultyDelta: -1,
      weekStart: currentWeek,
      candidateKey: key,
    })
  }

  if (!candidates.length) return null
  candidates.sort((a, b) => b.score - a.score)
  const chosen = candidates[0]
  if (chosen.score <= -50 && candidates.length === 1) return chosen
  return chosen
}

import { describe, expect, it } from 'vitest'
import { suggestAdaptiveMission } from './missions.js'

const baseGoal = { id: 'goal-1', title: 'Build steady strength', skill: 'Strength' }
const secondGoal = { id: 'goal-2', title: 'Deep focus blocks', skill: 'Focus' }

describe('adaptive mission rules', () => {
  it('returns null when player has no goals or habits yet', () => {
    expect(suggestAdaptiveMission({ goals: [], habits: [], goodLogs: [], priorMissions: [], todayLocalDate: '2026-12-28' }))
      .toBeNull()
  })

  it('eases into a low-friction starter mission when a good habit has no logs or streak yet', () => {
    const habit = { id: 'h-1', goalId: 'goal-1', title: 'Move 20m', kind: 'good', weeklyTarget: 5, createdAt: '2026-12-20T00:00:00Z' }
    const mission = suggestAdaptiveMission({
      goals: [baseGoal],
      habits: [habit],
      goodLogs: [],
      priorMissions: [],
      todayLocalDate: '2026-12-28',
    })

    expect(mission).toMatchObject({
      kind: 'build',
      skill: 'Strength',
      targetCount: 2,
      difficultyDelta: -1,
      xpReward: 25,
    })
  })

  it('steps up to a stretch mission when the player has a 2+ week streak and met this week target', () => {
    const habit = { id: 'h-1', goalId: 'goal-1', title: 'Move 20m', kind: 'good', weeklyTarget: 2, createdAt: '2026-12-01T00:00:00Z' }
    const goodLogs = [
      { habitId: 'h-1', localDate: '2026-12-14', isUndone: false },
      { habitId: 'h-1', localDate: '2026-12-16', isUndone: false },
      { habitId: 'h-1', localDate: '2026-12-21', isUndone: false },
      { habitId: 'h-1', localDate: '2026-12-23', isUndone: false },
      { habitId: 'h-1', localDate: '2026-12-28', isUndone: false },
      { habitId: 'h-1', localDate: '2026-12-29', isUndone: false },
    ]
    const mission = suggestAdaptiveMission({
      goals: [baseGoal],
      habits: [habit],
      goodLogs,
      priorMissions: [],
      todayLocalDate: '2026-12-30',
    })

    expect(mission).toMatchObject({
      targetCount: 3,
      difficultyDelta: 1,
      xpReward: 35,
    })
  })

  it('adapts away from notForMe feedback toward good-rated skills', () => {
    const strengthHabit = { id: 'h-1', goalId: 'goal-1', title: 'Lift', kind: 'good', weeklyTarget: 3, createdAt: '2026-12-20T00:00:00Z' }
    const focusHabit = { id: 'h-2', goalId: 'goal-2', title: 'Read', kind: 'good', weeklyTarget: 3, createdAt: '2026-12-20T00:00:00Z' }

    const mission = suggestAdaptiveMission({
      goals: [baseGoal, secondGoal],
      habits: [strengthHabit, focusHabit],
      goodLogs: [],
      priorMissions: [
        { habitId: 'h-1', skill: 'Strength', kind: 'build', feedback: 'notForMe', status: 'dismissed', weekStart: '2026-12-21' },
        { habitId: 'h-2', skill: 'Focus', kind: 'build', feedback: 'good', status: 'completed', weekStart: '2026-12-21' },
      ],
      todayLocalDate: '2026-12-28',
    })

    expect(mission.habitId).toBe('h-2')
    expect(mission.skill).toBe('Focus')
  })
})

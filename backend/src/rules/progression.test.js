import { describe, expect, it } from 'vitest'
import {
  characterClassForSkills,
  characterProgressForXp,
  evaluateMilestones,
  levelForXp,
  streakAfterWeek,
  xpForLog,
} from './progression.js'

describe('progression rules', () => {
  it('uses the completed-week streak for the log XP multiplier, capped at 1.5', () => {
    expect(xpForLog(0)).toBe(20)
    expect(xpForLog(1)).toBe(22)
    expect(xpForLog(5)).toBe(30)
    expect(xpForLog(9)).toBe(30)
  })

  it('levels up with an increasing cost of 100 times the current level', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(99)).toBe(1)
    expect(levelForXp(100)).toBe(2)
    expect(levelForXp(299)).toBe(2)
    expect(levelForXp(300)).toBe(3)
  })

  it('increments a successful weekly streak and reduces a missed streak by two', () => {
    expect(streakAfterWeek(2, true)).toBe(3)
    expect(streakAfterWeek(4, false)).toBe(2)
    expect(streakAfterWeek(1, false)).toBe(0)
  })

  it('computes character tier progress and XP needed for the next evolution', () => {
    const start = characterProgressForXp(40)
    expect(start.level).toBe(1)
    expect(start.intoXp).toBe(40)
    expect(start.nextLevelXp).toBe(100)
    expect(start.tier.title).toBe('Initiate')
    expect(start.nextTier?.title).toBe('Strider')
    expect(start.xpToNextTier).toBe(260)

    const strider = characterProgressForXp(300)
    expect(strider.level).toBe(3)
    expect(strider.tier.title).toBe('Strider')
    expect(strider.nextTier?.title).toBe('Warden')
  })

  it('derives character class from the strongest skill or Wayfarer when balanced', () => {
    expect(characterClassForSkills([])).toMatchObject({ archetype: 'Wayfarer', affinity: 'Strength' })
    expect(characterClassForSkills([
      { skill: 'Strength', xp: 40 },
      { skill: 'Focus', xp: 40 },
      { skill: 'Vitality', xp: 20 },
    ])).toMatchObject({ archetype: 'Wayfarer' })
    expect(characterClassForSkills([
      { skill: 'Strength', xp: 20 },
      { skill: 'Focus', xp: 80 },
      { skill: 'Vitality', xp: 40 },
    ])).toMatchObject({ archetype: 'Sage', affinity: 'Focus' })
  })

  it('evaluates milestone unlocks from player progress and mission history', () => {
    const milestones = evaluateMilestones({
      totalXp: 320,
      skills: [
        { skill: 'Strength', xp: 120 },
        { skill: 'Focus', xp: 100 },
        { skill: 'Vitality', xp: 100 },
      ],
      goalsCount: 2,
      goodLogsCount: 14,
      completedMissionsCount: 1,
      maxStreak: 2,
    })

    expect(milestones.every((milestone) => milestone.unlocked)).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { levelForXp, streakAfterWeek, xpForLog } from './progression.js'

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
})

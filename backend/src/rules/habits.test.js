import { describe, expect, it } from 'vitest'
import { canLogHabitDate, hasMetWeeklyTarget, localDateInTimeZone, streakBeforeWeek, weekStart } from './habits.js'

describe('habit date rules', () => {
  it('finds Monday as the start of the local calendar week', () => {
    expect(weekStart('2026-12-28')).toBe('2026-12-28')
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect(weekStart('2027-01-04')).toBe('2027-01-04')
  })

  it('derives the player local date from their time zone', () => {
    expect(localDateInTimeZone(new Date('2026-12-25T01:00:00Z'), 'America/Los_Angeles')).toBe('2026-12-24')
    expect(localDateInTimeZone(new Date('2026-12-25T01:00:00Z'), 'Asia/Kolkata')).toBe('2026-12-25')
  })

  it('allows logging today or yesterday only', () => {
    expect(canLogHabitDate('2026-12-25', '2026-12-25')).toBe(true)
    expect(canLogHabitDate('2026-12-24', '2026-12-25')).toBe(true)
    expect(canLogHabitDate('2026-12-23', '2026-12-25')).toBe(false)
    expect(canLogHabitDate('2026-12-26', '2026-12-25')).toBe(false)
  })

  it('rejects invalid dates without throwing in the log window check', () => {
    expect(canLogHabitDate('2026-99-99', '2026-12-25')).toBe(false)
    expect(() => weekStart('2026-99-99')).toThrow(TypeError)
  })

  it('counts distinct valid dates toward a weekly target', () => {
    expect(hasMetWeeklyTarget(['2026-12-21', '2026-12-22', '2026-12-22'], 2)).toBe(true)
    expect(hasMetWeeklyTarget(['2026-12-21', 'not-a-date'], 2)).toBe(false)
    expect(() => hasMetWeeklyTarget([], 0)).toThrow(RangeError)
  })

  it('computes the streak from completed full weeks only', () => {
    expect(streakBeforeWeek([
      '2026-12-07', '2026-12-09',
      '2026-12-14', '2026-12-17',
    ], 2, '2026-12-02', '2026-12-21')).toBe(2)
    expect(streakBeforeWeek([
      '2026-12-07', '2026-12-09',
      '2026-12-14',
    ], 2, '2026-12-02', '2026-12-21')).toBe(0)
  })
})

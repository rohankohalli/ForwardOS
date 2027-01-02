import { afterAll, describe, expect, it } from 'vitest'
import { sequelize } from './connection.js'
import { Habit, HabitLog, LedgerEvent, Mission, PlayerState, SkillProgress, UserSession } from './models.js'

afterAll(async () => {
  await sequelize.close()
})

describe('persistence model contracts', () => {
  it('requires good habits to belong to a goal and have a weekly target', async () => {
    const habit = Habit.build({ userId: 'u1', title: 'Walk', kind: 'good' })
    await expect(habit.validate()).rejects.toThrow('Good habits must belong to a goal')
  })

  it('requires bad habits to have a weekly limit', async () => {
    const habit = Habit.build({ userId: 'u1', title: 'Screen time', kind: 'bad' })
    await expect(habit.validate()).rejects.toThrow('Bad habits need a weekly limit')
  })

  it('uses unique idempotency keys and a nullable unique good-habit day key', () => {
    expect(HabitLog.rawAttributes.idempotencyKey.unique).toBe(true)
    expect(HabitLog.rawAttributes.goodHabitDayKey.allowNull).toBe(true)
    expect(HabitLog.rawAttributes.goodHabitDayKey.unique).toBe(true)
    expect(LedgerEvent.rawAttributes.idempotencyKey.unique).toBe(true)
    expect(LedgerEvent.rawAttributes.reversesEventId.unique).toBe(true)
  })

  it('stores balances separately from append-only ledger events', () => {
    expect(PlayerState.rawAttributes.totalXp.defaultValue).toBe(0)
    expect(LedgerEvent.options.updatedAt).toBe(false)
  })

  it('stores one XP balance per user and skill', () => {
    expect(SkillProgress.rawAttributes.xp.defaultValue).toBe(0)
    expect(SkillProgress.options.indexes).toContainEqual(expect.objectContaining({ unique: true, fields: ['userId', 'skill'] }))
    expect(LedgerEvent.rawAttributes.skill.allowNull).toBe(true)
  })

  it('stores only session token hashes and a CSRF token for each session', () => {
    expect(UserSession.rawAttributes.tokenHash.unique).toBe(true)
    expect(UserSession.rawAttributes.tokenHash.type.options.length).toBe(64)
    expect(UserSession.rawAttributes.csrfToken.allowNull).toBe(false)
    expect(UserSession.rawAttributes.expiresAt.allowNull).toBe(false)
  })

  it('stores playable character choice on player state and tracks adaptive missions', () => {
    expect(PlayerState.rawAttributes.characterId.defaultValue).toBe('kaelen')
    expect(Mission.rawAttributes.idempotencyKey.unique).toBe(true)
    expect(Mission.rawAttributes.status.defaultValue).toBe('active')
  })
})

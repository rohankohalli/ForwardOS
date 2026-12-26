import { afterAll, describe, expect, it } from 'vitest'
import { sequelize } from './connection.js'
import { Habit, HabitLog, LedgerEvent, PlayerState } from './models.js'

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
    expect(PlayerState.rawAttributes.fuelBalance.defaultValue).toBe(0)
    expect(LedgerEvent.options.updatedAt).toBe(false)
  })
})

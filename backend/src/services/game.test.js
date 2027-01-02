import { describe, expect, it, vi } from 'vitest'
import { createGameService } from './game.js'

function setup() {
  const transaction = { LOCK: { UPDATE: 'UPDATE' } }
  const User = { findByPk: vi.fn(async () => ({ id: 'user-1', timeZone: 'UTC' })) }
  const Goal = {
    findAll: vi.fn(async () => []),
    findOne: vi.fn(async () => ({ id: 'goal-1', userId: 'user-1', skill: 'Strength' })),
    create: vi.fn(async (values) => ({ id: 'goal-1', ...values })),
  }
  const Habit = {
    findAll: vi.fn(async () => []),
    findOne: vi.fn(async () => ({
      id: 'habit-1',
      userId: 'user-1',
      goalId: 'goal-1',
      kind: 'good',
      weeklyTarget: 3,
      weeklyLimit: null,
      createdAt: '2026-12-01T00:00:00.000Z',
    })),
    create: vi.fn(async (values) => ({ id: 'habit-1', ...values })),
  }
  const HabitLog = {
    findAll: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    create: vi.fn(async (values) => ({ id: 'log-1', ...values })),
  }
  const PlayerState = { findByPk: vi.fn(async () => ({ userId: 'user-1', totalXp: 0 })) }
  const LedgerEvent = { findAll: vi.fn(async () => []) }
  const SkillProgress = { findAll: vi.fn(async () => []) }
  const ledger = { append: vi.fn(async () => ({ duplicate: false })) }
  const sequelize = { transaction: vi.fn(async (callback) => callback(transaction)) }

  const service = createGameService({
    sequelize,
    User,
    Goal,
    Habit,
    HabitLog,
    PlayerState,
    LedgerEvent,
    SkillProgress,
    ledger,
  })
  return { service, Goal, Habit, HabitLog, ledger, transaction }
}

describe('game service', () => {
  it('validates goal skill and trims title', async () => {
    const { service, Goal } = setup()

    await expect(service.createGoal('user-1', { title: 'Run', skill: 'Magic' }))
      .rejects.toMatchObject({ status: 400 })

    await service.createGoal('user-1', { title: '  Run more  ', skill: 'Strength' })
    expect(Goal.create).toHaveBeenCalledWith({ userId: 'user-1', title: 'Run more', skill: 'Strength' })
  })

  it('rejects duplicate good-habit logs for the same date with 409', async () => {
    const { service, HabitLog, ledger } = setup()
    HabitLog.findOne.mockResolvedValueOnce({ id: 'existing-log' })
    const today = new Date().toISOString().slice(0, 10)

    await expect(service.logGoodHabit('user-1', 'habit-1', { localDate: today }))
      .rejects.toMatchObject({ status: 409 })
    expect(ledger.append).not.toHaveBeenCalled()
  })

  it('rejects bad-habit reviews for the current or future weeks', async () => {
    const { service, Habit } = setup()
    Habit.findOne.mockResolvedValueOnce({ id: 'habit-2', userId: 'user-1', kind: 'bad', weeklyLimit: 2 })

    await expect(service.reviewBadHabit('user-1', 'habit-2', { weekStart: '2099-01-05', occurrenceCount: 1 }))
      .rejects.toMatchObject({ status: 400 })
  })
})

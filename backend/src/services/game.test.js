import { describe, expect, it, vi } from 'vitest'
import { createGameService } from './game.js'

function setup() {
  const transaction = { LOCK: { UPDATE: 'UPDATE' } }
  const User = { findByPk: vi.fn(async () => ({ id: 'user-1', timeZone: 'UTC' })) }
  const Goal = {
    findAll: vi.fn(async () => [{ id: 'goal-1', userId: 'user-1', title: 'Move more', skill: 'Strength' }]),
    findOne: vi.fn(async () => ({ id: 'goal-1', userId: 'user-1', skill: 'Strength' })),
    create: vi.fn(async (values) => ({ id: 'goal-1', ...values })),
  }
  const habitRecord = {
    id: 'habit-1',
    userId: 'user-1',
    goalId: 'goal-1',
    title: 'Walk',
    kind: 'good',
    weeklyTarget: 3,
    weeklyLimit: null,
    isActive: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    update: vi.fn(async (updates) => Object.assign(habitRecord, updates)),
  }
  const Habit = {
    findAll: vi.fn(async () => [habitRecord]),
    findOne: vi.fn(async () => habitRecord),
    create: vi.fn(async (values) => ({ id: 'habit-1', ...values })),
  }
  const HabitLog = {
    findAll: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    create: vi.fn(async (values) => ({ id: 'log-1', ...values })),
  }
  const playerStateRecord = {
    userId: 'user-1',
    totalXp: 0,
    characterId: 'kaelen',
    update: vi.fn(async (updates) => Object.assign(playerStateRecord, updates)),
  }
  const PlayerState = { findByPk: vi.fn(async () => playerStateRecord) }
  const LedgerEvent = { findAll: vi.fn(async () => []) }
  const SkillProgress = { findAll: vi.fn(async () => []) }
  const missionRecord = {
    id: 'mission-1',
    userId: 'user-1',
    skill: 'Strength',
    targetCount: 2,
    xpReward: 25,
    status: 'active',
    update: vi.fn(async (updates) => Object.assign(missionRecord, updates)),
  }
  const Mission = {
    findAll: vi.fn(async () => []),
    findOne: vi.fn(async () => missionRecord),
    create: vi.fn(async (values) => ({ id: 'mission-1', ...values })),
  }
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
    Mission,
    ledger,
  })
  return { service, Goal, Habit, HabitLog, PlayerState, Mission, ledger, transaction, habitRecord, missionRecord }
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

  it('updates character choice and validates archetype id', async () => {
    const { service, PlayerState } = setup()

    await expect(service.updateCharacter('user-1', { characterId: 'unknown' }))
      .rejects.toMatchObject({ status: 400 })

    const updated = await service.updateCharacter('user-1', { characterId: 'soren' })
    expect(updated.characterId).toBe('soren')
    expect(PlayerState.findByPk).toHaveBeenCalledWith('user-1')
  })

  it('updates good-habit weekly targets cleanly', async () => {
    const { service, habitRecord } = setup()

    await expect(service.updateHabit('user-1', 'habit-1', { weeklyTarget: 9 }))
      .rejects.toMatchObject({ status: 400 })

    await service.updateHabit('user-1', 'habit-1', { weeklyTarget: 5 })
    expect(habitRecord.update).toHaveBeenCalledWith({ weeklyTarget: 5 })
  })

  it('completes an active mission idempotently and awards XP via ledger', async () => {
    const { service, ledger, missionRecord } = setup()

    const first = await service.updateMission('user-1', 'mission-1', { status: 'completed', feedback: 'good' })
    expect(first.xpAwarded).toBe(25)
    expect(first.duplicate).toBe(false)
    expect(ledger.append).toHaveBeenCalledOnce()

    missionRecord.status = 'completed'
    const second = await service.updateMission('user-1', 'mission-1', { status: 'completed' })
    expect(second.duplicate).toBe(true)
    expect(second.xpAwarded).toBe(0)
    expect(ledger.append).toHaveBeenCalledOnce()
  })
})

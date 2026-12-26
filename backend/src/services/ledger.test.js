import { describe, expect, it, vi } from 'vitest'
import { createLedgerService } from './ledger.js'

function setup({ stateValues = { totalXp: 40, fuelBalance: 12 }, existing = null } = {}) {
  const transaction = { LOCK: { UPDATE: 'UPDATE' } }
  const state = {
    ...stateValues,
    update: vi.fn(async (values) => Object.assign(state, values)),
  }
  const LedgerEvent = {
    findOne: vi.fn(async () => existing),
    create: vi.fn(async (input) => ({ id: 'event-1', ...input })),
  }
  const PlayerState = { findByPk: vi.fn(async () => state) }
  const sequelize = { transaction: vi.fn(async (callback) => callback(transaction)) }
  const service = createLedgerService({ sequelize, LedgerEvent, PlayerState })
  return { service, sequelize, LedgerEvent, PlayerState, state, transaction }
}

const baseEvent = {
  userId: 'user-1',
  ledger: 'xp',
  amount: 20,
  rulesVersion: 1,
  idempotencyKey: 'habit-log-1:xp',
  referenceType: 'habitLog',
  referenceId: 'log-1',
}

describe('ledger writes', () => {
  it('appends an event and updates the matching balance in one transaction', async () => {
    const context = setup()
    const result = await context.service.append(baseEvent)

    expect(context.sequelize.transaction).toHaveBeenCalledOnce()
    expect(context.LedgerEvent.create).toHaveBeenCalledWith(baseEvent, { transaction: context.transaction })
    expect(context.state.update).toHaveBeenCalledWith({ totalXp: 60 }, { transaction: context.transaction })
    expect(result.duplicate).toBe(false)
  })

  it('returns the existing event for a repeated idempotency key', async () => {
    const existing = { id: 'event-existing' }
    const context = setup({ existing })
    const result = await context.service.append(baseEvent)

    expect(result).toEqual({ event: existing, duplicate: true })
    expect(context.LedgerEvent.create).not.toHaveBeenCalled()
    expect(context.state.update).not.toHaveBeenCalled()
  })

  it('refuses fuel spending below zero without writing either record', async () => {
    const context = setup({ stateValues: { totalXp: 40, fuelBalance: 3 } })
    await expect(context.service.append({ ...baseEvent, ledger: 'fuel', amount: -5 }))
      .rejects.toThrow('fuel balance cannot be negative')

    expect(context.LedgerEvent.create).not.toHaveBeenCalled()
    expect(context.state.update).not.toHaveBeenCalled()
  })
})

import { describe, expect, it, vi } from 'vitest'
import { ensureSchema } from './schema.js'

describe('schema migration helper', () => {
  it('adds missing columns across existing tables', async () => {
    const addColumn = vi.fn(async () => {})
    const describeTable = vi.fn(async (table) => {
      if (table === 'player_state') return { userId: {}, totalXp: {} }
      if (table === 'habit_logs') return { id: {} }
      if (table === 'ledger_events') return { id: {} }
      return {}
    })
    const sequelize = {
      sync: vi.fn(async () => {}),
      getQueryInterface: () => ({ describeTable, addColumn }),
    }

    await ensureSchema(sequelize)

    expect(sequelize.sync).toHaveBeenCalledOnce()
    expect(addColumn).toHaveBeenCalledTimes(4)
    expect(addColumn).toHaveBeenCalledWith('player_state', 'characterId', expect.objectContaining({ defaultValue: 'kaelen' }))
    expect(addColumn).toHaveBeenCalledWith('habit_logs', 'occurrenceCount', expect.objectContaining({ allowNull: true }))
    expect(addColumn).toHaveBeenCalledWith('habit_logs', 'isUndone', expect.objectContaining({ defaultValue: false }))
    expect(addColumn).toHaveBeenCalledWith('ledger_events', 'skill', expect.objectContaining({ allowNull: true }))
  })

  it('skips adding columns that already exist', async () => {
    const addColumn = vi.fn(async () => {})
    const describeTable = vi.fn(async () => ({
      characterId: {},
      occurrenceCount: {},
      isUndone: {},
      skill: {},
    }))
    const sequelize = {
      sync: vi.fn(async () => {}),
      getQueryInterface: () => ({ describeTable, addColumn }),
    }

    await ensureSchema(sequelize)

    expect(addColumn).not.toHaveBeenCalled()
  })
})

import { DataTypes } from 'sequelize'

const ADDITIVE_COLUMNS = [
  {
    table: 'player_state',
    column: 'characterId',
    definition: () => ({
      type: DataTypes.ENUM('kaelen', 'lyra', 'soren'),
      allowNull: false,
      defaultValue: 'kaelen',
    }),
  },
  {
    table: 'habit_logs',
    column: 'occurrenceCount',
    definition: () => ({
      type: DataTypes.INTEGER,
      allowNull: true,
    }),
  },
  {
    table: 'habit_logs',
    column: 'isUndone',
    definition: () => ({
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    }),
  },
  {
    table: 'ledger_events',
    column: 'skill',
    definition: () => ({
      type: DataTypes.ENUM('Strength', 'Focus', 'Vitality'),
      allowNull: true,
    }),
  },
]

/**
 * Synchronize base models and apply additive column migrations for existing databases.
 */
export async function ensureSchema(sequelize) {
  await sequelize.sync()

  const queryInterface = sequelize.getQueryInterface()
  const described = new Map()

  for (const migration of ADDITIVE_COLUMNS) {
    let columns = described.get(migration.table)
    if (!columns) {
      columns = await queryInterface.describeTable(migration.table)
      described.set(migration.table, columns)
    }
    if (!columns[migration.column]) {
      await queryInterface.addColumn(migration.table, migration.column, migration.definition())
    }
  }
}

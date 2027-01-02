import { DataTypes } from 'sequelize'
import { sequelize } from '../db/connection.js'

export const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false },
  timeZone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'UTC' },
}, { tableName: 'users' })

export const Goal = sequelize.define('Goal', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  title: { type: DataTypes.STRING(100), allowNull: false },
  skill: { type: DataTypes.ENUM('Strength', 'Focus', 'Vitality'), allowNull: false },
}, {
  tableName: 'goals',
  indexes: [{ fields: ['userId'] }],
})

export const Habit = sequelize.define('Habit', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  goalId: { type: DataTypes.UUID, allowNull: true },
  title: { type: DataTypes.STRING(100), allowNull: false },
  kind: { type: DataTypes.ENUM('good', 'bad'), allowNull: false },
  weeklyTarget: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: { min: 1, max: 7 },
  },
  weeklyLimit: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: { min: 0, max: 7 },
  },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, {
  tableName: 'habits',
  indexes: [{ fields: ['userId'] }, { fields: ['goalId'] }],
  validate: {
    goodHabitNeedsGoal() {
      if (this.kind === 'good' && !this.goalId) throw new Error('Good habits must belong to a goal')
      if (this.kind === 'good' && !this.weeklyTarget) throw new Error('Good habits need a weekly target')
      if (this.kind === 'bad' && this.weeklyLimit == null) throw new Error('Bad habits need a weekly limit')
    },
  },
})

export const HabitLog = sequelize.define('HabitLog', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  habitId: { type: DataTypes.UUID, allowNull: false },
  localDate: { type: DataTypes.DATEONLY, allowNull: false },
  loggedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  kind: { type: DataTypes.ENUM('good', 'badOccurrence', 'badWeekReview'), allowNull: false },
  occurrenceCount: { type: DataTypes.INTEGER, allowNull: true, validate: { min: 0, max: 7 } },
  isUndone: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  idempotencyKey: { type: DataTypes.STRING(120), allowNull: false, unique: true },
  goodHabitDayKey: { type: DataTypes.STRING(120), allowNull: true, unique: true },
}, {
  tableName: 'habit_logs',
  indexes: [{ fields: ['userId', 'localDate'] }, { fields: ['habitId', 'localDate'] }],
})

export const LedgerEvent = sequelize.define('LedgerEvent', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  ledger: { type: DataTypes.ENUM('xp'), allowNull: false },
  amount: { type: DataTypes.INTEGER, allowNull: false },
  skill: { type: DataTypes.ENUM('Strength', 'Focus', 'Vitality'), allowNull: true },
  rulesVersion: { type: DataTypes.INTEGER, allowNull: false },
  idempotencyKey: { type: DataTypes.STRING(160), allowNull: false, unique: true },
  referenceType: { type: DataTypes.STRING(32), allowNull: false },
  referenceId: { type: DataTypes.UUID, allowNull: false },
  reversesEventId: { type: DataTypes.UUID, allowNull: true, unique: true },
}, {
  tableName: 'ledger_events',
  updatedAt: false,
  indexes: [{ fields: ['userId', 'ledger', 'createdAt'] }, { fields: ['referenceType', 'referenceId'] }],
})

export const PlayerState = sequelize.define('PlayerState', {
  userId: { type: DataTypes.UUID, primaryKey: true },
  totalXp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  characterId: { type: DataTypes.ENUM('kaelen', 'lyra', 'soren'), allowNull: false, defaultValue: 'kaelen' },
}, { tableName: 'player_state', timestamps: true })

export const Mission = sequelize.define('Mission', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  goalId: { type: DataTypes.UUID, allowNull: true },
  habitId: { type: DataTypes.UUID, allowNull: true },
  skill: { type: DataTypes.ENUM('Strength', 'Focus', 'Vitality'), allowNull: true },
  kind: { type: DataTypes.ENUM('build', 'reduce', 'reflection'), allowNull: false },
  title: { type: DataTypes.STRING(140), allowNull: false },
  description: { type: DataTypes.STRING(320), allowNull: false },
  targetCount: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 7 } },
  progressCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0, max: 7 } },
  xpReward: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 25, validate: { min: 10, max: 100 } },
  difficultyDelta: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  status: { type: DataTypes.ENUM('active', 'completed', 'dismissed'), allowNull: false, defaultValue: 'active' },
  feedback: { type: DataTypes.ENUM('good', 'notForMe'), allowNull: true },
  editedByUser: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  weekStart: { type: DataTypes.DATEONLY, allowNull: false },
  idempotencyKey: { type: DataTypes.STRING(160), allowNull: false, unique: true },
}, {
  tableName: 'missions',
  indexes: [{ fields: ['userId', 'status'] }, { fields: ['userId', 'weekStart'] }],
})

export const SkillProgress = sequelize.define('SkillProgress', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  skill: { type: DataTypes.ENUM('Strength', 'Focus', 'Vitality'), allowNull: false },
  xp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
}, {
  tableName: 'skill_progress',
  indexes: [{ unique: true, fields: ['userId', 'skill'] }],
})

export const UserSession = sequelize.define('UserSession', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  tokenHash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  csrfToken: { type: DataTypes.STRING(64), allowNull: false },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
}, {
  tableName: 'user_sessions',
  updatedAt: false,
  indexes: [{ fields: ['userId'] }, { fields: ['expiresAt'] }],
})

User.hasMany(Goal, { foreignKey: 'userId', onDelete: 'CASCADE' })
Goal.belongsTo(User, { foreignKey: 'userId' })
User.hasMany(Habit, { foreignKey: 'userId', onDelete: 'CASCADE' })
Habit.belongsTo(User, { foreignKey: 'userId' })
Goal.hasMany(Habit, { foreignKey: 'goalId', onDelete: 'RESTRICT' })
Habit.belongsTo(Goal, { foreignKey: 'goalId' })
User.hasMany(HabitLog, { foreignKey: 'userId', onDelete: 'CASCADE' })
HabitLog.belongsTo(User, { foreignKey: 'userId' })
Habit.hasMany(HabitLog, { foreignKey: 'habitId', onDelete: 'RESTRICT' })
HabitLog.belongsTo(Habit, { foreignKey: 'habitId' })
User.hasMany(LedgerEvent, { foreignKey: 'userId', onDelete: 'CASCADE' })
LedgerEvent.belongsTo(User, { foreignKey: 'userId' })
User.hasOne(PlayerState, { foreignKey: 'userId', onDelete: 'CASCADE' })
PlayerState.belongsTo(User, { foreignKey: 'userId' })
User.hasMany(SkillProgress, { foreignKey: 'userId', onDelete: 'CASCADE' })
SkillProgress.belongsTo(User, { foreignKey: 'userId' })
User.hasMany(UserSession, { foreignKey: 'userId', onDelete: 'CASCADE' })
UserSession.belongsTo(User, { foreignKey: 'userId' })
User.hasMany(Mission, { foreignKey: 'userId', onDelete: 'CASCADE' })
Mission.belongsTo(User, { foreignKey: 'userId' })
Goal.hasMany(Mission, { foreignKey: 'goalId', onDelete: 'SET NULL' })
Mission.belongsTo(Goal, { foreignKey: 'goalId' })
Habit.hasMany(Mission, { foreignKey: 'habitId', onDelete: 'SET NULL' })
Mission.belongsTo(Habit, { foreignKey: 'habitId' })

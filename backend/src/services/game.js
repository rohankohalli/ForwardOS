import { xpForLog, RULES_VERSION } from '../rules/progression.js'
import { canLogHabitDate, localDateInTimeZone, streakBeforeWeek, weekStart } from '../rules/habits.js'
import { ServiceError } from './errors.js'

const SKILLS = new Set(['Strength', 'Focus', 'Vitality'])

function isValidMondayWeek(value) {
  try {
    return weekStart(value) === value
  } catch {
    return false
  }
}

/**
 * Create user-scoped game state, habit logging, review, and undo operations.
 */
export function createGameService({ sequelize, User, Goal, Habit, HabitLog, PlayerState, LedgerEvent, SkillProgress, ledger }) {
  return {
    async getState(userId) {
      const [goals, habits, recentLogs, playerState, skills, ledgerEvents] = await Promise.all([
        Goal.findAll({ where: { userId }, order: [['createdAt', 'ASC']] }),
        Habit.findAll({ where: { userId, isActive: true }, order: [['createdAt', 'ASC']] }),
        HabitLog.findAll({ where: { userId }, order: [['loggedAt', 'DESC']], limit: 30 }),
        PlayerState.findByPk(userId),
        SkillProgress.findAll({ where: { userId } }),
        LedgerEvent.findAll({ where: { userId }, order: [['createdAt', 'DESC']], limit: 50 }),
      ])
      return { goals, habits, recentLogs, playerState, skills, ledger: ledgerEvents }
    },

    async createGoal(userId, { title: rawTitle, skill }) {
      const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
      if (!title || title.length > 100 || !SKILLS.has(skill)) {
        throw new ServiceError(400, 'A title and valid skill are required.')
      }
      return Goal.create({ userId, title, skill })
    },

    async createHabit(userId, { title: rawTitle, kind, goalId: rawGoalId, weeklyTarget: rawTarget, weeklyLimit: rawLimit }) {
      const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
      if (!title || title.length > 100 || !['good', 'bad'].includes(kind)) {
        throw new ServiceError(400, 'A title and valid habit type are required.')
      }

      let goalId = null
      let weeklyTarget = null
      let weeklyLimit = null
      if (kind === 'good') {
        goalId = rawGoalId
        weeklyTarget = rawTarget
        if (typeof goalId !== 'string' || !Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
          throw new ServiceError(400, 'Good habits need a goal and a weekly target from 1 to 7.')
        }
        const goal = await Goal.findOne({ where: { id: goalId, userId } })
        if (!goal) throw new ServiceError(404, 'Goal not found.')
      } else {
        weeklyLimit = rawLimit
        if (!Number.isInteger(weeklyLimit) || weeklyLimit < 0 || weeklyLimit > 7) {
          throw new ServiceError(400, 'Bad habits need a weekly limit from 0 to 7.')
        }
      }

      return Habit.create({
        userId,
        title,
        kind,
        goalId,
        weeklyTarget,
        weeklyLimit,
      })
    },

    async logGoodHabit(userId, habitId, { localDate: requestedDate } = {}) {
      const habit = await Habit.findOne({ where: { id: habitId, userId, isActive: true } })
      if (!habit) throw new ServiceError(404, 'Habit not found.')
      if (habit.kind !== 'good') {
        throw new ServiceError(400, 'Use the weekly review to check in on a bad habit.')
      }
      const goal = await Goal.findOne({ where: { id: habit.goalId, userId } })
      if (!goal) throw new ServiceError(404, 'Goal not found.')

      const user = await User.findByPk(userId)
      if (!user) throw new ServiceError(401, 'Sign in to continue.')
      const today = localDateInTimeZone(new Date(), user.timeZone)
      const localDate = requestedDate ?? today
      if (!canLogHabitDate(localDate, today)) {
        throw new ServiceError(400, 'Only today or yesterday can be logged.')
      }

      const result = await sequelize.transaction(async (transaction) => {
        const goodHabitDayKey = `${habit.id}:${localDate}`
        const existing = await HabitLog.findOne({ where: { goodHabitDayKey }, transaction })
        if (existing) return { conflict: true }

        const priorLogs = await HabitLog.findAll({
          where: { habitId: habit.id, userId, kind: 'good' },
          transaction,
        })
        const logWeek = weekStart(localDate)
        const streak = streakBeforeWeek(
          priorLogs.map((log) => log.localDate),
          habit.weeklyTarget,
          localDateInTimeZone(new Date(habit.createdAt), user.timeZone),
          logWeek,
        )

        const log = await HabitLog.create({
          userId,
          habitId: habit.id,
          localDate,
          loggedAt: new Date(),
          kind: 'good',
          idempotencyKey: `habit-log:${habit.id}:${localDate}`,
          goodHabitDayKey,
        }, { transaction })

        const xpAmount = xpForLog(streak)
        await ledger.append({
          userId,
          ledger: 'xp',
          amount: xpAmount,
          rulesVersion: RULES_VERSION,
          skill: goal.skill,
          idempotencyKey: `${log.id}:xp`,
          referenceType: 'habitLog',
          referenceId: log.id,
        }, { transaction })

        return { conflict: false, log, xpAwarded: xpAmount }
      })

      if (result.conflict) throw new ServiceError(409, 'This habit is already logged for that date.')
      return result
    },

    async reviewBadHabit(userId, habitId, { weekStart: requestedWeek, occurrenceCount } = {}) {
      const habit = await Habit.findOne({ where: { id: habitId, userId, isActive: true } })
      if (!habit || habit.kind !== 'bad') throw new ServiceError(404, 'Bad habit not found.')

      if (!Number.isInteger(occurrenceCount) || occurrenceCount < 0 || occurrenceCount > 7) {
        throw new ServiceError(400, 'Enter a weekly count from 0 to 7.')
      }
      if (!isValidMondayWeek(requestedWeek)) {
        throw new ServiceError(400, 'Choose a valid Monday-starting week.')
      }

      const user = await User.findByPk(userId)
      if (!user) throw new ServiceError(401, 'Sign in to continue.')
      const currentWeek = weekStart(localDateInTimeZone(new Date(), user.timeZone))
      if (requestedWeek >= currentWeek) {
        throw new ServiceError(400, 'A week can be reviewed after it ends.')
      }

      const weekEndDate = new Date(`${requestedWeek}T00:00:00.000Z`)
      weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 6)
      const reviewDate = weekEndDate.toISOString().slice(0, 10)

      return sequelize.transaction(async (transaction) => {
        const idempotencyKey = `bad-review:${habit.id}:${requestedWeek}`
        const existing = await HabitLog.findOne({ where: { idempotencyKey }, transaction })
        if (existing) return { duplicate: true, log: existing }

        const log = await HabitLog.create({
          userId,
          habitId: habit.id,
          localDate: reviewDate,
          loggedAt: new Date(),
          kind: 'badWeekReview',
          occurrenceCount,
          idempotencyKey,
        }, { transaction })
        const withinLimit = occurrenceCount <= habit.weeklyLimit
        return { duplicate: false, log, withinLimit }
      })
    },

    async undoGoodHabitLog(userId, logId) {
      try {
        const result = await sequelize.transaction(async (transaction) => {
          const log = await HabitLog.findOne({
            where: { id: logId, userId },
            transaction,
            lock: transaction.LOCK.UPDATE,
          })
          if (!log || log.kind !== 'good') return { missing: true }
          if (log.isUndone) return { duplicate: true }

          const events = await LedgerEvent.findAll({
            where: { userId, referenceType: 'habitLog', referenceId: log.id },
            transaction,
          })
          for (const event of events) {
            await ledger.append({
              userId,
              ledger: event.ledger,
              amount: -event.amount,
              skill: event.skill,
              rulesVersion: RULES_VERSION,
              idempotencyKey: `undo:${event.id}`,
              referenceType: 'undo',
              referenceId: log.id,
              reversesEventId: event.id,
            }, { transaction })
          }
          await log.update({ isUndone: true }, { transaction })
          return { log, reversedEvents: events.length }
        })

        if (result.missing) throw new ServiceError(404, 'Good habit log not found.')
        if (result.duplicate) throw new ServiceError(409, 'This log has already been undone.')
        return result
      } catch (error) {
        if (error instanceof RangeError) {
          throw new ServiceError(409, 'This log can’t be undone because its XP has already contributed to later progress.')
        }
        throw error
      }
    },
  }
}

import { Router } from 'express'
import { xpForLog, RULES_VERSION } from '../rules/progression.js'
import { canLogHabitDate, localDateInTimeZone, streakBeforeWeek, weekStart } from '../rules/habits.js'
import { createLedgerService } from '../services/ledger.js'
import { requireCsrf, requireSession } from '../auth/middleware.js'

const SKILLS = new Set(['Strength', 'Focus', 'Vitality'])

export function createGameRouter({ sequelize, UserSession, User, Goal, Habit, HabitLog, PlayerState, LedgerEvent, SkillProgress }) {
  const router = Router()
  const authenticated = requireSession({ UserSession })
  const ledger = createLedgerService({ sequelize, LedgerEvent, PlayerState, SkillProgress })

  router.use(authenticated)

  router.get('/state', async (request, response, next) => {
    try {
      const [goals, habits, recentLogs, playerState, skills, ledger] = await Promise.all([
        Goal.findAll({ where: { userId: request.userId }, order: [['createdAt', 'ASC']] }),
        Habit.findAll({ where: { userId: request.userId, isActive: true }, order: [['createdAt', 'ASC']] }),
        HabitLog.findAll({ where: { userId: request.userId }, order: [['loggedAt', 'DESC']], limit: 30 }),
        PlayerState.findByPk(request.userId),
        SkillProgress.findAll({ where: { userId: request.userId } }),
        LedgerEvent.findAll({ where: { userId: request.userId }, order: [['createdAt', 'DESC']], limit: 50 }),
      ])
      return response.json({ goals, habits, recentLogs, playerState, skills, ledger })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/goals', requireCsrf, async (request, response, next) => {
    try {
      const title = typeof request.body?.title === 'string' ? request.body.title.trim() : ''
      const skill = request.body?.skill
      if (!title || title.length > 100 || !SKILLS.has(skill)) {
        return response.status(400).json({ error: 'A title and valid skill are required.' })
      }
      const goal = await Goal.create({ userId: request.userId, title, skill })
      return response.status(201).json({ goal })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/habits', requireCsrf, async (request, response, next) => {
    try {
      const title = typeof request.body?.title === 'string' ? request.body.title.trim() : ''
      const kind = request.body?.kind
      if (!title || title.length > 100 || !['good', 'bad'].includes(kind)) {
        return response.status(400).json({ error: 'A title and valid habit type are required.' })
      }

      let goalId = null
      let weeklyTarget = null
      let weeklyLimit = null
      if (kind === 'good') {
        goalId = request.body?.goalId
        weeklyTarget = request.body?.weeklyTarget
        if (typeof goalId !== 'string' || !Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
          return response.status(400).json({ error: 'Good habits need a goal and a weekly target from 1 to 7.' })
        }
        const goal = await Goal.findOne({ where: { id: goalId, userId: request.userId } })
        if (!goal) return response.status(404).json({ error: 'Goal not found.' })
      } else {
        weeklyLimit = request.body?.weeklyLimit
        if (!Number.isInteger(weeklyLimit) || weeklyLimit < 0 || weeklyLimit > 7) {
          return response.status(400).json({ error: 'Bad habits need a weekly limit from 0 to 7.' })
        }
      }

      const habit = await Habit.create({
        userId: request.userId,
        title,
        kind,
        goalId,
        weeklyTarget,
        weeklyLimit,
      })
      return response.status(201).json({ habit })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/habits/:habitId/logs', requireCsrf, async (request, response, next) => {
    try {
      const habit = await Habit.findOne({ where: { id: request.params.habitId, userId: request.userId, isActive: true } })
      if (!habit) return response.status(404).json({ error: 'Habit not found.' })
      if (habit.kind !== 'good') {
        return response.status(400).json({ error: 'Use the weekly review to check in on a bad habit.' })
      }
      const goal = await Goal.findOne({ where: { id: habit.goalId, userId: request.userId } })
      if (!goal) return response.status(404).json({ error: 'Goal not found.' })

      const user = await User.findByPk(request.userId)
      if (!user) return response.status(401).json({ error: 'Sign in to continue.' })
      const today = localDateInTimeZone(new Date(), user.timeZone)
      const localDate = request.body?.localDate ?? today
      if (!canLogHabitDate(localDate, today)) {
        return response.status(400).json({ error: 'Only today or yesterday can be logged.' })
      }

      const result = await sequelize.transaction(async (transaction) => {
        const goodHabitDayKey = `${habit.id}:${localDate}`
        const existing = await HabitLog.findOne({ where: { goodHabitDayKey }, transaction })
        if (existing) return { conflict: true }

        const priorLogs = await HabitLog.findAll({
          where: { habitId: habit.id, userId: request.userId, kind: 'good' },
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
          userId: request.userId,
          habitId: habit.id,
          localDate,
          loggedAt: new Date(),
          kind: 'good',
          idempotencyKey: `habit-log:${habit.id}:${localDate}`,
          goodHabitDayKey,
        }, { transaction })

        const xpAmount = xpForLog(streak)
        await ledger.append({
          userId: request.userId,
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

      if (result.conflict) return response.status(409).json({ error: 'This habit is already logged for that date.' })
      return response.status(201).json(result)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/habits/:habitId/reviews', requireCsrf, async (request, response, next) => {
    try {
      const habit = await Habit.findOne({ where: { id: request.params.habitId, userId: request.userId, isActive: true } })
      if (!habit || habit.kind !== 'bad') return response.status(404).json({ error: 'Bad habit not found.' })
      const requestedWeek = request.body?.weekStart
      const occurrenceCount = request.body?.occurrenceCount
      if (!Number.isInteger(occurrenceCount) || occurrenceCount < 0 || occurrenceCount > 7) {
        return response.status(400).json({ error: 'Enter a weekly count from 0 to 7.' })
      }
      try { if (weekStart(requestedWeek) !== requestedWeek) throw new TypeError() } catch {
        return response.status(400).json({ error: 'Choose a valid Monday-starting week.' })
      }
      const user = await User.findByPk(request.userId)
      const currentWeek = weekStart(localDateInTimeZone(new Date(), user.timeZone))
      if (requestedWeek >= currentWeek) return response.status(400).json({ error: 'A week can be reviewed after it ends.' })
      const weekEndDate = new Date(`${requestedWeek}T00:00:00.000Z`)
      weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 6)
      const reviewDate = weekEndDate.toISOString().slice(0, 10)
      const result = await sequelize.transaction(async (transaction) => {
        const idempotencyKey = `bad-review:${habit.id}:${requestedWeek}`
        const existing = await HabitLog.findOne({ where: { idempotencyKey }, transaction })
        if (existing) return { duplicate: true, log: existing }
        const log = await HabitLog.create({
          userId: request.userId, habitId: habit.id, localDate: reviewDate, loggedAt: new Date(), kind: 'badWeekReview',
          occurrenceCount, idempotencyKey,
        }, { transaction })
        const withinLimit = occurrenceCount <= habit.weeklyLimit
        return { duplicate: false, log, withinLimit }
      })
      return response.status(result.duplicate ? 200 : 201).json(result)
    } catch (error) { return next(error) }
  })

  router.post('/logs/:logId/undo', requireCsrf, async (request, response, next) => {
    try {
      const result = await sequelize.transaction(async (transaction) => {
        const log = await HabitLog.findOne({ where: { id: request.params.logId, userId: request.userId }, transaction, lock: transaction.LOCK.UPDATE })
        if (!log || log.kind !== 'good') return { missing: true }
        if (log.isUndone) return { duplicate: true }

        const events = await LedgerEvent.findAll({ where: { userId: request.userId, referenceType: 'habitLog', referenceId: log.id }, transaction })
        for (const event of events) {
          await ledger.append({
            userId: request.userId, ledger: event.ledger, amount: -event.amount, skill: event.skill,
            rulesVersion: RULES_VERSION, idempotencyKey: `undo:${event.id}`, referenceType: 'undo', referenceId: log.id,
            reversesEventId: event.id,
          }, { transaction })
        }
        await log.update({ isUndone: true }, { transaction })
        return { log, reversedEvents: events.length }
      })
      if (result.missing) return response.status(404).json({ error: 'Good habit log not found.' })
      if (result.duplicate) return response.status(409).json({ error: 'This log has already been undone.' })
      return response.json(result)
    } catch (error) {
      if (error instanceof RangeError) return response.status(409).json({ error: 'This log can’t be undone because its XP has already contributed to later progress.' })
      return next(error)
    }
  })

  return router
}

import { Router } from 'express'
import { xpForLog, RULES_VERSION } from '../rules/progression.js'
import { canLogHabitDate, hasMetWeeklyTarget, localDateInTimeZone, streakBeforeWeek, weekStart } from '../rules/habits.js'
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

        const currentWeekDates = priorLogs
          .map((item) => item.localDate)
          .filter((date) => weekStart(date) === logWeek)
        const meetsTarget = hasMetWeeklyTarget([...currentWeekDates, localDate], habit.weeklyTarget)
        if (meetsTarget) {
          await ledger.append({
            userId: request.userId,
            ledger: 'fuel',
            amount: 10,
            rulesVersion: RULES_VERSION,
            idempotencyKey: `habit-week:${habit.id}:${logWeek}:fuel`,
            referenceType: 'habitWeek',
            referenceId: log.id,
          }, { transaction })
        }
        return { conflict: false, log, xpAwarded: xpAmount, targetReached: meetsTarget }
      })

      if (result.conflict) return response.status(409).json({ error: 'This habit is already logged for that date.' })
      return response.status(201).json(result)
    } catch (error) {
      return next(error)
    }
  })

  return router
}

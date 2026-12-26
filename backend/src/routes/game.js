import { Router } from 'express'
import { requireCsrf, requireSession } from '../auth/middleware.js'

const SKILLS = new Set(['Strength', 'Focus', 'Vitality'])

export function createGameRouter({ UserSession, Goal, Habit, HabitLog, PlayerState, LedgerEvent }) {
  const router = Router()
  const authenticated = requireSession({ UserSession })

  router.use(authenticated)

  router.get('/state', async (request, response, next) => {
    try {
      const [goals, habits, recentLogs, playerState, ledger] = await Promise.all([
        Goal.findAll({ where: { userId: request.userId }, order: [['createdAt', 'ASC']] }),
        Habit.findAll({ where: { userId: request.userId, isActive: true }, order: [['createdAt', 'ASC']] }),
        HabitLog.findAll({ where: { userId: request.userId }, order: [['loggedAt', 'DESC']], limit: 30 }),
        PlayerState.findByPk(request.userId),
        LedgerEvent.findAll({ where: { userId: request.userId }, order: [['createdAt', 'DESC']], limit: 50 }),
      ])
      return response.json({ goals, habits, recentLogs, playerState, ledger })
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

  return router
}

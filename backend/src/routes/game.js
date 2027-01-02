import { Router } from 'express'
import { createLedgerService } from '../services/ledger.js'
import { createGameService } from '../services/game.js'
import { createGameController } from '../controllers/game.js'
import { requireCsrf, requireSession } from '../auth/middleware.js'

export function createGameRouter({ sequelize, UserSession, User, Goal, Habit, HabitLog, PlayerState, LedgerEvent, SkillProgress }) {
  const ledger = createLedgerService({ sequelize, LedgerEvent, PlayerState, SkillProgress })
  const gameService = createGameService({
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
  const controller = createGameController({ gameService })
  const authenticated = requireSession({ UserSession })

  const router = Router()
  router.use(authenticated)
  router.get('/state', controller.getState)
  router.post('/goals', requireCsrf, controller.createGoal)
  router.post('/habits', requireCsrf, controller.createHabit)
  router.post('/habits/:habitId/logs', requireCsrf, controller.logHabit)
  router.post('/habits/:habitId/reviews', requireCsrf, controller.reviewBadHabit)
  router.post('/logs/:logId/undo', requireCsrf, controller.undoLog)
  return router
}

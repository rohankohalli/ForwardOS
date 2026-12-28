import express from 'express'
import { createAuthRouter } from './auth/routes.js'
import { createGameRouter } from './routes/game.js'
import { sequelize } from './db/connection.js'
import * as models from './db/models.js'

function sameOrigin(request, allowedOrigins) {
  const origin = request.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).origin === `${request.protocol}://${request.get('host')}` || allowedOrigins.has(new URL(origin).origin)
  } catch {
    return false
  }
}

export function createApp({ sequelize, models, secureCookies = false, allowedOrigins = [] }) {
  const app = express()
  const trustedOrigins = new Set(allowedOrigins)
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))
  app.use((request, response, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next()
    if (!sameOrigin(request, trustedOrigins)) return response.status(403).json({ error: 'Request origin is not allowed.' })
    return next()
  })

  app.get('/api/health', (request, response) => response.json({ status: 'ok' }))
  app.use('/api/auth', createAuthRouter({
    sequelize,
    User: models.User,
    UserSession: models.UserSession,
    PlayerState: models.PlayerState,
    SkillProgress: models.SkillProgress,
    secureCookies,
  }))
  app.use('/api/game', createGameRouter({
    sequelize,
    UserSession: models.UserSession,
    User: models.User,
    Goal: models.Goal,
    Habit: models.Habit,
    HabitLog: models.HabitLog,
    PlayerState: models.PlayerState,
    LedgerEvent: models.LedgerEvent,
    SkillProgress: models.SkillProgress,
  }))

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error)
    request.app.get('logger')?.error?.(error)
    return response.status(500).json({ error: 'Something went wrong.' })
  })

  return app
}

const allowedOrigins = process.env.FRONTEND_ORIGIN ? [process.env.FRONTEND_ORIGIN] : []
const app = createApp({
  sequelize,
  models,
  secureCookies: process.env.NODE_ENV === 'production',
  allowedOrigins,
})

export default app

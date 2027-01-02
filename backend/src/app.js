import express from 'express'
import { createAuthRouter } from './routes/auth.js'
import { createGameRouter } from './routes/game.js'
import { sequelize as defaultSequelize } from './db/connection.js'
import * as defaultModels from './models/index.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function isAllowedOrigin(request, allowedOrigins) {
  const originHeader = request.get('origin')
  const host = request.get('host')
  if (!originHeader || !host) return false

  try {
    const requestOrigin = new URL(originHeader).origin
    return requestOrigin === `${request.protocol}://${host}` || allowedOrigins.has(requestOrigin)
  } catch {
    return false
  }
}

function createOriginGuard(allowedOrigins) {
  const trustedOrigins = new Set(allowedOrigins)
  return (request, response, next) => {
    if (SAFE_METHODS.has(request.method)) return next()
    if (!isAllowedOrigin(request, trustedOrigins)) {
      return response.status(403).json({ error: 'Request origin is not allowed.' })
    }
    return next()
  }
}

function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error)
  request.app.get('logger')?.error?.(error)
  return response.status(500).json({ error: 'Something went wrong.' })
}

/**
 * Create a configured Express application for local or serverless execution.
 */
export function createApp({ sequelize, models, secureCookies = false, allowedOrigins = [] }) {
  const app = express()
  app.set('trust proxy', 1)
  app.disable('x-powered-by')
  app.use(express.json({ limit: '16kb' }))
  app.use(createOriginGuard(allowedOrigins))

  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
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
    Mission: models.Mission,
  }))

  app.use(errorHandler)
  return app
}

const allowedOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : []

const app = createApp({
  sequelize: defaultSequelize,
  models: defaultModels,
  secureCookies: process.env.NODE_ENV === 'production',
  allowedOrigins,
})

export default app

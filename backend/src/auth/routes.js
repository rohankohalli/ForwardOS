import { Router } from 'express'
import { hashPassword, verifyPassword } from './passwords.js'
import { cookieHeader, createSession, csrfMatches, loadSession } from './sessions.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format()
    return true
  } catch {
    return false
  }
}

export function createAuthRouter({ sequelize, User, UserSession, PlayerState, SkillProgress, secureCookies = false }) {
  const router = Router()

  router.post('/signup', async (request, response, next) => {
    try {
      const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
      const password = request.body?.password
      const timeZone = request.body?.timeZone ?? 'UTC'
      if (!EMAIL_PATTERN.test(email) || email.length > 254) {
        return response.status(400).json({ error: 'Enter a valid email address.' })
      }
      if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
        return response.status(400).json({ error: 'Password must be 12 to 128 characters.' })
      }
      if (typeof timeZone !== 'string' || !validTimeZone(timeZone)) {
        return response.status(400).json({ error: 'Enter a valid time zone.' })
      }
      if (await User.findOne({ where: { email } })) {
        return response.status(409).json({ error: 'An account with that email already exists.' })
      }

      const passwordHash = await hashPassword(password)
      const result = await sequelize.transaction(async (transaction) => {
        const user = await User.create({ email, passwordHash, timeZone }, { transaction })
        await PlayerState.create({ userId: user.id }, { transaction })
        await SkillProgress.bulkCreate(['Strength', 'Focus', 'Vitality'].map((skill) => ({ userId: user.id, skill })), { transaction })
        const session = await createSession({ UserSession, userId: user.id, transaction })
        return { user, session }
      })

      response.setHeader('Set-Cookie', cookieHeader(result.session.token, { secure: secureCookies }))
      return response.status(201).json({
        user: { id: result.user.id, email: result.user.email, timeZone: result.user.timeZone },
        csrfToken: result.session.csrfToken,
      })
    } catch (error) {
      if (error.name === 'SequelizeUniqueConstraintError') {
        return response.status(409).json({ error: 'An account with that email already exists.' })
      }
      return next(error)
    }
  })

  router.post('/login', async (request, response, next) => {
    try {
      const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
      const password = request.body?.password
      const user = await User.findOne({ where: { email } })
      if (!user || typeof password !== 'string' || !(await verifyPassword(password, user.passwordHash))) {
        return response.status(401).json({ error: 'Email or password is incorrect.' })
      }

      const session = await createSession({ UserSession, userId: user.id })
      response.setHeader('Set-Cookie', cookieHeader(session.token, { secure: secureCookies }))
      return response.json({
        user: { id: user.id, email: user.email, timeZone: user.timeZone },
        csrfToken: session.csrfToken,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.get('/me', async (request, response, next) => {
    try {
      const session = await loadSession({ UserSession, request })
      if (!session) return response.status(401).json({ error: 'Sign in to continue.' })
      const user = await User.findByPk(session.userId)
      if (!user) return response.status(401).json({ error: 'Sign in to continue.' })
      return response.json({
        user: { id: user.id, email: user.email, timeZone: user.timeZone },
        csrfToken: session.csrfToken,
      })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/logout', async (request, response, next) => {
    try {
      const session = await loadSession({ UserSession, request })
      if (!session) {
        response.setHeader('Set-Cookie', cookieHeader('', { secure: secureCookies, clear: true }))
        return response.status(204).end()
      }
      if (!csrfMatches(session.csrfToken, request.get('x-csrf-token'))) {
        return response.status(403).json({ error: 'Invalid CSRF token.' })
      }
      await session.destroy()
      response.setHeader('Set-Cookie', cookieHeader('', { secure: secureCookies, clear: true }))
      return response.status(204).end()
    } catch (error) {
      return next(error)
    }
  })

  return router
}

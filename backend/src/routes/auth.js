import { Router } from 'express'
import { createAuthService } from '../services/auth.js'
import { createAuthController } from '../controllers/auth.js'

export function createAuthRouter({ sequelize, User, UserSession, PlayerState, SkillProgress, secureCookies = false }) {
  const authService = createAuthService({ sequelize, User, UserSession, PlayerState, SkillProgress })
  const controller = createAuthController({ authService, UserSession, secureCookies })

  const router = Router()
  router.post('/signup', controller.signup)
  router.post('/login', controller.login)
  router.get('/me', controller.me)
  router.post('/logout', controller.logout)
  return router
}

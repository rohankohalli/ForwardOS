import { cookieHeader, csrfMatches, loadSession } from '../auth/sessions.js'
import { controllerAction } from './action.js'

/**
 * Create HTTP controllers for account authentication and session lifecycle endpoints.
 */
export function createAuthController({ authService, UserSession, secureCookies = false }) {
  return {
    signup: controllerAction(async (request, response) => {
      const { user, csrfToken, sessionToken } = await authService.signup(request.body ?? {})
      response.setHeader('Set-Cookie', cookieHeader(sessionToken, { secure: secureCookies }))
      return response.status(201).json({ user, csrfToken })
    }),

    login: controllerAction(async (request, response) => {
      const { user, csrfToken, sessionToken } = await authService.login(request.body ?? {})
      response.setHeader('Set-Cookie', cookieHeader(sessionToken, { secure: secureCookies }))
      return response.json({ user, csrfToken })
    }),

    me: controllerAction(async (request, response) => {
      const session = await loadSession({ UserSession, request })
      if (!session) return response.status(401).json({ error: 'Sign in to continue.' })
      const user = await authService.getUserProfile(session.userId)
      return response.json({ user, csrfToken: session.csrfToken })
    }),

    logout: controllerAction(async (request, response) => {
      const session = await loadSession({ UserSession, request })
      if (!session) {
        response.setHeader('Set-Cookie', cookieHeader('', { secure: secureCookies, clear: true }))
        return response.status(204).end()
      }
      if (!csrfMatches(session.csrfToken, request.get('x-csrf-token'))) {
        return response.status(403).json({ error: 'Invalid CSRF token.' })
      }
      await authService.logout(session)
      response.setHeader('Set-Cookie', cookieHeader('', { secure: secureCookies, clear: true }))
      return response.status(204).end()
    }),
  }
}

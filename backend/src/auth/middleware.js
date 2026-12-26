import { csrfMatches, loadSession } from './sessions.js'

export function requireSession({ UserSession }) {
  return async (request, response, next) => {
    try {
      const session = await loadSession({ UserSession, request })
      if (!session) return response.status(401).json({ error: 'Sign in to continue.' })
      request.authSession = session
      request.userId = session.userId
      return next()
    } catch (error) {
      return next(error)
    }
  }
}

export function requireCsrf(request, response, next) {
  if (!csrfMatches(request.authSession?.csrfToken, request.get('x-csrf-token'))) {
    return response.status(403).json({ error: 'Invalid CSRF token.' })
  }
  return next()
}

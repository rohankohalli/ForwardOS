import { ServiceError } from '../services/errors.js'

/**
 * Wrap an async Express controller action and translate ServiceError into JSON responses.
 */
export function controllerAction(handler) {
  return async (request, response, next) => {
    try {
      await handler(request, response, next)
    } catch (error) {
      if (error instanceof ServiceError) {
        return response.status(error.status).json({ error: error.message })
      }
      return next(error)
    }
  }
}

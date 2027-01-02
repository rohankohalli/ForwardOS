/**
 * Domain/application error carrying the HTTP status code to return from controllers.
 */
export class ServiceError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ServiceError'
    this.status = status
  }
}

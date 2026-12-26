import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

const SESSION_COOKIE = 'forwardos_session'
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000

export function digestToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function readCookie(request, name = SESSION_COOKIE) {
  const cookieHeader = request.headers.cookie ?? ''
  const pair = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null
}

export function cookieHeader(token, { secure = false, clear = false } = {}) {
  const options = [
    `${SESSION_COOKIE}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (secure) options.push('Secure')
  if (clear) options.push('Max-Age=0')
  else options.push(`Max-Age=${Math.floor(SESSION_DURATION_MS / 1000)}`)
  return options.join('; ')
}

export async function createSession({ UserSession, userId, now = new Date(), transaction }) {
  const token = randomBytes(32).toString('base64url')
  const csrfToken = randomBytes(32).toString('base64url')
  const session = await UserSession.create({
    userId,
    tokenHash: digestToken(token),
    csrfToken,
    expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
  }, transaction ? { transaction } : undefined)
  return { token, csrfToken, session }
}

export async function loadSession({ UserSession, request, now = new Date() }) {
  const token = readCookie(request)
  if (!token) return null
  const session = await UserSession.findOne({
    where: { tokenHash: digestToken(token) },
  })
  if (!session || new Date(session.expiresAt) <= now) return null
  return session
}

export function csrfMatches(expected, provided) {
  if (typeof expected !== 'string' || typeof provided !== 'string') return false
  const expectedBytes = Buffer.from(expected)
  const providedBytes = Buffer.from(provided)
  return expectedBytes.length === providedBytes.length && timingSafeEqual(expectedBytes, providedBytes)
}

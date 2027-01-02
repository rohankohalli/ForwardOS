import { hashPassword, verifyPassword } from '../auth/passwords.js'
import { createSession } from '../auth/sessions.js'
import { ServiceError } from './errors.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STARTING_SKILLS = ['Strength', 'Focus', 'Vitality']
const CHARACTER_IDS = new Set(['kaelen', 'lyra', 'soren'])

function validTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format()
    return true
  } catch {
    return false
  }
}

function toPublicUser(user) {
  return { id: user.id, email: user.email, timeZone: user.timeZone }
}

/**
 * Create authentication and session lifecycle operations backed by Sequelize models.
 */
export function createAuthService({ sequelize, User, UserSession, PlayerState, SkillProgress }) {
  return {
    async signup({ email: rawEmail, password, timeZone: rawTimeZone, characterId: rawCharacterId }) {
      const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''
      const timeZone = rawTimeZone ?? 'UTC'
      const characterId = CHARACTER_IDS.has(rawCharacterId) ? rawCharacterId : 'kaelen'

      if (!EMAIL_PATTERN.test(email) || email.length > 254) {
        throw new ServiceError(400, 'Enter a valid email address.')
      }
      if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
        throw new ServiceError(400, 'Password must be 12 to 128 characters.')
      }
      if (typeof timeZone !== 'string' || !validTimeZone(timeZone)) {
        throw new ServiceError(400, 'Enter a valid time zone.')
      }
      if (await User.findOne({ where: { email } })) {
        throw new ServiceError(409, 'An account with that email already exists.')
      }

      const passwordHash = await hashPassword(password)
      try {
        const result = await sequelize.transaction(async (transaction) => {
          const user = await User.create({ email, passwordHash, timeZone }, { transaction })
          await PlayerState.create({ userId: user.id, characterId }, { transaction })
          await SkillProgress.bulkCreate(
            STARTING_SKILLS.map((skill) => ({ userId: user.id, skill })),
            { transaction },
          )
          const session = await createSession({ UserSession, userId: user.id, transaction })
          return { user, session }
        })

        return {
          user: toPublicUser(result.user),
          csrfToken: result.session.csrfToken,
          sessionToken: result.session.token,
        }
      } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
          throw new ServiceError(409, 'An account with that email already exists.')
        }
        throw error
      }
    },

    async login({ email: rawEmail, password }) {
      const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''
      const user = await User.findOne({ where: { email } })
      if (!user || typeof password !== 'string' || !(await verifyPassword(password, user.passwordHash))) {
        throw new ServiceError(401, 'Email or password is incorrect.')
      }

      const session = await createSession({ UserSession, userId: user.id })
      return {
        user: toPublicUser(user),
        csrfToken: session.csrfToken,
        sessionToken: session.token,
      }
    },

    async getUserProfile(userId) {
      const user = await User.findByPk(userId)
      if (!user) throw new ServiceError(401, 'Sign in to continue.')
      return toPublicUser(user)
    },

    async logout(session) {
      await session.destroy()
    },
  }
}

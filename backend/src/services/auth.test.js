import { describe, expect, it, vi } from 'vitest'
import { createAuthService } from './auth.js'
import { ServiceError } from './errors.js'

function setup() {
  const transaction = { id: 'tx-1' }
  const User = {
    findOne: vi.fn(async () => null),
    findByPk: vi.fn(async () => ({ id: 'user-1', email: 'pilot@example.test', timeZone: 'UTC' })),
    create: vi.fn(async ({ email, timeZone }) => ({ id: 'user-1', email, timeZone })),
  }
  const PlayerState = { create: vi.fn(async () => ({ userId: 'user-1' })) }
  const SkillProgress = { bulkCreate: vi.fn(async () => []) }
  const UserSession = {
    create: vi.fn(async (values) => ({ id: 'session-1', ...values })),
  }
  const sequelize = { transaction: vi.fn(async (callback) => callback(transaction)) }

  const service = createAuthService({ sequelize, User, UserSession, PlayerState, SkillProgress })
  return { service, User, PlayerState, SkillProgress, UserSession, sequelize, transaction }
}

describe('auth service', () => {
  it('validates email, password length, and time zone before creating an account', async () => {
    const { service } = setup()

    await expect(service.signup({ email: 'bad-email', password: 'long-enough-password', timeZone: 'UTC' }))
      .rejects.toMatchObject({ status: 400 })
    await expect(service.signup({ email: 'pilot@example.test', password: 'short', timeZone: 'UTC' }))
      .rejects.toMatchObject({ status: 400 })
    await expect(service.signup({ email: 'pilot@example.test', password: 'long-enough-password', timeZone: 'Mars/Olympus' }))
      .rejects.toBeInstanceOf(ServiceError)
  })

  it('creates user, player state, starting skills, and session in one transaction', async () => {
    const { service, User, PlayerState, SkillProgress, UserSession, transaction } = setup()

    const result = await service.signup({
      email: 'PILOT@Example.Test',
      password: 'long-enough-password',
      timeZone: 'Asia/Kolkata',
    })

    expect(result.user).toEqual({ id: 'user-1', email: 'pilot@example.test', timeZone: 'Asia/Kolkata' })
    expect(result.csrfToken).toBeTypeOf('string')
    expect(result.sessionToken).toBeTypeOf('string')
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'pilot@example.test' }), { transaction })
    expect(PlayerState.create).toHaveBeenCalledWith({ userId: 'user-1', characterId: 'kaelen' }, { transaction })
    expect(SkillProgress.bulkCreate).toHaveBeenCalledOnce()
    expect(UserSession.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'user-1' }), { transaction })
  })

  it('rejects duplicate email signups with 409', async () => {
    const { service, User } = setup()
    User.findOne.mockResolvedValueOnce({ id: 'existing' })

    await expect(service.signup({ email: 'pilot@example.test', password: 'long-enough-password', timeZone: 'UTC' }))
      .rejects.toMatchObject({ status: 409 })
  })
})

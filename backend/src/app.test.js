import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from './app.js'

function appWithMocks() {
  const createdUser = { id: 'user-1', email: 'nova@example.com', timeZone: 'UTC' }
  const models = {
    User: {
      findOne: vi.fn(async () => null),
      create: vi.fn(async ({ email, timeZone }) => ({ ...createdUser, email, timeZone })),
    },
    PlayerState: { create: vi.fn(async () => ({ userId: 'user-1' })) },
    UserSession: { create: vi.fn(async (values) => ({ id: 'session-1', ...values })) },
  }
  const sequelize = { transaction: vi.fn(async (callback) => callback({ id: 'tx-1' })) }
  return { app: createApp({ sequelize, models }), models, sequelize }
}

describe('HTTP app security basics', () => {
  afterEach(() => vi.restoreAllMocks())

  it('returns a simple health response', async () => {
    const { app } = appWithMocks()
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })

  it('rejects state-changing requests without a same-origin header', async () => {
    const { app, models } = appWithMocks()
    const response = await request(app).post('/api/auth/signup').send({})
    expect(response.status).toBe(403)
    expect(models.User.create).not.toHaveBeenCalled()
  })

  it('creates a user, player state, and hashed session inside one transaction', async () => {
    const { app, models, sequelize } = appWithMocks()
    const response = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'forwardos.test')
      .set('Origin', 'http://forwardos.test')
      .send({ email: 'NOVA@example.com', password: 'forwardos-test-password', timeZone: 'Asia/Kolkata' })

    expect(response.status).toBe(201)
    expect(response.body.user.email).toBe('nova@example.com')
    expect(response.body.csrfToken).toBeTypeOf('string')
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly')
    expect(response.headers['set-cookie'][0]).toContain('SameSite=Lax')
    expect(models.User.create.mock.calls[0][0].passwordHash).not.toBe('forwardos-test-password')
    expect(models.PlayerState.create).toHaveBeenCalledOnce()
    expect(models.UserSession.create.mock.calls[0][1]).toEqual({ transaction: { id: 'tx-1' } })
    expect(sequelize.transaction).toHaveBeenCalledOnce()
  })
})

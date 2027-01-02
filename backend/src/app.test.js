import { afterEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import defaultApp, { createApp } from './app.js'

function appWithMocks() {
  const createdUser = { id: 'user-1', email: 'nova@example.com', timeZone: 'UTC' }
  let sessionRecord = null
  const models = {
    User: {
      findOne: vi.fn(async () => null),
      findByPk: vi.fn(async () => ({ id: 'user-1', email: 'nova@example.com', timeZone: 'UTC' })),
      create: vi.fn(async ({ email, timeZone }) => ({ ...createdUser, email, timeZone })),
    },
    PlayerState: {
      create: vi.fn(async () => ({ userId: 'user-1' })),
      findByPk: vi.fn(async () => ({ totalXp: 0, update: vi.fn(async () => {}) })),
    },
    SkillProgress: {
      bulkCreate: vi.fn(async () => []),
      findAll: vi.fn(async () => []),
      findOne: vi.fn(async () => ({ xp: 0, update: vi.fn(async () => {}) })),
    },
    UserSession: {
      create: vi.fn(async (values) => (sessionRecord = { id: 'session-1', ...values })),
      findOne: vi.fn(async () => sessionRecord),
    },
    Goal: {
      create: vi.fn(async (values) => ({ id: 'goal-1', ...values })),
      findOne: vi.fn(async ({ where }) => where.userId === 'user-1' ? { id: 'goal-1', userId: 'user-1', skill: 'Strength' } : null),
      findAll: vi.fn(async ({ where }) => [{ id: 'goal-1', userId: where.userId, title: 'Move more', skill: 'Strength' }]),
    },
    Habit: {
      create: vi.fn(async (values) => ({ id: 'habit-1', ...values })),
      findOne: vi.fn(async () => ({ id: 'habit-1', userId: 'user-1', goalId: 'goal-1', kind: 'good', weeklyTarget: 1, createdAt: '2026-12-01T00:00:00.000Z' })),
      findAll: vi.fn(async ({ where }) => [{ id: 'habit-1', userId: where.userId, title: 'Walk', kind: 'good' }]),
    },
    HabitLog: {
      findOne: vi.fn(async () => null),
      findAll: vi.fn(async () => []),
      create: vi.fn(async (values) => ({ id: 'log-1', ...values })),
    },
    LedgerEvent: {
      findOne: vi.fn(async () => null),
      findAll: vi.fn(async () => []),
      create: vi.fn(async (values) => ({ id: `event-${values.ledger}`, ...values })),
    },
    Mission: {
      findAll: vi.fn(async () => []),
      findOne: vi.fn(async () => null),
      create: vi.fn(async (values) => ({ id: 'mission-1', ...values })),
    },
  }
  const sequelize = { transaction: vi.fn(async (callback) => callback({ id: 'tx-1', LOCK: { UPDATE: 'UPDATE' } })) }
  return { app: createApp({ sequelize, models }), models, sequelize }
}

describe('Vercel Express entrypoint', () => {
  it('exports the configured Express app by default', () => {
    expect(typeof defaultApp).toBe('function')
    expect(typeof defaultApp.listen).toBe('function')
  })
})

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

  it('allows trusted origins configured in allowedOrigins and rejects others', async () => {
    const { sequelize, models } = (() => {
      const base = appWithMocks()
      return { sequelize: base.sequelize, models: base.models }
    })()
    const app = createApp({ sequelize, models, allowedOrigins: ['https://app.forwardos.test'] })

    const blocked = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'api.forwardos.test')
      .set('Origin', 'https://evil.example')
      .send({})
    expect(blocked.status).toBe(403)

    const allowed = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'api.forwardos.test')
      .set('Origin', 'https://app.forwardos.test')
      .send({ email: 'nova@example.com', password: 'forwardos-test-password' })
    expect(allowed.status).toBe(201)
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
    expect(models.SkillProgress.bulkCreate).toHaveBeenCalledOnce()
    expect(models.UserSession.create.mock.calls[0][1].transaction.id).toBe('tx-1')
    expect(sequelize.transaction).toHaveBeenCalledOnce()
  })

  it('creates goals and good habits only under the authenticated user', async () => {
    const { app, models } = appWithMocks()
    const signup = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'forwardos.test')
      .set('Origin', 'http://forwardos.test')
      .send({ email: 'nova@example.com', password: 'forwardos-test-password' })
    const cookie = signup.headers['set-cookie'][0].split(';')[0]
    const headers = { Host: 'forwardos.test', Origin: 'http://forwardos.test', Cookie: cookie, 'x-csrf-token': signup.body.csrfToken }

    const goalResponse = await request(app).post('/api/game/goals').set(headers).send({ title: 'Get stronger', skill: 'Strength' })
    expect(goalResponse.status).toBe(201)
    expect(models.Goal.create).toHaveBeenCalledWith({ userId: 'user-1', title: 'Get stronger', skill: 'Strength' })

    const habitResponse = await request(app).post('/api/game/habits').set(headers).send({
      title: 'Workout', kind: 'good', goalId: 'goal-1', weeklyTarget: 3,
    })
    expect(habitResponse.status).toBe(201)
    expect(models.Goal.findOne).toHaveBeenCalledWith({ where: { id: 'goal-1', userId: 'user-1' } })
    expect(models.Habit.create).toHaveBeenCalledWith({
      userId: 'user-1', title: 'Workout', kind: 'good', goalId: 'goal-1', weeklyTarget: 3, weeklyLimit: null,
    })
  })

  it('logs a good habit and awards XP to the character and skill transactionally', async () => {
    const { app, models, sequelize } = appWithMocks()
    const signup = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'forwardos.test')
      .set('Origin', 'http://forwardos.test')
      .send({ email: 'nova@example.com', password: 'forwardos-test-password' })
    const cookie = signup.headers['set-cookie'][0].split(';')[0]
    const today = new Date().toISOString().slice(0, 10)
    const response = await request(app)
      .post('/api/game/habits/habit-1/logs')
      .set({ Host: 'forwardos.test', Origin: 'http://forwardos.test', Cookie: cookie, 'x-csrf-token': signup.body.csrfToken })
      .send({ localDate: today })

    expect(response.status).toBe(201)
    expect(response.body.xpAwarded).toBe(20)
    expect(models.HabitLog.create).toHaveBeenCalledOnce()
    expect(models.LedgerEvent.create).toHaveBeenCalledOnce()
    expect(models.SkillProgress.findOne).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'user-1', skill: 'Strength' } }))
    expect(sequelize.transaction).toHaveBeenCalledTimes(2)
  })

  it('does not allow undoing another user’s log', async () => {
    const { app } = appWithMocks()
    const signup = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'forwardos.test')
      .set('Origin', 'http://forwardos.test')
      .send({ email: 'nova@example.com', password: 'forwardos-test-password' })
    const cookie = signup.headers['set-cookie'][0].split(';')[0]
    const response = await request(app)
      .post('/api/game/logs/other-user-log/undo')
      .set({ Host: 'forwardos.test', Origin: 'http://forwardos.test', Cookie: cookie, 'x-csrf-token': signup.body.csrfToken })
      .send({})

    expect(response.status).toBe(404)
    expect(response.body.error).toBe('Good habit log not found.')
  })

  it('generates and completes an adaptive mission while persisting character choice', async () => {
    const { app, models } = appWithMocks()
    const signup = await request(app)
      .post('/api/auth/signup')
      .set('Host', 'forwardos.test')
      .set('Origin', 'http://forwardos.test')
      .send({ email: 'nova@example.com', password: 'forwardos-test-password', characterId: 'lyra' })
    const cookie = signup.headers['set-cookie'][0].split(';')[0]
    const headers = { Host: 'forwardos.test', Origin: 'http://forwardos.test', Cookie: cookie, 'x-csrf-token': signup.body.csrfToken }

    expect(models.PlayerState.create).toHaveBeenCalledWith({ userId: 'user-1', characterId: 'lyra' }, expect.anything())

    const gen = await request(app).post('/api/game/missions/generate').set(headers).send({})
    expect(gen.status).toBe(201)
    expect(gen.body.mission.skill).toBe('Strength')

    const missionRecord = {
      ...gen.body.mission,
      status: 'active',
      update: vi.fn(async (updates) => Object.assign(missionRecord, updates)),
    }
    models.Mission.findOne.mockResolvedValueOnce(missionRecord)

    const completed = await request(app)
      .patch('/api/game/missions/mission-1')
      .set(headers)
      .send({ status: 'completed', feedback: 'good' })
    expect(completed.status).toBe(200)
    expect(completed.body.xpAwarded).toBe(gen.body.mission.xpReward)
    expect(models.LedgerEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({ referenceType: 'mission', referenceId: 'mission-1' }),
      expect.anything(),
    )
  })
})

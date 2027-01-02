import { expect, test } from '@playwright/test'

test('pilot creates an account, sets a goal and habit, logs progress, and sees it after reload', async ({ page }) => {
  let signedIn = false
  const user = { id: 'pilot-1', email: 'nova@example.test', timeZone: 'UTC' }
  const state = { goals: [], habits: [], recentLogs: [], playerState: { totalXp: 0 }, skills: ['Strength', 'Focus', 'Vitality'].map((skill) => ({ skill, xp: 0 })), ledger: [] }

  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const method = route.request().method()
    const body = route.request().postDataJSON?.() ?? {}
    let status = 200
    let payload = {}
    if (pathname === '/api/auth/me') {
      status = signedIn ? 200 : 401
      payload = signedIn ? { user, csrfToken: 'test-csrf' } : { error: 'Sign in to continue.' }
    } else if (pathname === '/api/auth/signup' && method === 'POST') {
      signedIn = true
      status = 201
      payload = { user, csrfToken: 'test-csrf' }
    } else if (pathname === '/api/game/state') {
      payload = state
    } else if (pathname === '/api/game/goals' && method === 'POST') {
      const goal = { id: 'goal-1', userId: user.id, title: body.title, skill: body.skill }
      state.goals.push(goal)
      status = 201
      payload = { goal }
    } else if (pathname === '/api/game/habits' && method === 'POST') {
      const habit = { id: 'habit-1', userId: user.id, goalId: body.goalId, title: body.title, kind: body.kind, weeklyTarget: body.weeklyTarget, createdAt: new Date().toISOString() }
      state.habits.push(habit)
      status = 201
      payload = { habit }
    } else if (pathname === '/api/game/habits/habit-1/logs' && method === 'POST') {
      state.recentLogs.unshift({ id: 'log-1', habitId: 'habit-1', kind: 'good', localDate: body.localDate })
      state.playerState.totalXp += 20
      state.skills[0].xp += 20
      payload = { xpAwarded: 20, targetReached: false }
      status = 201
    } else {
      status = 404
      payload = { error: 'Not found' }
    }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(payload) })
  })

  await page.goto('/')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill('forwardos-test-password')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: /Good to see you/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Choose your universe' })).toBeVisible()
  await page.getByRole('button', { name: /Aurora Light/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'aurora')
  await expect(page.getByRole('heading', { name: 'The person you’re becoming' })).toBeVisible()

  await page.getByRole('button', { name: /Add a goal/ }).click()
  await page.getByPlaceholder('e.g. Feel stronger and more energetic').fill('Feel stronger')
  await page.getByRole('button', { name: /Create goal/ }).click()
  await expect(page.getByRole('heading', { name: 'Feel stronger' })).toBeVisible()

  await page.getByRole('button', { name: /Add a habit/ }).first().click()
  await page.getByPlaceholder('e.g. Walk after lunch').fill('Move for 20 minutes')
  await page.getByLabel('Goal').selectOption('goal-1')
  await page.getByRole('button', { name: /Create habit/ }).click()
  await expect(page.getByRole('heading', { name: 'Move for 20 minutes' })).toBeVisible()
  await page.getByRole('button', { name: /Log today/ }).click()
  await expect(page.getByRole('button', { name: /Logged/ })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Move for 20 minutes' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'aurora')
  await expect(page.locator('.streak-number')).toContainText('20')
})

test('landing page routes across overview, how-it-works, auth guard, and 404', async ({ page }) => {
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Sign in to continue.' }) })
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Turn daily actions into/ })).toBeVisible()
  await page.getByRole('button', { name: /Choose Lyra/ }).click()
  await expect(page.getByRole('heading', { name: /Lyra Chen’s progression path/ })).toBeVisible()
  await expect(page.getByText('Zero Static')).toBeVisible()

  await page.getByRole('link', { name: 'How progression works' }).click()
  await expect(page).toHaveURL(/\/how-it-works$/)
  await expect(page.getByRole('heading', { name: 'How ForwardOS works' })).toBeVisible()

  await page.goto('/app')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible()

  await page.goto('/unknown-sector')
  await expect(page.getByRole('heading', { name: 'Sector not found.' })).toBeVisible()
})

test('pilot generates, edits, rates, and completes an adaptive mission while using yesterday logging', async ({ page }) => {
  const user = { id: 'pilot-2', email: 'kaelen@example.test', timeZone: 'UTC' }
  const state = {
    goals: [{ id: 'g-1', userId: user.id, title: 'Build steady strength', skill: 'Strength' }],
    habits: [{ id: 'h-1', userId: user.id, goalId: 'g-1', title: 'Move 20 minutes', kind: 'good', weeklyTarget: 3, createdAt: '2026-12-01T00:00:00.000Z' }],
    recentLogs: [],
    playerState: { totalXp: 0, characterId: 'kaelen' },
    skills: ['Strength', 'Focus', 'Vitality'].map((skill) => ({ skill, xp: 0 })),
    ledger: [],
    missions: [],
  }

  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const method = route.request().method()
    const body = route.request().postDataJSON?.() ?? {}
    let status = 200
    let payload = {}
    if (pathname === '/api/auth/me') {
      payload = { user, csrfToken: 'test-csrf' }
    } else if (pathname === '/api/game/state') {
      payload = state
    } else if (pathname === '/api/game/missions/generate' && method === 'POST') {
      const mission = {
        id: 'm-1',
        goalId: 'g-1',
        habitId: 'h-1',
        skill: 'Strength',
        kind: 'build',
        title: 'Spark momentum: 2 logs of Move 20 minutes',
        description: 'Start small this week to grow Strength without pressure.',
        targetCount: 2,
        progressCount: 0,
        xpReward: 25,
        difficultyDelta: -1,
        status: 'active',
      }
      state.missions = [mission]
      status = 201
      payload = { mission, created: true }
    } else if (pathname === '/api/game/missions/m-1' && method === 'PATCH') {
      const mission = state.missions[0]
      Object.assign(mission, body)
      let xpAwarded = 0
      if (body.status === 'completed') {
        xpAwarded = mission.xpReward
        state.playerState.totalXp += xpAwarded
      }
      payload = { mission, xpAwarded }
    } else if (pathname === '/api/game/habits/h-1/logs' && method === 'POST') {
      state.recentLogs.unshift({ id: 'log-yest', habitId: 'h-1', kind: 'good', localDate: body.localDate })
      state.playerState.totalXp += 20
      status = 201
      payload = { xpAwarded: 20 }
    } else {
      status = 404
      payload = { error: 'Not found' }
    }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(payload) })
  })

  await page.goto('/app')
  await page.getByRole('button', { name: /Generate mission/ }).click()
  await expect(page.getByRole('heading', { name: /Spark momentum/ })).toBeVisible()

  await page.getByRole('button', { name: 'Good fit' }).click()
  await expect(page.getByRole('button', { name: 'Good fit' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: /Complete \(\+25 XP\)/ }).click()
  await expect(page.locator('.streak-number')).toContainText('25')

  await page.getByRole('button', { name: 'Yesterday' }).click()
  await expect(page.getByRole('button', { name: 'Yest ✓' })).toBeDisabled()
  await expect(page.locator('.streak-number')).toContainText('45')
})

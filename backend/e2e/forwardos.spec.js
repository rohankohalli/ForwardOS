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

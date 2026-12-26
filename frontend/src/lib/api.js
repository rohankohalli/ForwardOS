let csrfToken = null

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (!['GET', 'HEAD'].includes(method)) headers['x-csrf-token'] = csrfToken ?? ''
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (response.status === 204) return null
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error ?? 'The request could not be completed.')
  if (payload.csrfToken) csrfToken = payload.csrfToken
  return payload
}

export const api = {
  async me() { return request('/api/auth/me') },
  async signIn(email, password, createAccount) {
    return request(`/api/auth/${createAccount ? 'signup' : 'login'}`, {
      method: 'POST', body: { email, password, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' },
    })
  },
  async signOut() { return request('/api/auth/logout', { method: 'POST', body: {} }) },
  async state() { return request('/api/game/state') },
  async createGoal(title, skill) { return request('/api/game/goals', { method: 'POST', body: { title, skill } }) },
  async createHabit(values) { return request('/api/game/habits', { method: 'POST', body: values }) },
  async logHabit(id, localDate) { return request(`/api/game/habits/${id}/logs`, { method: 'POST', body: { localDate } }) },
  async reviewBadHabit(id, weekStart, occurrenceCount) { return request(`/api/game/habits/${id}/reviews`, { method: 'POST', body: { weekStart, occurrenceCount } }) },
  async undoLog(id) { return request(`/api/game/logs/${id}/undo`, { method: 'POST', body: {} }) },
  async missionFeedback(id, rating) { return request(`/api/game/missions/${id}/feedback`, { method: 'POST', body: { rating } }) },
  async launchExpedition(id, skill, rewardChoice) {
    return request(`/api/game/expeditions/${id}/launch`, { method: 'POST', body: { skill, rewardChoice } })
  },
}

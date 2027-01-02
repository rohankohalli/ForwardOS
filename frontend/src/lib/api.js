import axios from 'axios'

let csrfToken = null

const SAFE_METHODS = new Set(['GET', 'HEAD'])

const client = axios.create({
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

client.interceptors.request.use((config) => {
  const method = (config.method ?? 'get').toUpperCase()
  if (!SAFE_METHODS.has(method)) {
    config.headers.set('x-csrf-token', csrfToken ?? '')
  }
  return config
})

client.interceptors.response.use(
  (response) => {
    if (response.status === 204) return null
    const payload = response.data && typeof response.data === 'object' ? response.data : {}
    if (payload.csrfToken) csrfToken = payload.csrfToken
    return payload
  },
  (error) => {
    const message = error.response?.data?.error ?? 'The request could not be completed.'
    return Promise.reject(new Error(message))
  },
)

export const api = {
  async me() { return client.get('/api/auth/me') },
  async signIn(email, password, createAccount) {
    return client.post(`/api/auth/${createAccount ? 'signup' : 'login'}`, {
      email,
      password,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    })
  },
  async signOut() {
    await client.post('/api/auth/logout', {})
    csrfToken = null
    return null
  },
  async state() { return client.get('/api/game/state') },
  async createGoal(title, skill) { return client.post('/api/game/goals', { title, skill }) },
  async createHabit(values) { return client.post('/api/game/habits', values) },
  async logHabit(id, localDate) { return client.post(`/api/game/habits/${id}/logs`, { localDate }) },
  async reviewBadHabit(id, weekStart, occurrenceCount) { return client.post(`/api/game/habits/${id}/reviews`, { weekStart, occurrenceCount }) },
  async undoLog(id) { return client.post(`/api/game/logs/${id}/undo`, {}) },
}

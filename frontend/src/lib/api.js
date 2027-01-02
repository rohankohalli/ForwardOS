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
    if (error.response?.status === 401) {
      csrfToken = null
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('forwardos:unauthorized'))
      }
    }
    const message = error.response?.data?.error ?? 'The request could not be completed.'
    return Promise.reject(new Error(message))
  },
)

export const api = {
  async me() { return client.get('/api/auth/me') },
  async signIn(email, password, createAccount, characterId) {
    return client.post(`/api/auth/${createAccount ? 'signup' : 'login'}`, {
      email,
      password,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      ...(createAccount && characterId ? { characterId } : {}),
    })
  },
  async signOut() {
    await client.post('/api/auth/logout', {})
    csrfToken = null
    return null
  },
  async state() { return client.get('/api/game/state') },
  async updateCharacter(characterId) { return client.patch('/api/game/character', { characterId }) },
  async createGoal(title, skill) { return client.post('/api/game/goals', { title, skill }) },
  async createHabit(values) { return client.post('/api/game/habits', values) },
  async updateHabit(id, updates) { return client.patch(`/api/game/habits/${id}`, updates) },
  async logHabit(id, localDate) { return client.post(`/api/game/habits/${id}/logs`, { localDate }) },
  async reviewBadHabit(id, weekStart, occurrenceCount) { return client.post(`/api/game/habits/${id}/reviews`, { weekStart, occurrenceCount }) },
  async undoLog(id) { return client.post(`/api/game/logs/${id}/undo`, {}) },
  async generateMission(replaceMissionId) {
    return client.post('/api/game/missions/generate', replaceMissionId ? { replaceMissionId } : {})
  },
  async updateMission(id, updates) { return client.patch(`/api/game/missions/${id}`, updates) },
}

import { describe, expect, it } from 'vitest'
import { MISSION_TEMPLATES, missionsForWeek } from './missions.js'

describe('weekly mission selection', () => {
  it('returns three stable mission IDs and starts with a mission achievable in two logs', () => {
    const missions = missionsForWeek({ goals: [], skillXp: [], feedback: [] })
    expect(missions).toHaveLength(3)
    expect(new Set(missions.map((mission) => mission.id)).size).toBe(3)
    expect(missions[0].requiredLogs).toBeLessThanOrEqual(2)
    expect(MISSION_TEMPLATES.map((mission) => mission.id)).toContain('steady-orbit')
  })

  it('ranks matching goals and neglected skills first', () => {
    const missions = missionsForWeek({
      goals: [{ skill: 'Focus' }],
      skillXp: [{ skill: 'Strength', xp: 40 }, { skill: 'Focus', xp: 80 }, { skill: 'Vitality', xp: 100 }],
      feedback: [],
    })
    expect(missions[0].id).toBe('focus-window')
    expect(missions[1].id).toBe('strength-signal')
  })

  it('uses prior good/not-for-me feedback in its ranking', () => {
    const missions = missionsForWeek({
      goals: [],
      skillXp: [],
      feedback: [{ missionId: 'vitality-cycle', rating: 'good' }, { missionId: 'steady-orbit', rating: 'notForMe' }],
    })
    expect(missions[0].id).toBe('vitality-cycle')
    expect(missions.map((mission) => mission.id)).not.toContain('steady-orbit')
  })
})

export const MISSION_TEMPLATES = [
  {
    id: 'steady-orbit',
    title: 'Find your steady orbit',
    description: 'Log two habit sessions this week and keep your signal moving.',
    skill: null,
    requiredLogs: 2,
    fuelReward: 10,
  },
  {
    id: 'strength-signal',
    title: 'Power the strength signal',
    description: 'Complete two actions toward a Strength goal this week.',
    skill: 'Strength',
    requiredLogs: 2,
    fuelReward: 10,
  },
  {
    id: 'focus-window',
    title: 'Open a focus window',
    description: 'Complete two actions toward a Focus goal this week.',
    skill: 'Focus',
    requiredLogs: 2,
    fuelReward: 10,
  },
  {
    id: 'vitality-cycle',
    title: 'Restore your vitality',
    description: 'Complete two actions toward a Vitality goal this week.',
    skill: 'Vitality',
    requiredLogs: 2,
    fuelReward: 10,
  },
  {
    id: 'return-to-orbit',
    title: 'Make a small return',
    description: 'Log one action today and get your momentum back.',
    skill: null,
    requiredLogs: 1,
    fuelReward: 10,
  },
]

export function rankMissionTemplates({ goals, skillXp, feedback }) {
  const goalSkills = new Set(goals.map((goal) => goal.skill))
  const lowestSkill = [...skillXp].sort((a, b) => a.xp - b.xp)[0]?.skill
  const feedbackByMission = new Map(feedback.map((entry) => [entry.missionId, entry.rating]))

  return MISSION_TEMPLATES.map((template, index) => {
    const priorRating = feedbackByMission.get(template.id)
    const goalMatch = template.skill && goalSkills.has(template.skill) ? 100 : 0
    const neglectedSkill = template.skill && template.skill === lowestSkill ? 25 : 0
    const feedbackScore = priorRating === 'good' ? 15 : priorRating === 'notForMe' ? -100 : 0
    return { template, score: goalMatch + neglectedSkill + feedbackScore, index }
  }).sort((a, b) => b.score - a.score || a.index - b.index).map(({ template }) => template)
}

export function missionsForWeek(input) {
  return rankMissionTemplates(input).slice(0, 3)
}

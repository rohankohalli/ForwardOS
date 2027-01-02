export const RULES_VERSION = 1

export const CHARACTER_TIERS = [
  { tier: 1, minLevel: 1, title: 'Initiate', unlock: 'Traveler Cloak' },
  { tier: 2, minLevel: 3, title: 'Strider', unlock: 'Forged Pauldrons' },
  { tier: 3, minLevel: 5, title: 'Warden', unlock: 'Runic Halo' },
  { tier: 4, minLevel: 8, title: 'Vanguard', unlock: 'Ascended Crown' },
  { tier: 5, minLevel: 12, title: 'Mythic', unlock: 'Astral Mantle' },
]

const SKILL_CLASSES = {
  Strength: {
    archetype: 'Vanguard',
    affinity: 'Strength',
    flavor: 'Forged through physical momentum and consistent daily effort.',
  },
  Focus: {
    archetype: 'Sage',
    affinity: 'Focus',
    flavor: 'Sharpened by deliberate attention and deep, steady work.',
  },
  Vitality: {
    archetype: 'Guardian',
    affinity: 'Vitality',
    flavor: 'Sustained by energy, recovery, and restorative rhythms.',
  },
}

const BALANCED_CLASS = {
  archetype: 'Wayfarer',
  flavor: 'Your character evolves alongside the skills you practice most.',
}

export function xpForLog(streakWeeks) {
  const safeStreak = Math.max(0, Math.min(5, Math.trunc(streakWeeks)))
  return Math.round(20 * (1 + safeStreak * 0.1))
}

export function levelForXp(totalXp) {
  let remainingXp = Math.max(0, Math.trunc(totalXp))
  let level = 1
  let cost = 100

  while (remainingXp >= cost) {
    remainingXp -= cost
    level += 1
    cost = 100 * level
  }

  return level
}

export function streakAfterWeek(currentStreak, hitTarget) {
  const streak = Math.max(0, Math.trunc(currentStreak))
  return hitTarget ? streak + 1 : Math.max(0, streak - 2)
}

export function tierForLevel(level) {
  const safeLevel = Math.max(1, Math.trunc(level))
  let active = CHARACTER_TIERS[0]
  for (const entry of CHARACTER_TIERS) {
    if (safeLevel >= entry.minLevel) active = entry
  }
  return active
}

export function nextTierForLevel(level) {
  const safeLevel = Math.max(1, Math.trunc(level))
  return CHARACTER_TIERS.find((entry) => entry.minLevel > safeLevel) ?? null
}

export function xpRequiredForLevel(targetLevel) {
  const safeTarget = Math.max(1, Math.trunc(targetLevel))
  let total = 0
  for (let level = 1; level < safeTarget; level += 1) {
    total += 100 * level
  }
  return total
}

export function characterProgressForXp(totalXp) {
  const safeTotal = Math.max(0, Math.trunc(totalXp))
  let intoXp = safeTotal
  let level = 1
  let nextLevelXp = 100

  while (intoXp >= nextLevelXp) {
    intoXp -= nextLevelXp
    level += 1
    nextLevelXp = 100 * level
  }

  const tier = tierForLevel(level)
  const nextTier = nextTierForLevel(level)
  const xpToNextTier = nextTier ? Math.max(0, xpRequiredForLevel(nextTier.minLevel) - safeTotal) : 0

  return {
    totalXp: safeTotal,
    level,
    intoXp,
    nextLevelXp,
    remainingXp: nextLevelXp - intoXp,
    progressPercent: Math.round((intoXp / nextLevelXp) * 100),
    tier,
    nextTier,
    xpToNextTier,
  }
}

export function characterClassForSkills(skills = []) {
  const ordered = ['Strength', 'Focus', 'Vitality'].map((skill) => ({
    skill,
    xp: skills.find((entry) => entry.skill === skill)?.xp ?? 0,
  }))
  const maxXp = Math.max(...ordered.map((entry) => entry.xp))
  const leaders = ordered.filter((entry) => entry.xp === maxXp)

  if (maxXp <= 0 || leaders.length !== 1) {
    return {
      ...BALANCED_CLASS,
      affinity: leaders[0]?.skill ?? 'Strength',
    }
  }

  return SKILL_CLASSES[leaders[0].skill]
}

export function evaluateMilestones({
  totalXp = 0,
  skills = [],
  goalsCount = 0,
  goodLogsCount = 0,
  completedMissionsCount = 0,
  maxStreak = 0,
}) {
  const progress = characterProgressForXp(totalXp)
  const activeSkills = ['Strength', 'Focus', 'Vitality'].filter(
    (skill) => (skills.find((entry) => entry.skill === skill)?.xp ?? 0) > 0,
  ).length

  return [
    {
      id: 'first-log',
      title: 'First Signal',
      description: 'Log your opening habit action.',
      unlocked: goodLogsCount >= 1 || totalXp > 0,
    },
    {
      id: 'goal-setter',
      title: 'Chartered Path',
      description: 'Define at least one active goal.',
      unlocked: goalsCount >= 1,
    },
    {
      id: 'two-week-streak',
      title: 'Iron Cadence',
      description: 'Sustain a habit target for 2 completed weeks.',
      unlocked: maxStreak >= 2,
    },
    {
      id: 'mission-bearer',
      title: 'Mission Bearer',
      description: 'Complete an adaptive personal mission.',
      unlocked: completedMissionsCount >= 1,
    },
    {
      id: 'triad-balance',
      title: 'Balanced Triad',
      description: 'Earn XP across Strength, Focus, and Vitality.',
      unlocked: activeSkills === 3,
    },
    {
      id: 'strider-tier',
      title: 'Strider Ascent',
      description: 'Reach Character Level 3 (Strider tier).',
      unlocked: progress.level >= 3,
    },
  ]
}

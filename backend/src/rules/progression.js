export const RULES_VERSION = 1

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

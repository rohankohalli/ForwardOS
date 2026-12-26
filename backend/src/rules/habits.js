import { streakAfterWeek } from './progression.js'

const DAY_MS = 24 * 60 * 60 * 1000

export function localDateInTimeZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function parseLocalDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10) === value ? date : null
}

export function weekStart(localDate) {
  const date = parseLocalDate(localDate)
  if (!date) throw new TypeError('localDate must be a valid YYYY-MM-DD date')

  const daysSinceMonday = (date.getUTCDay() + 6) % 7
  date.setTime(date.getTime() - daysSinceMonday * DAY_MS)
  return date.toISOString().slice(0, 10)
}

export function canLogHabitDate(logDate, todayLocalDate) {
  const log = parseLocalDate(logDate)
  const today = parseLocalDate(todayLocalDate)
  if (!log || !today) return false

  const ageInDays = (today.getTime() - log.getTime()) / DAY_MS
  return ageInDays === 0 || ageInDays === 1
}

export function hasMetWeeklyTarget(logDates, target) {
  if (!Number.isInteger(target) || target < 1 || target > 7) {
    throw new RangeError('weekly target must be an integer from 1 to 7')
  }

  const validUniqueDates = new Set(logDates.filter((date) => parseLocalDate(date)))
  return validUniqueDates.size >= target
}

export function streakBeforeWeek(logDates, weeklyTarget, habitCreatedDate, currentWeekStart) {
  if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
    throw new RangeError('weekly target must be an integer from 1 to 7')
  }
  const created = parseLocalDate(habitCreatedDate)
  const current = parseLocalDate(currentWeekStart)
  if (!created || !current || weekStart(currentWeekStart) !== currentWeekStart) {
    throw new TypeError('dates must be valid local dates and currentWeekStart must be Monday')
  }

  const logsByWeek = new Map()
  for (const logDate of logDates) {
    if (!parseLocalDate(logDate)) continue
    const key = weekStart(logDate)
    const dates = logsByWeek.get(key) ?? new Set()
    dates.add(logDate)
    logsByWeek.set(key, dates)
  }

  const firstFullWeek = new Date(Date.parse(`${weekStart(habitCreatedDate)}T00:00:00.000Z`) + 7 * DAY_MS)
  let week = firstFullWeek.toISOString().slice(0, 10)
  let streak = 0
  while (week < currentWeekStart) {
    streak = streakAfterWeek(streak, (logsByWeek.get(week)?.size ?? 0) >= weeklyTarget)
    week = new Date(Date.parse(`${week}T00:00:00.000Z`) + 7 * DAY_MS).toISOString().slice(0, 10)
  }
  return streak
}

const DAY_MS = 24 * 60 * 60 * 1000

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

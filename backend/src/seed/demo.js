import { sequelize } from '../db/connection.js'
import * as models from '../db/models.js'
import { ensureSchema } from '../db/schema.js'
import { hashPassword } from '../auth/passwords.js'
import { createLedgerService } from '../services/ledger.js'
import { RULES_VERSION, xpForLog } from '../rules/progression.js'
import { localDateInTimeZone, streakBeforeWeek, weekStart } from '../rules/habits.js'

// Synthetic local-only demo account. The database stores only its scrypt hash.
const email = 'pilot-demo@example.test'
const password = 'ForwardOS-Local-Demo-2026!'
const SKILL_SETUP = [
  { skill: 'Strength', goal: 'Build steady strength', habit: 'Move for 20 minutes', target: 3, weekdays: [0, 2, 4] },
  { skill: 'Focus', goal: 'Protect my focus time', habit: 'Read without distractions', target: 4, weekdays: [0, 1, 3, 5] },
  { skill: 'Vitality', goal: 'Recover with intention', habit: 'Wind down before bed', target: 5, weekdays: [0, 1, 2, 4, 5] },
]

function addDays(localDate, amount) {
  const date = new Date(`${localDate}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

function dateAtWeekday(monday, weekday) {
  return addDays(monday, weekday)
}

async function seedDemo() {
  await sequelize.authenticate()
  if (process.env.DB_SYNC === 'true') await ensureSchema(sequelize)

  const initialMonday = addDays(weekStart(localDateInTimeZone(new Date(), 'Asia/Kolkata')), -21)
  const initialTimestamp = new Date(`${initialMonday}T00:00:00.000Z`)
  const passwordHash = await hashPassword(password)
  let user = await models.User.findOne({ where: { email } })
  if (!user) {
    user = await sequelize.transaction(async (transaction) => {
      const created = await models.User.create({
        email, passwordHash, timeZone: 'Asia/Kolkata', createdAt: initialTimestamp, updatedAt: initialTimestamp,
      }, { transaction })
      await models.PlayerState.create({ userId: created.id }, { transaction })
      await models.SkillProgress.bulkCreate(['Strength', 'Focus', 'Vitality'].map((skill) => ({ userId: created.id, skill })), { transaction })
      return created
    })
  } else {
    await user.update({ passwordHash, createdAt: initialTimestamp })
    await models.PlayerState.findOrCreate({ where: { userId: user.id }, defaults: { userId: user.id } })
    for (const skill of ['Strength', 'Focus', 'Vitality']) {
      await models.SkillProgress.findOrCreate({ where: { userId: user.id, skill }, defaults: { userId: user.id, skill } })
    }
  }

  const seeded = []
  for (const setup of SKILL_SETUP) {
    const [goal] = await models.Goal.findOrCreate({
      where: { userId: user.id, title: setup.goal },
      defaults: { userId: user.id, title: setup.goal, skill: setup.skill, createdAt: initialTimestamp },
    })
    const [habit] = await models.Habit.findOrCreate({
      where: { userId: user.id, title: setup.habit },
      defaults: {
        userId: user.id, goalId: goal.id, title: setup.habit, kind: 'good', weeklyTarget: setup.target, createdAt: initialTimestamp,
      },
    })
    if (new Date(goal.createdAt).getTime() !== initialTimestamp.getTime()) await goal.update({ createdAt: initialTimestamp })
    if (new Date(habit.createdAt).getTime() !== initialTimestamp.getTime()) await habit.update({ createdAt: initialTimestamp })
    seeded.push({ ...setup, goal, habit })
  }

  await models.Habit.findOrCreate({
    where: { userId: user.id, title: 'Late-night scrolling' },
    defaults: { userId: user.id, title: 'Late-night scrolling', kind: 'bad', weeklyLimit: 2, createdAt: initialTimestamp },
  })

  const today = localDateInTimeZone(new Date(), user.timeZone)
  const thisMonday = weekStart(today)
  const currentWeekday = Math.floor((Date.parse(`${today}T00:00:00.000Z`) - Date.parse(`${thisMonday}T00:00:00.000Z`)) / 86_400_000)
  const ledger = createLedgerService({ sequelize, ...models })

  for (const setup of seeded) {
    const habitLogs = await models.HabitLog.findAll({
      where: { userId: user.id, habitId: setup.habit.id, kind: 'good', isUndone: false },
      order: [['localDate', 'ASC']],
    })
    const seededDates = new Set(habitLogs.map((log) => log.localDate))
    for (const weekOffset of [-14, -7, 0]) {
      const monday = addDays(thisMonday, weekOffset)
      for (const weekday of setup.weekdays) {
        if (weekOffset === 0 && weekday > currentWeekday) continue
        const localDate = dateAtWeekday(monday, weekday)
        if (seededDates.has(localDate)) continue
        const currentLogs = await models.HabitLog.findAll({
          where: { userId: user.id, habitId: setup.habit.id, kind: 'good', isUndone: false },
          order: [['localDate', 'ASC']],
        })
        const streak = streakBeforeWeek(
          currentLogs.map((log) => log.localDate),
          setup.target,
          localDateInTimeZone(new Date(setup.habit.createdAt), user.timeZone),
          weekStart(localDate),
        )
        await sequelize.transaction(async (transaction) => {
          const log = await models.HabitLog.create({
            userId: user.id,
            habitId: setup.habit.id,
            localDate,
            loggedAt: new Date(),
            kind: 'good',
            idempotencyKey: `habit-log:${setup.habit.id}:${localDate}`,
            goodHabitDayKey: `${setup.habit.id}:${localDate}`,
          }, { transaction })
          await ledger.append({
            userId: user.id,
            ledger: 'xp',
            amount: xpForLog(streak),
            skill: setup.skill,
            rulesVersion: RULES_VERSION,
            idempotencyKey: `${log.id}:xp`,
            referenceType: 'habitLog',
            referenceId: log.id,
          }, { transaction })
        })
        seededDates.add(localDate)
      }
    }
  }

  const badHabit = await models.Habit.findOne({ where: { userId: user.id, title: 'Late-night scrolling', kind: 'bad' } })
  const previousWeekEnd = addDays(thisMonday, -1)
  const badReviewKey = `bad-review:${badHabit.id}:${addDays(thisMonday, -7)}`
  const existingReview = await models.HabitLog.findOne({ where: { idempotencyKey: badReviewKey } })
  if (!existingReview) {
    await models.HabitLog.create({
      userId: user.id,
      habitId: badHabit.id,
      localDate: previousWeekEnd,
      loggedAt: new Date(),
      kind: 'badWeekReview',
      occurrenceCount: 1,
      idempotencyKey: badReviewKey,
    })
  }

  process.stdout.write(`Local demo account ready: ${email}\n`)
}

seedDemo().catch((error) => {
  process.stderr.write(`Demo seed failed: ${error.message}\n`)
  process.exitCode = 1
}).finally(async () => {
  await sequelize.close()
})

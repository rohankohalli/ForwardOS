import { evaluateMilestones, xpForLog, RULES_VERSION } from '../rules/progression.js'
import { canLogHabitDate, localDateInTimeZone, streakBeforeWeek, weekStart } from '../rules/habits.js'
import { suggestAdaptiveMission } from '../rules/missions.js'
import { ServiceError } from './errors.js'

const SKILLS = new Set(['Strength', 'Focus', 'Vitality'])
const CHARACTER_IDS = new Set(['kaelen', 'lyra', 'soren'])
const MISSION_FEEDBACK = new Set(['good', 'notForMe'])

function isValidMondayWeek(value) {
  try {
    return weekStart(value) === value
  } catch {
    return false
  }
}

function buildHabitStats({ habits, goodLogs, timeZone }) {
  const today = localDateInTimeZone(new Date(), timeZone)
  const currentWeek = weekStart(today)
  const stats = {}
  let maxStreak = 0

  for (const habit of habits) {
    if (habit.kind !== 'good') continue
    const habitDates = goodLogs
      .filter((log) => log.habitId === habit.id && !log.isUndone)
      .map((log) => log.localDate)
    const createdDate = habit.createdAt
      ? localDateInTimeZone(new Date(habit.createdAt), timeZone)
      : today
    const streakWeeks = streakBeforeWeek(habitDates, habit.weeklyTarget, createdDate, currentWeek)
    const thisWeekCount = new Set(habitDates.filter((date) => weekStart(date) === currentWeek)).size
    if (streakWeeks > maxStreak) maxStreak = streakWeeks
    stats[habit.id] = { streakWeeks, thisWeekCount }
  }

  return { stats, maxStreak }
}

/**
 * Create user-scoped game state, habit logging, adaptive missions, review, and undo operations.
 */
export function createGameService({ sequelize, User, Goal, Habit, HabitLog, PlayerState, LedgerEvent, SkillProgress, Mission, ledger }) {
  return {
    async getState(userId) {
      const [user, goals, habits, recentLogs, allGoodLogs, playerState, skills, ledgerEvents, missions] = await Promise.all([
        User.findByPk(userId),
        Goal.findAll({ where: { userId }, order: [['createdAt', 'ASC']] }),
        Habit.findAll({ where: { userId, isActive: true }, order: [['createdAt', 'ASC']] }),
        HabitLog.findAll({ where: { userId }, order: [['loggedAt', 'DESC']], limit: 30 }),
        HabitLog.findAll({ where: { userId, kind: 'good', isUndone: false } }),
        PlayerState.findByPk(userId),
        SkillProgress.findAll({ where: { userId } }),
        LedgerEvent.findAll({ where: { userId }, order: [['createdAt', 'DESC']], limit: 50 }),
        Mission ? Mission.findAll({ where: { userId }, order: [['createdAt', 'DESC']], limit: 25 }) : Promise.resolve([]),
      ])

      const timeZone = user?.timeZone ?? 'UTC'
      const { stats: habitStats, maxStreak } = buildHabitStats({ habits, goodLogs: allGoodLogs, timeZone })
      const completedMissionsCount = missions.filter((mission) => mission.status === 'completed').length
      const milestones = evaluateMilestones({
        totalXp: playerState?.totalXp ?? 0,
        skills,
        goalsCount: goals.length,
        goodLogsCount: allGoodLogs.length,
        completedMissionsCount,
        maxStreak,
      })

      return {
        goals,
        habits,
        recentLogs,
        playerState,
        skills,
        ledger: ledgerEvents,
        missions,
        habitStats,
        milestones,
      }
    },

    async updateCharacter(userId, { characterId } = {}) {
      if (!CHARACTER_IDS.has(characterId)) {
        throw new ServiceError(400, 'Choose a valid character archetype.')
      }
      const state = await PlayerState.findByPk(userId)
      if (!state) throw new ServiceError(404, 'Player state not found.')
      await state.update({ characterId })
      return state
    },

    async createGoal(userId, { title: rawTitle, skill }) {
      const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
      if (!title || title.length > 100 || !SKILLS.has(skill)) {
        throw new ServiceError(400, 'A title and valid skill are required.')
      }
      return Goal.create({ userId, title, skill })
    },

    async createHabit(userId, { title: rawTitle, kind, goalId: rawGoalId, weeklyTarget: rawTarget, weeklyLimit: rawLimit }) {
      const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
      if (!title || title.length > 100 || !['good', 'bad'].includes(kind)) {
        throw new ServiceError(400, 'A title and valid habit type are required.')
      }

      let goalId = null
      let weeklyTarget = null
      let weeklyLimit = null
      if (kind === 'good') {
        goalId = rawGoalId
        weeklyTarget = rawTarget
        if (typeof goalId !== 'string' || !Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
          throw new ServiceError(400, 'Good habits need a goal and a weekly target from 1 to 7.')
        }
        const goal = await Goal.findOne({ where: { id: goalId, userId } })
        if (!goal) throw new ServiceError(404, 'Goal not found.')
      } else {
        weeklyLimit = rawLimit
        if (!Number.isInteger(weeklyLimit) || weeklyLimit < 0 || weeklyLimit > 7) {
          throw new ServiceError(400, 'Bad habits need a weekly limit from 0 to 7.')
        }
      }

      return Habit.create({
        userId,
        title,
        kind,
        goalId,
        weeklyTarget,
        weeklyLimit,
      })
    },

    async updateHabit(userId, habitId, { title: rawTitle, weeklyTarget, weeklyLimit, isActive } = {}) {
      const habit = await Habit.findOne({ where: { id: habitId, userId } })
      if (!habit) throw new ServiceError(404, 'Habit not found.')

      const updates = {}
      if (rawTitle !== undefined) {
        const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
        if (!title || title.length > 100) {
          throw new ServiceError(400, 'Enter a habit title up to 100 characters.')
        }
        updates.title = title
      }

      if (weeklyTarget !== undefined) {
        if (habit.kind !== 'good' || !Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
          throw new ServiceError(400, 'Weekly target must be an integer from 1 to 7.')
        }
        updates.weeklyTarget = weeklyTarget
      }

      if (weeklyLimit !== undefined) {
        if (habit.kind !== 'bad' || !Number.isInteger(weeklyLimit) || weeklyLimit < 0 || weeklyLimit > 7) {
          throw new ServiceError(400, 'Weekly limit must be an integer from 0 to 7.')
        }
        updates.weeklyLimit = weeklyLimit
      }

      if (isActive !== undefined) {
        if (typeof isActive !== 'boolean') {
          throw new ServiceError(400, 'Habit active flag must be a boolean.')
        }
        updates.isActive = isActive
      }

      await habit.update(updates)
      return habit
    },

    async logGoodHabit(userId, habitId, { localDate: requestedDate } = {}) {
      const habit = await Habit.findOne({ where: { id: habitId, userId, isActive: true } })
      if (!habit) throw new ServiceError(404, 'Habit not found.')
      if (habit.kind !== 'good') {
        throw new ServiceError(400, 'Use the weekly review to check in on a bad habit.')
      }
      const goal = await Goal.findOne({ where: { id: habit.goalId, userId } })
      if (!goal) throw new ServiceError(404, 'Goal not found.')

      const user = await User.findByPk(userId)
      if (!user) throw new ServiceError(401, 'Sign in to continue.')
      const today = localDateInTimeZone(new Date(), user.timeZone)
      const localDate = requestedDate ?? today
      if (!canLogHabitDate(localDate, today)) {
        throw new ServiceError(400, 'Only today or yesterday can be logged.')
      }

      const result = await sequelize.transaction(async (transaction) => {
        const goodHabitDayKey = `${habit.id}:${localDate}`
        const existing = await HabitLog.findOne({ where: { goodHabitDayKey }, transaction })
        if (existing) return { conflict: true }

        const priorLogs = await HabitLog.findAll({
          where: { habitId: habit.id, userId, kind: 'good', isUndone: false },
          transaction,
        })
        const logWeek = weekStart(localDate)
        const streak = streakBeforeWeek(
          priorLogs.map((log) => log.localDate),
          habit.weeklyTarget,
          localDateInTimeZone(new Date(habit.createdAt), user.timeZone),
          logWeek,
        )

        const log = await HabitLog.create({
          userId,
          habitId: habit.id,
          localDate,
          loggedAt: new Date(),
          kind: 'good',
          idempotencyKey: `habit-log:${habit.id}:${localDate}`,
          goodHabitDayKey,
        }, { transaction })

        const xpAmount = xpForLog(streak)
        await ledger.append({
          userId,
          ledger: 'xp',
          amount: xpAmount,
          rulesVersion: RULES_VERSION,
          skill: goal.skill,
          idempotencyKey: `${log.id}:xp`,
          referenceType: 'habitLog',
          referenceId: log.id,
        }, { transaction })

        return { conflict: false, log, xpAwarded: xpAmount }
      })

      if (result.conflict) throw new ServiceError(409, 'This habit is already logged for that date.')
      return result
    },

    async reviewBadHabit(userId, habitId, { weekStart: requestedWeek, occurrenceCount } = {}) {
      const habit = await Habit.findOne({ where: { id: habitId, userId, isActive: true } })
      if (!habit || habit.kind !== 'bad') throw new ServiceError(404, 'Bad habit not found.')

      if (!Number.isInteger(occurrenceCount) || occurrenceCount < 0 || occurrenceCount > 7) {
        throw new ServiceError(400, 'Enter a weekly count from 0 to 7.')
      }
      if (!isValidMondayWeek(requestedWeek)) {
        throw new ServiceError(400, 'Choose a valid Monday-starting week.')
      }

      const user = await User.findByPk(userId)
      if (!user) throw new ServiceError(401, 'Sign in to continue.')
      const currentWeek = weekStart(localDateInTimeZone(new Date(), user.timeZone))
      if (requestedWeek >= currentWeek) {
        throw new ServiceError(400, 'A week can be reviewed after it ends.')
      }

      const weekEndDate = new Date(`${requestedWeek}T00:00:00.000Z`)
      weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 6)
      const reviewDate = weekEndDate.toISOString().slice(0, 10)

      return sequelize.transaction(async (transaction) => {
        const idempotencyKey = `bad-review:${habit.id}:${requestedWeek}`
        const existing = await HabitLog.findOne({ where: { idempotencyKey }, transaction })
        if (existing) return { duplicate: true, log: existing }

        const log = await HabitLog.create({
          userId,
          habitId: habit.id,
          localDate: reviewDate,
          loggedAt: new Date(),
          kind: 'badWeekReview',
          occurrenceCount,
          idempotencyKey,
        }, { transaction })
        const withinLimit = occurrenceCount <= habit.weeklyLimit
        return { duplicate: false, log, withinLimit }
      })
    },

    async undoGoodHabitLog(userId, logId) {
      try {
        const result = await sequelize.transaction(async (transaction) => {
          const log = await HabitLog.findOne({
            where: { id: logId, userId },
            transaction,
            lock: transaction.LOCK.UPDATE,
          })
          if (!log || log.kind !== 'good') return { missing: true }
          if (log.isUndone) return { duplicate: true }

          const events = await LedgerEvent.findAll({
            where: { userId, referenceType: 'habitLog', referenceId: log.id },
            transaction,
          })
          for (const event of events) {
            await ledger.append({
              userId,
              ledger: event.ledger,
              amount: -event.amount,
              skill: event.skill,
              rulesVersion: RULES_VERSION,
              idempotencyKey: `undo:${event.id}`,
              referenceType: 'undo',
              referenceId: log.id,
              reversesEventId: event.id,
            }, { transaction })
          }
          await log.update({ isUndone: true }, { transaction })
          return { log, reversedEvents: events.length }
        })

        if (result.missing) throw new ServiceError(404, 'Good habit log not found.')
        if (result.duplicate) throw new ServiceError(409, 'This log has already been undone.')
        return result
      } catch (error) {
        if (error instanceof RangeError) {
          throw new ServiceError(409, 'This log can’t be undone because its XP has already contributed to later progress.')
        }
        throw error
      }
    },

    async generateMission(userId, { replaceMissionId } = {}) {
      if (!Mission) throw new ServiceError(500, 'Mission storage is not configured.')

      const [user, goals, habits, goodLogs, priorMissions] = await Promise.all([
        User.findByPk(userId),
        Goal.findAll({ where: { userId }, order: [['createdAt', 'ASC']] }),
        Habit.findAll({ where: { userId, isActive: true }, order: [['createdAt', 'ASC']] }),
        HabitLog.findAll({ where: { userId, kind: 'good', isUndone: false } }),
        Mission.findAll({ where: { userId }, order: [['createdAt', 'DESC']], limit: 30 }),
      ])
      if (!user) throw new ServiceError(401, 'Sign in to continue.')

      const todayLocalDate = localDateInTimeZone(new Date(), user.timeZone)
      const currentWeek = weekStart(todayLocalDate)
      const activeExisting = priorMissions.find((mission) => mission.status === 'active' && mission.weekStart === currentWeek)
      if (activeExisting && !replaceMissionId) {
        return { mission: activeExisting, created: false }
      }

      const excludeKeys = []
      if (replaceMissionId) {
        const toReplace = priorMissions.find((mission) => mission.id === replaceMissionId && mission.status === 'active')
        if (toReplace) {
          excludeKeys.push(toReplace.idempotencyKey.split(':swap:')[0])
        }
      }

      const suggestion = suggestAdaptiveMission({
        goals,
        habits,
        goodLogs,
        priorMissions,
        todayLocalDate,
        excludeKeys,
      })
      if (!suggestion) {
        throw new ServiceError(400, 'Create a goal or habit first so a personal mission can adapt to it.')
      }

      return sequelize.transaction(async (transaction) => {
        if (replaceMissionId) {
          const toDismiss = await Mission.findOne({ where: { id: replaceMissionId, userId, status: 'active' }, transaction })
          if (toDismiss) await toDismiss.update({ status: 'dismissed' }, { transaction })
        }

        const uniqueSuffix = priorMissions.length + 1
        const idempotencyKey = `${suggestion.candidateKey}:swap:${uniqueSuffix}:${Date.now()}`
        const mission = await Mission.create({
          userId,
          goalId: suggestion.goalId,
          habitId: suggestion.habitId,
          skill: suggestion.skill,
          kind: suggestion.kind,
          title: suggestion.title,
          description: suggestion.description,
          targetCount: suggestion.targetCount,
          progressCount: suggestion.progressCount,
          xpReward: suggestion.xpReward,
          difficultyDelta: suggestion.difficultyDelta,
          status: 'active',
          weekStart: suggestion.weekStart,
          idempotencyKey,
        }, { transaction })

        return { mission, created: true }
      })
    },

    async updateMission(userId, missionId, { title: rawTitle, targetCount, status, feedback } = {}) {
      if (!Mission) throw new ServiceError(500, 'Mission storage is not configured.')

      return sequelize.transaction(async (transaction) => {
        const mission = await Mission.findOne({
          where: { id: missionId, userId },
          transaction,
          lock: transaction.LOCK.UPDATE,
        })
        if (!mission) throw new ServiceError(404, 'Mission not found.')

        const updates = {}
        if (feedback !== undefined) {
          if (feedback !== null && !MISSION_FEEDBACK.has(feedback)) {
            throw new ServiceError(400, 'Mission feedback must be good or notForMe.')
          }
          updates.feedback = feedback
        }

        if (rawTitle !== undefined) {
          if (mission.status !== 'active') throw new ServiceError(409, 'Only active missions can be edited.')
          const title = typeof rawTitle === 'string' ? rawTitle.trim() : ''
          if (!title || title.length > 140) {
            throw new ServiceError(400, 'Mission title must be 1 to 140 characters.')
          }
          updates.title = title
          updates.editedByUser = true
        }

        if (targetCount !== undefined) {
          if (mission.status !== 'active') throw new ServiceError(409, 'Only active missions can be edited.')
          if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > 7) {
            throw new ServiceError(400, 'Mission target must be from 1 to 7.')
          }
          updates.targetCount = targetCount
          updates.editedByUser = true
        }

        if (status === 'dismissed') {
          if (mission.status === 'completed') throw new ServiceError(409, 'Completed missions cannot be dismissed.')
          updates.status = 'dismissed'
          await mission.update(updates, { transaction })
          return { mission, xpAwarded: 0 }
        }

        if (status === 'completed') {
          if (mission.status === 'completed') {
            if (Object.keys(updates).length) await mission.update(updates, { transaction })
            return { mission, xpAwarded: 0, duplicate: true }
          }
          updates.status = 'completed'
          updates.progressCount = updates.targetCount ?? mission.targetCount
          await mission.update(updates, { transaction })
          await ledger.append({
            userId,
            ledger: 'xp',
            amount: mission.xpReward,
            rulesVersion: RULES_VERSION,
            skill: mission.skill,
            idempotencyKey: `mission:${mission.id}:xp`,
            referenceType: 'mission',
            referenceId: mission.id,
          }, { transaction })
          return { mission, xpAwarded: mission.xpReward, duplicate: false }
        }

        if (Object.keys(updates).length) {
          await mission.update(updates, { transaction })
        }
        return { mission, xpAwarded: 0 }
      })
    },
  }
}

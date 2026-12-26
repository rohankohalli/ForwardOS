import { Router } from 'express'
import { Op } from 'sequelize'
import { levelForXp, xpForLog, RULES_VERSION } from '../rules/progression.js'
import { canLogHabitDate, hasMetWeeklyTarget, localDateInTimeZone, streakBeforeWeek, weekStart } from '../rules/habits.js'
import { createLedgerService } from '../services/ledger.js'
import { requireCsrf, requireSession } from '../auth/middleware.js'
import { missionsForWeek } from '../rules/missions.js'

const SKILLS = new Set(['Strength', 'Focus', 'Vitality'])

export function createGameRouter({ sequelize, UserSession, User, Goal, Habit, HabitLog, PlayerState, LedgerEvent, SkillProgress, MissionInstance, MissionFeedback, ExpeditionProgress }) {
  const router = Router()
  const authenticated = requireSession({ UserSession })
  const ledger = createLedgerService({ sequelize, LedgerEvent, PlayerState, SkillProgress })

  router.use(authenticated)

  router.get('/state', async (request, response, next) => {
    try {
      const [goals, habits, recentLogs, playerState, skills, ledger] = await Promise.all([
        Goal.findAll({ where: { userId: request.userId }, order: [['createdAt', 'ASC']] }),
        Habit.findAll({ where: { userId: request.userId, isActive: true }, order: [['createdAt', 'ASC']] }),
        HabitLog.findAll({ where: { userId: request.userId }, order: [['loggedAt', 'DESC']], limit: 30 }),
        PlayerState.findByPk(request.userId),
        SkillProgress.findAll({ where: { userId: request.userId } }),
        LedgerEvent.findAll({ where: { userId: request.userId }, order: [['createdAt', 'DESC']], limit: 50 }),
      ])
      const user = await User.findByPk(request.userId)
      const today = localDateInTimeZone(new Date(), user.timeZone)
      const currentWeekStart = weekStart(today)
      let missions = await MissionInstance.findAll({ where: { userId: request.userId, weekStart: currentWeekStart }, order: [['createdAt', 'ASC']] })
      if (missions.length === 0) {
        const history = await MissionFeedback.findAll({ where: { userId: request.userId } })
        const missionTemplates = missionsForWeek({ goals, skillXp: skills, feedback: history.map((entry) => ({ missionId: entry.missionId, rating: entry.rating })) })
        missions = await sequelize.transaction(async (transaction) => Promise.all(missionTemplates.map((mission) => MissionInstance.create({
          userId: request.userId, weekStart: currentWeekStart, missionId: mission.id, title: mission.title,
          description: mission.description, skill: mission.skill, requiredLogs: mission.requiredLogs, fuelReward: mission.fuelReward,
        }, { transaction }))))
      }
      const expeditions = await ExpeditionProgress.findAll({ where: { userId: request.userId }, order: [['expeditionId', 'ASC']] })
      return response.json({ goals, habits, recentLogs, playerState, skills, ledger, missions, expeditions })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/goals', requireCsrf, async (request, response, next) => {
    try {
      const title = typeof request.body?.title === 'string' ? request.body.title.trim() : ''
      const skill = request.body?.skill
      if (!title || title.length > 100 || !SKILLS.has(skill)) {
        return response.status(400).json({ error: 'A title and valid skill are required.' })
      }
      const goal = await Goal.create({ userId: request.userId, title, skill })
      return response.status(201).json({ goal })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/habits', requireCsrf, async (request, response, next) => {
    try {
      const title = typeof request.body?.title === 'string' ? request.body.title.trim() : ''
      const kind = request.body?.kind
      if (!title || title.length > 100 || !['good', 'bad'].includes(kind)) {
        return response.status(400).json({ error: 'A title and valid habit type are required.' })
      }

      let goalId = null
      let weeklyTarget = null
      let weeklyLimit = null
      if (kind === 'good') {
        goalId = request.body?.goalId
        weeklyTarget = request.body?.weeklyTarget
        if (typeof goalId !== 'string' || !Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
          return response.status(400).json({ error: 'Good habits need a goal and a weekly target from 1 to 7.' })
        }
        const goal = await Goal.findOne({ where: { id: goalId, userId: request.userId } })
        if (!goal) return response.status(404).json({ error: 'Goal not found.' })
      } else {
        weeklyLimit = request.body?.weeklyLimit
        if (!Number.isInteger(weeklyLimit) || weeklyLimit < 0 || weeklyLimit > 7) {
          return response.status(400).json({ error: 'Bad habits need a weekly limit from 0 to 7.' })
        }
      }

      const habit = await Habit.create({
        userId: request.userId,
        title,
        kind,
        goalId,
        weeklyTarget,
        weeklyLimit,
      })
      return response.status(201).json({ habit })
    } catch (error) {
      return next(error)
    }
  })

  router.post('/habits/:habitId/logs', requireCsrf, async (request, response, next) => {
    try {
      const habit = await Habit.findOne({ where: { id: request.params.habitId, userId: request.userId, isActive: true } })
      if (!habit) return response.status(404).json({ error: 'Habit not found.' })
      if (habit.kind !== 'good') {
        return response.status(400).json({ error: 'Use the weekly review to check in on a bad habit.' })
      }
      const goal = await Goal.findOne({ where: { id: habit.goalId, userId: request.userId } })
      if (!goal) return response.status(404).json({ error: 'Goal not found.' })

      const user = await User.findByPk(request.userId)
      if (!user) return response.status(401).json({ error: 'Sign in to continue.' })
      const today = localDateInTimeZone(new Date(), user.timeZone)
      const localDate = request.body?.localDate ?? today
      if (!canLogHabitDate(localDate, today)) {
        return response.status(400).json({ error: 'Only today or yesterday can be logged.' })
      }

      const result = await sequelize.transaction(async (transaction) => {
        const goodHabitDayKey = `${habit.id}:${localDate}`
        const existing = await HabitLog.findOne({ where: { goodHabitDayKey }, transaction })
        if (existing) return { conflict: true }

        const priorLogs = await HabitLog.findAll({
          where: { habitId: habit.id, userId: request.userId, kind: 'good' },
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
          userId: request.userId,
          habitId: habit.id,
          localDate,
          loggedAt: new Date(),
          kind: 'good',
          idempotencyKey: `habit-log:${habit.id}:${localDate}`,
          goodHabitDayKey,
        }, { transaction })

        const xpAmount = xpForLog(streak)
        await ledger.append({
          userId: request.userId,
          ledger: 'xp',
          amount: xpAmount,
          rulesVersion: RULES_VERSION,
          skill: goal.skill,
          idempotencyKey: `${log.id}:xp`,
          referenceType: 'habitLog',
          referenceId: log.id,
        }, { transaction })

        const currentWeekDates = priorLogs
          .map((item) => item.localDate)
          .filter((date) => weekStart(date) === logWeek)
        const meetsTarget = hasMetWeeklyTarget([...currentWeekDates, localDate], habit.weeklyTarget)
        if (meetsTarget) {
          await ledger.append({
            userId: request.userId,
            ledger: 'fuel',
            amount: 10,
            rulesVersion: RULES_VERSION,
            idempotencyKey: `habit-week:${habit.id}:${logWeek}:fuel`,
            referenceType: 'habitWeek',
            referenceId: log.id,
          }, { transaction })
        }
        const currentMissions = MissionInstance ? await MissionInstance.findAll({ where: { userId: request.userId, weekStart: logWeek }, transaction }) : []
        const weekEnd = new Date(`${logWeek}T00:00:00.000Z`)
        weekEnd.setUTCDate(weekEnd.getUTCDate() + 6)
        const weekLogs = await HabitLog.findAll({ where: { userId: request.userId, kind: 'good', localDate: { [Op.between]: [logWeek, weekEnd.toISOString().slice(0, 10)] } }, transaction })
        const habitIds = [...new Set(weekLogs.map((item) => item.habitId))]
        const weekHabits = habitIds.length ? await Habit.findAll({ where: { id: habitIds, userId: request.userId }, transaction }) : []
        const userGoals = await Goal.findAll({ where: { userId: request.userId }, transaction })
        const goalsById = new Map(userGoals.map((item) => [item.id, item]))
        const habitSkill = new Map(weekHabits.map((item) => [item.id, goalsById.get(item.goalId)?.skill]))
        for (const mission of currentMissions) {
          if (mission.completedAt) continue
          const matchingLogs = weekLogs.filter((item) => !mission.skill || habitSkill.get(item.habitId) === mission.skill).length
          const progress = Math.min(mission.requiredLogs, matchingLogs)
          await mission.update({ progress }, { transaction })
          if (progress >= mission.requiredLogs) {
            await mission.update({ completedAt: new Date() }, { transaction })
            const missionBonus = (await ExpeditionProgress.count({ where: { userId: request.userId, rewardChoice: 'fuelPerMission' }, transaction })) * 5
            await ledger.append({
              userId: request.userId, ledger: 'fuel', amount: mission.fuelReward + missionBonus, rulesVersion: RULES_VERSION,
              idempotencyKey: `mission:${mission.id}:fuel`, referenceType: 'mission', referenceId: mission.id,
            }, { transaction })
          }
        }
        return { conflict: false, log, xpAwarded: xpAmount, targetReached: meetsTarget }
      })

      if (result.conflict) return response.status(409).json({ error: 'This habit is already logged for that date.' })
      return response.status(201).json(result)
    } catch (error) {
      return next(error)
    }
  })

  router.post('/habits/:habitId/reviews', requireCsrf, async (request, response, next) => {
    try {
      const habit = await Habit.findOne({ where: { id: request.params.habitId, userId: request.userId, isActive: true } })
      if (!habit || habit.kind !== 'bad') return response.status(404).json({ error: 'Bad habit not found.' })
      const requestedWeek = request.body?.weekStart
      const occurrenceCount = request.body?.occurrenceCount
      if (!Number.isInteger(occurrenceCount) || occurrenceCount < 0 || occurrenceCount > 7) {
        return response.status(400).json({ error: 'Enter a weekly count from 0 to 7.' })
      }
      try { if (weekStart(requestedWeek) !== requestedWeek) throw new TypeError() } catch {
        return response.status(400).json({ error: 'Choose a valid Monday-starting week.' })
      }
      const user = await User.findByPk(request.userId)
      const currentWeek = weekStart(localDateInTimeZone(new Date(), user.timeZone))
      if (requestedWeek >= currentWeek) return response.status(400).json({ error: 'A week can be reviewed after it ends.' })
      const weekEndDate = new Date(`${requestedWeek}T00:00:00.000Z`)
      weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 6)
      const reviewDate = weekEndDate.toISOString().slice(0, 10)
      const result = await sequelize.transaction(async (transaction) => {
        const idempotencyKey = `bad-review:${habit.id}:${requestedWeek}`
        const existing = await HabitLog.findOne({ where: { idempotencyKey }, transaction })
        if (existing) return { duplicate: true, log: existing }
        const log = await HabitLog.create({
          userId: request.userId, habitId: habit.id, localDate: reviewDate, loggedAt: new Date(), kind: 'badWeekReview',
          occurrenceCount, idempotencyKey,
        }, { transaction })
        const withinLimit = occurrenceCount <= habit.weeklyLimit
        if (withinLimit) await ledger.append({
          userId: request.userId, ledger: 'fuel', amount: 10, rulesVersion: RULES_VERSION,
          idempotencyKey: `${log.id}:fuel`, referenceType: 'badHabitWeek', referenceId: log.id,
        }, { transaction })
        return { duplicate: false, log, withinLimit, fuelAwarded: withinLimit ? 10 : 0 }
      })
      return response.status(result.duplicate ? 200 : 201).json(result)
    } catch (error) { return next(error) }
  })

  router.post('/logs/:logId/undo', requireCsrf, async (request, response, next) => {
    try {
      const result = await sequelize.transaction(async (transaction) => {
        const log = await HabitLog.findOne({ where: { id: request.params.logId, userId: request.userId }, transaction, lock: transaction.LOCK.UPDATE })
        if (!log || log.kind !== 'good') return { missing: true }
        if (log.isUndone) return { duplicate: true }

        const eventRefs = [{ referenceType: 'habitLog', referenceId: log.id }, { referenceType: 'habitWeek', referenceId: log.id }]
        const directEvents = await Promise.all(eventRefs.map(({ referenceType, referenceId }) => LedgerEvent.findAll({ where: { userId: request.userId, referenceType, referenceId }, transaction })))
        const eventsToReverse = directEvents.flat()
        const week = weekStart(log.localDate)
        const weekEnd = new Date(`${week}T00:00:00.000Z`)
        weekEnd.setUTCDate(weekEnd.getUTCDate() + 6)
        const otherLogs = await HabitLog.findAll({ where: { userId: request.userId, kind: 'good', isUndone: false, localDate: { [Op.between]: [week, weekEnd.toISOString().slice(0, 10)] } }, transaction })
        const remainingLogs = otherLogs.filter((item) => item.id !== log.id)
        const userHabits = await Habit.findAll({ where: { userId: request.userId }, transaction })
        const userGoals = await Goal.findAll({ where: { userId: request.userId }, transaction })
        const goalSkill = new Map(userGoals.map((item) => [item.id, item.skill]))
        const skillByHabit = new Map(userHabits.map((item) => [item.id, goalSkill.get(item.goalId)]))
        const habitById = new Map(userHabits.map((item) => [item.id, item]))
        const missions = MissionInstance ? await MissionInstance.findAll({ where: { userId: request.userId, weekStart: week }, transaction }) : []
        for (const mission of missions) {
          if (!mission.completedAt) continue
          const progress = remainingLogs.filter((entry) => !mission.skill || skillByHabit.get(entry.habitId) === mission.skill).length
          if (progress >= mission.requiredLogs) continue
          await mission.update({ progress: Math.min(progress, mission.requiredLogs), completedAt: null }, { transaction })
          const missionEvents = await LedgerEvent.findAll({ where: { userId: request.userId, referenceType: 'mission', referenceId: mission.id }, transaction })
          eventsToReverse.push(...missionEvents)
        }
        const habit = habitById.get(log.habitId)
        if (habit?.weeklyTarget) {
          const weekCount = remainingLogs.filter((entry) => entry.habitId === habit.id).length
          if (weekCount < habit.weeklyTarget) {
            const thisWeekTargetEvent = await LedgerEvent.findOne({ where: { userId: request.userId, idempotencyKey: `habit-week:${habit.id}:${week}:fuel` }, transaction })
            if (thisWeekTargetEvent) eventsToReverse.push(thisWeekTargetEvent)
          }
        }
        const uniqueEvents = [...new Map(eventsToReverse.map((event) => [event.id, event])).values()]
        for (const event of uniqueEvents) {
          await ledger.append({
            userId: request.userId, ledger: event.ledger, amount: -event.amount, skill: event.skill,
            rulesVersion: RULES_VERSION, idempotencyKey: `undo:${event.id}`, referenceType: 'undo', referenceId: log.id,
            reversesEventId: event.id,
          }, { transaction })
        }
        await log.update({ isUndone: true }, { transaction })
        return { log, reversedEvents: uniqueEvents.length }
      })
      if (result.missing) return response.status(404).json({ error: 'Good habit log not found.' })
      if (result.duplicate) return response.status(409).json({ error: 'This log has already been undone.' })
      return response.json(result)
    } catch (error) {
      if (error instanceof RangeError) return response.status(409).json({ error: 'Undo would make your fuel balance negative. Spend no more fuel before undoing this log.' })
      return next(error)
    }
  })

  router.post('/missions/:missionId/feedback', requireCsrf, async (request, response, next) => {
    try {
      const rating = request.body?.rating
      if (!['good', 'notForMe'].includes(rating)) return response.status(400).json({ error: 'Choose good or not for me.' })
      const mission = await MissionInstance.findOne({ where: { id: request.params.missionId, userId: request.userId } })
      if (!mission) return response.status(404).json({ error: 'Mission not found.' })
      const [feedback] = await MissionFeedback.findOrCreate({
        where: { userId: request.userId, missionInstanceId: mission.id },
        defaults: { userId: request.userId, missionInstanceId: mission.id, missionId: mission.missionId, rating },
      })
      if (feedback.rating !== rating) await feedback.update({ rating })
      return response.json({ feedback })
    } catch (error) { return next(error) }
  })

  router.post('/expeditions/:expeditionId/launch', requireCsrf, async (request, response, next) => {
    try {
      const expeditionId = Number(request.params.expeditionId)
      const { skill, rewardChoice } = request.body ?? {}
      if (!Number.isInteger(expeditionId) || expeditionId < 1 || expeditionId > 3 || !SKILLS.has(skill) || !['fuelPerMission', 'discount'].includes(rewardChoice)) {
        return response.status(400).json({ error: 'Choose a valid expedition, skill, and permanent reward.' })
      }
      const result = await sequelize.transaction(async (transaction) => {
        const prior = await ExpeditionProgress.findAll({ where: { userId: request.userId }, transaction })
        if (prior.some((entry) => entry.expeditionId === expeditionId)) return { conflict: true }
        if (expeditionId > 1 && !prior.some((entry) => entry.expeditionId === expeditionId - 1)) return { locked: true }
        const skillProgress = await SkillProgress.findOne({ where: { userId: request.userId, skill }, transaction })
        if (!skillProgress || levelForXp(skillProgress.xp) < expeditionId) return { skillLocked: true }
        const discounts = prior.filter((entry) => entry.rewardChoice === 'discount').length * 5
        const cost = Math.max(0, expeditionId * 10 - discounts)
        const state = await PlayerState.findByPk(request.userId, { transaction, lock: transaction.LOCK.UPDATE })
        if (state.fuelBalance < cost) return { fuelShort: true, cost }
        const expedition = await ExpeditionProgress.create({ userId: request.userId, expeditionId, skill, rewardChoice }, { transaction })
        if (cost > 0) await ledger.append({
          userId: request.userId, ledger: 'fuel', amount: -cost, rulesVersion: RULES_VERSION,
          idempotencyKey: `expedition:${expeditionId}:launch`, referenceType: 'expedition', referenceId: expedition.id,
        }, { transaction })
        return { expedition, cost }
      })
      if (result.conflict) return response.status(409).json({ error: 'That expedition is already complete.' })
      if (result.locked) return response.status(409).json({ error: 'Complete the previous expedition first.' })
      if (result.skillLocked) return response.status(403).json({ error: 'That skill has not reached the required level yet.' })
      if (result.fuelShort) return response.status(400).json({ error: `This expedition needs ${result.cost} fuel.` })
      return response.status(201).json(result)
    } catch (error) { return next(error) }
  })

  return router
}

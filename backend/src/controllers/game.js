import { controllerAction } from './action.js'

/**
 * Create HTTP controllers for authenticated game state, goals, habits, logs, and reviews.
 */
export function createGameController({ gameService }) {
  return {
    getState: controllerAction(async (request, response) => {
      const state = await gameService.getState(request.userId)
      return response.json(state)
    }),

    createGoal: controllerAction(async (request, response) => {
      const goal = await gameService.createGoal(request.userId, request.body ?? {})
      return response.status(201).json({ goal })
    }),

    createHabit: controllerAction(async (request, response) => {
      const habit = await gameService.createHabit(request.userId, request.body ?? {})
      return response.status(201).json({ habit })
    }),

    logHabit: controllerAction(async (request, response) => {
      const result = await gameService.logGoodHabit(request.userId, request.params.habitId, request.body ?? {})
      return response.status(201).json(result)
    }),

    reviewBadHabit: controllerAction(async (request, response) => {
      const result = await gameService.reviewBadHabit(request.userId, request.params.habitId, request.body ?? {})
      return response.status(result.duplicate ? 200 : 201).json(result)
    }),

    undoLog: controllerAction(async (request, response) => {
      const result = await gameService.undoGoodHabitLog(request.userId, request.params.logId)
      return response.json(result)
    }),
  }
}

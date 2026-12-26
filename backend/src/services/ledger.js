export function createLedgerService({ sequelize, LedgerEvent, PlayerState, SkillProgress }) {
  return {
    async append(eventInput, { transaction: outerTransaction } = {}) {
      if (!['xp', 'fuel'].includes(eventInput.ledger)) {
        throw new TypeError('ledger must be xp or fuel')
      }
      if (!Number.isInteger(eventInput.amount) || eventInput.amount === 0) {
        throw new TypeError('ledger amount must be a non-zero integer')
      }

      const write = async (transaction) => {
        const existing = await LedgerEvent.findOne({
          where: { idempotencyKey: eventInput.idempotencyKey },
          transaction,
        })
        if (existing) return { event: existing, duplicate: true }

        const state = await PlayerState.findByPk(eventInput.userId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        })
        if (!state) throw new Error('Player state not found')

        const balanceField = eventInput.ledger === 'xp' ? 'totalXp' : 'fuelBalance'
        const nextBalance = state[balanceField] + eventInput.amount
        if (nextBalance < 0) throw new RangeError(`${eventInput.ledger} balance cannot be negative`)

        const event = await LedgerEvent.create(eventInput, { transaction })
        await state.update({ [balanceField]: nextBalance }, { transaction })
        if (eventInput.ledger === 'xp' && eventInput.skill) {
          const skillProgress = await SkillProgress.findOne({
            where: { userId: eventInput.userId, skill: eventInput.skill },
            transaction,
            lock: transaction.LOCK.UPDATE,
          })
          if (!skillProgress) throw new Error('Skill progress not found')
          await skillProgress.update({ xp: skillProgress.xp + eventInput.amount }, { transaction })
        }
        return { event, duplicate: false }
      }
      return outerTransaction ? write(outerTransaction) : sequelize.transaction(write)
    },
  }
}

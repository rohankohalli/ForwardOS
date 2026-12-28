import { describe, expect, it } from 'vitest'
import mysql2 from 'mysql2'
import { createSequelize } from './connection.js'

describe('database connection setup', () => {
  it('statically supplies mysql2 as the Sequelize dialect driver', async () => {
    const sequelize = createSequelize({ DB_NAME: 'forwardos-test', DB_USER: 'pilot', DB_PASSWORD: 'secret', DB_HOST: 'localhost', DB_PORT: '3306' })
    expect(sequelize.options.dialectModule).toBe(mysql2)
    await sequelize.close()
  })
})

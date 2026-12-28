import { Sequelize } from 'sequelize'
import mysql2 from 'mysql2'

export function createSequelize(config = process.env) {
  const databaseUrl = config.DATABASE_URL
  if (databaseUrl) {
    return new Sequelize(databaseUrl, {
      dialect: 'mysql',
      dialectModule: mysql2,
      logging: false,
      timezone: '+00:00',
    })
  }

  return new Sequelize(
    config.DB_NAME ?? 'forwardos',
    config.DB_USER ?? 'root',
    config.DB_PASSWORD ?? '',
    {
      host: config.DB_HOST ?? '127.0.0.1',
      port: Number(config.DB_PORT ?? 3306),
      dialect: 'mysql',
      dialectModule: mysql2,
      logging: false,
      timezone: '+00:00',
    },
  )
}

export const sequelize = createSequelize()

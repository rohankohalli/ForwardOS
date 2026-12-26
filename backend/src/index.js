import { createApp } from './app.js'
import { sequelize } from './db/connection.js'
import * as models from './db/models.js'

const port = Number(process.env.PORT ?? 3000)
const secureCookies = process.env.NODE_ENV === 'production'

async function start() {
  await sequelize.authenticate()
  if (process.env.DB_SYNC === 'true') await sequelize.sync()

  const allowedOrigins = process.env.FRONTEND_ORIGIN ? [process.env.FRONTEND_ORIGIN] : []
  const app = createApp({ sequelize, models, secureCookies, allowedOrigins })
  const server = app.listen(port, () => {
    process.stdout.write(`ForwardOS API listening on port ${port}\n`)
  })

  const shutdown = () => {
    server.close(async () => {
      await sequelize.close()
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start().catch((error) => {
  process.stderr.write(`ForwardOS failed to start: ${error.message}\n`)
  process.exitCode = 1
})

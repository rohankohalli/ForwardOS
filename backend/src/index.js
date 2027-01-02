import app from './app.js'
import { sequelize } from './db/connection.js'
import { ensureSchema } from './db/schema.js'

const DEFAULT_PORT = 3000

function resolvePort(rawPort = process.env.PORT) {
  if (rawPort == null || rawPort === '') return DEFAULT_PORT
  const parsed = Number(rawPort)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new RangeError(`Invalid PORT value: ${rawPort}`)
  }
  return parsed
}

function registerShutdown(server, db) {
  let shuttingDown = false

  const shutdown = () => {
    if (shuttingDown) return
    shuttingDown = true

    server.close(async (serverError) => {
      try {
        await db.close()
        process.exit(serverError ? 1 : 0)
      } catch (dbError) {
        process.stderr.write(`ForwardOS shutdown failed: ${dbError.message}\n`)
        process.exit(1)
      }
    })
  }

  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

async function start() {
  const port = resolvePort()
  await sequelize.authenticate()
  if (process.env.DB_SYNC === 'true') await ensureSchema(sequelize)

  const server = app.listen(port, () => {
    const address = server.address()
    const listeningPort = typeof address === 'object' && address ? address.port : port
    process.stdout.write(`ForwardOS API listening on port ${listeningPort}\n`)
  })

  registerShutdown(server, sequelize)
}

start().catch((error) => {
  process.stderr.write(`ForwardOS failed to start: ${error.message}\n`)
  process.exitCode = 1
})

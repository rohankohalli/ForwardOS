import { sequelize } from './connection.js'
import '../models/index.js'
import { ensureSchema } from './schema.js'

async function run() {
  await sequelize.authenticate()
  await ensureSchema(sequelize)
  process.stdout.write('ForwardOS schema is up to date.\n')
}

run()
  .catch((error) => {
    process.stderr.write(`Schema migration failed: ${error.message}\n`)
    process.exitCode = 1
  })
  .finally(async () => {
    await sequelize.close()
  })

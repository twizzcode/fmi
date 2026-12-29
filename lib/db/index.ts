import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schema"
import { dbRequestContext } from "./request-context"

const globalForDb = globalThis as typeof globalThis & {
  postgresClient?: ReturnType<typeof postgres>
  drizzleDb?: ReturnType<typeof drizzle<typeof schema>>
}

function createDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing.")
  }

  const isBuildTime = process.env.NEXT_PHASE === 'phase-production-build'

  const request = dbRequestContext.getStore()
  const makeClient = () => postgres(process.env.DATABASE_URL!, {
    prepare: false,
    max: isBuildTime || request ? 1 : 10,
    idle_timeout: request ? undefined : 20,
    connect_timeout: 10,
  })
  const client = request ? makeClient() : (globalForDb.postgresClient ??= makeClient())

  if (request) request.close = () => client.end({ timeout: 2 })

  return drizzle(client, { schema })
}

export function getDb() {
  const request = dbRequestContext.getStore()
  if (request) return (request.db ??= createDb()) as ReturnType<typeof createDb>
  return (globalForDb.drizzleDb ??= createDb())
}

export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(_target, property, receiver) {
    return Reflect.get(getDb(), property, receiver)
  },
})

export { schema }

// Equivalent to Entity Framework DbContext setup
import 'dotenv/config'
import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import type { SqlMiddleware } from '@prisma/orm-postgres/family-runtime'
import type { Contract } from '../prisma/contract.d.js'
import contractJson from '../prisma/contract.json' with { type: 'json' }

// Replaces log: ['query']
const queryLogger: SqlMiddleware = {
  name: 'query-logger',
  familyId: 'sql',
  async beforeEncode(plan) {
    console.log(plan.sql)
  },
}

const dbSingleton = () =>
  postgres({
    contract: contractFromJson<Contract>(contractJson),
    url: process.env.DATABASE_URL!,
    middleware: process.env.NODE_ENV === 'development' ? [queryLogger] : [],
    log: console, // runtime warnings
  })

declare global {
  var dbGlobal: undefined | ReturnType<typeof dbSingleton>
}

export const db = globalThis.dbGlobal ?? dbSingleton()

if (process.env.NODE_ENV !== 'production') {
  globalThis.dbGlobal = db
}
import { AsyncLocalStorage } from "node:async_hooks"

const globalForDb = globalThis as typeof globalThis & {
  fmiDbRequestContext?: AsyncLocalStorage<{ db?: unknown; close?: () => Promise<void> }>
}

export const dbRequestContext = (globalForDb.fmiDbRequestContext ??= new AsyncLocalStorage())

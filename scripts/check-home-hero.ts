import assert from "node:assert/strict"

const connectionUrl = new URL(process.env.DATABASE_URL ?? "")
assert.equal(connectionUrl.hostname, "127.0.0.1", "Run against an empty local test DB only.")

const [{ db, schema }, { getHomeHeroImage }] = await Promise.all([
  import("../lib/db"),
  import("../lib/structure"),
])
const cabinets = schema.structureCabinets
assert.deepEqual(await db.select({ id: cabinets.id }).from(cabinets).limit(1), [])
assert.equal(await getHomeHeroImage(), null)

const first = "/images/first.webp"
const active = "/images/active.webp"
await db.insert(cabinets).values([
  { id: "hero-check-first", name: "Pertama", orderLabel: "1", heroImagePath: first, createdAt: new Date(0) },
  { id: "hero-check-active", name: "Aktif", orderLabel: "2", heroImagePath: active, isDefault: true },
])
assert.equal(await getHomeHeroImage(), active)
const { eq } = await import("drizzle-orm")
const activeCabinet = eq(cabinets.id, "hero-check-active")
await db.update(cabinets).set({ heroImagePath: "" }).where(activeCabinet)
assert.equal(await getHomeHeroImage(), null)
await db.update(cabinets).set({ isDefault: false }).where(activeCabinet)
assert.equal(await getHomeHeroImage(), first)
await db.delete(cabinets).where(activeCabinet)
await db.delete(cabinets).where(eq(cabinets.id, "hero-check-first"))
console.log("Homepage hero checks passed.")
process.exit(0)

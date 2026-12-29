import assert from "node:assert/strict"

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key"
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key"
process.env.SUPABASE_STORAGE_BUCKET = "test"

const calls: string[][] = []
const originalFetch = globalThis.fetch
const originalNow = Date.now
let now = originalNow()
Date.now = () => now
const fetchMock = async (input: RequestInfo | URL, init?: RequestInit) => {
  assert.equal(String(input), "https://example.supabase.co/storage/v1/object/sign/test")
  const { paths, expiresIn } = JSON.parse(String(init?.body)) as { paths: string[]; expiresIn: number }
  assert.equal(expiresIn, 3600)
  calls.push(paths)
  return Response.json(paths.map((path) => path === "missing.webp"
    ? { path, error: "Not found" }
    : { path, signedURL: `/object/sign/test/${path}?token=test` }))
}

globalThis.fetch = fetchMock as typeof fetch
try {
  const { createSignedStorageUrls, createSignedStorageUrl } = await import("../lib/supabase/storage")
  const signed = "https://example.supabase.co/storage/v1/object/sign/test/cover.webp?token=test"
  const result = await createSignedStorageUrls(["cover.webp", "cover.webp", "/local.png", "missing.webp"])
  assert.deepEqual(calls, [["cover.webp", "missing.webp"]])
  assert.equal(result.get("cover.webp"), signed)
  assert.equal(result.get("/local.png"), "/local.png")
  assert.equal(result.has("missing.webp"), false)
  assert.equal(await createSignedStorageUrl("cover.webp"), signed)
  assert.equal(calls.length, 1)
  await createSignedStorageUrls(["cover.webp", "missing.webp"])
  assert.deepEqual(calls.at(-1), ["missing.webp"])
  now += 5 * 60 * 1000
  await createSignedStorageUrls(["cover.webp"])
  assert.deepEqual(calls.at(-1), ["cover.webp"])
  const paths = Array.from({ length: 101 }, (_, index) => `photo-${index}.webp`)
  assert.equal((await createSignedStorageUrls(paths)).size, 101)
  assert.deepEqual(calls.slice(-2).map((batch) => batch.length), [100, 1])
  console.log("Storage batch checks passed.")
} finally {
  globalThis.fetch = originalFetch
  Date.now = originalNow
}

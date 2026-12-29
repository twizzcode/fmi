import { readFileSync, writeFileSync } from "node:fs"

const file = new URL("../.open-next/middleware/handler.mjs", import.meta.url)
const source = readFileSync(file, "utf8")
const before = "_module=await(await Promise.resolve().then(()=>__toESM(require_middleware()))).default"
const after = "_module=await require_middleware()"

// ponytail: OpenNext 1.21.2 wraps an async proxy module as a fake Promise; remove once upstream fixes the loader.
if (source.split(before).length === 2) writeFileSync(file, source.replace(before, after))
else if (!source.includes(after)) throw new Error("OpenNext proxy loader changed; verify Worker middleware before deploying.")

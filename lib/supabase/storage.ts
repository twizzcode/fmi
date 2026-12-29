import { randomUUID } from "node:crypto"
import { getCloudflareContext } from "@opennextjs/cloudflare"
import { cache } from "react"

import { supabaseStorageBucket } from "@/lib/supabase/config"
import { createSupabaseAdminClient } from "@/lib/supabase/server"

const defaultAllowedTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const

const defaultMaxFileSize = 10 * 1024 * 1024

export async function ensureStorageBucketExists() {
  const supabase = createSupabaseAdminClient()
  const { data: bucket, error } = await supabase.storage.getBucket(
    supabaseStorageBucket
  )

  if (!error && bucket) {
    return
  }

  const { error: createError } = await supabase.storage.createBucket(
    supabaseStorageBucket,
    {
      public: false,
      fileSizeLimit: `${defaultMaxFileSize}`,
      allowedMimeTypes: [...defaultAllowedTypes],
    }
  )

  if (
    createError &&
    !createError.message.toLowerCase().includes("already exists")
  ) {
    throw createError
  }
}

export async function uploadImageToStorage({
  file,
  folder,
  allowedTypes = defaultAllowedTypes,
  maxFileSize = defaultMaxFileSize,
}: {
  file: File
  folder: string
  allowedTypes?: readonly string[]
  maxFileSize?: number
}) {
  if (file.size === 0) {
    throw new Error("File tidak ditemukan.")
  }

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Format file harus PNG, JPEG, WEBP, atau GIF.")
  }

  if (file.size > maxFileSize) {
    throw new Error("Ukuran file maksimal 10MB.")
  }

  await ensureStorageBucketExists()

  const supabase = createSupabaseAdminClient()
  const optimizedBuffer = await optimizeImageForStorage(file)
  const fileName = `${randomUUID()}.webp`
  const objectPath = `${folder}/${fileName}`

  const { error } = await supabase.storage
    .from(supabaseStorageBucket)
    .upload(objectPath, optimizedBuffer, {
      cacheControl: "3600",
      contentType: "image/webp",
      upsert: false,
    })

  if (error) {
    throw error
  }

  return objectPath
}

const signedUrls = new Map<string, { url: string; reuseUntil: number }>()
const signedUrlLifetime = 3600
const signedUrlReuseMs = 5 * 60 * 1000

function getCachedSignedUrl(path: string) {
  const cached = signedUrls.get(path)
  if (cached && cached.reuseUntil > Date.now()) return cached.url
  signedUrls.delete(path)
}

function rememberSignedUrl(path: string, url: string, reuseUntil: number) {
  signedUrls.delete(path)
  signedUrls.set(path, { url, reuseUntil })
  if (signedUrls.size > 1024) {
    const oldest = signedUrls.keys().next()
    if (!oldest.done) signedUrls.delete(oldest.value)
  }
}

export async function createSignedStorageUrls(paths: string[]) {
  const urls = new Map<string, string>()
  const missing: string[] = []
  for (const path of new Set(paths)) {
    if (!path) continue
    const url = isStorageObjectPath(path) ? getCachedSignedUrl(path) : path
    if (url) urls.set(path, url)
    else missing.push(path)
  }

  if (missing.length === 0) return urls

  try {
    const storage = createSupabaseAdminClient().storage.from(supabaseStorageBucket)
    for (let i = 0; i < missing.length; i += 100) {
      const reuseUntil = Date.now() + signedUrlReuseMs
      const { data } = await storage.createSignedUrls(missing.slice(i, i + 100), signedUrlLifetime)
      for (const item of data ?? []) {
        if (!item.error && item.path && item.signedUrl) {
          urls.set(item.path, item.signedUrl)
          rememberSignedUrl(item.path, item.signedUrl, reuseUntil)
        }
      }
    }
  } catch {
    return urls
  }
  return urls
}

export const createSignedStorageUrl = cache(async (path: string, expiresIn = signedUrlLifetime) => {
  if (!isStorageObjectPath(path)) {
    return path
  }

  const useCache = expiresIn === signedUrlLifetime
  const cached = useCache ? getCachedSignedUrl(path) : undefined
  if (cached) return cached

  const reuseUntil = Date.now() + signedUrlReuseMs
  const supabase = createSupabaseAdminClient()
  const { data, error } = await supabase.storage
    .from(supabaseStorageBucket)
    .createSignedUrl(path, expiresIn)

  if (error) {
    throw error
  }

  if (useCache) rememberSignedUrl(path, data.signedUrl, reuseUntil)
  return data.signedUrl
})

export async function deleteStorageObject(path: string) {
  await deleteStorageObjects([path])
}

export async function deleteStorageObjects(paths: string[]) {
  const normalizedPaths = Array.from(
    new Set(paths.filter((path) => isStorageObjectPath(path)))
  )

  if (normalizedPaths.length === 0) {
    return
  }

  const supabase = createSupabaseAdminClient()
  const { error } = await supabase.storage
    .from(supabaseStorageBucket)
    .remove(normalizedPaths)

  if (error) {
    throw error
  }

  for (const path of normalizedPaths) signedUrls.delete(path)
}

export function isStorageObjectPath(path: string) {
  return !path.startsWith("/") && !path.startsWith("http://") && !path.startsWith("https://")
}

async function optimizeImageForStorage(file: File) {
  if (process.env.FMI_WORKER === "1") {
    const images = getCloudflareContext().env.IMAGES
    if (!images) throw new Error("Cloudflare Images belum dikonfigurasi.")
    const response = (await images.input(file.stream())
      .transform({ width: 2200, height: 2200, fit: "scale-down" })
      .output({ format: "image/webp", quality: 82, anim: file.type === "image/gif" })).response()
    if (!response.ok) throw new Error("Gagal memproses gambar.")
    return Buffer.from(await response.arrayBuffer())
  }

  const { default: sharp } = await import("sharp")
  const sourceBuffer = Buffer.from(await file.arrayBuffer())
  const image = sharp(sourceBuffer, {
    animated: file.type === "image/gif",
  })

  return image
    .rotate()
    .resize({
      width: 2200,
      height: 2200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality: 82,
      effort: 5,
    })
    .toBuffer()
}

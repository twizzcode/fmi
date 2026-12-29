const defaultStorageBucket = "fmi-media"

export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    return null
  }

  return {
    url,
    anonKey,
  }
}

export function getSupabaseServerConfig() {
  const publicConfig = getSupabasePublicConfig()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!publicConfig || !serviceRoleKey) {
    return null
  }

  return {
    ...publicConfig,
    serviceRoleKey,
  }
}

export const supabaseStorageBucket =
  process.env.SUPABASE_STORAGE_BUCKET ?? defaultStorageBucket

export function isSupabaseSignedWebp(src: string) {
  return /^https:\/\/[^/?#]+\.supabase\.co\/storage\/v1\/object\/sign\/[^?#]+\.webp\?/i.test(src)
}

export function isSupabaseStorageConfigured() {
  return Boolean(getSupabaseServerConfig())
}

import TambahBeritaPage from "@/components/admin/pages/tambah-berita-page"
import { getRequestSession } from "@/lib/auth"
import { getNewsAuthorOptions } from "@/lib/news"

export default async function TambahBeritaRoutePage() {
  const [session, authorOptions] = await Promise.all([
    getRequestSession(),
    getNewsAuthorOptions(),
  ])

  return (
    <TambahBeritaPage
      authorOptions={authorOptions}
      defaultAuthorIds={session ? [session.user.id] : []}
    />
  )
}

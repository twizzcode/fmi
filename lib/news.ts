import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm"

import { db, schema } from "@/lib/db"
import { createSignedStorageUrl } from "@/lib/supabase/storage"
import type { NewsStatus } from "@/lib/db/schema"
import { resolveUserImage } from "@/lib/user-image"

export type NewsArticleAuthor = {
  id: string | null
  name: string
  role: string | null
  imageUrl: string | null
}

export type NewsAuthorOption = {
  id: string
  name: string
  email: string
  role: string
  imageUrl: string | null
}

export type NewsArticle = {
  id: string
  slug: string
  title: string
  excerpt: string
  category: string
  author: string
  authors: NewsArticleAuthor[]
  imagePath: string
  imageUrl: string
  bodyJson: string
  status: NewsStatus
  views: number
  publishedAt: Date
  date: string
  dateISO: string
}

const newsArticleSelection = {
  article: schema.newsArticles,
  legacyAuthorName: schema.users.name,
  legacyAuthorRole: schema.users.role,
  legacyAuthorImage: schema.users.image,
  legacyAuthorUploadedImagePath: schema.users.uploadedImagePath,
} as const

type NewsArticleRow = {
  article: typeof schema.newsArticles.$inferSelect
  legacyAuthorName: string | null
  legacyAuthorRole: typeof schema.users.$inferSelect.role | null
  legacyAuthorImage: string | null
  legacyAuthorUploadedImagePath: string | null
}

export async function getNewsAuthorOptions(): Promise<NewsAuthorOption[]> {
  const users = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.users.role,
      image: schema.users.image,
      uploadedImagePath: schema.users.uploadedImagePath,
    })
    .from(schema.users)
    .orderBy(asc(schema.users.name))

  return Promise.all(
    users.map(async (user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: getAuthorRoleLabel(user.role) ?? user.role,
      imageUrl: await resolveUserImage({
        image: user.image,
        uploadedImagePath: user.uploadedImagePath,
      }),
    }))
  )
}

export async function getNewsArticles() {
  const items = await db
    .select(newsArticleSelection)
    .from(schema.newsArticles)
    .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
    .where(eq(schema.newsArticles.status, "published"))
    .orderBy(desc(schema.newsArticles.publishedAt))

  return mapDbNewsArticles(items)
}

export async function getLatestNewsArticles(limit = 3) {
  const items = await db
    .select(newsArticleSelection)
    .from(schema.newsArticles)
    .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
    .where(eq(schema.newsArticles.status, "published"))
    .orderBy(desc(schema.newsArticles.publishedAt))
    .limit(limit)

  return mapDbNewsArticles(items)
}

export async function getNewsArticleBySlug(slug: string) {
  const [item] = await db
    .select(newsArticleSelection)
    .from(schema.newsArticles)
    .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
    .where(
      and(
        eq(schema.newsArticles.slug, slug),
        eq(schema.newsArticles.status, "published")
      )
    )
    .limit(1)

  if (!item) {
    return null
  }

  const [article] = await mapDbNewsArticles([item])
  return article ?? null
}

export async function getRelatedNewsArticles(slug: string, limit = 3) {
  const items = await db
    .select(newsArticleSelection)
    .from(schema.newsArticles)
    .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
    .where(
      and(
        ne(schema.newsArticles.slug, slug),
        eq(schema.newsArticles.status, "published")
      )
    )
    .orderBy(desc(schema.newsArticles.publishedAt))
    .limit(limit)

  return mapDbNewsArticles(items)
}

export async function getNewsArticleSlugs() {
  const items = await db
    .select({ slug: schema.newsArticles.slug })
    .from(schema.newsArticles)
    .where(eq(schema.newsArticles.status, "published"))

  return items.map((item) => item.slug)
}

export async function getAdminNewsArticles(userId?: string) {
  const items = await db
    .select(newsArticleSelection)
    .from(schema.newsArticles)
    .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
    .where(userId ? eq(schema.newsArticles.userId, userId) : undefined)
    .orderBy(desc(schema.newsArticles.publishedAt))

  return mapDbNewsArticles(items)
}

export async function getPaginatedAdminNewsArticles({
  page,
  pageSize,
  userId,
  status,
}: {
  page: number
  pageSize: number
  userId?: string
  status?: NewsStatus | "all"
}): Promise<{ totalCount: number; items: NewsArticle[] }> {
  const currentPage = Math.max(1, page)
  const offset = (currentPage - 1) * pageSize
  const whereClause =
    userId && status && status !== "all"
      ? and(eq(schema.newsArticles.userId, userId), eq(schema.newsArticles.status, status))
      : userId
        ? eq(schema.newsArticles.userId, userId)
        : status && status !== "all"
          ? eq(schema.newsArticles.status, status)
          : undefined

  const [countResult, items] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.newsArticles)
      .where(whereClause),
    db
      .select(newsArticleSelection)
      .from(schema.newsArticles)
      .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
      .where(whereClause)
      .orderBy(desc(schema.newsArticles.publishedAt))
      .limit(pageSize)
      .offset(offset),
  ])

  return {
    totalCount: countResult[0]?.count ?? 0,
    items: await mapDbNewsArticles(items),
  }
}

export async function getAdminNewsArticleById(id: string, userId?: string) {
  const [item] = await db
    .select(newsArticleSelection)
    .from(schema.newsArticles)
    .leftJoin(schema.users, eq(schema.newsArticles.userId, schema.users.id))
    .where(
      userId
        ? and(eq(schema.newsArticles.id, id), eq(schema.newsArticles.userId, userId))
        : eq(schema.newsArticles.id, id)
    )
    .limit(1)

  if (!item) {
    return null
  }

  const [article] = await mapDbNewsArticles([item])
  return article ?? null
}

export function createBodyJsonFromParagraphs(paragraphs: string[]) {
  return JSON.stringify({
    root: {
      children: paragraphs.map((paragraph) => ({
        children: [
          {
            detail: 0,
            format: 0,
            mode: "normal",
            style: "",
            text: paragraph,
            type: "text",
            version: 1,
          },
        ],
        direction: "ltr",
        format: "",
        indent: 0,
        type: "paragraph",
        version: 1,
        textFormat: 0,
        textStyle: "",
      })),
      direction: "ltr",
      format: "",
      indent: 0,
      type: "root",
      version: 1,
    },
  })
}

export function formatAuthorNames(authors: NewsArticleAuthor[]) {
  return authors
    .map((author) => author.name.trim())
    .filter(Boolean)
    .join(", ")
}

async function getAuthorsByArticleIds(articleIds: string[]) {
  const authorsByArticle = new Map<string, NewsArticleAuthor[]>()

  if (articleIds.length === 0) {
    return authorsByArticle
  }

  const rows = await db
    .select({
      articleId: schema.newsArticleAuthors.articleId,
      userId: schema.users.id,
      name: schema.users.name,
      role: schema.users.role,
      image: schema.users.image,
      uploadedImagePath: schema.users.uploadedImagePath,
      sortOrder: schema.newsArticleAuthors.sortOrder,
    })
    .from(schema.newsArticleAuthors)
    .innerJoin(schema.users, eq(schema.newsArticleAuthors.userId, schema.users.id))
    .where(inArray(schema.newsArticleAuthors.articleId, articleIds))
    .orderBy(
      asc(schema.newsArticleAuthors.articleId),
      asc(schema.newsArticleAuthors.sortOrder)
    )

  const uniqueUsers = new Map<string, (typeof rows)[number]>()
  for (const row of rows) {
    if (!uniqueUsers.has(row.userId)) {
      uniqueUsers.set(row.userId, row)
    }
  }

  const imageUrls = new Map(
    await Promise.all(
      [...uniqueUsers.values()].map(async (user) => {
        const imageUrl = await resolveUserImage({
          image: user.image,
          uploadedImagePath: user.uploadedImagePath,
        })
        return [user.userId, imageUrl] as const
      })
    )
  )

  for (const row of rows) {
    const authors = authorsByArticle.get(row.articleId) ?? []
    authors.push({
      id: row.userId,
      name: row.name,
      role: getAuthorRoleLabel(row.role),
      imageUrl: imageUrls.get(row.userId) ?? null,
    })
    authorsByArticle.set(row.articleId, authors)
  }

  return authorsByArticle
}

async function mapDbNewsArticles(rows: NewsArticleRow[]): Promise<NewsArticle[]> {
  if (rows.length === 0) {
    return []
  }

  const authorsByArticle = await getAuthorsByArticleIds(
    rows.map((row) => row.article.id)
  )

  return Promise.all(
    rows.map(async (row) => {
      const { article } = row
      const linkedAuthors = authorsByArticle.get(article.id) ?? []
      const authors =
        linkedAuthors.length > 0
          ? linkedAuthors
          : [
              {
                id: article.userId,
                name: row.legacyAuthorName?.trim() || article.author,
                role: getAuthorRoleLabel(row.legacyAuthorRole),
                imageUrl: article.userId
                  ? await resolveUserImage({
                      image: row.legacyAuthorImage,
                      uploadedImagePath: row.legacyAuthorUploadedImagePath,
                    })
                  : null,
              } satisfies NewsArticleAuthor,
            ]

      let imageUrl = article.imagePath

      try {
        imageUrl = await createSignedStorageUrl(article.imagePath)
      } catch {
        imageUrl = article.imagePath
      }

      return {
        id: article.id,
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        category: article.category,
        author: formatAuthorNames(authors) || article.author,
        authors,
        imagePath: article.imagePath,
        imageUrl,
        bodyJson: article.bodyJson,
        status: article.status,
        views: article.views,
        publishedAt: article.publishedAt,
        date: formatDate(article.publishedAt),
        dateISO: article.publishedAt.toISOString().slice(0, 10),
      }
    })
  )
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

function getAuthorRoleLabel(role: typeof schema.users.$inferSelect.role | null) {
  switch (role) {
    case "staff":
      return "Staff"
    case "admin":
      return "Admin"
    case "developer":
      return "Developer"
    case "alumni":
      return "Alumni"
    case "user":
      return "User"
    default:
      return null
  }
}

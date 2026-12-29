import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"

import { auth } from "@/lib/auth"
import { db, schema } from "@/lib/db"
import { deleteStorageObject, uploadImageToStorage } from "@/lib/supabase/storage"
import { resolveUserImage } from "@/lib/user-image"

const profileImageMaxSize = 2 * 1024 * 1024
const profileImageTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const

async function getAuthenticatedUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    return null
  }

  const user = await db.query.users.findFirst({
    where: eq(schema.users.id, session.user.id),
  })

  return user ?? null
}

function revalidateProfilePages() {
  revalidatePath("/", "layout")
}

export async function PATCH(request: NextRequest) {
  try {
    const existingUser = await getAuthenticatedUser()

    if (!existingUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const rawName = formData.get("name")

    if (typeof rawName !== "string" || !rawName.trim()) {
      return NextResponse.json(
        { error: "Nama lengkap wajib diisi." },
        { status: 400 }
      )
    }

    const name = rawName.trim()

    if (name.length > 120) {
      return NextResponse.json(
        { error: "Nama lengkap maksimal 120 karakter." },
        { status: 400 }
      )
    }

    const imageEntry = formData.get("image")
    const imageFile =
      imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null

    if (imageFile) {
      if (!profileImageTypes.includes(imageFile.type as (typeof profileImageTypes)[number])) {
        return NextResponse.json(
          { error: "Format foto profil harus PNG, JPG, WEBP, atau GIF." },
          { status: 400 }
        )
      }

      if (imageFile.size > profileImageMaxSize) {
        return NextResponse.json(
          { error: "Ukuran foto profil maksimal 2MB." },
          { status: 400 }
        )
      }
    }

    let newUploadedImagePath: string | null = null

    if (imageFile) {
      newUploadedImagePath = await uploadImageToStorage({
        file: imageFile,
        folder: "profiles",
        maxFileSize: profileImageMaxSize,
      })
    }

    const uploadedImagePath = newUploadedImagePath ?? existingUser.uploadedImagePath

    try {
      await db
        .update(schema.users)
        .set({
          name,
          uploadedImagePath,
        })
        .where(eq(schema.users.id, existingUser.id))
    } catch (error) {
      if (newUploadedImagePath) {
        await deleteStorageObject(newUploadedImagePath).catch(() => undefined)
      }
      throw error
    }

    if (
      newUploadedImagePath &&
      existingUser.uploadedImagePath &&
      existingUser.uploadedImagePath !== newUploadedImagePath
    ) {
      await deleteStorageObject(existingUser.uploadedImagePath).catch(() => undefined)
    }

    revalidateProfilePages()

    const imageUrl = await resolveUserImage({
      image: existingUser.image,
      uploadedImagePath,
    })

    return NextResponse.json({ success: true, image: imageUrl })
  } catch (error) {
    console.error("Profile update error:", error)
    return NextResponse.json(
      { error: "Gagal memperbarui profil." },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  try {
    const existingUser = await getAuthenticatedUser()

    if (!existingUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await db
      .update(schema.users)
      .set({ uploadedImagePath: null })
      .where(eq(schema.users.id, existingUser.id))

    if (existingUser.uploadedImagePath) {
      await deleteStorageObject(existingUser.uploadedImagePath).catch(() => undefined)
    }

    revalidateProfilePages()

    return NextResponse.json({ success: true, image: existingUser.image })
  } catch (error) {
    console.error("Profile reset error:", error)
    return NextResponse.json(
      { error: "Gagal menghapus foto profil." },
      { status: 500 }
    )
  }
}

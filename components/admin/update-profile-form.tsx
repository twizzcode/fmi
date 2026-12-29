"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { UserIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const profileImageMaxSize = 2 * 1024 * 1024
const profileImageTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const

type User = {
  id: string
  name: string
  email: string
  image: string | null
  uploadedImagePath?: string | null
  role: string
}

export function UpdateProfileForm({ user }: { user: User }) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isResettingImage, setIsResettingImage] = useState(false)
  const [name, setName] = useState(user.name)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(user.image)

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!profileImageTypes.includes(file.type as (typeof profileImageTypes)[number])) {
      toast.error("Format foto profil harus PNG, JPG, WEBP, atau GIF.")
      e.target.value = ""
      return
    }

    if (file.size > profileImageMaxSize) {
      toast.error("Ukuran foto profil maksimal 2MB.")
      e.target.value = ""
      return
    }

    setImageFile(file)
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(URL.createObjectURL(file))
  }

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleResetPreview = () => {
    setImageFile(null)
    setPreviewUrl(user.image)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleResetUploadedImage = async () => {
    setIsResettingImage(true)

    try {
      const response = await fetch("/api/admin/profile", {
        method: "DELETE",
      })
      const data = (await response.json().catch(() => null)) as
        | { error?: string; image?: string | null }
        | null

      if (!response.ok) {
        throw new Error(data?.error || "Gagal menghapus foto upload")
      }

      setImageFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
      setPreviewUrl(data?.image ?? null)
      toast.success("Foto upload berhasil dihapus")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menghapus foto upload")
    } finally {
      setIsResettingImage(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()

    if (!trimmedName) {
      toast.error("Nama lengkap wajib diisi.")
      return
    }

    setIsLoading(true)

    try {
      const formData = new FormData()
      formData.append("name", trimmedName)
      if (imageFile) {
        formData.append("image", imageFile)
      }

      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        body: formData,
      })
      const data = (await response.json().catch(() => null)) as
        | { error?: string; image?: string | null }
        | null

      if (!response.ok) {
        throw new Error(data?.error || "Gagal mengupdate profil")
      }

      setName(trimmedName)
      setImageFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
      if (data && "image" in data) {
        setPreviewUrl(data.image ?? null)
      }
      toast.success("Profil berhasil diupdate")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengupdate profil")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-6">
        <Avatar className="h-24 w-24">
          <AvatarImage src={previewUrl || undefined} />
          <AvatarFallback>
            <UserIcon className="h-12 w-12" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <Label htmlFor="image">Foto Profil</Label>
          <Input
            ref={fileInputRef}
            id="image"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleImageChange}
            disabled={isLoading || isResettingImage}
            className="mt-2"
          />
          <p className="mt-1 text-sm text-slate-500">
            Format: JPG, PNG, WEBP, GIF (Max 2MB)
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleResetPreview}
              disabled={!imageFile || isLoading || isResettingImage}
            >
              Reset Preview
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleResetUploadedImage}
              disabled={!user.uploadedImagePath || isLoading || isResettingImage}
            >
              {isResettingImage ? "Menghapus..." : "Hapus Foto Upload"}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">Nama Lengkap</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Masukkan nama lengkap"
          maxLength={120}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={user.email}
          disabled
          className="bg-slate-50"
        />
        <p className="text-sm text-slate-500">Email tidak dapat diubah</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Input
          id="role"
          value={user.role}
          disabled
          className="bg-slate-50 capitalize"
        />
      </div>

      <Button type="submit" disabled={isLoading}>
        {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
      </Button>
    </form>
  )
}

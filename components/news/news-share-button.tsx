"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Link2, Share2 } from "lucide-react"
import {
  IconBrandFacebook,
  IconBrandLinkedin,
  IconBrandTelegram,
  IconBrandWhatsapp,
  IconBrandX,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

async function copyTextToClipboard(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }

  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.setAttribute("readonly", "")
  textarea.style.position = "fixed"
  textarea.style.top = "0"
  textarea.style.left = "0"
  textarea.style.opacity = "0"
  document.body.appendChild(textarea)
  textarea.select()

  const copied = document.execCommand("copy")
  document.body.removeChild(textarea)

  if (!copied) {
    throw new Error("Gagal menyalin tautan.")
  }
}

export function NewsShareButton({ title, url }: { title: string; url: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const resetTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)
  const shareLinks = [
    {
      name: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
      icon: <IconBrandWhatsapp className="size-6" />,
      colorClassName: "bg-[#25D366]",
    },
    {
      name: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <IconBrandFacebook className="size-6" />,
      colorClassName: "bg-[#1877F2]",
    },
    {
      name: "X",
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      icon: <IconBrandX className="size-6" />,
      colorClassName: "bg-black",
    },
    {
      name: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      icon: <IconBrandTelegram className="size-6" />,
      colorClassName: "bg-[#229ED9]",
    },
    {
      name: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: <IconBrandLinkedin className="size-6" />,
      colorClassName: "bg-[#0A66C2]",
    },
  ]

  async function handleCopyLink() {
    try {
      await copyTextToClipboard(url)
      setCopied(true)
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current)
      }
      resetTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) setCopied(false)
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-10 w-fit rounded-full border-slate-200 px-4 text-slate-700"
        >
          <Share2 className="size-4" />
          Bagikan
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl p-6 sm:!max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-slate-900">
            Bagikan Berita
          </DialogTitle>
          <DialogDescription>
            Bagikan artikel ini melalui media sosial atau salin tautannya.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-3">
          {shareLinks.map((item) => (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:-translate-y-0.5 hover:border-[#3f679c]/30 hover:shadow-sm"
            >
              <span
                className={`flex size-11 items-center justify-center rounded-full text-white ${item.colorClassName}`}
              >
                {item.icon}
              </span>
              <span className="text-xs font-medium text-slate-700">{item.name}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={handleCopyLink}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:-translate-y-0.5 hover:border-[#3f679c]/30 hover:shadow-sm"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-[#e8f0fa] text-[#3f679c]">
              {copied ? <Check className="size-6" /> : <Link2 className="size-6" />}
            </span>
            <span className="text-xs font-medium text-slate-700">
              {copied ? "Tersalin" : "Salin Link"}
            </span>
          </button>
        </div>

        {copied ? (
          <p className="text-center text-xs font-medium text-emerald-600">
            Tautan berita berhasil disalin.
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

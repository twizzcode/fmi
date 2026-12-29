"use client"

import { useMemo, useState } from "react"
import { CheckIcon, ChevronDownIcon, SearchIcon, UsersRound } from "lucide-react"

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import type { NewsAuthorOption } from "@/lib/news"
import { cn } from "@/lib/utils"

const maxVisibleAvatars = 3

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function NewsAuthorsPicker({
  authors,
  defaultSelectedIds = [],
}: {
  authors: NewsAuthorOption[]
  defaultSelectedIds?: string[]
}) {
  const initialSelectedIds = useMemo(
    () => [...new Set(defaultSelectedIds)],
    [defaultSelectedIds]
  )
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds)

  const selectedSet = new Set(selectedIds)
  const selectedAuthors = selectedIds
    .map((id) => authors.find((author) => author.id === id))
    .filter((author): author is NewsAuthorOption => Boolean(author))

  const filteredAuthors = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    if (!normalizedQuery) {
      return authors
    }

    return authors.filter((author) =>
      [author.name, author.email, author.role]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    )
  }, [authors, query])

  function toggleAuthor(authorId: string) {
    setSelectedIds((current) =>
      current.includes(authorId)
        ? current.filter((id) => id !== authorId)
        : [...current, authorId]
    )
  }

  const selectedNames = selectedAuthors.map((author) => author.name)
  const summary =
    selectedNames.length === 0
      ? "Belum ada penulis dipilih"
      : selectedNames.length <= 2
        ? selectedNames.join(", ")
        : `${selectedNames.slice(0, 2).join(", ")} +${selectedNames.length - 2}`

  const visibleAuthors = selectedAuthors.slice(0, maxVisibleAvatars)
  const remainingAuthors = selectedAuthors.length - visibleAuthors.length

  return (
    <div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-input bg-transparent px-3 py-2 text-left text-sm transition-colors outline-none hover:bg-slate-50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              selectedIds.length === 0 && "border-amber-300 bg-amber-50/40"
            )}
          >
            <span className="flex min-w-0 items-center gap-3">
              {selectedAuthors.length > 0 ? (
                <AvatarGroup>
                  {visibleAuthors.map((author) => (
                    <Avatar key={author.id} size="sm" className="ring-white">
                      <AvatarImage
                        src={author.imageUrl ?? undefined}
                        alt={author.name}
                      />
                      <AvatarFallback className="bg-[#e8f0fa] text-[10px] font-semibold text-[#3f679c]">
                        {getInitials(author.name)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                  {remainingAuthors > 0 ? (
                    <AvatarGroupCount className="text-[10px]">
                      +{remainingAuthors}
                    </AvatarGroupCount>
                  ) : null}
                </AvatarGroup>
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <UsersRound className="size-4" />
                </span>
              )}
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate font-medium",
                    selectedIds.length === 0
                      ? "text-amber-700"
                      : "text-slate-900"
                  )}
                >
                  {summary}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {selectedAuthors.length > 0
                    ? `${selectedAuthors.length} penulis dipilih`
                    : "Pilih satu atau beberapa penulis"}
                </span>
              </span>
            </span>
            <ChevronDownIcon className="size-4 shrink-0 text-slate-400" />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-[min(28rem,calc(100vw-2rem))] p-0"
        >
          <div className="border-b border-slate-100 p-3">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama, email, atau role"
                className="h-10 rounded-lg border-slate-200 pl-9"
                autoFocus
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {selectedAuthors.length} penulis dipilih dari {authors.length} akun
            </p>
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5">
            {filteredAuthors.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-slate-500">
                Akun tidak ditemukan.
              </p>
            ) : (
              filteredAuthors.map((author) => {
                const isSelected = selectedSet.has(author.id)

                return (
                  <button
                    key={author.id}
                    type="button"
                    onClick={() => toggleAuthor(author.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                      isSelected ? "bg-[#eef3fa]" : "hover:bg-slate-50"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                        isSelected
                          ? "border-[#3f679c] bg-[#3f679c] text-white"
                          : "border-slate-300 bg-white"
                      )}
                    >
                      {isSelected ? <CheckIcon className="size-3" /> : null}
                    </span>
                    <Avatar size="sm">
                      <AvatarImage
                        src={author.imageUrl ?? undefined}
                        alt={author.name}
                      />
                      <AvatarFallback className="bg-[#e8f0fa] text-[10px] font-semibold text-[#3f679c]">
                        {getInitials(author.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">
                        {author.name}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {author.email} · {author.role}
                      </span>
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      {selectedIds.map((authorId) => (
        <input key={authorId} type="hidden" name="authorIds" value={authorId} />
      ))}
    </div>
  )
}

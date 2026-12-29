import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"
import type { NewsArticleAuthor } from "@/lib/news"
import { cn } from "@/lib/utils"

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function NewsAuthorAvatars({
  authors,
  max = 3,
  size = "default",
  className,
}: {
  authors: NewsArticleAuthor[]
  max?: number
  size?: "sm" | "default" | "lg"
  className?: string
}) {
  if (authors.length === 0) {
    return null
  }

  const visibleAuthors = authors.slice(0, max)
  const remaining = authors.length - visibleAuthors.length

  return (
    <AvatarGroup className={className}>
      {visibleAuthors.map((author, index) => (
        <Avatar key={author.id ?? `${author.name}-${index}`} size={size}>
          <AvatarImage src={author.imageUrl ?? undefined} alt={author.name} />
          <AvatarFallback className="bg-[#e8f0fa] text-[10px] font-semibold text-[#3f679c] group-data-[size=lg]/avatar:text-xs">
            {getInitials(author.name)}
          </AvatarFallback>
        </Avatar>
      ))}
      {remaining > 0 ? (
        <AvatarGroupCount className="bg-[#e8f0fa] text-[10px] font-semibold text-[#3f679c] group-data-[size=lg]/avatar-group:text-xs">
          +{remaining}
        </AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  )
}

export function NewsAuthorNames({
  authors,
  className,
}: {
  authors: NewsArticleAuthor[]
  className?: string
}) {
  const names = authors.map((author) => author.name).join(", ")

  return (
    <span className={cn("block truncate", className)} title={names}>
      {names}
    </span>
  )
}

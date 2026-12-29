import { asc, desc } from "drizzle-orm"

import { db, schema } from "@/lib/db"
import { createSignedStorageUrl, createSignedStorageUrls } from "@/lib/supabase/storage"

export type StructureGender = "ikhwan" | "akhwat"

export type StructureMemberData = {
  id: string
  name: string
  nickname: string
  position: string
  program: string
  entryYear: string
  gender: StructureGender
  quote: string
  photoPath: string
  photoUrl: string
  instagram: string
  linkedin: string
  github: string
  website: string
  tiktok: string
  youtube: string
}

export type StructureSectionData = {
  department: string
  members: StructureMemberData[]
}

export type StructureCabinetData = {
  id: string
  orderLabel: string
  name: string
  theme: string
  philosophy: string
  logoPath: string
  logoUrl: string
  heroPreviewUrl: string
  isDefault: boolean
  sections: StructureSectionData[]
}

export function getStructureCabinetHref(cabinetId: string) {
  return `/struktur/${encodeURIComponent(cabinetId)}`
}

export async function getStructureCabinets({ includeHero = false } = {}) {
  const cabinets = await db
    .select()
    .from(schema.structureCabinets)
    .orderBy(asc(schema.structureCabinets.createdAt))

  if (cabinets.length === 0) {
    return []
  }

  const [members, departments] = await Promise.all([
    db
      .select()
      .from(schema.structureMembers)
      .orderBy(asc(schema.structureMembers.sortOrder), asc(schema.structureMembers.createdAt)),
    db
      .select()
      .from(schema.structureDepartments)
      .orderBy(
        asc(schema.structureDepartments.sortOrder),
        asc(schema.structureDepartments.createdAt)
      ),
  ])

  const imageUrls = await createSignedStorageUrls([
    ...cabinets.map((cabinet) => cabinet.logoPath),
    ...(includeHero ? cabinets.map((cabinet) => cabinet.heroImagePath) : []),
    ...members.map((member) => member.photoPath),
  ])

  return cabinets.map((cabinet) => {
    const cabinetMembers = members.filter((member) => member.cabinetId === cabinet.id)
    const cabinetDepartmentNames = departments
      .filter((department) => department.cabinetId === cabinet.id)
      .map((department) => department.name)
    const orphanDepartmentNames = Array.from(
      new Set(
        cabinetMembers
          .map((member) => member.department)
          .filter((department) => !cabinetDepartmentNames.includes(department))
      )
    )
    const sectionDepartments = [...cabinetDepartmentNames, ...orphanDepartmentNames]
    const sections = sectionDepartments.map((department) => ({
      department,
      members: cabinetMembers
        .filter((member) => member.department === department)
        .map((member) => ({
          id: member.id,
          name: member.name,
          nickname: member.nickname,
          position: member.position,
          program: member.program,
          entryYear: member.entryYear,
          gender: member.gender as StructureGender,
          quote: member.quote,
          photoPath: member.photoPath,
          photoUrl: imageUrls.get(member.photoPath) ?? member.photoPath,
          instagram: member.instagram,
          linkedin: member.linkedin,
          github: member.github,
          website: member.website,
          tiktok: member.tiktok,
          youtube: member.youtube,
        })),
    }))

    return {
      id: cabinet.id,
      orderLabel: cabinet.orderLabel,
      name: cabinet.name,
      theme: cabinet.theme,
      philosophy: cabinet.philosophy,
      logoPath: cabinet.logoPath,
      logoUrl: imageUrls.get(cabinet.logoPath) ?? cabinet.logoPath,
      heroPreviewUrl: includeHero ? imageUrls.get(cabinet.heroImagePath) ?? "" : "",
      isDefault: cabinet.isDefault,
      sections,
    } satisfies StructureCabinetData
  })
}

export async function getStructureCabinetIds() {
  const cabinets = await db
    .select({
      id: schema.structureCabinets.id,
      isDefault: schema.structureCabinets.isDefault,
    })
    .from(schema.structureCabinets)
    .orderBy(asc(schema.structureCabinets.createdAt))

  return cabinets
}

export async function getHomeHeroImage() {
  const [cabinet] = await db
    .select({ path: schema.structureCabinets.heroImagePath })
    .from(schema.structureCabinets)
    .orderBy(desc(schema.structureCabinets.isDefault), asc(schema.structureCabinets.createdAt))
    .limit(1)

  return cabinet?.path ? createSignedStorageUrl(cabinet.path).catch(() => null) : null
}

export async function getDefaultStructureCabinetId() {
  const cabinets = await getStructureCabinetIds()

  return cabinets.find((cabinet) => cabinet.isDefault)?.id ?? cabinets[0]?.id ?? ""
}

export async function getStructurePageData() {
  const cabinets = await getStructureCabinets()
  const defaultCabinetId =
    cabinets.find((cabinet) => cabinet.isDefault)?.id ?? cabinets[0]?.id ?? ""

  return {
    cabinets,
    defaultCabinetId,
  }
}

export async function getStructureCabinetPageData(cabinetId: string) {
  const { cabinets, defaultCabinetId } = await getStructurePageData()
  const currentCabinet =
    cabinets.find((cabinet) => cabinet.id === cabinetId) ?? null

  return {
    cabinets,
    defaultCabinetId,
    currentCabinet,
  }
}

import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import {
  appHost,
  appOrigin,
  canAccessAdmin,
  createAppUrl,
  isAdminHost,
} from "@/lib/app-config"

export async function proxy(request: NextRequest) {
  const { nextUrl } = request
  const host = request.headers.get("host")

  if (host === `www.${appHost}`) {
    const canonicalUrl = new URL(appOrigin)
    canonicalUrl.pathname = nextUrl.pathname
    canonicalUrl.search = nextUrl.search
    return NextResponse.redirect(canonicalUrl, 308)
  }

  if (!isAdminHost(host)) {
    return NextResponse.next()
  }

  if (nextUrl.pathname.startsWith("/login")) {
    const loginUrl = createAppUrl("/login")
    loginUrl.searchParams.set("redirectTo", request.url)
    return NextResponse.redirect(loginUrl)
  }

  const { auth, getSessionUserRole } = await import("@/lib/auth")
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    const loginUrl = createAppUrl("/login")
    loginUrl.searchParams.set("redirectTo", request.url)
    return NextResponse.redirect(loginUrl)
  }
  if (!canAccessAdmin(getSessionUserRole(session))) {
    return NextResponse.redirect(new URL("/", appOrigin))
  }

  const rewriteUrl = new URL(`/admin-space${nextUrl.pathname}`, request.url)
  rewriteUrl.search = nextUrl.search
  return NextResponse.rewrite(rewriteUrl)
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|.*\\..*).*)",
  ],
}

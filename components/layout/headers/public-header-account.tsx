"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"

function AccountLink({ pending = false }: { pending?: boolean }) {
  return (
    <Button asChild variant="ghost" size="icon" className="size-10 p-0">
      <Link
        href="/login"
        prefetch={false}
        aria-label={pending ? "Account" : undefined}
      >
        {pending ? (
          <Skeleton as="span" radius="full" className="size-10 shrink-0" />
        ) : (
          "Login"
        )}
      </Link>
    </Button>
  )
}

const AccountProvider = dynamic(
  () =>
    import("./public-header-auth").then(
      (module) => module.PublicAccountProvider,
    ),
  { loading: () => <AccountLink pending /> },
)

// A cookie is only a loading hint. Clerk still resolves the session and
// controls the member menu. Never use this check to authorize a request.
function mayHaveSession() {
  try {
    return /(?:^|;\s*)__(?:session|client_uat)(?:_[^=;]+)?=(?!0(?:;|$))[^;]+/.test(
      document.cookie,
    )
  } catch {
    return true
  }
}

export default function PublicHeaderAccount() {
  const [load, setLoad] = useState<boolean | null>(null)
  useEffect(() => {
    if (load) return
    const refresh = () => setLoad(mayHaveSession())
    refresh()
    window.addEventListener("focus", refresh)
    window.addEventListener("pageshow", refresh)
    document.addEventListener("visibilitychange", refresh)
    window.cookieStore?.addEventListener("change", refresh)
    return () => {
      window.removeEventListener("focus", refresh)
      window.removeEventListener("pageshow", refresh)
      document.removeEventListener("visibilitychange", refresh)
      window.cookieStore?.removeEventListener("change", refresh)
    }
  }, [load])
  return load ? <AccountProvider /> : <AccountLink pending={load === null} />
}

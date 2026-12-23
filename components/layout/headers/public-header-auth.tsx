"use client"

import { useClerk, useUser } from "@clerk/nextjs"
import { UserRound } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { AppClerkProvider } from "@/components/layout/clerk-provider"
import { UserNav } from "@/components/layout/user-nav"

export default function PublicHeaderAuth() {
  const { status } = useClerk()
  const { isLoaded, isSignedIn } = useUser()
  if (isSignedIn) return <UserNav showWorkspace />
  const signedOut = isLoaded && status !== "error"

  return (
    <Button asChild variant="ghost" size="icon" className="size-10 p-0">
      <Link
        href="/login"
        prefetch={false}
        aria-label={signedOut ? undefined : "Account"}
      >
        {signedOut ? (
          "Login"
        ) : status === "error" ? (
          <UserRound className="size-5" aria-hidden />
        ) : (
          <Skeleton as="span" radius="full" className="size-10 shrink-0" />
        )}
      </Link>
    </Button>
  )
}

export function PublicAccountProvider() {
  return (
    <AppClerkProvider>
      <PublicHeaderAuth />
    </AppClerkProvider>
  )
}

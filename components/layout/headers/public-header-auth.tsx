"use client"

import { useClerk, useUser } from "@clerk/nextjs"
import { UserRound } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { UserNav } from "@/components/layout/user-nav"

export default function PublicHeaderAuth() {
  const { status } = useClerk()
  const { isLoaded, isSignedIn } = useUser()
  if (isSignedIn) return <UserNav showWorkspace />
  const signedOut = isLoaded && status !== "error"

  return (
    <Button
      asChild
      variant="ghost"
      size="icon"
      className="size-10 rounded-[4px] border-0 p-0 text-[12px] font-medium leading-4 text-[#43474c] shadow-none hover:border-transparent hover:bg-[#F8FAFC] hover:text-black"
    >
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

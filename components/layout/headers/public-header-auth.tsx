"use client"

import { useUser } from "@clerk/nextjs"
import { UserRound } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/atoms/button"
import { UserNav } from "@/components/layout/user-nav"

export default function PublicHeaderAuth() {
  const { isLoaded, isSignedIn } = useUser()
  if (isSignedIn) return <UserNav showWorkspace />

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
        aria-label={isLoaded ? undefined : "Account"}
      >
        {isLoaded ? "Login" : <UserRound aria-hidden />}
      </Link>
    </Button>
  )
}

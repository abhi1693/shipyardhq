"use client"

import { useUser } from "@clerk/nextjs"
import { AppClerkProvider } from "@/components/layout/clerk-provider"
import { UserNav } from "@/components/layout/user-nav"
import Link from "next/link"
import { Button } from "@/components/atoms/button"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import PublicMobileMenu from "./public-mobile-menu"

export default function PublicHeaderAuth() {
  return (
    <AppClerkProvider>
      <PublicHeaderActions />
    </AppClerkProvider>
  )
}

function PublicHeaderActions() {
  const { isSignedIn } = useUser()
  return (
    <div className="flex shrink-0 items-center gap-3">
      <Button
        asChild
        className="hidden lg:inline-flex h-auto rounded-[4px] border-0 bg-black px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.05em] text-white shadow-none transition-transform hover:scale-95 hover:bg-black hover:brightness-100 hover:shadow-none active:brightness-100"
      >
        <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
          Submit product
        </Link>
      </Button>
      {isSignedIn ? (
        <UserNav />
      ) : (
        <Button
          asChild
          variant="ghost"
          className="hidden lg:inline-flex size-8 rounded-[4px] border-0 p-0 text-[12px] font-medium leading-4 text-[#43474c] shadow-none hover:border-transparent hover:bg-[#F8FAFC] hover:text-black"
          aria-label="Sign in"
        >
          <Link href="/login" prefetch={false}>
            Login
          </Link>
        </Button>
      )}
      <PublicMobileMenu showLogin={!isSignedIn} />
    </div>
  )
}

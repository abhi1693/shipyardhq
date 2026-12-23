"use client"

import Link from "next/link"
import { LEADERBOARD_PATH, MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { Menu, MessageSquare } from "lucide-react"
import { useRef } from "react"
import { openSiteChat } from "@/components/molecules/SiteChat"

import { useIsMobile } from "@/hooks/use-mobile"
import { Button } from "@/components/atoms/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/atoms/sheet"

import { BRAND_NAME } from "@/lib/brand"
import { publicHeaderLinks } from "./public-header-links"

export default function PublicMobileMenu() {
  // CSS handles visibility before hydration. Reset the sheet on a breakpoint
  // change so an open mobile portal never covers desktop navigation.
  const mobile = useIsMobile()
  const chatRequested = useRef(false)

  return (
    <Sheet key={mobile ? "mobile" : "desktop"}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 p-0"
          aria-label="Open menu"
        >
          <Menu className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        onCloseAutoFocus={() => {
          if (!chatRequested.current) return
          chatRequested.current = false
          requestAnimationFrame(openSiteChat)
        }}
        className="public-nav-drawer w-[min(88vw,360px)] gap-0 border-l border-[#dce5e3] bg-white p-0 text-[#192d33]"
      >
        <SheetHeader className="bg-[#113b38] px-5 py-5 text-[#fff8eb]">
          <SheetTitle className="text-lg font-semibold text-inherit">
            {BRAND_NAME}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Public navigation
          </SheetDescription>
        </SheetHeader>

        <nav
          aria-label="Mobile public navigation"
          className="flex flex-1 flex-col overflow-y-auto px-5 py-5"
        >
          {publicHeaderLinks.map((link) => (
            <SheetClose key={link.href} asChild>
              <Link
                href={link.href}
                prefetch={link.href === LEADERBOARD_PATH ? false : null}
                className="flex items-center justify-between border-b border-[#dce5e3] py-4 text-[15px] font-medium leading-5 text-[#192d33] transition-colors hover:text-[#205e53]"
              >
                {link.label}
              </Link>
            </SheetClose>
          ))}
          <SheetClose asChild>
            <button
              type="button"
              className="mobile-ask-shipyard"
              onClick={() => {
                chatRequested.current = true
              }}
            >
              Ask Shipyard <MessageSquare size={18} aria-hidden />
            </button>
          </SheetClose>
        </nav>

        <SheetFooter className="gap-3 border-t border-[#dce5e3] px-5 py-5">
          <SheetClose asChild>
            <Button
              asChild
              className="h-11 w-full rounded-[6px] border-0 bg-[#205e53] px-4 py-2 text-sm font-semibold text-white shadow-none hover:bg-[#205e53] hover:brightness-100"
            >
              <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                List your product
              </Link>
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

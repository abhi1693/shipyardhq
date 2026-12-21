"use client"

import Link from "next/link"
import { type SyntheticEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { LogIn, Menu, PackagePlus, Search } from "lucide-react"

import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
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
import { BROWSE_PATH, MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { BRAND_NAME } from "@/lib/brand"
import { publicHeaderLinks } from "./public-header-links"

function buildBrowseHref(query: string): string {
  const trimmed = query.trim()
  if (!trimmed) return BROWSE_PATH

  const params = new URLSearchParams({ q: trimmed })
  return `${BROWSE_PATH}?${params.toString()}`
}

export default function PublicMobileMenu({
  showLogin,
}: {
  showLogin: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    router.push(buildBrowseHref(query))
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 rounded-[10px] border border-[#E2E8F0] bg-white text-[#0b1c30] shadow-none hover:border-[#c4c6cd] hover:bg-[#F8FAFC] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-[min(88vw,360px)] gap-0 border-l border-[#E2E8F0] bg-white p-0 text-[#0b1c30]"
      >
        <SheetHeader className="border-b border-[#E2E8F0] px-5 py-4">
          <SheetTitle className="text-base font-semibold">
            {BRAND_NAME}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Public navigation
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
          <form
            role="search"
            aria-label="Search products"
            onSubmit={handleSubmit}
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#74777d]"
                aria-hidden
              />
              <Input
                name="q"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
                placeholder="Search products..."
                className="h-11 w-full rounded-[12px] border-[#c4c6cd] bg-[#eff4ff] py-2 pl-10 pr-4 text-[16px] leading-5 text-[#0b1c30] shadow-none placeholder:text-[#74777d] focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-[#0051d5]"
              />
            </div>
          </form>

          <nav aria-label="Mobile public navigation" className="flex flex-col">
            {publicHeaderLinks.map((link) => (
              <SheetClose key={link.href} asChild>
                <Link
                  href={link.href}
                  className="flex items-center justify-between border-b border-[#EEF2F7] py-4 text-[15px] font-medium leading-5 text-[#28384d] transition-colors hover:text-black"
                >
                  {link.label}
                  <span
                    className="size-2 rounded-full bg-transparent"
                    aria-hidden
                  />
                </Link>
              </SheetClose>
            ))}
          </nav>
        </div>

        <SheetFooter className="gap-3 border-t border-[#E2E8F0] px-5 py-5">
          <SheetClose asChild>
            <Button
              asChild
              className="h-11 w-full rounded-[6px] border-0 bg-black px-4 py-2 text-[13px] font-semibold leading-4 tracking-[0.04em] text-white shadow-none hover:bg-black hover:brightness-100"
            >
              <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                <PackagePlus className="size-4" aria-hidden />
                Submit product
              </Link>
            </Button>
          </SheetClose>

          {showLogin && (
            <SheetClose asChild>
              <Button
                asChild
                type="button"
                variant="outline"
                className="h-10 w-full rounded-[6px] border-[#D8E0EA] bg-white text-[#28384d] shadow-none"
              >
                <Link href="/login" prefetch={false}>
                  <LogIn className="size-4" aria-hidden />
                  Login
                </Link>
              </Button>
            </SheetClose>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

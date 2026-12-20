"use client"

import { UserNav } from "@/components/layout/user-nav"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { SidebarTrigger } from "@/components/atoms/sidebar"

import {
  MEMBER_ACCOUNT_PROFILE_PATH,
  MEMBER_PRODUCTS_PATH,
  memberProductPath,
} from "@/lib/routes"

const productTitles: Record<string, string> = {
  edit: "Edit product",
  analytics: "Analytics",
  delete: "Delete product",
}

export default function PrivateHeader({
  displayName,
  email,
}: {
  displayName: string
  email: string | null
}) {
  const pathname = usePathname()
  const nested = pathname.startsWith(MEMBER_PRODUCTS_PATH + "/")
  const [slug, action] = pathname
    .slice(MEMBER_PRODUCTS_PATH.length + 1)
    .split("/")
  const productParent = nested && slug !== "add" && Boolean(action)
  let title = "Products"
  if (pathname.startsWith("/member/purchases")) title = "My purchases"
  if (pathname === "/member/campaigns") title = "My campaigns"
  if (pathname === "/member/admin/commerce") title = "Commerce admin"
  if (pathname === "/member/blog") title = "Blog studio"
  if (pathname === "/member/admin/blog") title = "Blog review"
  if (pathname === MEMBER_ACCOUNT_PROFILE_PATH) title = "Account settings"
  if (nested)
    title =
      slug === "add"
        ? "Add product"
        : (productTitles[action] ?? "Product details")

  return (
    <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#dbe5df] bg-white px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3 text-sm text-[#526964]">
        <SidebarTrigger className="-ml-2 size-9 rounded-lg hover:bg-[#edf5f0]" />
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 border-l border-[#dbe5df] pl-4"
        >
          {nested ? (
            <>
              <Link
                className="inline-flex min-h-10 items-center hover:underline sm:hidden"
                href={
                  productParent ? memberProductPath(slug) : MEMBER_PRODUCTS_PATH
                }
                aria-label={
                  productParent ? "Back to product details" : "Back to products"
                }
              >
                <ChevronLeft size={20} aria-hidden />
              </Link>
              <Link
                className="hidden hover:underline sm:inline"
                href={MEMBER_PRODUCTS_PATH}
              >
                Products
              </Link>
              {productParent && (
                <>
                  <ChevronRight
                    size={14}
                    className="hidden sm:block"
                    aria-hidden
                  />
                  <Link
                    className="hidden hover:underline sm:inline"
                    href={memberProductPath(slug)}
                  >
                    Product details
                  </Link>
                </>
              )}
            </>
          ) : (
            <span className="hidden sm:inline">Workspace</span>
          )}
          <ChevronRight size={14} className="hidden sm:block" aria-hidden />
          <span
            aria-current="page"
            className="truncate font-semibold text-[#182e33]"
          >
            {title}
          </span>
        </nav>
      </div>
      <UserNav displayName={displayName} email={email} />
    </header>
  )
}

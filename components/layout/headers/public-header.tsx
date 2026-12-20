import Link from "next/link"

import { Button } from "@/components/atoms/button"
import { AppClerkProvider } from "@/components/layout/clerk-provider"
import { SiteSearchButton } from "@/components/molecules/SiteSearch"
import { BrandWordmark } from "@/components/molecules/BrandWordmark"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import { CartLink } from "@/components/molecules/CartLink"
import PublicHeaderAuth from "./public-header-auth"
import PublicHeaderNav from "./public-header-nav"
import PublicMobileMenu from "./public-mobile-menu"

export default function PublicHeader() {
  return (
    <header className="fixed top-0 z-50 w-full border-b border-[#E2E8F0] bg-[#f6f8fa] text-[#162e3b]">
      <div className="flex h-16 items-center justify-between px-[16px] [@media(max-width:760px)]:px-[18px]">
        <BrandWordmark compact data-slot="header-brand" />

        <PublicHeaderNav />

        <div className="site-header-actions h-full">
          <SiteSearchButton />
          <CartLink />
          <div className="public-desktop-actions">
            <Button
              asChild
              className="h-auto rounded-lg border-0 bg-[#173c4d] px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.05em] text-white shadow-none transition-transform hover:scale-95 hover:bg-[#204f63] hover:brightness-100 hover:shadow-none active:brightness-100"
            >
              <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                Submit a product
              </Link>
            </Button>
          </div>
          <AppClerkProvider>
            <PublicHeaderAuth />
          </AppClerkProvider>
          <div className="public-mobile-menu">
            <PublicMobileMenu />
          </div>
        </div>
      </div>
    </header>
  )
}

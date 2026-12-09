import { SiteSearchButton } from "@/components/molecules/SiteSearch"
import { BrandWordmark } from "@/components/molecules/BrandWordmark"
import PublicHeaderAuth from "./public-header-auth"
import PublicHeaderNav from "./public-header-nav"

export default function PublicHeader() {
  return (
    <header className="fixed top-0 z-50 w-full border-b border-[#E2E8F0] bg-[#f6f8fa] text-[#162e3b]">
      <div className="mx-auto flex h-16 max-w-[1700px] items-center justify-between px-[clamp(18px,3vw,54px)]">
        <BrandWordmark compact />

        <PublicHeaderNav />

        <div className="site-header-actions">
          <SiteSearchButton />
          <PublicHeaderAuth />
        </div>
      </div>
    </header>
  )
}

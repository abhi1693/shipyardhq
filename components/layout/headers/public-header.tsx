import "./public-header.css"
import { AppClerkProvider } from "@/components/layout/clerk-provider"
import { SiteSearchButton } from "@/components/molecules/SiteSearch"
import { BrandWordmark } from "@/components/molecules/BrandWordmark"
import { CartLink } from "@/components/molecules/CartLink"
import PublicHeaderAuth from "./public-header-auth"
import PublicHeaderNav from "./public-header-nav"
import PublicMobileMenu from "./public-mobile-menu"

export default function PublicHeader() {
  return (
    <header className="public-masthead">
      <div>
        <BrandWordmark data-slot="header-brand" aria-label="Shipyard HQ home" />
        <PublicHeaderNav />

        <div className="masthead-search">
          <SiteSearchButton />
        </div>
        <div className="site-header-actions h-full">
          <AppClerkProvider>
            <PublicHeaderAuth />
          </AppClerkProvider>
          <CartLink />
          <div className="public-mobile-menu">
            <PublicMobileMenu />
          </div>
        </div>
      </div>
    </header>
  )
}

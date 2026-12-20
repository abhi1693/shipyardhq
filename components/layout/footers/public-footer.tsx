import Link from "next/link"
import { Globe2, Rss, Users } from "lucide-react"

import { CurrentYear } from "@/components/layout/footers/current-year"
import { BRAND_NAME } from "@/lib/brand"
import {
  ABOUT_PATH,
  ANALYTICS_PATH,
  BROWSE_PATH,
  EDITORIAL_POLICY_PATH,
  GUIDES_PATH,
  LEADERBOARD_PATH,
  LEGAL_PRIVACY_PATH,
  LEGAL_TERMS_PATH,
  MEMBER_BASE_PATH,
  MEMBER_PRODUCTS_ADD_PATH,
  ADVERTISE_PATH,
  DIRECTORIES_PATH,
  TOOLS_PATH,
  USERS_PATH,
  WHY_SHIPYARD_PATH,
} from "@/lib/routes"

const footerColumns = [
  {
    title: "Product",
    links: [
      { label: "Ship a Product", href: MEMBER_PRODUCTS_ADD_PATH },
      { label: "Advertise", href: ADVERTISE_PATH },
      { label: "Product Hunt Alternative", href: WHY_SHIPYARD_PATH },
      { label: "Analytics", href: ANALYTICS_PATH },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "Browse Products", href: BROWSE_PATH },
      { label: "Founder Guides", href: GUIDES_PATH },
      { label: "Founder Blog", href: "/blog" },
      { label: "Free SEO Tools", href: TOOLS_PATH },
      { label: "Submission Directories", href: DIRECTORIES_PATH },
      { label: "Leaderboard", href: LEADERBOARD_PATH },
      { label: "Makers", href: USERS_PATH },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: LEGAL_TERMS_PATH },
      { label: "Privacy Policy", href: LEGAL_PRIVACY_PATH },
      { label: "About Shipyard", href: ABOUT_PATH },
      { label: "Editorial Standards", href: EDITORIAL_POLICY_PATH },
      { label: "Cookie Policy", href: `${LEGAL_PRIVACY_PATH}#cookies` },
      { label: "Contact", href: `${LEGAL_PRIVACY_PATH}#contact` },
    ],
  },
] as const

export default function PublicFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-16 text-[#0b1c30] sm:px-6">
      <div className="mx-auto max-w-[1200px]">
        <div
          data-footer-links
          className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-4"
        >
          <div>
            <Link href="/" className="mb-4 block text-lg font-black text-black">
              {BRAND_NAME}
            </Link>
            <p className="mb-6 text-sm leading-5 text-[#43474c]">
              A focused discovery engine for launch-ready digital products and
              independent builders.
            </p>
            <div className="flex gap-3 text-[#43474c]">
              <Link
                href="/"
                className="opacity-60 transition-opacity hover:opacity-100"
                aria-label="Shipyard website"
              >
                <Globe2 className="size-5" aria-hidden />
              </Link>
              <Link
                href={USERS_PATH}
                className="opacity-60 transition-opacity hover:opacity-100"
                aria-label="Shipyard community"
              >
                <Users className="size-5" aria-hidden />
              </Link>
              <Link
                href="/llms.txt"
                className="opacity-60 transition-opacity hover:opacity-100"
                aria-label="Shipyard feed"
              >
                <Rss className="size-5" aria-hidden />
              </Link>
            </div>
          </div>

          {footerColumns.map((column) => (
            <nav key={column.title} aria-label={`${column.title} footer links`}>
              <p className="mb-6 text-xs font-semibold uppercase tracking-wider text-black">
                {column.title}
              </p>
              <ul className="space-y-4">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      prefetch={
                        link.href.startsWith(`${MEMBER_BASE_PATH}/`)
                          ? false
                          : undefined
                      }
                      className="text-sm leading-5 text-[#43474c] transition-colors hover:text-[#0051d5]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] pt-8 md:flex-row">
          <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[#43474c]">
            © <CurrentYear /> {BRAND_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}

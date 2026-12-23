import Link from "next/link"
import "./public-footer.css"
import { BrandWordmark } from "@/components/molecules/BrandWordmark"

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
  MEMBER_PRODUCTS_ADD_PATH,
  ADVERTISE_PATH,
  DIRECTORIES_PATH,
  TOOLS_PATH,
  USERS_PATH,
  WHY_SHIPYARD_PATH,
} from "@/lib/routes"

const footerColumns = [
  {
    title: "Discover",
    links: [
      ["Browse products", BROWSE_PATH],
      ["Leaderboard", LEADERBOARD_PATH],
      ["Makers", USERS_PATH],
      ["Founder blog", "/blog"],
    ],
  },
  {
    title: "Launch",
    links: [
      ["List your product", MEMBER_PRODUCTS_ADD_PATH],
      ["Why Shipyard", WHY_SHIPYARD_PATH],
      ["Analytics", ANALYTICS_PATH],
      ["Advertise", ADVERTISE_PATH],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Founder guides", GUIDES_PATH],
      ["Free SEO tools", TOOLS_PATH],
      ["Directories", DIRECTORIES_PATH],
      ["llms.txt", "/llms.txt"],
    ],
  },
  {
    title: "Shipyard",
    links: [
      ["About us", ABOUT_PATH],
      ["Editorial standards", EDITORIAL_POLICY_PATH],
      ["Contact", LEGAL_PRIVACY_PATH + "#contact"],
    ],
  },
] as const

export default function PublicFooter() {
  return (
    <footer className="public-footer">
      <div>
        <div data-footer-links>
          <div className="footer-identity">
            <BrandWordmark aria-label="Shipyard HQ home" prefetch={false} />
            <p>
              Discover new tools each week and meet the independent makers
              behind them.
            </p>
            <svg
              viewBox="0 0 266 68"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M1 53h45m6 0h59m31 0h83m7 0h27M26 59h29m90 0h28m11 0h13M72 64h44m-51-5h69"
                opacity=".55"
              />
              <path d="M80 46h62l-10 7H88zM115 43V3l-28 38q14-3 28 2Zm5-33 19 31-19 2z" />
              <path d="M161 53a18 18 0 0136 0M179 24v5m-19 2 4 4m34-4-4 4m-42 6 5 2m49-2-5 2M50 25q6-1 9 4 2-5 8-6m-2-8q4 0 6 3 2-4 7-4" />
            </svg>
          </div>
          {footerColumns.map(({ title, links }) => (
            <nav key={title} aria-label={title + " footer links"}>
              <p>{title}</p>
              <ul>
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} prefetch={false}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-legal">
          <p>
            © <CurrentYear /> {BRAND_NAME}
          </p>
          <nav aria-label="Legal footer links">
            <Link prefetch={false} href={LEGAL_TERMS_PATH}>
              Terms of service
            </Link>
            <Link prefetch={false} href={LEGAL_PRIVACY_PATH}>
              Privacy policy
            </Link>
            <Link prefetch={false} href={LEGAL_PRIVACY_PATH + "#cookies"}>
              Cookies
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}

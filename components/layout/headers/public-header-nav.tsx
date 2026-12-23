import Link from "next/link"

import { publicHeaderLinks } from "./public-header-links"

export default function PublicHeaderNav() {
  return (
    <nav className="public-desktop-nav" aria-label="Main navigation">
      {publicHeaderLinks.map(({ href, label }) => (
        <Link key={href} href={href}>
          {label}
        </Link>
      ))}
    </nav>
  )
}

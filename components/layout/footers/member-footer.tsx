import Link from "next/link"
import { BRAND_NAME } from "@/lib/brand"
import { GUIDES_PATH, LEGAL_PRIVACY_PATH, LEGAL_TERMS_PATH } from "@/lib/routes"

export default function MemberFooter() {
  return (
    <footer className="mx-4 mt-6 flex flex-wrap items-center justify-between gap-x-6 border-t border-[#dbe5df] py-4 text-xs text-[#526964] md:mx-6">
      <span>
        © {new Date().getFullYear()} {BRAND_NAME}
      </span>
      <nav
        aria-label="Member footer"
        className="flex items-center gap-5 [&_a]:py-2 hover:[&_a]:underline"
      >
        <Link href={GUIDES_PATH}>Guides</Link>
        <Link href={LEGAL_PRIVACY_PATH}>Privacy</Link>
        <Link href={LEGAL_TERMS_PATH}>Terms</Link>
      </nav>
    </footer>
  )
}

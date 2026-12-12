import Link from "next/link"
import { LockKeyhole } from "lucide-react"
import { buildPageMetadata } from "@/lib/metadata"
import { BROWSE_PATH } from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

export const metadata = buildPageMetadata({ title: "Account Suspended" })

export default function SuspendedAccountPage() {
  return (
    <main className="access-status">
      <article>
        <LockKeyhole aria-hidden />
        <h1>Your account is suspended</h1>
        <p>
          Member features are unavailable for this account. If you think this is
          a mistake, contact support and include the email address you use to
          sign in.
        </p>
        <div className="access-status-actions">
          <a
            className="access-status-action"
            href={`mailto:${siteConfig.adminEmail}?subject=Account%20suspension`}
          >
            Contact support
          </a>
          <Link className="access-status-link" href={BROWSE_PATH}>
            Browse products
          </Link>
        </div>
      </article>
    </main>
  )
}

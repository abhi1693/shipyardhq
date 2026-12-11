import Link from "next/link"
import type { PropsWithChildren } from "react"
import { GuideCover } from "@/components/atoms/guide-cover"
import { guidePath } from "@/lib/routes"

export default function AuthViewShell({ children }: PropsWithChildren) {
  return (
    <main className="access-page">
      <div className="access-layout">
        <div className="access-form-column">{children}</div>
        <aside className="access-guide" aria-label="Launch guide">
          <Link href={guidePath("product-launch-checklist")}>
            <GuideCover
              sizes="(max-width: 760px) 78px, 330px"
              src="/guides/product-launch-checklist.webp"
            />
            <div className="access-guide-caption">
              <h2>Product launch checklist</h2>
              <p>
                Plan your listing, rehearse the first customer’s journey, and
                decide when to launch.
              </p>
              <span>Read the guide</span>
            </div>
          </Link>
        </aside>
      </div>
    </main>
  )
}

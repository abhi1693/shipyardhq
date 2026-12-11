import Link from "next/link"
import type { PropsWithChildren } from "react"
import { Image } from "@/components/atoms/image"
import { guidePath } from "@/lib/routes"

export default function AuthViewShell({ children }: PropsWithChildren) {
  return (
    <main className="access-page">
      <div className="access-layout">
        <div className="access-form-column">{children}</div>
        <aside className="access-guide" aria-label="Launch guide">
          <Link href={guidePath("product-launch-checklist")}>
            <Image
              src="/guides/product-launch-checklist.webp"
              alt=""
              width={1024}
              height={506}
              unoptimized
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

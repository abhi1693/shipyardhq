import Link from "next/link"
import { BROWSE_PATH, MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"

export function FounderLaunchCta() {
  return (
    <section className="tool-launch">
      <div>
        <h2>Ready to launch?</h2>
        <p>Publish your listing so founders can discover what you built.</p>
      </div>
      <div>
        <Link
          href={MEMBER_PRODUCTS_ADD_PATH}
          prefetch={false}
          className="tools-button"
        >
          Submit your app or tool
        </Link>
        <Link href={BROWSE_PATH} prefetch={false} className="tools-text-link">
          Browse launches
        </Link>
      </div>
    </section>
  )
}

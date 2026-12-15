"use client"

import { Button } from "@/components/atoms/button"
import Link from "next/link"
import { MEMBER_OVERVIEW_PATH } from "@/lib/routes"

export default function MemberError({ retry }: { retry: () => void }) {
  return (
    <section className="member-panel p-6">
      <h1 role="alert" className="text-xl font-semibold">
        We couldn’t load this page
      </h1>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button
          size="auto"
          type="button"
          className="member-primary"
          onClick={() => retry()}
        >
          Try again
        </Button>
        <Link className="member-link" href={MEMBER_OVERVIEW_PATH}>
          Go to overview
        </Link>
      </div>
    </section>
  )
}

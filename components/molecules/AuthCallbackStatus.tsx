"use client"

import { useClerk } from "@clerk/nextjs"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Skeleton, SkeletonLine } from "@/components/atoms/skeleton"

export function AuthCallbackStatus({
  label,
  login,
  message,
}: {
  label: string
  login?: string
  message?: string
}) {
  const { status } = useClerk()
  const [slow, setSlow] = useState(false)
  const failed = status === "error"
  const pending = !message && !failed && !slow
  useEffect(() => {
    if (!pending) return
    const timer = window.setTimeout(() => setSlow(true), 15000)
    return () => window.clearTimeout(timer)
  }, [pending])

  return (
    <div className="access-form">
      <div className="min-h-[60px] text-sm leading-5">
        <p className="access-message" role={failed ? "alert" : "status"}>
          {failed
            ? "The sign-in service couldn’t load. Return to sign in to try again."
            : (message ??
              (slow
                ? "This is taking longer than usual. You can return to sign in and try again."
                : label))}
        </p>
        {pending && <Skeleton className="mt-3 h-1 w-full" tone="brand" />}
      </div>
      {login ? (
        <Link href={login} className="access-action justify-self-start">
          Return to sign in
        </Link>
      ) : (
        <SkeletonLine className="w-28 text-sm" />
      )}
    </div>
  )
}

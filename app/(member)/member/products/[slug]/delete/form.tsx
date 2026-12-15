"use client"

import { Button } from "@/components/atoms/button"
import { useActionState } from "react"
import Link from "next/link"
import { memberProductPath } from "@/lib/routes"

export function DeleteProductForm({
  action,
  slug,
}: {
  action: () => Promise<string>
  slug: string
}) {
  const [error, submit, pending] = useActionState(action, "")
  return (
    <form
      action={submit}
      aria-busy={pending}
      className="border-t p-5 sm:px-6 xl:border-t-0"
    >
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={memberProductPath(slug)} className="member-link px-3 py-2">
          Cancel
        </Link>
        <Button
          variant="destructive"
          size="auto"
          type="submit"
          disabled={pending}
          className="min-h-10 rounded-md bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-70"
        >
          {pending ? "Deleting…" : "Delete product"}
        </Button>
      </div>
    </form>
  )
}

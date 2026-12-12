import { Skeleton } from "@/components/atoms/skeleton"

export default function MemberLoading() {
  return (
    <div role="status" aria-label="Loading workspace" className="space-y-6">
      <Skeleton className="h-8 w-56 max-w-full" />
      <Skeleton className="h-72" tone="soft" />
    </div>
  )
}

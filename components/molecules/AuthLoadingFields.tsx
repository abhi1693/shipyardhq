import { Skeleton, SkeletonLine } from "@/components/atoms/skeleton"

export function AuthFieldSkeleton() {
  return (
    <div className="access-label">
      <SkeletonLine className="w-24 max-w-full" />
      <Skeleton className="h-[42px]" tone="soft" />
    </div>
  )
}

export function AuthLoadingFields({ register }: { register: boolean }) {
  return (
    <div className="access-form">
      {register && (
        <div className="access-names">
          <AuthFieldSkeleton />
          <AuthFieldSkeleton />
        </div>
      )}
      <AuthFieldSkeleton />
      <AuthFieldSkeleton />
      {register && (
        <div className="access-consent">
          <SkeletonLine />
          <SkeletonLine className="w-1/2" />
        </div>
      )}
      <Skeleton className="h-[42px]" tone="brand" />
      {!register && <SkeletonLine className="w-28 text-sm" />}
    </div>
  )
}

export function AuthProviderSkeleton() {
  return <Skeleton className="h-[42px] w-full" tone="soft" />
}

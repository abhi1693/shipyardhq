import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import AuthViewShell from "@/components/layout/AuthViewShell"

export default function OnboardingLoading() {
  return (
    <AuthViewShell mode="onboarding" loading>
      <SkeletonRegion
        label="Loading account setup"
        className="grid gap-6 text-sm"
      >
        <div>
          <SkeletonLine className="mb-3 w-40" />
          <div className="grid gap-2.5">
            {[0, 1].map((i) => (
              <div key={i} className="onboarding-option">
                <Skeleton className="size-9 shrink-0" />
                <div className="grid flex-1 gap-0.5">
                  <SkeletonLine className="w-2/3" />
                  <SkeletonLine className="w-5/6 text-[13px] leading-5" />
                </div>
                <Skeleton className="size-4 shrink-0" radius="full" />
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <SkeletonLine className="w-44" />
          <Skeleton className="h-11" tone="soft" />
        </div>
        <Skeleton className="h-[42px]" tone="brand" />
      </SkeletonRegion>
    </AuthViewShell>
  )
}

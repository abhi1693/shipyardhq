import { SkeletonRegion } from "@/components/atoms/skeleton"
import AuthViewShell from "@/components/layout/AuthViewShell"
import {
  AuthLoadingFields,
  AuthProviderSkeleton,
} from "@/components/molecules/AuthLoadingFields"

export function AuthLoadingPanel({ mode }: { mode: "login" | "register" }) {
  const register = mode === "register"
  return (
    <AuthViewShell mode={mode} loading>
      <div
        className="access-card"
        data-registration={register ? "start" : undefined}
      >
        <SkeletonRegion
          label={register ? "Loading registration" : "Loading sign-in"}
        >
          <div className="access-providers">
            <AuthProviderSkeleton />
            <div className="access-divider">or</div>
          </div>
          <AuthLoadingFields register={register} />
        </SkeletonRegion>
      </div>
    </AuthViewShell>
  )
}

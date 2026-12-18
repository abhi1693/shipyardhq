import { Search, X } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"

export function SearchStartup({
  failed,
  retry,
  close,
}: {
  failed: boolean
  retry: () => void
  close: () => void
}) {
  return (
    <div
      data-search-startup
      className="fixed top-[15%] left-1/2 w-[90%] max-w-[600px] max-h-[70svh] overflow-y-auto max-[640px]:max-h-[80svh] -translate-x-1/2 rounded-xl border border-[#dce5e3] bg-white text-[#192d33] shadow-lg max-[640px]:top-[10%] max-[640px]:w-[95%]"
    >
      <div className="flex h-[55px] items-center gap-3 border-b px-4">
        <Search size={18} aria-hidden />
        <span className="flex-1 font-medium">Search Shipyard</span>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="rounded-md"
          onClick={close}
          aria-label="Close search"
        >
          <X />
        </Button>
      </div>
      {failed ? (
        <div className="grid justify-items-center gap-4 p-8">
          <p role="alert">Search couldn’t load.</p>
          <Button
            type="button"
            variant="outline"
            className="rounded-md"
            onClick={retry}
          >
            Try again
          </Button>
        </div>
      ) : (
        <SkeletonRegion
          label="Loading search"
          className="grid h-[195px] max-[640px]:h-[193px] content-center justify-items-center gap-3"
        >
          <Skeleton className="size-9" radius="full" />
          <SkeletonLine className="w-40 text-lg" />
          <SkeletonLine className="w-2/3 text-sm" />
        </SkeletonRegion>
      )}
    </div>
  )
}

export function SearchResultsSkeleton() {
  return (
    <div slot="pending-results" aria-hidden="true" className="grid gap-4">
      {[1, 2, 3].map((row) => (
        <div key={row}>
          <SkeletonLine className="w-2/5" />
          <SkeletonLine
            className={row % 2 ? "w-5/6 text-sm" : "w-2/3 text-sm"}
          />
        </div>
      ))}
    </div>
  )
}

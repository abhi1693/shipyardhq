import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { TableCell, TableHead, TableRow } from "@/components/atoms/table"
import { MemberHeadingSkeleton } from "@/components/templates/member/MemberLoading"
import { ProductTable } from "@/components/templates/member/products/ProductTable"

export default function ProductsLoading() {
  return (
    <SkeletonRegion label="Loading products">
      <MemberHeadingSkeleton />
      <div className="mb-4 flex flex-col gap-3 min-[1410px]:flex-row min-[1410px]:items-center min-[1410px]:justify-between">
        <div className="member-panel flex max-w-full gap-1 p-1 min-[1410px]:w-[26rem]">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              className="h-9 flex-1 max-[475px]:h-11"
              tone={i ? "soft" : "brand"}
            />
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap gap-2 min-[1410px]:max-w-xl">
          <Skeleton className="h-10 basis-full sm:flex-1" />
          <Skeleton className="h-10 w-36 max-sm:flex-1" />
          <Skeleton className="h-10 w-20 max-sm:flex-1" />
        </div>
      </div>
      <ProductTable>
        {Array.from({ length: 10 }, (_, i) => (
          <TableRow key={i}>
            <TableHead scope="row">
              <div className="flex min-w-0 items-center gap-3">
                <Skeleton className="size-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <SkeletonLine className={i % 2 ? "w-2/3" : "w-4/5"} />
                  <SkeletonLine className="w-1/2 text-xs" />
                </div>
              </div>
            </TableHead>
            <TableCell>
              <Skeleton className="h-6 w-[5.25rem]" tone="soft" />
            </TableCell>
            <TableCell className="inventory-category">
              <SkeletonLine className="w-3/4" />
            </TableCell>
            <TableCell className="inventory-plan">
              <div>
                <SkeletonLine className="w-14 max-w-full" />
              </div>
            </TableCell>
            <TableCell className="inventory-clicks">
              <div>
                <SkeletonLine className="ml-auto w-14 max-w-full" />
              </div>
            </TableCell>
            <TableCell className="inventory-updated">
              <SkeletonLine className="w-20 max-w-full" />
            </TableCell>
            <TableCell className="inventory-actions">
              <Skeleton className="ml-auto h-9 w-24" tone="soft" />
            </TableCell>
          </TableRow>
        ))}
      </ProductTable>
    </SkeletonRegion>
  )
}

import type { ReactNode } from "react"

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/atoms/table"

export function ProductTable({ children }: { children: ReactNode }) {
  return (
    <div className="member-panel inventory">
      <Table aria-label="Your products" className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="inventory-category">Category</TableHead>
            <TableHead className="inventory-plan">Plan</TableHead>
            <TableHead
              className="inventory-clicks"
              title="Website clicks since publication"
            >
              Website clicks
            </TableHead>
            <TableHead className="inventory-updated">Updated</TableHead>
            <TableHead className="inventory-actions">
              <span className="sr-only">Next step</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

import { auth } from "@clerk/nextjs/server"

import { Trash2 } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"

import { deleteProductAction } from "@/actions/products/actions"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/atoms/card"
import { Button } from "@/components/atoms/button"
import { requireManageableProduct } from "@/lib/server/productAccess"
import { MEMBER_PRODUCTS_PATH, memberProductsStatusPath } from "@/lib/routes"

export default async function DeleteMemberProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await auth.protect()

  const { slug } = await params

  if (!slug) {
    redirect(memberProductsStatusPath("invalid"))
  }

  const { product } = await requireManageableProduct(slug, {
    missingRedirect: memberProductsStatusPath("not-found"),
  })

  const productId = product.id
  const productName = product.name

  async function handleDelete() {
    "use server"

    const result = await deleteProductAction(productId)

    if (result && typeof result === "object" && "error" in result) {
      redirect(memberProductsStatusPath("error"))
    }

    redirect(memberProductsStatusPath("deleted"))
  }

  return (
    <div className="mx-auto w-full max-w-xl py-8">
      <Card className="member-panel shadow-none">
        <CardHeader>
          <span className="mb-2 grid size-11 place-items-center rounded-xl bg-red-50 text-red-700">
            <Trash2 aria-hidden className="size-5" />
          </span>
          <CardTitle className="text-left text-xl font-semibold break-words">
            Delete {productName}?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Deleting this product removes it from Shipyard immediately.</p>
          <p>This action cannot be undone.</p>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-end gap-2 border-t pt-5">
          <Button asChild variant="outline">
            <Link href={MEMBER_PRODUCTS_PATH}>Cancel</Link>
          </Button>
          <form action={handleDelete}>
            <Button type="submit" variant="destructive">
              Delete product
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  )
}

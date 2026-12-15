import { Trash2 } from "lucide-react"
import { redirect, RedirectType } from "next/navigation"
import { deleteProductAction } from "@/actions/products/actions"
import { requireManageableProduct } from "@/lib/server/productAccess"
import { memberProductsStatusPath } from "@/lib/routes"
import { BillingPortalButton } from "@/components/molecules/SubscriptionRecoveryNotice"
import { DeleteProductForm } from "./form"

export default async function DeleteMemberProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { product } = await requireManageableProduct(slug, {
    includeBilling: true,
    missingRedirect: memberProductsStatusPath("not-found"),
  })
  const productId = product.id
  async function handleDelete() {
    "use server"
    const result = await deleteProductAction(productId)
    if ("error" in result) {
      if (result.error === "Product not found")
        redirect(memberProductsStatusPath("not-found"), RedirectType.replace)
      return "We couldn’t delete this product. Please try again."
    }
    redirect(memberProductsStatusPath("deleted"), RedirectType.replace)
  }

  return (
    <section className="member-panel grid items-center xl:grid-cols-[minmax(0,1fr)_auto]">
      <div className="grid min-w-0 items-center gap-x-4 gap-y-2 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-6">
        <span className="grid size-11 place-items-center sm:row-span-2 rounded-lg bg-red-50 text-red-800">
          <Trash2 aria-hidden className="size-5" />
        </span>
        <h1 className="text-xl font-semibold wrap-anywhere">
          Delete {product.name}?
        </h1>
        <p className="text-sm leading-6 text-[#425852]">
          This permanently removes the listing, its media and its traffic
          history. You can’t undo this.
        </p>
        {product.hasSubscription && (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm sm:col-start-2">
            <p>
              Deleting this product won’t cancel recurring charges. Manage your
              subscription in Billing first.
            </p>
            <BillingPortalButton>Manage subscription</BillingPortalButton>
          </div>
        )}
      </div>
      <DeleteProductForm action={handleDelete} slug={slug} />
    </section>
  )
}

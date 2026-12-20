import { Suspense } from "react"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { PaidCart } from "@/components/molecules/ServiceCart"
import { commerceMember } from "@/lib/server/commerce/access"
import { confirmCheckout } from "@/lib/server/commerce/payments"
import prisma from "@/lib/prisma"
type Props = { params: Promise<{ id: string }> }
export default function Page(props: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-64" />}>
      <Receipt {...props} />
    </Suspense>
  )
}
async function Receipt({ params }: Props) {
  await connection()
  const user = await commerceMember()
  const { id } = await params
  const order = await prisma.commerceOrder.findUnique({
    where: { id, userId: user.id },
    select: { attempt: true },
  })
  if (!order) notFound()
  const state = await confirmCheckout(user.id, id).catch(() => "pending")
  if (!state) notFound()
  return (
    <section className="member-panel mx-auto mt-8 max-w-xl space-y-5 p-7">
      {state === "paid" && <PaidCart attempt={order.attempt} />}
      <h1 className="text-2xl font-semibold">
        {state === "paid"
          ? "Your purchases are ready"
          : state === "held"
            ? "Order under review"
            : state === "reversed"
              ? "Payment reversed"
              : "Confirming payment"}
      </h1>
      <p>
        {state === "paid"
          ? "Choose a product now or redeem your purchases later."
          : state === "pending"
            ? "We’re waiting for payment confirmation. Check your purchases before making another payment."
            : "This payment can’t be redeemed. Contact support with your order number."}
      </p>
      <p className="text-xs text-slate-600">Order {id}</p>
      <Button className="member-primary" asChild>
        <Link href="/member/purchases">My purchases</Link>
      </Button>
      {state === "pending" && (
        <Button variant="outline" asChild>
          <a href={"/member/purchases/return/" + id}>Check again</a>
        </Button>
      )}
    </section>
  )
}

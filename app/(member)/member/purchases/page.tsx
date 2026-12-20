import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { ArrowRight, ShoppingBag, ShoppingCart } from "lucide-react"
import prisma from "@/lib/prisma"
import { Button } from "@/components/atoms/button"
import { Skeleton } from "@/components/atoms/skeleton"
import { Disclosure } from "@/components/atoms/disclosure"
import { inventory, mode } from "@/lib/server/commerce/ledger"
import { commerceMember } from "@/lib/server/commerce/access"
import { isSku, skus, titles, usd, unitLabel } from "@/lib/commerce/catalog"
import { formatLaunchDay } from "@/lib/products/launch"
import { memberProductSubmissionsPath } from "@/lib/routes"
export const metadata = {
  title: "My purchases",
  robots: { index: false, follow: false },
}

export default function Purchases() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Account />
    </Suspense>
  )
}

async function Account() {
  await connection()
  const member = await commerceMember()
  const pendingSince = new Date()
  pendingSince.setUTCDate(pendingSince.getUTCDate() - 1)
  const [{ available, nextDays }, orders, products] = await Promise.all([
    inventory(member.id),
    prisma.commerceOrder.findMany({
      where: {
        userId: member.id,
        providerMode: mode(),
        OR: [
          { state: { not: "pending" } },
          { sessionId: { not: null }, createdAt: { gt: pendingSince } },
        ],
      },
      include: {
        lines: {
          include: {
            uses: {
              select: {
                productId: true,
                returnedAt: true,
                createdAt: true,
                reason: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.product.findMany({
      where: { userId: member.id },
      select: { id: true, name: true, slug: true, status: true },
      orderBy: { name: "asc" },
    }),
  ])
  const live = products.filter((p) => p.status === "published")
  const owned = skus.filter((sku) => available[sku])
  return (
    <div className="space-y-6">
      <header className="member-heading">
        <div>
          <h1>My purchases</h1>
          <p>
            Use a purchase on any published product you own. Unused units don’t
            expire.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link className="member-link" href="/advertise?cart=open">
            View cart
          </Link>
          <Button className="member-primary" asChild>
            <Link href="/advertise">
              <ShoppingCart aria-hidden />
              Browse services
            </Link>
          </Button>
        </div>
      </header>
      <section className="member-panel">
        <div className="member-panel-heading">
          <h2>Available to use</h2>
          <Link href="/member/campaigns" className="member-link">
            My campaigns
          </Link>
        </div>
        {!owned.length ? (
          <div className="border-t px-5 py-10 text-center">
            <ShoppingBag className="mx-auto mb-3 text-teal-800" aria-hidden />
            <h3 className="font-semibold">
              {orders.length
                ? "No unused services"
                : "Your purchases will appear here"}
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#526964]">
              Choose a promotion, founder article or directory submission
              service when you need it. You can launch your product for free.
            </p>
            <Button className="mt-5" asChild variant="outline">
              <Link href="/member/products/add">
                Launch a product <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        ) : (
          owned.map((sku) => (
            <div key={sku} className="member-listing flex-wrap">
              <div>
                <h3 className="font-semibold">{titles[sku]}</h3>
                <p className="mt-1 text-sm text-[#526964]">
                  {available[sku]} available
                  {nextDays[sku]
                    ? " · Next run " + nextDays[sku] + " days"
                    : sku === "directories"
                      ? " · One unit per destination"
                      : ""}
                </p>
              </div>
              {!live.length ? (
                <Link href="/member/products/add" className="member-link">
                  Launch a product first
                </Link>
              ) : sku === "directories" ? (
                <Disclosure className="text-sm" summary="Choose a product">
                  {live.map((p) => (
                    <Link
                      className="member-link block py-2"
                      key={p.id}
                      href={memberProductSubmissionsPath(p.slug)}
                    >
                      {p.name}
                    </Link>
                  ))}
                </Disclosure>
              ) : (
                <Button asChild variant="outline">
                  <Link
                    href={
                      sku === "article"
                        ? "/member/blog"
                        : "/member/campaigns?service=" + sku
                    }
                  >
                    {sku === "article" ? "Write article" : "Schedule"}{" "}
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              )}
            </div>
          ))
        )}
      </section>
      {!!orders.length && (
        <section className="member-panel">
          <header className="member-panel-heading">
            <h2>Order history</h2>
            <span className="text-xs text-[#526964]">
              USD before applicable taxes
            </span>
          </header>
          {orders.map((order) => (
            <Disclosure
              className="border-t p-5 text-sm"
              key={order.id}
              summary={
                <span className="flex flex-1 flex-wrap items-center justify-between gap-2">
                  <span>
                    {formatLaunchDay(order.createdAt)} ·{" "}
                    <span className="capitalize">{order.state}</span>
                  </span>
                  <strong>{usd(order.totalCents)}</strong>
                </span>
              }
            >
              <div className="mt-4 space-y-3 text-[#526964]">
                <p className="text-xs break-all">Order {order.id}</p>
                {order.state === "pending" && (
                  <Link
                    href={"/member/purchases/return/" + order.id}
                    className="member-link"
                  >
                    Check payment status
                  </Link>
                )}
                {order.state === "held" && (
                  <p>
                    Redemptions are paused while we check the refund. Contact
                    support with your order number.
                  </p>
                )}
                {order.lines.map((l) => (
                  <div key={l.id}>
                    <p className="font-medium text-[#182e33]">
                      {l.quantity} ×{" "}
                      {isSku(l.sku)
                        ? titles[l.sku] +
                          " · " +
                          unitLabel({ ...l, sku: l.sku })
                        : l.sku}{" "}
                      · {usd(l.priceCents * l.quantity)}
                    </p>
                    {l.uses.map((u, i) => (
                      <p key={i} className="mt-1">
                        {formatLaunchDay(u.createdAt)} ·{" "}
                        {products.find((p) => p.id === u.productId)?.name ??
                          "Former product"}{" "}
                        · {u.returnedAt ? u.reason || "Returned" : "Redeemed"}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </Disclosure>
          ))}
        </section>
      )}
    </div>
  )
}

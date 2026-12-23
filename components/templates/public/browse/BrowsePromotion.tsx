import { connection } from "next/server"
import { Placement } from "@/components/molecules/Placement"
import { catalog, hasPlacementStock } from "@/lib/server/commerce/ledger"
import prisma from "@/lib/prisma"

export async function BrowsePromotion({ exclude }: { exclude?: string }) {
  await connection()
  const offers = await catalog().catch(() => [])
  const offer = offers.find(
    (item) => item.sku === "promoted" && item.enabled && item.capacity > 0,
  )
  const available =
    offer &&
    (await hasPlacementStock(prisma, offer, 1, new Date()).catch(() => false))
  return (
    <Placement
      sku="promoted"
      exclude={exclude}
      samplePrice={offer && available ? { offer, available } : undefined}
    />
  )
}

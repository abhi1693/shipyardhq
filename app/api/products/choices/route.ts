import { auth } from "@clerk/nextjs/server"
import { z } from "zod"
import { MAX_LISTING_CHOICES } from "@/lib/productWizard/constants"
import { listingChoices } from "@/lib/server/catalog"

const query = z.object({
  kind: z.enum(["categoryIds", "alternativeIds"]),
  ids: z.array(z.string().min(1).max(128)).max(MAX_LISTING_CHOICES),
  q: z.string().trim().max(100),
  cursor: z.string().max(128),
})

export async function GET(request: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const params = new URL(request.url).searchParams
  const parsed = query.safeParse({
    kind: params.get("kind"),
    ids: params.getAll("id"),
    q: params.get("q") ?? "",
    cursor: params.get("cursor") ?? "",
  })
  if (!parsed.success)
    return Response.json({ error: "Invalid search" }, { status: 400 })
  return Response.json(await listingChoices(parsed.data), {
    headers: { "Cache-Control": "private, no-store" },
  })
}

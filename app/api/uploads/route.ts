import { auth } from "@clerk/nextjs/server"
import { deleteBlob, isManagedBlobUrl } from "@/lib/blob"
import { imageError, IMAGE_SIZE_LIMIT } from "@/lib/productWizard/images"
import { prepareListingImage, storeListingImage } from "@/lib/server/image"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"

export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return new Response("Unauthorized", { status: 401 })

    const user = await getActiveUserByClerkId(userId)
    if (!user) return new Response("Account inactive", { status: 403 })

    const form = await req.formData().catch(() => null)
    if (!form) return new Response("Choose an image.", { status: 400 })
    const file = form.get("file")
    if (!(file instanceof File) || form.getAll("file").length !== 1)
      return new Response("Choose one image.", { status: 400 })
    const invalid = imageError(file)
    if (invalid)
      return new Response(invalid, {
        status: file.size > IMAGE_SIZE_LIMIT ? 413 : 415,
      })
    const folder = form.get("folder") ?? "assets"
    const productId = form.get("productId")
    const validSegment = (part: FormDataEntryValue) =>
      typeof part === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(part)
    if (
      form.getAll("folder").length > 1 ||
      form.getAll("productId").length > 1 ||
      !validSegment(folder) ||
      (productId !== null && !validSegment(productId))
    )
      return new Response("Invalid image destination.", { status: 400 })
    const prefix = productId
      ? `${userId}/products/${productId}/${folder}`
      : `${userId}/${folder}`
    const processed = await prepareListingImage(file)
    if (!processed) return new Response("Invalid image.", { status: 415 })
    const uploaded = await storeListingImage(prefix, processed)
    return Response.json({ url: uploaded.url })
  } catch (err) {
    console.error("Generic upload error:", err)
    return new Response("Upload failed", { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return new Response("Unauthorized", { status: 401 })

    const user = await getActiveUserByClerkId(userId)
    if (!user) return new Response("Account inactive", { status: 403 })

    // Support url via JSON body or query param
    let url: string | undefined
    const contentType = req.headers.get("content-type") || ""
    if (contentType.includes("application/json")) {
      const body = await req.json().catch(() => ({}))
      url = typeof body?.url === "string" ? body.url : undefined
    }
    if (!url) {
      const u = new URL(req.url)
      url = u.searchParams.get("url") ?? undefined
    }
    if (!url) return new Response("Missing url", { status: 400 })

    // Only allow deleting blobs under the current user's prefix on managed R2.
    try {
      const u = new URL(url)
      const pathname = u.pathname
      const userScoped = pathname.startsWith(`/${userId}/`)
      if (!isManagedBlobUrl(url)) {
        return new Response("Forbidden", { status: 403 })
      }
      if (!userScoped) {
        return new Response("Forbidden", { status: 403 })
      }
    } catch {
      return new Response("Invalid url", { status: 400 })
    }

    try {
      await deleteBlob(url)
    } catch (e) {
      // Best-effort; return 204 even if delete fails to avoid blocking UX
      console.warn("Blob delete failed (continuing):", e)
    }
    return new Response(null, { status: 204 })
  } catch (err) {
    console.error("Generic delete upload error:", err)
    return new Response("Delete failed", { status: 500 })
  }
}

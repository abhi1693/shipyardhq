import type { NextRequest } from "next/server"

import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"
import { deleteBlob } from "@/lib/blob"
import {
  imageError,
  IMAGE_SIZE_LIMIT,
  MAX_SCREENSHOTS,
} from "@/lib/productWizard/images"
import { prepareListingImage, storeListingImage } from "@/lib/server/image"
import { getActiveUserByClerkId } from "@/lib/server/userStatus"

type RouteContext = {
  params: Promise<{ slug: string }>
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const { slug } = await params
    const { userId } = await auth()
    if (!userId) return new Response("Unauthorized", { status: 401 })

    const user = await getActiveUserByClerkId(userId)
    if (!user) return new Response("Account inactive", { status: 403 })

    const product = await prisma.product.findUnique({
      where: { slug, userId: user.id },
      select: {
        id: true,
        updatedAt: true,
        _count: { select: { ProductMedia: true } },
      },
    })
    if (!product) return new Response("Not Found", { status: 404 })
    const form = await req.formData().catch(() => null)
    if (!form) return new Response("Choose an image.", { status: 400 })
    const alt = form.get("altText") ?? ""
    if (
      typeof alt !== "string" ||
      alt.length > 512 ||
      form.getAll("altText").length > 1
    )
      return Response.json(
        { error: "Use up to 512 characters for the image description." },
        { status: 400 },
      )
    const files = [...form.getAll("file"), ...form.getAll("files")]
    if (!files.length || !files.every((file) => file instanceof File))
      return Response.json(
        { error: "Choose at least one image." },
        { status: 400 },
      )
    const remaining = Math.max(0, MAX_SCREENSHOTS - product._count.ProductMedia)
    if (files.length > remaining) {
      return Response.json(
        {
          error: `Too many files. You can upload ${remaining} more.`,
          remaining,
        },
        { status: 400 },
      )
    }

    for (const file of files) {
      const error = imageError(file)
      if (error)
        return Response.json(
          { error },
          { status: file.size > IMAGE_SIZE_LIMIT ? 413 : 415 },
        )
    }
    const images = await Promise.all(files.map(prepareListingImage))
    if (!images.every((image) => image !== null))
      return Response.json({ error: "Invalid image." }, { status: 415 })
    const prefix = `${userId}/products/${product.id}/media`
    const results = await Promise.allSettled(
      images.map((image) => storeListingImage(prefix, image)),
    )
    const uploads = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value.url] : [],
    )
    const cleanup = () =>
      Promise.allSettled(uploads.map((url) => deleteBlob(url)))
    if (uploads.length !== images.length) {
      await cleanup()
      return new Response("Upload failed", { status: 500 })
    }

    // Concurrent gallery edits must not both take the same remaining slots.
    const media = await prisma.$transaction(async (tx) => {
      const { count } = await tx.product.updateMany({
        where: {
          id: product.id,
          userId: user.id,
          updatedAt: product.updatedAt,
        },
        data: { updatedAt: new Date() },
      })
      if (!count) return null
      return tx.productMedia.createManyAndReturn({
        data: uploads.map((imageUrl) => ({
          productId: product.id,
          imageUrl,
          altText: alt.trim() || null,
        })),
      })
    })
    if (!media) {
      await cleanup()
      return Response.json(
        { error: "The gallery changed. Refresh and try again." },
        { status: 409 },
      )
    }
    return Response.json({ media })
  } catch (err) {
    console.error("Upload error:", err)
    return new Response("Upload failed", { status: 500 })
  }
}

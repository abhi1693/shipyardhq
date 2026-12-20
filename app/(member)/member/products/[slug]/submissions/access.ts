import "server-only"
import { auth } from "@clerk/nextjs/server"
import { io } from "next/cache"
import { notFound } from "next/navigation"
import prisma from "@/lib/prisma"
import {
  SubmissionError,
  type Db,
  type Owner,
} from "@/lib/submissions/campaigns"

export type ProductParams = { params: Promise<{ slug: string }> }

export async function readSubmissions<T>(
  params: ProductParams["params"],
  load: (db: Db, owner: Owner) => Promise<T>,
) {
  // Prisma generates a transaction UUID synchronously, even during a prefetch.
  await io()
  const [{ slug }, { userId }] = await Promise.all([params, auth.protect()])
  try {
    return await prisma.$transaction(
      (db) => load(db, { slug, clerkId: userId }),
      { isolationLevel: "RepeatableRead" },
    )
  } catch (error) {
    if (error instanceof SubmissionError) notFound()
    throw error
  }
}

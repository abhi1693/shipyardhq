import prisma from "@/lib/prisma"
import type { Prisma } from "@/lib/vendor/prisma/client"

// The pg adapter serializes DateTime parameters in UTC and normalizes the
// returned offset to +00:00. Align the server wall clock for this transaction
// only, including the optimistic updatedAt check on editorial changes.
export async function directoryQuery<T>(
  query: Prisma.PrismaPromise<T>,
): Promise<T> {
  const [, result] = await prisma.$transaction([
    prisma.$executeRaw`SET LOCAL TIME ZONE 'UTC'`,
    query,
  ])
  return result
}

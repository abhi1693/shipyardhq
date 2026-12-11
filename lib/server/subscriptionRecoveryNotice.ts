import prisma from "@/lib/prisma"

export async function getSubscriptionRecoveryNotice(productId: string) {
  const grant = await prisma.productPlanGrant.findFirst({
    where: {
      productId,
      source: "dodo_subscription",
      OR: [
        {
          status: "revoked",
          metadata: { path: ["providerStatus"], equals: "on_hold" },
        },
        {
          status: { in: ["active", "expired"] },
          metadata: { path: ["providerStatus"], equals: "past_due" },
        },
        {
          status: "active",
          metadata: { path: ["paymentMethodInactive"], equals: true },
        },
      ],
    },
    select: { metadata: true },
    orderBy: { updatedAt: "desc" },
  })
  const metadata = grant?.metadata
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata))
    return null
  if (metadata.providerStatus === "on_hold") {
    return "Your subscription is on hold. Open the billing portal to resolve the payment issue."
  }
  if (metadata.providerStatus !== "past_due") {
    return "Your subscription payment method is inactive. Update it before your next renewal."
  }
  const deadline =
    typeof metadata.graceEndsAt === "string"
      ? new Date(metadata.graceEndsAt)
      : null
  if (deadline && deadline.getTime() > Date.now()) {
    const end = deadline.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
      timeZoneName: "short",
    })
    return `Your renewal payment failed. Update your payment method by ${end} to keep your current placement.`
  }
  return "Your subscription renewal is past due. Open the billing portal to update your payment method."
}

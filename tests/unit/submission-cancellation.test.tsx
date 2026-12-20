import { renderToStaticMarkup } from "react-dom/server"
import { within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import SubmissionDashboard from "@/components/templates/member/submissions/SubmissionDashboard"
import {
  cancelPendingCampaign,
  dashboard,
  type Db,
} from "@/lib/submissions/campaigns"
import type { SubmissionCampaignState } from "@/lib/vendor/prisma/client"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/prisma", () => ({ default: {} }))
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))

const owner = { slug: "notebook", clerkId: "maker" }
const now = new Date("2026-12-18T01:00:00Z")
const input = { campaignId: "one", version: now.toISOString() }

function setup(state: SubmissionCampaignState, untouched: number) {
  const data = {
    id: input.campaignId,
    state,
    createdAt: now,
    updatedAt: now,
    mode: "manual",
    snapshot: { name: "Notebook" },
    _count: { targets: untouched },
    targets: ["alpha", "beta"].map((id) => ({
      id,
      revision: 0,
      terms: {
        slug: id,
        name: id,
        domain: id + ".example",
        method: "form",
        rating: 50,
      },
    })),
  }
  const update = vi.fn()
  const updateMany = vi.fn().mockResolvedValue({ count: 2 })
  const createMany = vi.fn()
  const db = {
    commerceLine: { findMany: async () => [] },
    product: {
      findUnique: async () => ({
        id: "product",
        userId: "owner",
        slug: owner.slug,
        name: "Notebook",
        category: { name: "Notes" },
        ProductMedia: [],
      }),
    },
    submissionCampaign: {
      findMany: async () => [data],
      findUnique: async () => data,
      findFirst: async () => data,
      update,
    },
    submissionTarget: { updateMany },
    submissionEvent: { createMany },
  } as unknown as Db
  return { db, update, updateMany, createMany }
}

async function renderDashboard(db: Db) {
  const data = await dashboard(db, owner)
  const root = document.createElement("div")
  root.innerHTML = renderToStaticMarkup(
    <SubmissionDashboard
      {...data}
      approvalAction={vi.fn()}
      campaignAction={vi.fn()}
      inboxAction={vi.fn()}
    />,
  )
  return within(root)
}

it("allows cancellation while every selected directory is untouched", async () => {
  const { db, updateMany, createMany } = setup("pending", 2)
  const view = await renderDashboard(db)
  expect(view.getByRole("button", { name: "Cancel campaign" })).toBeEnabled()
  await cancelPendingCampaign(db, owner, input)
  expect(updateMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        campaignId: "one",
        execution: "pending",
        outcome: "pending",
        revision: 0,
        attempts: { none: {} },
      }),
    }),
  )
  expect(createMany).toHaveBeenCalledOnce()
})

it.each([
  ["pending", 1],
  ["running", 2],
  ["paused", 2],
  ["completed", 0],
] as const)(
  "hides cancellation and denies a stale request for %s with %i untouched directories",
  async (state, count) => {
    const { db, update, updateMany, createMany } = setup(state, count)
    const view = await renderDashboard(db)
    expect(view.queryByRole("button", { name: "Cancel campaign" })).toBeNull()
    if (state === "pending")
      expect(view.getByRole("status")).toHaveTextContent("In progress")
    await expect(cancelPendingCampaign(db, owner, input)).rejects.toThrow(
      /no longer be cancelled/,
    )
    expect(update).not.toHaveBeenCalled()
    expect(updateMany).not.toHaveBeenCalled()
    expect(createMany).not.toHaveBeenCalled()
  },
)

it("aborts the transaction without cancellation events if a directory changed before the write", async () => {
  const { db, updateMany, createMany } = setup("pending", 2)
  updateMany.mockResolvedValueOnce({ count: 1 })
  await expect(cancelPendingCampaign(db, owner, input)).rejects.toThrow(
    /changed/,
  )
  expect(createMany).not.toHaveBeenCalled()
})

it("treats a repeated cancellation as a no-op", async () => {
  const { db, update, createMany } = setup("cancelled", 0)
  await cancelPendingCampaign(db, owner, input)
  expect(update).not.toHaveBeenCalled()
  expect(createMany).not.toHaveBeenCalled()
})

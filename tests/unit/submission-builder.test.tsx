import { act } from "react"
import { createRoot } from "react-dom/client"
import { fireEvent, within } from "@testing-library/dom"
import { expect, it, vi } from "vitest"
import CampaignBuilder from "@/components/templates/member/submissions/CampaignBuilder"
import type { CampaignOptions } from "@/lib/submissions/campaigns"
import { startInput } from "@/lib/submissions/input"

const replace = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }))

it.each(["manual", "automatic"] as const)(
  "saves only reviewed %s choices without a browser UUID API",
  async (mode) => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    vi.stubEnv("NODE_ENV", "development")
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.stubGlobal("scrollTo", vi.fn())
    vi.stubGlobal("crypto", {})
    const node = document.createElement("div")
    document.body.append(node)
    const root = createRoot(node)
    const view = within(node)
    const options: CampaignOptions = {
      profile: {
        slug: "notebook",
        name: "Notebook",
        websiteUrl: "https://example.org",
        logo: "",
        tagline: "Organise notes",
        description: "Shared notebooks for research teams.",
        platforms: ["web"],
        pricingModel: "free",
        category: "Productivity",
        keywords: [],
        screenshots: [],
        bannerImage: null,
        type: "saas",
      },
      version: "product-v1",
      canStoreInbox: true,
      requestId: "64c75338-d8ef-4979-b138-5569fed390cf",
      items: [
        "alpha",
        "beta",
        "charlie",
        "delta",
        "account",
        "badge",
        "specialist",
        "paid",
      ].map((slug) => ({
        slug,
        name: slug,
        domain: slug + ".example",
        logo: null,
        category: slug === "specialist" ? "ai_tools" : "software",
        pricing: slug === "paid" ? "paid" : "free",
        productTypes: ["saas"],
        instructionsOnly: false,
        method: ["account", "badge"].includes(slug) ? "account" : "form",
        reciprocal: slug === "badge" ? "required" : "none",
        rating: 70,
        stale: false,
        eligibility: "Software",
        priceNote: "Free",
        inUse: false,
        version: "v1",
      })),
    }
    const save = vi.fn(async (input: unknown) => {
      startInput.parse(input)
      return { error: null, id: "campaign" }
    })
    const click = async (el: HTMLElement) => {
      await act(async () => {
        fireEvent.click(el)
      })
    }
    const button = (name: string) => view.getByRole("button", { name })
    try {
      await act(async () =>
        root.render(<CampaignBuilder {...options} startAction={save} />),
      )
      const box = (name: string) => view.getByRole("checkbox", { name })
      expect(view.queryByLabelText("Maximum directories")).toBeNull()
      expect(
        view.getByRole("heading", { name: "4 of 7 selected" }),
      ).toBeVisible()
      expect(box("Select paid")).toBeDisabled()
      expect(button("Review selection (4)")).toBeEnabled()
      expect(box("Select account")).not.toBeChecked()
      await click(box("Select account"))
      expect(button("Review selection (5)")).toBeEnabled()
      await click(box("Select badge"))
      expect(button("Review selection (6)")).toBeEnabled()
      await click(box("Select specialist"))
      expect(button("Review selection (7)")).toBeEnabled()
      await click(box("Select alpha"))
      expect(button("Review selection (6)")).toBeEnabled()
      await click(button("Manual"))
      expect(button("Review selection (0)")).toBeDisabled()
      await click(box("Select beta"))
      const accounts = "Include directories that require an account."
      const links = "I can add the required links or badges to my website."
      if (mode === "automatic") {
        await click(button("Automatic"))
        expect(box("Select alpha")).not.toBeChecked()
        expect(box("Select account")).toBeChecked()
        await click(button("Review selection (6)"))
        await click(box(accounts))
        await click(box(links))
        await click(button("Edit selection"))
        expect(box("Select alpha")).not.toBeChecked()
        await click(button("Review selection (6)"))
        expect(box(accounts)).not.toBeChecked()
        expect(box(links)).not.toBeChecked()
      } else {
        for (const slug of ["alpha", "charlie", "delta", "specialist"])
          await click(box("Select " + slug))
        await click(button("Review selection (5)"))
        expect(view.getAllByRole("checkbox")).toHaveLength(1)
      }
      expect(button("Save campaign")).toBeDisabled()
      await click(
        view.getByRole("checkbox", { name: /I’ve reviewed the listing/ }),
      )
      if (mode === "automatic") {
        expect(button("Save campaign")).toBeDisabled()
        await click(box(accounts))
        expect(button("Save campaign")).toBeDisabled()
        await click(box(links))
        await click(button("Add inbox"))
        const email = view.getByLabelText("Inbox email")
        const password = view.getByLabelText("App password")
        expect(password).toHaveAttribute("type", "password")
        await click(button("Save campaign"))
        expect(save).not.toHaveBeenCalled()
        expect(email).toHaveFocus()
        await act(async () => {
          fireEvent.input(email, { target: { value: "launch@example.org" } })
          fireEvent.input(password, { target: { value: "test-only" } })
        })
        await click(button("Save campaign"))
        expect(save).not.toHaveBeenCalled()
        expect(view.getByRole("alert")).toHaveTextContent(
          "Confirm that you control",
        )
        await click(
          view.getByRole("checkbox", { name: /I control this inbox/ }),
        )
        expect(view.queryByRole("alert")).toBeNull()
      }
      expect(button("Save campaign")).toBeEnabled()
      await click(button("Save campaign"))
      if (mode === "automatic") {
        expect(save.mock.calls[0][0]).toHaveProperty("inbox", {
          email: "launch@example.org",
          username: "",
          password: "test-only",
          authorized: true,
        })
        expect(view.queryByLabelText("App password")).toBeNull()
      } else {
        expect(save.mock.calls[0][0]).not.toHaveProperty("inbox")
      }
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          requestId: options.requestId,
          productVersion: options.version,
          confirmed: true,
          preferences: {
            mode,
            minimumDr: 0,
            allowAccounts: mode === "automatic",
            allowLinks: mode === "automatic",
          },
          destinations: (mode === "automatic"
            ? ["beta", "charlie", "delta", "specialist", "account", "badge"]
            : ["alpha", "beta", "charlie", "delta", "specialist"]
          ).map((slug) => ({ slug, version: "v1" })),
        }),
      )
      expect(replace).toHaveBeenCalledWith(
        "/member/products/notebook/submissions?campaign=campaign",
      )
    } finally {
      await act(async () => root.unmount())
      node.remove()
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
    }
  },
)

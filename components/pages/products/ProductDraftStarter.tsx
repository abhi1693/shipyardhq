"use client"

import { DeleteDraftButton } from "@/components/molecules/DeleteDraftButton"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"

import Link from "next/link"
import { BookOpen, FilePenLine, Sailboat, Images, Tags } from "lucide-react"
import { createProductDraft } from "@/actions/product-drafts/actions"
import {
  productDraftStepPath,
  type ProductDraftMode,
} from "@/lib/productWizard/draft"
import { guidePath, MEMBER_PRODUCTS_PATH } from "@/lib/routes"
import { Input } from "@/components/atoms/input"

export function ListingIntro({ children }: { children: ReactNode }) {
  return <div className="listing-intro mx-auto max-w-4xl">{children}</div>
}

export function ListingLoading({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="grid min-h-60 justify-items-center content-center gap-4 text-sm text-[#245c4c]"
    >
      <Sailboat
        className="size-12 motion-safe:animate-pulse"
        strokeWidth={1.3}
      />
      {children}
    </div>
  )
}

export default function ProductDraftStarter({
  mode,
  websiteUrl,
  drafts = [],
}: {
  mode: ProductDraftMode
  websiteUrl?: string
  drafts?: { id: string; title: string; updated: string }[]
}) {
  const router = useRouter()
  const started = useRef(false)
  const [creating, setCreating] = useState(Boolean(websiteUrl))
  const [navigating, navigate] = useTransition()
  const [inputUrl, setInputUrl] = useState(websiteUrl ?? "")
  const [error, setError] = useState("")
  const start = useCallback(
    async (url: string) => {
      setCreating(true)
      setInputUrl(url)
      setError("")
      try {
        const result = await createProductDraft(mode, url)
        if (result.draftId) {
          navigate(() =>
            router.replace(
              productDraftStepPath(mode, result.draftId, "configuration") +
                "?start=1",
            ),
          )
          return
        }
        setError(result.error || "Couldn’t start your draft. Please try again.")
      } catch {
        setError("Couldn’t start your draft. Please try again.")
      } finally {
        setCreating(false)
      }
    },
    [mode, router],
  )
  useEffect(() => {
    if (websiteUrl && !started.current) {
      started.current = true
      void start(websiteUrl)
    }
  }, [websiteUrl, start])
  return (
    <ListingIntro>
      {creating || navigating ? (
        <ListingLoading>Preparing your draft…</ListingLoading>
      ) : (
        <>
          <header className="member-heading">
            <div>
              <h1>Add a product</h1>
              <p>
                Build your listing and save it as a draft until you’re ready.
              </p>
            </div>
            <Link href={MEMBER_PRODUCTS_PATH} className="member-link">
              My products
            </Link>
          </header>
          <section className="member-panel">
            <div className="relative overflow-hidden bg-[#e5f2eb] p-5 sm:p-7">
              <svg
                aria-hidden="true"
                viewBox="0 0 260 120"
                className="absolute right-0 bottom-0 hidden h-full max-h-28 text-[#36705e] sm:block"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              >
                <circle cx="193" cy="54" r="31" fill="#f5d396" stroke="none" />
                <path
                  d="M0 107Q40 93 80 107T160 107T240 107L260 110M31 116Q57 107 83 115T135 116M88 105l27-14 19 1 14-8 28 4 15-4 20 11 20-2 29 13v14H88Z"
                  fill="#bbd8c7"
                />
                <path d="M143 88l7-50h17l7 50Z" fill="#fffdf4" />
                <path
                  d="M147 58l22-10 1 10-24 10ZM145 78l26-12 2 10-28 11Z"
                  fill="currentColor"
                />
                <path
                  d="M146 38h25v-4h-25zM151 34V22h15v12M148 22l10-8 11 8ZM158 14V9M158 25v7M199 88V71h22v21M195 71l13-11 17 11ZM207 86v-9h6v11"
                  fill="#fffdf4"
                />
                <path d="M63 54q6-2 10 4 3-7 9-7M89 37q5-1 8 4 3-6 8-6M29 94h44M81 94h15M230 83h30" />
              </svg>
              <h2 className="text-lg font-semibold tracking-tight">
                Start with your website
              </h2>
              <p className="mt-1 max-w-sm text-sm leading-6 text-[#425f55] sm:mr-56">
                We’ll use AI to suggest a name, tagline and description. You
                decide what to keep.
              </p>
            </div>
            <form
              className="p-5 sm:p-7"
              onSubmit={(e) => {
                e.preventDefault()
                void start(
                  String(
                    new FormData(e.currentTarget).get("websiteUrl"),
                  ).trim(),
                )
              }}
            >
              <label htmlFor="product-url" className="text-sm font-semibold">
                Product website
              </label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Input
                  id="product-url"
                  name="websiteUrl"
                  defaultValue={inputUrl}
                  required
                  maxLength={2048}
                  inputMode="url"
                  autoCapitalize="none"
                  placeholder="yourproduct.com"
                  className="h-11 min-w-0 flex-1 shadow-none"
                />
                <button type="submit" className="member-primary min-h-11">
                  Create draft
                </button>
              </div>
              {error && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  {error}
                </p>
              )}
            </form>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t bg-[#fbfdfc] px-5 py-4 text-sm text-[#526964] sm:px-7">
              <span className="font-medium">Have ready</span>
              <span className="inline-flex items-center gap-2">
                <Images size={16} />
                Square logo
              </span>
              <span className="inline-flex items-center gap-2">
                <Tags size={16} />
                Pricing details
              </span>
              <Link
                href={guidePath("product-launch-checklist")}
                target="_blank"
                className="member-link inline-flex items-center gap-2 sm:ml-auto"
              >
                <BookOpen size={16} />
                Launch checklist
              </Link>
            </div>
          </section>
          {drafts.length > 0 && (
            <section className="member-panel mt-6">
              <div className="member-panel-heading">
                <h2>Recent drafts</h2>
              </div>
              {drafts.map((draft) => (
                <div className="member-listing" key={draft.id}>
                  <Link
                    className="flex min-w-0 flex-1 items-center gap-3 hover:underline"
                    href={productDraftStepPath(mode, draft.id, "configuration")}
                  >
                    <FilePenLine
                      className="shrink-0 text-[#245c4c]"
                      size={17}
                    />
                    <strong className="mr-auto truncate text-sm font-medium">
                      {draft.title}
                    </strong>
                    <span className="hidden text-xs text-[#526964] sm:block">
                      Updated {draft.updated}
                    </span>
                    <span className="member-link">Resume</span>
                  </Link>
                  <DeleteDraftButton draftId={draft.id} title={draft.title} />
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </ListingIntro>
  )
}

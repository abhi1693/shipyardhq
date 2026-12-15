import {
  ProductDraftList,
  type ProductDraftSummary,
} from "@/components/molecules/ProductDraftList"
import type { ReactNode } from "react"
import { DraftWebsiteForm } from "@/components/molecules/DraftWebsiteForm"
import Link from "next/link"
import { BookOpen, Images, Tags } from "lucide-react"
import type { ProductDraftMode } from "@/lib/productWizard/draft"
import { guidePath, toolPath, MEMBER_PRODUCTS_PATH } from "@/lib/routes"

export function ListingIntro({ children }: { children: ReactNode }) {
  return <div className="listing-intro">{children}</div>
}

export default function ProductDraftStarter({
  websiteUrl,
  drafts = [],
}: {
  mode: ProductDraftMode
  websiteUrl?: string
  drafts?: ProductDraftSummary[]
}) {
  return (
    <ListingIntro>
      <header className="member-heading">
        <div>
          <h1>Add a product</h1>
          <p>Build your listing and save it as a draft until you’re ready.</p>
        </div>
        <Link href={MEMBER_PRODUCTS_PATH} className="member-link">
          My products
        </Link>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(20rem,0.7fr)]">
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
          <div className="p-5 sm:p-7">
            <DraftWebsiteForm websiteUrl={websiteUrl} />
          </div>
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
            {drafts.length > 0 && (
              <Link
                href={guidePath("product-launch-checklist")}
                target="_blank"
                className="member-link inline-flex items-center gap-2 sm:ml-auto"
              >
                <BookOpen size={16} />
                Launch checklist
              </Link>
            )}
          </div>
        </section>
        {drafts.length ? (
          <ProductDraftList drafts={drafts} heading="Recent drafts" />
        ) : (
          <section className="member-panel">
            <div className="member-panel-heading">
              <h2>Prepare your listing</h2>
            </div>
            {[
              {
                href: toolPath("landing-image-resizer"),
                title: "Resize a product image",
                detail: "Prepare screenshots for the gallery.",
                Icon: Images,
              },
              {
                href: toolPath("web-image-optimizer"),
                title: "Compress an image",
                detail: "Keep each upload under 5 MB.",
                Icon: Tags,
              },
              {
                href: guidePath("product-launch-checklist"),
                title: "Launch checklist",
                detail: "Review what to include before publishing.",
                Icon: BookOpen,
              },
            ].map(({ href, title, detail, Icon }) => (
              <Link
                href={href}
                key={title}
                target="_blank"
                rel="noopener noreferrer"
                className="member-listing text-sm"
              >
                <Icon size={17} className="shrink-0 text-primary" aria-hidden />
                <div className="mr-auto">
                  <strong className="font-semibold">{title}</strong>
                  <p className="mt-1 text-xs text-[#526964]">{detail}</p>
                </div>
              </Link>
            ))}
          </section>
        )}
      </div>
    </ListingIntro>
  )
}

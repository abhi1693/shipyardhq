import {
  listingFilters,
  LISTINGS_PER_PAGE,
  LISTING_SEARCH_LIMIT,
  type ProductListQuery,
} from "@/lib/products/member-list"
import { reviewableForm } from "@/lib/ui/webMcp"
import Link from "next/link"
import {
  Megaphone,
  ChevronRight,
  ChevronLeft,
  Search,
  FilePenLine,
  ArrowRight,
} from "lucide-react"
import {
  FirstListing,
  ListingIdentity,
  ListingStatus,
  NewListing,
} from "./listing"
import { getUserProducts } from "@/actions/member/products/actions"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/atoms/table"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/atoms/select"
import { productDraftStepPath } from "@/lib/productWizard/draft"
import { requiredListingFields } from "@/lib/productWizard/listing"
import {
  MEMBER_PRODUCTS_PATH,
  memberProductPath,
  memberProductUpgradePath,
} from "@/lib/routes"

type Inventory = Awaited<ReturnType<typeof getUserProducts>>
type Row = Inventory["rows"][number]

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function ProductRow({ row }: { row: Row }) {
  const domain = URL.parse(row.websiteUrl)?.hostname
  const draft = "currentStep" in row
  const href = draft
    ? productDraftStepPath("member", row.id, row.currentStep)
    : memberProductPath(row.slug)
  const published = !draft && row.status === "published"
  const scheduled = !draft && row.status === "draft" && row.launchDate
  const action = draft
    ? "Resume"
    : published
      ? "Promote"
      : row.status === "draft" && !scheduled
        ? "Publish"
        : null
  return (
    <TableRow className="member-product relative hover:bg-[#f6f9f7] focus-within:bg-[#f6f9f7]">
      <TableHead scope="row">
        <Link
          className="flex min-h-10 min-w-0 items-center gap-3 after:absolute after:inset-0 hover:underline focus-visible:underline"
          href={href}
        >
          {draft ? (
            <>
              <span className="listing-logo grid size-10 shrink-0 place-items-center rounded-lg border bg-[#f6f9f7] text-primary">
                <FilePenLine size={18} aria-hidden />
              </span>
              <span className="min-w-0">
                <strong className="block truncate text-sm font-semibold">
                  {row.title}
                </strong>
                <span className="block truncate text-xs text-[#526964]">
                  {row.done} of {requiredListingFields.length} complete
                </span>
              </span>
            </>
          ) : (
            <ListingIdentity
              product={row}
              detail={domain || row.slug}
              verified={row.verification?.isVerified}
            />
          )}
        </Link>
      </TableHead>
      <TableCell>
        <ListingStatus
          status={draft ? "draft" : scheduled ? "scheduled" : row.status}
        />
        {!draft && row.launchDate && (
          <time
            className="mt-1 block text-xs text-[#526964]"
            dateTime={row.launchDate}
          >
            {published && "Relaunch · "}
            {date.format(new Date(row.launchDate))}
          </time>
        )}
      </TableCell>
      <TableCell className="inventory-category">
        {draft ? "—" : row.category.name}
      </TableCell>
      <TableCell className="inventory-plan">
        <span>Plan </span>
        {draft || (!row.planId && !published) ? "—" : row.plan}
      </TableCell>
      <TableCell className="inventory-clicks">
        <span>Website clicks </span>
        {published
          ? (row.analytics?.websiteClicks ?? 0).toLocaleString("en-US")
          : "—"}
      </TableCell>
      <TableCell className="inventory-updated">
        <time dateTime={row.updatedAt.toISOString()}>
          {date.format(row.updatedAt)}
        </time>
      </TableCell>
      <TableCell className="inventory-actions">
        {action && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="relative min-h-9 rounded-md border-[#bfd6c9] bg-white text-primary shadow-none hover:bg-accent hover:text-primary"
          >
            <Link
              href={draft ? href : memberProductUpgradePath(row.slug)}
              aria-label={action + " " + (draft ? row.title : row.name)}
            >
              {published && <Megaphone size={15} aria-hidden />}
              {action}
              {!published && <ArrowRight size={15} aria-hidden />}
            </Link>
          </Button>
        )}
      </TableCell>
    </TableRow>
  )
}

function ProductTable({ rows }: { rows: Row[] }) {
  return (
    <div className="member-panel inventory">
      <Table aria-label="Your products" className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="inventory-category">Category</TableHead>
            <TableHead className="inventory-plan">Plan</TableHead>
            <TableHead
              className="inventory-clicks"
              title="Website clicks since publication"
            >
              Website clicks
            </TableHead>
            <TableHead className="inventory-updated">Updated</TableHead>
            <TableHead className="inventory-actions">
              <span className="sr-only">Next step</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <ProductRow key={row.id} row={row} />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

const notices = new Map([
  ["deleted", "Product deleted."],
  ["invalid", "That product link is invalid."],
  ["not-found", "This product is no longer available."],
  ["unauthorized", "You don’t have access to this product."],
  ["error", "We couldn’t delete the product. Please try again."],
])

function listingUrl(
  { q, status, sort, planId }: ReturnType<typeof listingFilters>,
  page = 1,
) {
  const params = new URLSearchParams()
  if (planId) params.set("planId", planId)
  if (q) params.set("q", q)
  if (sort !== "new") params.set("sort", sort)
  if (status) params.set("status", status)
  if (page > 1) params.set("page", String(page))
  return params.size
    ? `${MEMBER_PRODUCTS_PATH}?${params}`
    : MEMBER_PRODUCTS_PATH
}

function ListingSearch({
  filters,
}: {
  filters: ReturnType<typeof listingFilters>
}) {
  const { q, sort, status, planId } = filters
  return (
    <form
      key={listingUrl(filters)}
      action={MEMBER_PRODUCTS_PATH}
      role="search"
      aria-label="Search listings"
      {...reviewableForm(
        "search_member_listings",
        "Find products or unfinished drafts by name or website within the selected view.",
      )}
      className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm"
    >
      {planId && <input type="hidden" name="planId" value={planId} />}
      <label className="relative min-w-0 basis-full sm:min-w-44 sm:flex-1">
        <span className="sr-only">Product name or website</span>
        <Search
          className="absolute left-3 top-3 size-4 text-[#526964]"
          aria-hidden
        />
        <Input
          type="search"
          name="q"
          maxLength={LISTING_SEARCH_LIMIT}
          defaultValue={q}
          placeholder="Search by name or website"
          className="h-10 rounded-md bg-white pl-9 shadow-none"
        />
      </label>
      {status && <input type="hidden" name="status" value={status} />}
      <Select name="sort" defaultValue={sort}>
        <SelectTrigger
          aria-label="Sort listings"
          className="flex-1 bg-white shadow-none data-[size=default]:h-10 sm:flex-none"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="new">Newest first</SelectItem>
          <SelectItem value="updated">Last updated</SelectItem>
          <SelectItem value="az">Name A–Z</SelectItem>
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        className="h-10 rounded-md border-[#c9d9d0] bg-white text-primary shadow-none max-sm:flex-1"
        type="submit"
      >
        Search
      </Button>
      {(q || status || sort !== "new") && (
        <Link
          href={listingUrl(listingFilters({ planId }))}
          className="member-link p-2"
        >
          Reset
        </Link>
      )}
    </form>
  )
}

function ListingViews({
  filters,
  totals,
}: {
  filters: ReturnType<typeof listingFilters>
  totals: Inventory["totals"]
}) {
  const views = [
    [
      undefined,
      "All",
      totals.published +
        totals.draft +
        (totals.scheduled ?? 0) +
        totals.archived,
    ],
    ["published", "Published", totals.published],
    ["scheduled", "Scheduled", totals.scheduled],
    ["draft", "Drafts", totals.draft],
    ["archived", "Archived", totals.archived],
  ] as const
  return (
    <nav
      aria-label="Filter products"
      className="flex max-w-full flex-wrap items-center gap-1 rounded-lg border bg-white p-1"
    >
      {views
        .filter(
          ([status, , count]) =>
            status !== "scheduled" || count || filters.status === status,
        )
        .map(([status, label, count]) => (
          <Link
            key={label}
            aria-current={filters.status === status ? "page" : undefined}
            href={listingUrl({ ...filters, status })}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-[#425d52] hover:bg-[#f4f8f5] aria-[current=page]:bg-[#e0f0e7] aria-[current=page]:font-semibold aria-[current=page]:text-primary max-[475px]:flex-1 max-[475px]:flex-col max-[475px]:gap-0 max-[475px]:px-1 max-[475px]:py-1 max-[360px]:text-xs"
          >
            {label}
            <span className="text-xs tabular-nums">{count}</span>
          </Link>
        ))}
    </nav>
  )
}

export async function MemberProductsPageContent({
  query = {},
}: { query?: ProductListQuery } = {}) {
  const filters = listingFilters(query)
  const { q, status, sort, page, planId } = filters
  const filtered = Boolean(q || status)
  const { rows, total, totals } = await getUserProducts(query)
  const message = typeof query.status === "string" && notices.get(query.status)
  const feedback = message && (
    <p
      role="status"
      className="mb-5 rounded-lg border bg-white px-4 py-3 text-sm"
    >
      {message}
    </p>
  )
  if (!total && !filtered && !planId) {
    return (
      <div>
        {feedback}
        <FirstListing heading="h1" />
      </div>
    )
  }
  const last = Math.ceil(total / LISTINGS_PER_PAGE)
  const showSearch =
    q ||
    sort !== "new" ||
    (planId
      ? total > 5
      : totals.published +
          totals.draft +
          (totals.scheduled ?? 0) +
          totals.archived >
        1)
  return (
    <section>
      {feedback}
      <header className="member-heading">
        <div>
          <h1>{planId ? "Choose a product to promote" : "Your products"}</h1>
          {(q || planId) && (
            <p>
              {total} {filtered && "matching "}
              {total === 1 ? "product" : "products"}
            </p>
          )}
        </div>
        {planId ? (
          <Link href={MEMBER_PRODUCTS_PATH} className="member-link">
            Cancel
          </Link>
        ) : (
          <NewListing />
        )}
      </header>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 min-[1410px]:flex-row min-[1410px]:items-center min-[1410px]:justify-between">
          {!planId && <ListingViews filters={filters} totals={totals} />}
          {showSearch && (
            <div className="min-w-0 flex-1 min-[1410px]:max-w-xl">
              <ListingSearch filters={filters} />
            </div>
          )}
        </div>
        {!rows.length ? (
          <div className="member-panel p-6 text-sm">
            {total ? (
              <>
                This page is empty.{" "}
                <Link href={listingUrl(filters)} className="member-link">
                  Go to the first page
                </Link>
              </>
            ) : filtered ? (
              <>
                {q
                  ? "No listings match this search."
                  : status === "scheduled"
                    ? "You have no scheduled launches."
                    : status === "draft"
                      ? "You have no drafts."
                      : status === "archived"
                        ? "You have no archived products."
                        : "No published products yet."}{" "}
                <Link
                  href={listingUrl(listingFilters({ planId }))}
                  className="member-link"
                >
                  View all products
                </Link>
              </>
            ) : (
              <>
                Add a listing before choosing a promotion. <NewListing />
              </>
            )}
          </div>
        ) : planId ? (
          <ul className="member-panel divide-y">
            {rows.map(
              (row) =>
                "slug" in row && (
                  <li key={row.id}>
                    <Link
                      className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-[#f6f9f7]"
                      href={`${memberProductUpgradePath(row.slug)}?planId=${encodeURIComponent(planId)}`}
                    >
                      <ListingIdentity
                        product={row}
                        detail={row.category.name}
                      />
                      <ChevronRight className="size-4 shrink-0" aria-hidden />
                    </Link>
                  </li>
                ),
            )}
          </ul>
        ) : (
          <ProductTable rows={rows} />
        )}
        {last > 1 && page <= last && (
          <nav
            aria-label="Listing pages"
            className="flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <span>
              Page {page} of {last}
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  rel="prev"
                  className="member-link inline-flex items-center gap-1 rounded-md border bg-white p-2"
                  href={listingUrl(filters, page - 1)}
                >
                  <ChevronLeft size={16} aria-hidden />
                  Previous
                </Link>
              )}
              {page < last && (
                <Link
                  rel="next"
                  className="member-link inline-flex items-center gap-1 rounded-md border bg-white p-2"
                  href={listingUrl(filters, page + 1)}
                >
                  Next
                  <ChevronRight size={16} aria-hidden />
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </section>
  )
}

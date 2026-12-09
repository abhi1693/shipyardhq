import Link from "next/link"
import { notFound } from "next/navigation"
import { Shapes } from "lucide-react"
import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { DirectorySponsorSlot } from "@/components/templates/public/common/DirectorySponsorSlot"
import { getCategoryDetailListing } from "@/lib/categories/page-cache"
import { getCategorySponsor } from "@/lib/products/directory-sponsor"
import { pluralize } from "@/lib/pluralize"
import { MEMBER_PRODUCTS_ADD_PATH, categoryPath } from "@/lib/routes"
import { DirectoryProductFeed } from "@/components/templates/public/common/DirectoryProductFeed"
import "../../browse/product-rows.css"
import styles from "./detail.module.css"

interface CategoryPageProps {
  params: Promise<{ slug: string }>
}

export function CategoryDetailFallback() {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.intro}>
          <p role="status">Loading category…</p>
        </div>
      </div>
    </div>
  )
}

export async function CategoryDetailPageContent({ params }: CategoryPageProps) {
  const { slug } = await params
  const [listing, sponsor] = await Promise.all([
    getCategoryDetailListing(slug),
    getCategorySponsor(slug),
  ])
  if (!listing) notFound()
  const { category } = listing

  return (
    <div className={styles.page} data-category-detail>
      <div className={styles.shell}>
        <header className={styles.intro}>
          <div className={styles.title}>
            <span className={styles.icon} aria-hidden="true">
              <CategoryIcon
                icon={category.icon}
                size={27}
                className="text-current"
                fallback={<Shapes size={27} />}
              />
            </span>
            <h1>
              {category.name}
              <span aria-hidden="true">.</span>
            </h1>
          </div>
          {category.description?.trim() && <p>{category.description}</p>}
        </header>

        <section
          aria-label="Category products"
          className={styles.feed}
          data-testid="category-feed-section"
        >
          <div className={styles.listHeading}>
            <h2>
              {listing.total.toLocaleString("en-US")}{" "}
              {pluralize(listing.total, "product")}
            </h2>
            {listing.total > 0 && <span>Pricing</span>}
          </div>
          {listing.products.length ? (
            <DirectoryProductFeed
              kind="category"
              key={slug}
              slug={slug}
              initialProducts={listing.products}
              initialPage={listing.nextPage}
              pageSize={listing.pageSize}
            />
          ) : (
            <div className={styles.empty}>
              <h3>No products in this category yet</h3>
              <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
                Submit the first product
              </Link>
            </div>
          )}
        </section>

        <aside className={styles.rail} aria-label="Category sidebar">
          <div className={styles.sponsor}>
            <DirectorySponsorSlot kind="category" {...sponsor} />
          </div>
          <div className={styles.ad} data-public-ad-slot>
            <CarbonAd pathname={categoryPath(slug)} />
          </div>
        </aside>
      </div>
    </div>
  )
}

import Link from "next/link"
import type { ReactNode } from "react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import "../browse/product-rows.css"
import "../browse/browse-directory.css"
import styles from "../categories/detail/detail.module.css"

export interface TaxonomyDetailPageProps {
  title: string
  description: string
  icon: ReactNode
  total: number
  feed: ReactNode
  feedTestId: string
  search?: ReactNode
  filters?: ReactNode
  resetHref?: string
  afterFeed?: ReactNode
  structuredData?: ReactNode
  carbonPathname: string
}

export function TaxonomyDetailPage({
  title,
  description,
  icon,
  total,
  feed,
  feedTestId,
  search,
  filters,
  resetHref,
  afterFeed,
  structuredData,
  carbonPathname,
}: TaxonomyDetailPageProps) {
  return (
    <div className="browse-page" data-taxonomy-directory>
      <div className="browse-shell">
        <header className={styles.intro}>
          <div className={styles.title}>
            <span className={styles.icon} aria-hidden="true">
              {icon}
            </span>
            <h1>
              {title}
              <span aria-hidden="true">.</span>
            </h1>
          </div>
          <p>{description}</p>
          {search}
        </header>
        <aside aria-label="Directory sidebar" className="browse-sidebar">
          <div data-public-ad-slot>
            <CarbonAd pathname={carbonPathname} />
          </div>
          {filters}
        </aside>
        <section
          className="browse-results"
          id="browse-results"
          tabIndex={-1}
          data-testid={feedTestId}
        >
          <div className="browse-list-heading">
            <div className="browse-summary">
              <strong role="status">
                {total.toLocaleString("en-US")}{" "}
                {total === 1 ? "product" : "products"}
              </strong>
              {resetHref && (
                <Link href={resetHref} scroll={false}>
                  Reset filters
                </Link>
              )}
            </div>
            {!!total && (
              <>
                <span className="browse-category-heading" aria-hidden="true">
                  Category
                </span>
                <span className="browse-price-heading" aria-hidden="true">
                  Pricing
                </span>
              </>
            )}
          </div>
          {feed}
          {afterFeed && <div className={styles.related}>{afterFeed}</div>}
        </section>
      </div>
      {structuredData}
    </div>
  )
}

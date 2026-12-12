import Link from "next/link"
import { Suspense } from "react"
import { Shapes } from "lucide-react"

import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import { CoreStructuredData } from "@/components/seo/CoreStructuredData"
import { DirectoryList } from "@/components/templates/public/common/DirectoryList"
import styles from "@/components/templates/public/categories/category-directory.module.css"
import {
  BROWSE_PATH,
  CATEGORIES_PATH,
  HOME_PATH,
  categoryPath,
} from "@/lib/routes"
import { getCategoriesPagePayload } from "@/lib/categories/cache"
import { buildPageMetadata } from "@/lib/metadata"
import { BRAND_NAME } from "@/lib/brand"
import { pluralize } from "@/lib/pluralize"

const PAGE_TITLE = "Categories"

export const metadata = buildPageMetadata({
  title: PAGE_TITLE,
  description: `Browse app launch categories on ${BRAND_NAME} and discover SaaS tools, AI products, mobile apps, APIs, and startup projects.`,
  canonical: CATEGORIES_PATH,
})

export default function CategoriesPage() {
  return (
    <div className={styles.page}>
      <CoreStructuredData
        scriptKeyPrefix="categories"
        webPage={{ path: CATEGORIES_PATH, name: PAGE_TITLE }}
        breadcrumbs={{
          items: [
            { name: "Home", path: HOME_PATH },
            { name: PAGE_TITLE, path: CATEGORIES_PATH },
          ],
        }}
      />
      <div className={styles.shell}>
        <h1 className={styles.title}>
          Browse categories<span aria-hidden="true">.</span>
        </h1>
        <Suspense
          fallback={
            <p className={styles.intro} role="status">
              Loading categories…
            </p>
          }
        >
          <DirectoryContent />
        </Suspense>
      </div>
    </div>
  )
}

async function DirectoryContent() {
  const { categories, totalProducts } = await getCategoriesPagePayload()
  const largest = categories
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"))
    .slice(0, 5)

  return (
    <>
      <p className={styles.intro}>
        Explore{" "}
        <Link href={BROWSE_PATH}>
          {totalProducts.toLocaleString("en-US")} published{" "}
          {pluralize(totalProducts, "product")}
        </Link>{" "}
        by what they help you do.
      </p>
      <DirectoryList
        kind="categories"
        entries={categories.map(({ icon, ...category }) => ({
          ...category,
          icon: (
            <CategoryIcon
              icon={icon}
              size={21}
              className="text-current"
              fallback={<Shapes size={21} />}
            />
          ),
        }))}
      />
      <aside aria-label="Category directory sidebar" className={styles.rail}>
        {largest.length > 0 && (
          <section className={styles.ranking}>
            <h2>Largest categories</h2>
            <p>By published products</p>
            <ol>
              {largest.map(({ slug, name, count }) => (
                <li key={slug}>
                  <Link href={categoryPath(slug)}>
                    <span>{name}</span>
                    <strong>{count.toLocaleString("en-US")}</strong>
                    <span aria-hidden="true" className={styles.track}>
                      <span
                        style={{
                          width: `${(count / largest[0].count) * 100}%`,
                        }}
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}
        <div className={styles.ad} data-public-ad-slot>
          <CarbonAd pathname={CATEGORIES_PATH} />
        </div>
      </aside>
    </>
  )
}

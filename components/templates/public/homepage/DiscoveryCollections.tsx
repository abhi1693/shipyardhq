import Link from "next/link"
import { productPath } from "@/lib/routes"
import { getDiscoveryCollections } from "@/lib/server/homepage/collections"
import { EditionLogo } from "./LaunchEdition"

export async function DiscoveryCollections({
  excluded,
}: {
  excluded: string[]
}) {
  const collections = await getDiscoveryCollections(excluded)
  return collections.map(({ title, href, products, featured }) => (
    <section key={href} className="edition-collection">
      <header className="edition-feed-heading">
        <h2>{title}</h2>
        <Link
          href={href}
          prefetch={false}
          aria-label={`View all ${title.toLowerCase()}`}
        >
          View all
        </Link>
      </header>
      <ul className={featured ? "edition-featured" : undefined}>
        {products.map((product) => (
          <li key={product.slug}>
            <Link href={productPath(product.slug)} prefetch={false}>
              <EditionLogo product={product} size={36} />
              <div>
                <strong>{product.name}</strong>
                <p>{product.tagline || product.category.name}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ))
}

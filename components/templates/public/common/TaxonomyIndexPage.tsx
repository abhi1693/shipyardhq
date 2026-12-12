import type { ReactNode } from "react"
import { CarbonAd } from "@/components/molecules/CarbonAd"
import {
  DirectoryList,
  type DirectoryKind,
  type DirectoryEntry,
} from "./DirectoryList"
import styles from "../categories/category-directory.module.css"

export function TaxonomyIndexPage({
  kind,
  description,
  items,
  structuredData,
  carbonPathname,
}: {
  kind: DirectoryKind
  description: string
  items: DirectoryEntry[]
  structuredData: ReactNode
  carbonPathname: string
}) {
  return (
    <div className={styles.page} data-taxonomy-directory>
      <div className={styles.shell}>
        <h1 className={styles.title}>
          Browse {kind}
          <span aria-hidden="true">.</span>
        </h1>
        <p className={styles.intro}>{description}</p>
        <DirectoryList kind={kind} entries={items} />
        <aside className={styles.rail} aria-label="Directory sidebar">
          <div className={styles.ad} data-public-ad-slot>
            <CarbonAd pathname={carbonPathname} />
          </div>
        </aside>
      </div>
      {structuredData}
    </div>
  )
}

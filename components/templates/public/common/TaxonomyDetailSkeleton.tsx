import styles from "../categories/detail/detail.module.css"

export function TaxonomyDetailSkeleton() {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <p className={styles.intro} role="status">
          Loading products…
        </p>
      </div>
    </div>
  )
}

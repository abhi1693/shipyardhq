const numberFormatter = new Intl.NumberFormat("en-US")

export function resolvePublicBuilderCount(databaseBuilderCount: number) {
  return Number.isFinite(databaseBuilderCount)
    ? Math.max(0, Math.floor(databaseBuilderCount))
    : 0
}

export function formatPublicBuilderCountMessage(databaseBuilderCount: number) {
  const builderCount = resolvePublicBuilderCount(databaseBuilderCount)
  if (!builderCount) return "Join builders launching in public"
  const builderCountLabel = numberFormatter.format(builderCount)
  const builderNoun = builderCount === 1 ? "builder" : "builders"

  return `Join ${builderCountLabel} ${builderNoun} launching in public`
}

// A stable order gives every product one turn per cycle, across all page renders.
export function rotatingSponsor<T>(
  products: T[],
  identity: (product: T) => string,
  at: Date,
): T | undefined {
  const unique = new Map(
    products.map((product) => [identity(product), product]),
  )
  if (!unique.size) return undefined
  const hour = Math.floor(at.getTime() / 3_600_000)
  const keys = [...unique.keys()].sort()
  return unique.get(keys[hour % keys.length])
}

export type RedirectPair = { source: string; destination: string }

const normalizedPath = (value: string) =>
  (value.replace(/\/+$/, "") || "/").toLowerCase()

export function validateRedirectPairs(pairs: RedirectPair[]) {
  const errors: string[] = []
  const rules: RedirectPair[] = []
  for (const [index, pair] of pairs.entries()) {
    const label = `Line ${index + 1}`
    try {
      if (!pair.source || !pair.destination)
        throw new Error("Enter both a source and destination.")
      if (/^https?:\/\//i.test(pair.source))
        throw new Error(
          "Use a source path only; host-specific redirects need separate configuration.",
        )
      const source = pair.source
      if (source.startsWith("//") || !/^\/(?:[^\s?#:*{}()]+\/?)*$/.test(source))
        throw new Error(
          "Use a static source path without query strings or patterns.",
        )
      let destination = pair.destination
      if (/[\s;{}$]/.test(destination))
        throw new Error(
          "Destination contains unsupported characters for a safe server rule.",
        )
      if (/^https?:\/\//i.test(destination)) {
        const url = new URL(destination)
        if (url.username || url.password || url.hash)
          throw new Error(
            "Destination URLs cannot contain credentials or fragments.",
          )
        destination = url.href
      } else if (!/^\/(?!\/)[^\s#;]*$/.test(destination)) {
        throw new Error(
          "Use a relative path or an absolute HTTP(S) destination.",
        )
      }
      if (
        destination.startsWith("/") &&
        normalizedPath(source) === normalizedPath(destination.split("?")[0])
      )
        throw new Error("A redirect cannot point to itself.")
      rules.push({ source, destination })
    } catch (error) {
      errors.push(
        `${label}: ${error instanceof Error ? error.message : "Invalid redirect."}`,
      )
    }
  }
  const sources = new Map<string, number>()
  for (const [index, rule] of rules.entries()) {
    const key = normalizedPath(rule.source)
    if (sources.has(key)) errors.push(`Duplicate source: ${rule.source}`)
    sources.set(key, index)
  }
  for (const rule of rules) {
    const target = rule.destination.startsWith("/")
      ? normalizedPath(rule.destination.split("?")[0])
      : ""
    if (target && sources.has(target))
      errors.push(
        `${rule.source} points to another source (${target}); resolve the chain or cycle before exporting.`,
      )
  }
  return { rules, errors }
}

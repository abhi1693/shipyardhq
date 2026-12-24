export function publicPageUrl(value: string) {
  const url = new URL(value.trim())
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.hash ||
    !url.hostname
  )
    throw new Error(
      "Enter an HTTP or HTTPS URL without credentials or a fragment.",
    )
  return url
}

export function parseDisavowEntries(raw: string) {
  const valid: string[] = []
  const invalid: string[] = []
  for (const line of raw
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)) {
    if (line.startsWith("#")) {
      valid.push(line)
    } else if (line.toLowerCase().startsWith("domain:")) {
      const domain = line.slice(7).trim().toLowerCase()
      // A domain rule applies to every URL on that host. Never trim a path into a broader rule.
      if (/^(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i.test(domain))
        valid.push(`domain:${domain}`)
      else invalid.push(line)
    } else {
      try {
        const url = publicPageUrl(line)
        if (line.length > 2048) throw new Error("URL exceeds the disavow limit")
        valid.push(url.toString())
      } catch {
        invalid.push(line)
      }
    }
  }
  return { valid: [...new Set(valid)], invalid }
}

export function disavowLimitError(output: string) {
  if (new TextEncoder().encode(output).byteLength > 2_000_000)
    return "The file exceeds the 2 MB upload limit."
  if (output.split("\n").length - 1 > 100_000)
    return "The file exceeds the 100,000-line upload limit."
  return ""
}

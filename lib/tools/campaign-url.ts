import { publicWebAddress } from "./local-source"

export type CampaignValues = {
  source: string
  medium: string
  campaign: string
  term: string
  content: string
}

function normalizeCampaignValue(value: string) {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, "_")
}

export function buildCampaignUrl(address: string, values: CampaignValues) {
  const url = publicWebAddress(address.trim())
  const href = url.href
  const fragmentStart = href.indexOf("#")
  const withoutFragment =
    fragmentStart < 0 ? href : href.slice(0, fragmentStart)
  const fragment = fragmentStart < 0 ? "" : href.slice(fragmentStart)
  const queryStart = withoutFragment.indexOf("?")
  const base =
    queryStart < 0 ? withoutFragment : withoutFragment.slice(0, queryStart)
  const originalPairs =
    queryStart < 0 ? [] : withoutFragment.slice(queryStart + 1).split("&")
  let pairs = originalPairs

  for (const [key, value] of Object.entries({
    utm_source: values.source,
    utm_medium: values.medium,
    utm_campaign: values.campaign,
    utm_term: values.term,
    utm_content: values.content,
  })) {
    const normalized = normalizeCampaignValue(value)
    // An empty optional field means leave any existing campaign value in place.
    if (!normalized) continue
    const replacement = `${key}=${encodeURIComponent(normalized)}`
    let replaced = false
    pairs = pairs.flatMap((pair) => {
      const name = new URLSearchParams(pair).keys().next().value
      if (name !== key) return [pair]
      if (replaced) return []
      replaced = true
      return [replacement]
    })
    if (!replaced) {
      if (pairs.at(-1) === "") pairs[pairs.length - 1] = replacement
      else pairs.push(replacement)
    }
  }

  return `${base}?${pairs.join("&")}${fragment}`
}

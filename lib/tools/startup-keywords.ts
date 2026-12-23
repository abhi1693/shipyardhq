export type KeywordCluster = {
  name: string
  intent: string
  keywords: string[]
}

type KeywordInputs = {
  productName: string
  offering: string
  audience: string
  outcome: string
  competitor: string
}

function cleanPhrase(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[“”"']/g, "")
    .replace(/\s+/g, " ")
}

function unique(values: string[]) {
  return [...new Set(values.map(cleanPhrase).filter(Boolean))]
}

export function buildKeywordClusters({
  productName,
  offering,
  audience,
  outcome,
  competitor,
}: KeywordInputs): KeywordCluster[] {
  const product = cleanPhrase(productName)
  const category = cleanPhrase(offering)
  const people = cleanPhrase(audience)
  const result = cleanPhrase(outcome)
  const rival = cleanPhrase(competitor)

  if (!category || !people) return []

  return [
    {
      name: "Core category",
      intent: "People exploring the type of product",
      keywords: unique([
        category,
        `best ${category}`,
        `${category} for ${people}`,
        `best ${category} for ${people}`,
        `${category} features`,
      ]),
    },
    {
      name: "Problem and outcome",
      intent: "People trying to accomplish a specific job",
      keywords: unique([
        result ? `how to ${result}` : "",
        result ? `tools to ${result}` : "",
        result ? `how can ${people} ${result}` : "",
        result ? `best way to ${result}` : "",
        result ? `${category} to ${result}` : "",
      ]),
    },
    {
      name: "Commercial investigation",
      intent: "People comparing options before choosing",
      keywords: unique([
        `${category} pricing`,
        `${category} reviews`,
        `free ${category}`,
        `${category} cost`,
        `${category} comparison`,
        `${category} alternatives`,
      ]),
    },
    {
      name: "Alternatives and comparisons",
      intent: "People considering another option",
      keywords: unique([
        product ? `${product} alternatives` : "",
        product && rival ? `${product} vs ${rival}` : "",
        rival ? `${rival} alternatives` : "",
        rival ? `${category} like ${rival}` : "",
      ]),
    },
    {
      name: "Questions and education",
      intent: "People learning about the category",
      keywords: unique([
        `what is ${category}`,
        `how does ${category} work`,
        `how to choose ${category}`,
        `${category} guide for ${people}`,
        `do ${people} need ${category}`,
      ]),
    },
    {
      name: "Branded searches",
      intent: "People already aware of your product",
      keywords: unique([
        product,
        product ? `${product} pricing` : "",
        product ? `${product} reviews` : "",
        product ? `${product} demo` : "",
        product ? `how to use ${product}` : "",
      ]),
    },
  ].filter((cluster) => cluster.keywords.length > 0)
}

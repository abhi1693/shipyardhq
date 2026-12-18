import {
  categoryLabels,
  collectionForCategory,
  hasFreeRoute,
  noLinkRequired,
  summarizeDirectory,
  type Directory,
  type Summary,
} from "./catalog"
import { collectionReadings } from "./collectionReadings"
import { linkArticle } from "./article"
import { filterDirectories, type DirectorySort } from "./filter"
import { DIRECTORIES_PATH, directoryCollectionPath } from "@/lib/routes"

type CollectionRule = {
  slug: Exclude<keyof typeof collectionReadings, "catalog">
  title: string
  label: string
  description: string
  sort?: DirectorySort
  match: (d: Summary) => boolean
}
export type Collection = Pick<
  CollectionRule,
  "slug" | "title" | "label" | "description"
> & {
  sort: DirectorySort
  items: Summary[]
}
const rules: CollectionRule[] = [
  {
    slug: "free",
    label: "Free submissions",
    title: "Free submission directories",
    description:
      "These sites accept a submission without payment. Some offer paid priority or ask for a badge on your website.",
    match: hasFreeRoute,
  },
  {
    slug: "free-dofollow",
    label: "Free + dofollow",
    title: "Free directories with dofollow links",
    description:
      "These directories explicitly offer a followed link on a free plan. Check the badge, eligibility and review requirements before applying.",
    sort: "dr",
    match: (d) =>
      hasFreeRoute(d) &&
      d.linkType === "dofollow" &&
      d.linkEvidence === "free_plan",
  },
  {
    slug: "no-backlink",
    label: "No link back",
    title: "Free directories without a required backlink",
    description:
      "Submit without paying or adding a link to your website. Optional badges may speed up review, but you can skip them.",
    match: (d) => hasFreeRoute(d) && noLinkRequired(d),
  },
  {
    slug: "dofollow",
    label: "Dofollow links",
    title: "Directories with dofollow links",
    description:
      "Compare publisher policies and links seen on public listings. Open a guide to check the source before choosing a placement.",
    sort: "dr",
    match: (d) => d.linkType === "dofollow",
  },
  {
    slug: "highest-dr",
    label: "Highest DR",
    title: "Directories by Domain Rating",
    description:
      "Compare the strongest backlink profiles in the catalog, starting at DR 80. Check eligibility first, especially for app stores and plugin marketplaces.",
    sort: "dr",
    match: (d) => (d.rating ?? -1) >= 80,
  },
  {
    slug: "recent",
    label: "Recently added",
    title: "Recently added directories",
    description:
      "Explore ten recent additions to Shipyard’s catalog. Guides added at the same time appear in alphabetical order.",
    sort: "new",
    match: () => true,
  },
  {
    slug: "saas",
    label: "SaaS",
    title: "SaaS submission directories",
    description:
      "Find a home for a hosted software product. Use a launch board for early feedback or a comparison site to reach buyers looking for a replacement.",
    match: (d) => d.productTypes.includes("saas"),
  },
  {
    slug: "mobile-apps",
    label: "Mobile apps",
    title: "Mobile app directories",
    description:
      "Compare launch boards with stores and indexes. Some accept a product website, while others require a published app or a buildable package.",
    match: (d) => d.productTypes.includes("mobile_app"),
  },
  {
    slug: "ai-tools",
    label: "AI tools",
    title: "AI tool directories",
    description:
      "Find editors and catalogs that cover AI products. Prepare a working demo, the pricing model and an example of what a user can create.",
    match: (d) => d.category === "ai_tools",
  },
  {
    slug: "developer-tools",
    label: "Developer tools",
    title: "Developer tool directories",
    description:
      "Choose a directory for an API, an integration or a developer utility. Check whether you need a public repository or an installable app.",
    match: (d) => d.category === "developer_tools",
  },
  {
    slug: "open-source",
    label: "Open source",
    title: "Open-source software directories",
    description:
      "Compare project showcases, alternative lists and software repositories. Check licensing, packaging and source requirements before submitting.",
    match: (d) =>
      d.category === "open_source" ||
      (d.productTypes.includes("open_source") && d.category !== "launches"),
  },
  {
    slug: "launches",
    label: "Launch platforms",
    title: "Product launch platforms",
    description:
      "Compare launch queues and voting rules. A scheduled date, a permanent listing and a followed link may have different requirements.",
    match: (d) => d.category === "launches",
  },
  {
    slug: "software",
    label: "Software directories",
    title: "Software comparison directories",
    description:
      "Reach people who are comparing products. Check for a page you can claim before submitting a new vendor profile.",
    match: (d) => d.category === "software",
  },
  {
    slug: "marketplaces",
    label: "App marketplaces",
    title: "App stores and marketplaces",
    description:
      "Publish extensions, plugins and desktop apps, or add an existing store listing to an index. Check account fees and package requirements first.",
    match: (d) => d.category === "marketplaces",
  },
]
export function getCollections(items: Summary[]): Collection[] {
  return rules.flatMap(({ match, sort = "free", ...rule }) => {
    const matching = filterDirectories(items.filter(match), { sort })
    if (!matching.length) return []
    return [
      {
        ...rule,
        sort,
        items: rule.slug === "recent" ? matching.slice(0, 10) : matching,
      },
    ]
  })
}
export type CollectionLink = Pick<Collection, "slug" | "label"> & {
  count: number
}
export function collectionLinks(collections: Collection[]): CollectionLink[] {
  return collections.map(({ slug, label, items }) => ({
    slug,
    label,
    count: items.length,
  }))
}
export function getListing(directories: Directory[], slug?: string) {
  const items = directories.map(summarizeDirectory)
  const collections = getCollections(items)
  const selected =
    slug === undefined ? undefined : collections.find((c) => c.slug === slug)
  if (slug !== undefined && !selected) return null
  return {
    items: selected?.items ?? filterDirectories(items),
    links: collectionLinks(collections),
    slug: selected?.slug,
    article: linkArticle(
      collectionReadings[selected?.slug ?? "catalog"],
      directories,
    ),
    sort: selected?.sort ?? ("free" as const),
    title: selected?.title ?? "Startup directories",
    description:
      selected?.description ??
      "Find places to submit your app. Compare fees, link policies and what you’ll need before you start.",
    path: selected ? directoryCollectionPath(selected.slug) : DIRECTORIES_PATH,
  }
}
export type Listing = NonNullable<ReturnType<typeof getListing>>
export function getGuide(directories: Directory[], slug: string) {
  const item = directories.find((d) => d.slug === slug)
  if (!item) return null
  const summaries = directories.map(summarizeDirectory)
  const collections = getCollections(summaries).filter((c) =>
    c.items.some((d) => d.slug === slug),
  )
  const score = (d: Summary) =>
    Number(d.category === item.category) * 10 +
    d.productTypes.filter((t) => item.productTypes.includes(t)).length
  const similar = summaries
    .filter((d) => d.slug !== slug && score(d) > 0)
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, "en"))
    .slice(0, 3)
  const categorySlug = collectionForCategory(item.category)
  return {
    item,
    article: item.article ? linkArticle(item.article, directories) : null,
    similar,
    links: collectionLinks(collections),
    categorySlug,
    category: categoryLabels[item.category],
  }
}

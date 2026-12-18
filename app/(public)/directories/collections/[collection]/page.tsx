import { Suspense } from "react"
import { DirectorySkeleton } from "@/components/templates/public/directories/DirectorySkeleton"
import { notFound } from "next/navigation"
import { DirectoryListing } from "@/components/templates/public/directories/DirectoryListing"
import { getCollections, getListing } from "@/lib/directories/collections"
import { summarizeDirectory } from "@/lib/directories/catalog"
import { directoryPageMetadata } from "@/lib/directories/seo"
import { getSubmissionDirectories } from "@/lib/server/submissionDirectories"

type Props = { params: Promise<{ collection: string }> }

export async function generateStaticParams() {
  const entries = getCollections(
    (await getSubmissionDirectories()).map(summarizeDirectory),
  )
  return entries.length
    ? entries.map((c) => ({ collection: c.slug }))
    : [{ collection: "__empty__" }]
}

async function getCollectionPage({ params }: Props) {
  const { collection } = await params
  const listing = getListing(await getSubmissionDirectories(), collection)
  if (!listing) notFound()
  return listing
}

export async function generateMetadata(props: Props) {
  const { title, description, path } = await getCollectionPage(props)
  return directoryPageMetadata(title, description, path)
}

async function CollectionContent(props: Props) {
  return <DirectoryListing listing={await getCollectionPage(props)} />
}

export default function DirectoryCollectionPage(props: Props) {
  return (
    <Suspense fallback={<DirectorySkeleton />}>
      <CollectionContent {...props} />
    </Suspense>
  )
}

"use client"

import { type SyntheticEvent, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Search } from "lucide-react"

import { BROWSE_PATH, categoryPath, usecasePath } from "@/lib/routes"
import { buildQuery } from "@/lib/urlParams"

type BrowseHeroCategory = {
  slug: string
  name: string
}

type BrowseHeroUseCase = {
  slug: string
  label: string
}

interface BrowseHeroSearchProps {
  query?: string
  categories: BrowseHeroCategory[]
  useCases: BrowseHeroUseCase[]
}

export function BrowseHeroSearch({
  query,
  categories,
  useCases,
}: BrowseHeroSearchProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [searchTerm, setSearchTerm] = useState(query ?? "")

  const trendingLinks = useMemo(() => {
    const categoryLinks = categories.slice(0, 2).map((item) => ({
      href: categoryPath(item.slug),
      label: item.name,
    }))
    const useCaseLinks = useCases.slice(0, 1).map((item) => ({
      href: usecasePath(item.slug),
      label: item.label,
    }))
    return [...categoryLinks, ...useCaseLinks]
  }, [categories, useCases])

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchTerm.trim()
    const nextUrl = buildQuery(BROWSE_PATH, searchParams, {
      q: trimmed || undefined,
      page: undefined,
    })

    router.push(nextUrl, { scroll: false })
  }

  return (
    <section className="border-b border-[#dce5e8] bg-[#f6f8fa] text-[#162e3b]">
      <div className="mx-auto w-full max-w-[1240px] px-4 py-8 md:px-6">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Browse products
          </h1>
          <p className="mt-2 text-sm text-[#526975]">
            Find apps and tools by category, use case, or name.
          </p>
          <form
            onSubmit={handleSubmit}
            className="mt-5 flex gap-2 rounded-xl border border-[#cad8de] bg-white p-1.5"
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search products</span>
              <Search
                className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5b707c]"
                aria-hidden="true"
              />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-12 w-full rounded-md border-0 bg-transparent pl-12 pr-4 text-base text-[#172f3d] placeholder:text-[#5b707c] focus:ring-2 focus:ring-[#10b981]"
                placeholder="Search AI tools, analytics, infrastructure..."
                type="search"
              />
            </label>
            <div className="flex gap-2">
              <button className="h-12 rounded-md bg-[#173c4d] px-6 text-sm font-extrabold text-white transition hover:bg-[#254f61] active:scale-95">
                Search
              </button>
            </div>
          </form>
          {trendingLinks.length ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#5b707c]">
                Discover
              </span>
              {trendingLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full border border-[#d8e3e7] bg-white px-3 py-1 text-xs font-medium text-[#3f5b68] transition hover:border-[#10b981] hover:bg-[#edf4f6]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

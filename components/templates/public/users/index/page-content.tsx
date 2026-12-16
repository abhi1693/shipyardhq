import { FilterForm, FilterLink } from "@/components/molecules/FilterNavigation"
import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import { X } from "lucide-react"
import { EditionCategoryNav } from "../../DiscoverySidebar"
import { getCategoryDirectoryEntries } from "@/lib/server/catalog"
import { directoryPath } from "@/lib/directory-url"
import { DirectoryPagination } from "@/components/molecules/DirectoryPagination"
import { notFound } from "next/navigation"
import {
  makerDirectoryParams,
  type MakerDirectorySearch,
} from "@/lib/users/directory"

import { BrowseFilterPanel } from "../../browse/BrowseFilterPanel"
import { MakersLayout } from "../MakersLayout"

import {
  MAKERS_DIRECTORY_PAGE_SIZE,
  getPublicUsersPage,
} from "@/actions/public/users/actions"
import { TaxonomySponsorsSidebar } from "@/components/templates/public/common/TaxonomySponsorsSidebar"
import { getTaxonomySponsorProducts } from "@/components/templates/public/common/taxonomy-sponsors"
import MakersFeedClient from "@/components/templates/public/users/index/MakersFeedClient"
import { USERS_PATH } from "@/lib/routes"

export async function UsersIndexPageContent({
  searchParams,
}: {
  searchParams: MakerDirectorySearch
}) {
  const { page, query, category } = makerDirectoryParams(await searchParams)
  const [usersPage, taxonomySponsors, categories] = await Promise.all([
    getPublicUsersPage({
      page,
      query,
      category,
      pageSize: MAKERS_DIRECTORY_PAGE_SIZE,
    }),
    getTaxonomySponsorProducts(),
    getCategoryDirectoryEntries(),
  ])
  if (page > 1 && !usersPage.items.length) notFound()
  const initialPage = usersPage.nextPage ?? usersPage.page + 1

  const categoryName =
    categories.find((item) => item.slug === category)?.name ?? category

  return (
    <MakersLayout
      pathname={USERS_PATH}
      heading={
        <header className="makers-heading">
          <h1>Meet the makers</h1>
          {(query || category) && (
            <ul className="maker-active-filters" aria-label="Active filters">
              {category && (
                <li>
                  <FilterLink
                    href={directoryPath(USERS_PATH, { query })}
                    aria-label={`Remove category filter: ${categoryName}`}
                  >
                    {categoryName}
                    <X size={14} aria-hidden="true" />
                  </FilterLink>
                </li>
              )}
              {query && (
                <li>
                  <FilterLink
                    href={directoryPath(USERS_PATH, { category })}
                    aria-label={`Remove name filter: ${query}`}
                  >
                    {query}
                    <X size={14} aria-hidden="true" />
                  </FilterLink>
                </li>
              )}
            </ul>
          )}
        </header>
      }
      sidebar={
        <>
          <BrowseFilterPanel
            label="Maker filters"
            buttonLabel="Filters"
            activeCount={Number(Boolean(query)) + Number(Boolean(category))}
            resultsHref="#maker-results"
            resultsLabel="Show results"
          >
            <FilterForm
              key={query}
              action={USERS_PATH}
              className="makers-filter-form"
              role="search"
              aria-label="Maker directory"
            >
              {category && (
                <input type="hidden" name="category" value={category} />
              )}
              <label htmlFor="maker-name">Filter by name</label>
              <div className="makers-search">
                <Input
                  id="maker-name"
                  type="search"
                  name="q"
                  placeholder="Maker name"
                  defaultValue={query}
                  maxLength={80}
                />
                <Button variant="ghost" size={null} type="submit">
                  Apply
                </Button>
              </div>
              {query && (
                <FilterLink href={directoryPath(USERS_PATH, { category })}>
                  Clear name filter
                </FilterLink>
              )}
            </FilterForm>
            <div className="edition-left makers-category-filter">
              <EditionCategoryNav
                categories={categories}
                filterPath={USERS_PATH}
                filterQuery={query}
                selectedCategory={category}
              />
            </div>
          </BrowseFilterPanel>
          <TaxonomySponsorsSidebar products={taxonomySponsors} />
        </>
      }
    >
      <section
        id="maker-results"
        tabIndex={-1}
        aria-label="Maker directory"
        data-testid="makers-feed-section"
      >
        <MakersFeedClient
          key={JSON.stringify([page, query, category])}
          query={query}
          category={category}
          initialItems={usersPage.items}
          initialPage={initialPage}
          pageSize={usersPage.pageSize}
          initialHasMore={usersPage.hasMore}
        />
        <DirectoryPagination
          path={directoryPath(USERS_PATH, { page, query, category })}
          page={page}
          hasMore={usersPage.hasMore}
        />
      </section>
    </MakersLayout>
  )
}

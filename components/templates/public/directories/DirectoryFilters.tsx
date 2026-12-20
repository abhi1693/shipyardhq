import { useId } from "react"
import { Button } from "@/components/atoms/button"
import { Checkbox } from "@/components/atoms/checkbox"
import { Label } from "@/components/atoms/label"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/atoms/select"
import { BrowseFilterPanel } from "../browse/BrowseFilterPanel"
import {
  PRODUCT_TYPE_SLUGS,
  getProductTypeMeta,
  productTypeSlugFromValue,
} from "@/lib/product-types/models"
import { Attribution } from "./DirectoryParts"
import {
  categoryLabels,
  linkLabels,
  methodLabels,
  type Summary,
} from "@/lib/directories/catalog"
import {
  inBand,
  ratingBands,
  ratingOptions,
  sortLabels,
  type FilterKey,
  type readFilters,
  type DirectorySort,
} from "@/lib/directories/filter"

const productTypeLabels = Object.fromEntries(
  PRODUCT_TYPE_SLUGS.map((slug) => [slug, getProductTypeMeta(slug)!.label]),
)
type Filters = ReturnType<typeof readFilters>
type Change = (key: FilterKey, value: string) => void

export function RatingChart({
  items,
  band,
  change,
}: {
  items: Summary[]
  band: Filters["band"]
  change: Change
}) {
  const rated = items.filter((item) => item.rating !== null)
  const counts = ratingBands.map(
    (range) => rated.filter((item) => inBand(item.rating, range)).length,
  )
  const largest = Math.max(...counts, 1)
  const average = rated.length
    ? (
        rated.reduce((sum, d) => sum + (d.rating ?? 0), 0) / rated.length
      ).toFixed(1)
    : "—"
  return (
    <section
      className="sd-chart"
      aria-label="Distribution of directory ratings"
    >
      <div>
        <h2>Domain Rating</h2>
        <small>Avg. {average}</small>
      </div>
      <div className="sd-bars">
        {ratingBands.map((range, i) => {
          const active = band === range
          const count = counts[i]
          const tick = i === 9 ? "90+" : String(range.min)
          const interval = i === 9 ? tick : `${tick}–${range.max}`
          const unit = count === 1 ? "directory" : "directories"
          return (
            <Button
              variant="ghost"
              size={null}
              type="button"
              key={range.min}
              aria-pressed={active}
              title={`${count} ${unit} at DR ${interval}`}
              disabled={!count && !active}
              onClick={() => change("band", active ? "" : String(range.min))}
            >
              <span className="sd-bar-space">
                <span
                  className="sd-bar"
                  style={{ height: (count / largest) * 100 + "%" }}
                >
                  {count > 0 && <span>{count}</span>}
                </span>
              </span>
              <span className="sr-only">
                {!count && "0 "}
                {unit} at DR {interval}
              </span>
              <span aria-hidden>{tick}</span>
            </Button>
          )
        })}
      </div>
      <p>
        {band
          ? `Showing DR ${band.min}–${band.max}`
          : rated.length
            ? "Select a bar to filter by rating."
            : "No current ratings for these results."}
      </p>
      <p className="sd-chart-credit">
        <Attribution />
      </p>
    </section>
  )
}

function FilterSelect({
  title,
  name,
  selected,
  values,
  change,
}: {
  title: string
  name: FilterKey
  selected?: string
  values: Record<string, string>
  change: Change
}) {
  const id = useId()
  const { "": all, ...options } = values
  return (
    <div className="sd-select">
      <Label htmlFor={id}>{title}</Label>
      <Select
        value={selected ?? "all"}
        onValueChange={(value) => change(name, value === "all" ? "" : value)}
      >
        <SelectTrigger id={id} className="w-full shadow-none">
          <SelectValue>{values[selected ?? ""]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{all}</SelectItem>
          {Object.entries(options).map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function DirectoryFilters({
  filters,
  defaultSort,
  change,
  count,
  active,
  items,
}: {
  filters: Filters
  defaultSort: DirectorySort
  change: Change
  count: number
  active: number
  items: Summary[]
}) {
  const checkboxId = useId()
  return (
    <BrowseFilterPanel
      label="Filter directories"
      buttonLabel="Filters"
      resultsHref="#browse-results"
      resultsLabel={`Show ${count} ${count === 1 ? "directory" : "directories"}`}
      activeCount={active}
    >
      <fieldset className="browse-facet">
        <legend>Sort by</legend>
        <div className="browse-sort-choices">
          {Object.entries(sortLabels).map(([value, label]) => (
            <Button
              type="button"
              variant="ghost"
              size={null}
              key={value}
              aria-pressed={(filters.sort ?? defaultSort) === value}
              onClick={() => change("sort", value === defaultSort ? "" : value)}
            >
              {label}
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="sd-selects">
        <FilterSelect
          title="Category"
          name="audience"
          values={{ "": "All categories", ...categoryLabels }}
          selected={filters.category}
          change={change}
        />
        <FilterSelect
          title="Product type"
          name="type"
          values={{ "": "All product types", ...productTypeLabels }}
          selected={productTypeSlugFromValue(filters.type)}
          change={change}
        />
        <FilterSelect
          title="Submission cost"
          name="cost"
          values={{
            "": "All prices",
            free: "Any free option",
            basic: "Free",
            freemium: "Freemium",
            paid: "Paid",
            unknown: "Unconfirmed",
          }}
          selected={filters.cost}
          change={change}
        />
        <FilterSelect
          title="Listing link"
          name="link"
          values={{ "": "All link types", ...linkLabels }}
          selected={filters.link}
          change={change}
        />
        <FilterSelect
          title="Submission method"
          name="method"
          values={{ "": "All methods", ...methodLabels }}
          selected={filters.method}
          change={change}
        />
        <FilterSelect
          title="Domain Rating"
          name="minDr"
          values={{
            "": "Any rating",
            ...Object.fromEntries(
              ratingOptions.map((n) => [n, "DR " + n + "+"]),
            ),
          }}
          selected={filters.minDr?.toString()}
          change={change}
        />
        <div className="sd-check">
          <Checkbox
            id={checkboxId}
            checked={filters.noLink}
            onCheckedChange={(checked) =>
              change("backlink", checked === true ? "no" : "")
            }
          />
          <Label htmlFor={checkboxId}>No link back required</Label>
        </div>
      </div>
      <RatingChart items={items} band={filters.band} change={change} />
    </BrowseFilterPanel>
  )
}

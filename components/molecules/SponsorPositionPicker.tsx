import { Button } from "@/components/atoms/button"
import { useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/atoms/input"
import { Checkbox } from "@/components/atoms/checkbox"
import { Radio } from "@/components/atoms/radio"
import type { PositionGroup } from "@/lib/pricing/positions"

export function SponsorPositionPicker({
  groups,
  taken,
  values,
  onChange,
  heading,
  standalone = false,
}: {
  groups: PositionGroup[]
  taken: string[]
  values: string[]
  onChange: (key: string, id: string) => void
  heading: string
  standalone?: boolean
}) {
  const [query, setQuery] = useState("")
  const [limit, setLimit] = useState(8)
  return (
    <section
      id={standalone ? undefined : "choose-positions"}
      className={
        standalone ? "space-y-3" : "member-panel scroll-mt-24 p-4 space-y-4"
      }
    >
      {!standalone && <h2>{heading}</h2>}
      {groups.map((group) => {
        const searchable = group.key === "tag" && group.options.length > 0
        const term = query.trim().toLowerCase().replace(/^#/, "")
        const matches = searchable
          ? group.options.filter((o) => o.label.toLowerCase().includes(term))
          : group.options
        const visible = searchable ? matches.slice(0, limit) : matches
        const hidden = searchable
          ? group.options.filter(
              (o) => values.includes(o.id) && !visible.includes(o),
            )
          : []
        const full =
          group.options.length > 0 &&
          group.options.every((o) => taken.includes(o.id))
        return (
          <fieldset key={group.key}>
            <legend className="mb-2 text-sm font-semibold">
              {standalone ? heading : group.title}
              {full && " · Already active"}
            </legend>
            {searchable && (
              <div className="mb-3 space-y-2">
                <div className="relative">
                  <Search
                    size={16}
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#526964]"
                  />
                  <Input
                    type="search"
                    aria-label="Search sponsorship tags"
                    placeholder="Search tags"
                    className="pl-9 border-[#cdded5] focus-visible:ring-[#267157]/20"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setLimit(8)
                    }}
                  />
                </div>
                {hidden.map((selected) => (
                  <p
                    key={selected.id}
                    className="text-sm font-medium text-[#245c4c]"
                  >
                    Selected tag · {selected.label}
                  </p>
                ))}
                {!matches.length && (
                  <p role="status" className="text-sm text-[#526964]">
                    No matching tags. Try another search.
                  </p>
                )}
              </div>
            )}
            {!group.options.length && (
              <p>Add a matching {group.key} to your listing first.</p>
            )}
            <div
              className={
                group.key === "partner" || group.key === "weekly"
                  ? "grid grid-cols-2 gap-2 lg:grid-cols-4"
                  : "grid gap-2 sm:grid-cols-2"
              }
            >
              {visible.map(({ id, label }) => {
                const busy = taken.includes(id)
                return (
                  <label
                    key={id}
                    className="flex items-center gap-2 rounded-md border border-[#d6e3db] px-3 py-2.5 text-[13px] has-checked:border-[#267157] has-checked:bg-[#edf7f1] has-focus-visible:ring-2 has-disabled:cursor-default has-disabled:bg-[#f3f5f4] cursor-pointer"
                  >
                    {standalone &&
                    group.key !== "weekly" &&
                    group.key !== "partner" ? (
                      <Checkbox
                        aria-label={label + (busy ? " · Active" : "")}
                        disabled={busy}
                        checked={values.includes(id)}
                        onCheckedChange={() => onChange(group.key, id)}
                      />
                    ) : (
                      <Radio
                        name={
                          standalone
                            ? "extra-" + group.options[0].id
                            : group.key
                        }
                        aria-label={label + (busy ? " · Active" : "")}
                        value={id}
                        disabled={busy}
                        checked={values.includes(id)}
                        onChange={() => onChange(group.key, id)}
                      />
                    )}
                    <span className="min-w-0 wrap-anywhere">
                      {group.key === "weekly" || group.key === "partner" ? (
                        <>
                          <strong className="block">
                            {group.key === "weekly"
                              ? "Card " + label.split(" · ")[0]
                              : label
                                  .split(" · ")[0]
                                  .replace("After ", "After product ")}
                          </strong>
                          <span className="block text-xs text-[#526964]">
                            {label.split(" · ")[1]}
                          </span>
                        </>
                      ) : (
                        label
                      )}
                      {busy && (
                        <span className="block text-xs text-[#526964]">
                          Active
                        </span>
                      )}
                    </span>
                  </label>
                )
              })}
            </div>
            {searchable && matches.length > limit && (
              <Button
                variant="ghost"
                size="auto"
                type="button"
                className="member-link mt-3"
                onClick={() => setLimit((n) => n + 8)}
              >
                Show more tags
              </Button>
            )}
          </fieldset>
        )
      })}
    </section>
  )
}

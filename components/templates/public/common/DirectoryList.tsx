"use client"

import { Input } from "@/components/atoms/input"
import { Checkbox } from "@/components/atoms/checkbox"
import { Button } from "@/components/atoms/button"
import Link from "next/link"
import { useRef, useState, type ReactNode } from "react"
import { Hash, Search } from "lucide-react"
import {
  alternativePath,
  categoryPath,
  platformPath,
  productTypePath,
  tagPath,
} from "@/lib/routes"
import { pluralize } from "@/lib/pluralize"
import styles from "../categories/category-directory.module.css"

const directories = {
  categories: { singular: "category", path: categoryPath },
  tags: { singular: "tag", path: tagPath },
  alternatives: { singular: "alternative", path: alternativePath },
  platforms: { singular: "platform", path: platformPath },
  "product types": { singular: "product type", path: productTypePath },
}
export type DirectoryKind = keyof typeof directories

export type DirectoryEntry = {
  slug: string
  name: string
  description?: string | null
  count: number
  icon?: ReactNode
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

export function DirectoryList({
  entries,
  kind,
  offset = 0,
  pageSize = 50,
}: {
  entries: DirectoryEntry[]
  kind: DirectoryKind
  offset?: number
  pageSize?: number
}) {
  const isTag = kind === "tags"
  const { singular, path } = directories[kind]
  const listId = singular.replace(" ", "-") + "-list"
  const paginate = isTag || kind === "alternatives"
  const [limit, setLimit] = useState(pageSize)
  const [query, setQuery] = useState("")
  const [withProducts, setWithProducts] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const start = query ? 0 : offset
  const terms = normalize(query).split(/\s+/)
  const visible = entries.filter((entry) => {
    if (withProducts && !entry.count) return false
    const text = normalize(
      [entry.name, entry.slug, entry.description].join(" "),
    )
    return terms.every((term) => text.includes(term))
  })

  return (
    <>
      <label className={styles.search}>
        <Search size={18} aria-hidden />
        <Input
          ref={field}
          type="search"
          aria-label={`Search ${kind}`}
          aria-controls={listId}
          autoComplete="off"
          placeholder={`Search ${kind}…`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setLimit(pageSize)
          }}
        />
      </label>
      <section
        className={styles.directory}
        aria-label={`${singular[0].toUpperCase()}${singular.slice(1)} directory`}
      >
        <div className={styles.toolbar}>
          <p role="status">
            {visible.length.toLocaleString("en-US")}{" "}
            {visible.length === 1 ? singular : kind}
          </p>
          {!isTag && entries.length > 0 && (
            <label className={styles.filter}>
              <Checkbox
                checked={withProducts}
                onCheckedChange={(checked) => setWithProducts(checked === true)}
              />
              With products
            </label>
          )}
        </div>
        <ul id={listId} className={styles.list}>
          {(paginate ? visible.slice(start, start + limit) : visible).map(
            (entry) => (
              <li key={entry.slug}>
                <Link href={path(entry.slug)} className={styles.row}>
                  <span aria-hidden="true" className={styles.icon}>
                    {entry.icon ?? <Hash size={20} />}
                  </span>
                  <span className={styles.copy}>
                    <strong>{entry.name}</strong>
                    {entry.description && <span>{entry.description}</span>}
                  </span>
                  <span className={styles.count}>
                    <b>{entry.count.toLocaleString("en-US")}</b>
                    <small>{pluralize(entry.count, "product")}</small>
                  </span>
                </Link>
              </li>
            ),
          )}
        </ul>
        {paginate && visible.length > start + limit && (
          <div className={styles.more}>
            <Button
              variant="ghost"
              size={null}
              type="button"
              aria-controls={listId}
              onClick={() => setLimit(limit + pageSize)}
            >
              Load more {kind}
            </Button>
          </div>
        )}
        {!visible.length && (
          <div className={styles.empty}>
            <h2>{entries.length ? `No matching ${kind}` : `No ${kind} yet`}</h2>
            {entries.length > 0 && (
              <Button
                variant="ghost"
                size={null}
                type="button"
                onClick={() => {
                  setQuery("")
                  setWithProducts(false)
                  field.current?.focus()
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
      </section>
    </>
  )
}

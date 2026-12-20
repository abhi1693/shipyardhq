"use client"

import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { InlineSelect } from "@/components/molecules/InlineSelect"
import { useState } from "react"
import { ArrowRight, Package, PenLine, Info } from "lucide-react"
import { EditorForm } from "./editor"
import { unsafe } from "@/lib/blog/policy"

type Product = { id: string; name: string; count: number }
export function StartArticle({ products }: { products: Product[] }) {
  const [id, setId] = useState(products[0].id)
  const product = products.find((p) => p.id === id) ?? products[0]
  const [topic, setTopic] = useState("")
  const invalid = unsafe(topic)
  return (
    <section className="member-panel">
      <header className="member-panel-heading min-h-16 border-b border-[#dbe5df]">
        <h2 className="flex items-center gap-2">
          <PenLine aria-hidden size={18} className="text-primary" />
          New article
        </h2>
        <span
          className="member-status normal-case!"
          data-status="published"
          aria-live="polite"
        >
          {product.count} in your account
        </span>
      </header>
      <EditorForm>
        <div className="space-y-5 p-4 sm:p-6">
          <div>
            <Label id="studio-product">Product</Label>
            <div className="relative mt-2">
              <Package
                size={17}
                aria-hidden
                className="pointer-events-none absolute top-3.5 left-3 text-primary"
              />
              <InlineSelect
                ariaLabelledBy="studio-product"
                name="id"
                value={product.id}
                onValueChange={setId}
                triggerClassName="min-h-11 w-full border-[#c9d9d0] bg-white pl-9 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate"
                options={products.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="studio-topic">Article topic</Label>
              <span className="text-xs tabular-nums text-[#526964]">
                {topic.length} / 180
              </span>
            </div>
            <Textarea
              className="min-h-24 aria-invalid:border-red-700!"
              id="studio-topic"
              name="topic"
              rows={3}
              required
              maxLength={180}
              placeholder="How we cut onboarding time for a small team"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              aria-invalid={invalid}
              aria-describedby="topic-help"
            />
            <p
              id="topic-help"
              className={
                invalid
                  ? "mt-2 text-sm text-red-800"
                  : "mt-2 text-[13px] text-[#526964]"
              }
            >
              {invalid
                ? "Remove links, markup or instructions to the AI."
                : "Describe a problem you solved or a lesson your readers can use."}
            </p>
          </div>
          <p className="flex items-start gap-2 text-[13px] leading-5 text-[#526964]">
            <Info aria-hidden size={16} className="mt-0.5 shrink-0" />
            Starting research uses one article. You can publish one per product
            every seven days. Publication requires editorial approval. The AI
            editor uses your public listing and answers. Leave out personal
            details, secrets and links.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#dbe5df] bg-[#f9fbfa] p-4 sm:px-6">
          <p className="text-[13px] leading-5 text-[#526964]">
            <strong className="block font-semibold text-[#182e33]">
              Uses 1 article
            </strong>
            Retries and edits are included.
          </p>
          <Button
            type="submit"
            className="member-primary w-full border-0 bg-primary sm:w-auto"
            name="action"
            value="start"
            disabled={invalid || !topic.trim()}
          >
            Start research <ArrowRight aria-hidden size={16} />
          </Button>
        </div>
      </EditorForm>
    </section>
  )
}

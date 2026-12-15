"use client"

import { Textarea } from "@/components/atoms/textarea"
import { Button } from "@/components/atoms/button"
import { useState } from "react"
import dynamic from "next/dynamic"
import { Award, Copy, Download, Link2, QrCode } from "lucide-react"
import { toast } from "sonner"
import CopyButton from "@/components/molecules/CopyButton"
import { productPath } from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

const BadgeDialog = dynamic(
  () => import("@/components/molecules/ProductBadgeCelebrationDialog"),
)

export function ListingShare({
  name,
  slug,
  tagline,
}: {
  name: string
  slug: string
  tagline: string
}) {
  const path = productPath(slug)
  const url = new URL(path, siteConfig.url)
  const [post, setPost] = useState(`${name} — ${tagline}\n\n${url.href}`)
  const [badge, setBadge] = useState(false)
  const [downloading, setDownloading] = useState(false)

  async function downloadQr() {
    setDownloading(true)
    try {
      const { urlQrSvg } = await import("@/lib/tools/qr-code")
      const href = URL.createObjectURL(
        new Blob([urlQrSvg(url)], { type: "image/svg+xml" }),
      )
      const link = document.createElement("a")
      link.href = href
      link.download = `${slug}-listing.svg`
      link.click()
      setTimeout(() => URL.revokeObjectURL(href), 1000)
    } catch {
      toast.error("Couldn’t download the QR code. Please try again.")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className="member-panel">
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">
            Share listing
          </h2>
          <CopyButton
            text={url.href}
            className="rounded-md text-primary shadow-none"
          >
            <Copy aria-hidden />
            Copy link
          </CopyButton>
        </div>
        <a
          href={path}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-2 text-sm wrap-anywhere text-primary hover:underline"
        >
          <Link2 aria-hidden size={16} className="mt-0.5 shrink-0" />
          {url.host + path}
        </a>
        <div className="grid gap-2">
          <label htmlFor="listing-post" className="text-sm font-medium">
            Post text
          </label>
          <Textarea
            id="listing-post"
            value={post}
            onChange={(e) => setPost(e.target.value)}
            rows={5}
            className="min-h-28 resize-y rounded-md border border-[#c9d9d0] bg-[#f7faf8] p-3 text-base leading-6 wrap-anywhere sm:text-sm"
          />
          <CopyButton
            text={post}
            disabled={!post.trim()}
            size="default"
            variant="default"
            className="h-10 rounded-md bg-[#245c4c] text-white shadow-none"
          >
            <Copy aria-hidden />
            Copy post
          </CopyButton>
        </div>
      </div>
      <div className="grid divide-y border-t text-left text-sm font-medium">
        <Button
          variant="ghost"
          size="auto"
          type="button"
          onClick={() => setBadge(true)}
          className="flex min-h-12 cursor-pointer justify-start rounded-none whitespace-normal items-center gap-3 px-5 py-3 text-primary hover:bg-accent"
        >
          <Award size={18} aria-hidden />
          Get listing badge
        </Button>
        <Button
          variant="ghost"
          size="auto"
          type="button"
          onClick={downloadQr}
          disabled={downloading}
          className="flex min-h-12 cursor-pointer justify-start rounded-none whitespace-normal items-center gap-3 px-5 py-3 text-primary hover:bg-accent"
        >
          <QrCode size={18} aria-hidden />
          {downloading ? "Preparing QR code…" : "Download listing QR code"}
          <Download aria-hidden size={15} className="ml-auto" />
        </Button>
      </div>
      {badge && (
        <BadgeDialog open onOpenChange={setBadge} productPublicPath={path} />
      )}
    </section>
  )
}

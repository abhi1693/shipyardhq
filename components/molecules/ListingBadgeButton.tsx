"use client"

import { useId, useState } from "react"
import { Award, Check } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"
import { Image } from "@/components/atoms/image"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import CopyButton from "@/components/molecules/CopyButton"
import { productPath } from "@/lib/routes"
import { siteConfig } from "@/lib/siteConfig"

export function ListingBadgeButton({
  slug,
  celebrate = false,
  variant = "outline",
  className,
}: {
  slug: string
  celebrate?: boolean
  variant?: "outline" | "ghost"
  className: string
}) {
  const [justLaunched, setJustLaunched] = useState(celebrate)
  const [theme, setTheme] = useState("light")
  const codeId = useId()
  const badgePath = `/api/embed/products/${encodeURIComponent(slug)}?theme=${theme}`
  const destination = new URL(productPath(slug), siteConfig.url)
  const embed = `<a href="${destination.href}" target="_blank" rel="noopener">
  <img src="${new URL(badgePath, siteConfig.url).href}" alt="Featured on ${siteConfig.name}" width="250" style="max-width:100%;height:auto" />
</a>`

  function onOpenChange(open: boolean) {
    if (open || !justLaunched) return
    setJustLaunched(false)
    const url = new URL(window.location.href)
    url.searchParams.delete("celebrate")
    window.history.replaceState(null, "", url.href)
  }

  return (
    <Dialog defaultOpen={celebrate} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="auto"
          variant={variant}
          className={className}
        >
          <Award aria-hidden />
          Get listing badge
        </Button>
      </DialogTrigger>
      <DialogContent className="gap-5 text-[#182e33]">
        <DialogHeader>
          <DialogTitle>
            {justLaunched ? "Your listing is live" : "Listing badge"}
          </DialogTitle>
          <DialogDescription className="text-[#526964]">
            Paste the code into your site to link to your {siteConfig.name}{" "}
            listing.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div role="group" aria-label="Badge theme" className="flex gap-2">
            {(["light", "dark"] as const).map((option) => (
              <Button
                key={option}
                type="button"
                variant="outline"
                aria-pressed={option === theme}
                onClick={() => setTheme(option)}
                className="min-w-0 flex-1 capitalize aria-pressed:border-[#245c4c] aria-pressed:bg-[#edf5f0] aria-pressed:text-[#245c4c]"
              >
                {option === theme && <Check aria-hidden />}
                {option}
              </Button>
            ))}
          </div>
          <div className="grid place-items-center rounded-md border bg-[#f7faf8] p-4">
            <Image
              src={badgePath}
              alt={`${siteConfig.name} badge preview`}
              width={502}
              height={164}
              className="h-auto w-full max-w-[250px]"
              loading="eager"
              unoptimized
            />
          </div>
        </div>
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor={codeId}>Embed code</Label>
            <CopyButton
              key={theme}
              text={embed}
              label="Copy code"
              variant="default"
              className="h-9 bg-[#245c4c] text-white"
            />
          </div>
          <Textarea
            id={codeId}
            readOnly
            value={embed}
            onFocus={(event) => event.currentTarget.select()}
            className="h-28 resize-none font-mono text-xs leading-5 break-all"
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

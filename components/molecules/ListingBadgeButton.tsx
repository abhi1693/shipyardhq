"use client"

import { useId, useState } from "react"
import { Award, Check, Circle, Copy, Download, Moon, Sun } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { cn } from "@/lib/utils"

const themes = [
  {
    id: "light",
    label: "Light",
    Icon: Sun,
    card: "border-[#e1ebe6]! bg-[#f4f8f6] text-[#1c4239] hover:bg-[#edf5f0]",
    check: "bg-[#245c4c] text-white",
  },
  {
    id: "dark",
    label: "Dark",
    Icon: Moon,
    card: "border-[#152328]! bg-[#152328] text-white hover:bg-[#1d3036] hover:text-white",
    check: "bg-[#9be5c3] text-[#152328]",
  },
] as const

type Theme = (typeof themes)[number]["id"]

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
  const [theme, setTheme] = useState<Theme>("light")
  const codeId = useId()
  const badgePath = (id: Theme) =>
    `/api/embed/products/${encodeURIComponent(slug)}?theme=${id}`
  const destination = new URL(productPath(slug), siteConfig.url)
  const embed = `<a href="${destination.href}"
   target="_blank" rel="noopener">
  <img src="${new URL(badgePath(theme), siteConfig.url).href}"
    alt="Featured on ${siteConfig.name}" width="250" height="82"
    style="max-width:100%;height:auto" />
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
      <DialogContent className="grid-cols-1 grid-rows-[auto_auto_minmax(5.5rem,1fr)_auto] gap-3 bg-white p-4 text-[#182e33] [--border:#dbe5df] sm:max-w-[40rem] sm:gap-5 sm:p-6">
        <DialogHeader className="gap-1">
          <DialogTitle className="text-xl tracking-tight">
            {justLaunched ? "Your listing is live" : "Listing badge"}
          </DialogTitle>
          <DialogDescription className="text-[#526964]">
            Link to your listing from your site.
          </DialogDescription>
        </DialogHeader>
        <div
          role="group"
          aria-label="Badge theme"
          className="grid gap-2 min-[540px]:grid-cols-2 sm:gap-4"
        >
          {themes.map(({ id, label, Icon, card, check }) => (
            <Button
              key={id}
              type="button"
              variant="ghost"
              size="auto"
              aria-pressed={theme === id}
              onClick={() => setTheme(id)}
              className={cn(
                "min-w-0 flex-col items-stretch gap-2 border-2 px-3 pt-2 pb-3 transition-colors aria-pressed:border-[#27715b]! sm:gap-4 sm:px-4 sm:pt-3 sm:pb-5",
                card,
              )}
            >
              <span className="flex items-center gap-2 font-semibold">
                <Icon aria-hidden />
                {label}
                {theme === id ? (
                  <Check
                    aria-hidden
                    className={cn(
                      "ml-auto size-[18px] rounded-full p-0.5",
                      check,
                    )}
                    strokeWidth={3}
                  />
                ) : (
                  <Circle
                    aria-hidden
                    className="ml-auto size-[18px] opacity-65"
                    strokeWidth={1.5}
                  />
                )}
              </span>
              <Image
                src={badgePath(id)}
                alt=""
                width={502}
                height={164}
                className="mx-auto h-auto w-full max-w-[250px]"
                loading="eager"
                unoptimized
              />
            </Button>
          ))}
        </div>
        <div className="flex min-h-0 flex-col gap-2">
          <Label htmlFor={codeId} className="font-semibold">
            Embed code
          </Label>
          <Textarea
            id={codeId}
            readOnly
            value={embed}
            rows={6}
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
            className="max-h-60 resize-none bg-[#f7faf8] font-(family-name:--font-mono) text-xs leading-[18px] break-all text-[#39534c] shadow-none md:text-xs"
          />
        </div>
        <DialogFooter className="grid grid-cols-2 gap-2 sm:flex">
          <Button
            asChild
            variant="outline"
            className="h-10 gap-1.5 bg-white px-2 text-[13px] text-[#245c4c] hover:bg-[#edf5f0] sm:px-4 sm:text-sm"
          >
            <a href={badgePath(theme)} download={`${slug}-${theme}-badge.svg`}>
              <Download aria-hidden />
              Download SVG
            </a>
          </Button>
          <CopyButton
            key={theme}
            text={embed}
            variant="default"
            size="default"
            className="h-10 gap-1.5 bg-[#245c4c] px-2 text-[13px] text-white sm:min-w-32 sm:px-4 sm:text-sm"
          >
            <Copy aria-hidden />
            Copy code
          </CopyButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

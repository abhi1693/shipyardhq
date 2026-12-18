"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { ListChecks, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Textarea } from "@/components/atoms/textarea"
import { Checkbox } from "@/components/atoms/checkbox"
import { Label } from "@/components/atoms/label"
import { Image } from "@/components/atoms/image"
import { categoryLabels, methodLabels } from "@/lib/directories/catalog"
import { directoryPath, memberProductSubmissionsPath } from "@/lib/routes"
import { getProductTypeMeta } from "@/lib/product-types/models"
import {
  defaults,
  exclusion,
  rankDestinations,
  recommendedDirectories,
  requirements,
  confirmedRequirements,
  type Destination,
  type Preferences,
} from "@/lib/submissions/selection"
import type { CampaignOptions } from "@/lib/submissions/campaigns"
import type { StartInput } from "@/lib/submissions/input"
import { InboxSection, useInboxEditor } from "./CampaignInbox"
import {
  Check,
  Choice,
  Identity,
  SubmissionHeader,
  muted,
  type Result,
} from "./Parts"

function Requirements({ item }: { item: Destination }) {
  return (
    <span className="text-sm">
      {item.method === "account"
        ? "Account required"
        : item.instructionsOnly
          ? "Follow guide"
          : methodLabels[item.method]}
      {item.reciprocal === "required" && (
        <span className="ml-2 font-medium text-[#81560e]">Link or badge</span>
      )}
    </span>
  )
}

function ProductSummary({ profile }: Pick<CampaignOptions, "profile">) {
  const media = [profile.bannerImage, ...profile.screenshots].filter(
    (url): url is string => !!url,
  )
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Identity name={profile.name} logo={profile.logo}>
          <p className="font-normal text-[#526964]">{profile.websiteUrl}</p>
        </Identity>
        {media.length > 0 && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {media.map((src, i) => (
              <Image
                key={i}
                src={src}
                alt={"Product image " + (i + 1)}
                width={88}
                height={52}
                className="h-13 w-22 rounded border object-contain"
              />
            ))}
          </div>
        )}
      </div>
      <p className={muted}>
        {[
          getProductTypeMeta(profile.type)?.label,
          profile.category,
          profile.pricingModel.replace("_", " "),
          ...profile.platforms,
          ...profile.keywords,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </>
  )
}

function DirectoryReview({ selected }: { selected: Destination[] }) {
  return (
    <div className="divide-y border-y">
      {selected.map((item) => (
        <div key={item.slug} className="space-y-2 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Identity name={item.name} logo={item.logo} />
            <Requirements item={item} />
          </div>
          <p className={muted}>{item.eligibility}</p>
          <p className="text-sm">
            {item.priceNote}{" "}
            <Link
              href={directoryPath(item.slug)}
              className="member-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read guide
            </Link>
          </p>
        </div>
      ))}
    </div>
  )
}

export default function CampaignBuilder({
  profile,
  version,
  requestId,
  canStoreInbox,
  items,
  startAction,
}: CampaignOptions & {
  startAction: (input: StartInput) => Promise<Result>
}) {
  const router = useRouter()
  const inboxEditor = useInboxEditor()
  const [prefs, setPrefs] = useState<Preferences>(defaults)
  const rows = rankDestinations(profile, items, prefs)
  const available = rows.filter((row) => !row.reason).map((row) => row.item)
  const [picks, setPicks] = useState(() => ({
    automatic: new Set(recommendedDirectories(rows).map((item) => item.slug)),
    manual: new Set<string>(),
  }))
  const automatic = prefs.mode === "automatic"
  const choices = picks[prefs.mode]
  const selected = available.filter((item) => choices.has(item.slug))
  const required = requirements(selected)
  const ready = confirmedRequirements(required, prefs)
  const [query, setQuery] = useState("")
  const [review, setReview] = useState(false)
  const [tagline, setTagline] = useState(profile.tagline)
  const [description, setDescription] = useState(profile.description)
  const [confirmed, setConfirmed] = useState(false)
  const [pending, run] = useTransition()
  const [error, setError] = useState("")
  const path = memberProductSubmissionsPath(profile.slug)
  const visible = rows.filter(({ item }) =>
    [item.name, item.domain, categoryLabels[item.category]]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const validCopy =
    tagline.trim() &&
    description.trim() &&
    tagline.length <= 240 &&
    description.length <= 10000
  function toggle(slug: string) {
    setPicks((current) => {
      const updated = new Set(current[prefs.mode])
      if (updated.has(slug)) updated.delete(slug)
      else updated.add(slug)
      return { ...current, [prefs.mode]: updated }
    })
  }
  function changeMinimumDr(minimumDr: number) {
    setPrefs({ ...prefs, minimumDr })
    // Lowering a threshold must never repopulate a previously cleared choice.
    const eligible = new Set(
      items
        .filter((item) => !exclusion(profile, item, { minimumDr }))
        .map((item) => item.slug),
    )
    const retain = (current: Set<string>) =>
      new Set([...current].filter((slug) => eligible.has(slug)))
    setPicks((current) => ({
      automatic: retain(current.automatic),
      manual: retain(current.manual),
    }))
  }
  function step(value: boolean) {
    inboxEditor.close()
    setReview(value)
    setPrefs({ ...prefs, allowAccounts: false, allowLinks: false })
    setConfirmed(false)
    setError("")
    document.getElementById("member-content")?.focus()
    window.scrollTo(0, 0)
  }
  function submit() {
    if (!confirmed || !ready || !selected.length || !validCopy || pending)
      return
    const inbox = inboxEditor.read()
    if (inboxEditor.open && !inbox) return
    run(async () => {
      setError("")
      try {
        const result = await startAction({
          requestId,
          productVersion: version,
          tagline,
          description,
          preferences: prefs,
          destinations: selected.map(({ slug, version }) => ({
            slug,
            version,
          })),
          confirmed: true,
          ...(inbox && { inbox }),
        })
        if (result.error !== null) return setError(result.error)
        inboxEditor.close()
        router.replace(path + "?campaign=" + result.id)
      } catch {
        setError("Connection interrupted. Try again to recover your campaign.")
      }
    })
  }
  const count =
    selected.length +
    " " +
    (selected.length === 1 ? "directory" : "directories")
  return (
    <>
      <SubmissionHeader
        product={profile}
        title={review ? "Review campaign" : "Choose directories"}
        building
      >
        <span className={muted}>Step {review ? 2 : 1} of 2</span>
      </SubmissionHeader>
      {!review ? (
        <>
          <section className="member-panel mb-4 space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex gap-1 rounded-md bg-[#edf3f0] p-1"
                role="group"
                aria-label="Selection method"
              >
                {(["automatic", "manual"] as const).map((mode) => {
                  const Icon =
                    mode === "automatic" ? SlidersHorizontal : ListChecks
                  return (
                    <Button
                      type="button"
                      key={mode}
                      variant="ghost"
                      size="sm"
                      aria-pressed={mode === prefs.mode}
                      className="aria-pressed:border-[#cbded8] aria-pressed:bg-white aria-pressed:text-primary"
                      onClick={() => setPrefs({ ...prefs, mode })}
                    >
                      <Icon aria-hidden />
                      {mode === "automatic" ? "Automatic" : "Manual"}
                    </Button>
                  )
                })}
              </div>
              <Choice
                label="Minimum domain rating"
                value={String(prefs.minimumDr)}
                options={[0, 30, 40, 50, 60, 70, 80, 90].map((n) => [
                  String(n),
                  n ? "DR " + n + "+" : "Any DR",
                ])}
                onChange={(s) => changeMinimumDr(Number(s))}
              />
            </div>
            <p className={muted}>
              {automatic
                ? "Start with suggested free listings. Add or remove any available directory."
                : "Choose free listings for your product. Open a guide to check eligibility."}
            </p>
          </section>
          <section className="member-panel">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <h2 className="font-semibold" aria-live="polite">
                {selected.length} of {available.length} selected
              </h2>
              <Input
                type="search"
                aria-label="Search directories"
                placeholder="Search directories"
                className="sm:max-w-64"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {!available.length && (
              <p role="status" className="border-b bg-[#f4f8f5] p-4 text-sm">
                {prefs.minimumDr
                  ? "No directories available at this rating. Try a lower minimum DR."
                  : "No free directories are available for this product. Check the reasons below."}
              </p>
            )}
            <div className="divide-y">
              {visible.map(({ item, reason }) => {
                const checked = !reason && choices.has(item.slug)
                return (
                  <div
                    key={item.slug}
                    className={
                      "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 lg:grid-cols-[auto_minmax(0,1fr)_minmax(12rem,0.85fr)_4.5rem] " +
                      (checked ? "bg-[#f4faf6]" : "")
                    }
                  >
                    <Checkbox
                      className="relative after:absolute after:-inset-2 enabled:cursor-pointer enabled:border-[#758c86] enabled:hover:border-primary"
                      checked={checked}
                      aria-label={"Select " + item.name}
                      aria-describedby={"terms-" + item.slug}
                      disabled={!!reason}
                      onCheckedChange={() => toggle(item.slug)}
                    />
                    <Link
                      href={directoryPath(item.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 hover:text-primary"
                    >
                      <Identity name={item.name} logo={item.logo}>
                        <p className="text-xs font-normal text-[#526964]">
                          {categoryLabels[item.category]}
                        </p>
                      </Identity>
                    </Link>
                    <div
                      id={"terms-" + item.slug}
                      className="col-span-2 col-start-2 row-start-2 text-sm lg:col-auto lg:row-auto"
                    >
                      {reason ? (
                        <span className="text-[#526964]">{reason}</span>
                      ) : (
                        <Requirements item={item} />
                      )}
                    </div>
                    <span className="col-start-3 row-start-1 text-right text-sm font-medium tabular-nums lg:col-auto lg:row-auto">
                      DR {item.rating === null ? "—" : Math.round(item.rating)}
                      {item.stale ? "*" : ""}
                    </span>
                  </div>
                )
              })}
              {!visible.length && (
                <p role="status" className="p-5 text-sm">
                  No directories match your search.
                </p>
              )}
            </div>
          </section>
          {items.some((item) => item.stale) && (
            <p className="mt-2 text-xs text-[#526964]">
              * Ratings older than 14 days are excluded when you set a minimum
              DR.
            </p>
          )}
        </>
      ) : (
        <section className="member-panel space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="font-semibold">Product details</h2>
            <p className={muted}>
              Edits apply only to this campaign. Keep passwords and private
              contact details out of the copy.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              value={tagline}
              maxLength={240}
              onChange={(e) => {
                setTagline(e.target.value)
                setConfirmed(false)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              className="max-h-60 min-h-28"
              value={description}
              maxLength={10000}
              onChange={(e) => {
                setDescription(e.target.value)
                setConfirmed(false)
              }}
            />
          </div>
          {!validCopy && (
            <p role="alert" className="text-sm text-red-800">
              Enter a tagline of up to 240 characters and a description of up to
              10,000 characters.
            </p>
          )}
          <ProductSummary profile={profile} />
          <InboxSection
            editor={inboxEditor}
            canStoreInbox={canStoreInbox}
            pending={pending}
          />
          <DirectoryReview selected={selected} />
          {required.accounts && (
            <Check
              id="accounts"
              checked={prefs.allowAccounts}
              onChange={(allowAccounts) =>
                setPrefs({ ...prefs, allowAccounts })
              }
            >
              Include directories that require an account.
            </Check>
          )}
          {required.links && (
            <Check
              id="links"
              checked={prefs.allowLinks}
              onChange={(allowLinks) => setPrefs({ ...prefs, allowLinks })}
            >
              I can add the required links or badges to my website.
            </Check>
          )}
          <Check id="confirm" checked={confirmed} onChange={setConfirmed}>
            I’ve reviewed the listing and free submission requirements for{" "}
            {count}.
          </Check>
        </section>
      )}
      <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-t bg-[#f7faf8] py-3">
        {error && (
          <p role="alert" className="basis-full text-sm text-red-800">
            {error}
          </p>
        )}
        {review ? (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => step(false)}
          >
            Edit selection
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href={path}>Cancel</Link>
          </Button>
        )}
        {review ? (
          <Button
            className="member-primary"
            disabled={!confirmed || !ready || !validCopy}
            pending={pending}
            onClick={submit}
          >
            Save campaign
          </Button>
        ) : (
          <Button
            className="member-primary"
            disabled={!selected.length}
            onClick={() => step(true)}
          >
            Review selection ({selected.length})
          </Button>
        )}
      </div>
    </>
  )
}

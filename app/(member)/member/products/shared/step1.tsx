"use client"

import {
  NAME_MAX_CHARS,
  TAGLINE_MAX_CHARS,
  platformsForType,
} from "@/lib/productWizard/constants"

import { useFormContext, useWatch } from "react-hook-form"
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import {
  ChevronDown,
  Check,
  Globe,
  Code,
  Laptop,
  Info,
  LoaderCircle,
  Monitor,
  Puzzle,
  Search,
  Smartphone,
  Sparkles,
  Tags,
  Terminal,
  type LucideIcon,
} from "lucide-react"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/atoms/form"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select"
import { Checkbox } from "@/components/atoms/checkbox"
import {
  parseKeywords,
  cleanWebsiteUrlInput,
  productWebsiteInputError,
} from "@/lib/productWizard/transform"

import { partialProductSchema } from "@/lib/productWizard/schema"
import type { ProductAutofillSuggestion } from "@/lib/productWizard/autofill"
import { DescriptionSuggestion } from "@/components/molecules/DescriptionSuggestion"
import { MarkdownEditor } from "@/components/molecules/MarkdownEditor"
import { CategoryIcon } from "@/components/molecules/CategoryIcons"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/atoms/tooltip"
import { KeywordsInput } from "@/components/molecules/KeywordsInput"
import { DraftFormSection } from "@/components/pages/products/_components/DraftFormSection"
import { PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS } from "@/components/pages/products/_shared/dropdownStyles"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog"
import { ScrollArea } from "@/components/atoms/scroll-area"

const PLATFORM_LABELS: Record<string, string> = {
  web: "Web",
  ios: "iOS",
  android: "Android",
  mac: "Mac",
  windows: "Windows",
  linux: "Linux",
  chrome_extension: "Chrome Extension",
  firefox_extension: "Firefox Extension",
}

const PLATFORM_ICONS: Record<string, LucideIcon> = {
  web: Globe,
  ios: Smartphone,
  android: Smartphone,
  mac: Laptop,
  windows: Monitor,
  linux: Terminal,
  chrome_extension: Puzzle,
  firefox_extension: Puzzle,
}

const PRODUCT_TYPE_OPTIONS: { v: string; l: string; Icon: LucideIcon }[] = [
  { v: "saas", l: "SaaS", Icon: Globe },
  { v: "browser_extension", l: "Browser Extension", Icon: Puzzle },
  { v: "mobile_app", l: "Mobile App", Icon: Smartphone },
  { v: "desktop_app", l: "Desktop App", Icon: Monitor },
  { v: "api", l: "API", Icon: Terminal },
  { v: "open_source", l: "Open Source", Icon: Code },
  { v: "other", l: "Other", Icon: Globe },
]

const INFO_TRIGGER_CLASS =
  "inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"

type Props = {
  categories: { id: string; name: string; icon?: string | null }[]
  platforms: readonly string[]
  lockWebsiteUrl?: boolean
  enableAutofill?: boolean
  onAutofillChange?: (busy: boolean) => void
  part?: "details" | "category"
  initialImport?: boolean
}

export default function Step1({
  categories,
  platforms,
  lockWebsiteUrl,
  enableAutofill,
  onAutofillChange,
  part,
  initialImport,
}: Props) {
  const form = useFormContext()
  const [importMessage, setImportMessage] = useState("")
  const [questionsFor, setQuestionsFor] = useState("")
  const [autofilling, setAutofilling] = useState(false)
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
  const [categoryQuery, setCategoryQuery] = useState("")
  const productType = useWatch({
    control: form.control,
    name: "type",
  }) as string | undefined
  const selectedPlatforms = useWatch({
    control: form.control,
    name: "platforms",
  }) as string[] | undefined
  const primaryCategoryId = useWatch({
    control: form.control,
    name: "categoryId",
  }) as string | undefined
  const selectedCategoryIdsRaw = useWatch({
    control: form.control,
    name: "categoryIds",
  }) as string[] | undefined
  const selectedCategoryIds = useMemo(() => {
    if (
      Array.isArray(selectedCategoryIdsRaw) &&
      selectedCategoryIdsRaw.length
    ) {
      return selectedCategoryIdsRaw
    }
    return primaryCategoryId ? [primaryCategoryId] : []
  }, [primaryCategoryId, selectedCategoryIdsRaw])
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const selectedCategories = useMemo(
    () =>
      selectedCategoryIds
        .map((categoryId) => categoryById.get(categoryId))
        .filter(
          (
            category,
          ): category is { id: string; name: string; icon?: string | null } =>
            Boolean(category),
        ),
    [categoryById, selectedCategoryIds],
  )
  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase()
    if (!q) return categories
    return categories.filter((category) =>
      category.name.toLowerCase().includes(q),
    )
  }, [categories, categoryQuery])

  const allowedPlatforms = platformsForType(productType ?? "")
  const visiblePlatforms = useMemo(() => {
    if (!allowedPlatforms) return platforms
    return platforms.filter((p) => allowedPlatforms.includes(p))
  }, [allowedPlatforms, platforms])

  useEffect(() => {
    if (!allowedPlatforms) return
    const current = Array.isArray(selectedPlatforms) ? selectedPlatforms : []
    const next = current.filter((p) => allowedPlatforms.includes(p))
    if (next.length !== current.length) {
      form.setValue("platforms", next, {
        shouldDirty: true,
        shouldValidate: true,
      })
    }
  }, [allowedPlatforms, form, selectedPlatforms])

  useEffect(() => {
    if (selectedCategoryIdsRaw?.length || !primaryCategoryId) return
    form.setValue("categoryIds", [primaryCategoryId], {
      shouldDirty: false,
      shouldValidate: false,
    })
  }, [form, primaryCategoryId, selectedCategoryIdsRaw?.length])

  const importStarted = useRef(false)
  const importWebsite = useEffectEvent(() => {
    if (!importStarted.current) void handleAutofill(true)
  })
  useEffect(() => {
    if (!initialImport) return
    const timer = window.setTimeout(() => importWebsite(), 0)
    return () => window.clearTimeout(timer)
  }, [initialImport])

  function checkWebsitePath(value: string) {
    if (lockWebsiteUrl) return true
    const message = productWebsiteInputError(value)
    if (!message) return true
    form.setError("websiteUrl", { message })
    return false
  }

  async function handleAutofill(automatic = false) {
    importStarted.current = true
    const raw = String(form.getValues("websiteUrl") ?? "").trim()
    const currentUrl = cleanWebsiteUrlInput(raw)
    if (!currentUrl) {
      onAutofillChange?.(false)
      setImportMessage("Enter a website first.")
      return
    }
    if (!checkWebsitePath(raw)) return

    if (!lockWebsiteUrl)
      form.setValue("websiteUrl", currentUrl, {
        shouldDirty: true,
        shouldValidate: true,
      })

    onAutofillChange?.(true)
    setImportMessage("")
    setAutofilling(true)
    try {
      const response = await fetch("/api/products/autofill", {
        method: "POST",
        signal: AbortSignal.timeout(20000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: currentUrl,
          categories: categories.slice(0, 64).map((c) => c.name),
        }),
      })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Unable to auto-fill from this URL")
      }

      const suggestion = payload?.suggestion as
        ProductAutofillSuggestion | undefined
      if (currentUrl !== cleanWebsiteUrlInput(form.getValues("websiteUrl")))
        return
      const needsDetails =
        payload.needsProductDetails && !form.getValues("description")?.trim()
      if (
        !needsDetails &&
        (!suggestion || Object.keys(suggestion).length === 0)
      ) {
        setImportMessage("No details found. Enter them below.")
        return
      }
      const count = suggestion ? applySuggestion(suggestion) : 0
      if (needsDetails) {
        setQuestionsFor(currentUrl)
        return
      }
      if (!count && !automatic) setImportMessage("No empty fields to fill.")
    } catch {
      setImportMessage(
        "Autofill is unavailable. You can enter the details below.",
      )
    } finally {
      onAutofillChange?.(false)
      setAutofilling(false)
    }
  }

  function applySuggestion(suggestion: ProductAutofillSuggestion) {
    // The maker can keep typing while the website is being analyzed.
    let count = 0
    function fill(
      key: keyof typeof partialProductSchema.shape,
      value: unknown,
    ) {
      if (
        value == null ||
        value === "" ||
        form.getFieldState(key).isTouched ||
        form.getFieldState(key).isDirty
      )
        return
      const current = form.getValues(key)
      const isDefault =
        (key === "type" && current === "saas") ||
        (key === "pricingModel" && current === "free")
      if (
        Array.isArray(current)
          ? current.length
          : current != null && current !== "" && !isDefault
      )
        return
      const parsed = partialProductSchema.shape[key].safeParse(value)
      if (!parsed.success) return
      form.setValue(key, parsed.data, {
        shouldDirty: true,
        shouldValidate: true,
      })
      count++
    }

    fill("name", suggestion.name?.slice(0, NAME_MAX_CHARS))
    fill("tagline", suggestion.tagline?.slice(0, TAGLINE_MAX_CHARS))
    for (const key of [
      "description",
      "logo",
      "githubUrl",
      "twitterUrl",
      "videoUrl",
      "contactEmail",
    ] as const)
      fill(key, suggestion[key])
    if (!form.getValues("platforms")?.length) fill("type", suggestion.type)
    if (
      suggestion.platforms?.length &&
      (!suggestion.type || suggestion.type === form.getValues("type"))
    )
      fill("platforms", suggestion.platforms)
    fill("keywordsText", suggestion.keywords?.join(", "))
    if (form.getValues("startingPriceCents") == null)
      fill("pricingModel", suggestion.pricingModel)
    if (suggestion.pricingModel === form.getValues("pricingModel")) {
      fill("startingPriceCents", suggestion.startingPriceCents)
      fill("currencyCode", suggestion.currencyCode)
    }
    if (suggestion.alternativeIds?.length)
      fill("alternativeIds", suggestion.alternativeIds.slice(0, 3))

    const suggestedCategoryNames = [
      ...(suggestion.categoryNames ?? []),
      suggestion.categoryName,
    ].filter((name): name is string => Boolean(name?.trim()))

    if (suggestedCategoryNames.length) {
      const matchedIds = suggestedCategoryNames
        .map((name) => {
          const lower = name.toLowerCase()
          return (
            categories.find((c) => c.name.toLowerCase() === lower) ||
            categories.find((c) => lower.includes(c.name.toLowerCase())) ||
            categories.find((c) => c.name.toLowerCase().includes(lower))
          )
        })
        .filter(
          (
            category,
          ): category is { id: string; name: string; icon?: string | null } =>
            Boolean(category),
        )
        .map((category) => category.id)

      if (
        matchedIds.length &&
        !form.getValues("categoryIds")?.length &&
        !form.getFieldState("categoryIds").isDirty
      ) {
        const ids = [...new Set(matchedIds)].slice(0, 3)
        fill("categoryId", ids[0])
        fill("categoryIds", ids)
      }
    }
    return count
  }

  return (
    <div className="space-y-5">
      {part !== "category" && (
        <DraftFormSection title="Product details" icon={Globe}>
          <div className="product-basics">
            <FormField
              name="websiteUrl"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website URL</FormLabel>
                  <div className="flex min-w-0 gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Globe
                        className="pointer-events-none absolute left-3 top-1/2 hidden size-5 -translate-y-1/2 text-[#bdcdc5] sm:block"
                        aria-hidden="true"
                      />
                      <FormControl>
                        <Input
                          className="text-ellipsis focus:text-clip sm:pl-10"
                          placeholder="https://yourproduct.com"
                          name={field.name}
                          ref={field.ref}
                          value={field.value}
                          onChange={(event) => {
                            setImportMessage("")
                            form.clearErrors(field.name)
                            field.onChange(event)
                            form.setValue("verificationExpectedTxt", "")
                            form.setValue("verificationChecked", false)
                            form.setValue("verificationSuccess", false)
                          }}
                          inputMode="url"
                          autoComplete="url"
                          autoCapitalize="none"
                          maxLength={2048}
                          readOnly={!!lockWebsiteUrl}
                          onBlur={(e) => {
                            const sanitized = cleanWebsiteUrlInput(
                              e.target.value,
                            )
                            if (lockWebsiteUrl) return field.onBlur()
                            const validPath = checkWebsitePath(e.target.value)
                            if (sanitized !== field.value) {
                              form.setValue("websiteUrl", sanitized, {
                                shouldDirty: true,
                                shouldValidate: validPath,
                              })
                            }
                            field.onBlur()
                          }}
                        />
                      </FormControl>
                    </div>
                    {enableAutofill && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-auto rounded-md border-[#c9d9d0] bg-[#edf5f0] font-semibold text-[#245c4c] shadow-none hover:bg-[#e1efe7] hover:text-[#194737] disabled:opacity-70"
                        disabled={autofilling || !field.value?.trim()}
                        aria-busy={autofilling}
                        onClick={() => void handleAutofill()}
                      >
                        {autofilling ? (
                          <LoaderCircle
                            className="motion-safe:animate-spin"
                            aria-hidden
                          />
                        ) : (
                          <Sparkles aria-hidden />
                        )}
                        AI Autofill
                      </Button>
                    )}
                  </div>
                  {importMessage && (
                    <p role="status" className="text-sm text-[#526964]">
                      {importMessage}
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="min-w-0">
              <div className="grid grid-cols-1 gap-4">
                <FormField
                  name="name"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-end justify-between gap-3">
                        <FormLabel>Name</FormLabel>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {
                            (typeof field.value === "string" ? field.value : "")
                              .length
                          }
                          /{NAME_MAX_CHARS}
                        </span>
                      </div>
                      <FormControl>
                        <Input
                          ref={field.ref}
                          name={field.name}
                          placeholder="Enter product name"
                          maxLength={NAME_MAX_CHARS}
                          value={(field.value as string) ?? ""}
                          onChange={(e) => {
                            form.clearErrors(field.name)
                            form.setValue(field.name, e.target.value, {
                              shouldDirty: true,
                              shouldValidate: false,
                            })
                          }}
                          onBlur={field.onBlur}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="tagline"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-end justify-between gap-3">
                        <FormLabel>Tagline</FormLabel>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {
                            (typeof field.value === "string" ? field.value : "")
                              .length
                          }
                          /{TAGLINE_MAX_CHARS}
                        </span>
                      </div>
                      <FormControl>
                        <Input
                          ref={field.ref}
                          name={field.name}
                          placeholder="Short tagline"
                          maxLength={TAGLINE_MAX_CHARS}
                          value={(field.value as string) ?? ""}
                          onChange={(e) => {
                            form.clearErrors(field.name)
                            form.setValue(field.name, e.target.value, {
                              shouldDirty: true,
                              shouldValidate: false,
                            })
                          }}
                          onBlur={field.onBlur}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
            <div className="product-description-input min-w-0">
              <FormField
                name="description"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <MarkdownEditor
                        ref={field.ref}
                        value={(field.value as string) ?? ""}
                        onChange={(val) => field.onChange(val)}
                        onBlur={field.onBlur}
                        name={field.name}
                        placeholder="Describe a real task, how it works and what the user gets."
                        rows={6}
                        textareaClassName="min-h-[104px] max-h-[288px]"
                        previewClassName="min-h-[104px] max-h-[288px]"
                        toolbarLeft={<FormLabel>Description</FormLabel>}
                      />
                    </FormControl>
                    <FormMessage />
                    {enableAutofill && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <DescriptionSuggestion
                          key={questionsFor}
                          questionsFor={questionsFor}
                          disabled={autofilling}
                        />
                        {field.value?.trim() && (
                          <span className="text-xs text-[#526964] tabular-nums">
                            {field.value.match(/\S*[\p{L}\p{N}]\S*/gu)
                              ?.length ?? 0}{" "}
                            words
                          </span>
                        )}
                      </div>
                    )}
                  </FormItem>
                )}
              />
            </div>
            <FormField
              name="keywordsText"
              control={form.control}
              render={({ field }) => (
                <FormItem id="keywords" className="scroll-mt-40">
                  <div className="flex items-center justify-between">
                    <FormLabel>Keywords</FormLabel>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {parseKeywords(field.value).length}/10
                    </span>
                  </div>
                  <FormControl>
                    <KeywordsInput
                      inputRef={field.ref}
                      value={(field.value as string) ?? ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </DraftFormSection>
      )}
      {part !== "details" && (
        <DraftFormSection
          id="categories"
          title="Category and platforms"

          icon={Tags}
          accent="secondary"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <FormField
                name="categoryIds"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-end justify-between gap-3">
                      <FormLabel>Categories</FormLabel>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {selectedCategoryIds.length}/3
                      </span>
                    </div>
                    <div className="space-y-3">
                      <Button
                        variant="ghost"
                        size="auto"
                        type="button"
                        className={`${PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS} flex items-center justify-between gap-3 text-left focus-visible:outline-none`}
                        onClick={() => setCategoryPickerOpen(true)}
                        aria-haspopup="dialog"
                        aria-expanded={categoryPickerOpen}
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                          <Tags
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {selectedCategories.length
                              ? selectedCategories
                                  .map((category) => category.name)
                                  .join(", ")
                              : "Select up to 3 categories"}
                          </span>
                        </span>
                        <ChevronDown
                          className="size-4 shrink-0 text-[#74777d]"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                    <Dialog
                      open={categoryPickerOpen}
                      onOpenChange={(next) => {
                        setCategoryPickerOpen(next)
                        if (!next) setCategoryQuery("")
                      }}
                    >
                      <DialogContent className="p-0 sm:max-w-md">
                        <div className="p-6 pb-3">
                          <DialogHeader>
                            <DialogTitle>Select categories</DialogTitle>
                          </DialogHeader>
                        </div>

                        <div className="border-t px-6 py-3">
                          <div className="relative">
                            <Search
                              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#74777d]"
                              aria-hidden="true"
                            />
                            <Input
                              value={categoryQuery}
                              onChange={(e) => setCategoryQuery(e.target.value)}
                              placeholder="Search categories..."
                              className="pl-9"
                              autoFocus
                            />
                          </div>
                        </div>

                        <ScrollArea className="max-h-[320px] border-t">
                          <div className="p-2">
                            {filteredCategories.length ? (
                              filteredCategories.map((category) => {
                                const checked = selectedCategoryIds.includes(
                                  category.id,
                                )
                                const atLimit =
                                  selectedCategoryIds.length >= 3 && !checked

                                return (
                                  <Button
                                    variant="ghost"
                                    size="auto"
                                    key={category.id}
                                    type="button"
                                    disabled={atLimit}
                                    className={[
                                      "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
                                      checked
                                        ? "bg-[#edf5f0] text-black"
                                        : "text-[#526964] hover:bg-[#f7faf8]",
                                      atLimit
                                        ? "cursor-not-allowed opacity-45"
                                        : "cursor-pointer",
                                    ].join(" ")}
                                    onClick={() => {
                                      const next = checked
                                        ? selectedCategoryIds.filter(
                                            (id) => id !== category.id,
                                          )
                                        : Array.from(
                                            new Set([
                                              ...selectedCategoryIds,
                                              category.id,
                                            ]),
                                          ).slice(0, 3)
                                      field.onChange(next)
                                      form.setValue(
                                        "categoryId",
                                        next[0] ?? "",
                                        {
                                          shouldDirty: true,
                                          shouldValidate: true,
                                        },
                                      )
                                    }}
                                  >
                                    <span className="flex min-w-0 items-center gap-3">
                                      <span className="flex size-8 shrink-0 items-center justify-center rounded bg-[#edf5f0] text-[#245c4c]">
                                        <CategoryIcon
                                          icon={category.icon ?? null}
                                          size={16}
                                        />
                                      </span>
                                      <span className="truncate font-semibold">
                                        {category.name}
                                      </span>
                                    </span>
                                    {checked ? (
                                      <Check
                                        className="size-4 shrink-0 text-[#245c4c]"
                                        aria-hidden="true"
                                      />
                                    ) : null}
                                  </Button>
                                )
                              })
                            ) : (
                              <div className="px-3 py-8 text-center text-sm text-[#74777d]">
                                No categories found.
                              </div>
                            )}
                          </div>
                        </ScrollArea>
                      </DialogContent>
                    </Dialog>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="type"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product type</FormLabel>
                    <Select
                      name={field.name}
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger
                          ref={field.ref}
                          onBlur={field.onBlur}
                          className={PRODUCT_WIZARD_DROPDOWN_TRIGGER_CLASS}
                        >
                          {(() => {
                            const selected = PRODUCT_TYPE_OPTIONS.find(
                              (o) => o.v === field.value,
                            )
                            if (!selected) {
                              return <SelectValue placeholder="Select type" />
                            }
                            const Icon = selected.Icon
                            return (
                              <SelectValue placeholder="Select type">
                                <Icon
                                  className="h-4 w-4 text-muted-foreground"
                                  aria-hidden="true"
                                />
                                <span>{selected.l}</span>
                              </SelectValue>
                            )
                          })()}
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PRODUCT_TYPE_OPTIONS.map(({ v, l, Icon }) => (
                          <SelectItem
                            key={v}
                            value={v}
                            icon={
                              <Icon className="h-4 w-4 text-muted-foreground" />
                            }
                          >
                            {l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {productType ? (
              <FormField
                name="platforms"
                control={form.control}
                render={() => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      Platforms
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="auto"
                            type="button"
                            className={INFO_TRIGGER_CLASS}
                            aria-label="Platform guidance"
                          >
                            <Info className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" sideOffset={6}>
                          Select all that apply. Options may be filtered by
                          product type.
                        </TooltipContent>
                      </Tooltip>
                    </FormLabel>
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,185px),1fr))] gap-2">
                      {visiblePlatforms.map((p) => {
                        const Icon = PLATFORM_ICONS[p] ?? Globe
                        const label =
                          PLATFORM_LABELS[p] ??
                          p
                            .replace(/_/g, " ")
                            .replace(/^\w/, (c) => c.toUpperCase())
                        const isChecked = (selectedPlatforms ?? [])?.includes(p)

                        return (
                          <label
                            key={p}
                            className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border bg-white p-2 text-sm has-[[data-state=checked]]:border-[#75a593] has-[[data-state=checked]]:bg-[#edf5f0] transition-colors hover:bg-muted/40"
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                const current = Array.isArray(selectedPlatforms)
                                  ? selectedPlatforms
                                  : []
                                const next = checked
                                  ? Array.from(new Set([...current, p]))
                                  : current.filter((x) => x !== p)
                                form.setValue("platforms", next, {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                })
                              }}
                            />
                            <Icon
                              className="h-4 w-4 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1">{label}</span>
                          </label>
                        )
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <div className="rounded-lg border border-[#dbe5df] bg-[#f7faf8] p-3 text-sm text-[#526964]">
                Select a product type to choose platforms.
              </div>
            )}
          </div>
        </DraftFormSection>
      )}
    </div>
  )
}

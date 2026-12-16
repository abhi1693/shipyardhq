"use client"

import { ListingDescription, ListingMedia } from "./_components/ListingPreview"
import { DeleteDraftButton } from "@/components/molecules/DeleteDraftButton"
import { useState, useTransition, useRef, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import {
  FormProvider,
  useForm,
  useWatch,
  type FieldPath,
} from "react-hook-form"
import {
  CheckCircle2,
  Circle,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Pencil,
  CloudCheck,
  Link2,
  Tags,
  ShieldCheck,
  Coins,
  Sparkles,
  Copy,
} from "lucide-react"
import { toast } from "sonner"

import {
  publishProductDraftAction,
  saveProductDraftAction,
} from "@/actions/product-drafts/actions"
import { Progress } from "@/components/atoms/progress"
import { Button } from "@/components/atoms/button"
import Step1 from "@/app/(member)/member/products/shared/step1"
import Step2 from "@/app/(member)/member/products/shared/step2"
import Step3 from "@/app/(member)/member/products/shared/step3"
import Step4 from "@/app/(member)/member/products/shared/step4"
import Step5 from "@/app/(member)/member/products/shared/step5"
import {
  productDraftStepPath,
  type ProductDraftMode,
  type ProductDraftStep,
} from "@/lib/productWizard/draft"
import { MAX_LISTING_CHOICES, PLATFORMS } from "@/lib/productWizard/constants"
import { MEMBER_PRODUCTS_PATH, memberProductUpgradePath } from "@/lib/routes"

import type {
  ProductWizardAlternativeOption,
  ProductWizardCategoryOption,
} from "@/types/product-wizard"
import type { ProductWizardInputAdd } from "@/lib/productWizard/schema"

import { Dialog, DialogContent, DialogTitle } from "@/components/atoms/dialog"
import {
  listingErrors,
  listingProgress,
  requiredListingFields as required,
  panels,
  panelForField,
  pendingListingInput,
  type ListingPanel,
} from "@/lib/productWizard/listing"
import { LaunchDatePicker } from "@/components/molecules/LaunchDatePicker"
import { formatLaunchWeek, launchDay } from "@/lib/products/launch"
import { ListingIntro } from "./ProductDraftStarter"
import { Image } from "@/components/atoms/image"
import { UnsavedChangesDialog } from "@/components/molecules/UnsavedChangesDialog"

type ProductDraftValues = ProductWizardInputAdd

export type ProductDraftStepFormProps = {
  today?: string
  start?: boolean
  initialPanel?: ListingPanel
  mode: ProductDraftMode
  draftId: string
  updatedAt: string
  productId: string
  step: ProductDraftStep
  initialValues: ProductDraftValues
  categories: ProductWizardCategoryOption[]
  alternatives: ProductWizardAlternativeOption[]
}

function DraftLogo({ src }: { src?: string }) {
  const fallback = <ImagePlus size={24} strokeWidth={1.5} />
  if (!src || !/^https?:\/\//i.test(src)) return fallback
  return (
    <Image
      src={src}
      fallback={fallback}
      alt=""
      unoptimized
      referrerPolicy="no-referrer"
      fill
      className="object-contain"
    />
  )
}

type DraftAction = "exit" | "finish" | "apply"

export default function ProductDraftStepForm(props: ProductDraftStepFormProps) {
  const router = useRouter()
  const revision = useRef(props.updatedAt)
  const form = useForm<ProductDraftValues>({
    defaultValues: props.initialValues,
  })
  const [panel, setPanel] = useState<ListingPanel | null>(
    props.initialPanel ?? (props.step === "configuration" ? null : props.step),
  )
  // Only the active panel needs live updates. Resync the listing once on close
  // instead of reflowing it and fetching unfinished image URLs behind the dialog.
  const values = useWatch({
    control: form.control,
    disabled: !!panel,
  }) as ProductDraftValues
  const today = props.today ?? launchDay(new Date())
  const launchDate = values.launchDate ?? today
  const [intro, setIntro] = useState(
    Boolean(props.start && values.websiteUrl && !values.name),
  )
  const [pending, startTransition] = useTransition()
  const [saving, setSaving] = useState<DraftAction>()
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<ReactNode>(null)
  const content = useRef<HTMLDivElement>(null)
  const { incomplete, done } = listingProgress(values)
  const categories = values.categoryIds
    ?.map((id) => props.categories.find((c) => c.id === id)?.name)
    .filter(Boolean)
  const cover = values.bannerImage || values.galleryMedia?.[0]
  const busy = pending || importing
  const deleteDraft = (
    <DeleteDraftButton
      draftId={props.draftId}
      title={values.name?.trim() || values.websiteUrl}
      editor
      disabled={busy}
    />
  )
  function canProceed() {
    if (busy) return false
    const message = pendingListingInput(content.current)
    if (message) {
      setError(message)
      return false
    }
    return true
  }
  function open(next: ListingPanel | null) {
    if (!canProceed()) return
    form.clearErrors()
    setError("")
    if (!next) resetAddress()
    setPanel(next)
  }
  function resetAddress() {
    const path = productDraftStepPath(
      props.mode,
      props.draftId,
      "configuration",
    )
    if (window.location.pathname !== path || window.location.search)
      window.history.replaceState(null, "", path)
  }
  function highlight(fields: Record<string, string>, existingDraftId?: string) {
    const first = Object.keys(fields)[0]
    if (!first) return
    const target = panelForField(first)
    if (!intro || target !== "configuration") {
      setIntro(false)
      setPanel(target)
    }
    for (const [key, message] of Object.entries(fields))
      form.setError(key as FieldPath<ProductDraftValues>, { message })
    setError(
      existingDraftId ? (
        <a
          href={productDraftStepPath(
            props.mode,
            existingDraftId,
            "configuration",
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#245c4c] underline underline-offset-2"
        >
          Open existing draft <ExternalLink size={15} aria-hidden />
        </a>
      ) : (
        fields[first]
      ),
    )
    requestAnimationFrame(() => {
      form.setFocus(first as FieldPath<ProductDraftValues>)
      content.current
        ?.querySelector('[data-slot="form-message"]')
        ?.scrollIntoView?.({ block: "center" })
    })
  }
  function save(action: DraftAction) {
    if (!canProceed()) return
    const data = form.getValues()
    form.clearErrors()
    setError("")
    if (action !== "exit") {
      const current = intro ? "configuration" : panel
      const issues = Object.fromEntries(
        Object.entries(listingErrors(data)).filter(
          ([key]) => action === "finish" || panelForField(key) === current,
        ),
      )
      if (Object.keys(issues).length) return highlight(issues)
    }
    setSaving(action)
    startTransition(async () => {
      try {
        if (action === "finish") {
          const result = await publishProductDraftAction({
            draftId: props.draftId,
            expectedUpdatedAt: revision.current,
            values: data,
          })
          if ("error" in result) {
            if (result.fieldErrors && Object.keys(result.fieldErrors).length)
              highlight(result.fieldErrors, result.existingDraftId)
            else setError(result.error)
            return
          }
          form.reset(data)
          router.replace(
            memberProductUpgradePath(result.slug) +
              (launchDate === today ? "" : "?launchDate=" + launchDate),
          )
          return
        }
        const saved = await saveProductDraftAction({
          draftId: props.draftId,
          expectedUpdatedAt: revision.current,
          step: "configuration",
          values: data,
        })
        if (!("success" in saved)) {
          if (saved.fieldErrors && Object.keys(saved.fieldErrors).length)
            highlight(saved.fieldErrors, saved.existingDraftId)
          else setError(saved.error || "Unable to save the draft.")
          return
        }
        revision.current = saved.updatedAt
        form.reset(data)
        if (action === "exit") {
          toast.success("Draft saved")
          router.replace(MEMBER_PRODUCTS_PATH)
          return
        }
        resetAddress()
        setIntro(false)
        setPanel(null)
      } catch {
        setError("Couldn’t save your changes. Please try again.")
      }
    })
  }
  const details = (
    <Step1
      part="details"
      categories={props.categories}
      platforms={PLATFORMS}
      enableAutofill
      initialImport={intro}
      onAutofillChange={setImporting}
    />
  )
  const message = error && (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )
  const primary =
    "bg-[#245c4c] text-white hover:bg-[#194737] rounded-md shadow-none"
  const rows = [
    {
      key: "category",
      icon: Tags,
      value:
        categories?.join(", ") ||
        `Choose up to ${MAX_LISTING_CHOICES} categories`,
    },
    {
      key: "commercial",
      icon: Coins,
      value: values.pricingModel?.replace("_", " "),
    },
    {
      key: "positioning",
      icon: Link2,
      value:
        [
          values.githubUrl,
          values.twitterUrl,
          values.contactEmail,
          values.utmCampaign,
          ...(values.alternativeIds ?? []),
        ].filter(Boolean).length + " added",
    },
    {
      key: "validation",
      icon: ShieldCheck,
      value: values.verificationSuccess ? "Verified" : "Optional",
    },
  ] as const
  return (
    <FormProvider {...form}>
      <UnsavedChangesDialog
        dirty={form.formState.isDirty}
        discard={() => form.reset()}
      />
      {intro ? (
        <ListingIntro>
          <div
            ref={content}
            className="product-draft-step-content"
            onChange={() => setError("")}
          >
            <h1 className="text-2xl font-semibold tracking-tight">
              Product details
            </h1>
            <p className="mt-1 mb-5 text-sm text-[#526964]">
              Review your listing before adding images and pricing.
            </p>
            <form
              id="listing-intro"
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                save("apply")
              }}
            >
              <fieldset disabled={pending} className="min-w-0">
                {details}
              </fieldset>
            </form>
            {message}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                className={primary}
                disabled={busy}
                type="submit"
                form="listing-intro"
                pending={pending && saving === "apply"}
                pendingLabel="Saving…"
              >
                Continue
              </Button>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => save("exit")}
                pending={pending && saving === "exit"}
                pendingLabel="Saving…"
              >
                Save and exit
              </Button>
              <div className="ml-auto">{deleteDraft}</div>
            </div>
          </div>
        </ListingIntro>
      ) : (
        <div className="listing-editor">
          <header className="flex flex-wrap items-center gap-2">
            <div className="mr-auto flex flex-wrap items-center gap-x-4 gap-y-1">
              <h2 className="text-xl font-semibold tracking-tight">
                Product listing
              </h2>
              <span
                className="flex items-center gap-1.5 text-[13px] text-[#526964]"
                role="status"
              >
                {pending ? (
                  "Saving…"
                ) : form.formState.isDirty ? (
                  "Unsaved changes"
                ) : (
                  <>
                    <CloudCheck size={16} aria-hidden />
                    Draft saved
                  </>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              {deleteDraft}
              <Button
                variant="ghost"
                className="ml-auto border-0 px-2 text-[#34544a] hover:bg-[#e9f2ec]"
                disabled={busy}
                onClick={() => save("exit")}
                pending={pending && saving === "exit"}
              >
                Save and exit
              </Button>
              <Button
                disabled={busy}
                className={primary}
                onClick={() => save("finish")}
                pending={pending && saving === "finish"}
              >
                {incomplete.length
                  ? "Finish setup · " + incomplete.length + " left"
                  : "Review launch"}
              </Button>
            </div>
          </header>
          {!panel && message}
          <div className="listing-body">
            <section className="member-panel min-w-0 p-4 pb-1 sm:p-5 sm:pb-1">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <Button
                  variant="ghost"
                  size="auto"
                  aria-label="Edit logo"
                  onClick={() => open("assets")}
                  className="relative grid size-10 sm:row-span-2 sm:size-14 shrink-0 place-items-center overflow-hidden rounded-md border bg-[#f4f8f5] text-[#245c4c]"
                >
                  <DraftLogo src={values.logo} />
                </Button>
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight wrap-anywhere">
                  {values.name || "Your product"}
                </h1>
                <p className="col-span-full row-start-2 text-sm wrap-anywhere text-[#526964] sm:col-span-1 sm:col-start-2">
                  {values.tagline || "Add a tagline"}
                </p>
                <Button
                  className="col-start-3 row-start-1 sm:row-span-2"
                  variant="outline"
                  size="sm"
                  onClick={() => open("configuration")}
                >
                  <Pencil />
                  Edit
                </Button>
              </div>
              <ListingDescription description={values.description} />
              <ListingMedia
                cover={cover}
                videoUrl={values.videoUrl}
                edit={() => open("assets")}
              />
              <div className="mt-5 divide-y border-t">
                {rows.map(({ key, icon: Icon, value }) => (
                  <Button
                    variant="ghost"
                    size="auto"
                    key={key}
                    onClick={() => open(key)}
                    className="listing-detail grid w-full items-center whitespace-normal rounded-none gap-x-3 gap-y-1 py-3.5 text-left text-sm hover:text-[#245c4c]"
                  >
                    <Icon size={17} className="text-[#245c4c]" />
                    <span className="font-medium">{panels[key]}</span>
                    <span className="listing-value min-w-0 text-[13px] wrap-anywhere text-[#526964] first-letter:uppercase">
                      {value}
                    </span>
                    <ChevronRight className="text-[#6a8278]" size={16} />
                  </Button>
                ))}
              </div>
            </section>
            <aside className="member-panel self-start p-4 text-sm">
              <div className="mb-4 space-y-2 border-b pb-4">
                <h2 className="font-semibold">Launch date</h2>
                <LaunchDatePicker
                  today={today}
                  value={launchDate}
                  disabled={busy}
                  onChange={(day) =>
                    form.setValue("launchDate", day, { shouldDirty: true })
                  }
                />
                <p
                  className="text-[13px] leading-5 text-[#526964]"
                  role="status"
                >
                  Launch week · {formatLaunchWeek(launchDate)} UTC
                </p>
                <p className="text-[13px] leading-5 text-[#526964]">
                  Your first launch is free. Each relaunch is a one-time
                  purchase.
                </p>
              </div>
              <h2 className="flex justify-between font-semibold">
                Launch checklist
                <span className="text-xs font-medium text-[#526964] tabular-nums">
                  {done} of {required.length}
                </span>
              </h2>
              <Progress
                className="my-3"
                aria-label="Required details"
                value={done}
                max={required.length}
              />
              {required.map(([key, label]) => {
                const missing = incomplete.some(([k]) => k === key)
                return (
                  <Button
                    variant="ghost"
                    size="auto"
                    key={key}
                    className="flex w-full items-center justify-start gap-2.5 rounded py-1.5 text-left text-[13px] hover:bg-[#f4f8f5] hover:underline"
                    onClick={() => open(panelForField(key))}
                  >
                    {missing ? (
                      <Circle
                        aria-label="Missing"
                        className="text-[#8a9f95]"
                        size={17}
                      />
                    ) : (
                      <CheckCircle2
                        aria-label="Complete"
                        className="fill-[#245c4c] text-white"
                        size={18}
                      />
                    )}
                    {label}
                  </Button>
                )
              })}
              <div className="mt-4 rounded-md bg-[#edf5ef] p-3">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Sparkles size={16} />
                  AI writing help
                </h2>
                <p className="my-2 text-[13px] leading-5 text-[#526964]">
                  Copy a prompt to refine your tagline and description in your
                  AI assistant.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        `Review the public product page at ${values.websiteUrl}. Suggest a factual tagline (up to 90 characters) and an editorial profile for Shipyard. Aim for 500 words when supported by the facts. Use product-specific Markdown subheadings (###) and sparing **bold** emphasis where useful. Develop one real workflow in short paragraphs. Connect specific features to a decision the reader can make, including a practical limitation when documented. Skip generic headings, slogans and feature lists. Ask about anything you cannot verify.`,
                      )
                      toast.success("Prompt copied")
                    } catch {
                      toast.error(
                        "Clipboard unavailable. Try a secure browser connection.",
                      )
                    }
                  }}
                >
                  <Copy />
                  Copy prompt
                </Button>
              </div>
            </aside>
          </div>
          <Dialog
            open={!!panel}
            onOpenChange={(value) => {
              if (!value) open(null)
            }}
          >
            <DialogContent
              aria-describedby={undefined}
              onOpenAutoFocus={(event) => {
                event.preventDefault()
                content.current?.focus()
              }}
              className="product-draft-step-content top-0 right-0 left-auto flex h-dvh max-w-full translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:max-w-xl data-[state=open]:slide-in-from-right"
            >
              <DialogTitle className="border-b px-5 py-4 text-base">
                {panel && panels[panel]}
              </DialogTitle>
              <div
                className="min-h-0 flex-1 overflow-y-auto p-5 outline-none"
                ref={content}
                onChange={() => setError("")}
                tabIndex={-1}
              >
                <fieldset disabled={pending} className="min-w-0">
                  {panel === "configuration" && details}
                  {panel === "category" && (
                    <Step1
                      part="category"
                      categories={props.categories}
                      platforms={PLATFORMS}
                    />
                  )}
                  {panel === "assets" && <Step2 productId={props.productId} />}
                  {panel === "commercial" && <Step3 />}
                  {panel === "validation" && (
                    <Step4 productId={props.productId} />
                  )}
                  {panel === "positioning" && (
                    <Step5 alternatives={props.alternatives} />
                  )}
                </fieldset>
              </div>
              <footer className="flex flex-wrap items-center justify-end gap-3 border-t p-4">
                {message}
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => open(null)}
                >
                  Close
                </Button>
                <Button
                  className={primary}
                  disabled={busy}
                  onClick={() => save("apply")}
                  pending={pending && saving === "apply"}
                  pendingLabel="Saving…"
                >
                  Save changes
                </Button>
              </footer>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </FormProvider>
  )
}

"use client"

import { useRef, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FormProvider, useForm, type FieldPath } from "react-hook-form"
import { ExternalLink, LoaderCircle } from "lucide-react"
import { toast } from "sonner"
import { updateProductAction } from "@/actions/products/actions"
import Step1 from "@/app/(member)/member/products/shared/step1"
import Step2 from "@/app/(member)/member/products/shared/step2"
import Step3 from "@/app/(member)/member/products/shared/step3"
import Step4 from "@/app/(member)/member/products/shared/step4"
import Step5 from "@/app/(member)/member/products/shared/step5"
import { Button } from "@/components/atoms/button"
import { ProductStepNav } from "@/components/molecules/ProductStepNav"
import { UnsavedChangesDialog } from "@/components/molecules/UnsavedChangesDialog"
import { PLATFORMS } from "@/lib/productWizard/constants"
import type { ProductDraftStep } from "@/lib/productWizard/draft"
import { panelForField, pendingListingInput } from "@/lib/productWizard/listing"
import { getInitialValuesFromProduct } from "@/lib/productWizard/mappers"
import {
  fieldErrors,
  schemaForProductEdit,
  type ProductWizardInputEdit,
} from "@/lib/productWizard/schema"
import {
  memberProductEditPath,
  memberProductPath,
  productPath,
} from "@/lib/routes"
import type {
  ProductForEditWizard,
  ProductWizardCategoryOption,
  ProductWizardAlternativeOption,
} from "@/types/product-wizard"
import { EditListingPreview } from "./_components/EditListingPreview"

type Props = {
  product: ProductForEditWizard
  categories: ProductWizardCategoryOption[]
  alternatives: ProductWizardAlternativeOption[]
  step: ProductDraftStep
}

function sectionForField(key: string) {
  const panel = panelForField(key)
  return panel === "category" ? "configuration" : panel
}

export default function EditProductWizard({
  product,
  categories,
  alternatives,
  step,
}: Props) {
  const router = useRouter()
  const [section, setSection] = useState(step)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState("")
  const [initial] = useState(() => getInitialValuesFromProduct(product))
  const [version] = useState(() => product.updatedAt.toISOString())
  const form = useForm<ProductWizardInputEdit>({ defaultValues: initial })
  const content = useRef<HTMLFormElement>(null)
  const { isDirty, dirtyFields } = form.formState
  const changed = new Set(Object.keys(dirtyFields).map(sectionForField))
  const [importing, setImporting] = useState(false)
  const busy = pending || importing
  const back = memberProductPath(product.slug)

  function canProceed() {
    if (busy) return false
    const message = pendingListingInput(content.current)
    if (message) {
      setError(message)
      return false
    }
    return true
  }

  function select(next: ProductDraftStep) {
    setSection(next)
    window.history.replaceState(
      null,
      "",
      memberProductEditPath(product.slug) + "/" + next,
    )
    window.scrollTo({ top: 0 })
  }
  function highlight(fields: Record<string, string>) {
    const first = Object.keys(fields)[0]
    if (!first) return
    select(sectionForField(first))
    for (const [name, message] of Object.entries(fields))
      form.setError(name as FieldPath<ProductWizardInputEdit>, { message })
    setError(fields[first])
    requestAnimationFrame(() => {
      form.setFocus(first as FieldPath<ProductWizardInputEdit>)
      content.current
        ?.querySelector('[data-slot="form-message"]')
        ?.scrollIntoView?.({ block: "center" })
    })
  }
  function save() {
    if (!isDirty || !canProceed()) return
    setError("")
    form.clearErrors()
    const result = schemaForProductEdit(initial).safeParse(form.getValues())
    if (!result.success) return highlight(fieldErrors(result.error.issues))
    startTransition(async () => {
      try {
        const response = await updateProductAction(product.id, {
          ...result.data,
          expectedUpdatedAt: version,
        })
        if ("error" in response) {
          if ("fieldErrors" in response && response.fieldErrors)
            highlight(response.fieldErrors)
          else setError(response.error)
          return
        }
        form.reset(result.data)
        toast.success("Listing saved")
        router.replace(back)
      } catch {
        setError("Couldn’t save your changes. Please try again.")
      }
    })
  }
  return (
    <FormProvider {...form}>
      <UnsavedChangesDialog
        dirty={form.formState.isDirty}
        discard={() => form.reset()}
      />
      <header className="member-heading mb-4!">
        <h1>Edit {product.name}</h1>
        {product.status === "published" && (
          <a
            href={productPath(product.slug)}
            className="member-link inline-flex items-center gap-1.5"
            target="_blank"
            rel="noopener noreferrer"
          >
            View listing <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </header>
      <div className="member-panel sticky top-16 z-20 mb-5 flex flex-wrap items-center justify-between gap-2 p-2 max-[520px]:[&_nav]:basis-full">
        <ProductStepNav
          step={section}
          disabled={busy}
          changed={changed}
          onSelect={(next) => {
            if (!canProceed() || next === section) return
            setError("")
            select(next)
          }}
        />
        <div className="ml-auto flex items-center gap-2">
          <span
            role="status"
            className="text-xs text-[#526964] max-[660px]:hidden min-[1120px]:max-[1290px]:hidden"
          >
            {isDirty && "Unsaved changes"}
          </span>
          <Button asChild variant="ghost" className="rounded-md">
            <Link
              href={back}
              aria-disabled={pending}
              onClick={(event) => {
                if (pending) event.preventDefault()
              }}
            >
              {isDirty ? "Cancel" : "Done"}
            </Link>
          </Button>
          <Button
            type="submit"
            form="listing-edits"
            disabled={!isDirty || busy}
            className="member-primary h-10 rounded-md bg-primary px-4 shadow-none"
          >
            {pending && <LoaderCircle className="animate-spin" aria-hidden />}
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
        {error && (
          <p role="alert" className="basis-full px-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,32%)]">
        <form
          ref={content}
          id="listing-edits"
          className="product-edit-step-content min-w-0"
          noValidate
          onChange={() => setError("")}
          onSubmit={(event) => {
            event.preventDefault()
            save()
          }}
        >
          <fieldset disabled={pending} className="min-w-0">
            {section === "configuration" && (
              <Step1
                categories={categories}
                platforms={PLATFORMS}
                lockWebsiteUrl
                enableAutofill
                onAutofillChange={setImporting}
              />
            )}
            {section === "assets" && (
              <section className="member-panel p-4 sm:p-5">
                <Step2 productId={product.id} />
              </section>
            )}
            {section === "commercial" && <Step3 />}
            {section === "positioning" && <Step5 alternatives={alternatives} />}
            {section === "validation" && (
              <Step4 productId={product.id} persistOnVerify />
            )}
          </fieldset>
        </form>
        <EditListingPreview categories={categories} />
      </div>
    </FormProvider>
  )
}

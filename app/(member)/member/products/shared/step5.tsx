"use client"

import {
  normalizeLinkInput,
  normalizeXUrl,
} from "@/lib/productWizard/transform"
import { useFormContext } from "react-hook-form"
import { Link2, Target } from "lucide-react"
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/atoms/form"
import { Input } from "@/components/atoms/input"
import { ListingChoiceField } from "@/components/pages/products/_components/ListingChoiceField"
import { DraftFormSection } from "@/components/pages/products/_components/DraftFormSection"
import type { ProductWizardAlternativeOption } from "@/types/product-wizard"

export default function ProductLinks({
  alternatives = [],
}: {
  alternatives?: ProductWizardAlternativeOption[]
}) {
  const form = useFormContext()
  return (
    <div className="space-y-4">
      <DraftFormSection title="Links and tracking" icon={Link2}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-3">
          <FormField
            name="contactEmail"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    maxLength={254}
                    placeholder="support@example.com"
                    {...field}
                    onBlur={(e) => {
                      const raw = e.currentTarget.value ?? ""
                      const next = raw.trim()
                      if (next !== raw) field.onChange(next)
                      field.onBlur()
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="githubUrl"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>GitHub URL</FormLabel>
                <FormControl>
                  <Input
                    inputMode="url"
                    maxLength={2048}
                    placeholder="github.com/org/repo"
                    {...field}
                    onBlur={(e) => {
                      const raw = e.currentTarget.value ?? ""
                      const next = normalizeLinkInput(raw)
                      if (next !== raw) field.onChange(next)
                      field.onBlur()
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            name="twitterUrl"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>X (Twitter) URL</FormLabel>
                <FormControl>
                  <Input
                    maxLength={2048}
                    placeholder="x.com/yourapp"
                    {...field}
                    onBlur={(e) => {
                      const raw = e.currentTarget.value ?? ""
                      const next = normalizeXUrl(raw)
                      if (next !== raw) field.onChange(next)
                      field.onBlur()
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            name="utmCampaign"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>UTM campaign</FormLabel>
                <FormControl>
                  <Input
                    maxLength={128}
                    placeholder="e.g. shipyard-launch"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </DraftFormSection>
      <DraftFormSection title="Similar products" icon={Target}>
        <ListingChoiceField name="alternativeIds" options={alternatives} />
      </DraftFormSection>
    </div>
  )
}

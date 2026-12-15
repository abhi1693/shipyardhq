"use client"

import { useFormContext, useWatch } from "react-hook-form"
import { productWebsiteInputError } from "@/lib/productWizard/transform"
import { DomainVerificationPanel } from "@/components/molecules/DomainVerificationPanel"

export default function DomainVerification({
  productId,
  persistOnVerify = false,
}: {
  productId?: string
  persistOnVerify?: boolean
}) {
  const { control, setValue } = useFormContext()
  const [website, record, verified] = useWatch({
    control,
    name: ["websiteUrl", "verificationExpectedTxt", "verificationSuccess"],
  })
  if (!persistOnVerify && website) {
    const issue = productWebsiteInputError(website)
    if (issue)
      return (
        <p role="alert" className="text-sm text-destructive">
          {issue}
        </p>
      )
  }
  return (
    <section
      className={persistOnVerify ? "member-panel space-y-4 p-5" : undefined}
    >
      {persistOnVerify && (
        <h2 className="font-semibold">Domain verification</h2>
      )}
      <DomainVerificationPanel
        key={website}
        website={website}
        record={record}
        verified={!!verified}
        productId={persistOnVerify ? productId : undefined}
        onResult={(success, txt) => {
          setValue("verificationChecked", true)
          setValue("verificationSuccess", success)
          if (txt) setValue("verificationExpectedTxt", txt)
        }}
      />
    </section>
  )
}

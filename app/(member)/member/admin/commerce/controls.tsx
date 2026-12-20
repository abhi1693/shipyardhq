"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Checkbox } from "@/components/atoms/checkbox"
import { Label } from "@/components/atoms/label"
import { editOffer, processDirectory } from "@/actions/member/commerce"
import { isAd, titles, type Offer } from "@/lib/commerce/catalog"

function useDecision() {
  const [error, setError] = useState("")
  const [pending, start] = useTransition()
  function send(run: () => Promise<string>, success: string) {
    if (pending) return
    setError("")
    start(async () => {
      try {
        const message = await run()
        if (message) setError(message)
        else toast.success(success)
      } catch {
        setError(
          "Could not save this change. Refresh and check the current status.",
        )
      }
    })
  }
  return {
    pending,
    send,
    notice: error ? (
      <p role="alert" className="text-sm text-red-800">
        {error}
      </p>
    ) : null,
  }
}

export function OfferSettings({
  offer,
}: {
  offer: Offer & { externalId: string | null }
}) {
  const { sku } = offer
  const [enabled, setEnabled] = useState(offer.enabled)
  const { pending, send, notice } = useDecision()
  return (
    <form
      className="space-y-4 pt-4"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        send(
          () =>
            editOffer({
              sku,
              version: offer.version,
              enabled,
              externalId: data.get("externalId"),
              priceCents: Math.round(Number(data.get("price")) * 100),
              days: Number(data.get("days") ?? offer.days),
              units: Number(data.get("units") ?? offer.units),
              capacity: Number(data.get("capacity") ?? offer.capacity),
            }),
          titles[sku] + " saved",
        )
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Label className="grid gap-2">
          Price in USD
          <Input
            required
            type="number"
            name="price"
            min="1"
            step="0.01"
            max="10000"
            defaultValue={offer.priceCents / 100}
          />
        </Label>
        <Label className="grid gap-2">
          Dodo product ID
          <Input
            name="externalId"
            required={enabled}
            maxLength={128}
            autoComplete="off"
            defaultValue={offer.externalId ?? ""}
          />
        </Label>
        {isAd(sku) ? (
          <>
            <Label className="grid gap-2">
              Days per run
              <Input
                type="number"
                min={1}
                max={28}
                required
                name="days"
                defaultValue={offer.days}
              />
            </Label>
            {sku !== "billboard" && (
              <Label className="grid gap-2">
                Concurrent campaigns
                <Input
                  type="number"
                  min={1}
                  max={
                    sku === "homepage" || sku === "category"
                      ? 3
                      : sku === "keyword"
                        ? 2
                        : 100
                  }
                  required
                  name="capacity"
                  defaultValue={offer.capacity}
                />
              </Label>
            )}
          </>
        ) : sku === "directories" ? (
          <Label className="grid gap-2">
            Submissions per purchase
            <Input
              type="number"
              min={1}
              max={100}
              required
              name="units"
              defaultValue={offer.units}
            />
          </Label>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label className="flex items-center gap-2">
          <Checkbox
            checked={enabled}
            onCheckedChange={(checked) => setEnabled(checked === true)}
          />
          Allow checkout
        </Label>
        <Button
          className="member-primary"
          type="submit"
          pending={pending}
          disabled={pending}
        >
          Save offer
        </Button>
      </div>
      {notice}
    </form>
  )
}

export function DirectoryDecision({
  id,
  revision,
  owned,
}: {
  id: string
  revision: number
  owned: boolean
}) {
  const [receipt, setReceipt] = useState("")
  const { pending, send, notice } = useDecision()
  function decide(action: "claim" | "submit" | "skip") {
    send(
      () =>
        processDirectory({
          id,
          revision,
          action,
          receipt: action === "submit" ? receipt : "",
        }),
      action === "claim"
        ? "Assigned to you"
        : action === "submit"
          ? "Receipt saved"
          : "Credit returned",
    )
  }
  return (
    <div className="space-y-3">
      {owned ? (
        <>
          <Label className="grid gap-2">
            Shareable directory receipt
            <Input
              type="url"
              placeholder="https://"
              maxLength={2048}
              value={receipt}
              onChange={(e) => setReceipt(e.target.value)}
            />
          </Label>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => decide("skip")}
            >
              Unable to submit · return credit
            </Button>
            <Button
              className="member-primary"
              disabled={pending || !receipt.trim()}
              pending={pending}
              onClick={() => decide("submit")}
            >
              Save submission receipt
            </Button>
          </div>
        </>
      ) : (
        <Button
          variant="outline"
          disabled={pending}
          pending={pending}
          onClick={() => decide("claim")}
        >
          Claim for one hour
        </Button>
      )}
      {notice}
    </div>
  )
}

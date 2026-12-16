"use client"

import {
  Skeleton,
  SkeletonLine,
  SkeletonRegion,
} from "@/components/atoms/skeleton"
import { type ReactNode, useEffect, useRef, useState } from "react"
import {
  Check,
  CheckCircle2,
  Copy,
  Globe2,
  Loader2,
  ShieldCheck,
} from "lucide-react"
import { Disclosure } from "@/components/atoms/disclosure"
import { Button } from "@/components/atoms/button"
import {
  checkDomainTxtAction,
  getVerificationRecordAction,
  verifyProductDomainAction,
} from "@/actions/products/actions"
import { getRootDomain } from "@/lib/domain"

function RecordRow({ label, value }: { label: string; value: string }) {
  const code = useRef<HTMLElement>(null)
  const [feedback, setFeedback] = useState("")
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(""), 2500)
    return () => clearTimeout(timer)
  }, [feedback])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback("Copied")
    } catch {
      if (code.current) {
        const range = document.createRange()
        range.selectNodeContents(code.current)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
      setFeedback("Copy manually")
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
      <dt className="w-12 shrink-0 text-xs font-medium text-[#526964]">
        {label}
      </dt>
      <dd className="flex min-w-0 flex-1 items-center gap-2">
        <code
          ref={code}
          className="flex-1 text-[13px] leading-5 break-all select-all"
        >
          {value}
        </code>
        {label !== "Type" && (
          <Button
            variant="ghost"
            size="auto"
            type="button"
            aria-label={`Copy ${label.toLowerCase()}`}
            onClick={copy}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-[#245c4c] hover:bg-[#e3efe7]"
          >
            {feedback === "Copied" ? <Check size={16} /> : <Copy size={15} />}
          </Button>
        )}
      </dd>
      <span role="status" className="text-xs text-[#245c4c] empty:hidden">
        {feedback}
      </span>
    </div>
  )
}

function RecordDetails({ txt }: { txt: string }) {
  return (
    <dl className="divide-y divide-[#e1ebe5] rounded-md border border-[#d7e5dc] bg-white">
      <RecordRow label="Type" value="TXT" />
      <RecordRow label="Host" value="@" />
      <RecordRow label="Value" value={txt} />
    </dl>
  )
}

type Props = {
  website: string
  productId?: string
  record?: string
  collapsible?: boolean
  verified: boolean
  verifiedDate?: ReactNode
  onResult?: (verified: boolean, record: string) => void
}

export function DomainVerificationPanel({
  website,
  productId,
  record,
  verified,
  collapsible = false,
  verifiedDate,
  onResult,
}: Props) {
  const domain = getRootDomain(website)
  const [txt, setTxt] = useState(record)
  const [attempt, setAttempt] = useState(0)
  const [loadFailed, setLoadFailed] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<boolean>()
  const success = result ?? verified
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  useEffect(() => {
    if (!domain || txt || success) return
    let ignore = false
    void getVerificationRecordAction(website)
      .then((value) => {
        if (ignore) return
        if (value) setTxt(value)
        else setLoadFailed(true)
      })
      .catch(() => {
        if (!ignore) setLoadFailed(true)
      })
    return () => {
      ignore = true
    }
  }, [domain, website, txt, attempt, success])

  async function verify() {
    setPending(true)
    setError("")
    try {
      const response = productId
        ? await verifyProductDomainAction(productId)
        : await checkDomainTxtAction(website, txt)
      if (!active.current) return
      if (response.error) {
        setError(response.error)
        return
      }
      const matched = !!response.success
      setResult(matched)
      onResult?.(matched, txt ?? "")
    } catch {
      setError("We couldn’t check the record. Please try again.")
    } finally {
      setPending(false)
    }
  }
  if (!domain)
    return (
      <p className="text-sm text-[#526964]">
        Add a product website to see your DNS record.
      </p>
    )
  const controls = (
    <>
      {success ? (
        <>
          <p className="leading-6 text-[#526964]">
            {verifiedDate && result === undefined && (
              <>Verified on {verifiedDate}. </>
            )}
            Keep the TXT record in your DNS settings so Shipyard can confirm
            ownership again.
          </p>
          {txt && (
            <Disclosure
              className="space-y-2"
              summaryClassName="text-sm font-medium text-[#245c4c]"
              summary="View TXT record"
            >
              <RecordDetails txt={txt} />
            </Disclosure>
          )}
        </>
      ) : (
        <>
          <div className="space-y-3">
            <h3 className="font-semibold">1. Add a DNS record</h3>
            <p className="leading-5 text-[#526964]">
              Open DNS settings for{" "}
              <strong className="break-all">{domain}</strong> at your domain
              provider. Add a new record and leave TTL at its default.
            </p>
            {txt ? (
              <RecordDetails txt={txt} />
            ) : loadFailed ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setLoadFailed(false)
                  setAttempt((n) => n + 1)
                }}
              >
                Retry loading record
              </Button>
            ) : (
              <SkeletonRegion
                label="Loading record…"
                className="divide-y rounded-md border bg-white"
              >
                {["w-12", "w-8", "w-full"].map((width, index) => (
                  <div
                    className="flex items-center gap-3 px-3 py-2"
                    key={width}
                  >
                    <SkeletonLine className="w-12 shrink-0 text-xs" />
                    <SkeletonLine
                      className={`${width} text-[13px] leading-5`}
                    />
                    {index > 0 && (
                      <Skeleton
                        className="ml-auto size-8 shrink-0"
                        tone="soft"
                      />
                    )}
                  </div>
                ))}
              </SkeletonRegion>
            )}
            <p className="text-xs leading-5 text-[#526964]">
              If your provider uses a blank host for the root domain, leave it
              empty instead of entering @.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold">2. Save the record and check DNS</h3>
            <p className="leading-5 text-[#526964]">
              Save the change with your provider, then check here. You can also
              verify after launch.
            </p>
          </div>
        </>
      )}
      {error ? (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
          {error}
        </p>
      ) : (
        result === false &&
        !pending && (
          <p
            role="status"
            className="rounded-md bg-amber-50 p-3 leading-5 text-amber-900"
          >
            Record not found yet. Check the host and value, then allow a few
            minutes for DNS to update before retrying.
          </p>
        )
      )}
      <Button
        type="button"
        variant={success ? "outline" : "default"}
        size="sm"
        aria-busy={pending}
        disabled={pending || (!success && !txt)}
        onClick={verify}
        className={
          success ? "" : "rounded-md bg-[#245c4c] text-white hover:bg-[#194638]"
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
        {pending
          ? "Checking DNS…"
          : success
            ? "Recheck DNS"
            : result === false || error
              ? "Check again"
              : "Verify domain"}
      </Button>
    </>
  )
  if (collapsible) {
    return (
      <Disclosure
        className="text-sm"
        summaryClassName="gap-3 p-5 hover:bg-[#f7faf8] sm:px-6"
        summary={
          <>
            <ShieldCheck
              size={21}
              className="shrink-0 text-primary"
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Domain verification</span>
              <span className="mt-0.5 block text-[13px] wrap-anywhere text-[#526964]">
                {domain}
              </span>
            </span>
            <span
              role="status"
              className={
                success
                  ? "font-medium text-[#206343]"
                  : "font-medium text-[#81560e]"
              }
            >
              {success ? "Verified" : "Verify"}
            </span>
          </>
        }
      >
        <div className="space-y-4 border-t p-5 sm:px-6" aria-busy={pending}>
          {controls}
        </div>
      </Disclosure>
    )
  }
  return (
    <div className="space-y-5 text-sm text-[#193832]" aria-busy={pending}>
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#d7e5dc] bg-[#f4f9f5] p-3">
        {success ? (
          <CheckCircle2 size={19} className="text-[#247253]" />
        ) : (
          <Globe2 size={19} className="text-[#245c4c]" />
        )}
        <strong className="min-w-0 flex-1 break-all">{domain}</strong>
        <span className="text-xs font-medium text-[#346351]" role="status">
          {success ? "Verified" : "Optional"}
        </span>
      </div>
      {controls}
    </div>
  )
}

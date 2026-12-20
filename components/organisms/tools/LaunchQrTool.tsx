"use client"

import { useState } from "react"
import { urlQrSvg } from "@/lib/tools/qr-code"
import { Input } from "@/components/atoms/input"
import { Button } from "@/components/atoms/button"
import { webAddress } from "@/lib/tools/local-source"
import {
  DownloadTextButton,
  ToolField,
  ToolInputPanel,
  ToolPanel,
} from "./ToolWorkspaceUi"

export function LaunchQrTool() {
  const [input, setInput] = useState("")
  const [result, setResult] = useState<{ url: string; svg: string } | null>(
    null,
  )
  const [error, setError] = useState("")
  function generate() {
    setError("")
    try {
      const url = webAddress(input.trim())
      if (url.username || url.password)
        throw new Error("Enter a URL without embedded credentials.")
      setResult({ url: url.href, svg: urlQrSvg(url) })
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "This URL is too long for a QR code. Try a shorter link.",
      )
    }
  }
  return (
    <div className="space-y-5">
      <ToolInputPanel>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            generate()
          }}
        >
          <ToolField htmlFor="qr-url" label="Destination URL">
            <Input
              id="qr-url"
              inputMode="url"
              autoCapitalize="none"
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setResult(null)
                setError("")
              }}
              placeholder="https://example.com/launch"
              required
            />
          </ToolField>
          <Button type="submit" disabled={!input.trim()}>
            Generate QR code
          </Button>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </form>
      </ToolInputPanel>
      {result && (
        <ToolPanel
          id="qr-result"
          title="Launch QR code"
          action={
            <DownloadTextButton
              content={result.svg}
              filename="launch-qr.svg"
              mimeType="image/svg+xml"
              label="Download SVG"
            />
          }
        >
          {/* The image contains only locally generated QR geometry. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`}
            width="240"
            height="240"
            alt="QR code for the destination below"
            className="mx-auto aspect-square max-w-full"
          />
          <p className="mt-3 break-all text-center text-sm">{result.url}</p>
        </ToolPanel>
      )}
    </div>
  )
}

"use client"

import { useEffect } from "react"
import "./global-error.css"

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(
      "Global Error Handler:",
      error.message,
      error.stack,
      error.digest,
    )
  }, [error])
  return (
    <html lang="en">
      <head>
        <title>Page unavailable | Shipyard HQ</title>
      </head>
      <body className="service-error">
        <main>
          <p className="service-brand">Shipyard HQ</p>
          <h1>This page couldn’t load</h1>
          <p>
            Try loading the page again. If the problem continues, contact
            support{error.digest ? " with the reference below" : ""}.
          </p>
          {error.digest && (
            <p className="service-reference">
              Error reference <code>{error.digest}</code>
            </p>
          )}
          <div className="service-actions">
            <button type="button" onClick={retry}>
              Try again
            </button>
            {/* Use document navigation to leave the failed root layout. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">Return home</a>
            <a href="mailto:support@shipyardhq.dev">Contact support</a>
          </div>
        </main>
      </body>
    </html>
  )
}

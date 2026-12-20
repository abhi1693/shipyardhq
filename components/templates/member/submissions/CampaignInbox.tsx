"use client"

import { useRef, useState, useTransition } from "react"
import { Mail } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { Input } from "@/components/atoms/input"
import { Label } from "@/components/atoms/label"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/atoms/dialog"
import {
  INBOX_LIFETIME_DAYS,
  inboxInput,
  allowsInboxOrigin,
  type ChangeInboxInput,
} from "@/lib/submissions/input"
import type { Campaign } from "@/lib/submissions/campaigns"
import { Check, dateLabel, muted, type Result } from "./Parts"

const errors = {
  email: "Enter the email address for the campaign inbox.",
  username:
    "Enter a valid username or leave it blank to use the email address.",
  password: "Enter an app password for the campaign inbox.",
  authorized:
    "Confirm that you control this inbox and allow its use for this campaign.",
}

// Keep credentials in the inputs only. Reading them is an explicit save action.
export function useInboxEditor() {
  const [open, setOpen] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [error, setError] = useState("")
  const email = useRef<HTMLInputElement>(null)
  const username = useRef<HTMLInputElement>(null)
  const password = useRef<HTMLInputElement>(null)
  function show() {
    if (!allowsInboxOrigin(window.location.origin)) {
      setError("Open Shipyard over HTTPS to add an inbox.")
      return
    }
    setOpen(true)
    setError("")
  }
  function close() {
    if (password.current) password.current.value = ""
    setOpen(false)
    setError("")
    setAuthorized(false)
  }
  function read() {
    if (!open) return
    const result = inboxInput.safeParse({
      email: email.current?.value,
      username: username.current?.value,
      password: password.current?.value,
      authorized,
    })
    if (!result.success) {
      const field = result.error.issues[0].path[0] as keyof typeof errors
      setError(errors[field])
      document.getElementById("inbox-" + field)?.focus()
      return
    }
    setError("")
    return result.data
  }
  return {
    open,
    show,
    close,
    read,
    error,
    clearError: () => setError(""),
    email,
    username,
    password,
    authorized,
    setAuthorized,
  }
}

type Editor = ReturnType<typeof useInboxEditor>

type InboxAction = (input: ChangeInboxInput) => Promise<Result>

type Context =
  | { campaign: Campaign; inboxAction: InboxAction }
  | { campaign?: never; inboxAction?: never }

export function InboxSection({
  editor,
  canStoreInbox,
  pending,
  campaign,
  inboxAction,
}: Context & { editor: Editor; canStoreInbox: boolean; pending: boolean }) {
  const { email, username, password } = editor
  const [busy, run] = useTransition()
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState("")
  const saved = campaign?.inbox
  const editable = !campaign || campaign.canCancel
  const disabled = busy || pending
  if (!editable && !saved) return null

  function clearError() {
    if (editor.error) editor.clearError()
    if (error) setError("")
  }

  function update(remove: boolean) {
    if (!campaign || !inboxAction || disabled) return
    const inbox = remove ? null : editor.read()
    if (inbox === undefined) return
    run(async () => {
      setError("")
      try {
        const result = await inboxAction({
          campaignId: campaign.id,
          version: campaign.updatedAt.toISOString(),
          inbox,
        })
        if (result.error) return setError(result.error)
        setRemoving(false)
        editor.close()
      } catch {
        setError("Connection interrupted. Refresh before trying again.")
      }
    })
  }
  return (
    <section
      aria-label="Campaign inbox"
      className={
        campaign
          ? "member-panel mb-4 space-y-4 p-4 sm:px-5"
          : "space-y-4 border-t pt-4"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-semibold">
            <Mail className="size-4 text-primary" aria-hidden />
            Campaign inbox
            {!saved && (
              <span className="text-sm font-normal text-[#526964]">
                Optional
              </span>
            )}
          </h2>
          <p className={"mt-1 wrap-anywhere " + muted}>
            {saved ? (
              <>
                {saved.addressHint || "Inbox saved"} · Expires{" "}
                {dateLabel(saved.expiresAt)}
              </>
            ) : (
              "Use a dedicated inbox for directory sign-ups and verification emails."
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {editable && canStoreInbox && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              aria-expanded={editor.open}
              onClick={() => {
                setError("")
                if (editor.open) editor.close()
                else editor.show()
              }}
            >
              {editor.open
                ? campaign
                  ? "Cancel edit"
                  : "Skip inbox"
                : saved
                  ? "Replace inbox"
                  : "Add inbox"}
            </Button>
          )}
          {saved && !editor.open && (
            <Dialog
              open={removing}
              onOpenChange={(value) => {
                if (busy) return
                setError("")
                setRemoving(value)
              }}
            >
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={disabled}>
                  Remove inbox
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Remove the campaign inbox?</DialogTitle>
                  <DialogDescription>
                    This erases the saved login and keeps the campaign. Revoke
                    the app password with your email provider too.
                  </DialogDescription>
                </DialogHeader>
                {error && (
                  <p className="text-sm text-red-800" role="alert">
                    {error}
                  </p>
                )}
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" disabled={busy}>
                      Keep inbox
                    </Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    pending={busy}
                    onClick={() => update(true)}
                  >
                    Confirm removal
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
      {!canStoreInbox && editable && (
        <p className={muted}>
          Inbox setup is unavailable right now. You can add an inbox later.
        </p>
      )}
      {editor.open && (
        <fieldset
          className="min-w-0 space-y-3"
          disabled={disabled}
          onInput={clearError}
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="inbox-email">Inbox email</Label>
              <Input
                ref={email}
                id="inbox-email"
                type="email"
                autoComplete="off"
                placeholder="launch@example.com"
                maxLength={254}
                spellCheck={false}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inbox-username">Username (if different)</Label>
              <Input
                ref={username}
                id="inbox-username"
                autoComplete="off"
                spellCheck={false}
                maxLength={254}
                placeholder="Defaults to inbox email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inbox-password">App password</Label>
              <Input
                ref={password}
                id="inbox-password"
                type="password"
                maxLength={1024}
                required
                autoComplete="new-password"
              />
            </div>
          </div>
          <p className={muted}>
            Use an app password from your email provider. Never share your
            personal email password.
            {saved && " Saving a replacement erases the previous login."}
          </p>
          {process.env.NODE_ENV === "development" &&
            window.location.protocol === "http:" && (
              <p className="text-sm text-[#81560e]">
                Development over HTTP. Use test credentials only.
              </p>
            )}
          <Check
            id="inbox-authorized"
            checked={editor.authorized}
            onChange={(checked) => {
              clearError()
              editor.setAuthorized(checked)
            }}
          >
            I control this inbox and allow Shipyard to store its encrypted login
            for this campaign for up to {INBOX_LIFETIME_DAYS} days.
          </Check>
        </fieldset>
      )}
      {(editor.error || (error && !removing)) && (
        <p className="text-sm text-red-800" role="alert">
          {editor.error || error}
        </p>
      )}
      {campaign && editor.open && (
        <Button
          className="member-primary"
          pending={busy}
          onClick={() => update(false)}
        >
          Save inbox
        </Button>
      )}
    </section>
  )
}

export function SavedInbox({
  campaign,
  canStoreInbox,
  inboxAction,
}: {
  campaign: Campaign
  canStoreInbox: boolean
  inboxAction: InboxAction
}) {
  const editor = useInboxEditor()
  return (
    <InboxSection
      editor={editor}
      campaign={campaign}
      canStoreInbox={canStoreInbox}
      inboxAction={inboxAction}
      pending={false}
    />
  )
}

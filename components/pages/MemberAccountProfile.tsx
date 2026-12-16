"use client"

import { navigateDocument } from "@/lib/ui/navigateDocument"
import { SkeletonRegion } from "@/components/atoms/skeleton"
import { AuthLoadError } from "@/components/molecules/AuthLoadError"
import {
  MemberProfileSkeleton,
  ProviderOptionsSkeleton,
} from "@/components/molecules/MemberProfileSkeleton"
import { useReverification, useUser } from "@clerk/nextjs"
import type {
  CreateExternalAccountParams,
  EmailAddressResource,
  ExternalAccountResource,
  UpdateUserParams,
} from "@clerk/nextjs/types"
import { Mail, Plus, Upload } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, type ChangeEvent, type SubmitEvent } from "react"
import { toast } from "sonner"

import {
  deleteCurrentMemberAccountAction,
  refreshMemberProfileAction,
} from "@/actions/member/account/actions"
import { Button } from "@/components/atoms/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog"
import { Input } from "@/components/atoms/input"
import { ProviderLogo } from "@/components/atoms/ProviderLogo"
import { providerLabel, useOAuthProviders } from "@/hooks/useOAuthProviders"
import { useAccountVerification } from "@/hooks/useAccountVerification"
import { AccountVerificationDialog } from "@/components/organisms/AccountVerificationDialog"
import { UserAvatarProfile } from "@/components/molecules/UserAvatarProfile"
import { getErrorMessage } from "@/lib/auth/form-error"
import { HOME_PATH, MEMBER_ACCOUNT_PROFILE_PATH } from "@/lib/routes"

export type MemberAccountProfileData = {
  email: string
  role: string
  createdAt: string
}

type Change =
  | { type: "profile" }
  | { type: "add" }
  | { type: "verify"; email: EmailAddressResource }
  | { type: "remove"; email: EmailAddressResource }
  | { type: "disconnect"; account: ExternalAccountResource; provider: string }
  | { type: "delete" }

function changeLabels(change: Change, primary: string) {
  switch (change.type) {
    case "profile":
      return [
        "Edit profile",
        "This name is shown on your maker profile.",
        "Save changes",
      ]
    case "add":
      return [
        "Add email address",
        "We’ll send a 6-digit code to verify your email.",
        "Send code",
      ]
    case "verify":
      return [
        "Verify email address",
        `Enter the 6-digit code sent to ${change.email.emailAddress}.`,
        "Verify email",
      ]
    case "remove":
      return [
        "Remove email address?",
        `You’ll no longer be able to sign in with ${change.email.emailAddress}.`,
        "Remove email",
      ]
    case "disconnect":
      return [
        `Disconnect ${change.provider}?`,
        `You’ll need another way to sign in after disconnecting ${change.provider}.`,
        "Disconnect",
      ]
    case "delete":
      return [
        "Delete account?",
        `This permanently removes your products, media and access to Shipyard. Type ${primary} to confirm.`,
        "Delete permanently",
      ]
  }
}

const labelClass = "grid gap-2 text-sm font-medium"
const rowClass =
  "flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm sm:px-5"
const danger = "border-red-200 bg-white text-red-800 hover:bg-red-50"

export default function MemberAccountProfile({
  profile,
}: {
  profile: MemberAccountProfileData
}) {
  const router = useRouter()
  const { loaded: providersLoaded, failed, providers } = useOAuthProviders()
  const { user, isLoaded } = useUser()
  const [dialog, setDialog] = useState<Change | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState("")
  const verification = useAccountVerification()
  const updateProfile = useReverification(
    (params: UpdateUserParams) => user?.update(params),
    verification.options,
  )
  const createEmail = useReverification(
    (email: string) => user?.createEmailAddress({ email }),
    verification.options,
  )
  const removeEmail = useReverification(
    (email: EmailAddressResource) => email.destroy(),
    verification.options,
  )
  const connect = useReverification(
    (params: CreateExternalAccountParams) =>
      user?.createExternalAccount(params),
    verification.options,
  )
  const disconnect = useReverification(
    (account: ExternalAccountResource) => account.destroy(),
    verification.options,
  )
  const deleteAccount = useReverification(
    deleteCurrentMemberAccountAction,
    verification.options,
  )

  if (!isLoaded)
    return failed ? (
      <section className="member-panel p-5">
        <h1 className="mb-3 text-lg font-semibold">Account settings</h1>
        <AuthLoadError message="Your account couldn’t load." />
      </section>
    ) : (
      <MemberProfileSkeleton />
    )
  if (!user) return <p role="alert">Sign in again to manage your account.</p>

  const account = user
  const primary = account.primaryEmailAddress?.emailAddress ?? profile.email
  const displayName =
    [account.firstName, account.lastName].filter(Boolean).join(" ") || primary
  const providerFor = (value: string) =>
    providers.find(
      (p) => p.strategy === value || p.strategy === `oauth_${value}`,
    )
  const available = providers.filter(
    (p) =>
      !account.externalAccounts.some(
        (a) => providerFor(a.provider)?.strategy === p.strategy,
      ),
  )
  const [title, description, submitLabel] = dialog
    ? changeLabels(dialog, primary)
    : []
  const destructive =
    dialog && ["remove", "disconnect", "delete"].includes(dialog.type)

  function show(change: Change | null) {
    setDialog(change)
    setError("")
  }

  async function run(key: string, task: () => Promise<void>) {
    if (busy) return
    setBusy(key)
    setError("")
    try {
      await task()
    } catch (cause) {
      const message = getErrorMessage(
        cause,
        "We couldn’t save this change. Please try again.",
      )
      if (dialog) setError(message)
      else toast.error(message)
    } finally {
      setBusy(null)
    }
  }

  async function saved(message: string, syncProfile = false) {
    await account.reload()
    if (syncProfile) {
      await refreshMemberProfileAction()
      router.refresh()
    }
    show(null)
    toast.success(message)
  }

  async function sendCode(email: EmailAddressResource) {
    await email.prepareVerification({ strategy: "email_code" })
    show({ type: "verify", email })
    toast.success("Verification code sent")
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!dialog) return
    const data = new FormData(event.currentTarget)
    const field = (key: string) => String(data.get(key) ?? "").trim()
    void run(dialog.type, async () => {
      switch (dialog.type) {
        case "profile":
          await updateProfile({
            firstName: field("firstName") || null,
            lastName: field("lastName") || null,
          })
          return saved("Profile updated", true)
        case "add": {
          const address = field("email")
          const existing = account.emailAddresses.find(
            (e) => e.emailAddress.toLowerCase() === address.toLowerCase(),
          )
          if (existing?.verification?.status === "verified")
            return setError("That email address is already on your account.")
          const email = existing ?? (await createEmail(address))
          if (!email) return setError("We couldn’t add that email address.")
          return sendCode(email)
        }
        case "verify": {
          const result = await dialog.email.attemptVerification({
            code: field("code"),
          })
          if (result.verification.status !== "verified")
            return setError("Check the code or request a new one.")
          return saved("Email address verified")
        }
        case "remove":
          await removeEmail(dialog.email)
          return saved("Email address removed")
        case "disconnect":
          await disconnect(dialog.account)
          return saved(`${dialog.provider} disconnected`)
        case "delete": {
          if (field("email") !== primary)
            return setError("Enter your primary email exactly as shown.")
          const result = await deleteAccount(field("email"))
          if (result && "success" in result && result.success)
            await navigateDocument(HOME_PATH)
          else
            setError(
              result && "error" in result && typeof result.error === "string"
                ? result.error
                : "Your account could not be deleted.",
            )
        }
      }
    })
  }

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
        file.type,
      ) ||
      !file.size ||
      file.size > 5 * 1024 * 1024
    ) {
      toast.error("Choose a JPG, PNG, GIF or WebP image up to 5 MB.")
      return
    }
    void run("photo", async () => {
      await account.setProfileImage({ file })
      await saved("Profile photo updated")
    })
  }

  return (
    <div>
      <header className="member-heading">
        <h1>Account settings</h1>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(17rem,0.7fr)_minmax(0,1.3fr)]">
        <section className="member-panel xl:row-span-3">
          <div className="member-panel-heading border-b">
            <h2>Profile</h2>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => show({ type: "profile" })}
            >
              Edit profile
            </Button>
          </div>
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap items-center gap-4">
              <UserAvatarProfile
                user={account}
                size={64}
                className="rounded-full"
              />
              <label
                aria-busy={busy === "photo"}
                data-shimmer={busy === "photo" ? "" : undefined}
                className="member-link relative overflow-hidden inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md focus-within:outline-2 focus-within:outline-offset-2"
              >
                <Upload size={16} aria-hidden />
                {busy === "photo" ? "Uploading…" : "Change photo"}
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  disabled={!!busy}
                  className="sr-only"
                  onChange={upload}
                />
              </label>
            </div>
            <div className="space-y-1 wrap-anywhere">
              <p className="font-semibold">{displayName}</p>
              {displayName !== primary && (
                <p className="text-sm text-[#526964]">{primary}</p>
              )}
              <p className="pt-2 text-xs text-[#526964]">
                <span className="capitalize">{profile.role}</span> · Joined{" "}
                {new Date(profile.createdAt).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </p>
            </div>
          </div>
        </section>
        <section className="member-panel">
          <div className="member-panel-heading border-b">
            <h2>Email addresses</h2>
            <Button
              variant="outline"
              disabled={!!busy}
              onClick={() => show({ type: "add" })}
            >
              <Plus aria-hidden />
              Add email
            </Button>
          </div>
          <ul className="divide-y">
            {account.emailAddresses.map((email) => {
              const isPrimary = email.emailAddress === primary
              const verified = email.verification?.status === "verified"
              return (
                <li className={rowClass} key={email.id}>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Mail size={16} aria-hidden className="text-[#526964]" />
                    <span className="wrap-anywhere">{email.emailAddress}</span>
                    {isPrimary && (
                      <span className="rounded bg-[#e4f0e9] px-2 py-1 text-xs font-medium text-[#245c4c]">
                        Primary
                      </span>
                    )}
                    {!verified && (
                      <span className="text-xs text-amber-800">Unverified</span>
                    )}
                  </div>
                  {(!verified || !isPrimary) && (
                    <div className="flex flex-wrap gap-2">
                      {!verified ? (
                        <Button
                          variant="outline"
                          disabled={!!busy}
                          pending={busy === email.id}
                          pendingLabel="Sending…"
                          onClick={() => run(email.id, () => sendCode(email))}
                        >
                          Verify email
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          disabled={!!busy}
                          pending={busy === email.id}
                          pendingLabel="Updating…"
                          onClick={() =>
                            run(email.id, async () => {
                              await updateProfile({
                                primaryEmailAddressId: email.id,
                              })
                              await saved("Primary email updated", true)
                            })
                          }
                        >
                          Make primary
                        </Button>
                      )}
                      {!isPrimary && (
                        <Button
                          variant="outline"
                          className={danger}
                          disabled={!!busy}
                          onClick={() => show({ type: "remove", email })}
                          aria-label={`Remove ${email.emailAddress}`}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
        <section className="member-panel">
          <div className="member-panel-heading">
            <h2>Connected accounts</h2>
          </div>
          {account.externalAccounts.map((item) => {
            const option = providerFor(item.provider)
            const provider = option?.label ?? providerLabel(item.provider)
            const verify =
              item.verification?.status !== "verified" &&
              item.verification?.externalVerificationRedirectURL
            return (
              <div className={rowClass + " border-t"} key={item.id}>
                <div className="flex min-w-0 items-center gap-3">
                  <ProviderLogo label={provider} logo={option?.logo} />
                  <div className="wrap-anywhere">
                    <p className="font-medium">{provider}</p>
                    <p className="text-xs text-[#526964]">
                      {item.emailAddress ?? item.username}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {verify && (
                    <a href={verify.href} className="member-link">
                      Verify
                    </a>
                  )}
                  <Button
                    variant="outline"
                    className={danger}
                    disabled={!!busy}
                    onClick={() =>
                      show({ type: "disconnect", account: item, provider })
                    }
                  >
                    Disconnect
                  </Button>
                </div>
              </div>
            )
          })}
          {failed ? (
            <AuthLoadError
              message="Sign-in providers couldn’t load."
              className="auto-rows-fr border-t p-5 sm:grid-cols-2"
            />
          ) : !providersLoaded ? (
            <SkeletonRegion label="Loading sign-in providers">
              <ProviderOptionsSkeleton
                connected={account.externalAccounts.length}
              />
            </SkeletonRegion>
          ) : available.length ? (
            <div className="grid gap-3 border-t p-5 sm:grid-cols-2">
              {available.map((option) => (
                <Button
                  key={option.strategy}
                  pending={busy === option.strategy}
                  variant="outline"
                  className="h-auto min-h-10 justify-start whitespace-normal"
                  disabled={!!busy}
                  onClick={() =>
                    run(option.strategy, async () => {
                      const result = await connect({
                        strategy: option.strategy,
                        redirectUrl: new URL(
                          MEMBER_ACCOUNT_PROFILE_PATH,
                          window.location.origin,
                        ).href,
                      })
                      const url =
                        result?.verification?.externalVerificationRedirectURL
                      if (url) await navigateDocument(url.href)
                      else await saved("Connected account added")
                    })
                  }
                >
                  <ProviderLogo label={option.label} logo={option.logo} />
                  {busy === option.strategy
                    ? "Connecting…"
                    : `Connect ${option.label}`}
                </Button>
              ))}
            </div>
          ) : (
            !account.externalAccounts.length && (
              <p className="px-5 pb-5 text-sm text-[#526964]">
                No sign-in providers available.
              </p>
            )
          )}
        </section>
        <section className="member-panel flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-48 flex-1">
            <h2 className="font-semibold">Delete account</h2>
            <p className="mt-1 text-sm text-[#526964]">
              Permanently remove your account and products.
            </p>
          </div>
          <Button
            variant="outline"
            disabled={!!busy}
            className={danger}
            onClick={() => show({ type: "delete" })}
          >
            Delete account
          </Button>
        </section>
      </div>

      <Dialog
        open={!!dialog}
        onOpenChange={(open) => {
          if (!open && !busy) show(null)
        }}
      >
        {dialog && (
          <DialogContent showCloseButton={!busy} className="text-[#182e33]">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription className="wrap-anywhere text-[#526964]">
                {description}
              </DialogDescription>
            </DialogHeader>
            <form
              key={dialog.type}
              onSubmit={submit}
              className="grid gap-4"
              aria-busy={!!busy}
            >
              {dialog.type === "profile" && (
                <>
                  <label className={labelClass}>
                    First name
                    <Input
                      name="firstName"
                      autoComplete="given-name"
                      maxLength={100}
                      pattern=".*\S.*"
                      title="Enter a name or leave this blank"
                      defaultValue={account.firstName ?? ""}
                    />
                  </label>
                  <label className={labelClass}>
                    Last name
                    <Input
                      name="lastName"
                      autoComplete="family-name"
                      maxLength={100}
                      pattern=".*\S.*"
                      title="Enter a name or leave this blank"
                      defaultValue={account.lastName ?? ""}
                    />
                  </label>
                </>
              )}
              {(dialog.type === "add" || dialog.type === "delete") && (
                <label className={labelClass}>
                  {dialog.type === "delete" ? "Primary email" : "Email address"}
                  <Input
                    name="email"
                    type="email"
                    required
                    maxLength={254}
                    autoCapitalize="none"
                    autoComplete={dialog.type === "delete" ? "off" : "email"}
                  />
                </label>
              )}
              {dialog.type === "verify" && (
                <label className={labelClass}>
                  Verification code
                  <Input
                    name="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    pattern="[0-9]{6}"
                    maxLength={6}
                    title="Enter the 6-digit code"
                  />
                </label>
              )}
              {error && (
                <p role="alert" className="text-sm text-red-800">
                  {error}
                </p>
              )}
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!!busy}
                  onClick={() => show(null)}
                >
                  Cancel
                </Button>
                {dialog.type === "verify" && (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={!!busy}
                    pending={busy === "resend"}
                    pendingLabel="Sending…"
                    onClick={() => run("resend", () => sendCode(dialog.email))}
                  >
                    Resend code
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={!!busy}
                  pending={busy === dialog.type}
                  pendingLabel={destructive ? "Removing…" : "Saving…"}
                  className={
                    destructive
                      ? "bg-red-700 text-white hover:bg-red-800"
                      : "bg-[#245c4c] text-white hover:bg-[#194737]"
                  }
                >
                  {submitLabel}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
      {verification.request && (
        <AccountVerificationDialog
          request={verification.request}
          onClose={verification.close}
        />
      )}
    </div>
  )
}

type AuthErrorPayload = {
  errors?: Array<{
    longMessage?: string
    message?: string
  }>
  longMessage?: string
  message?: string
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null) {
    const payload = error as AuthErrorPayload
    return (
      payload.errors?.[0]?.longMessage ??
      payload.errors?.[0]?.message ??
      payload.longMessage ??
      payload.message?.replace(/^Clerk:\s*/i, "").split("\n\n")[0] ??
      fallback
    )
  }

  return fallback
}

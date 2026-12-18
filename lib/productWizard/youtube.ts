export function youtubeVideoId(value?: string | null) {
  const input = value?.trim()
  if (!input) return null
  const url = URL.parse(
    /^https?:\/\//i.test(input) ? input : `https://${input}`,
  )
  if (!url || url.username || url.password || url.port) return null

  const host = url.hostname.replace(/^(?:www|m|music)\./, "")
  const path = url.pathname.replace(/\/$/, "")
  let id: string | null | undefined
  if (host === "youtu.be") id = path.slice(1)
  else if (host === "youtube.com" && path === "/watch")
    id = url.searchParams.get("v")
  else if (host === "youtube.com" || host === "youtube-nocookie.com")
    id = path.match(/^\/(?:shorts|embed|live|v)\/([^/]+)$/)?.[1]

  return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
}

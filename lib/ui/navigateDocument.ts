// A successful location.assign() starts a request. Keep the initiating action
// pending until we leave, or release it if the user stops or restores the page.
export async function navigateDocument(url: string | URL) {
  const listeners = new AbortController()
  const options = { once: true, signal: listeners.signal }
  const { promise, resolve } = Promise.withResolvers<void>()
  const finish = () => resolve()
  window.addEventListener("pagehide", finish, options)
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted) finish()
    },
    options,
  )
  window.navigation?.addEventListener(
    "navigate",
    (event) => event.signal.addEventListener("abort", finish, options),
    options,
  )
  // A blocked request may not dispatch any of the navigation events.
  const timeout = window.setTimeout(finish, 15000)
  try {
    window.location.assign(url)
    await promise
  } finally {
    window.clearTimeout(timeout)
    listeners.abort()
  }
}

import { useSyncExternalStore } from "react"

const mobileQuery = "(width < 768px)"

function subscribe(notify: () => void) {
  const media = window.matchMedia(mobileQuery)
  media.addEventListener("change", notify)
  return () => media.removeEventListener("change", notify)
}

export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(mobileQuery).matches,
    () => false,
  )
}

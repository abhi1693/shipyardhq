type Ticket = { id: string; token: string }
export const placementEndpoint = "/api/advertising/placements"

function report({ id, token }: Ticket, event: "view" | "click") {
  void fetch(placementEndpoint, {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, token, event }),
  }).catch(() => {})
}

export function measurePlacement(link: HTMLAnchorElement, item: Ticket) {
  if (navigator.webdriver || typeof IntersectionObserver === "undefined") return
  function click(event: MouseEvent) {
    if (!event.composedPath().includes(link)) return
    if (event.type === "click" || event.button === 1) report(item, "click")
  }
  // AdDocumentBoundary intercepts same-site links in document capture.
  window.addEventListener("click", click, true)
  link.addEventListener("auxclick", click)
  let timer: number | undefined
  let visible = false
  let viewed = false
  function check() {
    window.clearTimeout(timer)
    if (!viewed && visible && !document.hidden) {
      timer = window.setTimeout(() => {
        viewed = true
        observer.disconnect()
        report(item, "view")
      }, 1000)
    }
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5
      check()
    },
    { threshold: [0.5] },
  )
  observer.observe(link)
  document.addEventListener("visibilitychange", check)
  return () => {
    window.removeEventListener("click", click, true)
    link.removeEventListener("auxclick", click)
    observer.disconnect()
    window.clearTimeout(timer)
    document.removeEventListener("visibilitychange", check)
  }
}

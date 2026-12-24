// Template contents live in an inert document. Inspect them without adopting any
// nodes into the page, so embedded scripts, frames and images cannot run or load.
export function htmlSource(source: string) {
  const template = document.createElement("template")
  template.innerHTML = source
  return template.content
}

export function webAddress(value: string) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error("Enter an absolute http:// or https:// URL.")
  }
  if (!["https:", "http:"].includes(url.protocol))
    throw new Error("Use an HTTP or HTTPS address.")
  return url
}

export function publicWebAddress(value: string) {
  const url = webAddress(value)
  if (url.username || url.password)
    throw new Error("Enter a URL without embedded credentials.")
  return url
}

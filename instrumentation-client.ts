// Next 16.5 can replay an errored prerender from before this document's
// time origin. React clamps the start to zero but leaves the end negative.
if (process.env.NODE_ENV === "development") {
  const measure = performance.measure
  performance.measure = function (
    this: Performance,
    ...args: Parameters<Performance["measure"]>
  ) {
    const [, options] = args
    if (
      typeof options === "object" &&
      options?.start === 0 &&
      typeof options.end === "number" &&
      options.end < 0 &&
      options.detail?.react?.environment === "Prerender" &&
      options.detail.react.kind === "component"
    ) {
      args[1] = { ...options, end: 0 }
    }
    return measure.apply(this, args)
  }
}

// Delivered inside the router's transition for links, router calls and history.
export function onRouterTransitionStart() {
  window.dispatchEvent(new Event("shipyard:navigation-start"))
}

import type { ComponentProps } from "react"

// The search widget opens this top-layer host through an HTML command, even before hydration.
export function TopLayerDialog(props: ComponentProps<"dialog">) {
  return <dialog data-slot="top-layer-dialog" {...props} />
}

import type { ComponentProps } from "react"
import "./choice-inputs.css"

export function Slider(props: Omit<ComponentProps<"input">, "type">) {
  return <input {...props} type="range" data-slot="slider" />
}

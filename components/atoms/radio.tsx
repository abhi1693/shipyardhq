import type { ComponentProps } from "react"
import "./choice-inputs.css"

export function Radio(props: Omit<ComponentProps<"input">, "type">) {
  return <input {...props} type="radio" data-slot="radio" />
}

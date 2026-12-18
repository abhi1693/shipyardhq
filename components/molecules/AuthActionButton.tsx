import type { ComponentProps } from "react"
import { Button } from "@/components/atoms/button"

export function AuthActionButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      className="access-action"
      variant="link"
      size={null}
      {...props}
    />
  )
}

import { useEffect, useId, useRef, useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/atoms/button"
import { useClerkSettings } from "@/hooks/useOAuthProviders"
import { Input } from "@/components/atoms/input"

export function AuthPasswordField({
  newPassword = false,
  label = "Password",
  required = true,
}: {
  newPassword?: boolean
  label?: string
  required?: boolean
}) {
  const { settings } = useClerkSettings()
  const limits = newPassword ? settings?.passwordSettings : undefined
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const input = field.current
    return () => {
      if (input) input.value = ""
    }
  }, [])
  const [visible, setVisible] = useState(false)
  return (
    <div className="access-label">
      <label htmlFor={id}>
        {label}
        {!required && " (optional)"}
      </label>
      <div className="access-password">
        <Input
          ref={field}
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          required={required}
          autoComplete={newPassword ? "new-password" : "current-password"}
          minLength={limits?.min_length || undefined}
          maxLength={limits?.max_length || undefined}
          className="access-field"
        />
        <Button
          type="button"
          variant={null}
          size={null}
          className="access-password-toggle"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? (
            <EyeOff className="size-[18px]" aria-hidden />
          ) : (
            <Eye className="size-[18px]" aria-hidden />
          )}
        </Button>
      </div>
    </div>
  )
}

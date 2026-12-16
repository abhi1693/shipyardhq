import { stableUnitInterval } from "@/lib/stable-random"
import { ResilientImage } from "@/components/atoms/resilient-image"

export function MakerAvatar({
  name,
  avatarUrl,
}: {
  name: string
  avatarUrl: string | null
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  const tones = ["sage", "sand", "blue", "plum"]
  const tone =
    tones[
      Math.min(
        tones.length - 1,
        Math.floor(stableUnitInterval(name) * tones.length),
      )
    ]
  return (
    <span className="maker-avatar" data-tone={tone} aria-hidden="true">
      {avatarUrl ? (
        <ResilientImage
          src={avatarUrl}
          alt=""
          width={64}
          height={64}
          sizes="64px"
          fallback={initials}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  )
}

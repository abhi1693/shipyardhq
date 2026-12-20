import sharp from "sharp"
import { siteConfig } from "@/lib/siteConfig"
import { directoryMediaUrl, mediaKeyPattern } from "@/lib/directories/media"

type Card = {
  title: string
  subtitle: string
  label: string
  artwork: string
  customCover?: boolean
}

async function getArtwork(key: string, customCover: boolean) {
  if (!mediaKeyPattern.cover.test(key)) return null
  try {
    const res = await fetch(directoryMediaUrl(key), {
      cache: "force-cache",
      redirect: "error",
      signal: AbortSignal.timeout(5500),
    })
    if (
      !res.ok ||
      res.headers.get("content-type")?.split(";")[0] !== "image/webp" ||
      Number(res.headers.get("content-length")) > 4_000_000
    )
      return null
    const image = sharp(Buffer.from(await res.arrayBuffer()), {
      limitInputPixels: 1200 * 630,
    })
    return await image
      .resize(customCover ? 1200 : 520, 630)
      .flatten({ background: "#f8fafb" })
      .jpeg({ quality: 90 })
      .toBuffer()
  } catch {
    // A storage outage must not prevent the branded card from rendering.
    return null
  }
}

export async function directoryCard({
  title,
  subtitle,
  label,
  artwork,
  customCover = false,
}: Card) {
  const src = await getArtwork(artwork, customCover)
  if (customCover && src) {
    return (
      <div
        style={{
          display: "flex",
          width: 1200,
          height: 630,
          backgroundImage:
            "url(data:image/jpeg;base64," + src.toString("base64") + ")",
          backgroundSize: "cover",
        }}
      />
    )
  }
  return (
    <div
      style={{
        display: "flex",
        width: 1200,
        height: 630,
        background: "#f8fafb",
        color: "#142e3c",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "54px 48px 54px 60px",
          width: 680,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 31,
            fontWeight: 700,
            letterSpacing: "-1px",
          }}
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#173c4d"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="5" r="3" />
            <path d="M12 8v14M5 12H2a10 10 0 0 0 20 0h-3M12 22 8 18m4 4 4-4" />
          </svg>
          <span style={{ marginLeft: 14 }}>{siteConfig.name}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: title.length > 66 ? 42 : title.length > 41 ? 55 : 69,
              fontWeight: 700,
              letterSpacing: "-2.5px",
              lineHeight: 1.08,
            }}
          >
            {title}
          </div>
          <div
            style={{
              height: 7,
              width: 62,
              background: "#d97832",
              margin: "25px 0",
            }}
          />
          <div
            style={{
              fontSize: subtitle.length > 105 ? 22 : 27,
              lineHeight: 1.35,
              color: "#445d68",
            }}
          >
            {subtitle}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            color: "#205e53",
            fontSize: 24,
            fontWeight: 650,
          }}
        >
          {label}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          width: 520,
          height: 630,
          backgroundColor: "#173c4d",
          backgroundImage: src
            ? "url(data:image/jpeg;base64," + src.toString("base64") + ")"
            : undefined,
          backgroundSize: "cover",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {!src && (
          <svg
            width="210"
            height="210"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#f8fafb"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="5" r="3" />
            <path d="M12 8v14M5 12H2a10 10 0 0 0 20 0h-3M12 22 8 18m4 4 4-4" />
          </svg>
        )}
      </div>
    </div>
  )
}

import "server-only"
import { createHmac } from "node:crypto"
import { isIP } from "node:net"
import { buildCacheKey } from "@/lib/server/cache"
import { getRedisClient } from "@/lib/server/redis"

const PROMPTS_PER_HOUR = 3
const HOUR_MS = 60 * 60 * 1000

// Checking and recording a prompt must be atomic across tabs and app replicas.
const reservePrompt = `
  local time = redis.call('TIME')
  local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
  local limit, window = tonumber(ARGV[1]), tonumber(ARGV[2])
  local oldest = redis.call('LINDEX', KEYS[1], -limit)
  if oldest and tonumber(oldest) + window > now then
    return math.ceil((tonumber(oldest) + window - now) / 1000)
  end
  redis.call('RPUSH', KEYS[1], now)
  redis.call('LTRIM', KEYS[1], -limit, -1)
  redis.call('PEXPIRE', KEYS[1], window)
  return 0
`

export async function reserveGuestChatPrompt(headers: Headers) {
  const redis = await getRedisClient()
  const secret = process.env.CLERK_SECRET_KEY
  if (!redis || !secret) return null

  const address = [
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",").at(-1)?.trim(),
  ].find((value): value is string => !!value && isIP(value) !== 0)
  const identity =
    address && isIP(address) === 6
      ? new URL(`http://[${address}]`).hostname
      : (address ?? "unknown")
  const digest = createHmac("sha256", secret)
    .update(`guest-chat:${identity}`)
    .digest("hex")
  const result = await redis.eval(reservePrompt, {
    keys: [buildCacheKey("discovery", "guest-chat", digest)],
    arguments: [String(PROMPTS_PER_HOUR), String(HOUR_MS)],
  })
  return typeof result === "number" ? result : null
}

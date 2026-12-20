import { permanentRedirect } from "next/navigation"
import { ADVERTISE_PATH } from "@/lib/routes"

export default function LegacyPricing() {
  permanentRedirect(ADVERTISE_PATH)
}

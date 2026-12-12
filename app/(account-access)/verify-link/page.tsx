import { AuthEmailLinkCallback } from "@/components/organisms/AuthEmailLinkCallback"

export const metadata = {
  title: "Verify your sign-in link",
  robots: { index: false, follow: false },
}

export default function VerifyLinkPage() {
  return <AuthEmailLinkCallback />
}

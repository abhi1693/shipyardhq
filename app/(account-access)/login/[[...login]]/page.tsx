import AuthLoginPanel from "@/components/organisms/AuthLoginPanel"
import { buildPageMetadata } from "@/lib/metadata"
import { SignedOutPage, type SignedOutPageProps } from "../../signed-out-page"

export const metadata = {
  ...buildPageMetadata({
    canonical: "/login",
    title: "Sign in",
    description: "Sign in to list, discover, and explore micro-SaaS tools.",
  }),
  robots: { index: false, follow: true },
}

export function generateStaticParams() {
  return [{ login: [] }]
}

export default function LoginPage(props: SignedOutPageProps) {
  return <SignedOutPage {...props} mode="login" panel={AuthLoginPanel} />
}

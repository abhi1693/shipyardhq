import AuthRegisterPanel from "@/components/organisms/AuthRegisterPanel"
import { buildPageMetadata } from "@/lib/metadata"
import { SignedOutPage, type SignedOutPageProps } from "../../signed-out-page"

export const metadata = {
  ...buildPageMetadata({
    canonical: "/register",
    title: "Register",
    description: "Create an account to list or discover micro-SaaS projects.",
  }),
  robots: { index: false, follow: true },
}

export function generateStaticParams() {
  return [{ register: [] }]
}

export default function RegisterPage(props: SignedOutPageProps) {
  return <SignedOutPage {...props} mode="register" panel={AuthRegisterPanel} />
}

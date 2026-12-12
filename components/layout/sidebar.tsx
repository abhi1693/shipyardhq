"use client"

import { useTransition } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CreditCard,
  Globe2,
  LayoutDashboard,
  Package,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { createBillingPortalAction } from "@/actions/member/billing/portal"
import { BrandLogo } from "@/components/atoms/brand-logo"
import {
  Sidebar,
  SidebarContent,
  SidebarMenuButton,
  useSidebar,
} from "@/components/atoms/sidebar"
import { BRAND_NAME } from "@/lib/brand"
import {
  HOME_PATH,
  MEMBER_OVERVIEW_PATH,
  MEMBER_PRODUCTS_PATH,
} from "@/lib/routes"

function NavigationLink({
  href,
  label,
  icon: Icon,
}: {
  href: string
  label: string
  icon: LucideIcon
}) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const active = pathname === href || pathname.startsWith(href + "/")
  return (
    <SidebarMenuButton asChild tooltip={label} isActive={active}>
      <Link
        href={href}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        onClick={() => setOpenMobile(false)}
      >
        <Icon aria-hidden />
        <span>{label}</span>
      </Link>
    </SidebarMenuButton>
  )
}

function BillingButton() {
  const [pending, startPortal] = useTransition()
  return (
    <SidebarMenuButton
      tooltip="Billing"
      aria-label="Billing"
      disabled={pending}
      onClick={() =>
        startPortal(async () => {
          try {
            const result = await createBillingPortalAction()
            if (result.link)
              window.open(result.link, "_blank", "noopener,noreferrer")
            else toast.error(result.error || "Unable to open billing portal")
          } catch {
            toast.error("Unable to open billing portal")
          }
        })
      }
    >
      <CreditCard aria-hidden />
      <span>{pending ? "Opening…" : "Billing"}</span>
    </SidebarMenuButton>
  )
}

export default function AppSidebar({
  showBillingPortal,
}: {
  showBillingPortal: boolean
}) {
  const { isMobile, setOpenMobile } = useSidebar()
  return (
    <Sidebar collapsible="icon">
      <div className="member-navigation flex min-h-0 flex-1 flex-col bg-[#143932] text-white">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#305149]! px-5">
          <Link
            href={MEMBER_OVERVIEW_PATH}
            onClick={() => setOpenMobile(false)}
            aria-label={BRAND_NAME}
            className="flex items-center gap-3 whitespace-nowrap text-lg font-semibold tracking-tight"
          >
            <BrandLogo
              width={24}
              height={24}
              alt=""
              className="shrink-0 brightness-0 invert"
            />
            <span>{BRAND_NAME}</span>
          </Link>
          {isMobile && (
            <button
              type="button"
              className="grid size-10 place-items-center"
              aria-label="Close navigation"
              onClick={() => setOpenMobile(false)}
            >
              <X size={18} />
            </button>
          )}
        </div>
        <SidebarContent>
          <nav
            aria-label="Member navigation"
            className="flex flex-col gap-1 px-3 pt-6"
          >
            <h2>Workspace</h2>
            <NavigationLink
              href={MEMBER_OVERVIEW_PATH}
              label="Overview"
              icon={LayoutDashboard}
            />
            <NavigationLink
              href={MEMBER_PRODUCTS_PATH}
              label="Products"
              icon={Package}
            />
            {showBillingPortal && <BillingButton />}
          </nav>
        </SidebarContent>
        <svg
          aria-hidden="true"
          viewBox="0 0 240 95"
          className="w-full shrink-0 text-[#92cbb5]/25 group-data-[collapsible=icon]:hidden [@media(max-height:540px)]:hidden"
          fill="none"
          stroke="currentColor"
        >
          <path d="M141 57h49l-7 8h-36zM165 53V9l-21 44zM170 53V21q14 13 16 32z" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              transform={`translate(0 ${i * 7})`}
              d="M-10 51Q40 24 102 51T250 51"
            />
          ))}
        </svg>
        <div className="border-t border-[#305149]! p-3">
          <NavigationLink
            href={HOME_PATH}
            label="View public site"
            icon={Globe2}
          />
        </div>
      </div>
    </Sidebar>
  )
}

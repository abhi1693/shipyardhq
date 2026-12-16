"use client"

import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { useSignOut } from "@/hooks/useSignOut"
import { LayoutDashboard, LogOut, UserRoundCog } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/atoms/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/atoms/dropdown-menu"
import { MEMBER_ACCOUNT_PROFILE_PATH, MEMBER_OVERVIEW_PATH } from "@/lib/routes"

export function UserNav({
  displayName,
  email: fallbackEmail,
  showWorkspace = false,
}: {
  displayName?: string
  email?: string | null
  showWorkspace?: boolean
}) {
  const { user } = useUser()
  const logout = useSignOut()
  const email = user?.primaryEmailAddress?.emailAddress ?? fallbackEmail
  const name =
    user?.fullName ||
    displayName ||
    user?.username ||
    email?.split("@")[0] ||
    "Account"
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  const itemClass =
    "gap-3 rounded-md px-3 py-2.5 text-[#243e39] focus:bg-[#edf5f0] focus:text-[#1b5344]"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-busy={logout.pending || undefined}
        className="group flex h-full shrink-0 cursor-pointer items-center outline-none"
      >
        <span className="sr-only">Account menu</span>
        <Avatar
          data-shimmer={logout.pending ? "" : undefined}
          className="size-10 text-xs group-focus-visible:ring-2 group-focus-visible:ring-[#397663] group-focus-visible:ring-offset-2"
        >
          <AvatarImage
            src={user?.imageUrl}
            width={80}
            height={80}
            alt=""
            className="object-cover"
          />
          <AvatarFallback className="bg-[#d9eee3] font-semibold text-[#245c4c]">
            {initials}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={0}
        collisionPadding={8}
        className="w-60 max-w-[calc(100vw-32px)] rounded-lg rounded-t-none border-[#dbe5df] bg-white p-1.5 text-[#182e33] shadow-[0_8px_20px_-6px_#14393224] animate-none!"
      >
        <DropdownMenuLabel className="px-3 py-2">
          <span className="block truncate font-semibold" title={name}>
            {name}
          </span>
          {email && (
            <span
              className="block truncate text-xs font-normal text-[#526964]"
              title={email}
            >
              {email}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="-mx-1.5 bg-[#dbe5df]" />
        {showWorkspace && (
          <DropdownMenuItem asChild className={itemClass}>
            <Link href={MEMBER_OVERVIEW_PATH} prefetch={false}>
              <LayoutDashboard className="text-[#526964]" />
              Workspace
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild className={itemClass}>
          <Link href={MEMBER_ACCOUNT_PROFILE_PATH} prefetch={false}>
            <UserRoundCog className="text-[#526964]" />
            Account settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className={itemClass + " relative overflow-hidden"}
          disabled={logout.pending}
          data-shimmer={logout.pending ? "" : undefined}
          aria-busy={logout.pending || undefined}
          onSelect={(event) => {
            event.preventDefault()
            void logout.signOut(
              process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL ?? "/",
            )
          }}
        >
          <LogOut className="text-[#526964]" />
          {logout.pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
        {logout.error && (
          <p role="alert" className="px-3 py-1.5 text-sm text-destructive">
            {logout.error}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

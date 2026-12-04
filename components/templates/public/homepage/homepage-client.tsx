"use client"

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { ChevronUp } from "lucide-react"

import { Button } from "@/components/atoms/button"
import { cn } from "@/lib/utils"

const formatter = new Intl.NumberFormat("en-US")

type HomepageVoteStateContextValue = {
  isVoted: (productId?: string) => boolean
  markVoted: (productId?: string) => void
  registerProductIds: (productIds: string[]) => void
}

const HomepageVoteStateContext = createContext<HomepageVoteStateContextValue>({
  isVoted: () => false,
  markVoted: () => {},
  registerProductIds: () => {},
})

export function HomepageVoteStateProvider({
  productIds,
  children,
}: {
  productIds: string[]
  children: ReactNode
}) {
  const [votedIds, setVotedIds] = useState<Set<string>>(() => new Set())
  const requestedIdsRef = useRef<Set<string>>(new Set())
  const productIdsKey = useMemo(() => productIds.join("|"), [productIds])
  const normalizedProductIds = useMemo(
    () => productIdsKey.split("|").filter(Boolean),
    [productIdsKey],
  )

  const fetchVoteState = useCallback(async (ids: string[]) => {
    const nextIds = Array.from(new Set(ids))
      .filter(Boolean)
      .filter((id) => !requestedIdsRef.current.has(id))
    if (!nextIds.length) return

    nextIds.forEach((id) => requestedIdsRef.current.add(id))

    try {
      const response = await fetch("/api/homepage/votes", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ productIds: nextIds }),
      })
      if (!response.ok) return

      const payload = (await response.json()) as {
        votedProductIds?: unknown
      }
      const votedProductIds = payload.votedProductIds
      if (!Array.isArray(votedProductIds)) return

      setVotedIds((current) => {
        const next = new Set(current)
        votedProductIds
          .filter((id): id is string => typeof id === "string")
          .forEach((id) => next.add(id))
        return next
      })
    } catch {
      nextIds.forEach((id) => requestedIdsRef.current.delete(id))
    }
  }, [])

  useEffect(() => {
    requestedIdsRef.current = new Set()

    void fetchVoteState(normalizedProductIds)
  }, [fetchVoteState, normalizedProductIds])

  const value = useMemo<HomepageVoteStateContextValue>(
    () => ({
      isVoted: (productId) => Boolean(productId && votedIds.has(productId)),
      markVoted: (productId) => {
        if (!productId) return
        requestedIdsRef.current.add(productId)
        setVotedIds((current) => {
          const next = new Set(current)
          next.add(productId)
          return next
        })
      },
      registerProductIds: (ids) => {
        void fetchVoteState(ids)
      },
    }),
    [fetchVoteState, votedIds],
  )

  return (
    <HomepageVoteStateContext.Provider value={value}>
      {children}
    </HomepageVoteStateContext.Provider>
  )
}

function useHomepageVoteState() {
  return useContext(HomepageVoteStateContext)
}

function useCurrentRedirect() {
  const [redirectUrl] = useState<string | undefined>(() => {
    if (typeof window === "undefined") return undefined
    const { pathname, search, hash } = window.location
    return `${pathname}${search}${hash}`
  })

  return redirectUrl
}

function buildLoginHref(redirectUrl?: string) {
  if (!redirectUrl) return "/login"
  const params = new URLSearchParams({ redirect_url: redirectUrl })
  return `/login?${params.toString()}`
}

export function HomepageUpvoteButton({
  productId,
  productSlug,
  initialCount,
  initialUpvoted,
  className,
  dark = false,
  fullLabel = false,
  hideZeroCount = false,
}: {
  productId?: string
  productSlug?: string
  initialCount?: number | null
  initialUpvoted?: boolean
  className?: string
  dark?: boolean
  fullLabel?: boolean
  hideZeroCount?: boolean
}) {
  const voteState = useHomepageVoteState()
  const redirectUrl = useCurrentRedirect()
  const resolvedInitialUpvoted = Boolean(
    initialUpvoted || voteState.isVoted(productId),
  )
  const [state, setState] = useState({
    count:
      typeof initialCount === "number" && Number.isFinite(initialCount)
        ? initialCount
        : null,
    upvoted: resolvedInitialUpvoted,
    pending: false,
  })

  useEffect(() => {
    setState({
      count:
        typeof initialCount === "number" && Number.isFinite(initialCount)
          ? initialCount
          : null,
      upvoted: resolvedInitialUpvoted,
      pending: false,
    })
  }, [initialCount, resolvedInitialUpvoted])

  async function toggleUpvote() {
    if (state.pending) return
    if (state.upvoted) return

    const nextUpvoted = true
    const previous = state

    setState({
      count: state.count,
      upvoted: nextUpvoted,
      pending: Boolean(productSlug),
    })

    if (!productSlug) {
      return
    }

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(productSlug)}/upvote`,
        { method: "POST" },
      )
      const payload = (await response.json().catch(() => ({}))) as Partial<{
        upvoted: boolean
      }>

      if (!response.ok) {
        if (response.status === 401) {
          window.location.assign(buildLoginHref(redirectUrl))
          return
        }

        throw new Error("Failed to update upvote")
      }

      setState({
        count: state.count,
        upvoted:
          typeof payload.upvoted === "boolean" ? payload.upvoted : nextUpvoted,
        pending: false,
      })
      voteState.markVoted(productId)
    } catch {
      setState({ ...previous, pending: false })
    }
  }

  const buttonClassName = cn(
    "inline-flex h-auto cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] disabled:cursor-pointer disabled:opacity-70",
    dark
      ? "border border-white/10 bg-white/5 text-white hover:bg-white/10"
      : "bg-[#0051d5] text-white shadow-sm hover:bg-[#0048bf]",
    className,
    state.upvoted &&
      (dark
        ? "border-[#C0FF00] bg-[#C0FF00] text-[#061d31] hover:bg-[#C0FF00]/90"
        : "bg-[#0051d5] text-white hover:bg-[#0048bf]"),
  )
  const displayCount = typeof state.count === "number" ? state.count : null
  const shouldDisplayCount =
    displayCount !== null && (!hideZeroCount || displayCount > 0)
  const content = (
    <>
      <span
        className={cn(
          "inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors",
          state.upvoted && (dark ? "bg-black/10" : "bg-white/20"),
        )}
      >
        <ChevronUp
          className={cn("size-4", state.upvoted && "stroke-[3]")}
          aria-hidden
        />
      </span>
      <span>
        {fullLabel ? "Upvote" : ""}
        {shouldDisplayCount
          ? `${fullLabel ? " " : ""}${formatter.format(displayCount)}`
          : ""}
      </span>
    </>
  )

  return (
    <Button
      type="button"
      className={buttonClassName}
      onClick={toggleUpvote}
      disabled={state.pending || state.upvoted}
      aria-label={`Upvote ${productSlug ?? "product"}${displayCount === null ? "" : `, score ${displayCount}`}`}
      aria-pressed={state.upvoted}
    >
      {content}
    </Button>
  )
}

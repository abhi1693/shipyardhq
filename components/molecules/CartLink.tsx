"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { ShoppingCart } from "lucide-react"
import { Button } from "@/components/atoms/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/atoms/sheet"
import { Skeleton } from "@/components/atoms/skeleton"
import { openCartEvent, useServiceCart } from "@/hooks/useServiceCart"
import "./cart.css"

const ServiceCart = dynamic(
  () => import("./ServiceCart").then((module) => module.ServiceCart),
  {
    loading: () => <Skeleton className="m-6 h-60" />,
  },
)

export function CartLink() {
  const { count } = useServiceCart()
  const [open, setOpen] = useState(false)
  const previous = useRef<HTMLElement | null>(null)
  useEffect(() => {
    function show() {
      previous.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      setOpen(true)
    }
    window.addEventListener(openCartEvent, show)
    const url = new URL(window.location.href)
    if (url.searchParams.get("cart") === "open") {
      show()
      url.searchParams.delete("cart")
      window.history.replaceState(window.history.state, "", url)
    }
    return () => window.removeEventListener(openCartEvent, show)
  }, [])
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="service-cart-link"
          aria-label={"Cart, " + count + (count === 1 ? " item" : " items")}
        >
          <ShoppingCart aria-hidden />
          {!!count && <span>{count}</span>}
        </Button>
      </SheetTrigger>
      <SheetContent
        className="service-drawer w-full gap-0 sm:max-w-[480px]"
        onCloseAutoFocus={(event) => {
          const target = previous.current
          previous.current = null
          if (target?.isConnected && target !== document.body) {
            event.preventDefault()
            target.focus({ preventScroll: true })
          }
        }}
      >
        <SheetHeader className="cart-heading">
          <SheetTitle>Your cart</SheetTitle>
          <SheetDescription>
            Choose a product for each purchase when you’re ready to use it.
          </SheetDescription>
        </SheetHeader>
        <ServiceCart close={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}

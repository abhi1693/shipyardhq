import Link from "next/link"

import { Button } from "@/components/atoms/button"
import { MEMBER_PRODUCTS_ADD_PATH } from "@/lib/routes"
import PublicMobileMenu from "./public-mobile-menu"

export default function PublicHeaderAuth() {
  return (
    <>
      <div className="public-desktop-actions items-center gap-3">
        <Button
          asChild
          className="h-auto rounded-lg border-0 bg-[#173c4d] px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.05em] text-white shadow-none transition-transform hover:scale-95 hover:bg-[#204f63] hover:brightness-100 hover:shadow-none active:brightness-100"
        >
          <Link href={MEMBER_PRODUCTS_ADD_PATH} prefetch={false}>
            Submit a product
          </Link>
        </Button>
        <Button
          asChild
          variant="ghost"
          className="size-8 rounded-[4px] border-0 p-0 text-[12px] font-medium leading-4 text-[#43474c] shadow-none hover:border-transparent hover:bg-[#F8FAFC] hover:text-black"
        >
          <Link href="/login" prefetch={false}>
            Login
          </Link>
        </Button>
      </div>
      <div className="public-mobile-menu">
        <PublicMobileMenu />
      </div>
    </>
  )
}

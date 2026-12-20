import PublicHeader from "@/components/layout/headers/public-header"
import NotFoundContent from "@/components/templates/public/common/NotFoundContent"

export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main className="not-found-standalone">
        <NotFoundContent />
      </main>
    </>
  )
}

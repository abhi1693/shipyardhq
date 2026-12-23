import "../home.css"

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-harbor-small.webp"
        media="(max-width: 800px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-harbor.webp"
        media="(width > 800px)"
        fetchPriority="high"
      />
      {children}
    </>
  )
}

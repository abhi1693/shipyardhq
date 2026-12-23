export function ToolHarborPreload() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-harbor-small.webp"
        media="(max-width: 879px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/images/shipyard-harbor.webp"
        media="(width > 879px)"
        fetchPriority="high"
      />
    </>
  )
}

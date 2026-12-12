type PageContentsProps = {
  label: string
  links: ReadonlyArray<readonly [id: string, label: string]>
}

export function PageContents({ label, links }: PageContentsProps) {
  return (
    <nav className="policy-contents" aria-label={label}>
      <p>{label}</p>
      <ul>
        {links.map(([id, text]) => (
          <li key={id}>
            <a href={`#${id}`}>{text}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

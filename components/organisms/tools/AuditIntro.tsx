export function AuditScope() {
  return (
    <p id="audit-scope">
      Run 30 checks on the initial HTML and site files. Export results as
      Markdown.
    </p>
  )
}
export function AuditExample() {
  return (
    <section className="audit-example">
      <h3>Example finding</h3>
      <div>
        <h4>Page excluded from search</h4>
        <code>{'<meta name="robots" content="noindex">'}</code>
        <p>
          Keep this tag if the page should stay out of search. If your launch
          page should appear in search, remove the directive from the published
          page and run the audit again.
        </p>
      </div>
    </section>
  )
}

export function BlogBody({ body }: { body: string }) {
  return (
    <>
      {body.split(/\n\s*\n/).map((block, i) =>
        block.trim().startsWith("## ") ? (
          <h2
            key={i}
            className="mt-12 mb-5 text-2xl font-semibold tracking-tight"
          >
            {block.trim().slice(3)}
          </h2>
        ) : (
          <p key={i} className="mb-6 text-lg leading-8 text-slate-800">
            {block}
          </p>
        ),
      )}
    </>
  )
}

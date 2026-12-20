"use client"
import { Button } from "@/components/atoms/button"
import { Label } from "@/components/atoms/label"
import { Textarea } from "@/components/atoms/textarea"
import { Input } from "@/components/atoms/input"
import { startTransition, useActionState, useEffect, useState } from "react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { editBlog } from "./actions"
import { BlogBody } from "@/components/molecules/BlogBody"
import { Eye, PencilLine } from "lucide-react"
import { publicationIssue, wordCount, type Article } from "@/lib/blog/policy"

export function Refresh() {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 10000)
    return () => clearInterval(timer)
  }, [router])
  return (
    <p className="mb-3 text-sm text-[#526964]" role="status">
      Work continues in the background. You can leave and come back.
    </p>
  )
}

export function EditorForm({
  children,
  id,
  version,
  article,
}: {
  children?: React.ReactNode
  id?: string
  version?: number
  article?: Article
}) {
  const [error, action, pending] = useActionState(
    async (previous: string, data: FormData) => {
      const message = await editBlog(previous, data)
      if (!message && data.get("action") === "save")
        toast.success("Draft saved")
      return message
    },
    "",
  )
  const [preview, setPreview] = useState(false)
  const [title, setTitle] = useState(article?.title ?? "")
  const [summary, setSummary] = useState(article?.summary ?? "")
  const [body, setBody] = useState(article?.body ?? "")
  const issue = article ? publicationIssue({ title, summary, body }) : null
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(
          event.currentTarget,
          (event.nativeEvent as SubmitEvent).submitter,
        )
        startTransition(() => action(data))
      }}
      className="text-sm [&_[data-slot=label]]:block [&_[data-slot=label]]:font-semibold [&_[data-slot=label]]:leading-5 [&_[data-slot=textarea]]:mt-2 [&_[data-slot=textarea]]:border-[#c9d9d0] [&_[data-slot=textarea]]:font-normal [&_[data-slot=textarea]]:shadow-none"
    >
      {id && <Input type="hidden" name="id" value={id} />}
      <Input type="hidden" name="version" value={version ?? 0} />
      <fieldset
        disabled={pending}
        className={id ? "min-w-0 space-y-5" : "min-w-0"}
      >
        {children}
        {article && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-semibold">
                {preview ? "Article preview" : "Article editor"}
              </h4>
              <Button
                type="button"
                variant="outline"
                className="h-10 border-[#c9d9d0] text-primary hover:bg-[#edf5f0]"
                onClick={() => setPreview(!preview)}
              >
                {preview ? (
                  <>
                    <PencilLine size={16} /> Edit article
                  </>
                ) : (
                  <>
                    <Eye size={16} /> Preview
                  </>
                )}
              </Button>
            </div>
            {preview && (
              <article className="mx-auto max-w-2xl wrap-anywhere">
                <h2 className="text-3xl font-semibold tracking-tight">
                  {title}
                </h2>
                <p className="my-6 text-lg text-[#526964]">{summary}</p>
                <BlogBody body={body} />
              </article>
            )}
            <div hidden={preview} className="space-y-5">
              <Label>
                Headline
                <Textarea
                  rows={2}
                  required
                  name="title"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Label>
              <Label>
                Search summary
                <Textarea
                  required
                  name="summary"
                  maxLength={180}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </Label>
              <Label>
                Article
                <Textarea
                  className="field-sizing-fixed min-h-64 leading-7 md:text-base"
                  required
                  rows={14}
                  name="body"
                  maxLength={32000}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </Label>
              <p className="text-[13px] text-[#526964]">
                Use blank lines between paragraphs. Start each heading with ##
                and a space. Leave out links and HTML.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#dbe5df] pt-4">
              <div className="text-[13px] text-[#526964]">
                <span className="font-semibold text-[#182e33]">
                  {wordCount(body).toLocaleString("en-US")} words
                </span>
                {issue && <p>{issue}</p>}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  variant="outline"
                  className="h-10 border-[#c9d9d0] text-primary hover:bg-[#edf5f0]"
                  name="action"
                  value="save"
                  disabled={!body.trim() || !title.trim() || !summary.trim()}
                >
                  Save draft
                </Button>
                <Button
                  type="submit"
                  className="member-primary border-0 bg-primary"
                  disabled={!!issue}
                  name="action"
                  value="submit"
                >
                  Submit for review
                </Button>
              </div>
            </div>
          </>
        )}
      </fieldset>
      {pending && (
        <p className="mb-3 text-sm text-[#526964]" role="status">
          Saving…
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
    </form>
  )
}

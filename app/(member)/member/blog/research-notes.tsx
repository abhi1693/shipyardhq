import { BookOpen } from "lucide-react"
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/atoms/accordion"

export function ResearchNotes({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <Accordion
      type="single"
      collapsible
      className="rounded-lg border border-[#dbe5df] bg-[#f7faf8] text-sm"
    >
      <AccordionItem value="notes">
        <AccordionTrigger className="items-center py-3 text-primary">
          <span className="flex items-center gap-2">
            <BookOpen size={16} className="shrink-0" aria-hidden />
            {title}
          </span>
        </AccordionTrigger>
        <AccordionContent className="space-y-3 px-4 pt-2 wrap-anywhere">
          {children}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

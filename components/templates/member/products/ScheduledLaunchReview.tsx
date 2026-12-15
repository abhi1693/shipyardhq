import Link from "next/link"
import { CalendarClock, Globe2, Trophy } from "lucide-react"
import { LaunchCalendar } from "@/components/atoms/date-picker"
import { ProductLogoImage } from "@/components/atoms/product-logo-image"
import { PlanCheckoutForm } from "@/components/molecules/PlanCheckoutForm"
import { formatLaunchDay, formatLaunchWeek } from "@/lib/products/launch"

export function ScheduledLaunchReview({
  product,
  day,
  today,
  onChange,
  planId,
  attemptId,
  back,
}: {
  product: { id: string; name: string; tagline: string; logo: string }
  day: string
  today: string
  onChange: (date: string) => void
  planId: string
  attemptId: string
  back: string
}) {
  return (
    <div className="upgrade-page">
      <header className="member-heading">
        <div>
          <h1>Schedule your launch</h1>
          <p>
            Compete from launch day through Sunday. Choose Monday for a full
            week.
          </p>
        </div>
        <Link href={back} className="member-link">
          Back to product
        </Link>
      </header>
      <div className="member-panel grid items-start gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)] lg:gap-8">
        <div className="date-picker-dialog mx-auto w-full max-w-sm">
          <LaunchCalendar
            today={today}
            min={today}
            value={day}
            onChange={onChange}
          />
        </div>
        <div className="min-w-0 space-y-5 lg:border-l lg:pl-8">
          <div className="flex items-center gap-3">
            <div className="size-12 shrink-0 rounded-md border bg-white p-1.5">
              <ProductLogoImage
                src={product.logo}
                name={product.name}
                width={36}
                height={36}
                className="size-full object-contain"
                unoptimized
              />
            </div>
            <div className="min-w-0 wrap-anywhere">
              <h2>{product.name}</h2>
              <p className="text-sm text-[#526964]">{product.tagline}</p>
            </div>
          </div>
          <dl className="divide-y border-y" aria-live="polite">
            <div className="flex flex-wrap justify-between gap-1 py-3">
              <dt className="flex items-center gap-2 text-[#526964]">
                <CalendarClock size={16} />
                Goes live
              </dt>
              <dd className="font-medium">
                {formatLaunchDay(day)} · 00:00 UTC
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-1 py-3">
              <dt className="flex items-center gap-2 text-[#526964]">
                <Trophy size={16} />
                Launch week
              </dt>
              <dd className="font-medium">{formatLaunchWeek(day)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-1 py-3">
              <dt className="flex items-center gap-2 text-[#526964]">
                <Globe2 size={16} />
                First launch
              </dt>
              <dd className="font-semibold text-[#245c4c]">Free</dd>
            </div>
          </dl>
          <p className="text-sm leading-6 text-[#526964]">
            Your listing stays private until launch. You can edit it or change
            the date before it goes live. Promotions are available after launch.
          </p>
          <div className="ml-auto sm:max-w-xs">
            <PlanCheckoutForm
              context={{ productId: product.id, attemptId }}
              label={"Schedule for " + formatLaunchDay(day)}
            >
              <input type="hidden" name="planId" value={planId} />
              <input type="hidden" name="launchDate" value={day} />
            </PlanCheckoutForm>
          </div>
        </div>
      </div>
    </div>
  )
}

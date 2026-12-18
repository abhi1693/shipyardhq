import { FilterLink } from "@/components/molecules/FilterNavigation"
import { CalendarDays } from "lucide-react"
import { ANALYTICS_PATH } from "@/lib/routes"

import {
  reportPresets,
  type ReportPreset,
} from "@/lib/analytics/publicReportRange"

export function ReportFilters({ preset }: { preset: ReportPreset }) {
  return (
    <nav aria-label="Reporting period" className="traffic-filter-period">
      <span>
        <CalendarDays size={16} aria-hidden />
        Reporting period
      </span>
      <div className="traffic-period-options">
        {reportPresets.map(({ value, label }) => (
          <FilterLink
            key={value}
            aria-current={preset === value ? "page" : undefined}
            scroll={false}
            prefetch={false}
            href={
              value === "28"
                ? ANALYTICS_PATH
                : ANALYTICS_PATH + "?range=" + value
            }
          >
            {label}
          </FilterLink>
        ))}
      </div>
    </nav>
  )
}

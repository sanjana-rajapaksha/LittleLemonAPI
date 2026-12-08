import { Icon } from '../ui'

const CAPTION_TONES = {
  default: 'text-on-surface-variant',
  success: 'text-success',
  warning: 'text-warning',
  info: 'text-info',
  error: 'text-error',
}

/**
 * Compact operational KPI strip with 1px architectural dividers,
 * supporting 3-column (Delivery) and 4-column (Manager) layouts.
 */
export function KpiStrip({ metrics = [], columns, className = '' }) {
  const colCount = columns || (metrics.length === 3 ? 3 : 4)
  const gridClass =
    colCount === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'

  return (
    <section
      className={`grid ${gridClass} divide-y sm:divide-y-0 sm:divide-x divide-outline-variant rounded border border-outline-variant bg-surface-container-lowest ${className}`.trim()}
    >
      {metrics.map((metric) => {
        const captionClass =
          CAPTION_TONES[metric.captionTone] || CAPTION_TONES.default
        const valueColorClass =
          metric.valueTone === 'primary' ? 'text-primary' : 'text-on-surface'

        return (
          <article key={metric.key || metric.label} className="p-5 flex flex-col gap-1.5">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
                {metric.label}
              </h2>
              {metric.icon ? (
                <Icon name={metric.icon} className="text-primary text-title-md shrink-0" />
              ) : null}
            </header>
            <p className={`font-headline text-headline-lg ${valueColorClass} tabular-nums`}>
              {metric.value}
            </p>
            {metric.caption ? (
              <p className={`font-body text-body-sm ${captionClass}`}>{metric.caption}</p>
            ) : null}
          </article>
        )
      })}
    </section>
  )
}

export default KpiStrip

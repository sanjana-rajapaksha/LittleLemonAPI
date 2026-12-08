import { useParams } from 'react-router-dom'
import { Badge, Button, Card, PageHeader } from '../components/ui'

/**
 * Temporary Phase 3 route placeholder used to verify routing and layouts
 * before Phase 4 screen implementations.
 */
export function PlaceholderPage({
  title,
  section,
  routePattern,
  description,
  padded = false,
  quickLinks = [],
}) {
  const params = useParams()
  const paramEntries = Object.entries(params)

  const content = (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={title}
        subtitle={description}
        badge={
          section ? (
            <Badge variant="secondary" isStatus={false}>
              {section}
            </Badge>
          ) : null
        }
      />

      <Card padding="md" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
            Route Pattern
          </span>
          <code className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant font-mono text-mono-md text-primary">
            {routePattern}
          </code>
        </div>

        {paramEntries.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
              Params
            </span>
            {paramEntries.map(([key, value]) => (
              <code
                key={key}
                className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface"
              >
                {key}: {value}
              </code>
            ))}
          </div>
        ) : null}

        {quickLinks.length > 0 ? (
          <div className="pt-3 border-t border-outline-variant flex flex-wrap gap-2.5">
            {quickLinks.map((link) => (
              <Button key={link.to} to={link.to} variant="secondary" size="sm">
                {link.label}
              </Button>
            ))}
          </div>
        ) : null}
      </Card>
    </div>
  )

  if (padded) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        {content}
      </div>
    )
  }

  return content
}

export default PlaceholderPage

import { Icon } from '../ui'

const STEP_STYLES = {
  completed: {
    circle: 'bg-success text-on-success',
    label: 'text-on-surface',
    defaultIcon: 'check',
  },
  current: {
    circle: 'bg-info text-on-info',
    label: 'text-primary',
    defaultIcon: 'delivery_dining',
  },
  upcoming: {
    circle: 'bg-surface-container-high text-on-surface-variant',
    label: 'text-on-surface-variant',
    defaultIcon: 'home',
  },
}

/**
 * Horizontal delivery fulfillment stepper used on Customer Order Details.
 */
export function OrderProgressStepper({
  title = 'Delivery Progress',
  steps = [],
  className = '',
}) {
  return (
    <section
      className={`rounded-md bg-surface-container-lowest border border-outline-variant p-6 ${className}`.trim()}
    >
      <h2 className="font-title text-title-md text-on-surface mb-6">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {steps.map((step) => {
          const style = STEP_STYLES[step.state] || STEP_STYLES.upcoming
          const iconName = step.icon || style.defaultIcon

          return (
            <div key={step.key || step.label} className="flex items-center gap-3">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${style.circle}`}
              >
                <Icon name={iconName} className="text-title-md" />
              </span>
              <div>
                <p className={`font-label text-label-lg ${style.label}`}>{step.label}</p>
                {step.timestamp ? (
                  <p className="font-mono text-mono-sm text-on-surface-variant">
                    {step.timestamp}
                  </p>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default OrderProgressStepper

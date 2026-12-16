import { Link } from 'react-router-dom'
import { formatLKR } from '../../utils/currency'
import { Button, Icon } from '../ui'

const formatPrice = (price) => {
  if (typeof price === 'number') {
    return formatLKR(price)
  }
  return price
}

/**
 * Editorial dish card supporting vertical `featured` (Home specials)
 * and horizontal `compact` (Menu catalog) variants.
 */
export function DishCard({
  variant = 'featured',
  title,
  price,
  description,
  image,
  imageAlt,
  meta,
  to,
  onAddToCart,
  actionLabel,
  className = '',
}) {
  const formattedPrice = formatPrice(price)
  const altText = imageAlt || title

  const wrapWithLink = (node) => {
    if (!to) return node
    return (
      <Link to={to} className="block group focus-visible:outline-2 focus-visible:outline-primary">
        {node}
      </Link>
    )
  }

  if (variant === 'compact') {
    const buttonText = actionLabel || 'Add'
    return (
      <article
        className={`rounded bg-surface-container-lowest border border-outline-variant p-4 flex justify-between gap-3.5 sm:gap-4 h-full min-h-[132px] ${className}`.trim()}
      >
        <div className="flex flex-col justify-between gap-3 flex-1 min-w-0">
          <div className="flex flex-col gap-1">
            {to ? (
              <Link
                to={to}
                className="font-title text-title-md text-on-surface hover:text-secondary transition-colors duration-state-change"
              >
                <h3 className="line-clamp-1">{title}</h3>
              </Link>
            ) : (
              <h3 className="font-title text-title-md text-on-surface line-clamp-1">{title}</h3>
            )}
            <p className="font-body text-body-sm text-on-surface-variant text-pretty line-clamp-2">
              {description}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="font-mono text-mono-md text-on-surface tabular-nums">
              {formattedPrice}
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={onAddToCart}
              aria-label={`Add ${title} to cart`}
            >
              {buttonText}
            </Button>
          </div>
        </div>
        {wrapWithLink(
          image ? (
            <img
              src={image}
              alt={altText}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-sm object-cover shrink-0 bg-surface-container"
            />
          ) : (
            <div
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-sm bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              <Icon name="restaurant_menu" className="text-headline-md" />
            </div>
          )
        )}
      </article>
    )
  }

  const buttonText = actionLabel || 'Add to Cart'

  return (
    <article
      className={`rounded bg-surface-container-lowest border border-outline-variant overflow-hidden flex flex-col justify-between h-full ${className}`.trim()}
    >
      <div>
        {wrapWithLink(
          image ? (
            <img
              src={image}
              alt={altText}
              className="w-full h-52 object-cover bg-surface-container"
            />
          ) : (
            <div
              className="w-full h-52 bg-surface-container flex items-center justify-center text-on-surface-variant"
              aria-hidden="true"
            >
              <Icon name="restaurant_menu" className="text-display-md" />
            </div>
          )
        )}
        <div className="p-6 flex flex-col gap-2.5">
          <header className="flex items-baseline justify-between gap-3">
            {to ? (
              <Link
                to={to}
                className="font-title text-title-lg text-on-surface hover:text-secondary transition-colors duration-state-change"
              >
                <h3>{title}</h3>
              </Link>
            ) : (
              <h3 className="font-title text-title-lg text-on-surface">{title}</h3>
            )}
            <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">
              {formattedPrice}
            </span>
          </header>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            {description}
          </p>
        </div>
      </div>

      <footer className="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
        {meta ? (
          <span className="font-label text-label-md text-on-surface-variant">{meta}</span>
        ) : (
          <span />
        )}
        <Button
          variant="primary"
          size="md"
          onClick={onAddToCart}
          className="px-4 py-2"
        >
          <Icon name="add_shopping_cart" className="text-title-md" />
          <span>{buttonText}</span>
        </Button>
      </footer>
    </article>
  )
}

export default DishCard

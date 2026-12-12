import { Link } from 'react-router-dom'
import { OrderSummaryPanel, QuantityStepper } from '../../components/domain'
import { Button, Card, Icon } from '../../components/ui'
import { roundCurrency, useCart } from '../../context'

/**
 * Customer Shopping Cart page displaying cart items with customizations,
 * quantity controls, item removal, clear cart, empty-cart fallback, and order summary.
 */
export function ShoppingCartPage() {
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    estimatedTax,
    total,
    isLoading,
    isSyncing,
    error,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    clearCart,
  } = useCart()

  const summaryBreakdown = [
    {
      label: `Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`,
      value: subtotal,
    },
    { label: 'Delivery Fee', value: deliveryFee },
    { label: 'Estimated Tax', value: estimatedTax },
  ]

  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-headline text-display-md-mobile lg:text-display-md text-on-surface">
          Your Cart
        </h1>
        <Link
          to="/menu"
          className="font-label text-label-lg text-primary hover:underline shrink-0"
        >
          Add more dishes
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded bg-error-container border border-error/30 px-4 py-3 font-body text-body-sm text-error"
        >
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <Card
          padding="lg"
          className="flex flex-col items-center text-center gap-3 py-12 max-w-xl mx-auto w-full"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Loading your cart…
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Fetching your saved dishes from Little Lemon.
          </p>
        </Card>
      ) : items.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center text-center gap-5 py-12 max-w-xl mx-auto w-full"
        >
          <span className="w-14 h-14 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center">
            <Icon name="shopping_bag" className="text-headline-md" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-md text-on-surface">
              Your cart is empty
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              Explore our Mediterranean starters, wood-fired mains, and house-made
              pastries to begin your order.
            </p>
          </div>
          <Button
            to="/menu"
            variant="primary"
            size="lg"
            rightIcon="arrow_forward"
          >
            <span>Browse the Menu</span>
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {items.map((item) => {
              const lineTotal = roundCurrency(item.price * item.quantity)
              const addonsText =
                item.addons && item.addons.length > 0
                  ? item.addons
                      .map(
                        (addon) =>
                          `${addon.label} (+$${Number(addon.price || 0).toFixed(2)})`
                      )
                      .join(', ')
                  : ''

              return (
                <article
                  key={item.cartItemId}
                  className="rounded-md bg-surface-container-lowest border border-outline-variant p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Link to={`/menu/${item.menuItemId}`} className="shrink-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-20 h-20 rounded object-cover bg-surface-container"
                        />
                      ) : (
                        <div
                          className="w-20 h-20 rounded bg-surface-container flex items-center justify-center text-on-surface-variant"
                          aria-hidden="true"
                        >
                          <Icon name="restaurant_menu" className="text-headline-sm" />
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-col gap-1 min-w-0">
                      <Link
                        to={`/menu/${item.menuItemId}`}
                        className="font-title text-title-md text-on-surface hover:text-secondary transition-colors duration-state-change"
                      >
                        <h2>{item.title}</h2>
                      </Link>

                      {addonsText ? (
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Add-ons: {addonsText}
                        </p>
                      ) : null}

                      {item.note ? (
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {item.note}
                        </p>
                      ) : null}

                      <span className="font-mono text-mono-md text-primary tabular-nums">
                        ${Number(item.price).toFixed(2)} each
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-4 shrink-0">
                    <QuantityStepper
                      size="sm"
                      min={1}
                      value={item.quantity}
                      itemName={item.title}
                      onDecrement={() => decreaseQuantity(item.cartItemId)}
                      onIncrement={() => increaseQuantity(item.cartItemId)}
                    />

                    <span className="font-mono text-title-md text-on-surface tabular-nums w-20 text-right">
                      ${lineTotal.toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeItem(item.cartItemId)}
                      disabled={isSyncing}
                      aria-label={`Remove ${item.title}`}
                      className="text-on-surface-variant hover:text-error p-1.5 cursor-pointer transition-colors duration-state-change disabled:opacity-50"
                    >
                      <Icon name="delete" className="text-title-lg" />
                    </button>
                  </div>
                </article>
              )
            })}

            <div className="flex justify-end pt-1">
              <Button
                variant="ghost"
                size="sm"
                leftIcon="delete_sweep"
                disabled={isSyncing}
                onClick={() => clearCart()}
              >
                <span>Clear cart</span>
              </Button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4">
            <OrderSummaryPanel
              title="Order Summary"
              radius="md"
              breakdown={summaryBreakdown}
              totalLabel="Total"
              totalAmount={total}
              footerNote="Estimated delivery in 25–35 minutes"
              action={
                <Button
                  to="/checkout"
                  variant="primary"
                  size="lg"
                  fullWidth
                  rightIcon="arrow_forward"
                >
                  <span>Proceed to Checkout</span>
                </Button>
              }
            />
          </div>
        </div>
      )}
    </>
  )
}

export default ShoppingCartPage

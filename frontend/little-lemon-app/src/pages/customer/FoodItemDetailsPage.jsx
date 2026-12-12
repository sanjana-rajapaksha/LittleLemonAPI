import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QuantityStepper } from '../../components/domain'
import {
  Badge,
  Button,
  Card,
  CheckboxField,
  Icon,
  TextareaField,
} from '../../components/ui'
import { roundCurrency, useCart } from '../../context'
import { getMenuItemById, mapMenuItem } from '../../services'

function FoodItemDetailsContent({ dish }) {
  const { addItem } = useCart()
  const [selectedAddonIds, setSelectedAddonIds] = useState([])
  const [kitchenNote, setKitchenNote] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [addedSummary, setAddedSummary] = useState(null)

  const addons = useMemo(() => dish.addons || [], [dish.addons])

  const selectedAddons = useMemo(
    () => addons.filter((addon) => selectedAddonIds.includes(addon.id)),
    [addons, selectedAddonIds]
  )

  const addonsUnitTotal = useMemo(
    () => selectedAddons.reduce((sum, addon) => sum + Number(addon.price || 0), 0),
    [selectedAddons]
  )

  const unitPrice = roundCurrency(dish.price + addonsUnitTotal)
  const lineTotal = roundCurrency(unitPrice * quantity)

  const handleToggleAddon = (addonId) => {
    setAddedSummary(null)
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((existingId) => existingId !== addonId)
        : [...prev, addonId]
    )
  }

  const handleNoteChange = (event) => {
    setAddedSummary(null)
    setKitchenNote(event.target.value)
  }

  const handleDecrement = () => {
    setAddedSummary(null)
    setQuantity((prev) => Math.max(1, prev - 1))
  }

  const handleIncrement = () => {
    setAddedSummary(null)
    setQuantity((prev) => prev + 1)
  }

  const handleAddToCart = async () => {
    try {
      await addItem(dish, quantity, {
        addons: selectedAddons,
        note: kitchenNote.trim(),
      })
      setAddedSummary({
        quantity,
        title: dish.title,
        lineTotal,
      })
    } catch {
      setAddedSummary(null)
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline self-start"
        >
          <Icon name="arrow_back" className="text-title-md" />
          <span>Back to Menu</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Dish Photography */}
        <div className="lg:col-span-6">
          <div className="rounded-lg overflow-hidden border border-outline-variant bg-surface-container-lowest">
            {dish.image ? (
              <img
                src={dish.image}
                alt={dish.imageAlt || dish.title}
                className="w-full h-80 sm:h-[440px] object-cover bg-surface-container"
              />
            ) : (
              <div
                className="w-full h-80 sm:h-[440px] bg-surface-container flex items-center justify-center text-on-surface-variant"
                aria-hidden="true"
              >
                <Icon name="restaurant_menu" className="text-display-lg" />
              </div>
            )}
          </div>
        </div>

        {/* Details & Customization */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {dish.category?.title ? (
                <Badge variant="neutral" isStatus={false}>
                  {dish.category.title}
                </Badge>
              ) : null}
              {dish.dietaryTag ? (
                <Badge variant="success" isStatus={false}>
                  {dish.dietaryTag}
                </Badge>
              ) : null}
            </div>

            <div className="flex items-baseline justify-between gap-4 pt-1">
              <h1 className="font-headline text-display-md-mobile lg:text-display-md text-on-surface">
                {dish.title}
              </h1>
              <span className="font-mono text-headline-md text-primary tabular-nums shrink-0">
                ${dish.price.toFixed(2)}
              </span>
            </div>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              {dish.description}
            </p>
          </div>

          {/* Quick Attributes */}
          <div className="grid grid-cols-3 gap-4 py-4 border-y border-outline-variant">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">
                Prep Time
              </p>
              <p className="font-title text-title-md text-on-surface">
                {dish.prepTime ? `${dish.prepTime} mins` : '—'}
              </p>
            </div>
            <div>
              <p className="font-label text-label-md text-on-surface-variant">
                Portion
              </p>
              <p className="font-title text-title-md text-on-surface">
                {dish.portion || 'Standard'}
              </p>
            </div>
            <div>
              <p className="font-label text-label-md text-on-surface-variant">
                Calories
              </p>
              <p className="font-title text-title-md text-on-surface tabular-nums">
                {dish.calories ? `${dish.calories} kcal` : '—'}
              </p>
            </div>
          </div>

          {/* Optional Add-ons */}
          {addons.length > 0 ? (
            <div className="flex flex-col gap-3">
              <h2 className="font-title text-title-md text-on-surface">
                Optional Sides &amp; Extras
              </h2>
              {addons.map((addon) => (
                <CheckboxField
                  key={addon.id}
                  id={`addon-${dish.id}-${addon.id}`}
                  variant="card"
                  label={addon.label}
                  trailing={`+$${addon.price.toFixed(2)}`}
                  checked={selectedAddonIds.includes(addon.id)}
                  onChange={() => handleToggleAddon(addon.id)}
                />
              ))}
            </div>
          ) : null}

          {/* Special Instructions */}
          <TextareaField
            id={`kitchen-notes-${dish.id}`}
            label="Kitchen notes (optional)"
            rows={2}
            placeholder="Allergies or preparation preferences..."
            value={kitchenNote}
            onChange={handleNoteChange}
          />

          {/* Quantity & Add to Cart */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
            <QuantityStepper
              size="md"
              min={1}
              value={quantity}
              itemName={dish.title}
              onDecrement={handleDecrement}
              onIncrement={handleIncrement}
            />

            <Button
              variant="primary"
              size="lg"
              leftIcon="add_shopping_cart"
              onClick={handleAddToCart}
              className="flex-1"
            >
              <span>Add to Cart · ${lineTotal.toFixed(2)}</span>
            </Button>
          </div>

          {addedSummary ? (
            <div
              role="status"
              className="rounded bg-success-container border border-success/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="font-body text-body-md text-on-success-container">
                Added {addedSummary.quantity} × {addedSummary.title} ($
                {addedSummary.lineTotal.toFixed(2)}) to your cart.
              </span>
              <Link
                to="/cart"
                className="font-label text-label-lg text-on-success-container underline hover:opacity-80 shrink-0"
              >
                View Cart
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/**
 * Customer Food Item Details page supporting lookup by ID from the Django API,
 * optional add-ons, kitchen notes, quantity selection, and customized cart addition.
 */
export function FoodItemDetailsPage() {
  const { id } = useParams()
  const [dish, setDish] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let isMounted = true

    const fetchDish = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await getMenuItemById(id)
        if (!isMounted) return
        setDish(mapMenuItem(data))
      } catch (err) {
        if (!isMounted) return
        console.error('Error fetching menu item details:', err)
        setDish(null)
        setError(
          err?.response?.status === 404
            ? null
            : 'Unable to load dish details right now. Please try again.'
        )
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchDish()
    return () => {
      isMounted = false
    }
  }, [id])

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline self-start"
        >
          <Icon name="arrow_back" className="text-title-md" />
          <span>Back to Menu</span>
        </Link>

        <Card padding="lg" className="flex flex-col items-start gap-2 max-w-xl">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Loading dish…
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Retrieving dish details from our kitchen menu.
          </p>
        </Card>
      </div>
    )
  }

  if (error || !dish) {
    return (
      <div className="flex flex-col gap-6">
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline self-start"
        >
          <Icon name="arrow_back" className="text-title-md" />
          <span>Back to Menu</span>
        </Link>

        <Card padding="lg" className="flex flex-col items-start gap-4 max-w-xl">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-lg text-on-surface">
              {error ? 'Could not load dish' : 'Dish not found'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {error ||
                'The dish you requested could not be found on our current menu. Browse our available Mediterranean dishes to continue ordering.'}
            </p>
          </div>
          <Button to="/menu" variant="primary" size="md">
            <span>Back to Menu</span>
          </Button>
        </Card>
      </div>
    )
  }

  return <FoodItemDetailsContent key={dish.id} dish={dish} />
}

export default FoodItemDetailsPage

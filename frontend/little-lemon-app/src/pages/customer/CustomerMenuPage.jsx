import { useEffect, useMemo, useRef, useState } from 'react'
import { DishCard, OrderSummaryPanel } from '../../components/domain'
import {
  Button,
  Card,
  FilterPills,
  InputField,
  PageHeader,
  SectionHeader,
  SelectField,
} from '../../components/ui'
import { roundCurrency, useCart } from '../../context'
import { MENU_CATEGORIES, MENU_ITEMS } from '../../data'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'prep-asc', label: 'Prep Time: Fastest' },
]

const SECTION_ORDER = ['Starters & Salads', 'Mains & Desserts']

/**
 * Customer Menu page featuring category pills, search, sorting, inline dietary filtering,
 * grouped horizontal dish cards, and a sticky live order summary panel.
 */
export function CustomerMenuPage() {
  const { items, subtotal, deliveryFee, addItem } = useCart()

  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [showDietaryBar, setShowDietaryBar] = useState(false)
  const [selectedDietary, setSelectedDietary] = useState('all')
  const [recentlyAddedId, setRecentlyAddedId] = useState(null)
  const resetTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const categoryOptions = useMemo(
    () =>
      MENU_CATEGORIES.map((category) => ({
        value: category.slug,
        label: category.title,
      })),
    []
  )

  const dietaryOptions = useMemo(() => {
    const tags = Array.from(
      new Set(MENU_ITEMS.map((item) => item.dietaryTag).filter(Boolean))
    )
    return [
      { value: 'all', label: 'All Dietary' },
      ...tags.map((tag) => ({ value: tag, label: tag })),
    ]
  }, [])

  const filteredAndSortedItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const filtered = MENU_ITEMS.filter((item) => {
      if (!item.available) return false

      if (selectedCategory !== 'all' && item.category.slug !== selectedCategory) {
        return false
      }

      if (selectedDietary !== 'all' && item.dietaryTag !== selectedDietary) {
        return false
      }

      if (!query) return true

      const searchableText = [
        item.title,
        item.shortDescription,
        item.description,
        item.dietaryTag,
        item.category.title,
      ]
        .join(' ')
        .toLowerCase()

      return searchableText.includes(query)
    })

    const sorted = [...filtered]
    if (sortBy === 'featured') {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured))
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'prep-asc') {
      sorted.sort((a, b) => a.prepTime - b.prepTime)
    }

    return sorted
  }, [selectedCategory, selectedDietary, searchQuery, sortBy])

  const groupedSections = useMemo(() => {
    if (filteredAndSortedItems.length === 0) return []

    if (selectedCategory !== 'all') {
      const activeCategory = MENU_CATEGORIES.find(
        (category) => category.slug === selectedCategory
      )
      return [
        {
          title: activeCategory ? activeCategory.title : 'Dishes',
          dishes: filteredAndSortedItems,
        },
      ]
    }

    return SECTION_ORDER.map((sectionTitle) => ({
      title: sectionTitle,
      dishes: filteredAndSortedItems.filter(
        (item) => item.menuSection === sectionTitle
      ),
    })).filter((group) => group.dishes.length > 0)
  }, [filteredAndSortedItems, selectedCategory])

  const handleQuickAdd = (dish) => {
    addItem(dish, 1, { addons: [], note: '' })
    setRecentlyAddedId(dish.id)
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current)
    }
    resetTimerRef.current = setTimeout(() => {
      setRecentlyAddedId(null)
    }, 1200)
  }

  const handleResetFilters = () => {
    setSelectedCategory('all')
    setSearchQuery('')
    setSortBy('featured')
    setSelectedDietary('all')
  }

  const summaryItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.cartItemId,
        title: item.title,
        subtitle: item.note ? `Qty ${item.quantity} · ${item.note}` : `Qty ${item.quantity}`,
        price: roundCurrency(item.price * item.quantity),
      })),
    [items]
  )

  const summaryBreakdown = useMemo(
    () => [
      { label: 'Subtotal', value: subtotal },
      { label: 'Delivery fee', value: deliveryFee },
    ],
    [subtotal, deliveryFee]
  )

  const menuOrderTotal = roundCurrency(subtotal + deliveryFee)
  const hasActiveDietary = selectedDietary !== 'all'

  return (
    <>
      <PageHeader
        title="Our Menu"
        subtitle="Freshly prepared Mediterranean starters, wood-fired mains, and house-made pastries."
      />

      {/* Search, Filter & Sort Controls */}
      <div className="flex flex-col gap-4 pb-6 border-b border-outline-variant">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <FilterPills
            ariaLabel="Menu categories"
            options={categoryOptions}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <InputField
              id="menu-search"
              label="Search menu"
              srOnlyLabel
              icon="search"
              type="search"
              placeholder="Search dishes..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full sm:w-64"
              inputClassName="py-2"
            />

            <SelectField
              id="menu-sort"
              label="Sort dishes"
              srOnlyLabel
              options={SORT_OPTIONS}
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              selectClassName="font-label text-label-lg"
            />

            <Button
              variant="secondary"
              size="md"
              leftIcon="tune"
              aria-expanded={showDietaryBar}
              aria-controls="menu-dietary-filter"
              onClick={() => setShowDietaryBar((prev) => !prev)}
              className={
                hasActiveDietary || showDietaryBar
                  ? 'border-primary bg-surface-container-low text-primary'
                  : ''
              }
            >
              <span>
                {hasActiveDietary ? `Dietary · ${selectedDietary}` : 'Dietary'}
              </span>
            </Button>
          </div>
        </div>

        {showDietaryBar ? (
          <div
            id="menu-dietary-filter"
            className="rounded bg-surface-container-low border border-outline-variant p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider shrink-0">
              Dietary preference
            </span>
            <FilterPills
              ariaLabel="Dietary preferences"
              options={dietaryOptions}
              value={selectedDietary}
              onChange={setSelectedDietary}
            />
          </div>
        ) : null}
      </div>

      {/* Menu Grid + Sticky Live Order Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 flex flex-col gap-8">
          {groupedSections.length === 0 ? (
            <Card padding="lg" className="flex flex-col items-start gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">
                  No dishes match your selection
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Try clearing your search term or resetting the category and dietary
                  filters.
                </p>
              </div>
              <Button variant="secondary" size="md" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            </Card>
          ) : (
            groupedSections.map((group) => (
              <section key={group.title} className="flex flex-col gap-4">
                <SectionHeader title={group.title} size="md" bordered />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {group.dishes.map((dish) => (
                    <DishCard
                      key={dish.id}
                      variant="compact"
                      title={dish.title}
                      price={dish.price}
                      description={dish.shortDescription}
                      image={dish.image}
                      imageAlt={dish.imageAlt}
                      to={`/menu/${dish.id}`}
                      actionLabel={recentlyAddedId === dish.id ? 'Added' : 'Add'}
                      onAddToCart={() => handleQuickAdd(dish)}
                    />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        <div className="lg:col-span-4">
          <OrderSummaryPanel
            title="Your Order"
            sticky
            radius="DEFAULT"
            items={summaryItems}
            breakdown={summaryBreakdown}
            totalLabel="Total"
            totalAmount={menuOrderTotal}
            footerNote={
              items.length > 0
                ? 'Estimated tax calculated at checkout.'
                : 'Add dishes from the menu to start your order.'
            }
            action={
              <Button
                to="/checkout"
                variant="primary"
                size="lg"
                fullWidth
                disabled={items.length === 0}
              >
                <span>Continue to Checkout</span>
              </Button>
            }
          />
        </div>
      </div>
    </>
  )
}

export default CustomerMenuPage

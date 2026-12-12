import { useEffect, useMemo, useRef, useState } from 'react'
import { DishCard } from '../../components/domain'
import { Button, Card, SectionHeader } from '../../components/ui'
import { useCart } from '../../context'
import { EDITORIAL_CONTENT } from '../../data'
import { getMenuItems, mapMenuItem } from '../../services'

/**
 * Customer landing page featuring the editorial hero, Kitchen & Philosophy notes,
 * This Week's Specials grid, and Our Story section.
 */
export function CustomerHomePage() {
  const { addItem } = useCart()
  const [menuItems, setMenuItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [recentlyAddedId, setRecentlyAddedId] = useState(null)
  const resetTimerRef = useRef(null)

  useEffect(() => {
    let isMounted = true

    const fetchFeaturedDishes = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await getMenuItems()
        if (!isMounted) return
        setMenuItems(data.map(mapMenuItem))
      } catch (err) {
        if (!isMounted) return
        console.error('Error fetching featured dishes:', err)
        setError('Unable to load featured specials right now.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchFeaturedDishes()
    return () => {
      isMounted = false
    }
  }, [])

  const featuredDishes = useMemo(() => {
    const availableItems = menuItems.filter((item) => item.available)
    const featured = availableItems.filter((item) => item.featured)
    return (featured.length > 0 ? featured : availableItems).slice(0, 3)
  }, [menuItems])

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const handleAddToCart = async (dish) => {
    try {
      await addItem(dish, 1)
      setRecentlyAddedId(dish.id)
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }
      resetTimerRef.current = setTimeout(() => {
        setRecentlyAddedId(null)
      }, 1500)
    } catch {
      // Error state is handled by CartContext
    }
  }

  return (
    <>
      {/* Editorial Hero Section */}
      <section className="bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 lg:pb-20 flex flex-col gap-10 lg:gap-12">
          {/* Editorial Metadata Hairline Bar */}
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-outline-variant font-label text-label-md text-on-surface-variant uppercase tracking-widest">
            <span>{EDITORIAL_CONTENT.kitchenTag}</span>
            <span>{EDITORIAL_CONTENT.locationTag}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 flex flex-col gap-8">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance leading-tight">
                Mediterranean craft,{' '}
                <span className="italic text-secondary">plated.</span>
              </h1>

              {/* Kitchen & Philosophy Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface uppercase tracking-widest">
                    — Kitchen
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                    Seasonal coastal dishes prepared fresh daily with cold-pressed olive
                    oil and Meyer lemon.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface uppercase tracking-widest">
                    — Philosophy
                  </span>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                    Wood-fired flatbreads, Aegean seafood, and family recipes served warm
                    to your door.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  to="/menu"
                  variant="primary"
                  size="lg"
                  rightIcon="arrow_forward"
                >
                  <span>Explore the Menu</span>
                </Button>
                <Button to="/orders" variant="secondary" size="lg">
                  <span>Track Order</span>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 relative">
              <div className="rounded-sm overflow-hidden border border-outline-variant bg-surface-container-lowest p-2">
                <img
                  src={EDITORIAL_CONTENT.heroImage}
                  alt={EDITORIAL_CONTENT.heroImageAlt}
                  className="w-full h-80 sm:h-[460px] object-cover"
                />
              </div>

              {/* Overlapping Inset Frame */}
              <div className="hidden sm:block absolute -bottom-6 -right-3 w-48 rounded-sm border border-outline-variant bg-surface-container-lowest p-2">
                <img
                  src={EDITORIAL_CONTENT.heroInsetImage}
                  alt={EDITORIAL_CONTENT.heroInsetImageAlt}
                  className="w-full h-32 object-cover"
                />
                <p className="pt-2 pb-0.5 font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                  Seasonal Menu
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* This Week's Specials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <SectionHeader
          size="lg"
          title="This Week's Specials"
          subtitle="Prepared fresh to order from our seasonal market harvest."
          className="mb-10"
          action={
            <Button to="/menu" variant="secondary" size="md" className="px-5 py-2.5">
              <span>View Online Menu</span>
            </Button>
          }
        />

        {isLoading ? (
          <Card padding="lg" className="flex flex-col items-start gap-2">
            <h3 className="font-headline text-headline-md text-on-surface">
              Loading specials…
            </h3>
            <p className="font-body text-body-md text-on-surface-variant">
              Fetching this week&apos;s featured Mediterranean dishes.
            </p>
          </Card>
        ) : error ? (
          <Card padding="lg" className="flex flex-col items-start gap-4">
            <p className="font-body text-body-md text-on-surface-variant">
              {error}
            </p>
            <Button to="/menu" variant="secondary" size="md">
              <span>Browse Full Menu</span>
            </Button>
          </Card>
        ) : featuredDishes.length === 0 ? (
          <Card padding="lg" className="flex flex-col items-start gap-4">
            <p className="font-body text-body-md text-on-surface-variant">
              No specials are currently featured. Explore our full menu for today&apos;s dishes.
            </p>
            <Button to="/menu" variant="secondary" size="md">
              <span>Browse Full Menu</span>
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {featuredDishes.map((dish) => {
              const metaParts = [
                dish.dietaryTag || dish.category?.title,
                dish.prepTime ? `${dish.prepTime}m` : null,
              ].filter(Boolean)

              return (
                <DishCard
                  key={dish.id}
                  variant="featured"
                  title={dish.title}
                  price={dish.price}
                  description={dish.description || dish.shortDescription}
                  image={dish.image}
                  imageAlt={dish.imageAlt}
                  meta={metaParts.join(' · ')}
                  to={`/menu/${dish.id}`}
                  actionLabel={
                    recentlyAddedId === dish.id ? 'Added to Cart' : 'Add to Cart'
                  }
                  onAddToCart={() => handleAddToCart(dish)}
                />
              )
            })}
          </div>
        )}
      </section>

      {/* Our Story Section */}
      <section className="bg-surface-container-low border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-lg overflow-hidden border border-outline-variant bg-surface-container-lowest">
              <img
                src={EDITORIAL_CONTENT.storyImage}
                alt={EDITORIAL_CONTENT.storyImageAlt}
                className="w-full h-80 object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="font-label text-label-md text-primary uppercase tracking-widest">
              Our Story
            </span>
            <h2 className="font-headline text-display-md-mobile lg:text-display-md text-on-surface text-balance">
              From Aegean Coasts to Chicago
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Founded by brothers Mario and Adrian, Little Lemon brings the unhurried
              warmth of a Mediterranean courtyard to your table—whether you dine in our
              West Loop room or order straight to your door.
            </p>

            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-outline-variant max-w-lg">
              {EDITORIAL_CONTENT.storyStats.map((stat) => (
                <div key={stat.key}>
                  <p className="font-headline text-headline-lg text-primary tabular-nums">
                    {stat.value}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default CustomerHomePage

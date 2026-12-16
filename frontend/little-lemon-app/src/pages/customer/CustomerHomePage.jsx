import { useEffect, useMemo, useRef, useState } from 'react'
import {
  heroRestaurantInterior,
  heroSpicy,
  heroSriLankanDining,
} from '../../assets/images'
import { DishCard } from '../../components/domain'
import { Button, Card, Icon, SectionHeader } from '../../components/ui'
import { useCart } from '../../context'
import { EDITORIAL_CONTENT } from '../../data'
import { getMenuItems, mapMenuItem } from '../../services'

const PRIORITY_SPECIAL_SLUGS = [
  'chicken-biryani',
  'chicken-kottu',
  'chicken-rice-curry',
  'chicken-nasi-goreng',
  'seafood-fried-rice',
  'watalappan',
]

const STORY_DISH_SLUGS = [
  'yellow-rice-chicken',
  'chicken-rice-curry',
  'chicken-biryani',
]

/**
 * Customer landing page featuring the Sri Lankan editorial hero showcase,
 * This Week's Specials loaded dynamically from Django, and Our Story section.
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

    const fetchMenuCatalog = async () => {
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

    fetchMenuCatalog()
    return () => {
      isMounted = false
    }
  }, [])

  const availableItems = useMemo(
    () => menuItems.filter((item) => item.available),
    [menuItems]
  )

  const itemsBySlug = useMemo(() => {
    const map = new Map()
    for (const item of availableItems) {
      if (item.slug) {
        map.set(item.slug, item)
      }
    }
    return map
  }, [availableItems])

  const featuredDishes = useMemo(() => {
    const prioritized = PRIORITY_SPECIAL_SLUGS.map((slug) =>
      itemsBySlug.get(slug)
    ).filter(Boolean)

    if (prioritized.length >= 6) {
      return prioritized.slice(0, 6)
    }

    const pickedIds = new Set(prioritized.map((item) => item.id))
    const fallback = availableItems.filter((item) => !pickedIds.has(item.id))
    return [...prioritized, ...fallback].slice(0, 6)
  }, [availableItems, itemsBySlug])

  const storyDish = useMemo(() => {
    for (const slug of STORY_DISH_SLUGS) {
      const match = itemsBySlug.get(slug)
      if (match?.image) {
        return match
      }
    }
    return availableItems.find((item) => item.image) || null
  }, [availableItems, itemsBySlug])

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
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-6 pb-14 lg:pb-20 flex flex-col gap-10 lg:gap-12">
          {/* Restaurant Identity Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 pb-4 border-b border-outline-variant font-label text-label-md text-on-surface-variant uppercase tracking-widest">
            <span>{EDITORIAL_CONTENT.kitchenTag}</span>
            <span>{EDITORIAL_CONTENT.locationTag}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 flex flex-col gap-6">
              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance leading-tight">
                Authentic Sri Lankan flavours,{' '}
                <span className="italic text-secondary">made with love.</span>
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-xl">
                Discover the rich flavours of Sri Lanka, from aromatic biryani and spicy
                kottu to traditional rice and curry. Freshly prepared and served with
                warmth.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  to="/menu"
                  variant="primary"
                  size="lg"
                  rightIcon="arrow_forward"
                >
                  <span>Explore Our Menu</span>
                </Button>
                <Button to="/orders" variant="secondary" size="lg">
                  <span>Track Your Order</span>
                </Button>
              </div>
            </div>

            {/* Three-image Sri Lankan Restaurant Hero Composition */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-stretch">
                <div className="col-span-12 sm:col-span-8">
                  <div className="rounded-[14px] overflow-hidden bg-surface-container-low">
                    <img
                      src={heroSriLankanDining}
                      alt="Traditional Sri Lankan dining spread served on banana leaf with curries, sambol, and rice"
                      className="block w-full aspect-square object-cover object-center"
                    />
                  </div>
                </div>

                <div className="col-span-12 sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-4">
                  <div className="rounded-[14px] overflow-hidden bg-surface-container-low">
                    <img
                      src={heroSpicy}
                      alt="Traditional Sri Lankan spices and fresh ingredients including Ceylon cinnamon, cardamom, chilies, turmeric, and curry leaves"
                      className="block w-full aspect-square object-cover object-[50%_72%]"
                    />
                  </div>
                  <div className="rounded-[14px] overflow-hidden bg-surface-container-low">
                    <img
                      src={heroRestaurantInterior}
                      alt="Modern warm Little Lemon Sri Lankan restaurant dining room interior"
                      className="block w-full aspect-square object-cover object-center"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* This Week's Specials */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-14 lg:py-20">
        <SectionHeader
          size="lg"
          title="This Week's Specials"
          subtitle="Signature Sri Lankan favourites prepared fresh to order."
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
              Fetching this week&apos;s featured Sri Lankan dishes.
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
                  description={dish.shortDescription || dish.description}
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
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 flex justify-center">
            {storyDish?.image ? (
              <img
                src={storyDish.image}
                alt={storyDish.imageAlt || storyDish.title}
                className="block w-full max-w-[440px] aspect-square object-contain rounded-[14px]"
              />
            ) : (
              <div
                className="w-full max-w-[440px] aspect-square rounded-[14px] bg-surface-container flex items-center justify-center text-on-surface-variant"
                aria-hidden="true"
              >
                <Icon name="restaurant_menu" className="text-display-lg" />
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col gap-5">
            <span className="font-label text-label-md text-secondary uppercase tracking-widest">
              Our Story
            </span>
            <h2 className="font-headline text-display-md-mobile lg:text-display-md text-on-surface text-balance">
              A Taste of Sri Lanka, Made Fresh Every Day.
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              At Little Lemon, we celebrate the vibrant food culture of Sri Lanka. From
              fragrant biryani and flavourful kottu to traditional rice and curry, every
              dish is prepared with care, bringing familiar tastes and warm hospitality
              to your table.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-outline-variant">
              {EDITORIAL_CONTENT.storyHighlights.map((highlight) => (
                <div key={highlight.key} className="flex flex-col gap-1">
                  <p className="font-title text-title-md text-primary">
                    {highlight.title}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {highlight.description}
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

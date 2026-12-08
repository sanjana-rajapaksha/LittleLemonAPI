import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  DataTable,
  Icon,
  InputField,
  PageHeader,
  SelectField,
} from '../../components/ui'
import { useManager } from '../../context'
import { MENU_CATEGORIES } from '../../data'

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

function getCategorySlug(item) {
  if (typeof item.category === 'string') {
    return item.category.toLowerCase()
  }
  return item.category?.slug || ''
}

function getCategoryTitle(item) {
  if (typeof item.category === 'string') {
    return item.category
  }
  return item.category?.title || 'Uncategorized'
}

function getStockBadgeProps(item) {
  const label = item.stockStatus || (item.available === false ? 'Out of Stock' : 'In Stock')
  if (label === 'In Stock') {
    return { label, variant: 'success' }
  }
  if (label === 'Low Stock') {
    return { label, variant: 'warning' }
  }
  if (label === 'Out of Stock' || item.available === false) {
    return { label, variant: 'error' }
  }
  return { label, variant: 'neutral' }
}

/**
 * Manager Menu Item Management view at `/manager/menu`.
 * Displays shared ManagerContext dishes with live search, category filtering,
 * responsive table/card layouts, and navigation to Add/Edit menu routes.
 */
export function ManagerMenuPage() {
  const { menuItems } = useManager()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const feedback = location.state?.feedback || null

  const handleDismissFeedback = () => {
    navigate(location.pathname, { replace: true, state: null })
  }

  const categoryOptions = useMemo(
    () =>
      MENU_CATEGORIES.map((category) => ({
        value: category.slug,
        label: category.slug === 'all' ? 'All Categories' : category.title,
      })),
    []
  )

  const hasActiveFilters = searchQuery.trim().length > 0 || selectedCategory !== 'all'

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedCategory('all')
  }

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()

    return menuItems.filter((item) => {
      const categoryMatches =
        selectedCategory === 'all' || getCategorySlug(item) === selectedCategory
      if (!categoryMatches) {
        return false
      }

      if (!normalizedQuery) {
        return true
      }

      const searchableText = [item.title, item.shortDescription, item.description, item.dietaryTag]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchableText.includes(normalizedQuery)
    })
  }, [menuItems, searchQuery, selectedCategory])

  const tableColumns = [
    {
      key: 'dish',
      header: 'Dish',
      render: (item) => (
        <div className="flex items-center gap-3">
          {item.image ? (
            <img
              src={item.image}
              alt={item.imageAlt || item.title}
              className="w-11 h-11 rounded object-cover shrink-0 bg-surface-container"
            />
          ) : (
            <div
              className="w-11 h-11 rounded bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              <Icon name="restaurant_menu" className="text-title-md" />
            </div>
          )}
          <span className="font-title text-body-md font-semibold text-on-surface">{item.title}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (item) => <span className="text-on-surface-variant">{getCategoryTitle(item)}</span>,
    },
    {
      key: 'price',
      header: 'Price',
      render: (item) => (
        <span className="font-mono text-mono-md tabular-nums text-on-surface">
          {formatCurrency(item.price)}
        </span>
      ),
    },
    {
      key: 'featured',
      header: 'Featured',
      render: (item) => (
        <Badge variant={item.featured ? 'secondary' : 'muted'} size="md">
          {item.featured ? 'Featured' : 'Standard'}
        </Badge>
      ),
    },
    {
      key: 'stockStatus',
      header: 'Availability',
      render: (item) => {
        const stock = getStockBadgeProps(item)
        return (
          <Badge variant={stock.variant} size="md">
            {stock.label}
          </Badge>
        )
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (item) => (
        <Link
          to={`/manager/menu/${item.id}/edit`}
          className="font-label text-label-lg text-primary hover:underline"
        >
          Edit
        </Link>
      ),
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="Menu Item Management"
        subtitle="Manage pricing, featured specials, and live kitchen availability."
        actions={
          <Button
            to="/manager/menu/new"
            variant="primary"
            size="md"
            leftIcon={<Icon name="add" className="text-title-md" />}
          >
            Add Menu Item
          </Button>
        }
      />

      {feedback?.message ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-md border border-success/20 bg-success-container px-4 py-3 text-on-success-container"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon name="check_circle" className="text-title-md text-success shrink-0" />
            <span className="font-body text-body-md">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={handleDismissFeedback}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-surface-container-lowest/60 text-on-success-container transition-colors cursor-pointer shrink-0"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <InputField
          id="manager-menu-search"
          type="search"
          label="Search menu items"
          srOnlyLabel
          icon="search"
          placeholder="Search dishes..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="w-full sm:w-72"
          inputClassName="py-2"
        />

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <SelectField
            id="manager-menu-category"
            label="Filter by category"
            srOnlyLabel
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            options={categoryOptions}
            className="w-full sm:w-48"
          />

          {hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          ) : null}
        </div>
      </div>

      {/* Results Area */}
      {filteredItems.length === 0 ? (
        <Card padding="lg" className="flex flex-col items-center justify-center text-center gap-3 py-12">
          <Icon name="restaurant_menu" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              No menu items match your filters
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Try a different dish name, dietary keyword, or category filter.
            </p>
          </div>
          <Button type="button" variant="outline" size="md" onClick={handleResetFilters}>
            Reset Filters
          </Button>
        </Card>
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <DataTable columns={tableColumns} data={filteredItems} rowKey="id" />
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-3">
            {filteredItems.map((item) => {
              const stock = getStockBadgeProps(item)
              return (
                <Card key={item.id} padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.imageAlt || item.title}
                          className="w-14 h-14 rounded object-cover shrink-0 bg-surface-container"
                        />
                      ) : (
                        <div
                          className="w-14 h-14 rounded bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0"
                          aria-hidden="true"
                        >
                          <Icon name="restaurant_menu" className="text-title-lg" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-title text-body-md font-semibold text-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {getCategoryTitle(item)}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-mono-md tabular-nums text-on-surface shrink-0">
                      {formatCurrency(item.price)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-outline-variant/40 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.featured ? 'secondary' : 'muted'} size="md">
                        {item.featured ? 'Featured' : 'Standard'}
                      </Badge>
                      <Badge variant={stock.variant} size="md">
                        {stock.label}
                      </Badge>
                    </div>

                    <Link
                      to={`/manager/menu/${item.id}/edit`}
                      className="font-label text-label-lg text-primary hover:underline px-1 py-0.5 shrink-0"
                    >
                      Edit
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

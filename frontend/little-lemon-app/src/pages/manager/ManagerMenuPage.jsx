import { useEffect, useMemo, useState } from 'react'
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
import { formatLKR as formatCurrency } from '../../utils/currency'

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
  const label = item.available === false ? 'Out of Stock' : 'In Stock'
  if (label === 'In Stock') {
    return { label, variant: 'success' }
  }
  return { label, variant: 'error' }
}

/**
 * Manager Menu Item Management view at `/manager/menu`.
 * Connects to the Django Categories and Menu Items APIs via ManagerContext,
 * supporting live search, dynamic category filtering, Edit, and Delete actions.
 */
export function ManagerMenuPage() {
  const {
    menuItems,
    categories,
    isMenuLoading,
    menuError,
    refreshMenu,
    deleteMenuItem,
  } = useManager()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [localFeedback, setLocalFeedback] = useState(null)

  useEffect(() => {
    refreshMenu()
  }, [refreshMenu])

  const routeFeedback = location.state?.feedback || null
  const activeFeedback = localFeedback || routeFeedback

  const handleDismissFeedback = () => {
    setLocalFeedback(null)
    if (routeFeedback) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }

  const handleDeleteConfirm = async (item) => {
    if (deletingId) return
    setDeletingId(item.id)
    setLocalFeedback(null)
    try {
      await deleteMenuItem(item.id)
      setConfirmDeleteId(null)
      setLocalFeedback({
        type: 'success',
        message: `"${item.title}" has been deleted from the menu.`,
      })
    } catch (err) {
      setConfirmDeleteId(null)
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        `Unable to delete "${item.title}". It may be referenced by existing orders. Mark it as unavailable instead.`
      setLocalFeedback({
        type: 'error',
        message,
        actionTo: `/manager/menu/${item.id}/edit`,
        actionLabel: 'Edit & Mark Unavailable',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'All Categories' },
      ...categories.map((category) => ({
        value: category.slug,
        label: category.title,
      })),
    ],
    [categories]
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

  const renderRowActions = (item) => {
    const isConfirming = confirmDeleteId === item.id
    const isDeleting = deletingId === item.id

    if (isConfirming) {
      return (
        <div className="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => handleDeleteConfirm(item)}
            className="font-label text-label-md text-error hover:underline cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Confirm'}
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => setConfirmDeleteId(null)}
            className="font-label text-label-md text-on-surface-variant hover:underline cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      )
    }

    return (
      <div className="inline-flex items-center justify-end gap-3">
        <Link
          to={`/manager/menu/${item.id}/edit`}
          className="font-label text-label-lg text-primary hover:underline"
        >
          Edit
        </Link>
        <button
          type="button"
          disabled={Boolean(deletingId)}
          onClick={() => setConfirmDeleteId(item.id)}
          className="font-label text-label-lg text-error hover:underline cursor-pointer disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    )
  }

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
      render: (item) => renderRowActions(item),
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

      {activeFeedback?.message ? (
        <div
          role={activeFeedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 ${
            activeFeedback.type === 'error'
              ? 'border-error/30 bg-error-container text-error'
              : 'border-success/20 bg-success-container text-on-success-container'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon
              name={activeFeedback.type === 'error' ? 'error' : 'check_circle'}
              className={`text-title-md shrink-0 ${
                activeFeedback.type === 'error' ? 'text-error' : 'text-success'
              }`}
            />
            <span className="font-body text-body-md">{activeFeedback.message}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {activeFeedback.actionTo && activeFeedback.actionLabel ? (
              <Link
                to={activeFeedback.actionTo}
                className="font-label text-label-md underline hover:opacity-80 whitespace-nowrap"
              >
                {activeFeedback.actionLabel}
              </Link>
            ) : null}
            <button
              type="button"
              onClick={handleDismissFeedback}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-surface-container-lowest/60 transition-colors cursor-pointer shrink-0"
            >
              <Icon name="close" className="text-title-md" />
            </button>
          </div>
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
      {menuError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load menu items
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">{menuError}</p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={refreshMenu}>
            Retry
          </Button>
        </Card>
      ) : isMenuLoading && menuItems.length === 0 ? (
        <Card padding="lg" className="flex flex-col items-center justify-center text-center gap-2 py-12">
          <h2 className="font-title text-title-md text-on-surface">Loading menu items…</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching the latest menu catalog from Little Lemon.
          </p>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card padding="lg" className="flex flex-col items-center justify-center text-center gap-3 py-12">
          <Icon name="restaurant_menu" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              {menuItems.length === 0
                ? 'No menu items yet'
                : 'No menu items match your filters'}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {menuItems.length === 0
                ? 'Add your first dish to publish it to the Little Lemon menu.'
                : 'Try a different dish name, dietary keyword, or category filter.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <Button type="button" variant="outline" size="md" onClick={handleResetFilters}>
              Reset Filters
            </Button>
          ) : (
            <Button to="/manager/menu/new" variant="primary" size="md">
              Add Menu Item
            </Button>
          )}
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

                    {renderRowActions(item)}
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

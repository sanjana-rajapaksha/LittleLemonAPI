import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Icon, PageHeader } from '../../components/ui'
import { useManager } from '../../context'
import { getMenuItemById, mapMenuItem } from '../../services'
import { MenuItemForm } from './components/MenuItemForm'

function mapServerErrors(responseData) {
  if (!responseData || typeof responseData !== 'object') {
    return {}
  }

  const next = {}
  if (responseData.title?.[0]) next.title = responseData.title[0]
  if (responseData.category_id?.[0]) next.categoryId = responseData.category_id[0]
  if (responseData.price?.[0]) next.price = responseData.price[0]
  if (responseData.prep_time?.[0]) next.prepTime = responseData.prep_time[0]
  if (responseData.description?.[0]) next.description = responseData.description[0]
  if (responseData.image?.[0]) next.image = responseData.image[0]
  return next
}

/**
 * Manager Edit Menu Item page at `/manager/menu/:id/edit`.
 * Loads an existing item from ManagerContext or GET /api/menu-items/:id,
 * submits PATCH updates (with optional image replacement), and returns to `/manager/menu`.
 */
export function ManagerEditMenuItemPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { menuItems, categories, refreshMenu, updateMenuItem } = useManager()

  const cachedItem =
    menuItems.find((menuItem) => String(menuItem.id) === String(id)) || null

  const [fetchedItem, setFetchedItem] = useState(null)
  const [isLoadingItem, setIsLoadingItem] = useState(!cachedItem)
  const [loadError, setLoadError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [serverErrors, setServerErrors] = useState({})

  useEffect(() => {
    if (categories.length === 0) {
      refreshMenu()
    }
  }, [categories.length, refreshMenu])

  useEffect(() => {
    if (cachedItem) {
      return
    }

    let isMounted = true

    const loadItem = async () => {
      setIsLoadingItem(true)
      setLoadError('')
      try {
        const data = await getMenuItemById(id)
        if (!isMounted) return
        setFetchedItem(mapMenuItem(data))
      } catch (err) {
        if (!isMounted) return
        setFetchedItem(null)
        setLoadError(
          err?.response?.status === 404
            ? ''
            : 'Unable to load menu item details right now. Please try again.'
        )
      } finally {
        if (isMounted) {
          setIsLoadingItem(false)
        }
      }
    }

    loadItem()

    return () => {
      isMounted = false
    }
  }, [id, cachedItem])

  const item =
    cachedItem ||
    (fetchedItem && String(fetchedItem.id) === String(id) ? fetchedItem : null)
  const showLoading = !cachedItem && isLoadingItem

  if (showLoading) {
    return (
      <div className="space-y-8">
        <PageHeader
          backLink={{ label: 'Back to Menu Items', to: '/manager/menu' }}
          title="Edit Menu Item"
        />

        <Card padding="lg" className="flex flex-col items-start gap-2">
          <h2 className="font-title text-title-md text-on-surface">
            Loading menu item…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching dish details from Little Lemon.
          </p>
        </Card>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="space-y-8">
        <PageHeader
          backLink={{ label: 'Back to Menu Items', to: '/manager/menu' }}
          title="Edit Menu Item"
        />

        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-4 py-12"
        >
          <Icon name="restaurant_menu" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-lg text-on-surface">
              {loadError ? 'Could not load menu item' : 'Menu item not found'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {loadError || `No dish matching "${id}" exists in the current menu catalog.`}
            </p>
          </div>
          <Button to="/manager/menu" variant="primary" size="md">
            Back to Menu Items
          </Button>
        </Card>
      </div>
    )
  }

  const handleUpdate = async (payload) => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setSubmitError('')
    setServerErrors({})

    try {
      const updated = await updateMenuItem(item.id, payload)

      navigate('/manager/menu', {
        state: {
          feedback: {
            type: 'success',
            message: `Saved updates to "${updated?.title || payload.title}".`,
          },
        },
      })
    } catch (err) {
      const responseData = err?.response?.data
      const mapped = mapServerErrors(responseData)
      setServerErrors(mapped)
      setSubmitError(
        responseData?.detail ||
          responseData?.non_field_errors?.[0] ||
          Object.values(mapped)[0] ||
          'Unable to save menu item updates right now. Please try again.'
      )
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Menu Items', to: '/manager/menu' }}
        title="Edit Menu Item"
        subtitle={`Update details and availability for ${item.title}.`}
      />

      <MenuItemForm
        key={item.id}
        mode="edit"
        categories={categories}
        initialValues={item}
        onSubmit={handleUpdate}
        isSubmitting={isSubmitting}
        submitError={submitError}
        serverErrors={serverErrors}
      />
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/ui'
import { useManager } from '../../context'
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
 * Manager Add Menu Item page at `/manager/menu/new`.
 * Submits a new dish (including optional image file) to POST /api/menu-items
 * and redirects back to `/manager/menu`.
 */
export function ManagerAddMenuItemPage() {
  const navigate = useNavigate()
  const { categories, refreshMenu, addMenuItem } = useManager()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [serverErrors, setServerErrors] = useState({})

  useEffect(() => {
    if (categories.length === 0) {
      refreshMenu()
    }
  }, [categories.length, refreshMenu])

  const handleCreate = async (payload) => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setSubmitError('')
    setServerErrors({})

    try {
      const createdItem = await addMenuItem(payload)
      const dishTitle = createdItem?.title || payload.title

      navigate('/manager/menu', {
        state: {
          feedback: {
            type: 'success',
            message: `"${dishTitle}" has been added to the menu.`,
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
          'Unable to create menu item right now. Please try again.'
      )
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Menu Items', to: '/manager/menu' }}
        title="Add Menu Item"
        subtitle="Create a new dish for the Little Lemon menu catalog."
      />

      <MenuItemForm
        mode="create"
        categories={categories}
        onSubmit={handleCreate}
        isSubmitting={isSubmitting}
        submitError={submitError}
        serverErrors={serverErrors}
      />
    </div>
  )
}

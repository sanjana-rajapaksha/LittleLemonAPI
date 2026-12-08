import { useNavigate, useParams } from 'react-router-dom'
import { Button, Card, Icon, PageHeader } from '../../components/ui'
import { useManager } from '../../context'
import { MenuItemForm } from './components/MenuItemForm'

/**
 * Manager Edit Menu Item page at `/manager/menu/:id/edit`.
 * Loads an existing item from ManagerContext, preserves non-editable properties
 * and unchanged Low Stock status, and returns to `/manager/menu` on save.
 */
export function ManagerEditMenuItemPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { menuItems, updateMenuItem } = useManager()

  const item = menuItems.find(
    (menuItem) => String(menuItem.id) === String(id) || menuItem.slug === id
  )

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
            <h2 className="font-title text-title-lg text-on-surface">Menu item not found</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              No dish matching &ldquo;{id}&rdquo; exists in the current menu catalog.
            </p>
          </div>
          <Button to="/manager/menu" variant="primary" size="md">
            Back to Menu Items
          </Button>
        </Card>
      </div>
    )
  }

  const handleUpdate = (payload) => {
    const updates =
      payload.available === item.available
        ? { ...payload, stockStatus: item.stockStatus }
        : payload

    updateMenuItem(item.id, updates)

    navigate('/manager/menu', {
      state: {
        feedback: {
          type: 'success',
          message: `Saved updates to "${payload.title}".`,
        },
      },
    })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Menu Items', to: '/manager/menu' }}
        title="Edit Menu Item"
        subtitle={`Update details and availability for ${item.title}.`}
      />

      <MenuItemForm key={item.id} mode="edit" initialValues={item} onSubmit={handleUpdate} />
    </div>
  )
}

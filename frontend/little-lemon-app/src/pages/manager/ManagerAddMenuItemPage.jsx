import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/ui'
import { useManager } from '../../context'
import { MenuItemForm } from './components/MenuItemForm'

/**
 * Manager Add Menu Item page at `/manager/menu/new`.
 * Creates a new dish in shared ManagerContext and redirects back to `/manager/menu`.
 */
export function ManagerAddMenuItemPage() {
  const navigate = useNavigate()
  const { addMenuItem } = useManager()

  const handleCreate = (payload) => {
    const createdItem = addMenuItem(payload)
    const dishTitle = createdItem?.title || payload.title

    navigate('/manager/menu', {
      state: {
        feedback: {
          type: 'success',
          message: `"${dishTitle}" has been added to the menu.`,
        },
      },
    })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Menu Items', to: '/manager/menu' }}
        title="Add Menu Item"
        subtitle="Create a new dish for the Little Lemon menu catalog."
      />

      <MenuItemForm mode="create" onSubmit={handleCreate} />
    </div>
  )
}

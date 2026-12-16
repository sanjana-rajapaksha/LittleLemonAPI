import { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  DataTable,
  Icon,
  InputField,
  PageHeader,
  SectionHeader,
} from '../../components/ui'
import { useManager } from '../../context'

/**
 * Manager Category Management view at `/manager/categories`.
 * Connects to GET/POST /api/categories and PATCH/DELETE /api/categories/<id>
 * via ManagerContext, keeping Add/Edit Menu Item category options synchronized.
 */
export function ManagerCategoriesPage() {
  const {
    categories,
    menuItems,
    isMenuLoading,
    menuError,
    refreshMenu,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useManager()

  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [createError, setCreateError] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [editError, setEditError] = useState('')
  const [savingId, setSavingId] = useState(null)

  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    refreshMenu()
  }, [refreshMenu])

  const enrichedCategories = useMemo(
    () =>
      categories.map((cat) => {
        const count =
          typeof cat.menu_item_count === 'number'
            ? cat.menu_item_count
            : menuItems.filter(
                (item) => String(item.category?.id) === String(cat.id)
              ).length
        return {
          ...cat,
          menuItemCount: count,
        }
      }),
    [categories, menuItems]
  )

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return enrichedCategories
    return enrichedCategories.filter((cat) =>
      [cat.title, cat.slug].filter(Boolean).join(' ').toLowerCase().includes(query)
    )
  }, [enrichedCategories, searchQuery])

  const handleCreateSubmit = async (event) => {
    event.preventDefault()
    if (isCreating) return

    const trimmed = newTitle.trim()
    if (!trimmed) {
      setCreateError('Category name is required.')
      return
    }
    if (trimmed.length < 2) {
      setCreateError('Category name must be at least 2 characters.')
      return
    }
    if (
      categories.some((cat) => cat.title.trim().toLowerCase() === trimmed.toLowerCase())
    ) {
      setCreateError('A category with this name already exists.')
      return
    }

    setIsCreating(true)
    setCreateError('')
    setFeedback(null)

    try {
      const created = await addCategory({ title: trimmed })
      setNewTitle('')
      setIsCreateOpen(false)
      setFeedback({
        type: 'success',
        message: `Category "${created.title}" has been created.`,
      })
    } catch (err) {
      const data = err?.response?.data
      const msg =
        data?.title?.[0] ||
        data?.slug?.[0] ||
        data?.message ||
        data?.detail ||
        'Unable to create category right now. Please try again.'
      setCreateError(msg)
    } finally {
      setIsCreating(false)
    }
  }

  const handleStartEdit = (category) => {
    setConfirmDeleteId(null)
    setEditingId(category.id)
    setEditingTitle(category.title)
    setEditError('')
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditingTitle('')
    setEditError('')
  }

  const handleSaveEdit = async (category) => {
    if (savingId) return

    const trimmed = editingTitle.trim()
    if (!trimmed) {
      setEditError('Category name is required.')
      return
    }
    if (trimmed.length < 2) {
      setEditError('Category name must be at least 2 characters.')
      return
    }
    if (trimmed === category.title) {
      handleCancelEdit()
      return
    }
    if (
      categories.some(
        (cat) =>
          String(cat.id) !== String(category.id) &&
          cat.title.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setEditError('A category with this name already exists.')
      return
    }

    setSavingId(category.id)
    setEditError('')
    setFeedback(null)

    try {
      const updated = await updateCategory(category.id, { title: trimmed })
      handleCancelEdit()
      setFeedback({
        type: 'success',
        message: `Category renamed to "${updated.title}".`,
      })
    } catch (err) {
      const data = err?.response?.data
      const msg =
        data?.title?.[0] ||
        data?.slug?.[0] ||
        data?.message ||
        data?.detail ||
        'Unable to update category right now. Please try again.'
      setEditError(msg)
    } finally {
      setSavingId(null)
    }
  }

  const handleConfirmDelete = async (category) => {
    if (deletingId) return
    setDeletingId(category.id)
    setFeedback(null)

    try {
      await deleteCategory(category.id)
      setConfirmDeleteId(null)
      setFeedback({
        type: 'success',
        message: `Category "${category.title}" has been deleted.`,
      })
    } catch (err) {
      const data = err?.response?.data
      const msg =
        data?.message ||
        data?.detail ||
        `Unable to delete "${category.title}". Ensure no menu items are assigned to it.`
      setConfirmDeleteId(null)
      setFeedback({
        type: 'error',
        message: msg,
      })
    } finally {
      setDeletingId(null)
    }
  }

  const renderActions = (category) => {
    const isEditing = editingId === category.id
    const isConfirming = confirmDeleteId === category.id
    const isSaving = savingId === category.id
    const isDeleting = deletingId === category.id
    const isBusy = Boolean(savingId || deletingId || isCreating)
    const hasItems = category.menuItemCount > 0

    if (isEditing) {
      return (
        <div className="inline-flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isSaving}
            onClick={() => handleSaveEdit(category)}
          >
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSaving}
            onClick={handleCancelEdit}
          >
            Cancel
          </Button>
        </div>
      )
    }

    if (isConfirming) {
      return (
        <div className="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => handleConfirmDelete(category)}
            className="font-label text-label-md text-error hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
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
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleStartEdit(category)}
          className="font-label text-label-lg text-primary hover:underline cursor-pointer disabled:opacity-50"
        >
          Edit
        </button>

        {hasItems ? (
          <span
            title="Reassign or remove menu items in this category before deleting."
            className="font-label text-label-sm text-on-surface-variant whitespace-nowrap"
          >
            In Use
          </span>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              handleCancelEdit()
              setConfirmDeleteId(category.id)
            }}
            className="font-label text-label-lg text-error hover:underline cursor-pointer disabled:opacity-50"
          >
            Delete
          </button>
        )}
      </div>
    )
  }

  const tableColumns = [
    {
      key: 'title',
      header: 'Category Name',
      render: (category) => {
        if (editingId === category.id) {
          return (
            <div className="max-w-sm">
              <InputField
                id={`edit-category-title-${category.id}`}
                label="Edit category name"
                srOnlyLabel
                value={editingTitle}
                onChange={(event) => {
                  setEditingTitle(event.target.value)
                  if (editError) setEditError('')
                }}
                error={editError}
                inputClassName="py-1.5"
              />
            </div>
          )
        }

        return (
          <span className="font-title text-body-md font-semibold text-on-surface">
            {category.title}
          </span>
        )
      },
    },
    {
      key: 'slug',
      header: 'Slug',
      render: (category) => (
        <span className="font-mono text-mono-sm text-on-surface-variant">
          {category.slug}
        </span>
      ),
    },
    {
      key: 'menuItemCount',
      header: 'Menu Items',
      render: (category) => (
        <Badge
          variant={category.menuItemCount > 0 ? 'secondary' : 'muted'}
          size="md"
          isStatus={false}
        >
          {category.menuItemCount}{' '}
          {category.menuItemCount === 1 ? 'dish' : 'dishes'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (category) => renderActions(category),
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="Category Management"
        subtitle="Create, rename, and organize menu categories used across the restaurant catalog."
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              setIsCreateOpen((prev) => !prev)
              setCreateError('')
              setNewTitle('')
            }}
            leftIcon={<Icon name="add" className="text-title-md" />}
          >
            Add Category
          </Button>
        }
      />

      {feedback?.message ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error-container text-error'
              : 'border-success/20 bg-success-container text-on-success-container'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon
              name={feedback.type === 'error' ? 'error' : 'check_circle'}
              className={`text-title-md shrink-0 ${
                feedback.type === 'error' ? 'text-error' : 'text-success'
              }`}
            />
            <span className="font-body text-body-md">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-surface-container-lowest/60 transition-colors cursor-pointer shrink-0"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>
      ) : null}

      {isCreateOpen ? (
        <Card padding="lg" className="space-y-5 max-w-2xl">
          <SectionHeader
            title="New Menu Category"
            subtitle="The URL slug will be generated automatically from the category name."
          />
          <form onSubmit={handleCreateSubmit} noValidate className="space-y-4">
            <InputField
              id="new-category-title"
              label="Category name"
              placeholder="e.g., Seafood Specials"
              value={newTitle}
              onChange={(event) => {
                setNewTitle(event.target.value)
                if (createError) setCreateError('')
              }}
              error={createError}
              required
            />
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-outline-variant">
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={isCreating}
                onClick={() => {
                  setIsCreateOpen(false)
                  setNewTitle('')
                  setCreateError('')
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isCreating}
              >
                {isCreating ? 'Creating...' : 'Create Category'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <InputField
          id="manager-categories-search"
          type="search"
          label="Search categories"
          srOnlyLabel
          icon="search"
          placeholder="Search categories..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="w-full sm:w-72"
          inputClassName="py-2"
        />
        <p className="font-body text-body-sm text-on-surface-variant">
          {enrichedCategories.length}{' '}
          {enrichedCategories.length === 1 ? 'category' : 'categories'} total
        </p>
      </div>

      {menuError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load categories
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {menuError}
            </p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={refreshMenu}>
            Retry
          </Button>
        </Card>
      ) : isMenuLoading && categories.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-2 py-12"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Loading categories…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching menu categories from Little Lemon.
          </p>
        </Card>
      ) : filteredCategories.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-3 py-12"
        >
          <Icon name="category" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              {categories.length === 0
                ? 'No categories yet'
                : 'No categories match your search'}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {categories.length === 0
                ? 'Create your first category to organize menu items.'
                : 'Try a different category name or clear your search filter.'}
            </p>
          </div>
          {searchQuery.trim() ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setSearchQuery('')}
            >
              Clear Search
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setIsCreateOpen(true)}
            >
              Add Category
            </Button>
          )}
        </Card>
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <DataTable columns={tableColumns} data={filteredCategories} rowKey="id" />
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-3">
            {filteredCategories.map((category) => (
              <Card key={category.id} padding="md" className="space-y-3">
                {editingId === category.id ? (
                  <InputField
                    id={`edit-category-mobile-${category.id}`}
                    label="Category name"
                    value={editingTitle}
                    onChange={(event) => {
                      setEditingTitle(event.target.value)
                      if (editError) setEditError('')
                    }}
                    error={editError}
                  />
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-title text-body-md font-semibold text-on-surface truncate">
                        {category.title}
                      </p>
                      <p className="font-mono text-mono-sm text-on-surface-variant">
                        {category.slug}
                      </p>
                    </div>
                    <Badge
                      variant={category.menuItemCount > 0 ? 'secondary' : 'muted'}
                      size="sm"
                      isStatus={false}
                    >
                      {category.menuItemCount}{' '}
                      {category.menuItemCount === 1 ? 'dish' : 'dishes'}
                    </Badge>
                  </div>
                )}

                <div className="flex justify-end border-t border-outline-variant/40 pt-3">
                  {renderActions(category)}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

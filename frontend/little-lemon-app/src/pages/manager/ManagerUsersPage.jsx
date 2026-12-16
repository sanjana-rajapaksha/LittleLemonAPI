import { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  DataTable,
  FilterPills,
  Icon,
  InputField,
  PageHeader,
  SectionHeader,
  SelectField,
} from '../../components/ui'
import { useAuth, useManager } from '../../context'

const GROUP_OPTIONS = [
  { value: 'delivery_crew', label: 'Delivery Crew' },
  { value: 'manager', label: 'Manager' },
]

const ROLE_FILTER_DEFINITIONS = [
  { value: 'all', label: 'All Users' },
  { value: 'manager', label: 'Managers' },
  { value: 'delivery_crew', label: 'Delivery Crew' },
  { value: 'eligible', label: 'Customers' },
]

function getGroupLabel(groupKey) {
  return groupKey === 'manager' ? 'Manager' : 'Delivery Crew'
}

/**
 * Manager User Group Management page at `/manager/users`.
 * Connects to GET /api/manager/users/, GET/POST/DELETE /api/groups/manager/users,
 * and GET/POST/DELETE /api/groups/delivery-crew/users with search, group filtering,
 * member addition, removal confirmation, and last-manager protection.
 */
export function ManagerUsersPage() {
  const { user: currentUser } = useAuth()
  const {
    users,
    managerGroupUsers,
    isUsersLoading,
    usersError,
    refreshUsers,
    addUserToGroup,
    removeUserFromGroup,
  } = useManager()

  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false)
  const [targetGroup, setTargetGroup] = useState('delivery_crew')
  const [selectedUsername, setSelectedUsername] = useState('')

  const [pendingRemoval, setPendingRemoval] = useState(null) // { userId, username, name, groupKey }
  const [busyActionKey, setBusyActionKey] = useState('')
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    refreshUsers()
  }, [refreshUsers])

  const managerCount = useMemo(
    () =>
      managerGroupUsers.length > 0
        ? managerGroupUsers.length
        : users.filter((u) => u.isManager).length,
    [managerGroupUsers.length, users]
  )

  const eligibleUsersForTargetGroup = useMemo(
    () =>
      users.filter((u) =>
        targetGroup === 'manager' ? !u.isManager : !u.isDeliveryCrew
      ),
    [users, targetGroup]
  )

  const effectiveSelectedUsername = useMemo(() => {
    if (
      selectedUsername &&
      eligibleUsersForTargetGroup.some((u) => u.username === selectedUsername)
    ) {
      return selectedUsername
    }
    return eligibleUsersForTargetGroup[0]?.username || ''
  }, [selectedUsername, eligibleUsersForTargetGroup])

  const eligibleUserSelectOptions = useMemo(
    () =>
      eligibleUsersForTargetGroup.length > 0
        ? eligibleUsersForTargetGroup.map((u) => ({
            value: u.username,
            label: `${u.name} (@${u.username})`,
          }))
        : [{ value: '', label: 'All users are already in this group' }],
    [eligibleUsersForTargetGroup]
  )

  const filterOptions = useMemo(
    () =>
      ROLE_FILTER_DEFINITIONS.map((definition) => {
        let count = users.length
        if (definition.value === 'manager') {
          count = users.filter((u) => u.isManager).length
        } else if (definition.value === 'delivery_crew') {
          count = users.filter((u) => u.isDeliveryCrew).length
        } else if (definition.value === 'eligible') {
          count = users.filter((u) => !u.isManager && !u.isDeliveryCrew).length
        }
        return {
          value: definition.value,
          label: definition.label,
          count,
        }
      }),
    [users]
  )

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return users.filter((u) => {
      if (selectedRoleFilter === 'manager' && !u.isManager) return false
      if (selectedRoleFilter === 'delivery_crew' && !u.isDeliveryCrew) return false
      if (selectedRoleFilter === 'eligible' && (u.isManager || u.isDeliveryCrew)) {
        return false
      }

      if (!query) return true

      const searchable = [u.name, u.username, u.email, ...u.groups]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchable.includes(query)
    })
  }, [users, selectedRoleFilter, searchQuery])

  const canRemoveFromManager = (targetUser) => {
    if (!targetUser.isManager) return false
    if (managerCount <= 1) return false
    if (
      currentUser &&
      String(targetUser.id) === String(currentUser.id) &&
      !currentUser.isSuperuser
    ) {
      return false
    }
    return true
  }

  const getManagerRemovalBlockReason = (targetUser) => {
    if (managerCount <= 1) {
      return 'At least one Manager must remain.'
    }
    if (
      currentUser &&
      String(targetUser.id) === String(currentUser.id) &&
      !currentUser.isSuperuser
    ) {
      return 'You cannot remove your own Manager access.'
    }
    return ''
  }

  const handleAddMemberSubmit = async (event) => {
    event.preventDefault()
    if (!effectiveSelectedUsername || busyActionKey) return

    const chosenUser = eligibleUsersForTargetGroup.find(
      (u) => u.username === effectiveSelectedUsername
    )
    const actionKey = `add:${effectiveSelectedUsername}:${targetGroup}`
    setBusyActionKey(actionKey)
    setFeedback(null)

    try {
      await addUserToGroup(effectiveSelectedUsername, targetGroup)
      setSelectedUsername('')
      setIsAddPanelOpen(false)
      setFeedback({
        type: 'success',
        message: `Added ${chosenUser?.name || effectiveSelectedUsername} (@${effectiveSelectedUsername}) to ${getGroupLabel(targetGroup)} group.`,
      })
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        'Unable to add user to group right now. Please try again.'
      setFeedback({
        type: 'error',
        message,
      })
    } finally {
      setBusyActionKey('')
    }
  }

  const handleQuickAdd = async (targetUser, groupKey) => {
    if (busyActionKey) return
    const actionKey = `add:${targetUser.username}:${groupKey}`
    setBusyActionKey(actionKey)
    setPendingRemoval(null)
    setFeedback(null)

    try {
      await addUserToGroup(targetUser.username, groupKey)
      setFeedback({
        type: 'success',
        message: `Added ${targetUser.name} (@${targetUser.username}) to ${getGroupLabel(groupKey)} group.`,
      })
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        `Unable to add ${targetUser.username} to ${getGroupLabel(groupKey)} group.`
      setFeedback({
        type: 'error',
        message,
      })
    } finally {
      setBusyActionKey('')
    }
  }

  const handleConfirmRemoval = async () => {
    if (!pendingRemoval || busyActionKey) return
    const { username, name, groupKey } = pendingRemoval
    const actionKey = `remove:${username}:${groupKey}`
    setBusyActionKey(actionKey)
    setFeedback(null)

    try {
      await removeUserFromGroup(username, groupKey)
      setPendingRemoval(null)
      setFeedback({
        type: 'success',
        message: `Removed ${name} (@${username}) from ${getGroupLabel(groupKey)} group.`,
      })
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        `Unable to remove ${username} from ${getGroupLabel(groupKey)} group.`
      setFeedback({
        type: 'error',
        message,
      })
    } finally {
      setBusyActionKey('')
    }
  }

  const renderRoleBadges = (u) => {
    if (!u.isManager && !u.isDeliveryCrew) {
      return (
        <Badge variant="muted" size="md" dot={false} isStatus={false}>
          Customer
        </Badge>
      )
    }

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {u.isManager ? (
          <Badge variant="primary" size="md" dot={false} isStatus={false}>
            Manager
          </Badge>
        ) : null}
        {u.isDeliveryCrew ? (
          <Badge variant="secondary" size="md" dot={false} isStatus={false}>
            Delivery Crew
          </Badge>
        ) : null}
      </div>
    )
  }

  const renderUserActions = (u) => {
    const isConfirmingThisUser = pendingRemoval && pendingRemoval.userId === u.id
    const isBusy = Boolean(busyActionKey)
    const managerRemovable = canRemoveFromManager(u)
    const managerBlockReason = u.isManager ? getManagerRemovalBlockReason(u) : ''

    if (isConfirmingThisUser) {
      const isRemovingNow =
        busyActionKey === `remove:${u.username}:${pendingRemoval.groupKey}`
      return (
        <div className="flex flex-col items-end gap-1">
          <p className="font-body text-body-sm text-on-surface-variant">
            Remove from {getGroupLabel(pendingRemoval.groupKey)}?
          </p>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleConfirmRemoval}
              className="font-label text-label-md text-error hover:underline cursor-pointer disabled:opacity-50"
            >
              {isRemovingNow ? 'Removing...' : 'Confirm Remove'}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setPendingRemoval(null)}
              className="font-label text-label-md text-on-surface-variant hover:underline cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {u.isManager ? (
          managerRemovable ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                setPendingRemoval({
                  userId: u.id,
                  username: u.username,
                  name: u.name,
                  groupKey: 'manager',
                })
              }
              className="font-label text-label-md text-error hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Remove Manager
            </button>
          ) : (
            <span
              title={managerBlockReason}
              className="font-label text-label-sm text-on-surface-variant whitespace-nowrap"
            >
              Protected Manager
            </span>
          )
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleQuickAdd(u, 'manager')}
            className="font-label text-label-md text-primary hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            + Manager
          </button>
        )}

        {u.isDeliveryCrew ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              setPendingRemoval({
                userId: u.id,
                username: u.username,
                name: u.name,
                groupKey: 'delivery_crew',
              })
            }
            className="font-label text-label-md text-error hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Remove Crew
          </button>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleQuickAdd(u, 'delivery_crew')}
            className="font-label text-label-md text-primary hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            + Delivery Crew
          </button>
        )}
      </div>
    )
  }

  const tableColumns = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div className="min-w-0">
          <p className="font-title text-body-md font-semibold text-on-surface truncate">
            {u.name}
          </p>
          <p className="font-mono text-mono-sm text-on-surface-variant">
            @{u.username}
          </p>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (u) => (
        <span className="font-body text-body-md text-on-surface-variant">
          {u.email || '—'}
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Groups',
      render: (u) => renderRoleBadges(u),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <Badge variant={u.statusVariant} size="sm" dot={false} isStatus>
          {u.status}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Group Actions',
      align: 'right',
      render: (u) => renderUserActions(u),
    },
  ]

  const hasActiveFilters =
    selectedRoleFilter !== 'all' || searchQuery.trim().length > 0

  return (
    <div className="space-y-8">
      <PageHeader
        title="User Group Management"
        subtitle="Manage Manager and Delivery Crew group memberships for registered accounts."
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              setIsAddPanelOpen((prev) => !prev)
              setPendingRemoval(null)
            }}
            leftIcon={<Icon name="person_add" className="text-title-md" />}
          >
            Add Member to Group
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

      {isAddPanelOpen ? (
        <Card padding="lg" className="space-y-6">
          <SectionHeader
            title="Add User to Group"
            subtitle="Select an existing registered user to add to the Manager or Delivery Crew group."
          />

          <form onSubmit={handleAddMemberSubmit} noValidate className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SelectField
                id="add-member-group"
                label="Target Group"
                value={targetGroup}
                onChange={(event) => {
                  setTargetGroup(event.target.value)
                  setSelectedUsername('')
                }}
                options={GROUP_OPTIONS}
                selectClassName="py-2.5"
              />

              <SelectField
                id="add-member-user"
                label="Eligible User"
                value={effectiveSelectedUsername}
                onChange={(event) => setSelectedUsername(event.target.value)}
                options={eligibleUserSelectOptions}
                disabled={eligibleUsersForTargetGroup.length === 0 || Boolean(busyActionKey)}
                selectClassName="py-2.5"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-outline-variant">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setIsAddPanelOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={
                  !effectiveSelectedUsername ||
                  eligibleUsersForTargetGroup.length === 0 ||
                  Boolean(busyActionKey)
                }
              >
                {busyActionKey.startsWith('add:') ? 'Adding...' : 'Add to Group'}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <FilterPills
          ariaLabel="Filter users by role group"
          options={filterOptions}
          value={selectedRoleFilter}
          onChange={(nextFilter) => {
            setSelectedRoleFilter(nextFilter)
            setPendingRemoval(null)
          }}
        />

        <InputField
          id="manager-users-search"
          type="search"
          label="Search users"
          srOnlyLabel
          icon="search"
          placeholder="Search name, username, or email..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="w-full lg:w-72"
          inputClassName="py-2"
        />
      </div>

      {usersError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load users
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {usersError}
            </p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={refreshUsers}>
            Retry
          </Button>
        </Card>
      ) : isUsersLoading && users.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-2 py-12"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Loading user groups…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching registered accounts and group memberships from Little Lemon.
          </p>
        </Card>
      ) : filteredUsers.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-3 py-12"
        >
          <Icon name="group" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              {hasActiveFilters
                ? 'No users match your filter'
                : 'No users found'}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {hasActiveFilters
                ? 'Try clearing your search term or switching back to All Users.'
                : 'Registered accounts will appear here automatically.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setSelectedRoleFilter('all')
                setSearchQuery('')
              }}
            >
              Show All Users
            </Button>
          ) : null}
        </Card>
      ) : (
        <>
          {/* Desktop & Tablet Users Table */}
          <div className="hidden md:block">
            <DataTable columns={tableColumns} data={filteredUsers} rowKey="id" />
          </div>

          {/* Mobile Stacked User Cards */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map((u) => (
              <Card key={u.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-title text-body-md font-semibold text-on-surface truncate">
                      {u.name}
                    </p>
                    <p className="font-mono text-mono-sm text-on-surface-variant">
                      @{u.username}
                    </p>
                    {u.email ? (
                      <p className="font-body text-body-sm text-on-surface-variant break-all mt-0.5">
                        {u.email}
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={u.statusVariant} size="sm" dot={false} isStatus>
                    {u.status}
                  </Badge>
                </div>

                <div className="border-t border-outline-variant/40 pt-3 flex flex-col gap-3">
                  {renderRoleBadges(u)}
                  <div className="flex justify-end">{renderUserActions(u)}</div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

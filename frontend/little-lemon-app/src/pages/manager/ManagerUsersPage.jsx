import { useMemo, useState } from 'react'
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
import { useManager } from '../../context'
import { USER_ROLES } from '../../data'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ROLE_BADGE_VARIANTS = {
  manager: 'primary',
  delivery_crew: 'secondary',
  customer: 'muted',
}

const ROLE_FILTER_DEFINITIONS = [
  { value: 'all', label: 'All Users' },
  { value: 'manager', label: 'Managers' },
  { value: 'delivery_crew', label: 'Delivery Crew' },
  { value: 'customer', label: 'Customers' },
]

const ROLE_SELECT_OPTIONS = USER_ROLES.map((role) => ({
  value: role.id,
  label: role.label,
}))

function getRoleBadgeVariant(user) {
  return ROLE_BADGE_VARIANTS[user.roleKey] || user.roleVariant || 'muted'
}

function getRoleLabel(roleKey) {
  return USER_ROLES.find((role) => role.id === roleKey)?.label || roleKey
}

function isValidRoleKey(roleKey) {
  return USER_ROLES.some((role) => role.id === roleKey)
}

/**
 * Manager User Group Management page at `/manager/users`.
 * Supports role-group filtering, inviting new user accounts, and inline role assignment
 * with Last Manager protection against demoting the sole remaining Manager.
 */
export function ManagerUsersPage() {
  const { users, addUser, updateUserRole } = useManager()

  const [selectedRoleFilter, setSelectedRoleFilter] = useState('all')
  const [isInviteOpen, setIsInviteOpen] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRoleKey, setInviteRoleKey] = useState('delivery_crew')
  const [inviteErrors, setInviteErrors] = useState({})

  const [editingUserId, setEditingUserId] = useState(null)
  const [pendingRoleKey, setPendingRoleKey] = useState('')
  const [roleEditError, setRoleEditError] = useState('')

  const [feedbackMessage, setFeedbackMessage] = useState('')

  const managerCount = useMemo(
    () => users.filter((user) => user.roleKey === 'manager').length,
    [users]
  )

  const filterOptions = useMemo(
    () =>
      ROLE_FILTER_DEFINITIONS.map((definition) => ({
        value: definition.value,
        label: definition.label,
        count:
          definition.value === 'all'
            ? users.length
            : users.filter((user) => user.roleKey === definition.value).length,
      })),
    [users]
  )

  const filteredUsers = useMemo(() => {
    if (selectedRoleFilter === 'all') {
      return users
    }
    return users.filter((user) => user.roleKey === selectedRoleFilter)
  }, [users, selectedRoleFilter])

  const resetInviteForm = () => {
    setInviteName('')
    setInviteEmail('')
    setInviteRoleKey('delivery_crew')
    setInviteErrors({})
  }

  const handleToggleInvite = () => {
    setIsInviteOpen((prev) => {
      resetInviteForm()
      return !prev
    })
  }

  const handleCancelInvite = () => {
    resetInviteForm()
    setIsInviteOpen(false)
  }

  const clearInviteFieldError = (field) => {
    setInviteErrors((prev) => {
      if (!prev[field]) {
        return prev
      }
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleInviteSubmit = (event) => {
    event.preventDefault()

    const nextErrors = {}
    const trimmedName = inviteName.trim()
    const trimmedEmail = inviteEmail.trim()

    if (!trimmedName) {
      nextErrors.name = 'Full name is required.'
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.'
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.'
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    } else if (
      users.some((user) => user.email.trim().toLowerCase() === trimmedEmail.toLowerCase())
    ) {
      nextErrors.email = 'A user with this email address already exists.'
    }

    if (!isValidRoleKey(inviteRoleKey)) {
      nextErrors.roleKey = 'Please select a valid role group.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setInviteErrors(nextErrors)
      return
    }

    const createdUser = addUser({
      name: trimmedName,
      email: trimmedEmail,
      roleKey: inviteRoleKey,
    })

    resetInviteForm()
    setIsInviteOpen(false)
    setFeedbackMessage(
      `Added ${createdUser?.name || trimmedName} as ${getRoleLabel(inviteRoleKey)}.`
    )
  }

  const handleStartRoleEdit = (user) => {
    setEditingUserId(user.id)
    setPendingRoleKey(user.roleKey)
    setRoleEditError('')
  }

  const handleCancelRoleEdit = () => {
    setEditingUserId(null)
    setPendingRoleKey('')
    setRoleEditError('')
  }

  const handleSaveRoleEdit = (user) => {
    if (!isValidRoleKey(pendingRoleKey)) {
      setRoleEditError('Please select a valid role group.')
      return
    }

    if (pendingRoleKey === user.roleKey) {
      handleCancelRoleEdit()
      return
    }

    if (user.roleKey === 'manager' && pendingRoleKey !== 'manager' && managerCount <= 1) {
      setRoleEditError('At least one Manager account must remain active.')
      return
    }

    updateUserRole(user.id, pendingRoleKey)
    handleCancelRoleEdit()
    setFeedbackMessage(`Updated ${user.name}'s role to ${getRoleLabel(pendingRoleKey)}.`)
  }

  const handleFilterChange = (nextFilter) => {
    setSelectedRoleFilter(nextFilter)
    handleCancelRoleEdit()
  }

  const tableColumns = [
    {
      key: 'name',
      header: 'Name',
      render: (user) => (
        <span className="font-title text-body-md font-semibold text-on-surface">{user.name}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (user) => (
        <span className="font-body text-body-md text-on-surface-variant">{user.email}</span>
      ),
    },
    {
      key: 'role',
      header: 'Role Group',
      render: (user) => (
        <Badge variant={getRoleBadgeVariant(user)} size="md" dot={false} isStatus={false}>
          {user.role}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (user) => (
        <Badge variant={user.statusVariant || 'success'} size="sm" dot={false} isStatus>
          {user.status}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (user) => {
        if (editingUserId !== user.id) {
          return (
            <button
              type="button"
              onClick={() => handleStartRoleEdit(user)}
              className="font-label text-label-lg text-primary hover:underline cursor-pointer"
            >
              Change Role
            </button>
          )
        }

        return (
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <SelectField
                id={`edit-role-desktop-${user.id}`}
                label={`Select role for ${user.name}`}
                srOnlyLabel
                aria-label={`Select role for ${user.name}`}
                value={pendingRoleKey}
                onChange={(event) => {
                  setPendingRoleKey(event.target.value)
                  if (roleEditError) setRoleEditError('')
                }}
                options={ROLE_SELECT_OPTIONS}
                className="w-40"
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handleSaveRoleEdit(user)}
              >
                Save
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleCancelRoleEdit}>
                Cancel
              </Button>
            </div>
            {roleEditError ? (
              <p className="font-body text-body-sm text-error text-right" role="alert">
                {roleEditError}
              </p>
            ) : null}
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="User Group Management"
        subtitle="Assign Manager and Delivery Crew permissions across team accounts."
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleToggleInvite}
            leftIcon={<Icon name="person_add" className="text-title-md" />}
          >
            Invite Staff Member
          </Button>
        }
      />

      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-md border border-success/20 bg-success-container px-4 py-3 text-on-success-container"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon name="check_circle" className="text-title-md text-success shrink-0" />
            <span className="font-body text-body-md">{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage('')}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-surface-container-lowest/60 text-on-success-container transition-colors cursor-pointer shrink-0"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>
      ) : null}

      {isInviteOpen ? (
        <Card padding="lg" className="space-y-6">
          <SectionHeader
            title="Invite Staff Member"
            subtitle="Create a team or customer user account and assign its permission group."
          />

          <form onSubmit={handleInviteSubmit} noValidate className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InputField
                id="invite-user-name"
                label="Full name"
                placeholder="e.g., Sofia Alvarez"
                value={inviteName}
                onChange={(event) => {
                  setInviteName(event.target.value)
                  clearInviteFieldError('name')
                }}
                error={inviteErrors.name}
                required
              />

              <InputField
                id="invite-user-email"
                type="email"
                label="Email address"
                placeholder="e.g., sofia@littlelemon.com"
                value={inviteEmail}
                onChange={(event) => {
                  setInviteEmail(event.target.value)
                  clearInviteFieldError('email')
                }}
                error={inviteErrors.email}
                required
              />

              <SelectField
                id="invite-user-role"
                label="Role Group"
                value={inviteRoleKey}
                onChange={(event) => {
                  setInviteRoleKey(event.target.value)
                  clearInviteFieldError('roleKey')
                }}
                options={ROLE_SELECT_OPTIONS}
                error={inviteErrors.roleKey}
                selectClassName="py-2.5"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-outline-variant">
              <Button type="button" variant="outline" size="md" onClick={handleCancelInvite}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="md">
                Add User
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <FilterPills
        ariaLabel="Filter users by role group"
        options={filterOptions}
        value={selectedRoleFilter}
        onChange={handleFilterChange}
      />

      {filteredUsers.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-3 py-12"
        >
          <Icon name="group" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              No users in this role group
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Invite a new team member or switch back to view all user accounts.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => handleFilterChange('all')}
          >
            Show All Users
          </Button>
        </Card>
      ) : (
        <>
          {/* Desktop & Tablet Users Table */}
          <div className="hidden md:block">
            <DataTable columns={tableColumns} data={filteredUsers} rowKey="id" />
          </div>

          {/* Mobile Stacked User Cards */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map((user) => {
              const isEditing = editingUserId === user.id

              return (
                <Card key={user.id} padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-title text-body-md font-semibold text-on-surface truncate">
                        {user.name}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant break-all">
                        {user.email}
                      </p>
                    </div>
                    <Badge
                      variant={user.statusVariant || 'success'}
                      size="sm"
                      dot={false}
                      isStatus
                    >
                      {user.status}
                    </Badge>
                  </div>

                  <div className="border-t border-outline-variant/40 pt-3 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <Badge
                        variant={getRoleBadgeVariant(user)}
                        size="md"
                        dot={false}
                        isStatus={false}
                      >
                        {user.role}
                      </Badge>

                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => handleStartRoleEdit(user)}
                          className="font-label text-label-lg text-primary hover:underline cursor-pointer"
                        >
                          Change Role
                        </button>
                      ) : null}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2.5 pt-1">
                        <SelectField
                          id={`edit-role-mobile-${user.id}`}
                          label={`Select role for ${user.name}`}
                          value={pendingRoleKey}
                          onChange={(event) => {
                            setPendingRoleKey(event.target.value)
                            if (roleEditError) setRoleEditError('')
                          }}
                          options={ROLE_SELECT_OPTIONS}
                        />

                        {roleEditError ? (
                          <p className="font-body text-body-sm text-error" role="alert">
                            {roleEditError}
                          </p>
                        ) : null}

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => handleSaveRoleEdit(user)}
                            className="flex-1"
                          >
                            Save
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleCancelRoleEdit}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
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

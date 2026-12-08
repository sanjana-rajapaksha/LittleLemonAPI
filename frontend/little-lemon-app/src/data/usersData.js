export const USER_ROLES = [
  { id: 'manager', label: 'Manager' },
  { id: 'delivery_crew', label: 'Delivery Crew' },
  { id: 'customer', label: 'Customer' },
]

export const USERS_LIST = [
  {
    id: 1,
    name: 'Marco Rossi',
    email: 'marco@littlelemon.com',
    role: 'Manager',
    roleKey: 'manager',
    roleVariant: 'primary',
    status: 'Active',
    statusVariant: 'success',
  },
  {
    id: 2,
    name: 'Mateo Silva',
    email: 'mateo.s@littlelemon.com',
    role: 'Delivery Crew',
    roleKey: 'delivery_crew',
    roleVariant: 'secondary',
    status: 'Active',
    statusVariant: 'success',
  },
  {
    id: 3,
    name: 'Nadia Haddad',
    email: 'nadia.h@littlelemon.com',
    role: 'Delivery Crew',
    roleKey: 'delivery_crew',
    roleVariant: 'secondary',
    status: 'Active',
    statusVariant: 'success',
  },
  {
    id: 4,
    name: 'Elena Papadopoulos',
    email: 'elena@example.com',
    role: 'Customer',
    roleKey: 'customer',
    roleVariant: 'muted',
    status: 'Active',
    statusVariant: 'success',
  },
]

export const DEMO_PROFILES = {
  customer: {
    name: 'Elena Papadopoulos',
    shortName: 'Elena P.',
    email: 'elena@example.com',
    phone: '(312) 555-0194',
    address: '1142 W Fulton Market, Apt 4B',
    cityStateZip: 'Chicago, IL 60607',
    deliveryInstructions: 'Ring buzzer #402, leave with concierge if unavailable.',
  },
  manager: {
    name: 'Marco Rossi',
    roleTitle: 'General Manager',
    portalLabel: 'Manager Portal',
  },
  delivery: {
    name: 'Mateo Silva',
    statusText: 'On Duty · Scooter',
    shiftSummary: 'Shift started at 11:00 AM · West Loop & Fulton Market Zone',
    portalLabel: 'Delivery Dispatch',
  },
}

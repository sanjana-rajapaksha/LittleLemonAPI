export const MANAGER_KPI_METRICS = [
  {
    key: 'revenue',
    label: "Today's Revenue",
    value: '$4,280.50',
    caption: '+12.4% vs last Sunday',
    captionTone: 'success',
    icon: 'payments',
  },
  {
    key: 'active-orders',
    label: 'Active Orders',
    value: '18',
    caption: '4 awaiting driver',
    captionTone: 'warning',
    icon: 'skillet',
  },
  {
    key: 'avg-prep',
    label: 'Avg. Prep Time',
    value: '16m',
    caption: 'Target under 20m',
    captionTone: 'default',
    icon: 'timer',
  },
  {
    key: 'crew-online',
    label: 'Crew Online',
    value: '6 / 7',
    caption: '3 out on routes',
    captionTone: 'default',
    icon: 'two_wheeler',
  },
]

export const DELIVERY_KPI_METRICS = [
  {
    key: 'active-dropoffs',
    label: 'Active Drop-offs',
    value: '2',
    valueTone: 'primary',
    caption: 'Next ETA: 1:15 PM',
    captionTone: 'default',
  },
  {
    key: 'completed-today',
    label: 'Completed Today',
    value: '9',
    caption: '100% on-time rate',
    captionTone: 'success',
  },
  {
    key: 'avg-delivery',
    label: 'Avg. Delivery Time',
    value: '19m',
    caption: 'From kitchen handoff',
    captionTone: 'default',
  },
]

export const DELIVERY_CREW_MEMBERS = [
  {
    id: 'crew-nadia',
    name: 'Nadia Haddad',
    vehicle: 'E-Bike',
    zone: 'West Loop',
    activeCount: 0,
    availabilityLabel: 'Available',
    availabilityVariant: 'success',
  },
  {
    id: 'crew-mateo',
    name: 'Mateo Silva',
    vehicle: 'Scooter',
    zone: 'Fulton Market',
    activeCount: 1,
    availabilityLabel: '1 Active',
    availabilityVariant: 'info',
  },
  {
    id: 'crew-lucas',
    name: 'Lucas Vance',
    vehicle: 'Compact Car',
    zone: 'River North',
    activeCount: 2,
    availabilityLabel: '2 Active',
    availabilityVariant: 'warning',
  },
]

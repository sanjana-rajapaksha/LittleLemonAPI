import apiClient from './apiClient'

export const mapCustomerProfile = (apiProfile) => ({
  id: apiProfile?.id ?? null,
  userId: apiProfile?.user ?? null,
  username: apiProfile?.username || '',
  email: apiProfile?.email || '',
  firstName: apiProfile?.first_name || '',
  lastName: apiProfile?.last_name || '',
  phoneNumber: apiProfile?.phone_number || '',
  addressLine1: apiProfile?.address_line_1 || '',
  addressLine2: apiProfile?.address_line_2 || '',
  city: apiProfile?.city || '',
  postalCode: apiProfile?.postal_code || '',
  updatedAt: apiProfile?.updated_at || null,
})

export const hasSavedDeliveryAddress = (profile) =>
  Boolean(profile?.addressLine1?.trim())

export const getCustomerProfile = async () => {
  const response = await apiClient.get('/customer/profile/')
  return mapCustomerProfile(response.data)
}

export const updateCustomerProfile = async ({
  phoneNumber,
  addressLine1,
  addressLine2,
  city,
  postalCode,
}) => {
  const payload = {}
  if (phoneNumber !== undefined) payload.phone_number = phoneNumber
  if (addressLine1 !== undefined) payload.address_line_1 = addressLine1
  if (addressLine2 !== undefined) payload.address_line_2 = addressLine2
  if (city !== undefined) payload.city = city
  if (postalCode !== undefined) payload.postal_code = postalCode

  const response = await apiClient.patch('/customer/profile/', payload)
  return mapCustomerProfile(response.data)
}

import apiClient from './apiClient'

export const getCategories = async () => {
  const allCategories = []
  let nextUrl = '/categories'

  while (nextUrl) {
    const response = await apiClient.get(nextUrl)
    const data = response.data
    const pageItems = Array.isArray(data) ? data : data?.results || []
    allCategories.push(...pageItems)
    nextUrl = Array.isArray(data) ? null : data?.next || null
  }

  return allCategories
}

export const createCategory = async ({ title, slug }) => {
  const payload = { title: String(title || '').trim() }
  if (slug && String(slug).trim()) {
    payload.slug = String(slug).trim()
  }
  const response = await apiClient.post('/categories', payload)
  return response.data
}

export const updateCategory = async (id, { title, slug }) => {
  const payload = {}
  if (title !== undefined) {
    payload.title = String(title || '').trim()
  }
  if (slug !== undefined && String(slug).trim()) {
    payload.slug = String(slug).trim()
  }
  const response = await apiClient.patch(`/categories/${id}`, payload)
  return response.data
}

export const deleteCategory = async (id) => {
  await apiClient.delete(`/categories/${id}`)
}

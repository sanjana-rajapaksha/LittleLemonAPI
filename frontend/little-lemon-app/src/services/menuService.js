import apiClient, { BACKEND_ORIGIN } from './apiClient'

function resolveMenuImage(item) {
  if (!item?.image) {
    return ''
  }

  if (/^https?:\/\//i.test(item.image)) {
    return item.image
  }

  return `${BACKEND_ORIGIN}${item.image.startsWith('/') ? '' : '/'}${item.image}`
}

export const getMenuItems = async (params) => {
  const allItems = []
  let nextUrl = '/menu-items'
  let isFirstPage = true

  while (nextUrl) {
    const response = await apiClient.get(
      nextUrl,
      isFirstPage && params ? { params } : undefined
    )
    const data = response.data
    const pageItems = Array.isArray(data) ? data : data?.results || []
    allItems.push(...pageItems)
    nextUrl = Array.isArray(data) ? null : data?.next || null
    isFirstPage = false
  }

  return allItems
}

export const getMenuItemById = async (id) => {
  const response = await apiClient.get(`/menu-items/${id}`)
  return response.data
}

export const mapMenuItem = (item) => ({
  ...item,
  price: Number(item.price) || 0,
  shortDescription: item.short_description || item.description || '',
  dietaryTag: item.dietary_tag || '',
  prepTime: item.prep_time ?? null,
  image: resolveMenuImage(item),
  imageAlt: item.image_alt || item.title || '',
  addons: Array.isArray(item.addons) ? item.addons : [],
})

function buildMenuItemFormData(payload) {
  const formData = new FormData()

  if (payload.title !== undefined) {
    formData.append('title', String(payload.title).trim())
  }

  const categoryId = payload.categoryId ?? payload.category_id ?? payload.category?.id
  if (categoryId !== undefined && categoryId !== null && categoryId !== '') {
    formData.append('category_id', String(categoryId))
  }

  if (payload.price !== undefined && payload.price !== null && payload.price !== '') {
    formData.append('price', Number(payload.price).toFixed(2))
  }

  if (payload.featured !== undefined) {
    formData.append('featured', payload.featured ? 'true' : 'false')
  }

  if (payload.available !== undefined) {
    formData.append('available', payload.available ? 'true' : 'false')
  }

  if (payload.shortDescription !== undefined) {
    formData.append('short_description', String(payload.shortDescription || '').trim())
  }

  if (payload.description !== undefined) {
    formData.append('description', String(payload.description || '').trim())
  }

  if (payload.dietaryTag !== undefined) {
    formData.append('dietary_tag', String(payload.dietaryTag || '').trim())
  }

  if (payload.prepTime !== undefined) {
    formData.append(
      'prep_time',
      payload.prepTime === null || payload.prepTime === ''
        ? ''
        : String(payload.prepTime)
    )
  }

  if (payload.imageAlt !== undefined) {
    formData.append('image_alt', String(payload.imageAlt || '').trim())
  }

  if (payload.portion !== undefined) {
    formData.append('portion', String(payload.portion || '').trim())
  }

  if (payload.slug) {
    formData.append('slug', String(payload.slug).trim())
  }

  if (payload.imageFile instanceof File) {
    formData.append('image', payload.imageFile)
  }

  return formData
}

export const createMenuItem = async (payload) => {
  const formData = buildMenuItemFormData(payload)
  const response = await apiClient.post('/menu-items', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return mapMenuItem(response.data)
}

export const updateMenuItem = async (id, payload) => {
  const formData = buildMenuItemFormData(payload)
  const response = await apiClient.patch(`/menu-items/${id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return mapMenuItem(response.data)
}

export const deleteMenuItem = async (id) => {
  await apiClient.delete(`/menu-items/${id}`)
}

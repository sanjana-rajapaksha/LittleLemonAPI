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
  const response = await apiClient.get('/menu-items', { params })
  return response.data.results ?? response.data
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

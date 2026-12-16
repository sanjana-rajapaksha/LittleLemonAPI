import { useRef, useState } from 'react'
import {
  Button,
  Card,
  CheckboxField,
  Icon,
  InputField,
  SelectField,
  TextareaField,
} from '../../../components/ui'

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024

function buildShortDescription(description, initialValues, mode) {
  if (
    mode === 'edit' &&
    initialValues &&
    description === initialValues.description &&
    initialValues.shortDescription
  ) {
    return initialValues.shortDescription
  }

  if (description.length <= 110) {
    return description
  }

  return `${description.slice(0, 107).trimEnd()}...`
}

/**
 * Reusable Manager form for creating or editing a Little Lemon menu item.
 * Uses live Django categories (by category_id) and submits actual image files
 * via multipart/form-data.
 */
export function MenuItemForm({
  mode = 'create',
  categories = [],
  initialValues = null,
  onSubmit,
  isSubmitting = false,
  submitError = '',
  serverErrors = {},
  cancelTo = '/manager/menu',
}) {
  const isEdit = mode === 'edit'
  const fileInputRef = useRef(null)

  const [title, setTitle] = useState(initialValues?.title ?? '')
  const [categoryId, setCategoryId] = useState(
    isEdit && initialValues?.category?.id != null
      ? String(initialValues.category.id)
      : ''
  )
  const [price, setPrice] = useState(
    isEdit && initialValues?.price !== undefined && initialValues?.price !== null
      ? Number(initialValues.price).toFixed(2)
      : ''
  )
  const [prepTime, setPrepTime] = useState(
    isEdit && initialValues?.prepTime !== undefined && initialValues?.prepTime !== null
      ? String(initialValues.prepTime)
      : ''
  )
  const [dietaryTag, setDietaryTag] = useState(initialValues?.dietaryTag ?? '')
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [imagePreview, setImagePreview] = useState(initialValues?.image ?? '')
  const [imageFile, setImageFile] = useState(null)
  const [imageFileName, setImageFileName] = useState('')
  const [featured, setFeatured] = useState(isEdit ? Boolean(initialValues?.featured) : false)
  const [available, setAvailable] = useState(
    isEdit && initialValues?.available !== undefined ? Boolean(initialValues.available) : true
  )
  const [errors, setErrors] = useState({})

  const effectiveCategoryId =
    categoryId || (categories[0]?.id != null ? String(categories[0].id) : '')

  const categoryOptions =
    categories.length > 0
      ? categories.map((category) => ({
          value: String(category.id),
          label: category.title,
        }))
      : [{ value: '', label: 'Loading categories...' }]

  const mergedErrors = { ...serverErrors, ...errors }

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) {
        return prev
      }
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleImageButtonClick = () => {
    fileInputRef.current?.click()
  }

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    if (!file.type || !file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        image: 'Please select a valid image file (JPG, PNG, WebP, or GIF).',
      }))
      return
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image file size must be 5 MB or smaller.',
      }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result)
        setImageFile(file)
        setImageFileName(file.name)
        clearFieldError('image')
      }
    }
    reader.onerror = () => {
      setErrors((prev) => ({
        ...prev,
        image: 'Unable to read the selected image file. Please try another file.',
      }))
    }
    reader.readAsDataURL(file)
  }

  const validate = () => {
    const nextErrors = {}
    const trimmedTitle = title.trim()
    const trimmedPrice = price.trim()
    const trimmedPrep = prepTime.trim()
    const trimmedDescription = description.trim()

    if (!trimmedTitle) {
      nextErrors.title = 'Dish title is required.'
    } else if (trimmedTitle.length < 2) {
      nextErrors.title = 'Dish title must be at least 2 characters.'
    }

    if (
      !effectiveCategoryId ||
      !categories.some((cat) => String(cat.id) === String(effectiveCategoryId))
    ) {
      nextErrors.categoryId = 'Please select a valid category.'
    }

    if (!trimmedPrice) {
      nextErrors.price = 'Price is required.'
    } else {
      const parsedPrice = Number(trimmedPrice)
      if (
        !/^\d+(\.\d{1,2})?$/.test(trimmedPrice) ||
        !Number.isFinite(parsedPrice) ||
        parsedPrice <= 0
      ) {
        nextErrors.price = 'Enter a valid price greater than 0.'
      }
    }

    if (trimmedPrep) {
      const parsedPrep = Number(trimmedPrep)
      if (!/^\d+$/.test(trimmedPrep) || !Number.isInteger(parsedPrep) || parsedPrep < 1) {
        nextErrors.prepTime = 'Prep time must be a positive whole number.'
      }
    }

    if (!trimmedDescription) {
      nextErrors.description = 'Description is required.'
    }

    return nextErrors
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const trimmedDietary = dietaryTag.trim()
    const parsedPrice = Math.round(Number(price.trim()) * 100) / 100
    const parsedPrepTime = prepTime.trim() ? Number.parseInt(prepTime.trim(), 10) : null
    const shortDescription = buildShortDescription(trimmedDescription, initialValues, mode)

    const payload = {
      title: trimmedTitle,
      categoryId: Number(effectiveCategoryId),
      price: parsedPrice,
      prepTime: parsedPrepTime,
      dietaryTag: trimmedDietary,
      description: trimmedDescription,
      shortDescription,
      imageFile: imageFile || undefined,
      imageAlt: imageFile ? trimmedTitle : initialValues?.imageAlt || trimmedTitle,
      featured,
      available,
    }

    onSubmit?.(payload)
  }

  return (
    <Card
      as="form"
      padding="lg"
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
    >
      {submitError ? (
        <div
          role="alert"
          className="rounded border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-error"
        >
          {submitError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputField
          id="menu-item-title"
          label="Dish title"
          placeholder="e.g., Grilled Branzino"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            clearFieldError('title')
          }}
          error={mergedErrors.title}
          required
        />

        <SelectField
          id="menu-item-category"
          label="Category"
          value={effectiveCategoryId}
          onChange={(event) => {
            setCategoryId(event.target.value)
            clearFieldError('categoryId')
          }}
          options={categoryOptions}
          disabled={categories.length === 0}
          error={mergedErrors.categoryId}
          selectClassName="py-2.5"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <InputField
          id="menu-item-price"
          label="Price (LKR)"
          mono
          inputMode="decimal"
          placeholder="e.g., 1250"
          value={price}
          onChange={(event) => {
            setPrice(event.target.value)
            clearFieldError('price')
          }}
          error={mergedErrors.price}
          required
        />

        <InputField
          id="menu-item-prep-time"
          label="Prep time (mins)"
          type="number"
          min="1"
          step="1"
          mono
          placeholder="e.g., 20"
          value={prepTime}
          onChange={(event) => {
            setPrepTime(event.target.value)
            clearFieldError('prepTime')
          }}
          error={mergedErrors.prepTime}
        />

        <InputField
          id="menu-item-dietary-tag"
          label="Dietary tag"
          placeholder="e.g., Gluten-Free"
          value={dietaryTag}
          onChange={(event) => setDietaryTag(event.target.value)}
        />
      </div>

      <TextareaField
        id="menu-item-description"
        label="Description"
        rows={3}
        placeholder="Describe key ingredients, preparation style, and accompaniments..."
        value={description}
        onChange={(event) => {
          setDescription(event.target.value)
          clearFieldError('description')
        }}
        error={mergedErrors.description}
        required
      />

      {/* Dish Photography */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 pt-2">
        {imagePreview ? (
          <img
            src={imagePreview}
            alt={initialValues?.imageAlt || title.trim() || 'Dish photo preview'}
            className="w-32 h-24 rounded object-cover border border-outline-variant shrink-0 bg-surface-container"
          />
        ) : (
          <div
            className="w-32 h-24 rounded border border-outline-variant bg-surface-container flex flex-col items-center justify-center gap-1 text-on-surface-variant shrink-0"
            aria-label="No dish image selected"
          >
            <Icon name="restaurant_menu" className="text-title-lg" />
            <span className="font-label text-label-sm">No image</span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-on-surface">Dish Photography</span>

          <input
            ref={fileInputRef}
            id="menu-item-image"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="sr-only"
          />

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleImageButtonClick}
            disabled={isSubmitting}
            leftIcon={<Icon name="upload" className="text-title-md" />}
            className="self-start"
          >
            {isEdit ? 'Replace Image' : 'Upload Image'}
          </Button>

          {mergedErrors.image ? (
            <span className="font-body text-body-sm text-error" role="alert">
              {mergedErrors.image}
            </span>
          ) : (
            <span className="font-body text-body-sm text-on-surface-variant">
              {imageFileName
                ? `Selected image: ${imageFileName} (will upload on save).`
                : 'Uploads to Django media storage on save. Accepts images up to 5 MB.'}
            </span>
          )}
        </div>
      </div>

      {/* Availability & Featured Toggles */}
      <div className="flex flex-wrap gap-6 pt-4 border-t border-outline-variant">
        <CheckboxField
          id="menu-item-featured"
          label="Feature on Home Specials"
          checked={featured}
          onChange={(event) => setFeatured(event.target.checked)}
        />

        <CheckboxField
          id="menu-item-available"
          label="Available for online ordering"
          checked={available}
          onChange={(event) => setAvailable(event.target.checked)}
        />
      </div>

      {/* Form Footer Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-outline-variant">
        <Button to={cancelTo} variant="outline" size="md">
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isSubmitting || categories.length === 0}
        >
          {isSubmitting
            ? isEdit
              ? 'Saving Menu Item...'
              : 'Creating Menu Item...'
            : isEdit
              ? 'Save Menu Item'
              : 'Create Menu Item'}
        </Button>
      </div>
    </Card>
  )
}

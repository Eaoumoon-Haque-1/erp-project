/**
 * @file Validation schema and constants for Business Group (admin_bg).
 */
import { validateOptionalImage } from '../../../../utils/imageDataUrl'

export const BUSINESS_GROUP_TABLE = 'HR_BG'

export const BUSINESS_GROUP_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialBusinessGroupValues = {
  GROUP_NAME: '',
  BG_LOGO: null,
  STATUS: '1',
}

/**
 * Validates Business Group form fields.
 * @param {object} values Form values
 * @param {string[]} [existingGroupNames=[]] Existing normalized/raw group names to check uniqueness against
 * @returns {{isValid: boolean, values: object, errors: object}}
 */
export function validateBusinessGroup(values, existingGroupNames = []) {
  const normalizedValues = {
    ...values,
    GROUP_NAME: String(values.GROUP_NAME ?? '').trim(),
    STATUS: String(values.STATUS) === '0' ? '0' : '1',
  }
  const errors = {}

  if (!normalizedValues.GROUP_NAME) {
    errors.GROUP_NAME = 'Group Name is required'
  } else if (normalizedValues.GROUP_NAME.length < 2) {
    errors.GROUP_NAME = 'Group Name must be at least 2 characters'
  } else if (normalizedValues.GROUP_NAME.length > 100) {
    errors.GROUP_NAME = 'Group Name cannot exceed 100 characters'
  } else {
    const normalizedName = normalizedValues.GROUP_NAME.toLowerCase()
    const isDuplicate = existingGroupNames.some(
      (name) => String(name).trim().toLowerCase() === normalizedName,
    )
    if (isDuplicate) {
      errors.GROUP_NAME = 'Group Name already exists'
    }
  }

  const logoError = validateOptionalImage(normalizedValues.BG_LOGO, 'Logo')
  if (logoError) errors.BG_LOGO = logoError

  return {
    isValid: Object.keys(errors).length === 0,
    values: normalizedValues,
    errors,
  }
}

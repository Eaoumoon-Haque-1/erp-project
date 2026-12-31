/**
 * @file Validation schema and constants for Module (ADMIN_MODULES).
 */

export const MODULE_TABLE = 'MODULES'

export const MODULE_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialModuleValues = {
  MODULE_NAME: '',
  SORT_ORDER: '',
  STATUS: '1',
}

/**
 * Validates module form fields.
 * @param {object} values Form values
 * @param {Array<string>} [existingModuleNames=[]] Existing module names for uniqueness check
 * @returns {{isValid: boolean, errors: object, values: object}}
 */
export function validateModule(values, existingModuleNames = []) {
  const normalizedValues = {
    MODULE_NAME: String(values.MODULE_NAME ?? '').trim(),
    SORT_ORDER: values.SORT_ORDER != null ? String(values.SORT_ORDER).trim() : '',
    STATUS: String(values.STATUS) === '0' ? '0' : '1',
  }
  const errors = {}

  if (!normalizedValues.MODULE_NAME) {
    errors.MODULE_NAME = 'Module Name is required.'
  } else if (normalizedValues.MODULE_NAME.length < 2) {
    errors.MODULE_NAME = 'Module Name must be at least 2 characters.'
  } else if (normalizedValues.MODULE_NAME.length > 100) {
    errors.MODULE_NAME = 'Module Name must not exceed 100 characters.'
  } else if (
    existingModuleNames.some(
      (name) => String(name).trim().toLowerCase() === normalizedValues.MODULE_NAME.toLowerCase(),
    )
  ) {
    errors.MODULE_NAME = 'Module Name must be unique.'
  }

  if (normalizedValues.SORT_ORDER !== '') {
    const num = Number(normalizedValues.SORT_ORDER)
    if (Number.isNaN(num) || num < 0) {
      errors.SORT_ORDER = 'Sort Order must be a positive number'
    }
  }

  return {
    values: normalizedValues,
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

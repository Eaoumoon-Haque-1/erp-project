/**
 * @file Validation schema and constants for Designation (HR_DESIG).
 */
export const DESIGNATION_TABLE = 'HR_DESIG'

export const DESIGNATION_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialDesignationValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  DESIGNATION_NAME: '',
  SHORT_NAME: '',
  SORT_ORDER: '',
  STATUS: '1',
}

/**
 * Validates designation form fields.
 * @param {object} values Form values
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateDesignation(values) {
  const errors = {}

  const desigName = String(values.DESIGNATION_NAME || '').trim()
  if (!desigName) {
    errors.DESIGNATION_NAME = 'Designation Name is required'
  } else if (desigName.length < 2) {
    errors.DESIGNATION_NAME = 'Designation Name must be at least 2 characters'
  } else if (desigName.length > 150) {
    errors.DESIGNATION_NAME = 'Designation Name cannot exceed 150 characters'
  }

  const shortName = String(values.SHORT_NAME || '').trim()
  if (shortName) {
    if (shortName.length < 2) {
      errors.SHORT_NAME = 'Short Name must be at least 2 characters'
    } else if (shortName.length > 100) {
      errors.SHORT_NAME = 'Short Name cannot exceed 100 characters'
    }
  }

  if (values.SORT_ORDER !== '' && values.SORT_ORDER != null) {
    const num = Number(values.SORT_ORDER)
    if (Number.isNaN(num) || num < 0) {
      errors.SORT_ORDER = 'Sort Order must be a positive number'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

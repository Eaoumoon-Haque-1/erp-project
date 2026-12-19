/**
 * @file Validation schema and constants for Employment Type (HR_EMPLOYMENT_TYPE).
 */
export const EMPLOYMENT_TYPE_TABLE = 'HR_EMPLOYMENT_TYPE'

export const EMPLOYMENT_TYPE_CATEGORY_OPTIONS = [
  { value: 'ET', label: 'Employment Type - ET' },
  { value: 'WS', label: 'Work Schedule - WS' },
  { value: 'PS', label: 'Probation Status - PS' },
  { value: 'ES', label: 'Employment Status - ES' },
]

export const EMPLOYMENT_TYPE_CATEGORY_LABELS = {
  ET: 'Employment Type - ET',
  WS: 'Work Schedule - WS',
  PS: 'Probation Status - PS',
  ES: 'Employment Status - ES',
}

export const EMPLOYMENT_TYPE_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialEmploymentTypeValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  CATEGORY: '',
  TYPE_NAME: '',
  SHORT_NAME: '',
  SORT_ORDER: '',
  IS_DATE_FIELD_REQUIRED: '0',
  DATE_FIELD_LABEL: '',
  STATUS: '1',
}

/**
 * Validates employment type form fields.
 * @param {object} values Form values
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateEmploymentType(values) {
  const errors = {}

  const category = String(values.CATEGORY || '').trim().toUpperCase()
  if (!category) {
    errors.CATEGORY = 'Category is required'
  } else if (!['ET', 'WS', 'PS', 'ES'].includes(category)) {
    errors.CATEGORY = 'Category must be one of ET, WS, PS, ES'
  }

  const typeName = String(values.TYPE_NAME || '').trim()
  if (!typeName) {
    errors.TYPE_NAME = 'Type Name is required'
  } else if (typeName.length < 2) {
    errors.TYPE_NAME = 'Type Name must be at least 2 characters'
  } else if (typeName.length > 150) {
    errors.TYPE_NAME = 'Type Name cannot exceed 150 characters'
  }

  const shortName = String(values.SHORT_NAME || '').trim()
  if (shortName) {
    if (shortName.length < 2) {
      errors.SHORT_NAME = 'Short Name must be at least 2 characters'
    } else if (shortName.length > 100) {
      errors.SHORT_NAME = 'Short Name cannot exceed 100 characters'
    }
  }

  const isDateRequired = String(values.IS_DATE_FIELD_REQUIRED) === '1'
  const dateLabel = String(values.DATE_FIELD_LABEL || '').trim()
  if (isDateRequired) {
    if (!dateLabel) {
      errors.DATE_FIELD_LABEL = 'Date Field Label is required when Date Field Required is enabled'
    } else if (dateLabel.length < 2) {
      errors.DATE_FIELD_LABEL = 'Date Field Label must be at least 2 characters'
    } else if (dateLabel.length > 100) {
      errors.DATE_FIELD_LABEL = 'Date Field Label cannot exceed 100 characters'
    } else if (dateLabel.includes('<') || dateLabel.includes('>')) {
      errors.DATE_FIELD_LABEL = 'Date Field Label contains unsupported characters'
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

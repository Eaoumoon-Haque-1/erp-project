/**
 * @file Validation schema and constants for Employment Type (HR_EMPLOYMENT_TYPE).
 */
export const EMPLOYMENT_TYPE_TABLE = 'HR_EMPLOYMENT_TYPE'

export const EMPLOYMENT_TYPE_CATEGORY_OPTIONS = [
  { value: 'Employee Type', label: 'Employee Type' },
  { value: 'Probation Status', label: 'Probation Status' },
  { value: 'Work Schedule', label: 'Work Schedule' },
  { value: 'Employment Status', label: 'Employment Status' },
]

export const EMPLOYMENT_TYPE_CATEGORY_LABELS = {
  'Employee Type': 'Employee Type',
  'Probation Status': 'Probation Status',
  'Work Schedule': 'Work Schedule',
  'Employment Status': 'Employment Status',
  ET: 'Employee Type',
  PS: 'Probation Status',
  WS: 'Work Schedule',
  ES: 'Employment Status',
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
  CATEGORY_CODE: '',
  TYPE_NAME: '',
  TYPE_NAME_CODE: '',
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

  const category = String(values.CATEGORY || '').trim()
  const allowedCategories = [
    'EMPLOYEE TYPE',
    'PROBATION STATUS',
    'WORK SCHEDULE',
    'EMPLOYMENT STATUS',
    'ET',
    'WS',
    'PS',
    'ES',
  ]
  if (!category) {
    errors.CATEGORY = 'Category is required'
  } else if (!allowedCategories.includes(category.toUpperCase())) {
    errors.CATEGORY = 'Category must be one of Employee Type, Probation Status, Work Schedule, Employment Status'
  }

  const categoryCode = String(values.CATEGORY_CODE || '').trim()
  if (categoryCode && categoryCode.length > 50) {
    errors.CATEGORY_CODE = 'Category Code cannot exceed 50 characters'
  }

  const typeName = String(values.TYPE_NAME || '').trim()
  if (!typeName) {
    errors.TYPE_NAME = 'Type Name is required'
  } else if (typeName.length < 2) {
    errors.TYPE_NAME = 'Type Name must be at least 2 characters'
  } else if (typeName.length > 150) {
    errors.TYPE_NAME = 'Type Name cannot exceed 150 characters'
  }

  const typeNameCode = String(values.TYPE_NAME_CODE || '').trim()
  if (typeNameCode && typeNameCode.length > 50) {
    errors.TYPE_NAME_CODE = 'Type Name Code cannot exceed 50 characters'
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

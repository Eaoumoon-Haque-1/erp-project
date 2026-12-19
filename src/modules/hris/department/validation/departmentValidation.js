/**
 * @file Validation schema and constants for Department (HR_DEPT).
 */
export const DEPARTMENT_TABLE = 'HR_DEPT'

export const DEPARTMENT_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialDepartmentValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  DEPARTMENT_NAME: '',
  SHORT_NAME: '',
  SORT_ORDER: '',
  STATUS: '1',
}

/**
 * Validates department form fields.
 * @param {object} values Form values
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateDepartment(values) {
  const errors = {}

  const deptName = String(values.DEPARTMENT_NAME || '').trim()
  if (!deptName) {
    errors.DEPARTMENT_NAME = 'Department Name is required'
  } else if (deptName.length < 2) {
    errors.DEPARTMENT_NAME = 'Department Name must be at least 2 characters'
  } else if (deptName.length > 150) {
    errors.DEPARTMENT_NAME = 'Department Name cannot exceed 150 characters'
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

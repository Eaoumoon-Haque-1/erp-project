/**
 * @file Validation schema and constants for Item Specification (ITEM_SPECIFICATION).
 */

export const SPECIFICATION_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialItemSpecificationValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  SPEC_NAME: '',
  SPEC_CODE: '',
  SPAC_CODE: '',
  SORT_ORDER: '',
  STATUS: '1',
}

/**
 * Validates item specification form fields.
 * @param {object} values Form values
 * @param {object} [options={}] Validation options
 * @param {boolean} [options.isEdit=false] Whether currently editing
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateItemSpecification(values, { isEdit = false } = {}) {
  const errors = {}

  if (!values.SPEC_NAME || !String(values.SPEC_NAME).trim()) {
    errors.SPEC_NAME = 'Specification Name is required'
  } else if (String(values.SPEC_NAME).trim().length > 150) {
    errors.SPEC_NAME = 'Specification Name cannot exceed 150 characters'
  }

  const codeVal = values.SPEC_CODE || values.SPAC_CODE
  if (isEdit) {
    if (!codeVal || !String(codeVal).trim()) {
      errors.SPEC_CODE = 'Specification Code is required'
    } else if (String(codeVal).trim().length > 50) {
      errors.SPEC_CODE = 'Specification Code cannot exceed 50 characters'
    }
  } else if (codeVal && String(codeVal).trim().length > 50) {
    errors.SPEC_CODE = 'Specification Code cannot exceed 50 characters'
  }

  if (values.SORT_ORDER !== '' && values.SORT_ORDER != null) {
    const num = Number(values.SORT_ORDER)
    if (isNaN(num) || num < 0) {
      errors.SORT_ORDER = 'Sort Order must be a positive number'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

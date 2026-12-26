/**
 * @file Validation schema and constants for Leave Type (hr_leave_type).
 */

export const LEAVE_TYPE_TABLE = 'HR_LEAVE_TYPE'

export const LEAVE_TYPE_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialLeaveTypeValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  LEAVE_TYPE_NAME: '',
  LEAVE_TYPE_CODE: '',
  SHORT_NAME: '',
  SORT_ORDER: '',
  STATUS: '1',
}

/**
 * Validates leave type form fields.
 * @param {object} values Form values
 * @param {Array<object>} [existingRecords=[]] Optional existing records for client-side duplicate check
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateLeaveType(values, existingRecords = []) {
  const errors = {}
  const name = String(values.LEAVE_TYPE_NAME ?? '').trim()
  const code = String(values.LEAVE_TYPE_CODE ?? '').trim()
  const shortName = String(values.SHORT_NAME ?? '').trim()

  if (!name) {
    errors.LEAVE_TYPE_NAME = 'Leave Type Name is required'
  } else if (name.length < 2) {
    errors.LEAVE_TYPE_NAME = 'Leave Type Name must be at least 2 characters'
  } else if (name.length > 50) {
    errors.LEAVE_TYPE_NAME = 'Leave Type Name cannot exceed 50 characters'
  } else if (
    existingRecords.some(
      (record) =>
        String(record.leaveTypeName ?? record.typeName ?? record.LEAVE_TYPE_NAME ?? '')
          .trim()
          .toLowerCase() === name.toLowerCase(),
    )
  ) {
    errors.LEAVE_TYPE_NAME = `Leave Type Name "${name}" already exists`
  }

  if (code) {
    if (code.length > 50) {
      errors.LEAVE_TYPE_CODE = 'Leave Type Code cannot exceed 50 characters'
    } else if (
      existingRecords.some((record) => {
        const recCode = String(record.leaveTypeCode ?? record.LEAVE_TYPE_CODE ?? '').trim()
        return recCode && recCode.toLowerCase() === code.toLowerCase()
      })
    ) {
      errors.LEAVE_TYPE_CODE = `Leave Type Code "${code}" already exists`
    }
  }

  if (shortName) {
    if (shortName.length < 2) {
      errors.SHORT_NAME = 'Short Name must be at least 2 characters'
    } else if (shortName.length > 100) {
      errors.SHORT_NAME = 'Short Name cannot exceed 100 characters'
    }
  }

  if (values.SORT_ORDER !== '' && values.SORT_ORDER != null) {
    const num = Number(values.SORT_ORDER)
    if (Number.isNaN(num) || num < 1 || !Number.isInteger(num)) {
      errors.SORT_ORDER = 'Sort Order must be a positive whole number'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

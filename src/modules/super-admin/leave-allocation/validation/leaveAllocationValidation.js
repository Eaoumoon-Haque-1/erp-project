/**
 * @file Validation schema and constants for Leave Allocation (hr_leave_allocation).
 */
export const LEAVE_ALLOCATION_TABLE = 'HR_LEAVE_ALLOCATION'

export const LEAVE_ALLOCATION_YES_NO_OPTIONS = [
  { value: '1', label: 'Yes' },
  { value: '0', label: 'No' },
]

export const initialLeaveAllocationValues = {
  BG_ID: '',
  BU_ID: '',
  EMP_TYPE_ID: '',
  EMPLOYEE_TYPE: '',
  LEAVE_TYPE_ID: '',
  LEAVE_TYPE_NAME: '',
  TOTAL_LEAVE_DAYS: '',
  LEAVE_YEAR: String(new Date().getFullYear()),
  SANDWICH_LEAVE_APPLICABLE: '0',
  WITH_PAY: '1',
  STATUS: '1',
}

export const createInitialLeaveAllocationValues = (overrides = {}) => ({
  ...initialLeaveAllocationValues,
  ...overrides,
})

export function validateLeaveAllocation(values) {
  const normalizedValues = {
    BG_ID: String(values.BG_ID ?? '').trim(),
    BU_ID: String(values.BU_ID ?? '').trim(),
    EMP_TYPE_ID: String(values.EMP_TYPE_ID ?? '').trim(),
    LEAVE_TYPE_ID: String(values.LEAVE_TYPE_ID ?? '').trim(),
    TOTAL_LEAVE_DAYS: String(values.TOTAL_LEAVE_DAYS ?? '').trim(),
    LEAVE_YEAR: String(values.LEAVE_YEAR ?? '').trim(),
    SANDWICH_LEAVE_APPLICABLE:
      String(values.SANDWICH_LEAVE_APPLICABLE) === '1' ? '1' : '0',
    WITH_PAY: String(values.WITH_PAY) === '0' ? '0' : '1',
    STATUS: String(values.STATUS) === '0' ? '0' : '1',
  }
  const errors = {}

  if (!normalizedValues.EMP_TYPE_ID) {
    errors.EMP_TYPE_ID = 'Employee Type is required'
  }
  if (!normalizedValues.LEAVE_TYPE_ID) {
    errors.LEAVE_TYPE_ID = 'Leave Type is required'
  }
  if (!normalizedValues.LEAVE_YEAR) {
    errors.LEAVE_YEAR = 'Year is required'
  } else if (!/^(19|20)\d{2}$/.test(normalizedValues.LEAVE_YEAR)) {
    errors.LEAVE_YEAR = 'Year must be a valid 4-digit year'
  } else {
    const yearNum = Number(normalizedValues.LEAVE_YEAR)
    if (yearNum < 2000 || yearNum > 2100) {
      errors.LEAVE_YEAR = 'Year must be between 2000 and 2100'
    }
  }

  if (!normalizedValues.TOTAL_LEAVE_DAYS) {
    errors.TOTAL_LEAVE_DAYS = 'Total Leave Days per Year is required'
  } else {
    const totalDays = Number(normalizedValues.TOTAL_LEAVE_DAYS)
    if (!/^\d+(?:\.\d{1,2})?$/.test(normalizedValues.TOTAL_LEAVE_DAYS)) {
      errors.TOTAL_LEAVE_DAYS =
        'Total Leave Days must be a number with no more than 2 decimal places'
    } else if (totalDays < 0.5) {
      errors.TOTAL_LEAVE_DAYS = 'Total Leave Days must be greater than 0'
    } else if (totalDays > 366) {
      errors.TOTAL_LEAVE_DAYS = 'Total Leave Days cannot exceed 366'
    } else if (Math.round(totalDays * 2) !== totalDays * 2) {
      errors.TOTAL_LEAVE_DAYS = 'Total Leave Days must be in steps of 0.5'
    }
  }

  return {
    values: { ...values, ...normalizedValues },
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

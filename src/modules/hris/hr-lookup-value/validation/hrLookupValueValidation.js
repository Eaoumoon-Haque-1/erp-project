/**
 * @file Backend-facing data contract and client validation for HR Lookup Value.
 */
export const LOOKUP_VALUE_TABLE = 'HR_LOOKUP_VALUE'

export const initialHrLookupValueValues = {
  BG_ID: '',
  BU_ID: '',
  TYPE_NAME_ID: '',
  TYPE_CODE: '',
  VALUE: '',
  VALUE_CODE: '',
  NOTE: '',
  SORT_ORDER: '1',
  STATUS: '1',
}

export function validateHrLookupValue(values) {
  const normalizedValues = {
    BG_ID: String(values.BG_ID ?? '').trim(),
    BU_ID: String(values.BU_ID ?? '').trim(),
    TYPE_NAME_ID: String(values.TYPE_NAME_ID ?? '').trim(),
    TYPE_CODE: String(values.TYPE_CODE ?? '').trim(),
    VALUE: String(values.VALUE ?? '').trim(),
    VALUE_CODE: String(values.VALUE_CODE ?? '').trim(),
    NOTE: String(values.NOTE ?? '').trim(),
    SORT_ORDER: String(values.SORT_ORDER ?? '').trim(),
    STATUS: String(values.STATUS) === '0' ? '0' : '1',
  }
  const errors = {}

  if (!normalizedValues.BG_ID) {
    errors.BG_ID = 'Group Name is required.'
  }

  if (!normalizedValues.TYPE_NAME_ID) {
    errors.TYPE_NAME_ID = 'Type is required.'
  }

  if (normalizedValues.TYPE_CODE.length > 50) {
    errors.TYPE_CODE = 'Type Code must not exceed 50 characters.'
  }

  if (!normalizedValues.VALUE) {
    errors.VALUE = 'Value is required.'
  } else if (normalizedValues.VALUE.length < 2) {
    errors.VALUE = 'Value must be at least 2 characters.'
  } else if (normalizedValues.VALUE.length > 150) {
    errors.VALUE = 'Value must not exceed 150 characters.'
  }

  if (normalizedValues.VALUE_CODE.length > 50) {
    errors.VALUE_CODE = 'Value Code must not exceed 50 characters.'
  }

  if (normalizedValues.NOTE.length > 200) {
    errors.NOTE = 'Note must not exceed 200 characters.'
  }

  if (normalizedValues.SORT_ORDER !== '') {
    const num = Number(normalizedValues.SORT_ORDER)
    if (Number.isNaN(num) || num <= 0) {
      errors.SORT_ORDER = 'Sort Order must be greater than 0.'
    }
  } else {
    errors.SORT_ORDER = 'Sort Order must be greater than 0.'
  }

  return {
    values: normalizedValues,
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

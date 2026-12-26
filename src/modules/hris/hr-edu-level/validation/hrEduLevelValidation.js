/**
 * @file Backend-facing data contract and client validation for HR Education Level (hr_edu_level).
 */
export const HR_EDU_LEVEL_TABLE = 'HR_EDU_LEVEL'

export const initialHrEduLevelValues = {
  EDU_LEVEL_NAME: '',
  SHORT_NAME: '',
  SORT_ORDER: '1',
  STATUS: '1',
}

export function validateHrEduLevel(values, existingLevelNames = []) {
  const errors = {}

  const trimmedLevel = (values.EDU_LEVEL_NAME || '').trim()
  if (!trimmedLevel) {
    errors.EDU_LEVEL_NAME = 'Level of Education is required.'
  } else if (trimmedLevel.length < 2) {
    errors.EDU_LEVEL_NAME = 'Level of Education must be at least 2 characters.'
  } else if (trimmedLevel.length > 50) {
    errors.EDU_LEVEL_NAME = 'Level of Education cannot exceed 50 characters.'
  } else if (
    existingLevelNames.some(
      (name) => String(name).trim().toLowerCase() === trimmedLevel.toLowerCase(),
    )
  ) {
    errors.EDU_LEVEL_NAME = 'Level of Education must be unique.'
  }

  const trimmedShort = (values.SHORT_NAME || '').trim()
  if (trimmedShort && trimmedShort.length < 2) {
    errors.SHORT_NAME = 'Short Name must be at least 2 characters.'
  }

  const sortOrderStr = (values.SORT_ORDER || '').trim()
  if (!/^[1-9]\d*$/.test(sortOrderStr)) {
    errors.SORT_ORDER = 'Sort Order must be a positive whole number.'
  }

  if (!values.STATUS && values.STATUS !== '0') {
    errors.STATUS = 'Status is required.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values: {
      ...values,
      EDU_LEVEL_NAME: trimmedLevel,
      SHORT_NAME: trimmedShort,
      SORT_ORDER: sortOrderStr,
    },
  }
}

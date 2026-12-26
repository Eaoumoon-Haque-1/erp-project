/**
 * @file Backend-facing data contract and client validation for HR Education Level Degree Map.
 */
export const HR_EDU_LEVEL_DEGREE_MAP_TABLE = 'HR_EDU_LEVEL_DEGREE_MAP'

export const initialDegreeEntryValues = {
  DEGREE_NAME: '',
  SHORT_NAME: '',
  SORT_ORDER: '1',
  STATUS: '1',
}

function normalizeDegreeEntry(values) {
  return {
    DEGREE_NAME: String(values.DEGREE_NAME ?? '').trim(),
    SHORT_NAME: String(values.SHORT_NAME ?? '').trim(),
    SORT_ORDER: String(values.SORT_ORDER ?? '').trim(),
    STATUS: String(values.STATUS) === '0' ? '0' : '1',
  }
}

export function validateDegreeEntry(values, rows = []) {
  const normalizedValues = normalizeDegreeEntry(values)
  const errors = {}

  if (!normalizedValues.DEGREE_NAME) {
    errors.DEGREE_NAME = 'Degree Name is required.'
  } else if (normalizedValues.DEGREE_NAME.length < 2) {
    errors.DEGREE_NAME = 'Degree Name must be at least 2 characters.'
  } else if (normalizedValues.DEGREE_NAME.length > 50) {
    errors.DEGREE_NAME = 'Degree Name must not exceed 50 characters.'
  } else if (
    rows.some(
      (row) =>
        row.DEGREE_NAME.trim().toLowerCase() ===
        normalizedValues.DEGREE_NAME.toLowerCase(),
    )
  ) {
    errors.DEGREE_NAME = 'This Degree Name has already been added.'
  }

  if (normalizedValues.SHORT_NAME && normalizedValues.SHORT_NAME.length < 2) {
    errors.SHORT_NAME = 'Short Name must be at least 2 characters.'
  }

  if (!/^[1-9]\d*$/.test(normalizedValues.SORT_ORDER)) {
    errors.SORT_ORDER = 'Sort Order must be a positive whole number.'
  }

  return {
    values: normalizedValues,
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

export function validateDegreeSubmission(hrEduLevelId, rows) {
  const errors = {}
  const normalizedLevelId = String(hrEduLevelId ?? '').trim()

  if (!normalizedLevelId) {
    errors.HR_EDU_LEVEL_ID = 'Level of Education is required.'
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    errors.DEGREES = 'Add at least one Degree.'
  }

  return {
    hrEduLevelId: normalizedLevelId,
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

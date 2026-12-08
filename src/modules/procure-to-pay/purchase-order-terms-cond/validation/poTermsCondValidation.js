/**
 * @file Validation schema and initial values for Purchase Order Terms & Conditions.
 */

export const initialPoTermsCondValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  SL_NO: '',
  TERM_CONDITION_CODE: '',
  TERM_CONDITION: '',
  STATUS: '1',
}

export function validatePoTermsCond(values) {
  const errors = {}

  const code = String(values.TERM_CONDITION_CODE || '').trim()
  if (!code) {
    errors.TERM_CONDITION_CODE = 'Terms & Condition Code is required'
  } else if (code.length > 100) {
    errors.TERM_CONDITION_CODE = 'Terms & Condition Code cannot exceed 100 characters'
  }

  const term = String(values.TERM_CONDITION || '').trim()
  if (!term) {
    errors.TERM_CONDITION = 'Terms & Condition is required'
  }

  if (values.SL_NO !== '' && values.SL_NO != null) {
    const num = Number(values.SL_NO)
    if (Number.isNaN(num) || num < 0) {
      errors.SL_NO = 'SL No must be a valid non-negative number'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/** @file Validation rules and initial state for Business Unit forms. */
import { validateOptionalImage } from '../../../../utils/imageDataUrl'

export const BUSINESS_UNIT_TYPE_SINGLE = 'Single Business Unit'
export const BUSINESS_UNIT_TYPE_MULTIPLE = 'Multiple Business Unit'

export const BUSINESS_UNIT_TYPE_OPTIONS = [
  { value: BUSINESS_UNIT_TYPE_SINGLE, label: 'Single Business Unit' },
  { value: BUSINESS_UNIT_TYPE_MULTIPLE, label: 'Multiple Business Unit' },
]

export const BUSINESS_UNIT_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialBusinessUnitValues = {
  BG_ID: '',
  BUSINESS_UNIT_TYPE: BUSINESS_UNIT_TYPE_SINGLE,
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  BU_LOGO: '',
  ADDRESS: '',
  EMAIL: '',
  MOBILE_NO: '',
  WEB_ADDRESS: '',
  REPORT_HEADER: '',
  REPORT_FOOTER: '',
  STATUS: '1',
  IS_ACTIVE: true,
}

export function validateBusinessUnit(
  values,
  existingUnitNames = [],
  existingEmails = [],
) {
  const errors = {}
  const unitType = String(values.BUSINESS_UNIT_TYPE || BUSINESS_UNIT_TYPE_SINGLE).trim()
  const groupName = String(values.GROUP_NAME ?? '').trim()
  const unitName = String(values.BUSINESS_UNIT ?? '').trim()
  const address = String(values.ADDRESS ?? '').trim()
  const email = String(values.EMAIL ?? '').trim()
  const mobile = String(values.MOBILE_NO ?? '').trim()
  const webAddress = String(values.WEB_ADDRESS ?? '').trim()

  if (unitType === BUSINESS_UNIT_TYPE_MULTIPLE) {
    if (!groupName) {
      errors.GROUP_NAME = 'Group Name is required'
    } else if (groupName.length > 200) {
      errors.GROUP_NAME = 'Group Name cannot exceed 200 characters'
    }
  }

  if (!unitName) {
    errors.BUSINESS_UNIT = 'Unit Name is required'
  } else if (unitName.length > 200) {
    errors.BUSINESS_UNIT = 'Unit Name cannot exceed 200 characters'
  } else if (
    existingUnitNames.some(
      (name) => String(name ?? '').trim().toLowerCase() === unitName.toLowerCase(),
    )
  ) {
    errors.BUSINESS_UNIT = 'Business Unit with this name already exists'
  }

  if (!email) {
    errors.EMAIL = 'Email is required'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.EMAIL = 'Please enter a valid email address'
  } else if (
    existingEmails.some(
      (existing) => String(existing ?? '').trim().toLowerCase() === email.toLowerCase(),
    )
  ) {
    errors.EMAIL = 'Business Unit with this email already exists'
  }

  if (!mobile) {
    errors.MOBILE_NO = 'Mobile No is required'
  } else if (!/^[0-9+\-\s()]{6,20}$/.test(mobile)) {
    errors.MOBILE_NO = 'Please enter a valid mobile number'
  }

  if (!address) {
    errors.ADDRESS = 'Address is required'
  }

  if (webAddress && !/^https?:\/\/.+/i.test(webAddress)) {
    errors.WEB_ADDRESS = 'Please enter a valid URL starting with http:// or https://'
  }

  const logoError = validateOptionalImage(values.BU_LOGO, 'Business Unit Logo')
  if (logoError) {
    errors.BU_LOGO = logoError
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

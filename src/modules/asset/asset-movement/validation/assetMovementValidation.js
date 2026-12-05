/** @file Validation schema and initial values for Asset Movement. */

export const ASSET_MOVEMENT_TABLE = 'asset_movement'

export const initialAssetMovementValues = {
  ID: '',
  BG_ID: '',
  BU_ID: '',

  ASSET_BOOK_ID: '',
  MOVEMENT_TYPE: '',

  P_ALLOCATION_TYPE: '',
  P_ALLOCATION_REF_ID: '',
  P_USAGE_STATUS: '',
  P_ASSET_CONDITION: '',
  P_ASSET_STATUS: '',
  P_ALLOCATION_DATE: '',

  M_ALLOCATION_TYPE: 'Employee Based',
  M_ALLOCATION_REF_ID: '',
  M_USAGE_STATUS: 'In Use',
  M_ASSET_CONDITION: 'New',
  M_ASSET_STATUS: 'In Stock',
  M_ALLOCATION_DATE: new Date().toISOString().split('T')[0],

  REMARKS: '',
  ASSET_MOVEMENT_APV_STATUS: 'Draft',
  STATUS: '1',
}

export function validateAssetMovement(values) {
  const errors = {}

  if (!String(values.ASSET_BOOK_ID || '').trim()) {
    errors.ASSET_BOOK_ID = 'Asset Name is required.'
  }

  if (!String(values.MOVEMENT_TYPE || '').trim()) {
    errors.MOVEMENT_TYPE = 'Movement Type is required.'
  }

  if (!String(values.M_ALLOCATION_TYPE || '').trim()) {
    errors.M_ALLOCATION_TYPE = 'Allocation Type is required.'
  }

  if (!String(values.M_ALLOCATION_DATE || '').trim()) {
    errors.M_ALLOCATION_DATE = 'Date is required.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values: {
      ...values,
      REMARKS: String(values.REMARKS || '').trim(),
    },
  }
}

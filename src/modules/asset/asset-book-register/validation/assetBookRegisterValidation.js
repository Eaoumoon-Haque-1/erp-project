/** @file Validation schema and initial values for Asset Book Register. */
import { normalizeWarGuarApplicable } from '../../../procure-to-pay/purchase-order/data/purchaseOrderApiMapper'

export const ASSET_BOOK_REGISTER_TABLE = 'asset_book_register'

export const initialAssetBookRegisterValues = {
  ID: '',
  BG_ID: '',
  BU_ID: '',

  ASSET_NO: '',
  ASSET_ITEM_ID: '',
  IS_SET_ITEM: 0,
  ASSET_MAJOR_CATEGORY_ID: '',
  ASSET_MAJOR_CATEGORY_NAME: '',
  ASSET_OWNER_ID: '',
  ASSET_OWNER_NAME: '',

  ALLOCATION_TYPE: '',
  ALLOCATION_REF_ID: '',
  USAGE_STATUS: '',
  ASSET_CONDITION: '',
  ASSET_STATUS: '',
  ALLOCATION_DATE: '',

  PURCHASE_MRR_ID: '',
  SAVED_PURCHASE_MRR_ID: '',
  MR_NO: '',
  PURCHASE_ORDER_ID: '',
  PURCHASE_ORDER_NO: '',
  SUPPLIER_ID: '',
  RECEIVED_DATE: '',

  // Warrant Information
  WAR_COVERAGE: 'No',
  WAR_PROVIDER_TYPE: '',
  WAR_PROVIDER_SUPPLIER_ID: '',
  WAR_REF_NO: '',
  WAR_TERMS: '',
  WAR_STATUS: 'Active',

  // Guarantee Information
  GUAR_COVERAGE: 'No',
  GUAR_PROVIDER_TYPE: '',
  GUAR_PROVIDER_SUPPLIER_ID: '',
  GUAR_REF_NO: '',
  GUAR_TERMS: '',
  GUAR_STATUS: 'Active',

  // Asset Accounting
  ASSET_VALUE: '',
  SALVAGE_VALUE: '0',
  DEPRICIATION_VALUE: '',
  DEPRICIATION_METHOD_ID: '',
  DEPRICIATION_METHOD_NAME: '',
  DEPRICIATION_RATE: '',
  DEPRICIATION_FREQUENCY: 'Monthly',
  USEFUL_LIFE: '',
  DEPRICIATION_START_DATE: '',
  DEPRICIATION_END_DATE: '',
  DEPRICIATION_STATUS: 'Not Started',
  ACCUMULATED_DEPRICIATION: '0.00',
  ASSET_BOOK_VALUE: '',
  ASSET_APPROVAL_STATUS: 'Draft',

  ITEM_SPECIFICATIONS: [],
  ALLOCATION_HISTORY: [],
  REMARKS_HISTORY: [],

  STATUS: '1',
}

export function validateAssetBookRegister(values, existingRecords = [], selfId = null) {
  const errors = {}

  if (!String(values.ASSET_ITEM_ID || '').trim()) {
    errors.ASSET_ITEM_ID = 'Asset Item is required.'
  }

  const assetNo = String(values.ASSET_NO || '').trim()
  if (!assetNo) {
    errors.ASSET_NO = 'Asset No is required.'
  } else if (existingRecords.length > 0) {
    const isDuplicate = existingRecords.some(
      (r) =>
        String(r.ID) !== String(selfId) &&
        String(r.ASSET_NO || '').trim().toLowerCase() === assetNo.toLowerCase(),
    )
    if (isDuplicate) {
      errors.ASSET_NO = 'Asset No already exists in this Business Unit.'
    }
  }

  const normalizedSpecs = Array.isArray(values.ITEM_SPECIFICATIONS)
    ? values.ITEM_SPECIFICATIONS.map((row) => {
        const warGuarType = normalizeWarGuarApplicable(row.IS_WAR_GUAR_APPLICABLE)
        const isApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
        return {
          ...row,
          SPEC_VALUE: String(row.SPEC_VALUE ?? '').trim(),
          IS_WAR_GUAR_APPLICABLE: warGuarType,
          WAR_GUAR_DETAILS: isApplicable ? String(row.WAR_GUAR_DETAILS ?? '').trim() : '',
          WAR_GUAR_NO_OF_DAYS:
            isApplicable && row.WAR_GUAR_NO_OF_DAYS !== '' && row.WAR_GUAR_NO_OF_DAYS != null
              ? String(row.WAR_GUAR_NO_OF_DAYS).trim()
              : '',
          IS_REQUIRED: String(row.IS_REQUIRED ?? '1') === '1' ? '1' : '0',
        }
      })
    : []

  normalizedSpecs.forEach((row, index) => {
    if (row.IS_REQUIRED === '1' && !row.SPEC_VALUE) {
      errors[`ITEM_SPEC_${index}`] = `${row.SPEC_NAME || 'Specifications Value'} is required.`
    }
    if (row.IS_WAR_GUAR_APPLICABLE === 'Warranty' || row.IS_WAR_GUAR_APPLICABLE === 'Guarantee') {
      const rawDays = String(row.WAR_GUAR_NO_OF_DAYS ?? '').trim()
      if (rawDays !== '') {
        const parsed = Number(rawDays)
        if (!Number.isInteger(parsed) || parsed < 0) {
          errors[`ITEM_SPEC_DAYS_${index}`] = 'No. of Days must be a non-negative integer.'
        }
      }
    }
  })

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values: {
      ...values,
      ASSET_NO: assetNo,
      ITEM_SPECIFICATIONS: normalizedSpecs,
    },
  }
}

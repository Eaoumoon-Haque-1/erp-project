/**
 * @file Validation schema and constants for Item Master (ITEM_MASTER).
 */

export function createDefaultSpecificationRow(index = 0) {
  return {
    _key: `spec-default-${Date.now()}-${index}`,
    ID: '',
    ITEM_SPEC_ID: '',
    ITEM_SPEC_NAME: '',
    SPEC_NAME: '',
    SPEC_VALUE: '',
    IS_REQUIRED: '0',
    STATUS: '1',
    SORT_ORDER: index + 1,
  }
}

export const initialItemMasterValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  ITEM_NAME: '',
  UOM_ID: '',
  IS_ASSET_ITEM: '0',
  IS_SALES_ITEM: '0',
  SALES_RATE_TYPE: 'Item wise',
  IS_IMPORT_ITEM: '0',
  IS_SET_ITEM: '0',

  DEPRICIATION_METHOD_ID: '',
  USEFUL_LIFE: '',
  DEPRECIATION_RATE: '',
  DEPRECIATION_FREQUENCY: '',
  ASSET_NATURE: '',
  ASSET_OWNER_ID: '',
  ASSET_OWNER_NAME: '',

  HS_CODE: '',
  VAT_RATE_PER: '',
  CUSTOM_DUTY_RATE_PER: '',
  SUPPLEMENTARY_DUTY_PER: '',
  REGULATORY_DUTY_PER: '',
  ADVANCE_TAX_PER: '',
  ADVANCE_INCOME_TAX_PER: '',

  OPENING_DATE: '',
  ITEM_CODE: '',
  OPENING_QTY: '',
  OPENING_STOCK_VALUE: '',
  MIN_STOCK_LEVEL: '',
  MAX_STOCK_LEVEL: '',
  REORDER_LEVEL: '',
  IS_BARCH_TRACKING: '0',

  ITEM_CATEGORY_ID: '',
  ITEM_STORE_ID: '',
  ITEM_STORE_NAME: '',
  ITEM_WAREHOUSE_ID: '',
  ITEM_WAREHOUSE_NAME: '',

  ITEM_SPECIFICATIONS: [createDefaultSpecificationRow(0)],
  ITEM_SETS: [],

  STATUS: '1',
}

/**
 * Validates item master form fields.
 * @param {object} values Form values
 * @param {object} [options={}] Validation options
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateItemMaster(values) {
  const errors = {}

  if (!values.ITEM_NAME || !String(values.ITEM_NAME).trim()) {
    errors.ITEM_NAME = 'Item Name is required'
  } else if (String(values.ITEM_NAME).trim().length > 255) {
    errors.ITEM_NAME = 'Item Name cannot exceed 255 characters'
  }

  // Duplicate item validation in Item Set
  const isSet = String(values.IS_SET_ITEM) === '1' || String(values.IS_SET_ITEM).toLowerCase() === 'yes'
  if (isSet && Array.isArray(values.ITEM_SETS)) {
    const seenItemIds = new Set()
    values.ITEM_SETS.forEach((row, idx) => {
      const itemId = String(row.ITEM_ID || '').trim()
      if (itemId) {
        if (values.ID && itemId === String(values.ID).trim()) {
          errors[`SET_ITEM_${idx}`] = 'An item cannot be added as a component of itself'
        } else if (seenItemIds.has(itemId)) {
          errors[`SET_ITEM_${idx}`] = 'Duplicate item is not allowed in Item Set'
        } else {
          seenItemIds.add(itemId)
        }
      }
    })
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

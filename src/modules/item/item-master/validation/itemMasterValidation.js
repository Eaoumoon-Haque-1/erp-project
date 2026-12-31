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
    IS_WAR_GUAR_APPLICABLE: 'None',
    WAR_GUAR_DETAILS: '',
    WAR_GUAR_NO_OF_DAYS: '',
    STATUS: '1',
    SORT_ORDER: index + 1,
  }
}

export function createDefaultAttributeRateRow(index = 0) {
  return {
    _key: `attr-rate-default-${Date.now()}-${index}`,
    ID: '',
    ATTRIBUTE_ID: '',
    ATTRIBUTE_NAME: '',
    PRICE: '',
    OPENING_STOCK: '',
    OPENING_DATE: '',
    STATUS: '1',
  }
}

export function createDefaultSalesRateRow(index = 0) {
  return {
    _key: `sales-rate-default-${Date.now()}-${index}`,
    ID: '',
    FROM_DATE: '',
    TO_DATE: '',
    RATE: '',
    STATUS: '1',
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
  ASSET_NO_PRE_FIX: '',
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
  ITEM_BRAND_ID: '',
  ITEM_BRAND_NAME: '',
  ITEM_STORE_ID: '',
  ITEM_STORE_NAME: '',
  ITEM_WAREHOUSE_ID: '',
  ITEM_WAREHOUSE_NAME: '',

  ITEM_SPECIFICATIONS: [createDefaultSpecificationRow(0)],
  ITEM_SETS: [],
  ITEM_ATTRIBUTE_RATES: [createDefaultAttributeRateRow(0)],
  ITEM_SALES_RATES: [createDefaultSalesRateRow(0)],

  STATUS: '1',
}

/**
 * Checks whether an item name already exists within the same Business Group and Business Unit.
 * @param {object} params
 * @param {string} params.itemName
 * @param {Array} params.existingItems
 * @param {string|number} [params.bgId]
 * @param {string|number} [params.buId]
 * @param {string|number} [params.excludeId]
 * @returns {string} Error message if duplicate, otherwise empty string
 */
export function checkDuplicateItemName({
  itemName,
  existingItems = [],
  bgId,
  buId,
  excludeId,
}) {
  const trimmed = String(itemName ?? '').trim()
  if (!trimmed) return ''
  const targetName = trimmed.toLowerCase()
  const dup = (Array.isArray(existingItems) ? existingItems : []).find((item) => {
    if (excludeId != null && String(item?.id) === String(excludeId)) return false
    const matchesBg = !bgId || String(item?.bgId ?? '') === String(bgId)
    const matchesBu = !buId || String(item?.buId ?? '') === String(buId)
    if (!matchesBg || !matchesBu) return false
    const existingName = String(item?.itemName ?? item?.name ?? '')
      .trim()
      .toLowerCase()
    return existingName === targetName
  })
  return dup
    ? `Item Name '${trimmed}' already exists for this Business Group and Business Unit`
    : ''
}

/**
 * Validates item master form fields.
 * @param {object} values Form values
 * @param {object} [options={}] Validation options
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateItemMaster(values, options = {}) {
  const errors = {}

  if (!values.ITEM_NAME || !String(values.ITEM_NAME).trim()) {
    errors.ITEM_NAME = 'Item Name is required'
  } else if (String(values.ITEM_NAME).trim().length > 255) {
    errors.ITEM_NAME = 'Item Name cannot exceed 255 characters'
  } else if (Array.isArray(options.existingItems) && options.existingItems.length > 0) {
    const dupError = checkDuplicateItemName({
      itemName: values.ITEM_NAME,
      existingItems: options.existingItems,
      bgId: options.bgId ?? values.BG_ID,
      buId: options.buId ?? values.BU_ID,
      excludeId: options.excludeId ?? values.ID,
    })
    if (dupError) {
      errors.ITEM_NAME = dupError
    }
  }

  if (!values.UOM_ID || !String(values.UOM_ID).trim()) {
    errors.UOM_ID = 'Item Unit is required'
  }

  if (!values.ITEM_STORE_ID || !String(values.ITEM_STORE_ID).trim()) {
    errors.ITEM_STORE_ID = 'Item Store is required'
  }

  const isAsset = String(values.IS_ASSET_ITEM) === '1' || String(values.IS_ASSET_ITEM).toLowerCase() === 'yes'
  if (isAsset && (!values.ASSET_OWNER_ID || !String(values.ASSET_OWNER_ID).trim())) {
    errors.ASSET_OWNER_ID = 'Asset Owner is required'
  }
  if (isAsset) {
    const rawPrefix = values.ASSET_NO_PRE_FIX != null ? String(values.ASSET_NO_PRE_FIX) : ''
    if (!rawPrefix) {
      errors.ASSET_NO_PRE_FIX = 'Asset No (Prefix) is required'
    } else if (rawPrefix.length > 50) {
      errors.ASSET_NO_PRE_FIX = 'Asset No (Prefix) cannot exceed 50 characters'
    } else if (!/^[A-Z0-9]+$/.test(rawPrefix)) {
      errors.ASSET_NO_PRE_FIX =
        'Asset No (Prefix) must contain only capital letters and numbers (no spaces or special characters)'
    }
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

  // Duplicate attribute validation in Item Attributes (no field is mandatory)
  const isSales = String(values.IS_SALES_ITEM) === '1' || String(values.IS_SALES_ITEM).toLowerCase() === 'yes'
  const isAttrWise = String(values.SALES_RATE_TYPE || '').trim().toLowerCase() === 'attribute wise'
  if (isSales && isAttrWise && Array.isArray(values.ITEM_ATTRIBUTE_RATES)) {
    const seenAttrIds = new Set()
    values.ITEM_ATTRIBUTE_RATES.forEach((row, idx) => {
      const attrId = String(row.ATTRIBUTE_ID || '').trim()
      if (attrId) {
        if (seenAttrIds.has(attrId)) {
          errors[`ATTR_RATE_${idx}`] = 'Duplicate attribute is not allowed'
        } else {
          seenAttrIds.add(attrId)
        }
      }
    })
  }

  // Date range validation in Item Rate (From Date cannot be greater than To Date)
  if (isSales && !isAttrWise && Array.isArray(values.ITEM_SALES_RATES)) {
    values.ITEM_SALES_RATES.forEach((row, idx) => {
      const fromDate = String(row.FROM_DATE || '').trim()
      const toDate = String(row.TO_DATE || '').trim()
      if (fromDate && toDate && fromDate > toDate) {
        errors[`SALES_RATE_DATE_${idx}`] = 'From Date cannot be greater than To Date'
      }
    })
  }

  // Validate Warranty / Guarantee No. of Days on Item Specifications when applicable
  if (!isSet && isAsset && Array.isArray(values.ITEM_SPECIFICATIONS)) {
    values.ITEM_SPECIFICATIONS.forEach((row, idx) => {
      const warGuarType = String(row?.IS_WAR_GUAR_APPLICABLE || 'None').trim()
      if (warGuarType !== 'Warranty' && warGuarType !== 'Guarantee') return
      const rawDays = String(row?.WAR_GUAR_NO_OF_DAYS ?? '').trim()
      if (rawDays !== '') {
        const parsed = Number(rawDays)
        if (!Number.isInteger(parsed) || parsed < 0) {
          errors[`SPEC_DAYS_${idx}`] = 'No. of Days must be a non-negative integer'
        }
      }
    })
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

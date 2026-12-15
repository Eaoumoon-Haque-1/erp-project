/**
 * @file Validation schema and initial values for Purchase CS (purchase_cs).
 */

export const initialPurchaseCsValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',

  CS_DATE: new Date().toISOString().split('T')[0],
  CS_NO: '',
  ITEM_STORE_ID: '',
  ITEM_STORE_NAME: '',
  REFERENCE_TYPE: 'Purchase Requisition',
  PURCHASE_REQ_ID: '',
  PURCHASE_REQ_NO: '',

  CURRENCY: 'BDT',
  TTL_AMOUNT_BEFORE_DISCOUNT: '',
  NET_AMOUNT: '',

  REMARKS: '',
  CS_APPROVAL_STATUS: 'Draft',
  ITEMS: [],
  SUPPLIER_QUOTATIONS: [],
  STATUS: '1',
}

export function validatePurchaseCs(values) {
  const errors = {}

  if (!values.CS_DATE || !String(values.CS_DATE).trim()) {
    errors.CS_DATE = 'CS Date is required'
  }

  if (!values.CS_NO || !String(values.CS_NO).trim()) {
    errors.CS_NO = 'CS No is required'
  } else if (String(values.CS_NO).trim().length > 50) {
    errors.CS_NO = 'CS No cannot exceed 50 characters'
  }

  if (!values.ITEM_STORE_ID || !String(values.ITEM_STORE_ID).trim()) {
    errors.ITEM_STORE_ID = 'Item Store is required'
  }

  if (!values.REFERENCE_TYPE || !String(values.REFERENCE_TYPE).trim()) {
    errors.REFERENCE_TYPE = 'Reference Type is required'
  } else if (
    String(values.REFERENCE_TYPE).trim() === 'Purchase Requisition' &&
    (!values.PURCHASE_REQ_ID || !String(values.PURCHASE_REQ_ID).trim())
  ) {
    errors.PURCHASE_REQ_ID = 'Requisition No is required'
  }

  if (values.REMARKS && String(values.REMARKS).trim().length > 1000) {
    errors.REMARKS = 'Remarks cannot exceed 1000 characters'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * @file Validation schema and initial values for Purchase Order (purchase_order).
 */

export const initialPurchaseOrderValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',

  PO_DATE: new Date().toISOString().split('T')[0],
  PO_NO: '',
  ITEM_STORE_ID: '',
  ITEM_STORE_NAME: '',
  REFERENCE_TYPE: 'Purchase Requisition',
  PURCHASE_REQ_ID: '',
  PURCHASE_REQ_NO: '',
  SUPPLIER_ID: '',
  SUPPLIER_NAME: '',
  SUPPLIER_ADDRESS: '',
  SUBJECT: 'Purchase Order',

  DELIVERY_DATE: '',
  PURCHASE_TYPE: 'Local',
  MODE_OF_PAYMENT: '',
  CURRENCY: 'BDT',
  RATE: '1',
  TTL_AMOUNT_BEFORE_DISCOUNT: '',
  DISCOUNT_PER: '',
  DISCOUNT_AMOUNT: '',
  VAT_PER: '',
  VAT_AMOUNT: '',
  DELIVERY_CHARGE: '',
  OTHERS_AMOUNT: '',
  NET_AMOUNT: '',

  REMARKS: '',
  PO_APPROVAL_STATUS: 'Draft',
  ITEMS: [],
  TERMS_CONDITIONS: [],
  STATUS: '1',
}

export function validatePurchaseOrder(values, { skipAmounts = false } = {}) {
  const errors = {}
  const todayStr = new Date().toISOString().split('T')[0]

  if (!values.PO_DATE || !String(values.PO_DATE).trim()) {
    errors.PO_DATE = 'PO Date is required'
  }

  if (!values.PO_NO || !String(values.PO_NO).trim()) {
    errors.PO_NO = 'PO No is required'
  } else if (String(values.PO_NO).trim().length > 50) {
    errors.PO_NO = 'PO No cannot exceed 50 characters'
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

  if (!skipAmounts) {
    if (
      values.TTL_AMOUNT_BEFORE_DISCOUNT === '' ||
      values.TTL_AMOUNT_BEFORE_DISCOUNT == null
    ) {
      errors.TTL_AMOUNT_BEFORE_DISCOUNT = 'Total Amount(Before Discount) is required (add at least one item)'
    }
    if (values.NET_AMOUNT === '' || values.NET_AMOUNT == null) {
      errors.NET_AMOUNT = 'Net Amount is required (add at least one item)'
    }
  }

  if (values.DELIVERY_DATE && String(values.DELIVERY_DATE).trim()) {
    const delDate = String(values.DELIVERY_DATE).trim()
    const poDate = String(values.PO_DATE || '').trim()
    if (poDate && delDate < poDate) {
      errors.DELIVERY_DATE = 'Delivery Date cannot be earlier than PO Date'
    } else if (delDate < todayStr) {
      errors.DELIVERY_DATE = 'Delivery Date cannot be earlier than current date'
    }
  }

  if (values.SUPPLIER_ADDRESS && String(values.SUPPLIER_ADDRESS).trim().length > 500) {
    errors.SUPPLIER_ADDRESS = 'Supplier Address cannot exceed 500 characters'
  }

  if (values.SUBJECT && String(values.SUBJECT).trim().length > 500) {
    errors.SUBJECT = 'Subject cannot exceed 500 characters'
  }

  if (values.REMARKS && String(values.REMARKS).trim().length > 1000) {
    errors.REMARKS = 'Remarks cannot exceed 1000 characters'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

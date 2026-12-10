/**
 * @file Validation schema and initial values for Purchase Requisition (purchase_req).
 */

export const initialPurchaseReqValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  PR_DATE: new Date().toISOString().split('T')[0],
  REQUIRED_DATE: '',
  PR_NO: '',
  PR_BY: '',
  PR_BY_NAME: '',
  ITEM_STORE_ID: '',
  ITEM_STORE_NAME: '',
  REMARKS: '',
  PR_APPROVAL_STATUS: 'Draft',
  ITEMS: [],
  STATUS: '1',
}

export function validatePurchaseReq(values) {
  const errors = {}
  const now = new Date()
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  if (!values.PR_DATE || !String(values.PR_DATE).trim()) {
    errors.PR_DATE = 'Requisition Date is required'
  }

  if (values.REQUIRED_DATE && String(values.REQUIRED_DATE).trim()) {
    const reqDate = String(values.REQUIRED_DATE).trim()
    const prDate = String(values.PR_DATE || '').trim()
    if (prDate && reqDate < prDate) {
      errors.REQUIRED_DATE = 'Required Date cannot be earlier than Requisition Date'
    } else if (reqDate < todayStr) {
      errors.REQUIRED_DATE = 'Required Date cannot be earlier than current date'
    }
  }

  if (!values.PR_NO || !String(values.PR_NO).trim()) {
    errors.PR_NO = 'Requisition No is required'
  } else if (String(values.PR_NO).trim().length > 50) {
    errors.PR_NO = 'Requisition No cannot exceed 50 characters'
  }

  if (!values.PR_BY || !String(values.PR_BY).trim()) {
    errors.PR_BY = 'Requisition By is required'
  }

  if (!values.ITEM_STORE_ID || !String(values.ITEM_STORE_ID).trim()) {
    errors.ITEM_STORE_ID = 'Item Store is required'
  }

  if (values.REMARKS && String(values.REMARKS).trim().length > 1000) {
    errors.REMARKS = 'Remarks cannot exceed 1000 characters'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

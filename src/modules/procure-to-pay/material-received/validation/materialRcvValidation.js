/**
 * @file Validation schema and initial values for Material Received (purchase_material_rcv).
 */

export const initialMaterialRcvValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',

  MR_DATE: new Date().toISOString().split('T')[0],
  MR_NO: '',
  MR_BY: '',
  MR_BY_NAME: '',
  REFERENCE_TYPE: 'Purchase Order',
  PURCHASE_ORDER_ID: '',
  PO_NO: '',
  ITEM_STORE_ID: '',
  ITEM_STORE_NAME: '',
  RACK: '',
  BIN: '',
  SUPPLIER_ID: '',
  SUPPLIER_NAME: '',
  SUPPLIER_ADDRESS: '',

  CHALLAN_NO: '',
  CHALLAN_DATE: '',
  GATE_PASS_NO: '',
  GATE_PASS_DATE: '',

  REMARKS: '',
  ITEMS: [],
  STATUS: '1',
}

export function validateMaterialRcv(values) {
  const errors = {}

  if (!values.MR_DATE || !String(values.MR_DATE).trim()) {
    errors.MR_DATE = 'Material Received Date is required'
  }

  if (!values.MR_NO || !String(values.MR_NO).trim()) {
    errors.MR_NO = 'Material Received No is required'
  } else if (String(values.MR_NO).trim().length > 50) {
    errors.MR_NO = 'Material Received No cannot exceed 50 characters'
  }

  if (!values.MR_BY || !String(values.MR_BY).trim()) {
    errors.MR_BY = 'Received By is required'
  }

  if (!values.REFERENCE_TYPE || !String(values.REFERENCE_TYPE).trim()) {
    errors.REFERENCE_TYPE = 'Reference Type is required'
  } else if (
    String(values.REFERENCE_TYPE).trim() === 'Purchase Order' &&
    (!values.PURCHASE_ORDER_ID || !String(values.PURCHASE_ORDER_ID).trim())
  ) {
    errors.PURCHASE_ORDER_ID = 'Purchase Order No is required'
  }

  if (!values.ITEM_STORE_ID || !String(values.ITEM_STORE_ID).trim()) {
    errors.ITEM_STORE_ID = 'Item Store is required'
  }

  if (values.RACK && String(values.RACK).trim().length > 100) {
    errors.RACK = 'Rack cannot exceed 100 characters'
  }

  if (values.BIN && String(values.BIN).trim().length > 100) {
    errors.BIN = 'BIN cannot exceed 100 characters'
  }

  if (values.CHALLAN_NO && String(values.CHALLAN_NO).trim().length > 100) {
    errors.CHALLAN_NO = 'Challan No cannot exceed 100 characters'
  }

  if (values.GATE_PASS_NO && String(values.GATE_PASS_NO).trim().length > 100) {
    errors.GATE_PASS_NO = 'Gate Pass No. cannot exceed 100 characters'
  }

  if (values.SUPPLIER_ADDRESS && String(values.SUPPLIER_ADDRESS).trim().length > 500) {
    errors.SUPPLIER_ADDRESS = 'Supplier Address cannot exceed 500 characters'
  }

  if (values.REMARKS && String(values.REMARKS).trim().length > 1000) {
    errors.REMARKS = 'Remarks cannot exceed 1000 characters'
  }

  if (String(values.REFERENCE_TYPE || '').trim() === 'Purchase Order') {
    if (!Array.isArray(values.ITEMS) || values.ITEMS.length === 0) {
      errors.ITEMS = 'Minimum one item must exist in Material Received Details'
    }
  }

  if (Array.isArray(values.ITEMS)) {
    values.ITEMS.forEach((it, idx) => {
      const q = Number(it.QTY)
      if (it.QTY === '' || it.QTY == null || Number.isNaN(q) || q <= 0) {
        errors[`ITEM_QTY_${idx}`] = 'Qty cannot be null or 0'
      } else if (
        it.AVAILABLE_QTY !== '' &&
        it.AVAILABLE_QTY != null &&
        q > Number(it.AVAILABLE_QTY)
      ) {
        errors[`ITEM_QTY_${idx}`] = `Qty cannot exceed remaining PO qty (${it.AVAILABLE_QTY})`
      }

      const p = Number(it.PRICE)
      if (it.PRICE === '' || it.PRICE == null || Number.isNaN(p) || p <= 0) {
        errors[`ITEM_PRICE_${idx}`] = 'Price cannot be null or 0'
      }

      const tp = Number(it.TOTAL_PRICE)
      if (it.TOTAL_PRICE === '' || it.TOTAL_PRICE == null || Number.isNaN(tp) || tp <= 0) {
        errors[`ITEM_TOTAL_${idx}`] = 'Total Price cannot be null or 0'
      }
    })
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

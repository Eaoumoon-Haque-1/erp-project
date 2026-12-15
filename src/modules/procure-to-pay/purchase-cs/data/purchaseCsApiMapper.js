/**
 * @file API mapper for Purchase CS (purchase_cs).
 */
import { normalizeWarGuarApplicable } from '../../purchase-order/data/purchaseOrderApiMapper'

function toNumericOrNull(val) {
  if (val === '' || val === null || val === undefined) return null
  const num = Number(val)
  return Number.isNaN(num) ? null : num
}

function toStringNum(val) {
  if (val === null || val === undefined || val === '') return ''
  return String(val)
}

function toDateString(val) {
  if (!val) return ''
  if (Array.isArray(val) && val.length >= 3) {
    const y = String(val[0]).padStart(4, '0')
    const m = String(val[1]).padStart(2, '0')
    const d = String(val[2]).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const str = String(val).trim()
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : str
}

export function mapPurchaseCsFromApi(record, userMap = new Map(), empMap = new Map()) {
  if (!record) return {}

  const createdUserId = record.createdUserId != null ? String(record.createdUserId) : ''
  const updatedUserId = record.updatedUserId != null ? String(record.updatedUserId) : ''
  const createdEmpId = record.createdEmpId != null ? String(record.createdEmpId) : ''
  const updatedEmpId = record.updatedEmpId != null ? String(record.updatedEmpId) : ''

  return {
    ID: record.id != null ? String(record.id) : '',
    BG_ID: record.bgId != null ? String(record.bgId) : '',
    GROUP_NAME: record.groupName || '',
    BU_ID: record.buId != null ? String(record.buId) : '',
    BUSINESS_UNIT: record.businessUnitName || '',

    CS_DATE: toDateString(record.csDate),
    CS_NO: record.csNo || '',
    ITEM_STORE_ID: record.itemStoreId != null ? String(record.itemStoreId) : '',
    ITEM_STORE_NAME: record.itemStoreName || '',
    REFERENCE_TYPE: record.referenceType || '',
    PURCHASE_REQ_ID: record.purchaseReqId != null ? String(record.purchaseReqId) : '',
    PURCHASE_REQ_NO: record.purchaseReqNo || '',

    PURCHASE_TYPE: record.purchaseType || '',
    MODE_OF_PAYMENT: record.modeOfPayment || '',
    CURRENCY: record.currency || 'BDT',
    RATE: toStringNum(record.rate),
    TTL_AMOUNT_BEFORE_DISCOUNT: toStringNum(record.ttlAmountBeforeDiscount),
    DISCOUNT_PER: toStringNum(record.discountPer),
    DISCOUNT_AMOUNT: toStringNum(record.discountAmount),
    VAT_PER: toStringNum(record.vatPer),
    VAT_AMOUNT: toStringNum(record.vatAmount),
    DELIVERY_CHARGE: toStringNum(record.deliveryCharge),
    OTHERS_AMOUNT: toStringNum(record.othersAmount),
    NET_AMOUNT: toStringNum(record.netAmount),

    REMARKS: record.remarks || '',
    CS_APPROVAL_STATUS: record.csApprovalStatus || 'Draft',
    STATUS: record.status != null ? String(record.status) : '1',

    ITEMS: Array.isArray(record.items)
      ? record.items.map((it, idx) => ({
          _key: `cs-item-${it.id ?? idx}`,
          ID: it.id != null ? String(it.id) : '',
          PURCHASE_REQ_ID: it.purchaseReqId != null ? String(it.purchaseReqId) : '',
          PURCHASE_REQ_DTLS_ID: it.purchaseReqDtlsId != null ? String(it.purchaseReqDtlsId) : '',
          PURCHASE_REQ_NO: it.purchaseReqNo || '',
          ITEM_ID: it.itemId != null ? String(it.itemId) : '',
          ITEM_NAME: it.itemName || '',
          ITEM_SPECIFICATION: it.itemSpecification || '',
          ITEM_UOM_ID: it.itemUomId != null ? String(it.itemUomId) : '',
          ITEM_UOM_NAME: it.itemUomName || '',
          QTY: toStringNum(it.qty),
          PRICE: toStringNum(it.price),
          TOTAL_PRICE: toStringNum(it.totalPrice),
          STATUS: it.status != null ? String(it.status) : '1',
          SPEC_DTLS: Array.isArray(it.specDtls)
            ? it.specDtls.map((sp, sIdx) => ({
                ID: sp.id != null ? String(sp.id) : '',
                SL_NO: sp.slNo ?? sIdx + 1,
                ITEM_ID: sp.itemId != null ? String(sp.itemId) : '',
                ITEM_NAME: sp.itemName || '',
                ITEM_SPEC_ID: sp.itemSpecId != null ? String(sp.itemSpecId) : '',
                ITEM_SPEC_NAME: sp.itemSpecName || '',
                ITEM_SPEC_VALUE: sp.itemSpecValue || '',
                IS_WAR_GUAR_APPLICABLE: normalizeWarGuarApplicable(sp.isWarGuarApplicable),
                WAR_GUAR_DETAILS: sp.warGuarDetails || '',
                WAR_GUAR_NO_OF_DAYS: sp.warGuarNoOfDays != null ? String(sp.warGuarNoOfDays) : '',
                STATUS: sp.status != null ? String(sp.status) : '1',
              }))
            : [],
        }))
      : [],

    SUPPLIER_QUOTATIONS: Array.isArray(record.supplierQuotations)
      ? record.supplierQuotations.map((sq, idx) => ({
          _key: `cs-sq-${sq.id ?? idx}`,
          ID: sq.id != null ? String(sq.id) : '',
          PURCHASE_CS_ID: sq.purchaseCsId != null ? String(sq.purchaseCsId) : '',
          PURCHASE_CS_ITEM_DTLS_ID:
            sq.purchaseCsItemDtlsId != null ? String(sq.purchaseCsItemDtlsId) : '',
          CS_DATE: toDateString(sq.csDate),
          CS_NO: sq.csNo || '',
          REFERENCE_TYPE: sq.referenceType || '',
          PURCHASE_REQ_ID: sq.purchaseReqId != null ? String(sq.purchaseReqId) : '',
          PURCHASE_REQ_NO: sq.purchaseReqNo || '',
          ITEM_ID: sq.itemId != null ? String(sq.itemId) : '',
          ITEM_NAME: sq.itemName || '',
          SUPPLIER_ID: sq.supplierId != null ? String(sq.supplierId) : '',
          SUPPLIER_NAME: sq.supplierName || '',
          SUPPLIER_ADDRESS: sq.supplierAddress || '',
          PURCHASE_TYPE: sq.purchaseType || '',
          MODE_OF_PAYMENT: sq.modeOfPayment || '',
          CURRENCY: sq.currency || 'BDT',
          RATE: toStringNum(sq.rate),
          UNIT_PRICE: toStringNum(sq.unitPrice),
          TTL_AMOUNT_BEFORE_DISCOUNT: toStringNum(sq.ttlAmountBeforeDiscount),
          DISCOUNT_PER: toStringNum(sq.discountPer),
          DISCOUNT_AMOUNT: toStringNum(sq.discountAmount),
          VAT_PER: toStringNum(sq.vatPer),
          VAT_AMOUNT: toStringNum(sq.vatAmount),
          DELIVERY_CHARGE: toStringNum(sq.deliveryCharge),
          OTHERS_AMOUNT: toStringNum(sq.othersAmount),
          NET_AMOUNT: toStringNum(sq.netAmount),
          REMARKS: sq.remarks || '',
          STATUS: sq.status != null ? String(sq.status) : '1',
        }))
      : [],

    AUDIT_LOG: {
      CREATED_USER_ID: createdUserId,
      CREATED_USER_NAME: record.createdUserName || userMap.get(createdUserId) || '',
      CREATED_EMP_ID: createdEmpId,
      CREATED_EMP_NAME: record.createdEmpName || empMap.get(createdEmpId) || '',
      CREATED_DATETIME: record.createdDatetime || '',
      CREATED_APP: record.createdApp || '',
      UPDATED_USER_ID: updatedUserId,
      UPDATED_USER_NAME: record.updatedUserName || userMap.get(updatedUserId) || '',
      UPDATED_EMP_ID: updatedEmpId,
      UPDATED_EMP_NAME: record.updatedEmpName || empMap.get(updatedEmpId) || '',
      UPDATED_DATETIME: record.updatedDatetime || '',
      UPDATED_APP: record.updatedApp || '',
      STATUS: record.status != null ? String(record.status) : '1',
    },
  }
}

export function mapPurchaseCsItemToApi(it) {
  const qty = toNumericOrNull(it.QTY)
  const price = toNumericOrNull(it.PRICE)
  const totalPrice =
    toNumericOrNull(it.TOTAL_PRICE) ??
    (qty != null && price != null ? Number((qty * price).toFixed(2)) : null)
  const rawSpecSummary = it.ITEM_SPECIFICATION ? String(it.ITEM_SPECIFICATION).trim() : ''
  const itemSpecification = rawSpecSummary
    ? rawSpecSummary.length > 1000
      ? `${rawSpecSummary.slice(0, 997)}...`
      : rawSpecSummary
    : null

  return {
    id: it.ID ? Number(it.ID) : null,
    purchaseReqDtlsId: it.PURCHASE_REQ_DTLS_ID ? Number(it.PURCHASE_REQ_DTLS_ID) : null,
    itemId: it.ITEM_ID ? Number(it.ITEM_ID) : null,
    itemSpecification,
    itemUomId: it.ITEM_UOM_ID ? Number(it.ITEM_UOM_ID) : null,
    qty,
    price,
    totalPrice,
    status: it.STATUS !== '' && it.STATUS != null ? Number(it.STATUS) : 1,
    specDtls: Array.isArray(it.SPEC_DTLS)
      ? it.SPEC_DTLS.filter((sp) => sp && sp.ITEM_SPEC_ID).map((sp, sIdx) => {
          const warGuarType = normalizeWarGuarApplicable(sp.IS_WAR_GUAR_APPLICABLE)
          const isApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
          return {
            id: sp.ID ? Number(sp.ID) : null,
            slNo: sp.SL_NO != null ? Number(sp.SL_NO) : sIdx + 1,
            itemId: sp.ITEM_ID ? Number(sp.ITEM_ID) : it.ITEM_ID ? Number(it.ITEM_ID) : null,
            itemSpecId: Number(sp.ITEM_SPEC_ID),
            itemSpecValue: sp.ITEM_SPEC_VALUE != null ? String(sp.ITEM_SPEC_VALUE).trim() : '',
            isWarGuarApplicable: warGuarType,
            warGuarDetails: isApplicable ? String(sp.WAR_GUAR_DETAILS || '').trim() || null : null,
            warGuarNoOfDays:
              isApplicable && sp.WAR_GUAR_NO_OF_DAYS !== '' && sp.WAR_GUAR_NO_OF_DAYS != null
                ? toNumericOrNull(sp.WAR_GUAR_NO_OF_DAYS)
                : null,
            status: sp.STATUS !== '' && sp.STATUS != null ? Number(sp.STATUS) : 1,
          }
        })
      : [],
  }
}

export function mapPurchaseCsQuotationToApi(sq) {
  return {
    id: sq.ID ? Number(sq.ID) : null,
    purchaseCsItemDtlsId: sq.PURCHASE_CS_ITEM_DTLS_ID ? Number(sq.PURCHASE_CS_ITEM_DTLS_ID) : null,
    referenceType: sq.REFERENCE_TYPE ? String(sq.REFERENCE_TYPE).trim() : null,
    purchaseReqId: sq.PURCHASE_REQ_ID ? String(sq.PURCHASE_REQ_ID).trim() : null,
    itemId: sq.ITEM_ID ? Number(sq.ITEM_ID) : null,
    supplierId: sq.SUPPLIER_ID ? Number(sq.SUPPLIER_ID) : null,
    purchaseType: sq.PURCHASE_TYPE ? String(sq.PURCHASE_TYPE).trim() : null,
    modeOfPayment: sq.MODE_OF_PAYMENT ? String(sq.MODE_OF_PAYMENT).trim() : null,
    currency: sq.CURRENCY ? String(sq.CURRENCY).trim() : 'BDT',
    rate: toNumericOrNull(sq.RATE),
    unitPrice: toNumericOrNull(sq.UNIT_PRICE),
    ttlAmountBeforeDiscount: toNumericOrNull(sq.TTL_AMOUNT_BEFORE_DISCOUNT),
    discountPer: toNumericOrNull(sq.DISCOUNT_PER),
    discountAmount: toNumericOrNull(sq.DISCOUNT_AMOUNT),
    vatPer: toNumericOrNull(sq.VAT_PER),
    vatAmount: toNumericOrNull(sq.VAT_AMOUNT),
    deliveryCharge: toNumericOrNull(sq.DELIVERY_CHARGE),
    othersAmount: toNumericOrNull(sq.OTHERS_AMOUNT),
    netAmount: toNumericOrNull(sq.NET_AMOUNT),
    remarks: sq.REMARKS ? String(sq.REMARKS).trim() : null,
    status: sq.STATUS !== '' && sq.STATUS != null ? Number(sq.STATUS) : 1,
  }
}

export function mapPurchaseCsToApi(values, existingRecord = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : existingRecord?.bgId ?? null,
    buId: values.BU_ID ? Number(values.BU_ID) : existingRecord?.buId ?? null,
    csDate: values.CS_DATE || null,
    csNo: values.CS_NO ? String(values.CS_NO).trim() : '',
    itemStoreId: values.ITEM_STORE_ID ? Number(values.ITEM_STORE_ID) : null,
    referenceType: values.REFERENCE_TYPE ? String(values.REFERENCE_TYPE).trim() : null,
    purchaseReqId:
      String(values.REFERENCE_TYPE || '').trim() === 'Purchase Requisition' &&
      values.PURCHASE_REQ_ID
        ? String(values.PURCHASE_REQ_ID).trim()
        : null,
    purchaseType: values.PURCHASE_TYPE ? String(values.PURCHASE_TYPE).trim() : null,
    modeOfPayment: values.MODE_OF_PAYMENT ? String(values.MODE_OF_PAYMENT).trim() : null,
    currency: values.CURRENCY ? String(values.CURRENCY).trim() : 'BDT',
    rate: toNumericOrNull(values.RATE),
    ttlAmountBeforeDiscount: toNumericOrNull(values.TTL_AMOUNT_BEFORE_DISCOUNT),
    discountPer: toNumericOrNull(values.DISCOUNT_PER),
    discountAmount: toNumericOrNull(values.DISCOUNT_AMOUNT),
    vatPer: toNumericOrNull(values.VAT_PER),
    vatAmount: toNumericOrNull(values.VAT_AMOUNT),
    deliveryCharge: toNumericOrNull(values.DELIVERY_CHARGE),
    othersAmount: toNumericOrNull(values.OTHERS_AMOUNT),
    netAmount: toNumericOrNull(values.NET_AMOUNT),
    remarks: values.REMARKS ? String(values.REMARKS).trim() : null,
    csApprovalStatus: values.CS_APPROVAL_STATUS || existingRecord?.csApprovalStatus || 'Draft',
    status: values.STATUS !== '' && values.STATUS != null ? Number(values.STATUS) : 1,
    items: Array.isArray(values.ITEMS) ? values.ITEMS.map(mapPurchaseCsItemToApi) : [],
    supplierQuotations: Array.isArray(values.SUPPLIER_QUOTATIONS)
      ? values.SUPPLIER_QUOTATIONS.map(mapPurchaseCsQuotationToApi)
      : undefined,
  }
}

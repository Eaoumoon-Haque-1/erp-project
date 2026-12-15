/**
 * @file API mapper for Purchase Order (purchase_order).
 */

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

export function mapPurchaseOrderFromApi(record, userMap = new Map(), empMap = new Map()) {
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

    PO_DATE: toDateString(record.poDate),
    PO_NO: record.poNo || '',
    ITEM_STORE_ID: record.itemStoreId != null ? String(record.itemStoreId) : '',
    ITEM_STORE_NAME: record.itemStoreName || '',
    REFERENCE_TYPE: record.referenceType || '',
    PURCHASE_REQ_ID: record.purchaseReqId != null ? String(record.purchaseReqId) : '',
    PURCHASE_REQ_NO: record.purchaseReqNo || '',
    SUPPLIER_ID: record.supplierId != null ? String(record.supplierId) : '',
    SUPPLIER_NAME: record.supplierName || '',
    SUPPLIER_ADDRESS: record.supplierAddress || '',
    SUBJECT: record.subject || '',

    DELIVERY_DATE: toDateString(record.deliveryDate),
    PURCHASE_TYPE: record.purchaseType || '',
    MODE_OF_PAYMENT: record.modeOfPayment || '',
    CURRENCY: record.currency || '',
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
    PO_APPROVAL_STATUS: record.poApprovalStatus || 'Draft',
    STATUS: record.status != null ? String(record.status) : '1',

    ITEMS: Array.isArray(record.items)
      ? record.items.map((it, idx) => ({
          _key: `po-item-${it.id ?? idx}`,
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

    TERMS_CONDITIONS: Array.isArray(record.termsConditions)
      ? record.termsConditions.map((tc, idx) => ({
          _key: `po-tc-${tc.id ?? idx}`,
          ID: tc.id != null ? String(tc.id) : '',
          SORT_ORDER: tc.sortOrder != null ? String(tc.sortOrder) : String(idx + 1),
          TERM_CONDITION_CODE: tc.termConditionCode || '',
          TERM_CONDITION: tc.termCondition || '',
          STATUS: tc.status != null ? String(tc.status) : '1',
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

export function normalizeWarGuarApplicable(value) {
  const clean = String(value || '').trim().toLowerCase()
  if (clean === 'warranty') return 'Warranty'
  if (clean === 'guarantee') return 'Guarantee'
  return 'None'
}

export function buildPurchaseOrderSpecSummary(specRows = []) {
  const groups = new Map()
  ;(Array.isArray(specRows) ? specRows : []).forEach((s) => {
    if (!s) return
    const val = String(s.ITEM_SPEC_VALUE ?? s.itemSpecValue ?? '').trim()
    const warGuarType = normalizeWarGuarApplicable(
      s.IS_WAR_GUAR_APPLICABLE ?? s.isWarGuarApplicable,
    )
    const isWarGuar = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
    const warGuarDetails = isWarGuar
      ? String(s.WAR_GUAR_DETAILS ?? s.warGuarDetails ?? '').trim()
      : ''
    const rawDaysVal = s.WAR_GUAR_NO_OF_DAYS ?? s.warGuarNoOfDays
    const rawDays =
      isWarGuar && rawDaysVal !== '' && rawDaysVal != null ? String(rawDaysVal).trim() : ''

    if (!val && !isWarGuar) return

    const itemLabel = String(s.ITEM_NAME ?? s.itemName ?? '').trim() || 'Item'
    const specLabel = String(s.ITEM_SPEC_NAME ?? s.itemSpecName ?? '').trim()
    let entry = val ? (specLabel ? `${specLabel} = ${val}` : val) : specLabel || ''

    if (isWarGuar) {
      const wgDetailsAndDays = [warGuarDetails, rawDays ? `${rawDays} Days` : '']
        .filter(Boolean)
        .join(', ')
      const wgText = wgDetailsAndDays ? `${warGuarType}: ${wgDetailsAndDays}` : warGuarType
      entry = entry ? `${entry} [${wgText}]` : `[${wgText}]`
    }

    if (!entry) return
    if (!groups.has(itemLabel)) {
      groups.set(itemLabel, [])
    }
    groups.get(itemLabel).push(entry)
  })

  return Array.from(groups.entries())
    .map(
      ([itemLabel, entries]) =>
        `Item Name: ${itemLabel} , Item Specifications - ${entries.join(', ')}.`,
    )
    .join('\n')
}

export function mapPurchaseOrderItemToApi(it) {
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

export function mapPurchaseOrderTermToApi(t, index = 0) {
  return {
    id: t.ID ? Number(t.ID) : null,
    sortOrder:
      t.SORT_ORDER !== '' && t.SORT_ORDER != null && !Number.isNaN(Number(t.SORT_ORDER))
        ? Math.floor(Number(t.SORT_ORDER))
        : index + 1,
    termConditionCode: t.TERM_CONDITION_CODE ? String(t.TERM_CONDITION_CODE).trim() : null,
    termCondition: t.TERM_CONDITION ? String(t.TERM_CONDITION).trim() : null,
    status: t.STATUS !== '' && t.STATUS != null ? Number(t.STATUS) : 1,
  }
}

export function mapPurchaseOrderToApi(values, existingRecord = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : existingRecord?.bgId ?? null,
    buId: values.BU_ID ? Number(values.BU_ID) : existingRecord?.buId ?? null,
    poDate: values.PO_DATE ? String(values.PO_DATE).trim() : null,
    poNo: values.PO_NO ? String(values.PO_NO).trim() : null,
    itemStoreId: values.ITEM_STORE_ID ? Number(values.ITEM_STORE_ID) : null,
    referenceType: values.REFERENCE_TYPE ? String(values.REFERENCE_TYPE).trim() : null,
    purchaseReqId: values.PURCHASE_REQ_ID ? String(values.PURCHASE_REQ_ID).trim() : null,
    supplierId: values.SUPPLIER_ID ? Number(values.SUPPLIER_ID) : null,
    supplierAddress: values.SUPPLIER_ADDRESS ? String(values.SUPPLIER_ADDRESS).trim() : null,
    subject: values.SUBJECT ? String(values.SUBJECT).trim() : null,
    deliveryDate: values.DELIVERY_DATE ? String(values.DELIVERY_DATE).trim() : null,
    purchaseType: values.PURCHASE_TYPE ? String(values.PURCHASE_TYPE).trim() : null,
    modeOfPayment: values.MODE_OF_PAYMENT ? String(values.MODE_OF_PAYMENT).trim() : null,
    currency: values.CURRENCY ? String(values.CURRENCY).trim() : null,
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
    poApprovalStatus: values.PO_APPROVAL_STATUS ? String(values.PO_APPROVAL_STATUS).trim() : 'Draft',
    status: values.STATUS !== '' && values.STATUS != null ? Number(values.STATUS) : 1,
    ...(Array.isArray(values.ITEMS)
      ? { items: values.ITEMS.filter((it) => it && it.ITEM_ID).map(mapPurchaseOrderItemToApi) }
      : {}),
    ...(Array.isArray(values.TERMS_CONDITIONS)
      ? {
          termsConditions: values.TERMS_CONDITIONS.filter(
            (tc) => tc && (tc.TERM_CONDITION_CODE || tc.TERM_CONDITION),
          ).map((tc, idx) => mapPurchaseOrderTermToApi(tc, idx)),
        }
      : {}),
  }
}

/**
 * @file API mapper for Material Received (purchase_mrr).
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

export function mapMaterialRcvFromApi(record, userMap = new Map(), empMap = new Map()) {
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

    MR_DATE: toDateString(record.mrDate),
    MR_NO: record.mrNo || '',
    MR_BY: record.mrBy != null ? String(record.mrBy) : '',
    MR_BY_NAME: record.mrByName || '',
    REFERENCE_TYPE: record.referenceType || '',
    PURCHASE_ORDER_ID: record.purchaseOrderId != null ? String(record.purchaseOrderId) : '',
    PO_NO: record.poNo || '',
    ITEM_STORE_ID: record.itemStoreId != null ? String(record.itemStoreId) : '',
    ITEM_STORE_NAME: record.itemStoreName || '',
    RACK: record.rack || '',
    BIN: record.bin || '',
    SUPPLIER_ID: record.supplierId != null ? String(record.supplierId) : '',
    SUPPLIER_NAME: record.supplierName || '',
    SUPPLIER_ADDRESS: record.supplierAddress || '',

    CHALLAN_NO: record.challanNo || '',
    CHALLAN_DATE: toDateString(record.challanDate),
    GATE_PASS_NO: record.gatePassNo || '',
    GATE_PASS_DATE: toDateString(record.gatePassDate),
    REMARKS: record.remarks || '',
    STATUS: record.status != null ? String(record.status) : '1',

    ITEMS: Array.isArray(record.items)
      ? record.items.map((it, idx) => ({
          _key: `mr-item-${it.id ?? idx}`,
          ID: it.id != null ? String(it.id) : '',
          PURCHASE_ORDER_DTLS_ID: it.purchaseOrderDtlsId != null ? String(it.purchaseOrderDtlsId) : '',
          PO_NO: it.purchaseOrderNo || record.poNo || '',
          ITEM_ID: it.itemId != null ? String(it.itemId) : '',
          ITEM_NAME: it.itemName || '',
          IS_ASSET_ITEM: it.isAssetItem != null ? String(it.isAssetItem) : '0',
          ITEM_SPECIFICATION: it.itemSpecification || '',
          ITEM_UOM_ID: it.itemUomId != null ? String(it.itemUomId) : '',
          ITEM_UOM_NAME: it.itemUomName || '',
          QTY: toStringNum(it.qty),
          BALANCE_QTY: toStringNum(it.balanceQty),
          PO_QTY: toStringNum(it.poQty),
          AVAILABLE_QTY: toStringNum(it.availableQty),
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

export function mapMaterialRcvItemToApi(it) {
  const qty = toNumericOrNull(it.QTY)
  const balanceQty = toNumericOrNull(it.BALANCE_QTY) ?? 0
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
    purchaseOrderDtlsId: it.PURCHASE_ORDER_DTLS_ID ? Number(it.PURCHASE_ORDER_DTLS_ID) : null,
    itemId: it.ITEM_ID ? Number(it.ITEM_ID) : null,
    itemSpecification,
    itemUomId: it.ITEM_UOM_ID ? Number(it.ITEM_UOM_ID) : null,
    qty,
    balanceQty,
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

export function mapMaterialRcvToApi(values, existingRecord = null) {
  const refType = values.REFERENCE_TYPE ? String(values.REFERENCE_TYPE).trim() : null
  const isPoRef = refType === 'Purchase Order'
  const isDirectRef = refType === 'Direct'

  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : existingRecord?.bgId ?? null,
    buId: values.BU_ID ? Number(values.BU_ID) : existingRecord?.buId ?? null,
    mrDate: values.MR_DATE ? String(values.MR_DATE).trim() : null,
    mrNo: values.MR_NO ? String(values.MR_NO).trim() : null,
    mrBy: values.MR_BY ? Number(values.MR_BY) : null,
    referenceType: refType,
    purchaseOrderId: isPoRef && values.PURCHASE_ORDER_ID ? Number(values.PURCHASE_ORDER_ID) : null,
    poNo: isDirectRef ? null : values.PO_NO ? String(values.PO_NO).trim() : null,
    itemStoreId: values.ITEM_STORE_ID ? Number(values.ITEM_STORE_ID) : null,
    rack: values.RACK ? String(values.RACK).trim() : null,
    bin: values.BIN ? String(values.BIN).trim() : null,
    supplierId: values.SUPPLIER_ID ? Number(values.SUPPLIER_ID) : null,
    supplierAddress: values.SUPPLIER_ADDRESS ? String(values.SUPPLIER_ADDRESS).trim() : null,
    challanNo: values.CHALLAN_NO ? String(values.CHALLAN_NO).trim() : null,
    challanDate: values.CHALLAN_DATE ? String(values.CHALLAN_DATE).trim() : null,
    gatePassNo: values.GATE_PASS_NO ? String(values.GATE_PASS_NO).trim() : null,
    gatePassDate: values.GATE_PASS_DATE ? String(values.GATE_PASS_DATE).trim() : null,
    remarks: values.REMARKS ? String(values.REMARKS).trim() : null,
    status: values.STATUS !== '' && values.STATUS != null ? Number(values.STATUS) : 1,
    ...(Array.isArray(values.ITEMS)
      ? { items: values.ITEMS.filter((it) => it && it.ITEM_ID).map(mapMaterialRcvItemToApi) }
      : {}),
  }
}

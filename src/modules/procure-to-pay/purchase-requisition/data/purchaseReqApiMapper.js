/**
 * @file Data mapper for Purchase Requisition (purchase_req) between API and UI state.
 */

function resolveAuditActor(id, directDisplay, lookupMap) {
  const directStr = directDisplay ? String(directDisplay).trim() : ''
  if (directStr && directStr.includes(':')) return directStr
  if (id != null && id !== '') {
    const lookedUp = lookupMap?.get?.(String(id))
    if (lookedUp) return String(lookedUp)
  }
  if (directStr) return directStr
  if (id != null && id !== '') return String(id)
  return '-'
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

export function mapPurchaseReqFromApi(
  item = {},
  userNames = new Map(),
  employeeNames = new Map(),
) {
  if (!item) return null

  const createdUserId = item.createdUserId ?? ''
  const createdEmpId = item.createdEmpId ?? ''
  const updatedUserId = item.updatedUserId ?? ''
  const updatedEmpId = item.updatedEmpId ?? ''

  const createdUserName = resolveAuditActor(createdUserId, item.createdUserName, userNames)
  const createdEmpName = resolveAuditActor(createdEmpId, item.createdEmpName, employeeNames)
  const updatedUserName = resolveAuditActor(updatedUserId, item.updatedUserName, userNames)
  const updatedEmpName = resolveAuditActor(updatedEmpId, item.updatedEmpName, employeeNames)

  const createdDatetime = item.createdDatetime ?? ''
  const updatedDatetime = item.updatedDatetime ?? ''
  const createdApp = item.createdApp ?? '-'
  const updatedApp = item.updatedApp ?? '-'
  const statusStr = item.status !== undefined && item.status !== null ? String(item.status) : '1'

  return {
    ID: item.id != null ? String(item.id) : '',
    BG_ID: item.bgId != null ? String(item.bgId) : '',
    BU_ID: item.buId != null ? String(item.buId) : '',
    GROUP_NAME: item.groupName || '',
    BUSINESS_UNIT: item.businessUnitName || '',

    PR_DATE: toDateString(item.prDate),
    REQUIRED_DATE: toDateString(item.requiredDate),
    PR_NO: item.prNo || '',
    PR_BY: item.prBy != null ? String(item.prBy) : '',
    PR_BY_NAME: item.prByName || '',
    ITEM_STORE_ID: item.itemStoreId != null ? String(item.itemStoreId) : '',
    ITEM_STORE_NAME: item.itemStoreName || '',
    REMARKS: item.remarks || '',
    PR_APPROVAL_STATUS: item.prApprovalStatus || 'Draft',
    STATUS: statusStr,

    ITEMS: Array.isArray(item.items)
      ? item.items.map((d, idx) => ({
          _key: `pr-item-${d.id || idx}-${Date.now()}`,
          ID: d.id != null ? String(d.id) : '',
          ITEM_ID: d.itemId != null ? String(d.itemId) : '',
          ITEM_NAME: d.itemName || '',
          ITEM_SPECIFICATION: d.itemSpecification || '',
          ITEM_UOM_ID: d.itemUomId != null ? String(d.itemUomId) : '',
          ITEM_UOM_NAME: d.itemUomName || '',
          QTY: d.qty != null ? String(d.qty) : '',
          PRIORITY: d.priority || '',
          STATUS: d.status != null ? String(d.status) : '1',
          SPEC_DTLS: Array.isArray(d.specDtls)
            ? d.specDtls.map((s, sIdx) => ({
                ID: s.id != null ? String(s.id) : '',
                SL_NO: s.slNo != null ? Number(s.slNo) : sIdx + 1,
                ITEM_ID: s.itemId != null ? String(s.itemId) : '',
                ITEM_NAME: s.itemName || '',
                ITEM_SPEC_ID: s.itemSpecId != null ? String(s.itemSpecId) : '',
                ITEM_SPEC_NAME: s.itemSpecName || '',
                ITEM_SPEC_VALUE: s.itemSpecValue || '',
                STATUS: s.status != null ? String(s.status) : '1',
              }))
            : [],
        }))
      : [],

    AUDIT_LOG: {
      CREATED_USER_ID: createdUserId !== '' ? String(createdUserId) : '',
      CREATED_USER_NAME: createdUserName,
      CREATED_EMP_ID: createdEmpId !== '' ? String(createdEmpId) : '',
      CREATED_EMP_NAME: createdEmpName,
      CREATED_DATETIME: createdDatetime,
      CREATED_APP: createdApp,
      UPDATED_USER_ID: updatedUserId !== '' ? String(updatedUserId) : '',
      UPDATED_USER_NAME: updatedUserName,
      UPDATED_EMP_ID: updatedEmpId !== '' ? String(updatedEmpId) : '',
      UPDATED_EMP_NAME: updatedEmpName,
      UPDATED_DATETIME: updatedDatetime,
      UPDATED_APP: updatedApp,
      STATUS: statusStr,
    },
    API_RECORD: item,
  }
}

export function mapPurchaseReqItemToApi(it) {
  return {
    id: it.ID ? Number(it.ID) : null,
    itemId: Number(it.ITEM_ID),
    itemSpecification: it.ITEM_SPECIFICATION ? String(it.ITEM_SPECIFICATION).trim() : null,
    itemUomId: it.ITEM_UOM_ID ? Number(it.ITEM_UOM_ID) : null,
    qty: it.QTY !== '' && it.QTY != null ? Number(it.QTY) : null,
    priority: it.PRIORITY ? String(it.PRIORITY).trim() : null,
    status: it.STATUS != null ? Number(it.STATUS) : 1,
    specDtls: Array.isArray(it.SPEC_DTLS)
      ? it.SPEC_DTLS.map((sp, sIdx) => ({
          id: sp.ID ? Number(sp.ID) : null,
          slNo: sp.SL_NO != null ? Number(sp.SL_NO) : sIdx + 1,
          itemId: sp.ITEM_ID ? Number(sp.ITEM_ID) : Number(it.ITEM_ID),
          itemSpecId: sp.ITEM_SPEC_ID ? Number(sp.ITEM_SPEC_ID) : null,
          itemSpecValue: sp.ITEM_SPEC_VALUE ? String(sp.ITEM_SPEC_VALUE).trim() : null,
          status: sp.STATUS != null ? Number(sp.STATUS) : 1,
        }))
      : [],
  }
}

export function mapPurchaseReqToApi(values, original = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : original?.bgId || null,
    buId: values.BU_ID ? Number(values.BU_ID) : original?.buId || null,
    prDate: values.PR_DATE ? String(values.PR_DATE).trim() : null,
    requiredDate: values.REQUIRED_DATE ? String(values.REQUIRED_DATE).trim() : null,
    prNo: values.PR_NO ? String(values.PR_NO).trim() : null,
    prBy: values.PR_BY ? Number(values.PR_BY) : null,
    itemStoreId: values.ITEM_STORE_ID ? Number(values.ITEM_STORE_ID) : null,
    remarks: values.REMARKS ? String(values.REMARKS).trim() : null,
    prApprovalStatus: values.PR_APPROVAL_STATUS ? String(values.PR_APPROVAL_STATUS).trim() : 'Draft',
    status: values.STATUS != null ? Number(values.STATUS) : 1,
    items: Array.isArray(values.ITEMS)
      ? values.ITEMS.filter((it) => it && it.ITEM_ID).map(mapPurchaseReqItemToApi)
      : [],
  }
}

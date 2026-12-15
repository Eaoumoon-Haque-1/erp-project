/**
 * @file API mapper for Purchase Order Terms & Conditions (purchase_order_terms_cond).
 */

export function mapPoTermsCondFromApi(record, userMap = new Map(), empMap = new Map()) {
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
    SORT_ORDER: record.sortOrder != null ? String(record.sortOrder) : '',
    TERM_CONDITION_CODE: record.termConditionCode || '',
    TERM_CONDITION: record.termCondition || '',
    STATUS: record.status != null ? String(record.status) : '1',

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

export function mapPoTermsCondToApi(values, existingRecord = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : existingRecord?.bgId ?? null,
    buId: values.BU_ID ? Number(values.BU_ID) : existingRecord?.buId ?? null,
    sortOrder:
      values.SORT_ORDER !== '' && values.SORT_ORDER != null && !Number.isNaN(Number(values.SORT_ORDER))
        ? Math.floor(Number(values.SORT_ORDER))
        : null,
    termConditionCode: values.TERM_CONDITION_CODE
      ? String(values.TERM_CONDITION_CODE).trim()
      : null,
    termCondition: values.TERM_CONDITION ? String(values.TERM_CONDITION).trim() : null,
    status: values.STATUS !== '' && values.STATUS != null ? Number(values.STATUS) : 1,
  }
}

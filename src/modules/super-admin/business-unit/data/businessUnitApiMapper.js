/** @file Maps backend Business Unit DTOs to/from UI state objects. */
import { fileToDataUrl } from '../../../../utils/imageDataUrl'
import {
  BUSINESS_UNIT_TYPE_MULTIPLE,
  BUSINESS_UNIT_TYPE_SINGLE,
} from '../validation/businessUnitValidation'

function resolveAuditActor(id, directName, lookupMap) {
  const cleanDirect = String(directName ?? '').trim()
  if (cleanDirect) return cleanDirect
  if (id === null || id === undefined || String(id) === '' || String(id) === '0') {
    return ''
  }
  const key = String(id)
  if (lookupMap instanceof Map) return lookupMap.get(key) || key
  return lookupMap?.[key] || key
}

function formatEmployeeAuditDisplay(empId, directEmpName, lookupMap) {
  const resolved = resolveAuditActor(empId, directEmpName, lookupMap)
  if (!resolved) return '-'
  const cleanId =
    empId !== null && empId !== undefined && String(empId) !== '0'
      ? String(empId).trim()
      : ''
  if (cleanId && !resolved.startsWith(cleanId) && resolved !== cleanId) {
    return resolved
  }
  return resolved
}

export function mapBusinessUnitFromApi(item = {}, userNames = {}, employeeNames = {}) {
  const statusVal = String(item.status ?? item.STATUS ?? '1')
  const unitName = item.businessUnit ?? item.BUSINESS_UNIT ?? ''
  const groupName = item.groupName ?? item.GROUP_NAME ?? ''
  const resolvedType =
    item.businessUnitType ||
    item.BUSINESS_UNIT_TYPE ||
    (groupName && unitName && groupName.trim() !== unitName.trim()
      ? BUSINESS_UNIT_TYPE_MULTIPLE
      : BUSINESS_UNIT_TYPE_SINGLE)

  const createdUserId = item.createdUserId ?? item.CREATED_USER_ID ?? ''
  const createdEmpId = item.createdEmpId ?? item.CREATED_EMP_ID ?? ''
  const updatedUserId = item.updatedUserId ?? item.UPDATED_USER_ID ?? ''
  const updatedEmpId = item.updatedEmpId ?? item.UPDATED_EMP_ID ?? ''

  return {
    ID: item.id ?? item.ID,
    BG_ID: String(item.bgId ?? item.BG_ID ?? ''),
    GROUP_NAME: groupName,
    BUSINESS_UNIT: unitName,
    BUSINESS_UNIT_TYPE: resolvedType,
    BU_LOGO: item.buLogo ?? item.BU_LOGO ?? '',
    ADDRESS: item.address ?? item.ADDRESS ?? '',
    EMAIL: item.email ?? item.EMAIL ?? '',
    MOBILE_NO: item.mobileNo ?? item.MOBILE_NO ?? '',
    WEB_ADDRESS: item.webAddress ?? item.WEB_ADDRESS ?? '',
    REPORT_HEADER: item.reportHeader ?? item.REPORT_HEADER ?? '',
    REPORT_FOOTER: item.reportFooter ?? item.REPORT_FOOTER ?? '',
    STATUS: statusVal,
    IS_ACTIVE: statusVal === '1',
    IN_USE: Boolean(item.inUse ?? item.in_use),
    AUDIT_LOG: {
      CREATED_USER_ID: createdUserId,
      CREATED_USER_NAME: resolveAuditActor(createdUserId, item.createdUserName, userNames),
      CREATED_EMP_ID: createdEmpId,
      CREATED_EMP_NAME: formatEmployeeAuditDisplay(createdEmpId, item.createdEmpName, employeeNames),
      CREATED_DATETIME: item.createdDatetime ?? item.createdAt ?? '',
      CREATED_APP: item.createdApp ?? item.createdFrom ?? '',
      UPDATED_USER_ID: updatedUserId,
      UPDATED_USER_NAME: resolveAuditActor(updatedUserId, item.updatedUserName, userNames),
      UPDATED_EMP_ID: updatedEmpId,
      UPDATED_EMP_NAME: formatEmployeeAuditDisplay(updatedEmpId, item.updatedEmpName, employeeNames),
      UPDATED_DATETIME: item.updatedDatetime ?? item.updatedAt ?? '',
      UPDATED_APP: item.updatedApp ?? item.updatedFrom ?? '',
      STATUS: statusVal,
    },
  }
}

export async function mapBusinessUnitToApi(values) {
  const unitType = String(values.BUSINESS_UNIT_TYPE || BUSINESS_UNIT_TYPE_SINGLE).trim()
  const isMultiple = unitType === BUSINESS_UNIT_TYPE_MULTIPLE
  const buLogo = await fileToDataUrl(values.BU_LOGO)

  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : null,
    groupName: isMultiple ? String(values.GROUP_NAME ?? '').trim() || null : null,
    businessUnit: String(values.BUSINESS_UNIT ?? '').trim(),
    businessUnitType: unitType,
    buLogo: buLogo || null,
    address: String(values.ADDRESS ?? '').trim(),
    email: String(values.EMAIL ?? '').trim(),
    mobileNo: String(values.MOBILE_NO ?? '').trim(),
    webAddress: String(values.WEB_ADDRESS ?? '').trim() || null,
    reportHeader: String(values.REPORT_HEADER ?? '').trim() || null,
    reportFooter: String(values.REPORT_FOOTER ?? '').trim() || null,
    status: Number(values.STATUS ?? (values.IS_ACTIVE ? 1 : 0)),
  }
}

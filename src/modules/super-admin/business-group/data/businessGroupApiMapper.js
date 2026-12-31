/**
 * @file Data mapper for Business Group between API and UI state.
 */
import { fileToDataUrl } from '../../../../utils/imageDataUrl'

function resolveAuditActor(id, directDisplay, lookupMap) {
  if (directDisplay) return String(directDisplay)
  if (id == null || id === '') return ''
  const key = String(id)
  return lookupMap?.get?.(key) || key
}

function formatEmployeeAuditDisplay(code, name) {
  const cleanCode = String(code ?? '').trim()
  const cleanName = String(name ?? '').trim()
  if (cleanCode && cleanName) return `${cleanCode}: ${cleanName}`
  return cleanCode || cleanName || ''
}

export function mapBusinessGroupFromApi(
  item = {},
  userNames = new Map(),
  employeeNames = new Map(),
) {
  if (!item) return null

  const createdUserId =
    item.createdUserId ?? item.createdByUserId ?? item.CREATED_USER_ID ?? ''
  const createdEmpId =
    item.createdEmpId ?? item.createdEmployeeId ?? item.CREATED_EMP_ID ?? ''
  const updatedUserId =
    item.updatedUserId ?? item.updatedByUserId ?? item.UPDATED_USER_ID ?? ''
  const updatedEmpId =
    item.updatedEmpId ?? item.updatedEmployeeId ?? item.UPDATED_EMP_ID ?? ''

  const directCreatedEmpDisplay =
    item.createdEmpName
    || formatEmployeeAuditDisplay(
      item.createdEmployeeCode ?? item.createdEmpCode ?? item.CREATED_EMPLOYEE_CODE,
      item.createdEmployeeName ?? item.CREATED_EMPLOYEE_NAME,
    )
  const directUpdatedEmpDisplay =
    item.updatedEmpName
    || formatEmployeeAuditDisplay(
      item.updatedEmployeeCode ?? item.updatedEmpCode ?? item.UPDATED_EMPLOYEE_CODE,
      item.updatedEmployeeName ?? item.UPDATED_EMPLOYEE_NAME,
    )

  const createdUserName = resolveAuditActor(
    createdUserId,
    item.createdUserName ?? item.createdByUserName ?? item.CREATED_USER_NAME,
    userNames,
  )
  const createdEmpName = resolveAuditActor(
    createdEmpId,
    directCreatedEmpDisplay,
    employeeNames,
  )
  const updatedUserName = resolveAuditActor(
    updatedUserId,
    item.updatedUserName ?? item.updatedByUserName ?? item.UPDATED_USER_NAME,
    userNames,
  )
  const updatedEmpName = resolveAuditActor(
    updatedEmpId,
    directUpdatedEmpDisplay,
    employeeNames,
  )

  const createdDatetime =
    item.createdDatetime ?? item.createdDateTime ?? item.createdAt ?? item.CREATED_DATETIME ?? ''
  const updatedDatetime =
    item.updatedDatetime ?? item.updatedDateTime ?? item.updatedAt ?? item.UPDATED_DATETIME ?? ''

  const createdApp = item.createdApp ?? item.createdFrom ?? item.CREATED_APP ?? '-'
  const updatedApp = item.updatedApp ?? item.updatedFrom ?? item.UPDATED_APP ?? '-'
  const statusStr = item.status !== undefined && item.status !== null ? String(item.status) : '1'

  return {
    ID: item.id != null ? String(item.id) : '',
    GROUP_NAME: item.groupName ?? '',
    BG_LOGO: item.bgLogo ?? '',
    STATUS: statusStr,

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
  }
}

export async function mapBusinessGroupToApi(values) {
  return {
    groupName: String(values.GROUP_NAME ?? '').trim(),
    bgLogo: await fileToDataUrl(values.BG_LOGO),
    status: Number(values.STATUS ?? 1),
  }
}

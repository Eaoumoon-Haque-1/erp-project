/**
 * @file Data mapper for Department-Designation Mapping (HR_DEPT_DESIG_MAP) between API and UI state.
 */

function resolveAuditActor(id, directDisplay, lookupMap) {
  const directStr = directDisplay ? String(directDisplay).trim() : ''
  if (directStr && directStr.includes(':')) {
    return directStr
  }
  if (id != null && id !== '') {
    const key = String(id)
    const lookedUp = lookupMap?.get?.(key)
    if (lookedUp) return String(lookedUp)
  }
  if (directStr) return directStr
  if (id != null && id !== '') return String(id)
  return '-'
}

function formatEmployeeAuditDisplay(code, name) {
  const cleanCode = String(code ?? '').trim()
  const cleanName = String(name ?? '').trim()
  if (cleanCode && cleanName) return `${cleanCode}: ${cleanName}`
  return cleanCode || cleanName || ''
}

export function mapDesignationDepartmentMappingFromApi(
  item = {},
  userNamesOrLabels = new Map(),
  employeeNames = new Map(),
) {
  if (!item) return null

  // Backward compatibility if second argument is a { departmentNames, designationNames } object
  const isLegacyLabels =
    userNamesOrLabels &&
    !(userNamesOrLabels instanceof Map) &&
    typeof userNamesOrLabels === 'object'
  const userNames = isLegacyLabels ? new Map() : userNamesOrLabels
  const legacyDeptNames = isLegacyLabels ? userNamesOrLabels.departmentNames : null
  const legacyDesigNames = isLegacyLabels ? userNamesOrLabels.designationNames : null

  const createdUserId =
    item.createdUserId ?? item.createdByUserId ?? item.CREATED_USER_ID ?? ''
  const createdEmpId =
    item.createdEmpId ?? item.createdEmployeeId ?? item.CREATED_EMP_ID ?? ''
  const updatedUserId =
    item.updatedUserId ?? item.updatedByUserId ?? item.UPDATED_USER_ID ?? ''
  const updatedEmpId =
    item.updatedEmpId ?? item.updatedEmployeeId ?? item.UPDATED_EMP_ID ?? ''

  const directCreatedEmpDisplay = formatEmployeeAuditDisplay(
    item.createdEmployeeCode ?? item.createdEmpCode ?? item.CREATED_EMPLOYEE_CODE,
    item.createdEmployeeName ?? item.createdEmpName ?? item.CREATED_EMPLOYEE_NAME,
  )
  const directUpdatedEmpDisplay = formatEmployeeAuditDisplay(
    item.updatedEmployeeCode ?? item.updatedEmpCode ?? item.UPDATED_EMPLOYEE_CODE,
    item.updatedEmployeeName ?? item.updatedEmpName ?? item.UPDATED_EMPLOYEE_NAME,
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

  const deptId = item.deptId != null ? String(item.deptId) : ''
  const desigId = item.desigId != null ? String(item.desigId) : ''

  return {
    ID: item.id != null ? String(item.id) : '',
    BG_ID: item.bgId != null ? String(item.bgId) : '',
    BU_ID: item.buId != null ? String(item.buId) : '',
    GROUP_NAME: item.groupName || item.businessGroupName || item.GROUP_NAME || '',
    BUSINESS_UNIT: item.businessUnitName || item.businessUnit || item.BUSINESS_UNIT || '',
    DEPT_ID: deptId,
    DEPARTMENT_NAME:
      item.departmentName || legacyDeptNames?.get?.(deptId) || '',
    DESIG_ID: desigId,
    DESIGNATION_NAME:
      item.designationName || legacyDesigNames?.get?.(desigId) || '',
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
    API_RECORD: item,
  }
}

export function mapDesignationDepartmentMappingToApi(values, original = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : original?.bgId || null,
    buId: values.BU_ID ? Number(values.BU_ID) : original?.buId || null,
    deptId: values.DEPT_ID ? Number(values.DEPT_ID) : null,
    desigId: values.DESIG_ID ? Number(values.DESIG_ID) : null,
    status: values.STATUS != null ? Number(values.STATUS) : 1,
  }
}

/**
 * @file Menu API-to-form mapping and audit log resolution (mirrors itemSpecificationApiMapper).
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

function formatSortOrder(value) {
  if (value === undefined || value === null || value === '') return '1'
  const num = Number(value)
  if (!Number.isNaN(num)) {
    return String(num)
  }
  return String(value)
}

export function mapMenuFromApi(
  record = {},
  {
    moduleNames = new Map(),
    menuNames = new Map(),
    userNames = new Map(),
    employeeNames = new Map(),
  } = {},
) {
  if (!record) return null

  const moduleIdStr = record.moduleId != null ? String(record.moduleId) : ''
  const parentIdStr = record.parentMenuId != null ? String(record.parentMenuId) : ''

  const moduleName =
    record.moduleName
    || moduleNames?.get?.(moduleIdStr)
    || (moduleIdStr ? moduleIdStr : '-')

  const parentMenuName =
    record.parentMenuName
    || (parentIdStr ? menuNames?.get?.(parentIdStr) || parentIdStr : '-')

  const resolvedPermissionNames =
    record.permissionNames
    || (Array.isArray(record.permissions) && record.permissions.length > 0
      ? record.permissions.map((p) => p.permissionName).filter(Boolean).join(', ')
      : '')
    || '-'

  const resolvedPermissionKeywords =
    record.permissionKeywords
    || (Array.isArray(record.permissions) && record.permissions.length > 0
      ? record.permissions.map((p) => p.permissionKeyword || p.permissionName).filter(Boolean).join(', ')
      : '')
    || '-'

  const menuPermissions = Array.isArray(record.permissions)
    ? record.permissions.map((perm, idx) => ({
        _ROW_ID: perm.id != null ? `perm_${perm.id}` : `perm_row_${idx}_${Date.now()}`,
        ID: perm.id != null ? String(perm.id) : '',
        PERMISSION_NAME: perm.permissionName ?? '',
        PERMISSION_KEYWORD: perm.permissionKeyword ?? '',
        SORT_ORDER: perm.sortOrder != null ? String(Number(perm.sortOrder)) : String(idx + 1),
        STATUS: perm.status != null ? String(perm.status) : '1',
        IN_USE: Boolean(perm.inUse),
      }))
    : []

  const createdUserId =
    record.createdUserId ??
    record.createdByUserId ??
    record.CREATED_USER_ID ??
    ''
  const createdEmpId =
    record.createdEmpId ??
    record.createdEmployeeId ??
    record.CREATED_EMP_ID ??
    ''
  const updatedUserId =
    record.updatedUserId ??
    record.updatedByUserId ??
    record.UPDATED_USER_ID ??
    ''
  const updatedEmpId =
    record.updatedEmpId ??
    record.updatedEmployeeId ??
    record.UPDATED_EMP_ID ??
    ''

  const directCreatedEmpDisplay = formatEmployeeAuditDisplay(
    record.createdEmployeeCode ?? record.createdEmpCode ?? record.CREATED_EMPLOYEE_CODE,
    record.createdEmployeeName ?? record.createdEmpName ?? record.CREATED_EMPLOYEE_NAME,
  )
  const directUpdatedEmpDisplay = formatEmployeeAuditDisplay(
    record.updatedEmployeeCode ?? record.updatedEmpCode ?? record.UPDATED_EMPLOYEE_CODE,
    record.updatedEmployeeName ?? record.updatedEmpName ?? record.UPDATED_EMPLOYEE_NAME,
  )

  const createdUserName = resolveAuditActor(
    createdUserId,
    record.createdUserName ?? record.createdByUserName ?? record.CREATED_USER_NAME,
    userNames,
  )
  const createdEmpName = resolveAuditActor(
    createdEmpId,
    directCreatedEmpDisplay,
    employeeNames,
  )
  const updatedUserName = resolveAuditActor(
    updatedUserId,
    record.updatedUserName ?? record.updatedByUserName ?? record.UPDATED_USER_NAME,
    userNames,
  )
  const updatedEmpName = resolveAuditActor(
    updatedEmpId,
    directUpdatedEmpDisplay,
    employeeNames,
  )

  const createdDatetime =
    record.createdDatetime ??
    record.createdDateTime ??
    record.createdAt ??
    record.CREATED_DATETIME ??
    ''
  const updatedDatetime =
    record.updatedDatetime ??
    record.updatedDateTime ??
    record.updatedAt ??
    record.UPDATED_DATETIME ??
    ''

  const createdApp = record.createdApp ?? record.createdFrom ?? record.CREATED_APP ?? '-'
  const updatedApp = record.updatedApp ?? record.updatedFrom ?? record.UPDATED_APP ?? '-'
  const statusStr = record.status !== undefined && record.status !== null ? String(record.status) : '1'

  return {
    ID: record.id != null ? String(record.id) : '',
    MENU_NAME: record.menuName ?? '',
    MODULE_ID: moduleIdStr,
    MODULE_NAME: moduleName,
    IS_PARENT: String(record.isParent ?? 0),
    PARENT_MENU_ID: parentIdStr,
    PARENT_MENU_NAME: parentMenuName,
    IS_TOP_MENU: String(record.isTopMenu ?? 0),
    PERMISSION_NAME: resolvedPermissionNames,
    PERMISSION_KEYWORD: resolvedPermissionKeywords,
    MENU_PERMISSIONS: menuPermissions,
    ROUTE_NAME: record.routeName ?? '',
    SORT_ORDER: formatSortOrder(record.sortOrder),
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
    API_RECORD: record,
  }
}

export function mapMenuToApi(values, permissionRows = null) {
  const isTopMenu = String(values.IS_TOP_MENU) === '1'
  const sortOrderNum = values.SORT_ORDER !== '' && values.SORT_ORDER != null
    ? Number(values.SORT_ORDER)
    : null

  const payload = {
    menuName: values.MENU_NAME ? String(values.MENU_NAME).trim() : '',
    moduleId: values.MODULE_ID ? Number(values.MODULE_ID) : null,
    isParent: isTopMenu ? 1 : Number(values.IS_PARENT ?? 0),
    parentMenuId: !isTopMenu && values.PARENT_MENU_ID
      ? Number(values.PARENT_MENU_ID)
      : null,
    isTopMenu: isTopMenu ? 1 : 0,
    routeName: isTopMenu ? '#' : (values.ROUTE_NAME ? String(values.ROUTE_NAME).trim() : ''),
    sortOrder: sortOrderNum,
    status: values.STATUS != null ? Number(values.STATUS) : 1,
  }

  if (Array.isArray(permissionRows)) {
    payload.permissions = isTopMenu
      ? []
      : permissionRows.map((row, index) => ({
          id: row.ID ? Number(row.ID) : null,
          permissionName: String(row.PERMISSION_NAME ?? '').trim(),
          permissionKeyword: String(row.PERMISSION_KEYWORD ?? '').trim(),
          sortOrder: index + 1,
          status: row.STATUS != null ? Number(row.STATUS) : 1,
        }))
  }

  return payload
}

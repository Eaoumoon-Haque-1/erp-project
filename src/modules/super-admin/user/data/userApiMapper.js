/** @file User API-to-form mapping and date conversion. */
function dateOnly(value) {
  return value ? String(value).slice(0, 10) : ''
}

function toDateTime(value) {
  return value ? new Date(`${value}T00:00:00`).toISOString() : null
}

export function mapUserFromApi(record = {}, lookups = {}) {
  const validFrom = record.validFromDate ?? record.fromDate
  const validTo = record.validToDate ?? record.toDate
  const isAdminFlag = !(
    record.isAdmin === false
    || record.isAdmin === 0
    || String(record.isAdmin).toLowerCase() === 'false'
  )

  return {
    ID: String(record.id ?? ''),
    BG_ID: String(record.bgId ?? lookups.businessGroupId ?? ''),
    BU_ID: String(record.buId ?? ''),
    EMPLOYEE_ID: record.employeeId != null ? String(record.employeeId) : '',
    DEPT_ID: record.deptId != null ? String(record.deptId) : '',
    DESIG_ID: record.desigId != null ? String(record.desigId) : '',
    USER_NAME: record.userName ?? '',
    FULL_NAME: record.fullName ?? '',
    EMAIL: record.email ?? '',
    MOBILE_NO: record.mobileNo ?? '',
    PASSWORD: '',
    CONFIRM_PASSWORD: '',
    FROM_DATE: dateOnly(validFrom),
    TO_DATE: dateOnly(validTo),
    ROLE_ID: String(record.roleId ?? ''),
    IS_ANDROID_FIXED: String(record.isAndroidFixed ?? 0),
    ANDROID_ID: record.androidId ?? '',
    DATA_PERMISSION: isAdminFlag ? 'All Data' : (record.dataPermission === 'Own Data' ? 'Own Data' : 'All Data'),
    IS_ADMIN: isAdminFlag ? 'true' : 'false',
    IS_ADMIN_LABEL: isAdminFlag ? 'True' : 'False',
    STATUS: isAdminFlag ? '1' : String(record.status ?? 1),
    BUSINESS_UNIT_NAME:
      lookups.businessUnits?.get(String(record.buId)) || String(record.buId || ''),
    ROLE_NAME:
      lookups.roles?.get(String(record.roleId)) || String(record.roleId || ''),
    DEPARTMENT_NAME:
      lookups.departments?.get(String(record.deptId)) || String(record.deptId || '-'),
    API_RECORD: record,
  }
}

function optionalNumber(value) {
  return value === '' || value === null || value === undefined
    ? null
    : Number(value)
}

function resolveAuditActor(id, directDisplay, lookupMap) {
  const directStr = directDisplay ? String(directDisplay).trim() : ''
  if (directStr && directStr.includes(':')) {
    return directStr
  }
  if (id != null && id !== '') {
    const lookedUp = lookupMap?.get?.(String(id))
    if (lookedUp) return String(lookedUp)
  }
  if (directStr) return directStr
  if (id != null && id !== '') return String(id)
  return '-'
}

export function buildUserAuditLog(record = {}, users = [], employees = []) {
  if (!record || !record.id) return null

  const userMap = new Map(
    (Array.isArray(users) ? users : []).map((u) => [
      String(u.id ?? u.ID ?? ''),
      u.userName ?? u.user_name ?? u.USER_NAME ?? String(u.id ?? ''),
    ]),
  )
  const empMap = new Map(
    (Array.isArray(employees) ? employees : []).map((e) => {
      const code = String(e.employeeCode ?? e.employee_code ?? '').trim()
      const name = String(e.employeeName ?? e.employee_name ?? '').trim()
      const display = code && name ? `${code}: ${name}` : code || name || String(e.id ?? '')
      return [String(e.id ?? e.ID ?? ''), display]
    }),
  )

  const createdUserId = record.createdUserId != null ? String(record.createdUserId) : ''
  const createdEmpId = record.createdEmpId != null ? String(record.createdEmpId) : ''
  const updatedUserId = record.updatedUserId != null ? String(record.updatedUserId) : ''
  const updatedEmpId = record.updatedEmpId != null ? String(record.updatedEmpId) : ''

  return {
    CREATED_USER_ID: createdUserId,
    CREATED_USER_NAME: resolveAuditActor(createdUserId, record.createdUserName, userMap),
    CREATED_EMP_ID: createdEmpId,
    CREATED_EMP_NAME: resolveAuditActor(createdEmpId, record.createdEmpName, empMap),
    CREATED_DATETIME: record.createdDatetime ?? record.createdAt ?? '',
    CREATED_APP: record.createdApp ?? '-',
    UPDATED_USER_ID: updatedUserId,
    UPDATED_USER_NAME: resolveAuditActor(updatedUserId, record.updatedUserName, userMap),
    UPDATED_EMP_ID: updatedEmpId,
    UPDATED_EMP_NAME: resolveAuditActor(updatedEmpId, record.updatedEmpName, empMap),
    UPDATED_DATETIME: record.updatedDatetime ?? record.updatedAt ?? '',
    UPDATED_APP: record.updatedApp ?? '-',
    STATUS: record.status != null ? String(record.status) : '1',
  }
}

export function mapUserToApi(values, employeeSelection) {
  const isAdmin = !['false', '0'].includes(String(values.IS_ADMIN ?? 'true').toLowerCase())
  const payload = {
    bgId: Number(values.BG_ID),
    buId: Number(values.BU_ID),
    userName: values.USER_NAME,
    fullName: values.FULL_NAME,
    email: values.EMAIL,
    mobileNo: values.MOBILE_NO,
    validFromDate: toDateTime(values.FROM_DATE),
    validToDate: toDateTime(values.TO_DATE),
    roleId: Number(values.ROLE_ID),
    isAndroidFixed: Number(values.IS_ANDROID_FIXED),
    androidId: values.ANDROID_ID || null,
    dataPermission: isAdmin ? 'All Data' : (values.DATA_PERMISSION === 'Own Data' ? 'Own Data' : 'All Data'),
    isAdmin,
    status: isAdmin ? 1 : Number(values.STATUS),
  }

  if (employeeSelection !== undefined) {
    payload.employeeId = employeeSelection
      ? optionalNumber(employeeSelection.EMPL_ID ?? employeeSelection.value)
      : null
    payload.deptId = employeeSelection
      ? optionalNumber(employeeSelection.DEPT_ID ?? employeeSelection.deptId)
      : null
    payload.desigId = employeeSelection
      ? optionalNumber(employeeSelection.DESIG_ID ?? employeeSelection.desigId)
      : null
  } else if ('EMPLOYEE_ID' in values) {
    payload.employeeId = optionalNumber(values.EMPLOYEE_ID)
    if (values.DEPT_ID !== undefined) payload.deptId = optionalNumber(values.DEPT_ID)
    if (values.DESIG_ID !== undefined) payload.desigId = optionalNumber(values.DESIG_ID)
  }

  if (values.PASSWORD) payload.password = values.PASSWORD
  return payload
}

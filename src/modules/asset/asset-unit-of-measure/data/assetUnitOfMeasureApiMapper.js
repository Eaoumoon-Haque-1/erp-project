/** @file Converts Unit of Measure records between API and form fields. */
const text = (value) => (value == null ? '' : String(value))
const nullableNumber = (value) => (value === '' || value == null ? null : Number(value))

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

export function mapAssetUnitOfMeasureFromApi(
  record = {},
  userNames = new Map(),
  employeeNames = new Map(),
) {
  const createdUserId = text(
    record.createdUserId ??
      record.createdByUserId ??
      record.created_user_id ??
      record.CREATED_USER_ID ??
      record.CREATED_BY,
  )
  const createdEmpId = text(
    record.createdEmpId ??
      record.createdEmployeeId ??
      record.created_emp_id ??
      record.CREATED_EMP_ID,
  )
  const updatedUserId = text(
    record.updatedUserId ??
      record.updatedByUserId ??
      record.updated_user_id ??
      record.UPDATED_USER_ID ??
      record.UPDATED_BY,
  )
  const updatedEmpId = text(
    record.updatedEmpId ??
      record.updatedEmployeeId ??
      record.updated_emp_id ??
      record.UPDATED_EMP_ID,
  )

  const directCreatedEmpDisplay = formatEmployeeAuditDisplay(
    record.createdEmployeeCode ?? record.createdEmpCode ?? record.CREATED_EMPLOYEE_CODE,
    record.createdEmployeeName ?? record.createdEmpName ?? record.CREATED_EMPLOYEE_NAME,
  )
  const directUpdatedEmpDisplay = formatEmployeeAuditDisplay(
    record.updatedEmployeeCode ?? record.updatedEmpCode ?? record.UPDATED_EMPLOYEE_CODE,
    record.updatedEmployeeName ?? record.updatedEmpName ?? record.UPDATED_EMPLOYEE_NAME,
  )

  const createdDatetime =
    record.createdDatetime ??
    record.createdDateTime ??
    record.createdAt ??
    record.created_datetime ??
    record.CREATED_DATETIME ??
    record.CREATED_AT ??
    ''
  const updatedDatetime =
    record.updatedDatetime ??
    record.updatedDateTime ??
    record.updatedAt ??
    record.updated_datetime ??
    record.UPDATED_DATETIME ??
    record.UPDATED_AT ??
    ''

  return {
    ID: text(record.id ?? record.ID),
    BG_ID: text(record.bgId ?? record.BG_ID),
    BU_ID: text(record.buId ?? record.BU_ID),
    UNIT_NAME: record.unitName ?? record.UNIT_NAME ?? '',
    SORT_ORDER: text(record.sortOrder ?? record.SORT_ORDER),
    STATUS: text(record.status ?? record.STATUS ?? 1),
    CREATED_BY: createdUserId,
    CREATED_USER_ID: createdUserId,
    CREATED_USER_NAME: resolveAuditActor(
      createdUserId,
      record.createdUserName ?? record.createdByUserName ?? record.CREATED_USER_NAME,
      userNames,
    ),
    CREATED_EMP_ID: createdEmpId,
    CREATED_EMP_NAME: resolveAuditActor(createdEmpId, directCreatedEmpDisplay, employeeNames),
    CREATED_AT: createdDatetime,
    CREATED_DATETIME: createdDatetime,
    CREATED_APP: text(record.createdApp ?? record.createdFrom ?? record.created_app ?? record.CREATED_APP ?? ''),
    UPDATED_BY: updatedUserId,
    UPDATED_USER_ID: updatedUserId,
    UPDATED_USER_NAME: resolveAuditActor(
      updatedUserId,
      record.updatedUserName ?? record.updatedByUserName ?? record.UPDATED_USER_NAME,
      userNames,
    ),
    UPDATED_EMP_ID: updatedEmpId,
    UPDATED_EMP_NAME: resolveAuditActor(updatedEmpId, directUpdatedEmpDisplay, employeeNames),
    UPDATED_AT: updatedDatetime,
    UPDATED_DATETIME: updatedDatetime,
    UPDATED_APP: text(record.updatedApp ?? record.updatedFrom ?? record.updated_app ?? record.UPDATED_APP ?? ''),
  }
}

export function mapAssetUnitOfMeasureToApi(values, scope = {}) {
  return {
    bgId: nullableNumber(scope.bgId ?? values.BG_ID),
    buId: nullableNumber(scope.buId ?? values.BU_ID),
    unitName: values.UNIT_NAME,
    sortOrder: nullableNumber(values.SORT_ORDER),
    status: Number(values.STATUS),
  }
}

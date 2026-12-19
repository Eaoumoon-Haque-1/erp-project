/** @file Pure helpers for the frontend Employee assignment history rows. */
import { sortEmployeeHistoryRows } from './userAssignmentApiMapper'

export function localDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function applyUserStatusToEmployeeRows(rows, userStatus) {
  if (rows.length === 0) return rows
  const today = localDateString()

  return rows.map((row) => {
    if (row.IS_CURRENT !== '1') return row
    return userStatus === '0'
      ? { ...row, VALID_TO_DATE: row.VALID_TO_DATE || today, STATUS: '0' }
      : { ...row, STATUS: '1' }
  })
}

export function closeCurrentEmployee(rows, nextBusinessUnitId = '') {
  const today = localDateString()
  return rows.map((row) => (
    row.IS_CURRENT === '1'
    && (!nextBusinessUnitId || row.BU_ID !== nextBusinessUnitId)
      ? { ...row, IS_CURRENT: '0', VALID_TO_DATE: row.VALID_TO_DATE || today, STATUS: '0' }
      : row
  ))
}

export function findEmployeeAssignmentConflict(
  assignments = [],
  employeeOption,
  excludeUserId = '',
) {
  if (!employeeOption?.value) return null
  const conflict = (Array.isArray(assignments) ? assignments : []).find(
    (item) =>
      String(item?.employeeId ?? '') === String(employeeOption.value) &&
      String(item?.userId ?? '') !== String(excludeUserId || ''),
  )
  if (!conflict) return null
  const ownerLabel =
    conflict.userName || conflict.fullName || `User #${conflict.userId}`
  return `Employee "${employeeOption.label}" is already assigned to another user (${ownerLabel}).`
}

export function syncEmployeeHistoryRows(
  baseRows = [],
  selectedOption = null,
  { validFromDate = '', validToDate = '', userStatus = '1' } = {},
) {
  const activeBase = baseRows.find((r) => String(r.STATUS) === '1' || r.IS_CURRENT === '1')
  const fromDate = String(validFromDate || localDateString()).slice(0, 10)
  const toDate = String(validToDate || '').slice(0, 10)

  if (!selectedOption || !selectedOption.value) {
    return sortEmployeeHistoryRows(
      baseRows.map((row) => ({
        ...row,
        STATUS: '0',
        IS_CURRENT: '0',
      })),
    )
  }

  // Same active employee: update existing active row dates without adding a new row
  if (activeBase && String(activeBase.EMPL_ID) === String(selectedOption.value)) {
    return sortEmployeeHistoryRows(
      baseRows.map((row) =>
        row.id === activeBase.id
          ? {
              ...row,
              VALID_FROM_DATE: fromDate,
              VALID_TO_DATE: toDate,
              STATUS: '1',
              IS_CURRENT: '1',
            }
          : { ...row, STATUS: '0', IS_CURRENT: '0' },
      ),
    )
  }

  // Different (or new) employee: previous rows become Inactive, new active row inserted first
  const inactivePrevious = baseRows.map((row) => ({
    ...row,
    STATUS: '0',
    IS_CURRENT: '0',
  }))

  const newRow = {
    id: `employee-map-preview-${selectedOption.value}`,
    RAW_ID: Number.MAX_SAFE_INTEGER,
    EMPL_ID: String(selectedOption.value),
    CODE: selectedOption.code || String(selectedOption.value),
    NAME: selectedOption.name || String(selectedOption.value),
    DISPLAY_NAME:
      selectedOption.label ||
      `${selectedOption.code || selectedOption.value} : ${selectedOption.name || selectedOption.value}`,
    BG_ID: String(selectedOption.bgId ?? ''),
    BU_ID: String(selectedOption.buId ?? ''),
    DEPT_ID: String(selectedOption.deptId ?? ''),
    DESIG_ID: String(selectedOption.desigId ?? ''),
    VALID_FROM_DATE: fromDate,
    VALID_TO_DATE: toDate,
    STATUS: userStatus === '0' ? '0' : '1',
    IS_CURRENT: '1',
  }

  return sortEmployeeHistoryRows([newRow, ...inactivePrevious])
}

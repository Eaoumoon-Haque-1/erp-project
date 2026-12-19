/** @file Maps User assignment DTOs to and from UserAssignmentTabs rows. */

export function formatDateDdMmYyyy(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return '—'
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`
  }
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return raw
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}-${month}-${year}`
}

export function sortEmployeeHistoryRows(rows = []) {
  return [...rows].sort((a, b) => {
    const aActive = String(a?.STATUS) === '1' ? 1 : 0
    const bActive = String(b?.STATUS) === '1' ? 1 : 0
    if (aActive !== bActive) return bActive - aActive
    const aId = Number(a?.RAW_ID ?? a?.id ?? 0) || 0
    const bId = Number(b?.RAW_ID ?? b?.id ?? 0) || 0
    return bId - aId
  })
}

export function mapEmployeeOptions(
  records = [],
  { bgId = '', buId = '' } = {},
) {
  const cleanBgId = String(bgId ?? '').trim()
  const cleanBuId = String(buId ?? '').trim()

  return (Array.isArray(records) ? records : [])
    .filter((employee) => {
      if (Number(employee.status ?? 1) !== 1) return false
      if (cleanBgId && String(employee.bgId ?? '') !== cleanBgId) return false
      if (cleanBuId && String(employee.buId ?? '') !== cleanBuId) return false
      return true
    })
    .map((employee) => {
      const code = String(employee.employeeCode || employee.id || '').trim()
      const name = String(employee.employeeName || employee.id || '').trim()
      return {
        value: String(employee.id),
        code,
        name,
        label: code && name ? `${code} : ${name}` : name || code,
        bgId: String(employee.bgId ?? ''),
        buId: String(employee.buId ?? ''),
        deptId: String(employee.deptId ?? ''),
        desigId: String(employee.desigId ?? ''),
      }
    })
}

export function mapEmployeeHistoryFromApi(rows = []) {
  const mapped = (Array.isArray(rows) ? rows : []).map((row) => {
    const code = String(row.employeeCode || row.employeeId || '').trim()
    const name = String(row.employeeName || row.employeeId || '').trim()
    const statusStr = String(row.status ?? 0)
    const fromDate = row.validFromDate ? String(row.validFromDate).slice(0, 10) : ''
    const toDate = row.validToDate ? String(row.validToDate).slice(0, 10) : ''

    return {
      id: `employee-map-${row.id ?? `${row.employeeId}-${fromDate}`}`,
      RAW_ID: row.id != null ? Number(row.id) : 0,
      EMPL_ID: String(row.employeeId ?? ''),
      CODE: code,
      NAME: name,
      DISPLAY_NAME: code && name ? `${code} : ${name}` : name || code,
      BG_ID: String(row.bgId ?? ''),
      BU_ID: String(row.buId ?? ''),
      DEPT_ID: String(row.deptId ?? ''),
      DESIG_ID: String(row.desigId ?? ''),
      VALID_FROM_DATE: fromDate,
      VALID_TO_DATE: toDate,
      STATUS: statusStr,
      IS_CURRENT: statusStr === '1' ? '1' : '0',
    }
  })

  return sortEmployeeHistoryRows(mapped)
}

export function mapAssignedBusinessUnits(dto, unitNames = new Map()) {
  return (dto?.businessUnits || []).map((row) => ({
    id: String(row.id ?? `business-unit-${row.buId}`),
    MAPPING_ID: row.id == null ? null : String(row.id),
    BU_ID: String(row.buId),
    NAME: unitNames.get(String(row.buId)) || String(row.buId),
    STATUS: String(row.status ?? 1),
  }))
}

export function mapBusinessUnitAssignmentsToApi(userId, bgId, rows = []) {
  return {
    userId: Number(userId),
    bgId: Number(bgId),
    businessUnits: rows.map((row) => ({
      id: row.MAPPING_ID ? Number(row.MAPPING_ID) : null,
      buId: Number(row.BU_ID),
      status: Number(row.STATUS),
    })),
  }
}

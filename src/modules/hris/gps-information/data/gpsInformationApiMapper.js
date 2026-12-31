/** @file Data mapper for GPS Information between API and UI state. */
import { extractAuditLog } from '../../components/AttendanceCrudShared'

export function mapGpsInformationFromApi(
  record = {},
  userNames = new Map(),
  employeeNames = new Map(),
) {
  if (!record) return null

  const auditLog = extractAuditLog(record, userNames, employeeNames)

  return {
    ID: String(record.id ?? ''),
    BG_ID: record.bgId != null ? String(record.bgId) : '',
    BU_ID: record.buId != null ? String(record.buId) : '',
    GROUP_NAME: record.groupName ?? '',
    BUSINESS_UNIT: record.businessUnitName ?? '',
    LOCATION_NAME: record.locationName ?? '',
    LATITUDE: record.latitude == null ? '' : String(record.latitude),
    LONGITUDE: record.longitude == null ? '' : String(record.longitude),
    STATUS: auditLog.STATUS,
    IN_USE: Boolean(record.inUse),
    AUDIT_LOG: auditLog,
  }
}

export function mapGpsInformationToApi(values, originalRecord = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : (originalRecord?.bgId ?? 1),
    buId: values.BU_ID ? Number(values.BU_ID) : (originalRecord?.buId ?? 1),
    locationName: String(values.LOCATION_NAME ?? '').trim(),
    latitude: Number(values.LATITUDE),
    longitude: Number(values.LONGITUDE),
    status: values.STATUS !== undefined && values.STATUS !== null ? Number(values.STATUS) : 1,
  }
}

/** @file Data mapper for WiFi Information between API and UI state. */
import { extractAuditLog } from '../../components/AttendanceCrudShared'
import { normalizeMacAddress } from '../validation/wifiInformationValidation'

export function mapWifiInformationFromApi(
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
    WIFI_NAME: record.wifiName ?? '',
    MAC_ADDRESS: record.macAddress ?? '',
    STATUS: auditLog.STATUS,
    IN_USE: Boolean(record.inUse),
    AUDIT_LOG: auditLog,
  }
}

export function mapWifiInformationToApi(values, originalRecord = null) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : (originalRecord?.bgId ?? 1),
    buId: values.BU_ID ? Number(values.BU_ID) : (originalRecord?.buId ?? 1),
    wifiName: String(values.WIFI_NAME ?? '').trim(),
    macAddress: normalizeMacAddress(values.MAC_ADDRESS),
    status: values.STATUS !== undefined && values.STATUS !== null ? Number(values.STATUS) : 1,
  }
}

/**
 * @file Validation schema and constants for WiFi Information (HR_WIFI_INFORMATION).
 */
export const WIFI_INFORMATION_TABLE = 'HR_WIFI_INFORMATION'

export const MAC_ADDRESS_REGEX = /^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/

export const normalizeMacAddress = (value) =>
  String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/-/g, ':')

export const initialWifiInformationValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  WIFI_NAME: '',
  MAC_ADDRESS: '',
  STATUS: '1',
}

export function validateWifiInformation(values) {
  const normalizedValues = {
    ...values,
    BG_ID: String(values.BG_ID ?? '').trim(),
    BU_ID: String(values.BU_ID ?? '').trim(),
    WIFI_NAME: String(values.WIFI_NAME ?? '').trim(),
    MAC_ADDRESS: normalizeMacAddress(values.MAC_ADDRESS),
    STATUS: String(values.STATUS ?? '1') === '0' ? '0' : '1',
  }

  const errors = {}

  if (!normalizedValues.WIFI_NAME) {
    errors.WIFI_NAME = 'WiFi Name is required.'
  } else if (normalizedValues.WIFI_NAME.length < 2) {
    errors.WIFI_NAME = 'WiFi Name must be at least 2 characters.'
  } else if (normalizedValues.WIFI_NAME.length > 100) {
    errors.WIFI_NAME = 'WiFi Name must not exceed 100 characters.'
  }

  if (!normalizedValues.MAC_ADDRESS) {
    errors.MAC_ADDRESS = 'MAC Address is required.'
  } else if (!MAC_ADDRESS_REGEX.test(normalizedValues.MAC_ADDRESS)) {
    errors.MAC_ADDRESS = 'Invalid MAC address. Use format AA:BB:CC:DD:EE:FF.'
  }

  return {
    values: normalizedValues,
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

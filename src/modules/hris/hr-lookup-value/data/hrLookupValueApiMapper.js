/** @file Converts HR Lookup Value records between API and form field names. */
export function mapHrLookupValueFromApi(record = {}) {
  return {
    ID: String(record.id ?? ''),
    BG_ID: String(record.bgId ?? ''),
    BU_ID: String(record.buId ?? ''),
    TYPE_NAME_ID: String(record.typeNameId ?? record.typeId ?? ''),
    TYPE_CODE: record.typeCode ?? '',
    VALUE: record.value ?? '',
    VALUE_CODE: record.valueCode ?? '',
    NOTE: record.note ?? '',
    SORT_ORDER: record.sortOrder == null ? '' : String(record.sortOrder),
    STATUS: String(record.status ?? 1),
  }
}

export function mapHrLookupValueToApi(values) {
  return {
    bgId: Number(values.BG_ID),
    ...(values.BU_ID ? { buId: Number(values.BU_ID) } : {}),
    typeNameId: Number(values.TYPE_NAME_ID),
    typeCode: values.TYPE_CODE || null,
    value: values.VALUE,
    valueCode: values.VALUE_CODE || null,
    note: values.NOTE || null,
    sortOrder: values.SORT_ORDER === '' ? null : Number(values.SORT_ORDER),
    status: Number(values.STATUS),
  }
}

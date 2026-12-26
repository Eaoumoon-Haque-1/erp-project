/** @file Converts HR Education Level records between API and form field names. */
export function mapHrEduLevelFromApi(record = {}) {
  return {
    ID: String(record.id ?? ''),
    EDU_LEVEL_NAME: record.eduLevelName ?? record.levelOfEdu ?? '',
    SHORT_NAME: record.shortName ?? '',
    SORT_ORDER: record.sortOrder == null ? '' : String(record.sortOrder),
    STATUS: String(record.status ?? 1),
  }
}

export function mapHrEduLevelToApi(values) {
  return {
    eduLevelName: values.EDU_LEVEL_NAME,
    shortName: values.SHORT_NAME || null,
    sortOrder: values.SORT_ORDER === '' ? null : Number(values.SORT_ORDER),
    status: Number(values.STATUS),
  }
}

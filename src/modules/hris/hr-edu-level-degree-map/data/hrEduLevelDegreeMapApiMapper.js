/** @file Converts HrEduLevelDegreeMap API records to and from form field names. */
export function mapHrEduLevelDegreeMapFromApi(record = {}, levelNames = new Map()) {
  const levelId = record.hrEduLevelId ?? record.levelOfEduId ?? ''
  return {
    ID: String(record.id ?? ''),
    HR_EDU_LEVEL_ID: String(levelId),
    HR_EDU_LEVEL_NAME: levelNames.get(String(levelId)) || '',
    DEGREE_NAME: record.degreeName ?? '',
    SHORT_NAME: record.shortName ?? '',
    SORT_ORDER: record.sortOrder == null ? '' : String(record.sortOrder),
    STATUS: String(record.status ?? 1),
  }
}

export function mapHrEduLevelDegreeMapToApi(values) {
  return {
    hrEduLevelId: Number(values.HR_EDU_LEVEL_ID),
    degreeName: values.DEGREE_NAME,
    shortName: values.SHORT_NAME || null,
    sortOrder: values.SORT_ORDER === '' ? null : Number(values.SORT_ORDER),
    status: Number(values.STATUS),
  }
}

/** @file Loads real Business Unit and HR lookup options for Office Calendar. */
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { hrLookupTypesApi } from '../../hr-lookup-type/api/hrLookupTypeApi'
import { hrLookupValuesApi } from '../../hr-lookup-value/api/hrLookupValueApi'

const EVENT_TYPE_CODE = 'AET'

const normalized = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

function isEventLookupTypeCode(type) {
  return String(type?.typeCode ?? type?.code ?? '').trim().toUpperCase() === EVENT_TYPE_CODE
}

function isCalendarEventType(type) {
  if (isEventLookupTypeCode(type)) return true
  const names = [normalized(type?.typeName), normalized(type?.typeCode ?? type?.code)]
  return names.some((name) => (
    name === 'eventtype'
    || name.includes('calendarevent')
    || name.includes('calenderevent')
    || ((name.includes('calendar') || name.includes('calender')) && name.includes('day'))
  ))
}

function sortLookupValues(values = []) {
  return [...values].sort((a, b) => (
    Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)
    || Number(a.id ?? 0) - Number(b.id ?? 0)
  ))
}

/**
 * Return active Event Type values (from hr_lookup_type type_code = 'AET' -> hr_lookup_value)
 * matching the selected Business Unit(s) or Business Group(s), falling back to session scope
 * so the dropdown is populated before a Business Unit is chosen on the create form.
 */
export function getOfficeCalendarEventTypeOptions(
  references,
  selectedBusinessUnitIds = [],
  includeValueIds = [],
) {
  if (!references) return []

  const unitList = Array.isArray(selectedBusinessUnitIds)
    ? selectedBusinessUnitIds
    : selectedBusinessUnitIds
      ? [selectedBusinessUnitIds]
      : []
  const selectedUnitIds = new Set(unitList.map(String).filter(Boolean))
  const includedIds = new Set(
    (Array.isArray(includeValueIds) ? includeValueIds : [includeValueIds])
      .map(String)
      .filter(Boolean),
  )

  const candidates = references.eventTypes.filter(
    (value) => String(value.status ?? 1) === '1' || includedIds.has(String(value.id)),
  )

  let scoped = []
  if (selectedUnitIds.size > 0) {
    const buExact = candidates.filter((value) => selectedUnitIds.has(String(value.buId ?? '')))
    if (buExact.length > 0) {
      scoped = buExact
    } else {
      const selectedGroupIds = new Set(
        references.businessUnits
          .filter((unit) => selectedUnitIds.has(String(unit.id)))
          .map((unit) => String(unit.bgId ?? ''))
          .filter(Boolean),
      )
      scoped = candidates.filter((value) => selectedGroupIds.has(String(value.bgId ?? '')))
    }
  } else {
    const byDefaultBu = references.defaultBuId
      ? candidates.filter((value) => String(value.buId ?? '') === String(references.defaultBuId))
      : []
    const byDefaultBg = references.defaultBgId
      ? candidates.filter((value) => String(value.bgId ?? '') === String(references.defaultBgId))
      : []
    scoped = byDefaultBu.length > 0
      ? byDefaultBu
      : byDefaultBg.length > 0
        ? byDefaultBg
        : candidates
  }

  const deduped = new Map()
  for (const value of sortLookupValues(scoped)) {
    const key = String(value.id)
    if (!deduped.has(key)) {
      deduped.set(key, {
        value: key,
        label: value.value,
      })
    }
  }
  return Array.from(deduped.values())
}

export async function loadOfficeCalendarReferences(options = {}) {
  const hasBgScope = Object.prototype.hasOwnProperty.call(options, 'bgId')
  const cleanBgId = String(options.bgId ?? '').trim()
  const cleanBuId = String(options.buId ?? '').trim()

  const [rawBusinessUnits, rawLookupTypes] = await Promise.all([
    businessUnitsApi.list(),
    hrLookupTypesApi.list(),
  ])

  const businessUnits = (Array.isArray(rawBusinessUnits) ? rawBusinessUnits : []).filter((unit) => {
    if (!hasBgScope) return true
    if (!cleanBgId) return false
    return String(unit.bgId ?? '') === cleanBgId
  })

  const lookupTypes = (Array.isArray(rawLookupTypes) ? rawLookupTypes : []).filter(
    (type) => String(type.status ?? 1) === '1',
  )

  const aetTypes = lookupTypes.filter(isEventLookupTypeCode)
  const allMatchingTypes = aetTypes.length > 0 ? aetTypes : lookupTypes.filter(isCalendarEventType)
  const scopedTypes = hasBgScope && cleanBgId
    ? allMatchingTypes.filter((type) => String(type.bgId ?? '') === cleanBgId)
    : allMatchingTypes
  const eventLookupTypes = scopedTypes.length > 0 ? scopedTypes : allMatchingTypes

  const valueBatches = await Promise.all(
    eventLookupTypes.map((type) =>
      hrLookupValuesApi
        .list({ typeNameId: type.id })
        .catch(() => (Array.isArray(type.lookupValues) ? type.lookupValues : [])),
    ),
  )

  const eventTypesMap = new Map()
  valueBatches.flat().forEach((val) => {
    if (val?.id != null) {
      eventTypesMap.set(String(val.id), val)
    }
  })
  const eventTypes = sortLookupValues(Array.from(eventTypesMap.values()))

  return {
    defaultBgId: cleanBgId,
    defaultBuId: cleanBuId,
    businessUnits,
    eventTypes,
    businessUnitOptions: businessUnits
      .filter((unit) => String(unit.status ?? 1) === '1')
      .map((unit) => ({ value: String(unit.id), label: unit.businessUnit })),
    businessUnitNames: new Map(
      businessUnits.map((unit) => [String(unit.id), unit.businessUnit]),
    ),
    eventTypeNames: new Map(
      eventTypes.map((value) => [String(value.id), value.value]),
    ),
  }
}

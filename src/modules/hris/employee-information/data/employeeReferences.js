/** @file Loads API-backed dropdown references without changing the Employee form layout. */
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { departmentsApi } from '../../department/api/departmentApi'
import { hrEduLevelDegreeMapsApi } from '../../hr-edu-level-degree-map/api/hrEduLevelDegreeMapApi'
import { designationDepartmentMappingsApi } from '../../designation-department-mapping/api/designationDepartmentMappingApi'
import { designationsApi } from '../../designation/api/designationApi'
import { hrGlobalSettingsApi } from '../../hr-global-settings/api/hrGlobalSettingsApi'
import { hrLookupTypesApi } from '../../hr-lookup-type/api/hrLookupTypeApi'
import { hrLookupValuesApi } from '../../hr-lookup-value/api/hrLookupValueApi'
import { hrEduLevelsApi } from '../../hr-edu-level/api/hrEduLevelApi'
import { shiftsApi } from '../../shift/api/shiftApi'
import { employeesApi } from '../api/employeeApi'
import {
  bloodGroupOptions as fixedBloodGroupOptions,
  genderOptions as fixedGenderOptions,
  religionOptions as fixedReligionOptions,
  toSelectOptions,
} from './employeeOptions'

const normalized = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
const active = (item) => String(item.status ?? 1) === '1'
const option = (value, label, extra = {}) => ({ value: String(value), label: label || String(value), ...extra })

const lookupAliases = {
  nationalityOptions: { codes: ['nn'], aliases: ['nationality', 'nationalities'] },
  disabilityTypeOptions: { codes: ['dt'], aliases: ['disabilitytype', 'disabilitytypes'] },
  countryOptions: { codes: ['cn'], aliases: ['country', 'countries'] },
}

function matchesLookupType(type, { codes = [], aliases = [] }) {
  const code = normalized(type.typeCode ?? type.code)
  if (code) {
    return codes.includes(code)
  }
  return aliases.includes(normalized(type.typeName))
}

function lookupOptions(types, values, config) {
  const matchedTypes = types.filter((type) => active(type) && matchesLookupType(type, config))
  const typeById = new Map(matchedTypes.map((type) => [String(type.id), type]))
  return values
    .filter((value) => {
      const parentType = typeById.get(String(value.typeNameId ?? value.typeId))
      if (!parentType || !active(value)) return false
      if (parentType.bgId != null && value.bgId != null && String(value.bgId) !== String(parentType.bgId)) {
        return false
      }
      if (parentType.buId != null && value.buId != null && String(value.buId) !== String(parentType.buId)) {
        return false
      }
      return true
    })
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
    .map((value) => {
      const parentType = typeById.get(String(value.typeNameId ?? value.typeId))
      return option(value.id, value.value, {
        bgId: String(value.bgId ?? parentType?.bgId ?? ''),
        buId: String(value.buId ?? parentType?.buId ?? ''),
      })
    })
}

function mappedBusinessUnitOptions(
  masters,
  mappings,
  mappingIdKey,
  labelKey,
  dependency = null,
) {
  const masterById = new Map(
    masters.filter(active).map((master) => [String(master.id), master]),
  )
  const uniqueOptions = new Map()

  mappings.filter(active).forEach((mapping) => {
    const master = masterById.get(String(mapping[mappingIdKey]))
    if (!master || mapping.buId == null) return

    const businessUnitId = String(mapping.buId)
    const value = String(master.id)
    const dependencyValue = dependency
      ? String(mapping[dependency.mappingKey] ?? '')
      : ''
    uniqueOptions.set(`${businessUnitId}:${dependencyValue}:${value}`, option(
      value,
      master[labelKey],
      {
        bgId: String(mapping.bgId ?? master.bgId ?? ''),
        businessUnitId,
        ...(dependency ? { [dependency.optionKey]: dependencyValue } : {}),
      },
    ))
  })

  return [...uniqueOptions.values()]
}

export async function loadEmployeeReferences({ bgId = '', buId = '' } = {}) {
  const cleanBgId = String(bgId ?? '').trim()
  const cleanBuId = String(buId ?? '').trim()
  const scopeParams = {}
  if (cleanBgId) scopeParams.bgId = cleanBgId
  if (cleanBuId) scopeParams.buId = cleanBuId
  const listParams = Object.keys(scopeParams).length > 0 ? scopeParams : undefined

  const [
    rawBusinessUnits, rawDepartments, rawDesignations, rawDepartmentDesignationMappings,
    rawEmploymentTypes, rawShifts, rawEmployees, levels, degrees, rawLookupTypes,
  ] = await Promise.all([
    businessUnitsApi.list(),
    departmentsApi.list(listParams),
    designationsApi.list(listParams),
    designationDepartmentMappingsApi.list(listParams),
    hrGlobalSettingsApi.list(listParams),
    shiftsApi.list(cleanBuId || undefined),
    employeesApi.list(cleanBgId && cleanBuId ? { ...scopeParams, scoped: true } : listParams),
    hrEduLevelsApi.list(),
    hrEduLevelDegreeMapsApi.list(),
    hrLookupTypesApi.list({
      ...(cleanBgId ? { bgId: cleanBgId } : {}),
      ...(cleanBuId ? { buId: cleanBuId } : {}),
      status: 1,
    }),
  ])

  const matchesScope = (item) => {
    if (cleanBgId && item?.bgId != null && String(item.bgId) !== cleanBgId) return false
    if (cleanBuId && item?.buId != null && String(item.buId) !== cleanBuId) return false
    return true
  }

  const businessUnits = (Array.isArray(rawBusinessUnits) ? rawBusinessUnits : []).filter((unit) => {
    if (cleanBgId && String(unit.bgId ?? '') !== cleanBgId) return false
    if (cleanBuId && String(unit.id ?? '') !== cleanBuId) return false
    return true
  })
  const departments = (Array.isArray(rawDepartments) ? rawDepartments : []).filter(matchesScope)
  const designations = (Array.isArray(rawDesignations) ? rawDesignations : []).filter(matchesScope)
  const departmentDesignationMappings = (Array.isArray(rawDepartmentDesignationMappings)
    ? rawDepartmentDesignationMappings
    : []).filter(matchesScope)
  const employmentTypes = (Array.isArray(rawEmploymentTypes) ? rawEmploymentTypes : []).filter(matchesScope)
  const shifts = (Array.isArray(rawShifts) ? rawShifts : []).filter(matchesScope)
  const employees = (Array.isArray(rawEmployees) ? rawEmployees : []).filter(matchesScope)

  const lookupTypes = (Array.isArray(rawLookupTypes) ? rawLookupTypes : []).filter(
    (type) => active(type) && matchesScope(type),
  )
  const relevantLookupTypes = lookupTypes.filter((type) => (
    Object.values(lookupAliases).some((config) => matchesLookupType(type, config))
  ))
  const embeddedValues = relevantLookupTypes.flatMap((type) => (
    (Array.isArray(type.lookupValues) ? type.lookupValues : [])
      .filter((value) => active(value) && matchesScope(value))
      .map((value) => ({
        ...value,
        typeNameId: value.typeNameId ?? value.typeId ?? type.id,
        bgId: value.bgId ?? type.bgId,
        buId: value.buId ?? type.buId,
      }))
  ))
  const missingTypes = relevantLookupTypes.filter(
    (type) => !Array.isArray(type.lookupValues),
  )
  const fallbackValueBatches = await Promise.all(missingTypes.map((type) => (
    hrLookupValuesApi
      .list({
        businessGroupId: cleanBgId || type.bgId,
        typeNameId: type.id,
      })
      .then((rows) => (Array.isArray(rows) ? rows : [])
        .filter((value) => active(value) && matchesScope(value))
        .map((value) => ({
          ...value,
          typeNameId: value.typeNameId ?? value.typeId ?? type.id,
          bgId: value.bgId ?? type.bgId,
          buId: value.buId ?? type.buId,
        })))
      .catch(() => [])
  )))
  const lookupValues = [...new Map(
    [...embeddedValues, ...fallbackValueBatches.flat()].map((value) => [String(value.id), value]),
  ).values()]

  const references = {
    businessUnits,
    departments,
    designations,
    departmentDesignationMappings,
    employmentTypes,
    shifts,
    employees,
    levels,
    degrees,
    lookupTypes,
    lookupValues,
  }

  const options = {
    businessUnitOptions: businessUnits.filter(active).map((item) => option(item.id, item.businessUnit, { bgId: String(item.bgId ?? '') })),
    departmentOptions: mappedBusinessUnitOptions(
      departments,
      departmentDesignationMappings,
      'deptId',
      'departmentName',
    ),
    designationOptions: mappedBusinessUnitOptions(
      designations,
      departmentDesignationMappings,
      'desigId',
      'designationName',
      { mappingKey: 'deptId', optionKey: 'departmentId' },
    ),
    genderOptions: toSelectOptions(fixedGenderOptions),
    religionOptions: toSelectOptions(fixedReligionOptions),
    bloodGroupOptions: toSelectOptions(fixedBloodGroupOptions),
    employmentTypeOptions: employmentTypes
      .filter((item) => {
        if (!active(item)) return false
        const cat = String(item.category ?? '').trim().toUpperCase()
        const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
        return !item.category || cat === 'ET' || cat === 'EMPLOYEE TYPE' || catCode === 'ET'
      })
      .map((item) => option(item.id, item.categoryValue, {
        bgId: String(item.bgId ?? ''),
        buId: String(item.buId ?? ''),
      })),
    workScheduleOptions: employmentTypes
      .filter((item) => {
        if (!active(item)) return false
        const cat = String(item.category ?? '').trim().toUpperCase()
        const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
        return cat === 'WS' || cat === 'WORK SCHEDULE' || catCode === 'WS'
      })
      .map((item) => option(item.id, item.categoryValue, {
        bgId: String(item.bgId ?? ''),
        buId: String(item.buId ?? ''),
      })),
    probationStatusOptions: employmentTypes
      .filter((item) => {
        if (!active(item)) return false
        const cat = String(item.category ?? '').trim().toUpperCase()
        const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
        return cat === 'PS' || cat === 'PROBATION STATUS' || catCode === 'PS'
      })
      .map((item) => option(item.id, item.categoryValue, {
        bgId: String(item.bgId ?? ''),
        buId: String(item.buId ?? ''),
      })),
    employmentStatusOptions: employmentTypes
      .filter((item) => {
        if (!active(item)) return false
        const cat = String(item.category ?? '').trim().toUpperCase()
        const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
        return cat === 'ES' || cat === 'EMPLOYMENT STATUS' || catCode === 'ES'
      })
      .map((item) => option(item.id, item.categoryValue, {
        bgId: String(item.bgId ?? ''),
        buId: String(item.buId ?? ''),
        isDateFieldRequired: Boolean(item.isDateFieldRequired),
        dateFieldLabel: item.dateFieldLabel || '',
      })),
    shiftOptions: shifts.filter(active).map((item) => option(item.id, item.shiftTitle, {
      bgId: String(item.bgId ?? ''),
      businessUnitId: String(item.buId ?? ''),
    })),
    reportingOfficerOptions: employees.filter(active).map((item) => {
      const employeeCode = String(item.employeeCode ?? '').trim()
      const employeeName = String(item.employeeName ?? '').trim()
      const label = employeeCode && employeeName
        ? `${employeeCode}: ${employeeName}`
        : (employeeName || employeeCode || String(item.id))
      return {
        value: String(item.id),
        code: employeeCode,
        employeeId: employeeCode,
        name: employeeName,
        label,
        department: departments.find((department) => String(department.id) === String(item.deptId))?.departmentName ?? '',
        designation: designations.find((designation) => String(designation.id) === String(item.desigId))?.designationName ?? '',
        bgId: String(item.bgId ?? ''),
        buId: String(item.buId ?? ''),
      }
    }),
    educationLevelOptions: levels.filter(active).map((item) => option(item.id, item.eduLevelName ?? item.levelOfEdu)),
    degreeTitleOptions: degrees.filter(active).map((item) => option(item.id, item.degreeName, { levelOfEducationId: String(item.hrEduLevelId ?? item.levelOfEduId ?? '') })),
  }

  Object.entries(lookupAliases).forEach(([key, config]) => {
    options[key] = lookupOptions(lookupTypes, lookupValues, config)
  })

  return { references, options }
}

export function createEmployeeReferenceNames(references = {}) {
  const toMap = (records = [], labelKey) => new Map(records.map((item) => [String(item.id), item[labelKey] ?? '']))
  const employmentStatusNames = new Map(
    (references.employmentTypes || [])
      .filter((item) => {
        const cat = String(item.category ?? '').trim().toUpperCase()
        const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
        return cat === 'ES' || cat === 'EMPLOYMENT STATUS' || catCode === 'ES'
      })
      .map((item) => [String(item.id), item.categoryValue ?? '']),
  )
  return {
    businessUnits: toMap(references.businessUnits, 'businessUnit'),
    departments: toMap(references.departments, 'departmentName'),
    designations: toMap(references.designations, 'designationName'),
    employmentTypes: toMap(references.employmentTypes, 'categoryValue'),
    employmentStatuses: employmentStatusNames,
    shifts: toMap(references.shifts, 'shiftTitle'),
    levels: toMap(references.levels, 'eduLevelName'),
    employees: toMap(references.employees, 'employeeName'),
    lookupValues: toMap(references.lookupValues, 'value'),
  }
}

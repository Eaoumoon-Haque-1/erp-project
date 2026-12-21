/** @file Loads API-backed dropdown references without changing the Employee form layout. */
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { departmentsApi } from '../../department/api/departmentApi'
import { degreesApi } from '../../degree-education-mapping/api/degreeApi'
import { designationDepartmentMappingsApi } from '../../designation-department-mapping/api/designationDepartmentMappingApi'
import { designationsApi } from '../../designation/api/designationApi'
import { employmentStatusesApi } from '../../employment-status/api/employmentStatusApi'
import { employmentTypesApi } from '../../employment-type/api/employmentTypeApi'
import { hrLookupTypesApi } from '../../hr-lookup-type/api/hrLookupTypeApi'
import { hrLookupValuesApi } from '../../hr-lookup-value/api/hrLookupValueApi'
import { levelOfEducationsApi } from '../../level-of-education/api/levelOfEducationApi'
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
  nationalityOptions: ['nationality', 'nationalities'],
  disabilityTypeOptions: ['disabilitytype'],
  countryOptions: ['country', 'countries'],
}

function lookupOptions(types, values, aliases) {
  const typeIds = new Set(types
    .filter((type) => (
      aliases.includes(normalized(type.typeCode ?? type.code))
      || aliases.includes(normalized(type.typeName))
    ))
    .map((type) => String(type.id)))
  return values
    .filter((value) => typeIds.has(String(value.typeNameId ?? value.typeId)) && active(value))
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
    .map((value) => option(value.id, value.value, { bgId: String(value.bgId ?? '') }))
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
    rawEmploymentTypes, rawEmploymentStatuses, rawShifts, rawEmployees, levels, degrees, lookupTypes,
  ] = await Promise.all([
    businessUnitsApi.list(),
    departmentsApi.list(listParams),
    designationsApi.list(listParams),
    designationDepartmentMappingsApi.list(listParams),
    employmentTypesApi.list(listParams),
    employmentStatusesApi.list(cleanBuId || undefined),
    shiftsApi.list(cleanBuId || undefined),
    employeesApi.list(listParams),
    levelOfEducationsApi.list(),
    degreesApi.list(),
    hrLookupTypesApi.list(),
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
  const employmentStatuses = (Array.isArray(rawEmploymentStatuses) ? rawEmploymentStatuses : []).filter(matchesScope)
  const shifts = (Array.isArray(rawShifts) ? rawShifts : []).filter(matchesScope)
  const employees = (Array.isArray(rawEmployees) ? rawEmployees : []).filter(matchesScope)

  const relevantLookupTypes = lookupTypes.filter((type) => (
    Object.values(lookupAliases).some((aliases) => (
      aliases.includes(normalized(type.typeCode ?? type.code)) || aliases.includes(normalized(type.typeName))
    ))
  ))
  const businessGroupIds = cleanBgId
    ? [cleanBgId]
    : [...new Set(businessUnits.map((unit) => String(unit.bgId ?? '')).filter(Boolean))]
  const lookupRequests = relevantLookupTypes.flatMap((type) => {
    const typeCode = String(type.typeCode ?? type.code ?? '').trim()
    if (!typeCode) return []
    return businessGroupIds.map((businessGroupId) => ({ type, typeCode, businessGroupId }))
  })
  const lookupValueBatches = await Promise.all(lookupRequests.map(
    ({ typeCode, businessGroupId }) => (
      hrLookupValuesApi.getByTypeCode(typeCode, { businessGroupId, activeOnly: true })
    ),
  ))
  const lookupValues = [...new Map(
    lookupValueBatches.flatMap((batch, index) => batch.map((value) => ({
      ...value,
      typeNameId: value.typeNameId ?? value.typeId ?? lookupRequests[index].type.id,
      bgId: value.bgId ?? lookupRequests[index].businessGroupId,
    }))).map((value) => [String(value.id), value]),
  ).values()]

  const references = {
    businessUnits,
    departments,
    designations,
    departmentDesignationMappings,
    employmentTypes,
    employmentStatuses,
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
      .map((item) => option(item.id, item.typeName, {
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
      .map((item) => option(item.id, item.typeName, {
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
      .map((item) => option(item.id, item.typeName, {
        bgId: String(item.bgId ?? ''),
        buId: String(item.buId ?? ''),
      })),
    employmentStatusOptions: (() => {
      const esFromTypes = employmentTypes
        .filter((item) => {
          if (!active(item)) return false
          const cat = String(item.category ?? '').trim().toUpperCase()
          const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
          return cat === 'ES' || cat === 'EMPLOYMENT STATUS' || catCode === 'ES'
        })
        .map((item) => option(item.id, item.typeName, {
          bgId: String(item.bgId ?? ''),
          buId: String(item.buId ?? ''),
          isDateFieldRequired: Boolean(item.isDateFieldRequired),
          dateFieldLabel: item.dateFieldLabel || '',
        }))
      if (esFromTypes.length > 0) return esFromTypes
      return employmentStatuses
        .filter(active)
        .map((item) => option(item.id, item.statusName, {
          bgId: String(item.bgId ?? ''),
          buId: String(item.buId ?? ''),
          isDateFieldRequired: false,
        }))
    })(),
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
    educationLevelOptions: levels.filter(active).map((item) => option(item.id, item.levelOfEdu)),
    degreeTitleOptions: degrees.filter(active).map((item) => option(item.id, item.degreeName, { levelOfEducationId: String(item.levelOfEduId ?? '') })),
  }

  Object.entries(lookupAliases).forEach(([key, aliases]) => {
    options[key] = lookupOptions(lookupTypes, lookupValues, aliases)
  })

  return { references, options }
}

export function createEmployeeReferenceNames(references = {}) {
  const toMap = (records = [], labelKey) => new Map(records.map((item) => [String(item.id), item[labelKey] ?? '']))
  const employmentStatusNames = new Map([
    ...(references.employmentStatuses || []).map((item) => [String(item.id), item.statusName ?? '']),
    ...(references.employmentTypes || [])
      .filter((item) => {
        const cat = String(item.category ?? '').trim().toUpperCase()
        const catCode = String(item.categoryCode ?? '').trim().toUpperCase()
        return cat === 'ES' || cat === 'EMPLOYMENT STATUS' || catCode === 'ES'
      })
      .map((item) => [String(item.id), item.typeName ?? '']),
  ])
  return {
    businessUnits: toMap(references.businessUnits, 'businessUnit'),
    departments: toMap(references.departments, 'departmentName'),
    designations: toMap(references.designations, 'designationName'),
    employmentTypes: toMap(references.employmentTypes, 'typeName'),
    employmentStatuses: employmentStatusNames,
    shifts: toMap(references.shifts, 'shiftTitle'),
    levels: toMap(references.levels, 'levelOfEdu'),
    employees: toMap(references.employees, 'employeeName'),
    lookupValues: toMap(references.lookupValues, 'value'),
  }
}

/**
 * @file Loads Active Department and Designation options matching logged-in user's bg_id and bu_id.
 * Excludes Designations that are already mapped to the selected Department.
 */
import { useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import { showError } from '../../../../components/shared/actionAlerts'
import { departmentsApi } from '../../department/api/departmentApi'
import { designationsApi } from '../../designation/api/designationApi'
import { designationDepartmentMappingsApi } from '../api/designationDepartmentMappingApi'

export default function useDesignationDepartmentMappingOptions(
  { bgId = '', buId = '', deptId = '', excludeMappingId = '' } = {},
  preserve = {},
) {
  const [departments, setDepartments] = useState([])
  const [designations, setDesignations] = useState([])
  const [existingMappings, setExistingMappings] = useState([])
  const [optionsLoading, setOptionsLoading] = useState(true)

  useEffect(() => {
    let active = true
    setOptionsLoading(true)

    const params = {}
    if (bgId) params.bgId = bgId
    if (buId) params.buId = buId

    Promise.all([
      departmentsApi.list(params),
      designationsApi.list(params),
      designationDepartmentMappingsApi.list(params).catch(() => []),
    ])
      .then(([deptRecords, desigRecords, mapRecords]) => {
        if (!active) return
        const depts = Array.isArray(deptRecords)
          ? deptRecords
          : deptRecords?.content || deptRecords?.data || []
        const desigs = Array.isArray(desigRecords)
          ? desigRecords
          : desigRecords?.content || desigRecords?.data || []
        const maps = Array.isArray(mapRecords)
          ? mapRecords
          : mapRecords?.content || mapRecords?.data || []
        setDepartments(depts)
        setDesignations(desigs)
        setExistingMappings(maps)
      })
      .catch((error) => {
        if (active) {
          showError(getApiErrorMessage(error, 'Unable to load Department and Designation options.'))
        }
      })
      .finally(() => {
        if (active) setOptionsLoading(false)
      })

    return () => {
      active = false
    }
  }, [bgId, buId])

  const departmentOptions = useMemo(() => {
    return departments
      .filter((row) => {
        const matchesBg = !bgId || String(row.bgId ?? '') === String(bgId)
        const matchesBu = !buId || String(row.buId ?? '') === String(buId)
        const isActive = String(row.status ?? 1) === '1'
        const isPreserved =
          preserve?.DEPT_ID && String(row.id) === String(preserve.DEPT_ID)
        return matchesBg && matchesBu && (isActive || isPreserved)
      })
      .sort((a, b) => {
        const ao = Number(a.sortOrder ?? 999999)
        const bo = Number(b.sortOrder ?? 999999)
        if (ao !== bo) return ao - bo
        return String(a.departmentName || '').localeCompare(String(b.departmentName || ''))
      })
      .map((row) => ({
        value: String(row.id),
        label: row.departmentName || '',
      }))
  }, [departments, bgId, buId, preserve?.DEPT_ID])

  const mappedDesigIdsForSelectedDept = useMemo(() => {
    const cleanDept = String(deptId || '').trim()
    if (!cleanDept) return new Set()
    const cleanExcludeId = String(excludeMappingId || '').trim()
    return new Set(
      existingMappings
        .filter((m) => {
          if (cleanExcludeId && String(m.id ?? '') === cleanExcludeId) return false
          const matchesBg = !bgId || String(m.bgId ?? '') === String(bgId)
          const matchesBu = !buId || String(m.buId ?? '') === String(buId)
          return matchesBg && matchesBu && String(m.deptId ?? '') === cleanDept
        })
        .map((m) => String(m.desigId ?? '')),
    )
  }, [existingMappings, deptId, excludeMappingId, bgId, buId])

  const designationOptions = useMemo(() => {
    return designations
      .filter((row) => {
        const matchesBg = !bgId || String(row.bgId ?? '') === String(bgId)
        const matchesBu = !buId || String(row.buId ?? '') === String(buId)
        const isActive = String(row.status ?? 1) === '1'
        const isPreserved =
          preserve?.DESIG_ID && String(row.id) === String(preserve.DESIG_ID)
        const alreadyMappedToDept = mappedDesigIdsForSelectedDept.has(String(row.id))
        return matchesBg && matchesBu && (isActive || isPreserved) && !alreadyMappedToDept
      })
      .sort((a, b) => {
        const ao = Number(a.sortOrder ?? 999999)
        const bo = Number(b.sortOrder ?? 999999)
        if (ao !== bo) return ao - bo
        return String(a.designationName || '').localeCompare(String(b.designationName || ''))
      })
      .map((row) => ({
        value: String(row.id),
        label: row.designationName || '',
      }))
  }, [designations, bgId, buId, preserve?.DESIG_ID, mappedDesigIdsForSelectedDept])

  return {
    departmentOptions,
    designationOptions,
    mappedDesigIdsForSelectedDept,
    existingMappings,
    optionsLoading,
  }
}

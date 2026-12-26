/**
 * @file Loads and filters API-backed Employee Type (hr_global_settings) and Leave Type (hr_leave_type)
 * options strictly scoped by login user's bg_id and bu_id.
 */
import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import { showError } from '../../../../components/shared/actionAlerts'
import { hrGlobalSettingsApi } from '../../../hris/hr-global-settings/api/hrGlobalSettingsApi'
import { leaveTypesApi } from '../../../hris/leave-type/api/leaveTypeApi'

export default function useLeaveAllocationOptions({
  bgId = '',
  buId = '',
  preserveEmploymentTypeId = '',
  preserveLeaveTypeId = '',
} = {}) {
  const [records, setRecords] = useState({ employmentTypes: [], leaveTypes: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const cleanBgId = String(bgId || '').trim()
    const cleanBuId = String(buId || '').trim()
    if (!cleanBuId) {
      setLoading(false)
      return undefined
    }

    let active = true
    setLoading(true)

    Promise.all([
      hrGlobalSettingsApi.list({
        bgId: cleanBgId || undefined,
        buId: cleanBuId,
        category: 'Employee Type',
      }),
      leaveTypesApi.list({
        bgId: cleanBgId || undefined,
        buId: cleanBuId,
      }),
    ])
      .then(([employmentTypes, leaveTypes]) => {
        if (!active) return
        setRecords({
          employmentTypes: Array.isArray(employmentTypes) ? employmentTypes : [],
          leaveTypes: Array.isArray(leaveTypes) ? leaveTypes : [],
        })
      })
      .catch((error) => {
        if (active) showError(getApiErrorMessage(error, 'Unable to load Leave Allocation options.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [bgId, buId])

  const cleanBgId = String(bgId || '').trim()
  const cleanBuId = String(buId || '').trim()

  const employeeTypeOptions = records.employmentTypes
    .filter((type) => {
      const cat = String(type?.category ?? '').trim().toLowerCase()
      const matchesCategory = cat === 'employee type'
      const matchesScope =
        (!cleanBuId || String(type?.buId ?? '') === cleanBuId) &&
        (!cleanBgId || String(type?.bgId ?? '') === cleanBgId)
      const isActiveOrPreserved =
        String(type?.status ?? 1) === '1' ||
        (preserveEmploymentTypeId && String(type?.id) === String(preserveEmploymentTypeId))
      return matchesCategory && matchesScope && isActiveOrPreserved
    })
    .map((type) => ({
      value: String(type.id),
      label: type.categoryValue || String(type.id),
    }))

  const leaveTypeOptions = records.leaveTypes
    .filter((type) => {
      const matchesScope =
        (!cleanBuId || String(type?.buId ?? '') === cleanBuId) &&
        (!cleanBgId || String(type?.bgId ?? '') === cleanBgId)
      const isActiveOrPreserved =
        String(type?.status ?? 1) === '1' ||
        (preserveLeaveTypeId && String(type?.id) === String(preserveLeaveTypeId))
      return matchesScope && isActiveOrPreserved
    })
    .map((type) => ({
      value: String(type.id),
      label: type.leaveTypeName ?? type.typeName ?? String(type.id),
    }))

  return {
    loading,
    employeeTypeOptions,
    leaveTypeOptions,
  }
}

/**
 * @file Leave Allocation Edit page (mirrors UserSetupEdit).
 * bg_id and bu_id are populated from login user's session and not shown in form.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { leaveAllocationsApi } from '../api/leaveAllocationApi'
import LeaveAllocationForm from '../components/LeaveAllocationForm'
import {
  mapLeaveAllocationFromApi,
  mapLeaveAllocationToApi,
} from '../data/leaveAllocationApiMapper'
import useLeaveAllocationOptions from '../hooks/useLeaveAllocationOptions'
import {
  initialLeaveAllocationValues,
  validateLeaveAllocation,
} from '../validation/leaveAllocationValidation'

const listPath = '/hris/leave-settings/leave-allocation'
const createPath = `${listPath}/create`

function LeaveAllocationEdit() {
  const { leaveAllocationId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialLeaveAllocationValues)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [auditLog, setAuditLog] = useState(null)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!leaveAllocationId) return undefined
    let active = true

    leaveAllocationsApi
      .get(leaveAllocationId)
      .then((data) => {
        if (!active) return
        setOriginalRecord(data)
        const mapped = mapLeaveAllocationFromApi(data)
        setValues({
          ...mapped,
          BG_ID: sessionGroupId || mapped.BG_ID || '1',
          BU_ID: sessionBusinessUnitId || mapped.BU_ID || '1',
        })
        setAuditLog(mapped)
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Unable to load Leave Allocation record.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [leaveAllocationId, sessionGroupId, sessionBusinessUnitId])

  const options = useLeaveAllocationOptions({
    bgId: sessionGroupId || values.BG_ID || '1',
    buId: sessionBusinessUnitId || values.BU_ID || '1',
    preserveEmploymentTypeId: originalRecord?.empTypeId,
    preserveLeaveTypeId: originalRecord?.leaveTypeId ?? originalRecord?.leaveCategoryId,
  })

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  const handleSubmit = async () => {
    const effectiveBgId = sessionGroupId || values.BG_ID || '1'
    const effectiveBuId = sessionBusinessUnitId || values.BU_ID || '1'
    const result = validateLeaveAllocation({
      ...values,
      BG_ID: effectiveBgId,
      BU_ID: effectiveBuId,
    })
    setValues(result.values)

    if (!result.isValid) {
      setErrors(result.errors)
      const firstError = Object.values(result.errors)[0]
      showError(firstError || 'Please correct validation errors before submitting.')
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await leaveAllocationsApi.update(
        leaveAllocationId,
        mapLeaveAllocationToApi({
          ...result.values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        }),
      )
      showSuccess('Leave Allocation updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update Leave Allocation.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapLeaveAllocationFromApi(originalRecord)
      setValues({
        ...mapped,
        BG_ID: sessionGroupId || mapped.BG_ID || '1',
        BU_ID: sessionBusinessUnitId || mapped.BU_ID || '1',
      })
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Leave Allocation'}
        backTo={listPath}
        backLabel={'Back to Leave Allocation'}
        hideActions
      >
        <div className={'p-6 text-center text-sm text-gray-500'}>
          Loading Leave Allocation details...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Leave Allocation'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={createPath}
      createLabel={'Create New'}
      hideActions
    >
      <LeaveAllocationForm
        values={values}
        errors={errors}
        employeeTypeOptions={options.employeeTypeOptions}
        leaveTypeOptions={options.leaveTypeOptions}
        optionsLoading={options.loading}
        isEdit={true}
        readOnly={false}
        auditLog={auditLog}
        submitLabel={'Update'}
        submitting={submitting}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
      />
    </FormPage>
  )
}

export default LeaveAllocationEdit

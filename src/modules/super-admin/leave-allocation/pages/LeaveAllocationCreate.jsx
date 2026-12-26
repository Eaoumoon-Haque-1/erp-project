/**
 * @file Leave Allocation Create page (mirrors UserSetupCreate).
 * bg_id and bu_id are retrieved from login session and not shown in form.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { leaveAllocationsApi } from '../api/leaveAllocationApi'
import LeaveAllocationForm from '../components/LeaveAllocationForm'
import { mapLeaveAllocationToApi } from '../data/leaveAllocationApiMapper'
import useLeaveAllocationOptions from '../hooks/useLeaveAllocationOptions'
import {
  createInitialLeaveAllocationValues,
  validateLeaveAllocation,
} from '../validation/leaveAllocationValidation'

const listPath = '/hris/leave-settings/leave-allocation'

function LeaveAllocationCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(() =>
    createInitialLeaveAllocationValues({
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBusinessUnitId || '1',
    }),
  )
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (sessionGroupId || sessionBusinessUnitId) {
      setValues((prev) => ({
        ...prev,
        BG_ID: sessionGroupId || prev.BG_ID || '1',
        BU_ID: sessionBusinessUnitId || prev.BU_ID || '1',
      }))
    }
  }, [sessionGroupId, sessionBusinessUnitId])

  const options = useLeaveAllocationOptions({
    bgId: sessionGroupId || values.BG_ID || '1',
    buId: sessionBusinessUnitId || values.BU_ID || '1',
  })

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }))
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
      await leaveAllocationsApi.create(
        mapLeaveAllocationToApi({
          ...result.values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        }),
      )
      showSuccess('Leave Allocation created successfully.')
      navigate(listPath)
    } catch (error) {
      showError(getApiErrorMessage(error, 'Unable to create Leave Allocation.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(
      createInitialLeaveAllocationValues({
        BG_ID: sessionGroupId || '1',
        BU_ID: sessionBusinessUnitId || '1',
      }),
    )
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Leave Allocation'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions
    >
      <LeaveAllocationForm
        values={values}
        errors={errors}
        employeeTypeOptions={options.employeeTypeOptions}
        leaveTypeOptions={options.leaveTypeOptions}
        optionsLoading={options.loading}
        isEdit={false}
        readOnly={false}
        submitLabel={'Save'}
        submitting={submitting}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
      />
    </FormPage>
  )
}

export default LeaveAllocationCreate

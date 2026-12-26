/**
 * @file Leave Type Create page (mirrors ItemSpecificationCreate).
 * bg_id and bu_id are hidden and automatically populated from the logged-in user session.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { leaveTypesApi } from '../api/leaveTypeApi'
import LeaveTypeForm from '../components/LeaveTypeForm'
import { mapLeaveTypeToApi } from '../data/leaveTypeApiMapper'
import {
  initialLeaveTypeValues,
  validateLeaveType,
} from '../validation/leaveTypeValidation'

const listPath = '/hris/leave-settings/leave-type'

function LeaveTypeCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupName = session?.groupName || session?.businessGroupName || ''
  const sessionBuName = session?.businessUnitName || session?.buName || ''

  const [values, setValues] = useState(() => ({
    ...initialLeaveTypeValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    GROUP_NAME: sessionGroupName,
    BUSINESS_UNIT: sessionBuName,
    STATUS: '1',
  }))

  const [existingRecords, setExistingRecords] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [autoSortOrder, setAutoSortOrder] = useState('1')

  useEffect(() => {
    if (sessionGroupId || sessionBuId) {
      setValues((prev) => ({
        ...prev,
        BG_ID: sessionGroupId || prev.BG_ID || '1',
        BU_ID: sessionBuId || prev.BU_ID || '1',
        GROUP_NAME: prev.GROUP_NAME || sessionGroupName,
        BUSINESS_UNIT: prev.BUSINESS_UNIT || sessionBuName,
      }))
    }
  }, [sessionGroupId, sessionBuId, sessionGroupName, sessionBuName])

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || '1'

    Promise.all([
      leaveTypesApi.getNextCode(effectiveBuId).catch(() => null),
      leaveTypesApi.list().catch(() => []),
    ]).then(([nextCodeRes, records]) => {
      if (!active) return
      const allList = Array.isArray(records) ? records : records?.content || records?.data || []
      setExistingRecords(allList)

      let computedSortOrder = '1'
      if (nextCodeRes?.nextSortOrder != null) {
        computedSortOrder = String(nextCodeRes.nextSortOrder)
      } else if (allList.length > 0) {
        computedSortOrder = getNextSortOrder(allList)
      }

      setAutoSortOrder(computedSortOrder)

      setValues((prev) => ({
        ...prev,
        SORT_ORDER: prev.SORT_ORDER || computedSortOrder,
      }))
    })

    return () => {
      active = false
    }
  }, [sessionBuId, values.BU_ID])

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleValidate = () => {
    const validation = validateLeaveType(values, existingRecords)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return false
    }
    setErrors({})
    return true
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    const effectiveBgId = sessionGroupId || values.BG_ID || '1'
    const effectiveBuId = sessionBuId || values.BU_ID || '1'

    setSubmitting(true)
    try {
      const payload = mapLeaveTypeToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await leaveTypesApi.create(payload)
      showSuccess('Leave type created successfully.')
      navigate(listPath)
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create leave type.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialLeaveTypeValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      GROUP_NAME: sessionGroupName,
      BUSINESS_UNIT: sessionBuName,
      SORT_ORDER: autoSortOrder,
      STATUS: '1',
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Leave Type'}
      subtitle={'Define a new leave type and sort order'}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <LeaveTypeForm
        values={values}
        errors={errors}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default LeaveTypeCreate

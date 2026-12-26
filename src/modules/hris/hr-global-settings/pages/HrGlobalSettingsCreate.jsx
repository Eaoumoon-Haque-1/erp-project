/**
 * @file HRIS Global Settings Create page (mirrors DepartmentCreate).
 * bg_id and bu_id are hidden and automatically populated from the logged-in user session.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { hrGlobalSettingsApi } from '../api/hrGlobalSettingsApi'
import HrGlobalSettingsForm from '../components/HrGlobalSettingsForm'
import { mapHrGlobalSettingsToApi } from '../data/hrGlobalSettingsApiMapper'
import {
  initialHrGlobalSettingsValues,
  validateHrGlobalSettings,
} from '../validation/hrGlobalSettingsValidation'

const listPath = '/hris/employee-settings/hr-global-settings'

function HrGlobalSettingsCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupName = session?.groupName || session?.businessGroupName || ''
  const sessionBuName = session?.businessUnitName || session?.buName || ''

  const [values, setValues] = useState(() => ({
    ...initialHrGlobalSettingsValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    GROUP_NAME: sessionGroupName,
    BUSINESS_UNIT: sessionBuName,
  }))

  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [autoSortOrder, setAutoSortOrder] = useState('1')

  useEffect(() => {
    if (sessionGroupId || sessionBuId) {
      setValues((prev) => ({
        ...prev,
        BG_ID: prev.BG_ID || sessionGroupId || '1',
        BU_ID: prev.BU_ID || sessionBuId || '1',
        GROUP_NAME: prev.GROUP_NAME || sessionGroupName,
        BUSINESS_UNIT: prev.BUSINESS_UNIT || sessionBuName,
      }))
    }
  }, [sessionGroupId, sessionBuId, sessionGroupName, sessionBuName])

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || '1'

    Promise.all([
      hrGlobalSettingsApi.getNextCode(effectiveBuId).catch(() => null),
      hrGlobalSettingsApi.list({ bgId: sessionGroupId || '1', buId: effectiveBuId }).catch(() => []),
    ]).then(([nextCodeRes, records]) => {
      if (!active) return

      let computedSortOrder = '1'
      if (nextCodeRes?.nextSortOrder != null) {
        computedSortOrder = String(nextCodeRes.nextSortOrder)
      } else if (Array.isArray(records) && records.length > 0) {
        computedSortOrder = getNextSortOrder(records)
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
  }, [sessionGroupId, sessionBuId, values.BU_ID])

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
    const validation = validateHrGlobalSettings(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return false
    }
    setErrors({})
    return true
  }

  const handleSubmit = async () => {
    if (!handleValidate()) return

    setSubmitting(true)
    try {
      const payload = mapHrGlobalSettingsToApi({
        ...values,
        BG_ID: sessionGroupId || values.BG_ID || '1',
        BU_ID: sessionBuId || values.BU_ID || '1',
      })
      await hrGlobalSettingsApi.create(payload)
      showSuccess('HRIS Global Settings created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to create HRIS Global Settings.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialHrGlobalSettingsValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      GROUP_NAME: sessionGroupName,
      BUSINESS_UNIT: sessionBuName,
      SORT_ORDER: autoSortOrder,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create HRIS Global Settings'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <HrGlobalSettingsForm
        values={values}
        errors={errors}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
      />
    </FormPage>
  )
}

export default HrGlobalSettingsCreate

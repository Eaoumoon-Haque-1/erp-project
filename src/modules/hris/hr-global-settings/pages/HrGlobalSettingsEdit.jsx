/**
 * @file HRIS Global Settings Edit page (mirrors DepartmentEdit).
 * bg_id and bu_id are hidden and preserved from record / login session.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { hrGlobalSettingsApi } from '../api/hrGlobalSettingsApi'
import HrGlobalSettingsForm from '../components/HrGlobalSettingsForm'
import {
  mapHrGlobalSettingsFromApi,
  mapHrGlobalSettingsToApi,
} from '../data/hrGlobalSettingsApiMapper'
import {
  initialHrGlobalSettingsValues,
  validateHrGlobalSettings,
} from '../validation/hrGlobalSettingsValidation'

const listPath = '/hris/employee-settings/hr-global-settings'

function HrGlobalSettingsEdit() {
  const { hrGlobalSettingsId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialHrGlobalSettingsValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true

    Promise.all([
      hrGlobalSettingsApi.get(hrGlobalSettingsId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapHrGlobalSettingsFromApi(record, userMap, empMap)
        setValues({
          ...mapped,
          BG_ID: mapped.BG_ID || sessionGroupId || '1',
          BU_ID: mapped.BU_ID || sessionBuId || '1',
        })
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load HRIS Global Settings.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [hrGlobalSettingsId, sessionGroupId, sessionBuId])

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
      const payload = mapHrGlobalSettingsToApi(
        {
          ...values,
          BG_ID: sessionGroupId || values.BG_ID || '1',
          BU_ID: sessionBuId || values.BU_ID || '1',
        },
        originalRecord,
      )
      await hrGlobalSettingsApi.update(hrGlobalSettingsId, payload)
      showSuccess('HRIS Global Settings updated successfully!')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to update HRIS Global Settings.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapHrGlobalSettingsFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues({
        ...mapped,
        BG_ID: mapped.BG_ID || sessionGroupId || '1',
        BU_ID: mapped.BU_ID || sessionBuId || '1',
      })
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit HRIS Global Settings'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading HRIS Global Settings...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit HRIS Global Settings'}
      subtitle={`Editing: ${values.CATEGORY_VALUE || hrGlobalSettingsId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      actions={[
        { label: 'View', onClick: () => navigate(`${listPath}/${hrGlobalSettingsId}/view`), variant: 'secondary' },
      ]}
      hideActions={true}
    >
      <HrGlobalSettingsForm
        values={values}
        errors={errors}
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
      />
    </FormPage>
  )
}

export default HrGlobalSettingsEdit

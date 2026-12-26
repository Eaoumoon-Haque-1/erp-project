/**
 * @file Leave Type Edit page (mirrors ItemSpecificationEdit).
 * bg_id and bu_id are populated from login user's session on both load and submit.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { leaveTypesApi } from '../api/leaveTypeApi'
import LeaveTypeForm from '../components/LeaveTypeForm'
import { mapLeaveTypeFromApi, mapLeaveTypeToApi } from '../data/leaveTypeApiMapper'
import {
  initialLeaveTypeValues,
  validateLeaveType,
} from '../validation/leaveTypeValidation'

const listPath = '/hris/leave-settings/leave-type'

function LeaveTypeEdit() {
  const { leaveTypeId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialLeaveTypeValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [existingRecords, setExistingRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true

    Promise.all([
      leaveTypesApi.get(leaveTypeId),
      leaveTypesApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, allRecords, users, employees]) => {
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

        const allList = Array.isArray(allRecords)
          ? allRecords
          : allRecords?.content || allRecords?.data || []
        setExistingRecords(
          allList.filter((item) => String(item.id) !== String(leaveTypeId)),
        )

        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapLeaveTypeFromApi(record, userMap, empMap)
        setValues({
          ...mapped,
          BG_ID: sessionGroupId || mapped.BG_ID || '1',
          BU_ID: sessionBuId || mapped.BU_ID || '1',
        })
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load leave type.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [leaveTypeId, sessionGroupId, sessionBuId])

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

    const effectiveBgId = sessionGroupId || values.BG_ID || originalRecord?.bgId || '1'
    const effectiveBuId = sessionBuId || values.BU_ID || originalRecord?.buId || '1'

    setSubmitting(true)
    try {
      const payload = mapLeaveTypeToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await leaveTypesApi.update(leaveTypeId, payload)
      showSuccess('Leave type updated successfully.')
      navigate(listPath)
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update leave type.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapLeaveTypeFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues({
        ...mapped,
        BG_ID: sessionGroupId || mapped.BG_ID || '1',
        BU_ID: sessionBuId || mapped.BU_ID || '1',
      })
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Leave Type'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading leave type details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Leave Type'}
      subtitle={`Editing leave type: ${values.LEAVE_TYPE_NAME || leaveTypeId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <LeaveTypeForm
        values={values}
        errors={errors}
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default LeaveTypeEdit

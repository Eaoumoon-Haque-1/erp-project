/**
 * @file Department Edit page (mirrors ItemSpecificationEdit).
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
import { departmentsApi } from '../api/departmentApi'
import DepartmentForm from '../components/DepartmentForm'
import { mapDepartmentFromApi, mapDepartmentToApi } from '../data/departmentApiMapper'
import {
  initialDepartmentValues,
  validateDepartment,
} from '../validation/departmentValidation'

const listPath = '/hris/employee-settings/department'

function DepartmentEdit() {
  const { departmentId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialDepartmentValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true

    Promise.all([
      departmentsApi.get(departmentId),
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
        const mapped = mapDepartmentFromApi(record, userMap, empMap)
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
          showError(getApiErrorMessage(err, 'Unable to load department.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [departmentId, sessionGroupId, sessionBuId])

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
    const validation = validateDepartment(values, { isEdit: true })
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

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapDepartmentToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await departmentsApi.update(departmentId, payload)
      showSuccess('Department updated successfully.')
      navigate(listPath)
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update department.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapDepartmentFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues({
        ...mapped,
        BG_ID: mapped.BG_ID || sessionGroupId || '1',
        BU_ID: mapped.BU_ID || sessionBuId || '1',
      })
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Department'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading department details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Department'}
      subtitle={`Editing department: ${values.DEPARTMENT_NAME || departmentId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <DepartmentForm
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

export default DepartmentEdit

/**
 * @file Employment Type View (Read-Only) page (mirrors DepartmentView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { employmentTypesApi } from '../api/employmentTypeApi'
import EmploymentTypeForm from '../components/EmploymentTypeForm'
import { mapEmploymentTypeFromApi } from '../data/employmentTypeApiMapper'
import { initialEmploymentTypeValues } from '../validation/employmentTypeValidation'

const listPath = '/hris/employee-settings/employment-type'

function EmploymentTypeView() {
  const { employmentTypeId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialEmploymentTypeValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      employmentTypesApi.get(employmentTypeId),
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

        const mapped = mapEmploymentTypeFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load employment type.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [employmentTypeId])

  if (loading) {
    return (
      <FormPage
        title={'Employment Type Details'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading employment type details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Employment Type Details'}
      subtitle={`Viewing employment type: ${values.TYPE_NAME || employmentTypeId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      hideActions={true}
    >
      <EmploymentTypeForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        onEdit={() => navigate(`${listPath}/${employmentTypeId}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default EmploymentTypeView

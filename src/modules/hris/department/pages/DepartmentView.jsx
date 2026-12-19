/**
 * @file Department View (Read-Only) page (mirrors ItemSpecificationView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { departmentsApi } from '../api/departmentApi'
import DepartmentForm from '../components/DepartmentForm'
import { mapDepartmentFromApi } from '../data/departmentApiMapper'
import { initialDepartmentValues } from '../validation/departmentValidation'

const listPath = '/hris/employee-settings/department'

function DepartmentView() {
  const { departmentId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialDepartmentValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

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

        const mapped = mapDepartmentFromApi(record, userMap, empMap)
        setValues(mapped)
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
  }, [departmentId])

  if (loading) {
    return (
      <FormPage
        title={'Department Details'}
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
      title={'Department Details'}
      subtitle={`Viewing department: ${values.DEPARTMENT_NAME || departmentId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <DepartmentForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        isEdit={false}
        onEdit={() => navigate(`${listPath}/${departmentId}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default DepartmentView

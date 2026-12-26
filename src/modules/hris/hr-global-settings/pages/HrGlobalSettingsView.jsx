/**
 * @file HRIS Global Settings View (Read-Only) page (mirrors DepartmentView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { hrGlobalSettingsApi } from '../api/hrGlobalSettingsApi'
import HrGlobalSettingsForm from '../components/HrGlobalSettingsForm'
import { mapHrGlobalSettingsFromApi } from '../data/hrGlobalSettingsApiMapper'
import { initialHrGlobalSettingsValues } from '../validation/hrGlobalSettingsValidation'

const listPath = '/hris/employee-settings/hr-global-settings'

function HrGlobalSettingsView() {
  const { hrGlobalSettingsId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialHrGlobalSettingsValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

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

        const mapped = mapHrGlobalSettingsFromApi(record, userMap, empMap)
        setValues(mapped)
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
  }, [hrGlobalSettingsId])

  if (loading) {
    return (
      <FormPage
        title={'HRIS Global Settings Details'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading HRIS Global Settings details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'HRIS Global Settings Details'}
      subtitle={`Viewing HRIS Global Settings: ${values.CATEGORY_VALUE || hrGlobalSettingsId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      hideActions={true}
    >
      <HrGlobalSettingsForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        onEdit={() => navigate(`${listPath}/${hrGlobalSettingsId}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default HrGlobalSettingsView

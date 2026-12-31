/**
 * @file Business Group View (Read-Only) page (mirrors ItemBrandView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../user/api/userApi'
import { businessGroupsApi } from '../api/businessGroupApi'
import BusinessGroupForm from '../components/BusinessGroupForm'
import { mapBusinessGroupFromApi } from '../data/businessGroupApiMapper'
import { initialBusinessGroupValues } from '../validation/businessGroupValidation'

const defaultListPath = '/super-admin/business-group'

function BusinessGroupView() {
  const { businessGroupId } = useParams()
  const navigate = useNavigate()
  const listPath = defaultListPath
  const { canCreate, canEdit, canList } = useMenuPermissions(defaultListPath)

  const [values, setValues] = useState(initialBusinessGroupValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      businessGroupsApi.get(businessGroupId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const userMap = new Map(
          (users || []).map((u) => {
            const id = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? id
            return [id, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const id = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )

        const mapped = mapBusinessGroupFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load business group.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [businessGroupId])

  if (loading) {
    return (
      <FormPage title={'View Business Group'} listTo={canList ? listPath : undefined} hideCreate={!canCreate} hideActions>
        <div className={'py-12 text-center text-xs text-gray-500'}>
          Loading business group data...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={`Business Group: ${values.GROUP_NAME || ''}`}
      listTo={canList ? listPath : undefined}
      createTo={canCreate ? `${listPath}/create` : undefined}
      hideCreate={!canCreate}
      hideActions
    >
      <BusinessGroupForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        onEdit={canEdit ? () => navigate(`${listPath}/${businessGroupId}/edit`) : undefined}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default BusinessGroupView

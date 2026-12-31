/**
 * @file Business Unit View page.
 * Mirrors Business Group View page design and audit log enrichment.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../user/api/userApi'
import { businessUnitsApi } from '../api/businessUnitApi'
import BusinessUnitForm from '../components/BusinessUnitForm'
import { mapBusinessUnitFromApi } from '../data/businessUnitApiMapper'
import { initialBusinessUnitValues } from '../validation/businessUnitValidation'

const defaultListPath = '/super-admin/business-unit'

function BusinessUnitView() {
  const { businessUnitId } = useParams()
  const navigate = useNavigate()
  const listPath = defaultListPath
  const { canCreate, canEdit, canList } = useMenuPermissions(defaultListPath)

  const [values, setValues] = useState(initialBusinessUnitValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      businessUnitsApi.get(businessUnitId),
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
          (employees || []).map((emp) => {
            const id = String(emp.id ?? emp.ID ?? '')
            const code = String(
              emp.employeeCode ?? emp.employee_code ?? emp.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              emp.employeeName ?? emp.employee_name ?? emp.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )

        const mapped = mapBusinessUnitFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load business unit.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [businessUnitId])

  if (loading) {
    return (
      <FormPage
        title={'View Business Unit'}
        listTo={canList ? listPath : undefined}
        hideCreate={!canCreate}
        hideActions
      >
        <div className={'py-12 text-center text-xs text-gray-500'}>
          Loading business unit details...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={`Business Unit: ${values.BUSINESS_UNIT || ''}`}
      listTo={canList ? listPath : undefined}
      createTo={canCreate ? `${listPath}/create` : undefined}
      hideCreate={!canCreate}
      hideActions
    >
      <BusinessUnitForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        onEdit={canEdit ? () => navigate(`${listPath}/${businessUnitId}/edit`) : undefined}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default BusinessUnitView

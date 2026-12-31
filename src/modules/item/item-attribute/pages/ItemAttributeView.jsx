/**
 * @file Item Attribute View (Read-Only) page (/item/item-attribute/:id/view).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { itemAttributeApi } from '../api/itemAttributeApi'
import ItemAttributeForm from '../components/ItemAttributeForm'
import { mapItemAttributeFromApi } from '../data/itemAttributeApiMapper'
import { initialItemAttributeValues } from '../validation/itemAttributeValidation'

const listPath = '/item/item-attribute'

function ItemAttributeView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { canBulkEntry, canEdit, canList } = useMenuPermissions(listPath)

  const [values, setValues] = useState(initialItemAttributeValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      itemAttributeApi.get(id),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const userMap = new Map(
          (users || []).map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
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

        const mapped = mapItemAttributeFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load item attribute.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <FormPage title={'View Item Attribute'} listTo={canList ? listPath : undefined} hideCreate hideActions>
        <div className={'py-12 text-center text-xs text-gray-500'}>
          Loading attribute data...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={`Item Attribute: ${values.ATTRIBUTE_NAME || ''}`}
      listTo={canList ? listPath : undefined}
      actions={canBulkEntry ? [{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }] : []}
      hideCreate
      hideActions
    >
      <ItemAttributeForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        onEdit={canEdit ? () => navigate(`${listPath}/${id}/edit`) : undefined}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default ItemAttributeView

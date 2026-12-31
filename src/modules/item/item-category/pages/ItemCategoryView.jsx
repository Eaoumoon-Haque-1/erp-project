/**
 * @file Item Category View (Read-Only) page (/item/item-category/:id/view).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { itemCategoryApi } from '../api/itemCategoryApi'
import ItemCategoryForm from '../components/ItemCategoryForm'
import { mapItemCategoryFromApi } from '../data/itemCategoryApiMapper'
import { initialItemCategoryValues } from '../validation/itemCategoryValidation'

const listPath = '/item/item-category'

function ItemCategoryView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { canBulkEntry, canEdit, canList } = useMenuPermissions(listPath)

  const [values, setValues] = useState(initialItemCategoryValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      itemCategoryApi.get(id),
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

        const mapped = mapItemCategoryFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load item category.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <FormPage title={'View Item Category'} listTo={canList ? listPath : undefined} hideCreate hideActions>
        <div className={'py-12 text-center text-xs text-gray-500'}>
          Loading category data...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={`Item Category: ${values.CATEGORY_NAME || ''}`}
      listTo={canList ? listPath : undefined}
      actions={canBulkEntry ? [{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }] : []}
      hideCreate
      hideActions
    >
      <ItemCategoryForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        onEdit={canEdit ? () => navigate(`${listPath}/${id}/edit`) : undefined}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default ItemCategoryView
